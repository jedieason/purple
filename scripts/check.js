import { moreRules, lens } from '../src/synthesis.js'
import assert from 'node:assert/strict'
import { birth, period, mod, roles, branches } from '../src/chart.js'
import { exam, trend, palaceRead, timing, topics, flights } from '../src/rules.js'
import { astro } from 'iztro'
import { flightDB } from '../src/library.js'
const paired = new Set()
const conditional = new Set()
const hit = new Set(),
  support = new Set()
let cases = 0,
  months = 0,
  observations = 0
for (let y = 1950; y < 2010; y++)
  for (const gender of ['女', '男'])
    for (let t = 0; t < 13; t++) {
      const m = ((y + t) % 12) + 1,
        d = ((y + 3 * t) % 27) + 1
      const b = birth({ y, m, d, time: String(t === 12 ? 23 : t * 2).padStart(2, '0') + ':30', gender })
      const c = period(b, 2026 - (y % 10))
      const a = astro.bySolar(b.solar, t, gender, true, 'zh-TW')
      assert.equal(new Set(b.palaces.map((p) => p.role)).size, 12)
      for (const p of b.palaces) {
        const rows = palaceRead(b, p.pos)
        assert.ok(rows.length)
        for (const row of rows) if (row.id.startsWith('combination-')) paired.add(row.id)
        for (const e of flights(b, b.natal, p.role)) {
          assert.ok(Number.isInteger(e.pos) && e.opp === mod(e.pos + 6))
          const expected = flightDB[e.src + '-' + e.dst]?.[e.k]
          if (expected) {
            assert.equal(e.meta, expected)
            hit.add(e.meta.id)
          } else if (e.meta) {
            assert.ok([1, 6, 7, 10].includes(e.src))
            assert.equal(e.meta.id, ['flight', e.src, e.dst, e.k].join('-'))
            conditional.add(e.meta.id)
          }
        }
      }
      for (const x of [c.decade, c.year, ...c.timeline]) {
        for (const e of exam(c, x)) support.add(e.id)
        for (const t of topics.keys()) {
          const tr = trend(c, t, x),
            data = [tr, timing(c, t, x), lens(c, t, x, tr), moreRules(c, t, x, tr)]
          assert.ok(!/undefined|NaN/.test(JSON.stringify(data)))
          observations++
        }
      }
      for (const x of c.timeline) {
        const h = a.horoscope(x.date, 6)
        assert.equal(h.monthly.index, x.pos)
        assert.equal(h.decadal.index, c.decade.pos)
        assert.equal(h.yearly.index, c.year.pos)
        assert.equal(h.age.nominalAge, c.age)
        months++
      }
      cases++
    }
assert.equal(hit.size, Object.keys(flightDB).length * 4)
console.log({
  cases,
  months,
  observations,
  combinationsReached: paired.size,
  DB: Object.keys(flightDB).length * 4,
  reached: hit.size,
  conditional: [...conditional].sort(),
  exam: support,
})
