export function isValidCity(value) {
  return typeof value === 'string' && value.length >= 2 && value.length <= 80 && /^[\p{L}\p{M} .,'-]+$/u.test(value)
}
export function weatherRisk(weather) {
  const code = Number(weather?.id || 0)
  const wind = Number(weather?.windSpeed || 0)
  if ((code >= 200 && code < 700) || wind >= 12) return 'High'
  if ((code >= 700 && code < 800) || wind >= 8) return 'Moderate'
  return 'Low'
}
