import test from 'node:test'
import assert from 'node:assert/strict'
import { birth, period, at, mod, branches, marks } from '../src/chart.js'
import { periodReadings, moneySequence } from '../src/period-readings.js'
import { patterns } from '../src/patterns.js'
import { relations, travelLinks, peerLinks, homeLinks } from '../src/relations.js'
import { lens } from '../src/synthesis.js'
const put = (e, pos, star = e.star) => Object.assign(e, { pos, opp: mod(pos + 6), star })
// 人工控制飛化落點，只核對觸發條件，不當作可重排的生日。
function setup() {
  const fly = () =>
    [0, 1, 2, 3].map((k) => put({ k, mark: marks[k] }, 0, ['天同', '天機', '文昌', '廉貞'][k]))
  const layer = (name, pos) => ({ name, pos, fly: fly(), stem: '丙' })
  const n = layer('本命', 0),
    d = { ...layer('大限', 2), range: [13, 22] },
    y = { ...layer('流年', 4), dou: 7 },
    m = { ...layer('八月', 6), n: 8 }
  const b = {
    natal: n,
    stars: {},
    palaces: Array.from(branches, (v, pos) => ({
      label: '丙' + v,
      stem: '丙',
      role: mod(-pos),
      pos,
      fly: fly(),
      main: [],
    })),
  }
  const p = (g, r) => b.palaces[at(g, r)]
  d.fly = p(d, 0).fly
  const c = { b, decade: d, year: y, age: 16 }
  const out = (t = 0, g = m) => Object.fromEntries(periodReadings(c, t, g).map((v) => [v.id, v]))
  const hit = (id) => {
    const rows = []
    relations(c, (key, scope, topics, head, text, proof, ref, facts) =>
      rows.push({ key, scope, topics, head, text, proof, ref, facts }),
    )
    return rows.find((r) => r.key === id)
  }
  return { b, n, d, y, m, p, c, out, hit }
}
test('E119–120 流月遷移科與月干忌各比三盤，不把本命父母或遷移忌當成同一條', () => {
  const { n, d, y, m, p, out } = setup()
  const move = p(m, 6),
    keys = ['journey.papers', 'journey.money', 'journey.adjust']
  for (const g of [d, y, m]) {
    put(move.fly[2], at(g, 11))
    for (const [i, s] of ['文昌', '文曲', '武曲', '太陰'].entries()) {
      put(m.fly[3], at(g, 11), s)
      const a = out(1)
      assert.ok(a['journey.learn'])
      assert.deepEqual(
        keys.filter((k) => a[k]),
        [keys[[0, 0, 1, 2][i]]],
      )
      assert.match(a['journey.learn'].text, /不便/)
      assert.match(a['journey.learn'].proof, new RegExp(g.name))
      put(m.fly[3], at(n, 11))
      put(move.fly[3], at(g, 11))
      assert.ok(!keys.some((k) => out(1)[k]))
      assert.ok(out(1)['journey.learn'])
    }
    put(move.fly[2], at(n, 11))
    assert.ok(!out(1)['journey.learn'])
    assert.ok(!out(1, y)['journey.learn'])
  }
})
test('B148 斗君用宮干取科，忌與煞分查，僅月干沖才為本月受阻', () => {
  const { b, n, y, m, out } = setup()
  const atDou = b.palaces[y.dou]
  put(y.fly[3], y.dou)
  put(atDou.fly[2], 7)
  const direction = () => out(0, y)['dou.direction'].facts
  assert.equal(direction().dir, '正西')
  assert.equal(direction().caveats.length, 0)
  put(n.fly[3], 7)
  put(atDou.fly[3], 7)
  b.stars.地劫 = 7
  assert.equal(direction().caveats.length, 3)
  for (const pos of [y.dou, mod(y.dou + 6), 8]) {
    put(m.fly[3], pos)
    assert.equal(!!out()['dou.month'], pos === mod(y.dou + 6))
    assert.ok(!out(0, y)['dou.month'])
    assert.ok(!out(0, y)['dou-ji'])
  }
})
test('B61、122 流年魁鉞按年干，移動流月，不把天鉞例外當成命主性別', () => {
  const { m, y, out } = setup()
  for (const [i, s] of Array.from('甲乙丙丁戊己庚辛壬癸').entries()) {
    y.stem = s
    for (m.pos = 0; m.pos < 12; m.pos++) {
      const rows = out(2)
      assert.equal(!!rows['annual.天魁'], branches[m.pos] === '未申酉亥丑子丑寅卯巳'[i])
      assert.equal(!!rows['annual.天鉞'], branches[m.pos] === '丑子亥酉未申未午巳卯'[i])
      if (rows['annual.天鉞']) assert.match(rows['annual.天鉞'].text, /女性協助者/)
    }
  }
})
test('C484–485 六條邊逐一撤除，流月只對大年月，上層未立不會越級', () => {
  const { n, d, y, m, p, c, out } = setup()
  // 沖點 10 在本、大、年、月分別為 2、3、6、10，均不在財務宮群。
  d.pos = 1
  d.fly = p(d, 0).fly
  y.pos = 4
  m.pos = 8
  const src = [d.fly[3], p(d, 4).fly[3], y.fly[3], p(y, 4).fly[3], m.fly[3], p(m, 4).fly[3]]
  assert.equal(new Set(src).size, 6)
  const set = (e, opp) => put(e, mod(opp + 6))
  for (const [i, e] of src.entries()) set(e, i === 0 ? at(n, 4) : i < 4 ? n.pos : m.pos)
  assert.equal(moneySequence(c, m).length, 3)
  assert.ok(out(3, d)['cash.period'] && out(3, y)['cash.year'] && out(3)['cash.month'])
  for (const [i, e] of src.entries()) {
    const old = e.opp
    const targets = i < 2 ? [n] : i < 4 ? [n, d, y] : [d, y, m]
    const invalid = 10
    assert.ok(targets.every((g) => [2, 3, 6, 10].includes(mod(g.pos - invalid))))
    set(e, invalid)
    assert.equal(moneySequence(c, m).length, Math.floor(i / 2))
    assert.ok(!out(3)['cash.month'])
    set(e, old)
  }
  y.pos = 1
  m.pos = 9
  // 位置 11 在本命為兄弟，大、年、月各為 2、2、10。流年可用而流月不可用。
  for (const edge of [y.fly[3], p(y, 4).fly[3], m.fly[3], p(m, 4).fly[3]]) set(edge, 11)
  assert.equal(moneySequence(c, m).length, 2)
  c.decade = null
  assert.deepEqual(moneySequence(c, m), [])
  assert.ok(!out(3)['cash.month'])
})
test('B160 區分坐忌、受沖、收支區間兩端及跨大限起點', () => {
  const { n, d, y, m, p, c, out } = setup()
  const cash = p(d, 4).fly[3]
  put(cash, at(n, 10))
  for (let delta = 0; delta < 12; delta++) {
    m.pos = y.pos = mod(cash.pos + delta)
    assert.equal(!!out(3, y)['cash.seated'], delta === 0)
    assert.equal(!!out(3, y)['cash.turn'], delta >= 4 && delta <= 6)
    assert.equal(!!out(3)['cash.dou'], delta === 6)
  }
  y.pos = at(n, 4)
  c.age = d.range[0]
  assert.ok(!out(3, y)['cash.turn'])
  put(cash, at(n, 4))
  m.pos = y.pos = cash.opp
  assert.ok(out(3)['cash.temporary'])
  y.pos = mod(y.pos + 1)
  assert.ok(!out(3)['cash.temporary'])
})
test('實際解析時換月不保留前月資料', () => {
  const b = birth({ y: 2003, m: 3, d: 10, time: '08:00', gender: '女' }),
    c = period(b, 2026)
  const month = (i) => periodReadings(c, 1, c.timeline[i]).map((v) => v.id)
  assert.deepEqual(month(7), ['journey.adjust', 'journey.learn'])
  assert.deepEqual(month(8), [])
  assert.match(lens(c, 1, c.timeline[8]).heading, /延伸/)
  assert.match(lens(c, 1, c.timeline[7]).practice, /生活應用/)
})
test('B168 先看大友祿，再查自化、忌沖及同時成立的衝突', () => {
  const { n, d, p, hit } = setup()
  const cash = p(n, 4),
    friend = p(d, 7),
    read = () => hit('peers.income')
  assert.equal(read(), undefined)
  put(friend.fly[0], cash.pos)
  put(friend.fly[3], at(n, 6))
  assert.match(read().text, /帶走/)
  for (const mask of [1, 2, 3, 0]) {
    put(cash.fly[0], mask & 1 ? cash.pos : 0)
    put(cash.fly[3], mask & 2 ? cash.pos : 0)
    if (mask) assert.match(read().text, /不能合併/)
    if (mask === 3) assert.match(read().text, /沒有指定先後/)
    if (mask === 2) assert.match(read().text, /未接受/)
    if (mask === 1) assert.match(read().text, /禮物/)
    assert.ok(hit('peers.money').facts.block)
  }
  put(friend.fly[3], at(n, 9))
  assert.match(read().text, /合夥/)
  put(friend.fly[0], at(n, 10))
  assert.ok(hit('peers.money'))
  assert.equal(read(), undefined)
})
test('B168 三種兄弟宮來源與雙路徑必須在同一盤成立', () => {
  const { n, d, p, hit } = setup()
  for (const [g, t, id] of [
    [n, n, 'siblings.swings'],
    [d, n, 'siblings.cross'],
    [d, d, 'siblings.local'],
  ]) {
    const a = p(g, 1)
    put(a.fly[0], at(t, 9))
    put(a.fly[3], at(t, 11))
    assert.equal(hit(id).facts.light, id === 'siblings.local')
    for (const k of [0, 3]) {
      const old = a.fly[k].pos
      put(a.fly[k], 0)
      assert.equal(hit(id), undefined)
      put(a.fly[k], old)
    }
  }
})
test('B172、D95–96 兄弟宮空宮互沖與自忌回祿權的必要條件', () => {
  const { n, p, hit } = setup(),
    bro = p(n, 1),
    life = p(n, 0)
  const requireAll = (id, spec) => {
    for (const [e, pos] of spec) put(e, pos)
    assert.ok(hit(id))
    for (const [e, pos] of spec) {
      put(e, at(n, 2))
      assert.equal(hit(id), undefined)
      put(e, pos)
    }
  }
  requireAll('siblings.distance', [
    [n.fly[3], at(n, 7)],
    [bro.fly[3], at(n, 6)],
    [life.fly[3], at(n, 7)],
  ])
  bro.main = ['天府']
  assert.equal(hit('siblings.distance'), undefined)
  requireAll('siblings.return', [
    [n.fly[3], bro.pos],
    [bro.fly[3], bro.pos],
    [bro.fly[0], n.pos],
    [bro.fly[1], at(n, 4)],
  ])
  put(bro.fly[3], at(n, 5))
  assert.equal(hit('siblings.parents').facts.own, false)
  put(life.fly[3], at(n, 11))
  assert.equal(hit('siblings.parents').facts.own, true)
})
test('E118–120 父母實入、疾照及本大祿忌相遇', () => {
  const { b, n, d, p, hit } = setup(),
    road = p(n, 6),
    limit = p(d, 6)
  assert.equal(travelLinks(b, n, [n]).length, 0)
  put(road.fly[0], at(n, 5))
  assert.equal(hit('movement.natal').facts.weak, true)
  put(road.fly[0], at(n, 11))
  assert.equal(hit('movement.natal').facts.weak, false)
  put(limit.fly[3], at(d, 11))
  assert.ok(hit('movement.decade').facts.repeat && hit('movement.decade').facts.both)
  assert.equal(hit('movement.decade').facts.together, false)
  assert.doesNotMatch(hit('movement.decade').text, /較強的組合/)
  put(limit.fly[0], at(n, 11))
  assert.equal(hit('movement.decade').facts.together, false)
  put(limit.fly[0], at(d, 5))
  assert.equal(hit('movement.decade').facts.together, true)
  assert.match(hit('movement.decade').text, /較強的組合/)
  put(limit.fly[0], 0)
  put(road.fly[0], 0)
  assert.ok(!hit('movement.decade').facts.repeat && !hit('movement.decade').facts.both)
  put(limit.fly[3], 0)
  assert.equal(hit('movement.decade'), undefined)
})
test('E164 本大年財帛連續，流財可到大兄，重疊與坐財條件各自獨立', () => {
  const { b, n, d, y, p, hit } = setup()
  for (const g of [n, d, y]) put(p(g, 4).fly[3], at(g === y ? d : n, 1))
  const read = () => hit('cash.peers.year')
  assert.ok(read().facts.repeat)
  for (const g of [n, d, y]) {
    const e = p(g, 4).fly[3],
      old = e.pos
    put(e, 0)
    assert.ok(!read()?.facts.repeat)
    put(e, old)
  }
  d.pos = 3
  put(p(d, 0).fly[3], at(n, 4))
  assert.ok(peerLinks(b, d, [n]).some((x) => x.mode === 'overlap'))
  d.pos = at(n, 4)
  put(p(d, 0).fly[3], at(n, 7))
  assert.ok(peerLinks(b, d, [n]).some((x) => x.mode === 'life'))
})
test('E166–167 入與沖分級，必須再核反向，無大限不報跨期', () => {
  const { b, n, d, p, c, hit } = setup()
  put(p(n, 4).fly[3], at(n, 9))
  assert.equal(homeLinks(b, null)[0].opposite, false)
  assert.ok(!hit('cash.return'))
  put(p(n, 4).fly[3], at(n, 3))
  assert.ok(hit('cash.house.natal').facts.severe)
  d.pos = at(n, 3)
  assert.equal(hit('cash.return').facts.reverse, 0)
  put(p(d, 4).fly[3], at(n, 10))
  assert.equal(hit('cash.return').facts.reverse, 1)
  c.decade = null
  assert.ok(!hit('cash.return') && !hit('cash.house.decade'))
})
test('E435 大官發忌才解作主管或內部，天機、武曲細分；E184、209 福德層次', () => {
  const { n, d, p, hit } = setup()
  const job = p(d, 8)
  assert.ok(!hit('staff.manager'))
  put(job.fly[3], at(n, 7))
  assert.ok(hit('staff.manager'))
  for (const [s, word] of [
    ['天機', '分歧'],
    ['武曲', '款項'],
    ['太陰', '協調'],
  ]) {
    put(job.fly[3], at(d, 1), s)
    assert.ok(hit('staff.team').text.includes(word))
    assert.ok(!hit('staff.manager'))
  }
  put(p(d, 10).fly[3], at(n, 8))
  assert.ok(!hit('rest.dress'))
  put(p(d, 10).fly[3], job.pos)
  assert.ok(hit('rest.dress'))
  d.pos = 3
  put(p(d, 10).fly[3], at(n, 10))
  assert.ok(hit('rest.peers'))
  put(p(d, 10).fly[3], at(n, 4))
  assert.ok(!hit('rest.peers'))
})
test('D95 交友忌回命，命雙星可借時或同源相碰時，不能直接報回應', () => {
  const { n, p, hit } = setup(),
    friends = p(n, 7)
  put(n.fly[3], friends.pos)
  put(friends.fly[3], n.pos, '巨門')
  for (let k = 0; k < 3; k++) put(friends.fly[k], at(n, 2))
  assert.ok(hit('peers.separate'))
  p(n, 0).main = ['天機', '巨門']
  assert.ok(hit('peers.borrow') && !hit('peers.separate'))
  p(n, 6).main = ['太陽']
  assert.ok(!hit('peers.borrow') && hit('peers.separate'))
  put(friends.fly[1], n.pos)
  assert.ok(!hit('peers.separate'))
  put(friends.fly[3], at(n, 6), '巨門')
  assert.ok(!hit('peers.words'))
  friends.stem = '丁'
  assert.ok(hit('peers.words'))
})
test('E441 交友的不同目的宮分入照與權，生祿忌交會分開記；解法不詳保留結構', () => {
  const { n, d, p, hit } = setup(),
    friend = p(d, 7),
    base = p(n, 7)
  for (const [r, id] of [
    [9, 'home'],
    [2, 'couple'],
    [4, 'money'],
    [8, 'work'],
  ]) {
    const read = () => hit('peers.' + id)
    for (const k of [0, 1, 2]) {
      put(friend.fly[k], at(n, r))
      assert.equal(!!read(), r === 8 || k !== 1)
      put(friend.fly[k], at(n, mod(r + 6)))
      assert.equal(!!read(), r === 8 || (r === 4 && k !== 1))
      put(friend.fly[k], 0)
      assert.equal(read(), undefined)
    }
  }
  put(friend.fly[3], at(n, 1))
  assert.equal(hit('peers.unresolved'), undefined)
  for (let k = 0; k < 4; k++) {
    put(base.fly[k], base.pos)
    assert.deepEqual(hit('peers.unresolved').facts.self, [k])
    put(base.fly[k], 0)
  }
  assert.deepEqual(hit('peers.exchange').facts.exchange, [0, 3])
  put(n.fly[3], 1)
  put(n.fly[0], 2)
  assert.equal(hit('peers.exchange'), undefined)
  const real = period(birth({ y: 2003, m: 3, d: 10, time: '08:00', gender: '女' }), 2026)
  put(real.b.palaces[at(real.decade, 7)].fly[3], at(real.b.natal, 1))
  const peers = real.b.palaces[at(real.b.natal, 7)]
  put(peers.fly[2], peers.pos)
  assert.ok(patterns(real).find((r) => r.id === 'peers.unresolved').researchOnly)
})
test('B259 福德回財須本財無自化，D54 父母自化次序，E199 各種干擾', () => {
  const { n, p, hit } = setup(),
    cash = p(n, 4),
    rest = p(n, 10),
    parent = p(n, 11)
  put(n.fly[3], cash.pos)
  put(rest.fly[3], cash.pos)
  assert.ok(hit('rest.keep') && hit('rest.pressure'))
  for (const e of cash.fly) {
    put(e, cash.pos)
    assert.ok(!hit('rest.keep'))
    put(e, 0)
  }
  put(n.fly[3], parent.pos)
  put(rest.fly[3], 0)
  assert.ok(!hit('rest.keep') && !hit('rest.pressure') && !hit('parent.reply'))
  put(parent.fly[1], parent.pos)
  assert.match(hit('parent.reply').text, /氣氛/)
  put(parent.fly[2], parent.pos)
  assert.match(hit('parent.reply').text, /氣氛.*圓融/)
  put(n.fly[3], 0)
  assert.ok(!hit('parent.reply'))
})
