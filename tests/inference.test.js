// 全為合成輸入。調整宮干、位置的反事例只驗證條件，不當作曆法可排出的生日。
import test from 'node:test'
import assert from 'node:assert/strict'
import { birth, period, mod, at, roleOf } from '../src/chart.js'
import { deductions, fact, observations } from '../src/inference-core.js'
import { infer } from '../src/inference.js'
import { reading } from '../src/reading.js'
import { axisCount, concerns } from '../src/axis-count.js'
import { fineTime } from '../src/chronology.js'
import { patterns } from '../src/patterns.js'
import { combinations } from '../src/interactions.js'
const base = (y = 1990, ty = 2021) => period(birth({ gender: '男', y, m: 4, d: 21, time: '06:00' }), ty)
const node = (c, id) => infer(c).nodes[id]
const has = (list, id) => list.some((row) => row.id === 'infer.' + id)
function move(b, name, target) {
  for (const p of b.palaces)
    for (const k of ['main', 'minor', 'other']) {
      if (!p[k].includes(name)) continue
      p[k].splice(p[k].indexOf(name), 1)
      if (target != null) b.palaces[target][k].push(name)
      if (target == null) delete b.stars[name]
      else b.stars[name] = target
      return
    }
  throw Error(name)
}
function arrange(start, stars, stems, decade, year) {
  const { b } = base()
  const pos = (r) => mod(start - r)
  b.natal.pos = start
  for (const p of b.palaces) p.role = roleOf(b.natal, p.pos)
  for (const [star, r] of Object.entries(stars)) move(b, star, r == null ? null : pos(r))
  function set(p, stem) {
    p.stem = stem
    p.fly = b.fly(stem)
    return p
  }
  for (const p of b.palaces) {
    set(p, stems[p.role] || p.stem)
    p.label = p.stem + p.branch
  }
  set(b.natal, stems.birth || b.natal.stem)
  const d = decade == null ? null : { ...b.palaces[pos(decade)], range: null, name: '大限' }
  return { b, decade: d, year: year && set({ pos: pos(year[0]), name: '流年' }, year[1]) }
}
test('推論圖保留反證、未知、附帶與排除，不把未知的例外當作不存在', () => {
  const { derive, result } = deductions()
  derive('a', 'A6', [fact('有', true)], { except: [fact('未查明', null)] })
  derive('b', 'A6', ['a', fact('不符', false)])
  derive('c', 'A6', [fact('符合', true)], { also: ['a'], except: ['b'] })
  const { nodes: n } = result()
  assert.equal(n.a.ok, null)
  assert.deepEqual(n.a.missing, ['未查明'])
  assert.equal(n.b.ok, false)
  assert.deepEqual(n.b.blocked, ['不符'])
  assert.equal(n.c.ok, true)
  assert.throws(() => derive('c', 'x', []), /重複/)
  assert.throws(() => derive('d', 'x', ['d']), /循環/)
})
test('不同發射者即使同干同落點也不能拼成同源', () => {
  const f = deductions(),
    o = observations(base())
  const a = o.b.palaces[0],
    z = o.b.palaces[10]
  assert.equal(a.stem, z.stem)
  const edge = (p, k) => o.edge(o.n, p.role, k, {}, { src: 'from' })
  assert.equal(f.derive('same', 'C473', [edge(a, 0), edge(a, 3)]).ok, true)
  assert.deepEqual(f.derive('different', 'C473', [edge(a, 0), edge(z, 3)]).blocked, ['src'])
})
test('同一條梁巨合論在不同起點成立，僅對應主題的大限覆蓋上位命題', () => {
  for (const start of [0, 5, 9]) {
    const c = arrange(start, { 天梁: 0, 巨門: 2, 祿存: 2 }, { 0: '乙', 2: '癸' }, 2)
    const m = infer(c),
      a = m.nodes['voice.tension']
    assert.equal(a.ok, true)
    assert.equal(a.bindings.speaker, at(c.b.natal, 2))
    assert.match(a.proof, /天梁.*巨門.*祿存/s)
    assert.ok(has(m.rows, 'voice.tension') && !has(m.rows, 'voice.partner') && has(m.rows, 'reserve.partner'))
    assert.equal(m.overrides['decade/voice.partner/4'], 'voice.tension')
    move(c.b, '祿存', start)
    assert.equal(node(c, 'voice.tension').ok, false)
    assert.ok(has(infer(c).rows, 'voice.partner'))
  }
})
test('權的發射宮、實坐和時層不可互代，缺星和坐錯分開記', () => {
  const c = arrange(7, { 天梁: 0, 巨門: 2, 祿存: 2 }, { 0: '乙', 2: '癸' }, 2)
  const p = c.b.palaces[c.decade.pos]
  p.stem = '甲'
  assert.equal(node(c, 'voice.argument').ok, null)
  p.fly = c.b.fly('甲')
  assert.equal(node(c, 'voice.argument').ok, false)
  p.stem = '癸'
  p.fly = c.b.fly('癸')
  assert.equal(node({ ...c, decade: null }, 'voice.tension').ok, null)
  move(c.b, '天梁', null)
  assert.equal(node(c, 'voice.lead').ok, null)
})
test('財星借義接到官祿同源的祿因忌果，文曲只限制完整前限鏈', () => {
  const c = arrange(
    8,
    { 武曲: 0, 文曲: 0, 太陽: 11, 廉貞: 4, 天機: 9, 天梁: 3, 太陰: 7 },
    { 0: '壬', 4: '戊', 8: '甲', 9: '乙', birth: '戊' },
    8,
  )
  c.previous = { ...c.b.palaces[at(c.b.natal, 9)], name: '前一大限' }
  assert.equal(node(c, 'home.past.sequence').ok, true)
  assert.equal(node({ ...c, previous: null }, 'home.past.sequence').ok, null)
  move(c.b, '文曲', 0)
  assert.equal(node(c, 'money.intent').ok, true)
  assert.equal(node(c, 'home.past.sequence').ok, false)
  move(c.b, '太陽', null)
  assert.equal(node(c, 'money.intent').ok, null)
  assert.equal(node(c, 'money.overlay').ok, true)
})
test('夫妻為用，第六位為體，運限和太歲不可用首限或宮干替代', () => {
  const c = arrange(
    2,
    { 太陽: 7, 破軍: 2, 天機: 5, 文曲: 5, 巨門: 9, 貪狼: 10 },
    { birth: '戊', 2: '甲', 9: '己', 11: '丁', 5: '癸' },
    9,
    [3, '己'],
  )
  const a = infer(c).nodes
  assert.equal(a['year.dialogue'].ok, true)
  assert.equal(a['partner.太陽.body'].bindings.image, at(c.b.natal, 7))
  assert.equal(a['year.words'].checks[0].value.source, '太歲干')
  assert.equal(a['year.words'].checks[0].value.clash, 8)
  assert.equal(a['partner.太陽'].checks[0].value.clash, 1)
  assert.notEqual(node({ ...c, decade: { ...c.decade, pos: 2 } }, 'year.dialogue').ok, true)
  assert.equal(node({ ...c, year: null }, 'year.dialogue').ok, null)
  move(c.b, '破軍', null)
  assert.equal(node(c, 'year.dialogue').ok, null)
  assert.ok(has(infer(c).rows, 'year.echo'))
})
test('大限兄友分清忌入友和沖兄，羊陀缺一不取夾', () => {
  const c = arrange(
    3,
    { 天機: 4, 廉貞: 11, 文曲: 6, 文昌: 2, 陀羅: 7, 擎羊: 5 },
    { 9: '戊', 11: '丙', 6: '辛' },
    9,
    [4, '己'],
  )
  const a = node(c, 'partner.gap').checks[0].value
  assert.deepEqual([a.natal, a.natalOpp, a.dst, a.clash], [4, 10, 7, 1])
  assert.ok(node(c, 'year.bound').ok)
  move(c.b, '擎羊', null)
  assert.equal(node(c, 'year.bound').ok, null)
  assert.ok(node(c, 'partner.distance').ok)
})
test('兄弟宮自化只撤回牽累，天機權仍從生年判斷', () => {
  const c = arrange(4, { 天機: 1, 太陽: 0, 破軍: 5, 廉貞: 6, 武曲: 8 }, { birth: '丙', 1: '甲' })
  assert.ok(node(c, 'brother.cost').ok)
  move(c.b, '破軍', 3)
  const p = c.b.palaces[3]
  p.fly = c.b.fly(p.stem)
  assert.equal(node(c, 'brother.cost').ok, false)
  assert.equal(node(c, 'brother.debate').ok, true)
})
test('生年忌星須在實宮，借到對面不複製；單化遇多化暫停套通義', () => {
  const c = arrange(5, { 巨門: 10 }, { birth: '丁' })
  assert.equal(node(c, 'burden.10.巨門').ok, true)
  assert.equal(node(c, 'burden.11.巨門').ok, false)
  const d = base(1982),
    a = node(d, 'pair.0')
  assert.ok(a.ok)
  const [p, z] = a.checks[0].value.local
  assert.equal(z, undefined)
  const k = d.b.natal.fly.find((e) => e.pos === d.b.natal.pos).k
  assert.equal(combinations['0-' + k + '-' + p], undefined)
  const extra = d.b.natal.fly.find((e) => e.k !== k)
  move(d.b, extra.star, d.b.natal.pos)
  d.b.natal.fly = d.b.fly(d.b.natal.stem)
  assert.notEqual(node(d, 'pair.0').ok, true)
})
test('二轉到友遇自科即停，來源換到別限就撤回交集', () => {
  const b = birth({ gender: '男', y: 1949, m: 7, d: 31, time: '16:00' })
  const c = period(b, 1982),
    m = reading(c)
  for (const key of ['relay.life', 'relay.peer']) {
    const route = m.reasoning.nodes[key].checks[0].value
    assert.equal(route.status, 'stopped')
    assert.equal(route.steps.length, 2)
    assert.match(route.stops.join(), /自化科/)
  }
  assert.ok(has(m.section(3, c.decade).hits, 'relay.shared'))
  assert.ok(!has(patterns(period(b, 1975)), 'relay.shared'))
})
test('完整生日經生日表、主題、盤格及分月共用結論，命身拆開只撤回空劫合論', () => {
  const b = birth({ y: 1976, m: 10, d: 10, calendar: 'lunar', gender: '男', time: '12:00' })
  const c = period(b, 2002),
    m = reading(c)
  assert.equal(b.solar, '1976-11-30')
  assert.ok(has(m.section(0, b.natal).hits, 'ideas.resources'))
  assert.ok(has(m.section(1, b.natal).hits, 'ideas.review'))
  assert.ok(has(m.turns(0, b.natal, 4, true), 'ideas.resources'))
  b.bodyPos = mod(b.bodyPos + 1)
  const after = reading(c)
  assert.ok(!has(after.section(0, b.natal).hits, 'ideas.resources'))
  assert.ok(has(after.section(0, b.natal).hits, 'ideas.public'))
  assert.ok(has(after.section(3, b.natal).hits, 'money.ease'))
})
test('反向坐貴向貴沿用同一條件，昌曲夾、身宮錯位不可替代三方及福德', () => {
  for (const school of ['native', 'book']) {
    const b = birth({ y: 1924, m: 1, d: 7, calendar: 'lunar', gender: '女', time: '14:00', school })
    const c = period(b, 1949)
    const key = 'charm.bound.' + (school === 'book' ? '天魁' : '天鉞')
    assert.ok(has(reading(c).section(4, b.natal).hits, key))
    b.bodyPos = b.natal.pos
    assert.equal(node(c, key).ok, false)
    assert.equal(node(c, 'charm.exchange').ok, true)
  }
})
test('大年與流月分步統計，平手全留；改月干不改月疾宮干，缺射線不排名', () => {
  const c = base(1949),
    m = c.timeline[0],
    v = axisCount(c, m)
  assert.equal(
    v.initial.reduce((a, b) => a + b),
    24,
  )
  assert.equal(
    v.totals.reduce((a, b) => a + b),
    36,
  )
  const tie = c.timeline.map((g) => axisCount(c, g)).find((r) => r.after.length > 1)
  assert.ok(tie)
  assert.equal(axisCount(c, { ...m }), null)
  assert.equal(axisCount({ ...c, decade: null }, m), null)
  m.stem = '甲'
  m.fly = c.b.fly(m.stem)
  assert.deepEqual(axisCount(c, m), v)
  c.b.palaces[at(m, 5)].fly[0].opp = null
  assert.equal(axisCount(c, m), null)
})
test('三層忌另取命父福，和疾厄六軸分開，流年窗口不帶流月', () => {
  const c = base(),
    m = c.timeline[0]
  assert.equal(concerns(c, c.decade), null)
  assert.deepEqual(
    concerns(c, c.year).steps.map((s) => s.e.clock),
    [true, false, true],
  )
  assert.deepEqual(
    concerns(c, m).steps.map((s) => s.e.clock),
    [false, true, true],
  )
  const lines = reading(c).section(6, m).lines
  assert.ok(lines.find((l) => l.id === 'axis.month'))
  assert.equal(
    lines.some((l) => l.id === 'concerns.three'),
    concerns(c, m).count >= 3,
  )
})
test('日干交替轉化只用該日；改時辰、換日及跨子時分開驗', () => {
  const { b } = base(1982),
    a = fineTime(b, '2021-06-02', '08:00'),
    z = fineTime(b, '2021-06-02', '22:59')
  assert.deepEqual(a.relay.matches, ['流月'])
  assert.deepEqual(
    a.relay.steps.map((e) => e.k),
    [3, 0, 3],
  )
  assert.deepEqual(a.relay, z.relay)
  assert.notEqual(a.hour, z.hour)
  assert.equal(z.evidence[1].value.applicable, false)
  const next = fineTime(b, '2021-06-02', '23:00')
  assert.notDeepEqual(a.relay, next.relay)
  assert.deepEqual(next.relay, fineTime(b, '2021-06-03', '00:00').relay)
})
test('改年後來源和摘要重算，跨主題和層次不洩漏', () => {
  const c = base(1986)
  const m = reading(c)
  assert.ok(has(m.section(2, c.year).hits, 'away.work'))
  assert.ok(!has(m.section(2, c.decade).hits, 'away.work'))
  assert.ok(!has(m.section(4, c.year).hits, 'away.work'))
  assert.ok(!has(patterns(period(c.b, 2022)), 'away.work'))
})
test('完整七主題及轉宮四層路徑無重複派生，也不修改盤面', () => {
  for (const y of [1982, 1984, 1992, 1996]) {
    const c = base(y),
      before = JSON.stringify(c),
      r = reading(c)
    assert.equal(new Set(r.reasoning.rows.map((x) => x.id)).size, r.reasoning.rows.length)
    for (let t = 0; t < 7; t++)
      for (const layer of [c.b.natal, c.decade, c.year, ...c.timeline]) {
        const s = r.section(t, layer)
        const rows = [...s.hits, ...(s.lines || s.list), ...r.turns(t, layer)]
        for (const x of rows) assert.doesNotMatch(x.text + x.proof, /undefined|NaN|\[object Object\]/)
      }
    assert.equal(JSON.stringify(c), before)
  }
})

test('同星同化隨限宮改變取義，缺田宅自化時兩個下游都撤回', () => {
  const c = arrange(8, { 天同: 9 }, { birth: '庚', 9: '庚' }, 9)
  assert.equal(node(c, 'water.period.0').ok, true)
  assert.equal(node(c, 'water.period.8').ok, false)
  c.decade.pos = at(c.b.natal, 1)
  assert.equal(node(c, 'water.period.8').ok, true)
  assert.equal(node(c, 'water.period.0').ok, false)
  const p = c.b.palaces[at(c.b.natal, 9)]
  p.stem = '己'
  p.fly = c.b.fly('己')
  assert.equal(node(c, 'water.period.8').ok, false)
  assert.equal(node(c, 'burden.9.天同').ok, true)
})
test('遷移回祿和忌分讀，僕役祿入遷後還要追同宮的忌', () => {
  const c = arrange(8, { 太陽: 6, 巨門: 0, 文昌: 6, 廉貞: 6 }, { 0: '甲', 6: '辛', 7: '甲' })
  assert.equal(node(c, 'away.return.0').ok, true)
  assert.equal(node(c, 'away.return.3').ok, false)
  const p = c.b.palaces[at(c.b.natal, 6)]
  p.stem = '丁'
  p.fly = c.b.fly('丁')
  assert.equal(node(c, 'away.return.3').ok, true)
  move(c.b, '太陽', 8)
  const z = c.b.palaces[at(c.b.natal, 7)]
  z.fly = c.b.fly('甲')
  assert.equal(node(c, 'friends.away.life').ok, true)
  move(c.b, '太陽', at(c.b.natal, 1))
  z.fly = c.b.fly('甲')
  assert.equal(node(c, 'friends.away.life').ok, false)
  assert.equal(node(c, 'friends.away.other').ok, true)
})
test('不同出生年依相同的官財分支推到同一主題，但不越級當作武曲自忌', () => {
  for (const y of [1990, 1992]) {
    const c = base(y),
      m = reading(c)
    assert.ok(has(m.section(3, c.b.natal).hits, 'work.income'))
    assert.ok(!has(m.section(3, c.b.natal).hits, 'money.intent'))
  }
})
