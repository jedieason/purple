import test from 'node:test'
import assert from 'node:assert/strict'
import { localOffset } from '../src/birth-place.js'

test('birth date determines total civil offset, including historical DST and half hours', () => {
  for (const [zone, date, expected] of [
    ['Asia/Taipei', '2020-07-01', 8],
    ['Asia/Kuala_Lumpur', '1980-07-01', 7.5],
    ['Asia/Kuala_Lumpur', '2020-07-01', 8],
    ['Asia/Kolkata', '2020-07-01', 5.5],
    ['America/New_York', '2020-07-01', -4],
    ['America/New_York', '2020-01-01', -5],
  ]) assert.equal(localOffset(date, '12:00', zone).hours, expected)
  assert.throws(() => localOffset('2020-03-08', '02:30', 'America/New_York'), /跳過/)
  assert.throws(() => localOffset('2020-11-01', '01:30', 'America/New_York'), /兩次/)
})
