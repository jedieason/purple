import test from 'node:test'
import assert from 'node:assert/strict'
import { birth, layers, mod } from '../src/chart.js'
import { patterns } from '../src/patterns.js'

// 真實可排日期做正例，預期的「留下什麼」取自 D137–139。負例只挪走一條自化。
// 這組測試是條件分支檢查，不計入書中命例重排。
test('祿權科忌同宮的十二個分支，缺本宮自化就不得沿用', () => {
  const fixtures = [
    ['010', 1994, 10, 0, 1999, '權'],
    ['011', 1995, 2, 0, 1999, '祿'],
    ['020', 1994, 4, 0, 2039, '科'],
    ['022', 1994, 7, 6, 2069, '祿'],
    ['030', 1994, 16, 2, 2035, '忌'],
    ['033', 1994, 16, 2, 2035, '祿忌交戰'],
    ['121', 1994, 18, 2, 2005, '科'],
    ['122', 1994, 7, 6, 2079, '權'],
    ['131', 1994, 2, 0, 2009, '忌'],
    ['133', 1994, 2, 0, 2009, '權忌加重'],
    ['232', 1994, 3, 0, 2039, '忌'],
    ['233', 1994, 3, 0, 2039, '科忌加重'],
  ]
  for (const [key, y, d, h, end, want] of fixtures) {
    const b = birth({ calendar: 'lunar', gender: '男', y, m: 1, d, time: String(h).padStart(2, '0') + ':00' })
    const c = layers(b, end)
    const hit = patterns(c).find((v) => v.id === 'double.' + key)
    assert.equal(hit?.facts.left, want, key)
    const { i, k } = hit.facts
    assert.equal(b.palaces[i].fly[k].pos, i)
    const palace = b.palaces[i]
    const adjusted = {
      ...palace,
      fly: palace.fly.map((e) => (e.k === k ? { ...e, pos: mod(i + 1), opp: mod(i + 7) } : e)),
    }
    const copy = { ...c, b: { ...b, palaces: b.palaces.map((p) => (p.pos === i ? adjusted : p)) } }
    assert.ok(!patterns(copy).some((v) => v.id === hit.id && v.facts.i === i && v.scope === hit.scope))
  }
})
test('跨時區進修的判斷須同時符合遷移生忌與自化科', () => {
  const b = birth({ calendar: 'lunar', gender: '女', y: 2003, m: 1, d: 6, time: '10:00' })
  const c = layers(b, 2036)
  assert.ok(patterns(c).some((e) => e.id === 'study.far'))
  const i = b.natal.fly[3].pos
  const k = b.palaces[i].fly[2]
  assert.equal(k.pos, i)
  const before = b.palaces[i]
  b.palaces[i] = {
    ...before,
    fly: before.fly.map((v) => (v.k === 2 ? { ...v, pos: mod(i + 1), opp: mod(i + 7) } : v)),
  }
  const rules = patterns(c)
  assert.ok(!rules.some((e) => e.id === 'study.far'))
  assert.ok(rules.some((e) => e.id === 'study.late'))
})
