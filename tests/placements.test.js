import { test } from 'node:test'
import assert from 'node:assert/strict'
import { birth, branches, mod, at, period, layers, stems } from '../src/chart.js'
import { majorPositions, bookPositions } from '../src/placements.js'
import { patterns } from '../src/patterns.js'
import { spouseFlank } from '../src/letters.js'
import { timing } from '../src/rules.js'

const chart = (y, m, d, t, gender = '男') =>
  birth({ y, m, d, time: String(2 * t).padStart(2, '0') + ':00', gender, calendar: 'lunar' })
const hit = (b, id, year) => patterns(year ? layers(b, year) : { b }).find((r) => r.id === id)
test('紫微起星，整除、奇偶補數、零、負數及超過十二', () => {
  for (const [d, k, z] of [
    [20, 5, '巳'],
    [20, 3, '未'],
    [18, 4, '申'],
    [28, 2, '卯'],
    [3, 4, '丑'],
    [1, 6, '酉'],
    [1, 3, '辰'],
    [1, 4, '亥'],
  ])
    assert.equal(branches[majorPositions(d, k).紫微], z)
  for (const [d, k] of [
    [31, 5],
    [0, 3],
    [1, 7],
    [1.5, 3],
    [2, 1],
  ])
    assert.throws(() => majorPositions(d, k), RangeError)
  for (const [m, h] of [
    [13, 0],
    [0, 12],
    [12, 13],
    [1, -1],
  ])
    assert.throws(() => bookPositions('乙丑', m, 1, h, '男'), RangeError)
  assert.deepEqual(bookPositions('乙丑', 1, 1, 0, '男'), bookPositions('乙丑', 1, 1, 12, '男'))
})
test('六十年干支交叉十二月時，獨立公式和原盤逐星、逐限比對，保留魁鉞次序差異', () => {
  const observed = new Set()
  for (let i = 0; i < 60; i++)
    for (let m = 1; m <= 12; m++) {
      const b = chart(1984 + i, m, 1 + ((i + m * 5) % 29), (i + 5 * m) % 12, m % 2 ? '男' : '女')
      const v = b.book
      assert.deepEqual([v.life, v.body, v.soul, v.bodyMaster], [b.natal.pos, b.bodyPos, b.soul, b.body])
      assert.deepEqual(
        v.limits,
        b.palaces.map(({ pos, range }) => ({ pos, range })).sort((a, b) => a.range[0] - b.range[0]),
      )
      for (const [star, p] of Object.entries(v.stars)) {
        if (star === '命馬') assert.equal(p, b.stars.天馬)
        else if (star === '月馬') assert.equal(branches[p], '申巳寅亥'[(m - 1) % 4])
        else if (star === '白虎') assert.equal(branches[p], branches[(6 + i) % 12])
        else if (star === '息神') assert.equal(p, mod(b.stars.天馬 + 1))
        else if (['天魁', '天鉞'].includes(star)) {
          const tr = star === '天魁' ? '未申酉亥丑子丑寅卯巳' : '丑子亥酉未申未午巳卯'
          assert.equal(branches[p], tr[i % 10])
          if (b.stars[star] !== p) {
            assert.equal(p, b.stars[star === '天魁' ? '天鉞' : '天魁'])
            observed.add(b.yearGZ[0])
          }
        } else assert.equal(p, b.stars[star], b.yearGZ + ' ' + m + ' ' + star)
      }
    }
  assert.deepEqual([...observed], Array.from('甲乙丙辛癸'))
})
test('同一盤的正月、閏月上下半，月馬只隨月支，不能混用命馬或流月命宮', () => {
  const b = chart(1994, 1, 1, 0),
    c = period(b, 2025)
  assert.equal(c.timeline.length, 14)
  assert.equal(new Set(c.timeline.filter((m) => m.n < 0).map((m) => m.horse)).size, 2)
  for (const m of c.timeline) {
    assert.equal(branches[m.horse], '申巳寅亥'[branches.indexOf(m.branch) % 4])
    assert.equal(
      timing(c, 3, m).some((r) => r.id === 'month-horse'),
      m.horse === b.stars.祿存,
    )
    assert.equal(
      timing(c, 1, m).some((r) => r.id === 'month-horse'),
      false,
    )
  }
})
test('左右夾夫妻，實夾、單借、雙借與兩星同側的排除', () => {
  for (const [m, h, k] of [
    [3, 7, 0],
    [2, 3, 1],
    [3, 1, 2],
  ]) {
    const b = chart(1994, m, 1, h)
    assert.equal(spouseFlank(b).borrowed, k)
    assert.ok(hit(b, 'aids.spouse' + k))
    b.stars.右弼 = b.stars.左輔
    assert.equal(spouseFlank(b), null)
    assert.ok(!patterns({ b }).some((v) => v.id.startsWith('aids.spouse')))
  }
})
test('左右夾核心宮，先排除中宮忌及兩側煞忌，混合時不可同報無條件扶持', () => {
  const b = chart(1994, 3, 1, 0),
    i = at(b.natal, 9)
  const j = b.natal.fly[3]
  for (const star of ['擎羊', '陀羅', '地空', '地劫', '火星', '鈴星']) b.stars[star] = mod(i + 4)
  const state = () =>
    patterns({ b })
      .filter((v) => v.facts.r === 9 && ['aids.flank', 'aids.mixed'].includes(v.id))
      .map((v) => v.id)
  j.pos = mod(i + 2)
  assert.deepEqual(state(), ['aids.flank'])
  j.pos = i
  assert.deepEqual(state(), ['aids.mixed'])
  b.stars.火星 = mod(i + 1)
  assert.deepEqual(hit(b, 'aids.mixed').facts.dangers, ['火星'])
  j.pos = mod(i + 2)
  assert.deepEqual(state(), ['aids.mixed'])
})
test('甲限太陽忌，缺同星祿只留限制，移開忌星則整條不成立', () => {
  const b = chart(2002, 1, 5, 6)
  const read = () => hit(b, 'flank.home', 2086)
  assert.equal(read().facts.relief, true)
  const p = b.palaces[at(b.natal, 10)]
  p.fly[0].pos = mod(p.fly[0].pos + 1)
  assert.equal(read().facts.relief, false)
  assert.doesNotMatch(read().text, /放慢步調/)
  b.palaces[at(b.natal, 4)].fly[3].pos = mod(b.stars.太陽 + 1)
  assert.equal(read(), undefined)
})
test('甲年祿馬疊大福，忌入、回沖、收藏分開判斷', () => {
  const b = chart(2004, 6, 10, 10)
  const year = b.lunarYear + b.book.limits[3].range[0] - 1
  const read = () => hit(b, 'travel.partners', year)
  assert.equal(read().facts.strike, true)
  assert.equal(read().facts.retain, true)
  const d = layers(b, year).decade
  b.palaces[at(d, 8)].fly[3].pos = mod(at(b.natal, 4) + 1)
  assert.equal(read().facts.retain, false)
  assert.doesNotMatch(read().text, /仍有收回/)
  b.palaces[at(d, 4)].fly[3].pos = at(d, 4)
  assert.equal(read().facts.strike, false)
  assert.doesNotMatch(read().text, /卡住/)
  assert.equal(hit(b, 'travel.partners', year - 1), undefined)
})
test('同盤跨限，昌曲的兩條忌缺一即不得套用原例', () => {
  const b = chart(2001, 5, 6, 9)
  assert.ok(hit(b, 'letters.gate', 2026))
  assert.ok(hit(b, 'letters.return', 2036))
  assert.equal(hit(b, 'letters.gate', 2036), undefined)
  b.palaces[at(b.natal, 10)].fly[3].opp = at(b.natal, 3)
  for (const id of ['letters.gate', 'letters.return', 'letters.spouse'])
    for (const y of [2026, 2036]) assert.equal(hit(b, id, y), undefined)
})
test('生昌同度還要合命身或父疾，公職遇對宮空劫採附帶條件', () => {
  const b = chart(1994, 1, 1, 1)
  assert.deepEqual(hit(b, 'letters.school').facts.peers, ['文曲'])
  b.book.stars.文曲 = mod(b.natal.chang + 1)
  assert.equal(hit(b, 'letters.school'), undefined)
  const v = chart(1994, 2, 1, 0)
  assert.equal(hit(v, 'letters.public').state, 'conditional')
  for (const name of ['地空', '地劫']) v.stars[name] = v.natal.chang
  assert.equal(hit(v, 'letters.public').state, 'match')
})
test('十干移動祿存與大限、流年忌交叉，逐層驗證且不得回寫生年', () => {
  const b = chart(1994, 1, 1, 0)
  for (let year = 1994; year < 2024; year++) {
    const c = layers(b, year),
      g = [b.natal, c.decade, c.year]
    const results = patterns(c)
    for (const [k, id] of [
      [1, 'flank.decade'],
      [2, 'flank.year'],
    ]) {
      const wanted = new Set()
      for (let i = 0; i <= k; i++)
        for (let j = 0; j <= k; j++)
          if (Math.max(i, j) === k && g[i] && g[j]) {
            const pos = branches.indexOf('寅卯巳午巳午申酉亥子'[stems.indexOf(g[i].stem)])
            if (g[j].fly[3].pos === pos) wanted.add(pos)
          }
      assert.deepEqual(
        results
          .filter((r) => r.id === id)
          .map((v) => v.facts.i)
          .sort(),
        [...wanted].sort(),
      )
    }
  }
})
