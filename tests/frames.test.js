import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Solar } from 'lunar-typescript'
import { birth, at, mod, branches, stems, period, roleOf, transform } from '../src/chart.js'
import { structure, starFrame, starPair, roots, structureSummary } from '../src/star-frame.js'
import { graph, peerCases, specialFlight } from '../src/chart-graph.js'
import { dayHour, fineTime, meanTime, yearReference } from '../src/chronology.js'
import { validYear, projection } from '../src/partner.js'
import { emission } from '../src/turns.js'
import { flights } from '../src/rules.js'
const sample = (y = 1944, m = 9, d = 28, time = '08:00', school = 'native') =>
  birth({ y, m, d, time, school, gender: '女' })
const pos = (s) => branches.indexOf(s)
const data = (b) => JSON.stringify(b)
const many = () =>
  Array.from({ length: 60 }, (_, i) =>
    sample(1950 + i, (i % 10) + 2, (i % 27) + 1, String(i % 24).padStart(2, '0') + ':45'),
  )
test('C128–420 固定星系相對位置與本大年月分欄，換宮盤沒有旋轉實星', () => {
  const seen = new Set()
  for (const b of many()) {
    const c = period(b, b.lunarYear + 30),
      old = data(c)
    const anchors = [
      '紫微 天機 _ 太陽 武曲 天同 _ _ 廉貞 _ _ _',
      '天府 _ 破軍 _ _ _ 七殺 天梁 天相 巨門 貪狼 太陰',
    ]
    for (const line of anchors) {
      const names = line.split(' ')
      for (const [j, s] of names.entries()) {
        if (s === '_') continue
        seen.add(s)
        for (const g of [b.natal, c.decade, c.year, c.timeline[0]]) {
          const f = starFrame(b, s, g)
          assert.ok(f.complete && f.body)
          assert.equal(f.outbound.length, 4)
          for (const v of f.slots) {
            const name = names[(j + v.relative) % 12]
            assert.equal(v.star, name === '_' ? null : name)
            assert.equal(v.natal, b.palaces[v.pos].role)
            assert.equal(v.pos, at(g, v.layer))
            if (v.star) assert.equal(b.stars[v.star], v.pos)
          }
        }
      }
    }
    assert.equal(data(c), old)
  }
  assert.equal(seen.size, 14)
})
test('C59、70–71、312、319 太陰福德為巨門，取體分實坐與照，缺星不補', () => {
  const b = sample()
  assert.equal(starFrame(b, '太陰').slots[10].star, '巨門')
  assert.equal(starFrame(b, '太陰').slots[9].star, '天相')
  assert.equal(starFrame(b, '紫微').body.star, '天同')
  const f = starFrame(b, '巨門')
  assert.equal(f.slots[5].star, '破軍')
  assert.equal(f.body.star, '天相')
  assert.equal(f.body.mode, '對宮照')
  assert.equal(f.body.target, mod(f.body.pos + 6))
  assert.equal(starFrame(b, '左輔'), null)
  b.palaces[b.stars.巨門].main = []
  assert.equal(starFrame(b, '巨門'), null)
  assert.equal(starFrame(b, '太陰').complete, false)
  assert.equal(starFrame(b, '太陰').slots[10].star, null)
})
test('C61–64 大限順逆均交替，暗命年支與同干兩宮保留，來因只一宮', () => {
  for (const b of many()) {
    const s = b.palaces.toSorted((a, z) => a.range[0] - z.range[0]).map((p) => structure(b, p.pos)?.kind)
    assert.ok(s.every((r, i) => r && (!i || r !== s[i - 1])))
    const r = roots(b)
    assert.equal(r.stem.length, '辛壬'.includes(b.natal.stem) ? 2 : 1)
    assert.equal(branches[r.branch], b.yearGZ[1])
    const from = b.palaces.filter((p) => p.origin)
    assert.equal(from.length, 1)
    assert.ok(r.stem.includes(from[0].pos) && from[0].pos < 10)
    assert.match(structureSummary(period(b, b.lunarYear + 12)), /這一限/)
  }
  assert.equal(structure(sample(), -1), null)
})
test('各星四化啟示只用同干同源兩實星，缺任一條邊不套用', () => {
  const counts = []
  for (let i = 0; i < 10; i++) {
    const b = sample(1944 + i),
      all = b.palaces.flatMap((p) => p.main)
    const hits = all.filter((s) => starPair(b, s))
    counts.push(hits.length)
    for (const star of hits) {
      const pair = starPair(b, star)
      assert.equal(pair.edges[0].star, star)
      assert.equal(starPair(b, star, { ...b.natal }), null)
      for (const e of pair.edges) {
        const saved = b.natal.fly[e.k]
        b.natal.fly[e.k] = { ...saved, pos: mod(saved.pos + 1) }
        assert.equal(starPair(b, star), null)
        b.natal.fly[e.k] = saved
      }
    }
  }
  assert.deepEqual(counts, [2, 3, 2, 3, 2, 3, 3, 2, 2, 3])
})
test('十二起點、十干、六十年支干、每層所有落點與宮干判讀一致，沒有改動原盤', () => {
  const paths = new Set(),
    modes = new Set(),
    found = new Set()
  for (const b of many()) {
    const c = period(b, b.lunarYear + 25),
      old = data(c)
    for (const p of b.palaces) {
      const t = graph(c, c.timeline[p.pos], p.pos)
      assert.equal(t.edges.length, 48)
      assert.equal(t.selected.length, 4)
      assert.equal(t.cells.flatMap((x) => x.selected).length, 4)
      for (const [k, e] of t.selected.entries()) {
        const r = flights(b, b.natal, p.role)[k]
        paths.add(p.stem + k)
        modes.add(e.mode)
        assert.equal(e.pos, b.stars[transform[p.stem][k]])
        assert.equal(e.opp, mod(e.pos + 6))
        assert.equal(e.pos, r.pos)
        assert.equal(e.mode, p.pos === e.pos ? '自化' : e.opp === p.pos ? '射出' : '飛入')
        assert.equal(t.cells[e.pos].incoming.includes(e), e.from !== e.pos)
        if (r.meta && [1, 6, 7, 10].includes(p.role)) found.add(p.role)
      }
      for (const [i, g] of [b.natal, c.decade, c.year, c.timeline[p.pos]].entries()) {
        assert.deepEqual(
          t.layers[i].map((e) => e.pos),
          g.fly.map((e) => e.pos),
        )
        for (const cell of t.cells) assert.equal(at(g, cell.overlays[i].role), cell.p.pos)
      }
    }
    assert.equal(data(c), old)
  }
  assert.equal(modes.size, 3)
  assert.equal(paths.size, 40)
  assert.ok(found.has(6) && found.has(1))
})
test('合成紫殺巳，重現四落點、同宮雙飛、自化、射出、來因與借星', () => {
  const b = sample(),
    c = period(b, 2026),
    t = graph(c, c.timeline[0], pos('巳'))
  assert.deepEqual(
    b.palaces.map((p) => p.main.join('')),
    ['太陽巨門', '天相', '天機天梁', '紫微七殺', '', '', '', '廉貞破軍', '', '天府', '天同太陰', '武曲貪狼'],
  )
  assert.deepEqual(
    t.selected.map((e) => e.star + e.mark + branches[e.pos]),
    ['武曲祿丑', '貪狼權丑', '天梁科辰', '文曲忌申'],
  )
  assert.equal(t.cells.find((x) => x.origin).p.label, '甲戌')
  for (const [k, star] of [
    ['酉', '破軍祿'],
    ['子', '天同祿'],
    ['辰', '天機忌'],
  ])
    assert.ok(t.cells[pos(k)].self.some((e) => e.star + e.mark === star))
  assert.deepEqual(
    t.cells[pos('午')].sent.map((e) => e.star + e.mark + branches[e.pos]),
    ['太陰科子', '天同忌子'],
  )
  assert.deepEqual(
    t.cells.filter((x) => !x.p.main.length).map((x) => x.borrow.stars.join('')),
    ['天同太陰', '武曲貪狼', '太陽巨門', '天機天梁'],
  )
  const alt = sample(1944, 9, 28, '09:00')
  assert.notEqual(b.natal.pos, alt.natal.pos)
  assert.notEqual(b.stars.文曲, alt.stars.文曲)
})
test('起限前無大限標，外部月、缺實坐和來源衝突停算', () => {
  const b = sample(),
    c = period(b, b.lunarYear),
    m = c.timeline[0]
  assert.equal(graph(c, m, 1).cells[0].overlays.length, 3)
  assert.equal(graph(c, { ...m }, 1), null)
  assert.equal(graph(c, m, 12), null)
  b.palaces[0].fly[0].star = '天魁'
  assert.equal(graph(c, m, 1), null)
})
test('B61、C45 魁鉞十干兩套排法，五干分歧，其他實星和四化不動', () => {
  const dif = []
  for (let j = 0; j < 10; j++) {
    const b = sample(1944 + j),
      alt = sample(1944 + j, 9, 28, '08:00', 'book')
    const names = ['天魁', '天鉞']
    if (b.stars.天魁 !== alt.stars.天魁) dif.push(stems[j])
    for (const [i, s] of names.entries()) {
      assert.equal(branches[alt.stars[s]], ['未申酉亥丑子丑寅卯巳', '丑子亥酉未申未午巳卯'][i][j])
      assert.equal(branches[b.stars[s]], ['丑子亥亥丑子丑午卯卯', '未申酉酉未申未寅巳巳'][i][j])
      for (const x of [b, alt])
        assert.deepEqual(
          x.palaces.filter((p) => p.minor.includes(s)).map((p) => p.pos),
          [x.stars[s]],
        )
    }
    for (const key in b.stars) if (!names.includes(key)) assert.equal(alt.stars[key], b.stars[key])
    assert.deepEqual(
      alt.palaces.map((p) => p.fly),
      b.palaces.map((p) => p.fly),
    )
  }
  assert.equal(dif.join(''), '甲乙丙辛癸')
  assert.throws(() => sample(1944, 9, 28, '08:00', 'unknown'))
})
test('E288–296 合參只需對方干支，120 組合法性、兩組四化與反向驗證', () => {
  const b = sample(),
    c = period(b, 2026),
    old = data(c)
  let valid = 0
  for (const [j, stem] of [...stems].entries())
    for (const [i, branch] of [...branches].entries()) {
      const gz = stem + branch,
        r = projection(c, gz)
      assert.equal(validYear(gz), j % 2 === i % 2)
      if (j % 2 !== i % 2) {
        assert.equal(r, null)
        continue
      }
      valid++
      assert.equal(r.pos, i)
      assert.equal(r.stem, b.palaces[i].stem)
      assert.deepEqual(
        r.first.map((e) => e.star),
        transform[stem],
      )
      assert.deepEqual(
        r.second.map((e) => e.star),
        transform[b.palaces[i].stem],
      )
      for (const e of [...r.first, ...r.second]) {
        assert.equal(e.pos, b.stars[e.star])
        assert.equal(e.oppRole, mod(e.natal + 6))
        assert.equal(at(c.decade, e.decade), e.pos)
      }
    }
  assert.equal(valid, 60)
  for (const invalid of [null, undefined, '', '甲', '甲子子', '甲丑', 'A', '庚 子'])
    assert.equal(projection(c, invalid), null)
  const second = sample(1952, 3, 10)
  const forward = projection(c, second.yearGZ),
    reverse = projection(period(second, 2026), b.yearGZ)
  assert.notDeepEqual(
    forward.first.map((e) => e.pos),
    reverse.first.map((e) => e.pos),
  )
  assert.equal(data(c), old)
  assert.equal(projection(period(b, b.lunarYear), '甲子').first[0].decade, null)
  b.palaces[b.stars.廉貞].main = []
  assert.equal(projection(c, '甲子'), null)
})
test('E288 本夫忌遇對方祿的例外，移去任一條件、換支、換干', () => {
  const b = sample(1922),
    c = period(b, 2026)
  const spouse = at(b.natal, 2)
  const stemsAt = [...stems].filter((s) => b.fly(s)[0].pos === spouse)
  const rule = (gz) => projection(c, gz).notes.some((t) => t.includes('緩和'))
  const candidates = [...stems].flatMap((s) => [...branches].map((v) => s + v).filter(validYear))
  const gz = candidates.find((t) => stemsAt.includes(t[0]))
  assert.ok(gz)
  b.natal.fly[3].pos = spouse
  assert.ok(rule(gz))
  assert.ok(!rule(candidates.find((t) => !stemsAt.includes(t[0]))))
  b.natal.fly[3].pos = mod(spouse + 6)
  assert.ok(!rule(gz))
  const a = projection(c, '甲子'),
    z = projection(c, '甲寅')
  assert.deepEqual(a.first, z.first)
  assert.notEqual(a.pos, z.pos)
  assert.notDeepEqual(a.second, z.second)
})
test('B26、C34、E211 例日與五鼠遁，六十日每個時辰邊界對照曆法套件', () => {
  assert.equal(dayHour('1988-03-17', '10:00').day, '辛未')
  assert.equal(dayHour('2000-07-01', '08:00').day, '庚申')
  const seen = new Set()
  for (let d = 0; d < 60; d++)
    for (let hr = 0; hr < 24; hr++)
      for (const min of [0, 59]) {
        const now = Solar.fromYmd(2024, 2, 1).next(d),
          time = String(hr).padStart(2, '0') + ':' + String(min).padStart(2, '0')
        const r = dayHour(now.toYmd(), time)
        const lunar = Solar.fromYmdHms(now.getYear(), now.getMonth(), now.getDay(), hr, min, 0).getLunar()
        assert.equal(r.day, lunar.getDayInGanZhiExact())
        assert.equal(r.hour, lunar.getTimeInGanZhi())
        seen.add(r.day)
      }
  assert.equal(seen.size, 60)
  for (const date of ['1900-02-29', '2024-13-10', '2026-02-30', '2024-03-00', ''])
    assert.equal(dayHour(date, '00:00'), null)
  for (const time of ['24:00', '00:60', '8:00', '']) assert.equal(dayHour('2024-01-01', time), null)
})
test('跨正月、閏月十五、晚子、未起限與超限不沿用舊層', () => {
  const b = sample(2002)
  const a = fineTime(b, '2024-02-09', '22:59'),
    z = fineTime(b, '2024-02-09', '23:00')
  assert.equal(a.year, 2023)
  assert.equal(z.year, 2024)
  assert.equal(z.month, '正月')
  assert.equal(z.day, fineTime(b, '2024-02-10', '00:00').day)
  const leap = period(b, 2025).timeline.find((m) => m.n < 0)
  assert.equal(fineTime(b, leap.end, '22:59').month, leap.name)
  assert.notEqual(fineTime(b, leap.end, '23:00').month, leap.name)
  assert.equal(fineTime(b, b.solar, '07:59'), null)
  assert.equal(fineTime(b, b.solar, '08:00').upper.length, 3)
  assert.equal(fineTime(b, '2199-12-01', '00:00'), null)
})
test('日忌沖斗君只記位置，B148 月干條件不延至流日或時辰', () => {
  const b = sample()
  const seen = new Set()
  for (let i = 0; i < 12; i++) {
    const t = fineTime(b, '2026-05-' + String(i + 1).padStart(2, '0'), '07:00')
    const hit = t.layers[0].fly[3].opp === pos(t.dou)
    assert.equal(t.hit, hit)
    assert.doesNotMatch(t.note, /行事較費力/)
    assert.equal(t.monthHit, t.upper.at(-1).fly[3].opp === pos(t.dou))
    seen.add(hit)
    for (const g of t.layers) {
      assert.equal(g.pos, undefined)
      for (const e of g.fly)
        assert.deepEqual(
          e.roles,
          t.upper.map((x) => roleOf(x, e.pos)),
        )
    }
  }
  assert.equal(seen.size, 2)
})
test('B27–29 東加西減、夏令時間、跨時辰與跨日，缺值拒算', () => {
  const at = (v, dst = false, t = '08:55') => meanTime('2026-03-01', t, v, 8, dst)
  assert.equal(at(120).changed, false)
  assert.equal(at(121.5).time, '09:01:00')
  assert.ok(at(121.5).changed)
  assert.equal(at(119, false, '00:02').date, '2026-02-28')
  assert.equal(at(120, true, '00:04').time, '23:04:00')
  assert.equal(at(120, true, '00:04').changed, false)
  assert.equal(at(121 + 31 / 60).diff, 364)
  for (const v of [null, undefined, NaN, 181]) assert.equal(at(v), null)
})
test('B165 E101 D198 經濟遁數從寅順行到當年支，非書例只顯示結構', () => {
  assert.deepEqual(yearReference(1988).walk, ['甲寅', '乙卯', '丙辰'])
  assert.equal(yearReference(1989).hidden, '己')
  assert.equal(yearReference(1989).inner, yearReference(1989).outer)
  assert.equal(yearReference(2008).hidden, '甲')
  assert.equal(yearReference(2006).hidden, '戊')
  assert.equal(yearReference(2026).example, undefined)
  assert.equal(yearReference(null), null)
  for (let y = 1980; y < 2040; y++) {
    const x = yearReference(y)
    assert.equal(x.walk.at(-1)[1], x.gz[1])
    assert.equal(x.walk[0][1], '寅')
    assert.equal(x.hidden, yearReference(y + 60).hidden)
  }
})
test('四個缺表宮職的條件式判讀，排除跨層、反向、同源牴觸和缺生年忌', () => {
  for (const [i, r, k, ref] of [
    [1, 6, 0, 'E118–120'],
    [10, 6, 3, 'D141–142'],
    [12, 1, 3, 'B172'],
    [143, 7, 3, 'D95'],
    [241, 10, 3, 'B259'],
  ]) {
    const b = sample(1900 + (i % 120), (i % 12) + 1, (i % 27) + 1, String(i % 24).padStart(2, '0') + ':00')
    const edge = emission(b, b.natal, r, k)
    assert.equal(flights(b, b.natal, r)[k].meta.ref, ref)
    assert.equal(flights(b, { ...b.natal }, r)[k].meta, undefined)
    assert.equal(specialFlight(b, r, { ...edge, clock: true }), null)
    assert.equal(specialFlight(b, r, { ...edge, from: edge.opp === edge.from ? edge.pos : edge.opp }), null)
    if ([7, 10].includes(r)) {
      const old = b.natal.fly[3].pos
      b.natal.fly[3].pos = mod(old + 1)
      assert.equal(flights(b, b.natal, r)[k].meta, undefined)
      b.natal.fly[3].pos = old
      if (r === 10) {
        b.palaces[edge.pos].fly[1].pos = edge.pos
        assert.equal(flights(b, b.natal, r)[k].meta, undefined)
      }
    }
  }
})
test('E431–432 兄友權忌不分先後，限權重疊須本兄、本忌和大官同位', () => {
  const b = sample(),
    n = b.natal,
    p = b.palaces[at(n, 1)]
  const d = { name: '大限', pos: mod(p.pos + 8), fly: b.fly('丁') }
  for (const a of [1, 3]) {
    n.fly[a].pos = p.pos
    p.fly[4 - a].pos = p.pos
    assert.match(peerCases({ b }).join(''), /權忌同見/)
    n.fly[a].pos = n.pos
    assert.doesNotMatch(peerCases({ b }).join(''), /權忌同見/)
  }
  n.fly[3].pos = d.fly[1].pos = p.pos
  const text = () => peerCases({ b, decade: d }).join('')
  assert.match(text(), /上下班/)
  d.pos = mod(d.pos + 1)
  assert.doesNotMatch(text(), /上下班/)
  d.pos = mod(d.pos - 1)
  d.fly[1].pos = n.pos
  assert.doesNotMatch(text(), /上下班/)
  n.fly[3].pos = n.pos
  d.fly[1].pos = p.pos
  assert.doesNotMatch(text(), /上下班/)
})
test('E293–296 兩段合讀，逐一撤去必要宮位、換化星與對調來源', async () => {
  const { combinedReading } = await import('../src/partner.js')
  const rows = [
    ['甲', '丙', [3, 3, 11, 10, 0, 8, null, 3], '親密'],
    ['乙', '丁', [8, 8, null, 0, 0, 0, 8, 10], '心結'],
    ['丙', '戊', [0, 8, null, 3, 11, 0, 4, 8], '自主'],
    ['丁', '己', [0, 0, 8, 10, 11, 11, 8, 4], '金錢'],
    ['戊', '庚', [11, 0, 4, 8, 10, 11, 0, 0], '體貼'],
    ['己', '辛', [11, 11, 8, 4, 10, 10, 4, 6], '遷移'],
    ['庚', '壬', [10, 11, 0, 0, 8, 7, 6, 11], '摩擦'],
  ]
  for (const [a, z, positions, word] of rows) {
    const edges = positions.map((natal, i) => {
      const k = i % 4,
        stem = i < 4 ? a : z
      return { stem, k, natal, star: transform[stem][k] }
    })
    const read = (xs) => combinedReading(xs.slice(0, 4), xs.slice(4))
    assert.ok(read(edges).includes(word))
    assert.equal(combinedReading(edges.slice(4), edges.slice(0, 4)), null)
    for (const [i, e] of edges.entries()) {
      if (e.natal == null) continue
      for (const replacement of [null, { ...e, natal: mod(e.natal + 6) }, { ...e, star: '缺' }]) {
        const changed = edges.slice()
        changed[i] = replacement
        assert.equal(read(changed), null)
      }
    }
  }
})
test('A6 天機須實坐兄弟，D95 分開巨門忌去向、同源合流及命遷借照', () => {
  const make = (y, m, d, time) => birth({ y, m, d, time, gender: '女', calendar: 'lunar', school: 'book' })
  const bro = make(1984, 7, 1, '04:00')
  const get = (b, r) => flights(b, b.natal, r)[3].meta
  assert.equal(get(bro, 1).ref, 'A6')
  const house = bro.palaces[at(bro.natal, 1)]
  house.main = house.main.filter((s) => s !== '天機')
  assert.equal(get(bro, 1), undefined)
  for (const [month, day, hour, role] of [
    [4, 6, 18, 6],
    [4, 8, 18, 4],
    [4, 14, 18, 8],
    [4, 18, 18, 9],
    [8, 1, 22, 0],
  ]) {
    const b = make(1989, month, day, hour + ':00')
    const p = b.palaces[at(b.natal, 7)]
    assert.equal(get(b, 7).id, 'flight-7-' + role + '-3')
    if (role === 6) assert.match(get(b, 7).text, /口舌/)
    else {
      for (const e of p.fly.slice(0, 3)) {
        const old = e.pos
        e.pos = p.fly[3].pos
        assert.equal(get(b, 7), undefined)
        e.pos = old
      }
      if (role === 0) {
        b.palaces[b.natal.pos].main = ['巨門', '太陽']
        b.palaces[at(b.natal, 6)].main = []
        assert.equal(get(b, 7), undefined)
      }
    }
    b.natal.fly[3].pos = mod(p.pos + 1)
    assert.equal(get(b, 7), undefined)
  }
})
test('C70–71 與各星圖分開讀第六位實星及對照，單方缺星不猜題義', async () => {
  const { frameContext, bodyDescription } = await import('../src/star-frame.js')
  const b = sample()
  const run = (s) => frameContext(b, starFrame(b, s))
  assert.match(bodyDescription(starFrame(b, '天梁')), /天府實坐.*七殺從對宮照/)
  assert.match(bodyDescription(starFrame(b, '巨門')), /破軍實坐.*天相從對宮照/)
  assert.equal(bodyDescription(starFrame(b, '紫微')), '天同實坐')
  assert.equal(bodyDescription(starFrame(b, '天機')), '紫微從對宮照入')
  assert.equal(run('太陰').locations.find((x) => x.meaning.includes('收支')).star, '巨門')
  for (const s of b.palaces.flatMap((p) => p.main)) {
    const ctx = run(s)
    for (const x of ctx.locations) {
      assert.equal(x.pos, b.stars[x.star])
      assert.equal(x.natal, b.palaces[x.pos].role)
    }
  }
  b.palaces[b.stars.天府].main = []
  assert.equal(run('天梁'), null)
  assert.equal(bodyDescription(starFrame(b, '天梁')), '本體關係待核')
})
test('C149 紫微星系明列的五干各宮聯動，不能以他星或不完整的一組替代', async () => {
  const { frameContext } = await import('../src/star-frame.js')
  const byStem = {
    甲: ['廉貞祿8', '武曲科4', '太陽忌3'],
    丙: ['天同祿5', '廉貞忌8'],
    戊: ['天機忌1'],
    庚: ['太陽祿3', '武曲權4', '天同忌5'],
    壬: ['紫微權0', '武曲忌4'],
  }
  for (let i = 0; i < 10; i++) {
    const b = sample(1944 + i)
    const read = () => frameContext(b, starFrame(b, '紫微')).links
    assert.deepEqual(
      read().map((x) => x.star + x.mark + x.relative),
      byStem[b.natal.stem] || [],
    )
    for (const h of read()) {
      const e = b.natal.fly.find((x) => x.star === h.star),
        star = e.star
      e.star = '天府'
      assert.deepEqual(read(), [])
      e.star = star
    }
  }
})
