import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluate, plate } from '../scripts/evaluate-chart.mjs'
import { at, birth, period, branches, mod } from '../src/chart.js'
import { chartFacts, factBase } from '../src/fact-base.js'
import { phase } from '../src/windows.js'
import { perspective } from '../src/perspectives.js'
import { reading } from '../src/reading.js'

// 合成資料一律按宮職相對放置。未寫入的干與星刻意保持未知。
function sample(stars = {}, stems = {}, opts = {}, pos = 2) {
  const cells = Array.from({ length: 12 }, () => []),
    letters = Array(12).fill('?')
  for (const [star, r] of Object.entries(stars)) cells[at({ pos }, r)].push(star)
  for (const [r, s] of Object.entries(stems)) letters[at({ pos }, r)] = s
  return { life: branches[pos], stems: letters.join(''), cells, ...opts }
}
function output(result, id, layer, t, r) {
  const row = result.rows.find((x) => x.id === 'chain.' + id)
  assert.ok(row, id)
  assert.ok(result.topics[layer][t].hits.includes(row.index), id)
  assert.ok(result.chart[layer][r].includes(row.index), id)
  assert.equal(row.facts.node, id)
  return row
}
test('或分支未知、排除優先、跨盤引用與重複鍵', () => {
  const f = factBase(),
    no = f.source('test', 1, {}, '', false),
    unknown = f.source('test', 2, {}, '', null),
    yes = f.source('test', 3, { x: 1 }, 'A')
  assert.equal(f.any('one', 1, '', [no, unknown]).ok, null)
  assert.equal(f.any('one', 2, '', [no]).ok, false)
  assert.equal(f.any('one', 3, '', [no, unknown, yes]).ok, true)
  assert.equal(f.rule('both', 1, '', [[yes]], {}, { except: [[unknown]] }).ok, null)
  assert.equal(f.rule('both', 2, '', [[unknown]], {}, { except: [[yes]] }).ok, false)
  assert.throws(() => f.any('one', 4, '', [factBase().source('test', 3, { x: 1 }, 'A')]))
  assert.throws(() => f.source('test', 3, { x: 2 }, 'B'))
})
test('陰陽以比較對象為條件，月層只能承年，財庫與周轉保留原名', () => {
  const f = chartFacts(
    plate(sample({ 廉貞: 1 }, { 4: '甲' }, { year: '甲戌', month: '丁卯', m: 2, monthPos: '寅' })),
  )
  assert.equal(perspective(f, 'sixth', f.n, 0).value.yang[0].role, 0)
  assert.equal(perspective(f, 'trio', f.n).value.yin[0].role, 0)
  assert.equal(perspective(f, 'period', f.n, 0, f.c.timeline[0]), null)
  assert.equal(perspective(f, 'period', f.y, 0, f.c.timeline[0]).value.use[0].layer, 'month.2')
  const e = evaluate(sample({ 廉貞: 1 }, { 4: '甲' }))
  assert.match(output(e, 'circulationRole.natal', '本命', 3, 1).text, /手足.*周轉.*田宅/)
})
test('限末須明示同限的年齡與區間，區間外另外標示', () => {
  for (const [age, state, window] of [
    [30, 'early', false],
    [36, 'early', false],
    [37, 'late', true],
    [39, 'late', true],
    [40, 'outside', null],
    [29, 'outside', null],
    [null, 'unknown', null],
  ]) {
    const q = phase({ age, decade: { range: [30, 39] } })
    assert.equal(q.state, state)
    assert.equal(q.window, window)
  }
  assert.equal(phase({ age: 39, decade: { range: [30, 38] } }).state, 'unknown')
})
test('本人與圖盤互斥，小限、日序和出生月時不作命位', () => {
  const a = sample(
    {},
    {},
    {
      small: '申',
      birthMonth: 7,
      birthHour: '卯',
      year: '己卯',
      month: '丙子',
      monthPos: '戌',
      m: 11,
      dayIndex: 26,
    },
  )
  const c = plate(a)
  assert.deepEqual([c.small, c.b.lunarMonth, c.b.slot, c.dayIndex, c.day], [6, 7, 3, 26, null])
  for (const key of ['small', 'birthMonth', 'dayIndex', 'dayPos', 'decadeIndex', 'gender'])
    assert.throws(() => evaluate({ birth: {}, [key]: 1 }), /分開/)
  assert.throws(() => plate({ ...a, birthMonth: 13 }))
  assert.throws(() => plate({ ...a, month: undefined }))
})
test('年、月、日只按明示的日命看三盤，隨化保留原來源', () => {
  const a = sample(
    { 文曲: 0, 破軍: 0 },
    {},
    { year: '己辰', month: '己卯', monthPos: '辰', m: 2, day: '己亥', dayPos: '辰' },
  )
  const run = evaluate(a)
  assert.deepEqual([run.daily.primary, run.daily.extra, run.daily.total], [9, 9, 18])
  assert.equal(run.daily.marks.filter((x) => x.via === '文曲').length, 3)
  assert.equal(run.chart.流日[5].length, 0)
  assert.deepEqual(run.chart.流日[0], run.topics.流日[6].lines)
  assert.equal(evaluate({ ...a, dayPos: undefined }).daily.total, null)
  assert.equal(evaluate({ ...a, dayPos: '戌' }).daily.total, 12)
  assert.equal(evaluate({ ...a, cells: a.cells.map((z) => z.filter((x) => x !== '破軍')) }).daily.total, null)
})
test('逐星撤回與十二個起點，武貪同坐只加重規模', () => {
  for (let i = 0; i < 12; i++) {
    const run = (p) => evaluate(sample({ 武曲: 0, 貪狼: p, 廉貞: 4 }, {}, { gz: '丙申' }, i))
    const x = run(0),
      z = run(6)
    assert.ok(x.nodes['margin.scale'].ok)
    assert.equal(z.nodes['margin.scale'].ok, false)
    assert.equal(
      x.nodes['deposit.secondary'].ok,
      [...'辰戌丑未'].includes(branches[mod(i - 4)]) ? false : null,
    )
    output(z, 'compensation.income', '本命', 3, 4)
    assert.equal(x.nodes['compensation.income'].ok, true)
    assert.ok(!x.rows.some((q) => q.id === 'chain.compensation.income'))
  }
})
test('夾位左右互換等價。缺一星不撤無關日月夾，不以同側代替兩側', () => {
  for (const [a, z, pass] of [
    [1, 11, true],
    [11, 1, true],
    [1, 1, false],
    [1, 2, false],
  ]) {
    const set = { 太陽: 1, 太陰: 11, 天府: 0, 左輔: 0, 右弼: 0, 文昌: a, 文曲: z }
    const e = evaluate(sample(set))
    assert.equal(e.nodes['configuration.doubleBracket'].ok, pass)
    assert.equal(e.nodes['configuration.estate'].ok, true)
    delete set.文昌
    const q = evaluate(sample(set))
    assert.equal(q.nodes['configuration.doubleBracket'].ok, z === 2 ? false : null)
    output(q, 'configuration.estate', '本命', 5, 0)
  }
})
test('宮干權轉祿必須以實入端續查，借用沖方或錯置起點無效', () => {
  const run = (r, stem) =>
    evaluate(sample({ 破軍: r, 貪狼: 0 }, { 8: '甲', 4: stem, 10: '戊' })).nodes['relay.authority']
  assert.equal(run(4, '戊').ok, true)
  assert.equal(run(10, '戊').ok, false)
  assert.notEqual(run(4, '辛').ok, true)
})
test('授權是明示外情，不能從生忌或同源推導', () => {
  const run = (context) =>
    evaluate(
      sample(
        { 太陰: 6, 巨門: 4, 太陽: 10 },
        { 10: '乙', 8: '丁' },
        { gz: '甲辰', decade: '乙申', context },
        4,
      ),
    )
  const a = run({})
  assert.equal(a.nodes['environment.pair'].ok, true)
  assert.equal(a.nodes['environment.authority'].ok, null)
  assert.equal(run({ 家族決定權: true, 共同同意: false }).nodes['environment.authority'].ok, false)
  assert.equal(run({ 家族決定權: true, 共同同意: true }).nodes['environment.authority'].ok, true)
})
test('月層透過上一層及兩支成立，跨月能撤回。主題、月段與圖格同讀', () => {
  const c = period(birth({ y: 1971, m: 4, d: 21, time: '06:00', gender: '男' }), 2021)
  const model = reading(c)
  for (const [i, m] of c.timeline.entries()) {
    const key = 'month.' + (i + 3)
    const stage = model.reasoning.nodes['stage.travel.' + key]
    assert.ok(stage.parents.includes('stage.travel.year'))
    const section = model.section(0, m)
    const rows = section.lines.filter((x) => x.id.startsWith('chain.travelReading.month.'))
    assert.equal(rows.length, Number(stage.ok))
    if (stage.ok) {
      assert.equal(rows[0].period, m.date)
      assert.equal(rows[0].facts.node, 'travelReading.' + key)
      assert.ok(model.turns(0, m, 6, true).some((x) => x.id === rows[0].id))
    }
  }
  const missing = { ...c, decade: null }
  assert.ok(!reading(missing).all.some((r) => r.id.startsWith('chain.travelReading.')))
})
test('入與沖不互換，流年須到限忌實落宮', () => {
  const run = (role, year) => evaluate(sample({ 太陽: role }, { 4: '甲' }, { decade: '甲子', year }))
  const x = run(6, '己戌')
  output(x, 'bowGroup.decade', '大限', 2, 0)
  output(x, 'bowGroup.year', '流年', 2, 0)
  assert.equal(run(0, '己戌').nodes['bowRoute.0'].ok, false)
  assert.equal(run(6, '己辰').nodes['bowGroup.year'], undefined)
})
test('夫妻立極，外情未知或明示否時撤回。不能只用本人的大限四正', () => {
  const run = (married, r) =>
    evaluate(sample({ 太陽: 2, 天機: r }, { 2: '甲', 8: '戊' }, { decade: '?辰', context: { married } }))
  assert.equal(run(undefined, 8).nodes['relativeTravel.limit'].ok, null)
  assert.equal(run(false, 8).nodes['relativeTravel.limit'].ok, false)
  output(run(true, 8), 'relativeTravel.limit', '大限', 4, 2)
  assert.equal(run(true, 1).nodes['relativeTravel.limit'].ok, false)
})
test('消長須同源且自化，不要求未用星表完整', () => {
  const run = (p) => evaluate(sample({ 天同: 5, 天機: p, 太陰: 5 }, { 5: '丙' }, { gz: '丙申' }))
  const q = run(5)
  assert.equal(q.nodes['balance.natal.010'].value.left, '權')
  output(q, 'balance.natal.010', '本命', 3, 5)
  assert.equal(run(6).nodes['balance.natal.010'], undefined)
})
test('生祿守照兩端重查，自權不列流失，自忌先於自祿，缺星留未知', () => {
  const run = (k) =>
    evaluate(
      sample(
        { 廉貞: 0, 破軍: 6, 武曲: 0, 太陽: 6, 天同: 4, 天機: 4, 文昌: 0 },
        { 0: k, 6: '甲' },
        { gz: '甲寅' },
      ),
    )
  assert.equal(run('丙').nodes['guard.state'].value.level, 3)
  assert.equal(run('甲').nodes['guard.state'].value.level, 3)
  assert.equal(run('?').nodes['guard.state'].ok, null)
})
