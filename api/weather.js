import { createClient } from '@supabase/supabase-js'

const allowed = /^[\p{L}\p{M} .,'-]+$/u
const send = (res, status, body) => { res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', 'application/json'); return res.status(status).json(body) }

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' })
  const token = (req.headers.authorization || '').match(/^Bearer ([A-Za-z0-9._~-]+)$/)?.[1]
  if (!token) return send(res, 401, { error: 'Sign in required' })
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY
  const weatherKey = process.env.OPENWEATHER_API_KEY
  if (!url || !key || !weatherKey) return send(res, 503, { error: 'Weather service is not configured' })
  try {
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data: { user }, error } = await supabase.auth.getUser(token)
    if (error || !user) return send(res, 401, { error: 'Invalid session' })
    const city = String(req.query?.city || '').trim()
    if (city.length < 2 || city.length > 80 || !allowed.test(city)) return send(res, 400, { error: 'Enter a valid city' })
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)
    let response
    try {
      response = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=imperial&appid=${encodeURIComponent(weatherKey)}`, { signal: controller.signal, headers: { Accept: 'application/json' } })
    } finally { clearTimeout(timeout) }
    if (response.status === 404) return send(res, 404, { error: 'City not found' })
    if (!response.ok) return send(res, 502, { error: 'Weather provider unavailable' })
    const result = await response.json()
    return send(res, 200, {
      city: result.name,
      description: result.weather?.[0]?.description || 'Unavailable',
      id: result.weather?.[0]?.id || 0,
      temp: Math.round(Number(result.main?.temp || 0)),
      feelsLike: Math.round(Number(result.main?.feels_like || 0)),
      windSpeed: Number(result.wind?.speed || 0),
      humidity: Number(result.main?.humidity || 0),
      observedAt: new Date().toISOString(),
      provider: 'OpenWeather'
    })
  } catch (error) {
    return send(res, 502, { error: 'Could not retrieve weather conditions' })
  }
}
