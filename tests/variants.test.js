import { test } from 'node:test'
import assert from 'node:assert/strict'
import { birth, layers, at, mod } from '../src/chart.js'
import { patterns, overActivityThreshold } from '../src/patterns.js'
const chart = (y, m, d, t) =>
  birth({ y, m, d, time: String(2 * t).padStart(2, '0') + ':00', gender: '男', calendar: 'lunar' })
test('逆水忌特例，保留不同判法及實際否決原因，不能重複報成立', () => {
  for (const [y, m, d, t, ref, why] of [
    [1999, 1, 1, 6, 'D151–152', '天梁生年科'],
    [1999, 7, 14, 0, 'D152', '右弼自化科'],
    ...[16, 4, 8, 6].map((d) => [2001, 1, d, 1, 'D154', '祿存']),
    [2002, 2, 22, 5, 'D155', '左輔生年科'],
    [2002, 4, 3, 0, 'D145–146', '左輔生年科'],
  ]) {
    const b = chart(y, m, d, t),
      r = patterns({ b }),
      v = r.find((v) => v.id === 'reverse.disputed')
    assert.equal(v?.ref, ref)
    assert.equal(v.researchOnly, true)
    assert.ok(r.find((x) => x.id === 'reverse.block')?.proof.includes(why))
    assert.ok(!r.some((x) => x.id === 'reverse.valid'))
  }
})
test('活動宮須超過六個不同位置，六個和同宮重複都不成立', () => {
  const all = Array.from({ length: 6 }, (_, pos) => ({ pos }))
  assert.equal(overActivityThreshold(all), false)
  assert.equal(overActivityThreshold([...all, all[0]]), false)
  assert.equal(overActivityThreshold([...all, { pos: 6 }]), true)
})
test('射出與自化方向不同，對宮自化忌優先於祿權科', () => {
  const b = chart(1996, 2, 3, 4)
  const a = b.palaces[at(b.natal, 8)],
    o = b.palaces[at(b.natal, 2)]
  const get = () => patterns({ b }).find((r) => r.id === 'outward.8')
  a.fly[3].pos = o.pos
  a.fly[3].opp = a.pos
  for (const e of o.fly) {
    e.pos = mod(o.pos + 1)
    e.opp = mod(e.pos + 6)
  }
  assert.equal(get().facts.degree, 0)
  for (const e of o.fly) {
    e.pos = o.pos
    e.opp = a.pos
    assert.equal(get().facts.degree, e.k === 3 ? 2 : 1)
  }
  a.fly[3].pos = a.pos
  a.fly[3].opp = o.pos
  assert.equal(get(), undefined)
})
test('大限命宮有自化且大限遷移射忌才合併判讀', () => {
  const b = chart(1997, 3, 2, 1)
  const c = layers(b, 2025)
  const a = b.palaces[c.decade.pos],
    o = b.palaces[at(c.decade, 6)]
  const get = () => patterns(c).find((r) => r.id === 'outward.decade')
  o.fly[3].pos = a.pos
  o.fly[3].opp = o.pos
  for (const e of a.fly) {
    e.pos = mod(a.pos + 1)
    e.opp = mod(e.pos + 6)
  }
  assert.equal(get(), undefined)
  a.fly[2].pos = a.pos
  a.fly[2].opp = o.pos
  assert.deepEqual(get().facts.local, [2])
  o.fly[3].pos = mod(a.pos + 1)
  o.fly[3].opp = mod(o.pos + 1)
  assert.equal(get(), undefined)
})
