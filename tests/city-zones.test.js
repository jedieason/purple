import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { localOffset } from '../src/birth-place.js'
import { meanTime } from '../src/chronology.js'

const load = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
const cities = load('../public/cities.json')
const reviewed = load('../scripts/city-zones.json')
function lookup(country, name) {
  const rows = cities[country].filter(([label]) => label === name)
  assert.equal(rows.length, 1, name)
  return rows[0]
}

test('city tuples are unique, finite and supported by Intl', () => {
  const zones = new Set()
  for (const [country, rows] of Object.entries(cities)) {
    assert.match(country, /^[A-Z]{2}$/)
    assert.ok(rows.length > 0)
    const keys = new Set()
    for (const row of rows) {
      assert.equal(row.length, 3)
      const [name, lon, zone] = row
      assert.ok(typeof name === 'string' && name.trim())
      assert.ok(Number.isFinite(lon) && Math.abs(lon) <= 180)
      assert.match(zone, /^[A-Za-z_]+\/[A-Za-z_0-9+/-]+$/)
      const key = JSON.stringify([name, lon])
      assert.ok(!keys.has(key), country + ' ' + name)
      keys.add(key)
      zones.add(zone)
    }
  }
  for (const timeZone of zones) new Intl.DateTimeFormat('en', { timeZone })
})

test('reviewed GeoNames locations use the documented zone and historical offsets', () => {
  assert.ok(Object.keys(reviewed).length > 0)
  for (const [id, rule] of Object.entries(reviewed)) {
    assert.match(id, /^\d+$/)
    assert.match(rule.source, /^https:\/\//)
    const [, longitude, zone] = lookup(rule.country, rule.label)
    assert.equal(longitude, rule.lon, id)
    assert.equal(zone, rule.to, id)
    assert.equal(localOffset(rule.date, '12:00', zone).hours, rule.hours, id)
    assert.notEqual(localOffset(rule.date, '12:00', rule.from).hours, rule.hours, id)
  }
})

function compare(country, label, date, time) {
  const [, lon, zone] = lookup(country, label)
  return meanTime(date, time, lon, localOffset(date, time, zone).hours, false)
}

test('Sambas crosses a double hour or the 23:00 boundary, and rejects the repeated clock reading', () => {
  const run = (date, time) => compare('ID', 'Kota Sambas · West Kalimantan', date, time)
  for (const [day, time, solar, changed, before, after] of [
    ['1972-06-01', '01:15', '00:32:12', true, '1972-06-01', '1972-06-01'],
    ['1975-06-14', '01:15', '00:32:12', true, '1975-06-14', '1975-06-14'],
    ['1980-06-01', '01:15', '00:32:12', true, '1980-06-01', '1980-06-01'],
    ['1980-06-01', '23:15', '22:32:12', true, '1980-06-02', '1980-06-01'],
    ['1988-01-01', '00:00', '00:17:12', false, '1988-01-01', '1988-01-01'],
    ['2024-06-01', '01:15', '01:32:12', false, '2024-06-01', '2024-06-01'],
  ]) {
    const x = run(day, time)
    assert.deepEqual([x.date, x.time, x.changed, x.before.effective, x.after.effective],
      [day, solar, changed, before, after])
  }
  assert.throws(() => run('1987-12-31', '23:30'), /兩次/)
})

test('Labuan keeps its clock while peninsular Malaysia skips half an hour', () => {
  const args = ['1981-12-31', '23:45']
  assert.throws(() => compare('MY', '吉隆坡 Kuala Lumpur', ...args), /跳過/)
  assert.equal(compare('MY', 'Labuan', ...args).time, '23:25:59')
  assert.equal(compare('TW', '臺北市', '2024-02-09', '22:54').changed, true)
  assert.equal(compare('TW', '臺北市', '2024-02-09', '23:55').changed, false)
})
