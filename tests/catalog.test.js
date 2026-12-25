import test from 'node:test'
import assert from 'node:assert/strict'
import { birth, marks, stems, at, mod, full } from '../src/chart.js'
import { flights, palaceRead, linked } from '../src/rules.js'
import { flightDB, base, bookSelf, paired } from '../src/library.js'
import { profiles } from '../src/stars.js'
import { natalJi } from '../src/natal-ji.js'

const chart = () => birth({ y: 2000, m: 6, d: 10, time: '10:00', gender: '女' })
// 每次只改待測位置。測試資料庫到畫面的分派，判詞文義須另對原書核驗。
const move = (edge, pos) => ({ ...edge, pos, opp: mod(pos + 6) })
test('十二宮各四化，逐格核對起訖宮，跨層重新定位，空白格不補字', () => {
  const b = chart()
  const seen = new Set()
  let blank = 0
  for (let i = 0; i < 12; i++) {
    const layer = { pos: i }
    for (let src = 0; src < 12; src++) {
      const p = b.palaces[mod(i - src)]
      for (let dst = 0; dst < 12; dst++) {
        p.fly = p.fly.map((e) => move(e, mod(i - dst)))
        const supported =
          [0, 2, 3, 4, 5, 8, 9, 11].includes(src) &&
          dst !== src &&
          !(src === 0 && dst === 6) &&
          !(src === 4 && dst === 10)
        for (const [k, e] of flights(b, layer, src).entries()) {
          assert.deepEqual([e.src, e.dst, e.mark], [src, dst, marks[k]])
          if (!supported) {
            assert.equal(e.meta, undefined)
            blank++
            continue
          }
          assert.equal(e.meta.id, ['E', src, dst, k].join('-'))
          assert.ok(e.meta.text && e.path.startsWith(full(src)) && e.path.includes('→ ' + full(dst)))
          seen.add(e.meta.id)
        }
      }
    }
  }
  assert.equal(seen.size, 344)
  assert.equal(seen.size, 4 * Object.keys(flightDB).length)
  assert.equal(blank, 232 * 12)
})
test('生年、自化及忌星用實坐宮，移到對宮後不可保留舊判詞', () => {
  const b = chart()
  const skip = {
    3: [0, 1, 8],
    5: [1, 2],
    6: [4],
    9: [5, 6, 7, 9],
    10: [0, 1, 3, 5, 6, 7, 8, 9],
    11: [0, 1, 2, 3, 5, 6, 7, 8, 9],
  }
  const seen = new Set()
  const to = (edges, p, k) => edges.map((e, i) => move(e, mod(p.pos + (i === k ? 0 : 6))))
  for (const p of b.palaces) {
    const r = p.role
    for (const [k, star] of '太陽 太陰 廉貞 巨門 天機 文曲 天同 文昌 武曲 貪狼'.split(' ').entries()) {
      b.natal.fly = to(b.fly(stems[k]), p, 3)
      assert.equal(b.natal.fly[3].star, star)
      const lines = () => palaceRead(b, p.pos).filter((e) => e.id.startsWith('ji-'))
      if (skip[r]?.includes(k)) assert.deepEqual(lines(), [])
      else {
        const expected = natalJi[r + '-' + star],
          [line] = lines()
        assert.equal(line.id, 'ji-' + r + '-' + star)
        assert.equal(line.text, expected.text)
        assert.ok(line.proof.includes(star + '化忌坐' + full(r)))
        seen.add(line.id)
      }
      b.natal.fly = to(b.natal.fly, p, -1)
      assert.deepEqual(lines(), [])
    }
    for (const k of [0, 1, 2, 3]) {
      for (const [type, table] of [
        ['birth', base],
        ['self', bookSelf],
      ]) {
        b.natal.fly = to(b.fly('甲'), p, type === 'birth' ? k : -1)
        p.fly = to(p.fly, p, type === 'self' ? k : -1)
        const id = [type, r, k].join('-')
        const line = palaceRead(b, p.pos).find((e) => e.id === id)
        if (type === 'self' && ![2, 4, 10].includes(r)) assert.equal(line.kind, '規則延伸')
        else {
          assert.equal(line.kind, '書義整理')
          assert.equal(line.ref, table[r][0])
          assert.equal(line.text, table[r][k + 1])
          seen.add(id)
        }
        b.natal.fly = to(b.natal.fly, p, -1)
        p.fly = to(p.fly, p, -1)
        assert.ok(!palaceRead(b, p.pos).some((e) => e.id === id))
      }
    }
  }
  assert.equal(seen.size, 93 + 48 + 12)
})
test('十四主星在命官財夫四欄，對宮借星不得讀成實坐；十干各取本層祿忌', () => {
  const b = chart()
  let count = 0
  for (const star of Object.keys(profiles))
    for (const [i, r] of [0, 8, 4, 2].entries()) {
      const p = b.palaces[at(b.natal, r)],
        opp = b.palaces[mod(p.pos + 6)]
      p.main = [star]
      const get = () => palaceRead(b, p.pos).find((e) => e.id === 'star-' + star + '-' + r)
      assert.equal(get().text, profiles[star][i + 2])
      assert.equal(get().kind, '書義整理')
      p.main = []
      // 單獨驗一般借照。原測試盤命帶天魁，另在借命主測試驗證。
      p.minor = []
      opp.main = [star]
      assert.equal(get().kind, '星性延伸')
      assert.notEqual(get().text, profiles[star][i + 2])
      count++
    }
  assert.equal(count, 56)
  const ids = new Set()
  for (const [k, stem] of Array.from(stems).entries()) {
    const edge = b.fly(stem),
      line = linked(b, { name: '流年', stem, fly: edge })
    assert.equal(line.id, 'paired-' + stem)
    assert.deepEqual([line.ref, line.text], paired[k])
    assert.ok(line.proof.includes(edge[0].star + '化祿') && line.proof.includes(edge[3].star + '化忌'))
    ids.add(line.id)
  }
  assert.equal(ids.size, 10)
})
