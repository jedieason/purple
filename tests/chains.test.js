import test from 'node:test'
import assert from 'node:assert/strict'
import { birth, period, branches, at, mod, roleOf } from '../src/chart.js'
import { factBase, chartFacts } from '../src/fact-base.js'
import { frameLink } from '../src/frames.js'
import { infer } from '../src/inference.js'
import { reading } from '../src/reading.js'
import { pivotPath, activation } from '../src/turns.js'
import { concerns, axisCount } from '../src/axis-count.js'
import { jumps } from '../src/jumps.js'
import { follow } from '../src/changes.js'
import { plate, evaluate } from '../scripts/evaluate-chart.mjs'

const born = (y = 1981, d = 21, yr = 2021) => period(birth({ gender: '男', y, m: 4, d, time: '06:00' }), yr)
const pick = (c, type) => Object.values(infer(c).nodes).filter((x) => x.type === type && x.ok)
const has = (c, type) => pick(c, type).length > 0
// 以任意命位為原點旋轉圖格，角色座標固定。未列的格子保持未知。
function fixture({ life = 0, limit = 3, stems = {}, stars = {}, year, clock, context = {} } = {}) {
  const cells = Array.from({ length: 12 }, () => []),
    s = Array(12).fill('?')
  const shift = (r) => mod(life - r)
  for (const [name, r] of Object.entries(stars)) if (r != null) cells[shift(r)].push(name)
  for (const [r, stem] of Object.entries(stems)) s[shift(r)] = stem
  return {
    life: branches[life],
    cells,
    stems: s.join(''),
    decade: limit == null ? null : s[shift(limit)] + branches[shift(limit)],
    gz: clock,
    year,
    context,
  }
}

test('變數以本次規則為界，真、否定、未知、例外和附帶證據分開', () => {
  const f = factBase(),
    a = f.source('x', 1, { pos: 1 }, '甲'),
    b = f.source('x', 2, { pos: 2 }, '乙'),
    u = f.source('x', 3, null, '', null)
  const join = [
    [a, { pos: '$spot' }],
    [b, { pos: '$spot' }],
  ]
  assert.equal(f.rule('join', 1, 'test', join, {}).ok, false)
  const x = f.rule('known', 2, 'test', [[b, { pos: '$spot' }]], (v) => ({ at: v.$spot }), { also: [[u]] })
  assert.equal(x.value.at, 2)
  assert.equal(f.rule('test', 1, 'test', [[x]], {}, { except: [[u]] }).ok, null)
  assert.equal(f.rule('test', 2, 'test', [[x]], {}, { except: [[a, { pos: 1 }]] }).ok, false)
  assert.equal(f.rule('test', 3, 'test', [[x]], {}, { except: [[a, { pos: 2 }]] }).ok, true)
  assert.equal(f.select('known', { at: 2 })[0], x)
  assert.throws(() => f.rule('cycle', 1, 'test', [[{ ...x }]], {}))
  assert.throws(() => f.source('x', 2, { pos: 1 }, '甲'))
})

test('宮干、年干身份與同一實飛多層投射，重複取值不重計', () => {
  const c = born(),
    f = chartFacts(c),
    a = f.ray(f.d, 8, 3)
  assert.equal(a, f.ray(f.n, roleOf(f.n, at(f.d, 8)), 3))
  const views = [f.n, f.d, f.y, c.timeline[1]].map((g) => f.view(a, g))
  assert.equal(new Set(views.map((x) => x.value.edge)).size, 1)
  assert.equal(new Set(views.map((x) => x.value.dst)).size > 1, true)
  assert.notEqual(f.ray(f.y, 0, 3, true), f.ray(f.y, 0, 3))
  assert.notEqual(f.ray(c.timeline[0], 0, 3, true), f.ray(c.timeline[1], 0, 3, true))
  assert.equal(pick(c, 'sharedAxis')[0].roots.length, 1)
})

test('十二起點的第六、八、九、十位和承接，不能跨越循環', () => {
  const { b, decade } = born()
  for (const g of [b.natal, decade])
    for (let r = 0; r < 12; r++) {
      for (const ordinal of [6, 8, 9, 10]) {
        const s = pivotPath(b, g, r, [ordinal]).trail[0]
        assert.equal(s.role, mod(r + ordinal - 1))
        assert.equal(s.natal, roleOf(b.natal, s.pos))
      }
      assert.equal(pivotPath(b, g, r, [6, 6]).trail[1].role, mod(r + 10))
      assert.equal(pivotPath(b, g, r, [3, 3, 3, 3, 3, 3, 3]).status, 'cycle')
    }
  assert.equal(pivotPath(b, decade, 0, [13]), null)
})

test('同一相對位置需另有實飛或重疊，缺射源時不推定', () => {
  const plain = plate(fixture({ stems: { 4: '甲' }, stars: { 廉貞: 2, 破軍: 2, 武曲: 7, 太陽: 6 } }))
  assert.equal(frameLink(plain, plain.b.natal, 4, [10]).ok, false)
  const cash = plate(fixture({ stems: { 4: '甲' }, stars: { 廉貞: 1 } }))
  assert.equal(frameLink(cash, cash.b.natal, 4, [10]).ok, true)
  assert.ok(
    reading(cash)
      .section(3, cash.b.natal)
      .hits.some((x) => x.head.includes('小財庫')),
  )
  const missing = plate(fixture())
  assert.equal(frameLink(missing, missing.b.natal, 4, [10]).ok, null)
})

test('大命到子女，疊本官即可，缺無關星不應使實證失效', () => {
  const c = plate(fixture({ limit: 8, stems: { 8: '甲' }, stars: { 太陽: 11 } }))
  assert.equal(activation(c.b, c.decade, c.b.natal, 0, 3, 8).ok, true)
  assert.ok(has(c, 'cooperation'))
  assert.equal(
    has(plate(fixture({ limit: 8, stems: { 8: '甲' }, stars: { 太陽: 5 } })), 'cooperation'),
    false,
  )
})

test('連結要求同一發射，對照與別宮同干都不能代入', () => {
  const data = { limit: 4, stems: { 4: '甲', 3: '甲' }, stars: { 太陽: 3, 廉貞: 8, 破軍: 5, 武曲: 7 } }
  assert.ok(has(plate(fixture(data)), 'cooperation'))
  for (const r of [2, 1, null]) {
    const c = plate(fixture({ ...data, stars: { ...data.stars, 廉貞: r } }))
    assert.equal(has(c, 'cooperation'), false)
  }
})

test('同一落兄弟，由官、父、夫發射才各自成立，不能倒推', () => {
  const c = plate(
    fixture({ limit: null, stems: { 8: '甲', 11: '壬', 2: '戊' }, stars: { 太陽: 1, 天梁: 1, 貪狼: 1 } }),
  )
  assert.deepEqual(
    pick(c, 'usage')
      .map((n) => n.value.identity)
      .sort(),
    ['團隊內部', '母親', '伴侶的長輩'].sort(),
  )
  const reversed = plate(fixture({ stems: { 1: '甲' }, stars: { 太陽: 8 }, limit: null }))
  assert.equal(has(reversed, 'usage'), false)
})

test('工作回沖換命位與入沖邊界，撤掉起線仍保留另一路徑', () => {
  const data = {
    limit: 9,
    stems: { 8: '甲', 9: '乙', 6: '丙', 5: '壬' },
    stars: { 太陽: 3, 太陰: 6, 廉貞: 3, 武曲: 4 },
  }
  for (let life = 0; life < 12; life++) {
    const c = plate(fixture({ ...data, life }))
    assert.ok(has(c, 'workBalance'))
    const r = reading(c),
      a = r.section(2, c.decade).hits.filter((x) => x.facts.node?.startsWith('work'))
    assert.equal(a.length, 1)
    assert.ok(r.turns(2, c.decade, 8, true).some((x) => x.id === a[0].id))
  }
  const change = (star, r) => plate(fixture({ ...data, stars: { ...data.stars, [star]: r } }))
  assert.equal(pick(change('太陽', 9), 'impact')[0].value.side, 'dst')
  assert.equal(has(change('太陽', 9), 'workBalance'), false)
  assert.equal(has(change('廉貞', 5), 'workBalance'), false)
  assert.ok(has(change('太陽', null), 'sharedAxis'))
  assert.equal(has(change('武曲', 7), 'sharedAxis'), false)
})

test('夫星夾位與配偶宮自忌分開，錯方向、撤星、換層即撤回', () => {
  const data = { limit: 4, stems: { 4: '甲', 6: '乙' }, stars: { 太陽: 5, 太陰: 6 } }
  const c = plate(fixture(data))
  assert.ok(has(c, 'isolation'))
  const removed = plate(fixture({ ...data, stars: { 太陽: 5 } }))
  assert.ok(has(removed, 'spouseImage'))
  assert.equal(has(removed, 'isolation'), false)
  for (const pos of [3, 6, 11])
    assert.equal(has(plate(fixture({ ...data, stars: { 太陽: pos, 太陰: 6 } })), 'isolation'), false)
  assert.equal(has(plate(fixture({ ...data, limit: 6 })), 'isolation'), false)
})

test('印信取象分支，無持有資料、例外材質及限起年各自檢驗', () => {
  const data = { limit: 1, stems: { 5: '壬' }, stars: { 武曲: 5, 天相: 5 }, year: '甲戌' }
  const make = (context) => plate(fixture({ ...data, context }))
  const check = (context) => infer(make(context)).nodes['passed.decade'].ok
  assert.ok(has(make({}), 'symbol'))
  assert.equal(check({}), null)
  assert.equal(check({ hasSeal: false }), false)
  for (const sealMaterial of ['木', '牛角'])
    assert.equal(check({ hasSeal: true, sealMaterial, elapsedYears: 3 }), false)
  const supplied = { hasSeal: true, sealMaterial: '其他' }
  assert.equal(check(supplied), null)
  assert.equal(check({ ...supplied, elapsedYears: 0 }), false)
  assert.equal(check({ ...supplied, elapsedYears: 1 }), true)
  assert.equal(check({ ...supplied, elapsedYears: 10 }), null)
  assert.equal(has(plate(fixture({ ...data, stars: { 武曲: 5, 天相: 11 } })), 'symbol'), false)
})

test('進退兩方向，下一個同類自化才續跳，移宮干阻斷', () => {
  for (const step of [2, -2]) {
    const via = mod(-step),
      last = mod(-2 * step)
    const data = { stems: { 0: '甲', [via]: '甲', [last]: '乙' }, stars: { 廉貞: via, 天機: last } }
    const first = jumps(plate(fixture(data)).b).find((x) => x.k === 0 && x.path[0] === 0)
    assert.equal(first.step, step)
    assert.deepEqual(first.path, [0, mod(step), mod(2 * step), mod(3 * step)])
    const next = plate(fixture({ ...data, stems: { ...data.stems, [via]: '戊' } }))
    assert.ok(!jumps(next.b).some((x) => x.path[0] === 0))
  }
})

test('射出祿不等於自化，馬祿和日月均為額外條件', () => {
  const stars = { 太陽: 10, 太陰: 4, 天機: 0 }
  const data = { stems: { 2: '乙', 0: '乙', 4: '庚', 10: '甲' }, clock: '丁卯', stars }
  const make = (changes) => plate(fixture({ ...data, ...changes }))
  assert.ok(has(make({}), 'alternation'))
  const noJump = make({ stems: { ...data.stems, 2: '甲' } })
  assert.ok(has(noJump, 'receiver'))
  assert.equal(has(noJump, 'alternation'), false)
  assert.equal(has(make({ clock: '丙寅' }), 'outgoing'), false)
  assert.equal(has(make({ stems: { ...data.stems, 10: '丁' } }), 'receiver'), false)
})

test('剛柔四象有各自前提，外出背景的三值不得混淆', () => {
  for (const [y, d, name] of [
    [1982, 1, '剛性柔化'],
    [2005, 2, '柔性軟化'],
    [2005, 1, '剛性烈化'],
    [1999, 3, '柔性剛化'],
  ])
    assert.ok(pick(born(y, d), 'disposition').some((x) => x.value.name === name && x.value.applied))
  const c = born(1997, 3)
  const rows = (oftenAway) =>
    pick({ ...c, context: { oftenAway } }, 'disposition').filter((x) => x.value.name === '柔性剛化')
  assert.equal(rows(undefined)[0].value.applied, false)
  assert.equal(rows(false).length, 0)
  assert.equal(rows(true)[0].value.applied, true)
})

test('隨化只增命父福對應數，不能增加六軸主化數或覆寫宮干', () => {
  const c = born(1971),
    m = c.timeline[3],
    before = JSON.stringify(c)
  const data = concerns(c, m)
  assert.deepEqual([data.primary, data.increment, data.count], [2, 1, 3])
  assert.equal(
    axisCount(c, m).totals.reduce((a, z) => a + z),
    36,
  )
  const r = reading(c),
    line = r.section(6, m).lines.find((x) => x.id === 'concerns.three')
  assert.ok(r.reasoning.nodes[line.facts.node].ok)
  assert.ok(r.turns(6, m, 5, true).some((x) => x.id === line.id))
  assert.ok(!r.section(6, c.timeline[4]).lines.some((x) => x.text === line.text))
  assert.equal(JSON.stringify(c), before)
  for (const [star, other] of [
    ['文曲', '破軍'],
    ['文昌', '七殺'],
  ]) {
    assert.equal(follow(c.b, { star, k: 3 }).edge.star, other)
    assert.equal(follow(c.b, { star, k: 1 }).state, 'none')
  }
})

test('跨層投射只保留一個根，證明中的轉化遇早停不再前進', () => {
  const c = born(),
    f = infer(c)
  for (const x of Object.values(f.nodes)) {
    if (!x.type) continue
    assert.equal(new Set(x.roots).size, x.roots.length)
    assert.ok(x.parents.every((id) => f.nodes[id]))
    if (x.type === 'turn' && x.ok && x.value.terminal)
      assert.ok(!f.nodes[['turn', x.value.src, x.value.first, x.value.index + 1].join('.')])
  }
})

test('圖盤輸入與生日互斥，重星不任選，查詢底層不算通過主題', () => {
  const raw = fixture({ stars: { 天相: 3 }, stems: { 3: '乙' } })
  raw.cells[0].push('天相')
  const example = evaluate(raw)
  assert.deepEqual(example.duplicate, ['天相'])
  assert.equal(example.nodes['seat.天相'].ok, null)
  assert.equal(example.topics.本命.length, 7)
  assert.equal(example.chart.本命.length, 12)
  assert.throws(() => evaluate({ ...raw, birth: {} }))
  const full = evaluate({ birth: { y: 1981, m: 4, d: 21, time: '06:00', gender: '男' }, targetYear: 2021 })
  assert.ok(full.topics.大限[2].hits.some((i) => full.rows[i].id.startsWith('chain.sharedAxis')))
  assert.ok(Object.keys(full.topics).length >= 15)
})
