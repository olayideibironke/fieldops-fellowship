import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { weatherRisk, isValidCity } from '../src/weather.js'

const schema = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8')
const handler = readFileSync(new URL('../api/weather.js', import.meta.url), 'utf8')

test('weather risk classification', () => {
  assert.equal(weatherRisk({id: 800, windSpeed: 2}), 'Low')
  assert.equal(weatherRisk({id: 800, windSpeed: 9}), 'Moderate')
  assert.equal(weatherRisk({id: 500, windSpeed: 2}), 'High')
  assert.equal(weatherRisk({id: 200, windSpeed: 0}), 'High')
})
test('city input validation', () => {
  assert.equal(isValidCity('Baltimore'), true)
  assert.equal(isValidCity('Upper Marlboro'), true)
  assert.equal(isValidCity(''), false)
  assert.equal(isValidCity('A'.repeat(81)), false)
  assert.equal(isValidCity('Baltimore&appid=secret'), false)
})
test('database protects all public tables with RLS', () => {
  assert.match(schema, /alter table public\.profiles enable row level security;/i)
  assert.match(schema, /alter table public\.requests enable row level security;/i)
})
test('normal users cannot read other users records', () => {
  assert.match(schema, /requests_read_own_or_admin[\s\S]*?owner_id = \(select auth\.uid\(\)\) or \(select private\.is_admin\(\)\)/i)
})
test('requests insert requires caller ownership and Open status', () => {
  assert.match(schema, /requests_insert_own_open[\s\S]*?owner_id = \(select auth\.uid\(\)\) and status = 'Open'/i)
})
test('admin edits are restricted; requests owner immutable', () => {
  assert.match(schema, /requests_admin_update[\s\S]*?for update to authenticated[\s\S]*?private\.is_admin\(\)/i)
  assert.match(schema, /new\.owner_id is distinct from old\.owner_id/i)
})
test('role upgrades cannot be self-assigned via profile updates', () => {
  assert.match(schema, /grant select on table public\.profiles to authenticated;/i)
  assert.doesNotMatch(schema, /grant .*update.* on table public\.profiles to authenticated/i)
  assert.match(schema, /values \(new\.id, coalesce[\s\S]*?, 'user'\)/i)
})
test('weather API requires identity and keeps provider key on server', () => {
  assert.match(handler, /supabase\.auth\.getUser\(token\)/)
  assert.match(handler, /process\.env\.OPENWEATHER_API_KEY/)
  assert.match(handler, /Authorization|authorization/)
  assert.match(handler, /send\(res, 401/) // deny unauthorized requests
})
