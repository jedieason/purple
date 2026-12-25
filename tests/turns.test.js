// 日期都是重建特定星位用的合成輸入。人工移動一顆星或更換一宮干只測條件，不視作可排出的命盤。
import test from 'node:test'
import assert from 'node:assert/strict'
import { at, roleOf, birth, period, mod, transform } from '../src/chart.js'
import {
  pivot,
  relativeAt,
  layerOrder,
  emission,
  emitFour,
  localMarks,
  overlays,
  traceTurns,
  birthTurn,
  exchange,
} from '../src/turns.js'
import {
  repeatedSource,
  turnLine,
  natalTurns,
  pivotReading,
  luJi,
  barriers,
  mixed,
  outgoing,
  sharedTarget,
  triad,
  related,
} from '../src/turn-readings.js'
import {
  peerRelay,
  alignedTrio,
  movingHorse,
  vocation,
  relocation,
  workPartnership,
  weakened,
  incoming,
  returnsToBase,
  journey,
  timelinePaths,
  bentBow,
  periodTurns,
  movementSequence,
  studyTurns,
  pairedStem,
  breakBenefit,
  annualOrigins,
} from '../src/turn-periods.js'

function chart(y = 1949, m = 7, d = 6, slot = 8, gender = '男', age = 34) {
  return period(
    birth({ y, m, d, gender, time: String(2 * slot).padStart(2, '0') + ':00', calendar: 'lunar' }),
    y + age - 1,
  )
}
const other = (age = 35) => chart(1950, 1, 1, 0, '女', age)
const ids = (a) => a.map((v) => v.id)
const find = (a, id) => a.find((v) => v.id === 'turn.' + id)
const primary = (b, r) => b.palaces[at(b.natal, r)]
function retag(b, r, s) {
  const p = primary(b, r)
  p.stem = s
  p.label = s + p.branch
  p.fly = b.fly(s)
}
function assign(b, stars) {
  for (const [s, r] of Object.entries(stars)) {
    const old = b.palaces[b.stars[s]],
      target = primary(b, r)
    const col = ['main', 'minor', 'other'].find((key) => old[key].includes(s))
    old[col] = old[col].filter((a) => a !== s)
    target[col].push(s)
    b.stars[s] = target.pos
  }
  for (const p of [...b.palaces, b.natal]) p.fly = b.fly(p.stem)
}
const all = Array.from({ length: 12 }, (_, i) => i)

test('立極 12×12 四層雙向可逆，宮干星位及原宮職不變', () => {
  const c = chart(),
    { b, decade, year, timeline } = c,
    n = b.natal
  const before = JSON.stringify(c)
  for (const g of [n, decade, year, timeline[2]]) {
    for (const r of all) {
      const f = pivot(b, g, r)
      assert.equal(f.slots.length, 12)
      assert.equal(new Set(f.slots.map((s) => s.pos)).size, 12)
      for (const i of all) {
        const s = f.slots[i],
          p = b.palaces[(g.pos - r - i + 24) % 12]
        assert.equal(s.ordinal, i + 1)
        assert.equal(s.role, (r + i) % 12)
        assert.equal(s.natal, p.role)
        assert.equal(s.label, p.label)
        assert.equal(s.stem, p.stem)
        assert.equal(relativeAt(f, p.pos), s)
        assert.equal(pivot(b, g, s.role).slots[(12 - i) % 12].pos, f.pos)
      }
      assert.match(pivotReading(b, g, r).proof, /第六位.*第九位.*第十位.*第八位/)
    }
  }
  assert.deepEqual(
    [
      pivot(b, n, 2).body.role,
      pivot(b, n, 4).store.role,
      pivot(b, n, 4).body.role,
      pivot(b, n, 8).body.role,
      pivot(b, n, 2).work.role,
    ],
    [7, 1, 9, 1, 10],
  )
  assert.equal(pivot(b, n, pivot(b, n, 0).body.role).body.role, 10)
  assert.equal(pivot(b, n, 11).slots[2].role, 1)
  assert.equal(JSON.stringify(c), before)
})
test('十干四化逐格查實坐，對宮與原位、宮干與生年干分開', () => {
  const { b, decade, year, timeline } = chart(),
    n = b.natal
  const rows = [
    '廉貞破軍武曲太陽',
    '天機天梁紫微太陰',
    '天同天機文昌廉貞',
    '太陰天同天機巨門',
    '貪狼太陰右弼天機',
    '武曲貪狼天梁文曲',
    '太陽武曲太陰天同',
    '巨門太陽文曲文昌',
    '天梁紫微左輔武曲',
    '破軍巨門太陰貪狼',
  ]
  const seen = new Set()
  for (const r of all) {
    for (const e of emitFour(b, n, r)) {
      const row = rows['甲乙丙丁戊己庚辛壬癸'.indexOf(e.stem)]
      seen.add(e.stem + e.mark)
      assert.equal(e.star, row.slice(e.k * 2, e.k * 2 + 2))
      assert.equal(e.from, at(n, r))
      assert.equal(e.pos, b.stars[e.star])
      assert.equal(e.opp, (e.pos + 6) % 12)
      assert.equal(e.clash, (e.dst + 6) % 12)
      assert.equal(e.aspect, e.k === 3 ? '沖' : '照')
      assert.equal(e.mode, e.dst === r ? '自化' : e.clash === r ? '射出' : '飛入')
    }
  }
  assert.equal(seen.size, 40)
  for (const [g, name] of [
    [n, '生年干'],
    [year, '太歲干'],
    [timeline[0], '月干'],
  ]) {
    assert.deepEqual(
      emitFour(b, g, 0, true).map((e) => e.mode),
      Array(4).fill(name),
    )
    assert.equal(emission(b, g, 1, 3, true), null)
  }
  assert.equal(emission(b, decade, 0, 3, true), null)
  assert.deepEqual(
    [0, 3].map((k) => birthTurn(b, k).map((e) => [e.stem, e.k])),
    [
      [
        ['己', 0],
        ['丙', 3],
      ],
      [
        ['己', 3],
        ['丙', 0],
      ],
    ],
  )
})
test('缺星、錯位、對宮不符或不支援的起線都不補推', () => {
  const { b, year } = chart(),
    n = b.natal
  for (const bad of [-1, 12, 0.5, null, '0', NaN]) {
    assert.equal(pivot(b, n, bad), null)
    assert.equal(relativeAt(pivot(b, n, 0), bad), null)
    assert.equal(emission(b, n, bad, 3), null)
    assert.equal(traceTurns(b, n, bad, 3).status, 'incomplete')
  }
  for (const k of [1, 2, 4, undefined]) assert.equal(traceTurns(b, n, 0, k).status, 'unsupported')
  assert.equal(emission(b, year, 0, 4), null)
  assert.deepEqual(overlays(null, [n]), [])
  const q = primary(b, 4)
  q.fly[0].opp = q.fly[0].pos
  assert.equal(turnLine(b, n, 0, 3), null)
  q.fly = b.fly(q.stem)
  q.main = q.main.filter((s) => s !== '廉貞')
  assert.equal(emitFour(b, n, 0), null)
  assert.equal(traceTurns(b, n, 0, 3).steps.length, 0)
  delete b.stars.文曲
  assert.equal(birthTurn(b, 3), null)
  delete b.palaces[0]
  assert.equal(pivot(b, n, 0), null)
})
test('B163–164 圖可算第三條，按自科正文只取兩步，另驗大友', () => {
  const c = chart(),
    { b, decade: d } = c,
    n = b.natal
  const result = turnLine(b, n, 0, 3, d)
  assert.equal(result.kind, '書例對照')
  assert.match(result.text, /仔細.*朋友.*自化科.*停/)
  assert.doesNotMatch(result.proof, /文曲化忌/)
  const { steps, stops, weak } = result.route
  assert.deepEqual(
    steps.map((e) => [e.stem, e.star, e.mark, e.natal]),
    [
      ['丙', '廉貞', '忌', 4],
      ['壬', '天梁', '祿', 7],
    ],
  )
  assert.equal(steps[1].previous, steps[0].from)
  assert.deepEqual(stops, ['二轉祿入交友，交友自化科'])
  assert.equal(weak, true)
  const back = emission(b, n, 7, 3)
  assert.deepEqual([back.stem, back.star, back.pos], ['己', '文曲', n.pos])
  assert.match(find(periodTurns(c, d, 0), 'path.3').proof, /大限僕役宮.*廉貞化忌.*天梁化祿.*自化科/)
  // 保留二轉天梁落點，把友干由己改為辛，不再自科，末段改按辛干。
  retag(b, 7, '辛')
  const changed = traceTurns(b, n, 0, 3, d)
  assert.equal(changed.steps.length, 3)
  assert.equal(changed.steps[2].star, '文昌')
  assert.equal(changed.status, 'complete')
  assign(b, { 天梁: 5 })
  assert.notEqual(turnLine(b, n, 0, 3, d).kind, '書例對照')
})
test('B163 祿忌交替兩條獨立線，不沿借照轉也不複寫主星', () => {
  const { b } = other(),
    n = b.natal,
    orig = JSON.stringify(b)
  for (const [k, roles] of [
    [0, [2, 9, 1]],
    [3, [9, 1, 10]],
  ]) {
    const z = traceTurns(b, n, 0, k)
    assert.equal(z.status, 'complete')
    assert.deepEqual(
      z.steps.map((e) => e.k),
      [k, 3 - k, k],
    )
    assert.deepEqual(
      z.steps.map((e) => e.natal),
      roles,
    )
    assert.deepEqual(
      z.steps.map((e) => e.from),
      [n.pos, z.steps[0].pos, z.steps[1].pos],
    )
    assert.ok(z.steps.some((e) => e.borrow && e.borrow.from === 11 && e.borrow.to === 5))
    assert.equal(z.steps[2].stage, '三轉')
    assert.equal(z.steps[2].stem, b.palaces[z.steps[1].pos].stem)
  }
  assert.equal(JSON.stringify(b), orig)
})
test('B164 同宮、閉環、兩次本三合與疊大友的優先序', () => {
  const { b } = other(),
    n = b.natal
  for (const [r, k] of [
    [2, 0],
    [4, 3],
  ])
    assert.deepEqual(traceTurns(b, n, r, k).stops, ['本段自化'])
  assert.deepEqual(traceTurns(b, n, 11, 3).stops, ['回到已經過的宮位'])
  // 人工兩個不同本三合落點。丙忌入財，壬祿進官，另核疊大友。
  retag(b, 0, '丙')
  retag(b, 4, '壬')
  assign(b, { 廉貞: 4, 天梁: 8 })
  const d = { pos: mod(at(n, 8) + 7), name: '大限' }
  const line = turnLine(b, n, 0, 3, d)
  assert.deepEqual(line.route.stops, ['兩次皆入本命三合'])
  assert.deepEqual(line.route.overlap, [1])
  assert.match(line.text, /疊到大限交友/)
  assert.match(turnLine(b, n, 0, 3).text, /另查/)
  assert.match(turnLine(b, n, 0, 3, { ...d, pos: mod(d.pos + 1) }).text, /沒有疊/)
  assign(b, { 天梁: 5 })
  assert.equal(traceTurns(b, n, 0, 3, d).steps.length, 3)
})
test('B163–164 先到友後回財官田、朋友四種自化和並見', () => {
  const { b } = chart(),
    n = b.natal
  retag(b, 7, '己')
  for (const r of [4, 8, 9]) {
    assign(b, { 廉貞: 7, 武曲: r, 貪狼: 1, 天梁: 2, 文曲: 3 })
    const x = turnLine(b, n, 0, 3)
    assert.match(x.text, /人情.*合作.*分配/)
    assert.equal(x.route.steps[1].dst, r)
  }
  assign(b, { 武曲: 1 })
  assert.notEqual(turnLine(b, n, 0, 3).kind, '書例對照')
  for (const [s, re] of [
    ['武曲', /花用/],
    ['貪狼', /決定/],
    ['天梁', /解釋/],
    ['文曲', /較難/],
  ]) {
    assign(b, { 武曲: 1, 貪狼: 1, 天梁: 1, 文曲: 1, [s]: 7 })
    assert.match(turnLine(b, n, 0, 3).text, re)
  }
  assign(b, { 天梁: 7 })
  assert.match(turnLine(b, n, 0, 3).text, /沒有排出先後/)
})
test('B161–162 同源祿忌分主客、入沖及遷移異說', () => {
  const edge = (role, dst, k) => ({ from: role, role, dst, k, clash: mod(dst + 6), path: '測試' })
  const rows = [
    [0, 4, 8, 'internal'],
    [0, 1, 4, 'give'],
    [0, 4, 7, 'trade'],
    [4, 4, 4, 'together'],
    [4, 4, 4, 'togetherClash'],
    [4, 1, 1, 'awayBoth'],
    [7, 4, 8, 'mutual'],
    [7, 4, 4, 'sameLoss'],
    [7, 4, 2, 'mixed'],
    [7, 6, 4, 'reflect'],
    [7, 3, 0, 'illusive'],
    [1, 3, 2, 'outside'],
    [7, 8, 4, 'peerJob'],
    [7, 6, 4, 'peerCash'],
    [1, 3, 6, 'awayClash'],
    [0, 3, 6, 'awayGive'],
    [7, 6, 0, 'awayIn'],
    [7, 6, 2, 'awayHelp'],
    [0, 4, 6, 'awayOwn'],
    [6, 4, 1, 'outward'],
  ]
  for (const [s, a, b, key] of rows) {
    const x = edge(s, a, 0),
      y = edge(s, b, 3)
    assert.ok(exchange(x, y).includes(key), key)
    assert.ok(luJi(x, y).text)
    assert.deepEqual(exchange(x, edge(mod(s + 1), b, 3)), [])
    assert.deepEqual(exchange(y, x), [])
    if (key === 'awayIn') assert.match(luJi(x, y).text, /分歧/)
  }
  assert.match(luJi(edge(7, 8, 0), edge(7, 4, 3)).text, /單一勝負/)
  assert.deepEqual(exchange(edge(0, 1, 0), edge(0, 2, 3)), [])
})
test('B158 三合六個方向各有判詞，官祿化祿入財另讀', () => {
  const seen = new Set()
  for (const a of [0, 4, 8])
    for (const t of [0, 4, 8]) {
      const rows = triad({ role: a, dst: t }, { role: a, dst: t })
      if (a === t) assert.deepEqual(rows, [])
      else seen.add(rows[0].text)
      assert.equal(!!find(rows, 'triad.income'), a === 8 && t === 4)
    }
  assert.equal(seen.size, 6)
})
test('B139–141 六組生年雙化乘四種自化，缺一及多一均不套用', () => {
  const { b } = chart()
  const pool = new Set(Object.values(transform).flat())
  // 己與丁不重疊，且符合 B141 對生年祿忌同宮的限制。
  b.natal.stem = '己'
  retag(b, 1, '丁')
  const clear = Object.fromEntries([...pool].map((x) => [x, 3]))
  for (const pair of ['01', '02', '03', '12', '13', '23'])
    for (const k of [0, 1, 2, 3]) {
      const [a, z] = [...pair].map((i) => transform.己[i]),
        l = transform.丁[k]
      const fixture = { ...clear, [a]: 1, [z]: 1, [l]: 1 }
      assign(b, fixture)
      assert.equal(mixed(b, 1).id, 'turn.mixed.' + pair + '.' + k)
      for (const star of [a, z, l]) {
        assign(b, { ...fixture, [star]: 3 })
        assert.equal(mixed(b, 1), null)
      }
      assign(b, { ...fixture, [transform.丁[(k + 1) % 4]]: 1 })
      assert.equal(mixed(b, 1), null)
    }
})
test('D122–123 生年對軸，靜止、非忌自化、再射忌及反向分開', () => {
  const { b } = chart(),
    n = b.natal
  b.natal.stem = '甲'
  retag(b, 0, '丁')
  retag(b, 6, '丁')
  const clear = Object.fromEntries(
    Object.values(transform)
      .flat()
      .map((s) => [s, 1]),
  )
  for (const [a, z, id] of [
    [1, 3, 'power'],
    [3, 0, 'keep'],
    [1, 0, 'hold'],
    [0, 3, 'save'],
  ]) {
    const setup = { ...clear, [transform.甲[a]]: 0, [transform.甲[z]]: 6 }
    const get = () => find(barriers(b, 0), 'barrier.' + id)
    assign(b, setup)
    assert.equal(get().strict, true)
    assert.equal(barriers(b, 6).length, 0)
    assign(b, { 太陰: 0 })
    assert.equal(get().strict, false)
    assert.equal(get().relaxed, id === 'power')
    assign(b, { 巨門: 6 })
    assert.equal(get().relaxed, false)
    assert.equal(emission(b, n, 0, 3).mode, '射出')
    assign(b, { [transform.甲[z]]: 7 })
    assert.equal(get(), undefined)
  }
})
test('B155、D144 十二種射出及逆水排除，不把射出誤為自化', () => {
  const { b } = chart(),
    n = b.natal
  b.natal.stem = '甲'
  for (const r of all) {
    retag(b, r, '丁')
    const to = mod(r + 6)
    assign(b, { 巨門: to, 太陽: mod(r + 1) })
    assert.equal(outgoing(b, r).id, 'turn.opposite.' + to)
    assert.equal(outgoing(b, r).birth, false)
    assign(b, { 巨門: r })
    assert.equal(outgoing(b, r), null)
  }
  const real = chart(1958, 8, 5, 3).b
  assert.ok(outgoing(real, 0).ok)
  assign(real, { 祿存: 6 })
  assert.equal(outgoing(real, 0).ok, false)
  assert.match(outgoing(real, 0).proof, /祿存/)
  assert.ok(localMarks(b, n.pos))
})
test('B170 前後隔二同入必須先有對射', () => {
  const { b } = chart()
  retag(b, 4, '丙')
  retag(b, 2, '丁')
  retag(b, 6, '己')
  assign(b, { 廉貞: 10, 巨門: 10, 文曲: 1 })
  assert.match(sharedTarget(b, 4).text, /伴侶協助/)
  assign(b, { 巨門: 9, 文曲: 10 })
  assert.match(sharedTarget(b, 4).proof, /遷移/)
  assign(b, { 文曲: 2 })
  assert.equal(sharedTarget(b, 4), null)
  assign(b, { 廉貞: 9 })
  assert.equal(sharedTarget(b, 4), null)
  retag(b, 0, '丙')
  assign(b, { 巨門: 8, 廉貞: 8 })
  assert.match(sharedTarget(b, 2).text, /工作機會/)
})
test('E435、C474、D184 體用要看發射方，互忌要兩邊各自成立', () => {
  const { b } = chart(),
    n = b.natal
  retag(b, 8, '戊')
  assign(b, { 天機: 1 })
  assert.match(find(related(b, 8), 'staff.1').text, /小圈子/)
  assert.ok(find(related(b, 1), 'workLink.1'))
  assign(b, { 天機: 7 })
  assert.ok(find(related(b, 7), 'workLink.7'))
  assert.equal(find(related(b, 1), 'workLink.1'), undefined)
  assign(b, { 天機: 3 })
  assert.ok(find(related(b, 8), 'partners'))
  retag(b, 0, '丁')
  retag(b, 2, '丙')
  assign(b, { 巨門: 2, 廉貞: 0 })
  assert.ok(find(related(b, 0), 'mutual.2'))
  assert.ok(find(related(b, 2), 'care.boundary'))
  assert.equal(traceTurns(b, n, 0, 3).steps[1].k, 0)
  assign(b, { 廉貞: 3 })
  assert.equal(find(related(b, 0), 'mutual.2'), undefined)
  assert.ok(find(related(b, 3), 'relationship'))
})
test('C420 六軸不是交替飛祿忌，少一顆不套圖', () => {
  const { b } = chart(1947, 9, 2, 9, '女', 24)
  assert.match(find(natalTurns(b, 0), 'axes').proof, /破軍.*天相.*巨門.*貪狼.*太陰.*七殺.*天府.*天梁/)
  assign(b, { 天梁: 11 })
  assert.equal(find(natalTurns(b, 0), 'axes'), undefined)
})
test('B169 第三限六八互疊，異星同類仍轉虛', () => {
  const c = chart(1947, 9, 2, 9, '女', 24)
  const [w] = weakened(c)
  assert.deepEqual([w.nr, w.dr, w.original.star, w.original.mark], [5, 7, '天同', '權'])
  assert.deepEqual(
    w.hits.map((e) => [e.role, e.star]),
    [
      [8, '天同'],
      [10, '天梁'],
    ],
  )
  assert.match(find(periodTurns(c, c.decade, 8), 'sixEight.1').text, /職稱/)
  assert.deepEqual(weakened({ ...c, decade: { ...c.decade, range: [33, 42] } }), [])
  assert.deepEqual(weakened({ ...c, decade: { ...c.decade, pos: 4 } }), [])
  assign(c.b, { 天同: 1 })
  assert.deepEqual(weakened(c), [])
  const rev = weakened(chart(1951, 2, 2, 7, '男', 35))[0]
  assert.deepEqual([rev.nr, rev.dr], [7, 5])
})
test('C475 合夥用位須官祿連結或重疊，單獨有忌入子不夠', () => {
  const c = chart(1946, 1, 6, 6, '男', 46)
  assert.deepEqual(workPartnership(c).overlap, ['大限命宮疊本命官祿'])
  assert.equal(workPartnership(c).links.length, 0)
  assert.match(find(periodTurns(c, c.decade, 8), 'partners.period').proof, /天同化忌/)
  assign(c.b, { 天同: 4 })
  assert.equal(workPartnership(c), null)
  const f = chart(1951, 2, 2, 7, '男', 35)
  assert.deepEqual(
    workPartnership(f).links.map((e) => e.mark),
    ['祿'],
  )
  assert.deepEqual(workPartnership(f).overlap, [])
  assign(f.b, { 廉貞: 1 })
  assert.equal(emission(f.b, f.decade, 0, 3).dst, 3)
  assert.equal(workPartnership(f), null)
  assert.ok(workPartnership(other(55)).overlap[0].includes('大限子女'))
})
test('C479–483 反弓同沖命，破軍祿與貪狼忌另分出路', () => {
  const c = chart(1957, 3, 4, 5, '男', 48)
  const get = () => find(periodTurns(c, c.decade, 4), 'bow.people')
  assert.deepEqual(
    bentBow(c).map((x) => [x.e.role, x.e.natalOpp]),
    [
      [0, 0],
      [8, 0],
    ],
  )
  assert.match(get().text, /年長.*權、科/)
  assign(c.b, { 破軍: 1 })
  assert.equal(get(), undefined)
  assert.equal(bentBow(c).length, 2)
  assign(c.b, { 破軍: 11, 貪狼: 8 })
  assert.equal(get(), undefined)
})
test('E256–257 追忌的先決與主觀停止，不自動推成結果', () => {
  const c = chart(1949, 10, 4, 10, '女', 34)
  const get = () => find(periodTurns(c, c.decade, 0), 'pause')
  assert.match(get().text, /放下.*停止.*才另看/)
  assert.match(get().proof, /天機化忌.*文曲忌.*廉貞化忌/)
  for (const star of ['文曲', '廉貞', '天機']) {
    const prev = roleOf(c.b.natal, c.b.stars[star])
    assign(c.b, { [star]: 4 })
    assert.equal(get(), undefined)
    assign(c.b, { [star]: prev })
  }
})
test('E149 同一大官祿權入本命再照流年，戌、寅與無照年', () => {
  for (const [age, lit] of [
    [54, [0, 4]],
    [58, [4, 8]],
    [55, [null, null]],
  ]) {
    const c = chart(1941, 10, 4, 7, '男', age)
    const hits = returnsToBase(c, 8)
    assert.deepEqual(
      hits.map((v) => v.e.star),
      ['巨門', '太陽'],
    )
    assert.deepEqual(
      hits.map((v) => v.lit),
      lit,
    )
    assert.ok(hits.every((v) => v.e.stem === '辛'))
    assert.equal(!!find(periodTurns(c, c.year, 8), 'return.8'), age !== 55)
    assert.equal(find(periodTurns(c, c.timeline[0], 8), 'return.8'), undefined)
    assert.deepEqual(returnsToBase(c, 7), [])
  }
})
test('E120–121 兩限接續，不能把前限照父、後限照官互相替換', () => {
  const c = chart(1974, 6, 12, 4, '男', 16),
    d = period(c.b, 1999)
  const first = studyTurns(c, c.decade),
    second = studyTurns(d, d.decade)
  assert.match(find(first, 'study.far').proof, /貪狼化祿.*左輔化科.*武曲化科/)
  assert.equal(find(first, 'study.next'), undefined)
  assert.match(find(second, 'study.next').proof, /紫微化科.*天梁化權.*武曲化權/)
  assert.equal(find(second, 'study.far'), undefined)
  assert.equal(find(second, 'study.meet'), undefined)
  const z = chart(1959, 10, 10, 3, '女', 35)
  assert.ok(find(studyTurns(z, z.decade), 'study.meet'))
  for (const star of ['左輔', '貪狼', '紫微', '武曲', '天梁']) {
    const before = roleOf(c.b.natal, c.b.stars[star])
    assign(c.b, { [star]: 3 })
    assert.equal(find(studyTurns(d, d.decade), 'study.next'), undefined)
    assign(c.b, { [star]: before })
  }
})
test('E54–55 求學習慣借對宮可取，年度、月份不當養成', () => {
  const c = chart(1952, 3, 3, 2, '男', 15)
  assert.match(find(studyTurns(c, c.b.natal), 'study.habit').proof, /借對宮/)
  assert.deepEqual(studyTurns(c, c.year), [])
  assert.deepEqual(studyTurns(c, c.timeline[0]), [])
})
test('B147 自科和射忌並存，撤回射忌才單列轉圜', () => {
  const { b } = chart(),
    n = b.natal
  retag(b, 0, '丙')
  retag(b, 1, '己')
  retag(b, 7, '丙')
  assign(b, { 廉貞: 1, 天梁: 1, 文曲: 4 })
  const calc = () => incoming(b, emission(b, n, 0, 3))
  assert.ok(calc().conflict)
  retag(b, 7, '丁')
  assign(b, { 巨門: 2 })
  assert.equal(calc().hard, false)
  assert.ok(calc().easing.includes(2))
  assign(b, { 文曲: 1 })
  assert.ok(calc().conflict)
  assert.equal(incoming(b, emission(b, n, 0, 0)), null)
})
test('B148 本大年與大年月三層同位對照，太歲干與原宮干分離', () => {
  const c = other(25),
    { b, decade: d, year: y, timeline: t } = c
  assert.equal(annualOrigins(c).length, 4)
  assert.match(find(periodTurns(c, y, 0), 'origins').proof, /太歲|流年.*干/)
  for (const [g, names] of [
    [d, ['本命', '大限']],
    [y, ['本命', '大限', '流年']],
    [t[0], ['大限', '流年', '流月']],
  ]) {
    const paths = timelinePaths(c, g, 8)
    assert.equal(paths.length, g === d ? 4 : 5)
    for (const row of paths) {
      assert.deepEqual(
        row.cross.map((q) => q.layer),
        names,
      )
      assert.equal(row.now.src, row.e.clock ? 0 : 8)
      assert.equal(row.now.dst, row.e.dst)
      assert.ok(row.upper.every((h) => mod(h.dst + 6) === h.opp))
    }
  }
  assert.equal(layerOrder(c, { ...t[0] }), null)
  for (const key of ['decade', 'year']) {
    const x = { ...c, [key]: null }
    assert.equal(layerOrder(x, t[0]), null)
    assert.deepEqual(periodTurns(x, t[0], 8), [])
    assert.deepEqual(movementSequence(x, t[0]), [])
  }
  const newborn = period(b, 1950)
  assert.equal(newborn.decade, null)
  assert.deepEqual(periodTurns(newborn, newborn.year, 0), [])
})
test('C485 兩路都要入位，錯層、缺太歲或月份不合都要停', () => {
  const c = other(25),
    [jan, , mar] = c.timeline
  assert.equal(movementSequence(c, jan).length, 2)
  assert.equal(movementSequence(c, mar).length, 3)
  assert.equal(find(periodTurns(c, jan, 0), 'movement'), undefined)
  assert.match(find(periodTurns(c, mar, 0), 'movement').proof, /大限遷移.*流年.*流月/)
  assert.deepEqual(
    movementSequence(c, mar).map((row) => [row.a.mode, row.b.clock]),
    [
      ['飛入', false],
      ['太歲干', false],
      ['月干', false],
    ],
  )
  const missing = { ...c, year: { ...c.year, fly: [] } }
  assert.equal(movementSequence(missing, mar).length, 1)
  assert.equal(find(periodTurns(missing, mar, 0), 'movement'), undefined)
  const blocked = other(15)
  assert.deepEqual(movementSequence(blocked, blocked.timeline[2]), [])
  const gap = chart(1962, 1, 13, 1, '女', 45)
  assert.equal(movementSequence(gap, gap.timeline[0]).length, 1)
})
test('B171 四馬遠行、後備四正、突然計畫分開，E120 流月另核入父', () => {
  const c = chart(1962, 1, 13, 1, '女', 15)
  assert.ok(journey(c, c.b.natal).length)
  assert.ok(journey(c, c.decade).some((v) => v.fallback))
  for (const j of journey(c, c.decade).filter((v) => v.fallback))
    assert.equal(j.dst[0].includes('四馬位'), j.road)
  assign(c.b, { 太陽: 5 })
  assert.ok(!journey(c, c.decade).some((v) => v.fallback))
  for (const [z, type] of [
    [chart(1963, 2, 14, 8, '男', 55), '突然'],
    [chart(1965, 4, 16, 10, '女', 95), '計畫'],
  ]) {
    assert.ok(journey(z, z.decade).some((v) => v.style === type))
  }
  const h = other(15)
  assert.ok(find(periodTurns(h, h.timeline[2], 0), 'travel.month'))
  assert.equal(find(periodTurns(h, h.timeline[0], 0), 'travel.month'), undefined)
  assert.equal(find(periodTurns(h, h.year, 0), 'travel.month'), undefined)
})
test('D208 同源祿忌後改用落宮干，D218 生忌宮沖破生祿', () => {
  const c = other(55)
  assert.match(find(periodTurns(c, c.decade, 4), 'relay').proof, /前兩條同源/)
  const a = emission(c.b, c.decade, 4, 0)
  assign(c.b, { [a.star]: 2 })
  assert.equal(find(periodTurns(c, c.decade, 4), 'relay'), undefined)
  const z = chart(1960, 10, 7, 5, '女', 55)
  const f = breakBenefit(z)
  assert.equal(f.benefit.pos, f.source.opp)
  assert.equal(f.burden.pos, f.source.from)
  assign(z.b, { [f.benefit.star]: mod(f.benefit.dst + 1) })
  assert.equal(breakBenefit(z), null)
})
test('E225 同干雙發保留實位，大限本干改變就不再接', () => {
  const { b, decade: d } = other(15)
  const [a, z] = pairedStem(b, d, 0, 3)
  assert.equal(a.pos, z.pos)
  assert.equal(a.stem, z.stem)
  assert.notEqual(a.from, z.from)
  retag(b, roleOf(b.natal, z.from), a.stem === '甲' ? '乙' : '甲')
  assert.equal(pairedStem(b, d, 0, 3), null)
})
test('跨宮輸出有完整判詞與可追溯方向，原盤不變', () => {
  for (const c of [chart(), other(25), chart(1951, 12, 21, 8), chart(1946, 1, 6, 6, '男', 46)]) {
    const before = JSON.stringify(c)
    for (const r of all) {
      const rows = [
        ...natalTurns(c.b, r, c.decade),
        ...[c.b.natal, c.decade, c.year, ...c.timeline].flatMap((g) => periodTurns(c, g, r)),
      ]
      for (const v of rows) {
        assert.ok(v.id && v.text && v.head && v.proof && v.ref)
        assert.doesNotMatch(v.text + v.proof, /undefined|NaN|null|\[object/)
      }
    }
    assert.equal(JSON.stringify(c), before)
  }
})
test('E35–42 任意宮立極後重取第六位，體用依當前起點', () => {
  const c = other()
  for (const g of [c.b.natal, c.decade, c.year, c.timeline[0]])
    for (const r of all) {
      const f = pivot(c.b, g, r)
      assert.equal(f.innerBody.pos, pivot(c.b, g, f.body.role).body.pos)
      assert.deepEqual([f.polarity.use.time, f.polarity.body.time], ['後天', '先天'])
    }
})
test('B174 發射宮只認祿忌，生年相反加重與落宮自化減輕可以同時存在', () => {
  const { b } = chart()
  b.natal.stem = '甲'
  retag(b, 4, '丁')
  retag(b, 8, '己')
  assign(b, { 太陰: 4, 太陽: 4, 巨門: 8, 武曲: 8 })
  const first = repeatedSource(b, 4)[0]
  assert.equal(first.extra, true)
  assert.ok(first.local.includes(0))
  assert.match(first.text, /未指定誰優先/)
  assign(b, { 太陽: 2 })
  assert.equal(repeatedSource(b, 4)[0].extra, false)
  assign(b, { 武曲: 2, 貪狼: 3, 天梁: 3, 文曲: 1 })
  assert.deepEqual(repeatedSource(b, 4)[0].local, [])
  assign(b, { 巨門: 2 })
  assert.ok(repeatedSource(b, 4)[0].hits)
  assign(b, { 太陰: 3, 天同: 4, 天機: 4 })
  assert.deepEqual(repeatedSource(b, 4), [])
  assign(b, { 巨門: 4, 太陰: 2 })
  assert.deepEqual(repeatedSource(b, 4), [])
  assign(b, { 太陰: 8 })
  assert.equal(repeatedSource(b, 4)[0].id, 'turn.source.3')
})
test('B166 流年三合須直接重疊，大限三吉照流年另驗', () => {
  const c = other(25)
  const hits = alignedTrio(c)
  assert.ok(hits.length)
  assert.ok(hits.every((h) => [0, 4, 8].includes(h.e.role) && [0, 4, 8].includes(h.annualRole) && h.e.k < 3))
  assert.ok(find(periodTurns(c, c.year, 4), 'aligned'))
  assert.deepEqual(alignedTrio(other(26)), [])
  assert.equal(find(periodTurns(c, c.timeline[0], 4), 'aligned'), undefined)
})
test('D166 第二類拆馬以大限命宮最後三年為界，B152 大財祿轉忌另查', () => {
  for (const age of [31, 32, 33, 34]) {
    const c = other(age)
    const horse = movingHorse(c, 0)
    assert.equal(horse.late, age >= 32)
    for (const r of all.slice(1)) assert.ok(!movingHorse(c, r)?.late)
    assert.equal(horse.link, roleOf(c.b.natal, horse.e.pos))
    assert.equal(horse.overlay, roleOf(c.decade, horse.e.pos))
  }
  assert.equal(movingHorse(other(35), 0), null)
  const c = other(15),
    [a, z] = vocation(c)
  assert.deepEqual([a.role, a.k, a.star, z.from, z.stem, z.k], [4, 0, '天機', a.pos, '辛', 3])
  assert.match(find(periodTurns(c, c.decade, 8), 'vocation').proof, /天機化祿.*文昌化忌/)
  assign(c.b, { 天機: roleOf(c.b.natal, a.from) })
  assert.equal(vocation(c), null)
  assert.equal(vocation({ ...c, decade: null }), null)
})
test('D210–211 未提供半球與移居條件不移太極，也不改寫盤', () => {
  const c = other()
  const d = c.decade.pos
  assert.equal(relocation(c), null)
  assert.equal(relocation(c, '南半球', '旅行'), null)
  assert.equal(relocation(c, '南半球', '移民').base, mod(d + 6))
  assert.equal(relocation(c, '北半球', '長住').base, d)
  assert.equal(c.decade.pos, d)
})

test('B141 生年祿忌同宮只取己辛，其他干即使人工造出也不判', () => {
  for (const stem of Object.keys(transform)) {
    const { b } = chart()
    b.natal.stem = stem
    const set = Object.fromEntries(
      Object.values(transform)
        .flat()
        .map((s) => [s, 5]),
    )
    const [a, , , z] = transform[stem]
    const [s, row] = Object.entries(transform).find(
      ([, row]) => !row.includes(a) && !row.includes(z) && !transform[stem].includes(row[1]),
    )
    retag(b, 1, s)
    assign(b, { ...set, [a]: 1, [z]: 1, [row[1]]: 1 })
    assert.deepEqual(localMarks(b, at(b.natal, 1)), [1])
    assert.equal(Boolean(mixed(b, 1)), ['己', '辛'].includes(stem), stem)
  }
})

test('D208 追到兄友忌的落點再查四化，回頭或無資料即停', () => {
  const c = other(55)
  const { cash, peers, last } = peerRelay(c)
  assert.equal(peers[3].from, cash[0].pos)
  assert.deepEqual(
    last.map((v) => v.stem),
    ['庚', '庚', '庚', '庚'],
  )
  assert.ok(last.every((v) => v.from === peers[3].pos))
  assert.equal(last[3].pos, cash[0].pos)
  assert.match(find(periodTurns(c, c.decade, 4), 'relay').proof, /本命福德宮.*天同化忌/)
  assign(c.b, { 文曲: 1 })
  assert.deepEqual(peerRelay(c).last, [])
  delete c.b.stars.巨門
  assert.equal(peerRelay(c), null)
})
test('E439 父母、夫妻作體分別啟用兄弟宮的不同稱謂', () => {
  const { b } = chart()
  retag(b, 2, '甲')
  retag(b, 11, '己')
  const row = () => find(related(b, 2), 'inlaws')
  const mother = () => find(related(b, 11), 'family.11')
  const clear = Object.fromEntries([...transform.甲, ...transform.己].map((star) => [star, 3]))
  assign(b, { ...clear, 太陽: 1 })
  assert.match(row().text, /對方家庭/)
  assert.equal(mother(), undefined)
  assign(b, { ...clear, 天梁: 1 })
  assert.equal(row(), undefined)
  assert.match(mother().text, /母親/)
})
