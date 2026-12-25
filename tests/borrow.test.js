import test from 'node:test'
import assert from 'node:assert/strict'
import { birth, layers, at, mod, period, roleOf } from '../src/chart.js'
import { borrowing, borrowDecade, borrowRead, borrowLayer, flank, satellites } from '../src/borrow.js'
import { palaceRead } from '../src/rules.js'
import { reservoirs, patterns } from '../src/patterns.js'

// 以下日期為合成條件，沒有還原任何使用者生日。命例比對只核所列條件。
const make = (y, m, d, t = 0, gender = '男') =>
  birth({ y, m, d, time: String(2 * t).padStart(2, '0') + ':00', gender, calendar: 'lunar' })
const grid = () => make(1944, 8, 12, 4, '女')
const get = (b, r) => b.palaces[at(b.natal, r)]
const lines = (b, r) => palaceRead(b, get(b, r).pos)
const hit = (b, r, id) => lines(b, r).find((e) => e.id === 'borrow.' + id)
const remove = (p, star) => {
  const a = p.main.includes(star) ? p.main : p.minor
  assert.ok(a.includes(star))
  a.splice(a.indexOf(star), 1)
}
test('B84 第六圖全盤與四個目標宮，借讀不改主輔星、亮度、四化或排盤書表', () => {
  const b = grid(),
    snapshot = JSON.stringify(b)
  assert.deepEqual([b.yearGZ, b.gender, b.group, b.natal.pos, b.bodyPos], ['甲申', '女', '木三局', 3, 11])
  assert.deepEqual(
    b.palaces.map((p) => p.main.join('')),
    ['太陽巨門', '天相', '天機天梁', '紫微七殺', '', '', '', '廉貞破軍', '', '天府', '天同太陰', '武曲貪狼'],
  )
  for (const [r, here, far, stars, id, phrase] of [
    [11, '庚午', '丙子', '天同太陰', 'care', '太陰化科、天同化忌'],
    [10, '辛未', '丁丑', '武曲貪狼', 'rest', '武曲有生年科'],
    [9, '壬申', '丙寅', '太陽巨門', 'home', '生年忌落在子女宮'],
    [7, '甲戌', '戊辰', '天機天梁', 'mentor', '兄弟宮的天機另有自化忌'],
  ]) {
    const v = borrowing(b, get(b, r).pos)
    assert.deepEqual([v.kind, v.p.label, v.q.label, v.stars.join('')], ['opposite', here, far, stars])
    assert.ok(hit(b, r, id).text.includes(phrase))
    assert.equal(hit(b, r, id).kind, '星宮延伸')
    assert.ok(!lines(b, r).some((e) => /^(field|combination|self|birth|ji)-/.test(e.id)))
    for (const removeStar of v.stars) {
      const clone = grid()
      remove(get(clone, r + 6), removeStar)
      assert.equal(hit(clone, r, id), undefined)
    }
    const x = grid()
    get(x, r).main.push('天府')
    assert.equal(hit(x, r, id), undefined)
    assert.equal(borrowing(x, v.p.pos).kind, 'native')
  }
  assert.deepEqual(satellites(get(b, 11)).obstacles, ['火星'])
  assert.deepEqual(satellites(get(b, 11)).helpers, ['文昌'])
  assert.deepEqual(satellites(get(b, 5)).obstacles, [])
  assert.deepEqual(satellites(get(b, 5)).helpers, [])
  assert.equal(JSON.stringify(b), snapshot)
})
test('A128 五曜逐一觸發，撤去即改回借照，實坐及一般宮職排除借命主', () => {
  for (const star of ['祿存', '天魁', '天鉞', '左輔', '右弼']) {
    const b = make(1991, 6, 10),
      p = get(b, 0)
    p.minor = [star, '火星']
    assert.equal(borrowing(b, p.pos).label, '借命主' + b.soul)
    assert.ok(hit(b, 0, 'life') && hit(b, 0, 'body'))
    assert.ok(!hit(b, 0, 'axis') && !hit(b, 0, 'effects'))
    remove(p, star)
    assert.equal(borrowing(b, p.pos).kind, 'opposite')
    assert.ok(!hit(b, 0, 'life') && !hit(b, 0, 'body'))
    p.minor.push(star)
    p.main = ['七殺']
    assert.equal(borrowing(b, p.pos).kind, 'native')
    assert.ok(!hit(b, 0, 'life') && !hit(b, 0, 'body'))
    const g = grid(),
      f = get(g, 10)
    f.minor = [star]
    assert.deepEqual(borrowing(g, f.pos).stars, ['武曲', '貪狼'])
    assert.ok(!hit(g, 10, 'life') && !hit(g, 10, 'body'))
    f.body = true
    assert.ok(hit(g, 10, 'body').text.includes(g.body))
    assert.ok(!hit(g, 10, 'life') && hit(g, 10, 'rest'))
    f.main = ['天同']
    assert.ok(!hit(g, 10, 'body'))
  }
})
test('A128 命身不同位、無主資料不足、異表差異與單星不擴成雙星', () => {
  const b = birth({ y: 2000, m: 6, d: 10, time: '10:00', gender: '女' }),
    p = get(b, 0),
    q = get(b, 6)
  assert.deepEqual(p.minor, ['天魁'])
  assert.ok(hit(b, 0, 'life') && !hit(b, 0, 'body'))
  b.soul = undefined
  assert.match(hit(b, 0, 'life').text, /先確認命主/)
  p.minor = []
  q.main = []
  assert.ok(hit(b, 0, 'missing') && hit(b, 0, 'variant'))
  q.main = ['太陽']
  const v = borrowing(b, p.pos)
  assert.deepEqual(v.stars, ['太陽'])
  assert.ok(!v.double && !v.recheck.length && lines(b, 0).some((e) => e.id === 'star-太陽-0'))
  assert.equal(
    borrowLayer(v, { pos: p.pos, fly: [{ pos: q.pos, star: '太陽', k: 3 }] }).edges[0].relation,
    '僅對照',
  )
  assert.ok(!lines(b, 0).some((e) => e.id.startsWith('field-')))
})
test('D140、157 與 E176 借照只用正確宮干，祿權科忌依每個運限分開，缺限不回退', () => {
  const b = grid(),
    c = period(b, 2026),
    v = borrowing(b, 4)
  assert.deepEqual(
    v.sourceSelf.map((e) => e.star + e.mark),
    ['天同祿'],
  )
  assert.deepEqual(
    v.recheck.map((e) => e.star + e.mark),
    ['太陰科', '天同忌'],
  )
  const natal = JSON.stringify(v)
  for (const l of [b.natal, c.decade, c.year, ...c.timeline]) {
    const result = borrowLayer(v, l)
    assert.equal(result.role, roleOf(l, 4))
    assert.deepEqual(
      result.edges.map((e) => e.star + e.mark),
      l.fly.filter((e) => e.pos === 10 && ['天同', '太陰'].includes(e.star)).map((e) => e.star + e.mark),
    )
    assert.ok(result.edges.every((e) => e.pos === 10 && e.target === 4))
  }
  for (const [s, star, k, relation] of [
    ['丙', '天同', 0, '借照'],
    ['戊', '太陰', 1, '借照'],
    ['癸', '太陰', 2, '借照'],
    ['乙', '太陰', 3, '借入回沖'],
  ]) {
    const read = (layer) => borrowLayer(v, layer).edges.find((e) => e.k === k)
    const layer = { pos: 3, fly: b.fly(s) }
    assert.equal(read(layer).star, star)
    assert.equal(read(layer).relation, relation)
    layer.fly[k].pos = 4
    assert.equal(read(layer), undefined)
    layer.fly[k].pos = 10
    layer.fly[k].star = '文昌'
    assert.equal(read(layer), undefined)
  }
  assert.equal(borrowLayer(v, period(b, 1944).decade), null)
  assert.equal(borrowLayer(borrowing(b, 10), c.year), null)
  assert.equal(JSON.stringify(v), natal)
  v.p.fly = b.fly('丁')
  assert.deepEqual(
    borrowing(b, 4).recheck.map((e) => e.star + e.mark),
    ['太陰祿', '天同權'],
  )
  assert.doesNotMatch(hit(b, 11, 'care').text, /太陰化科/)
})
test('C261、291、309、414、417 五組借夾各驗正反兩向，逐顆撤除與任一側實坐', () => {
  for (const [ref, a, z] of [
    ['C261', [3, 26], [9, 27]],
    ['C291', [3, 25], [9, 16]],
    ['C309', [4, 22], [10, 24]],
    ['C414', [5, 27], [11, 19]],
    ['C417', [4, 14], [10, 13]],
  ]) {
    for (const [m, d] of [a, z]) {
      const b = make(1944, m, d, 0, '女'),
        f = flank(b)
      assert.equal(f.ref, ref)
      const text = hit(b, 0, 'flank.' + ref).text
      if (ref === 'C261') assert.match(text, /珍惜.*生年干/)
      if (ref === 'C414') assert.match(text, /朝斗仰斗/)
      if (ref === 'C291') assert.equal(text.includes('還符合天府守垣'), f.life.branch === '戌')
      for (const r of [0, f.side.role]) assert.equal(hit(b, r, 'flank.' + ref).ref, ref)
      for (const x of [f.life, f.far, f.source, f.other]) {
        const main = x.main
        for (const s of main) {
          x.main = main.filter((star) => s !== star)
          assert.equal(flank(b), undefined)
        }
        x.main = main
      }
      f.side.main = ['天相']
      assert.equal(flank(b), undefined)
    }
  }
})
test('B104、C263 明珠出海先核卯與亥，丁庚排除，庚未遇天鉞分列命主與另法', () => {
  for (const [y, d, blocked] of [
    [1991, 10, false],
    [1997, 10, true],
    [1990, 7, true],
  ]) {
    const b = make(y, 6, d)
    const row = hit(b, 0, blocked ? 'pearl.blocked' : 'pearl')
    assert.match(row.text, /財帛卯宮的太陽、天梁.*官祿亥宮的太陰/)
    assert.equal(row.text.includes('不取'), blocked)
    assert.equal(row.kind === '另法對照', y === 1990)
    assert.equal(!!hit(b, 0, 'life'), y === 1990)
    if (blocked) assert.ok(!hit(b, 0, 'pearl'))
    for (const role of [4, 6, 8]) {
      const palace = get(b, role),
        main = palace.main
      for (const s of main) {
        palace.main = main.filter((star) => s !== star)
        assert.ok(!borrowRead(b, b.natal.pos).some((e) => e.id.startsWith('borrow.pearl')))
      }
      palace.main = main
    }
  }
})
test('B116、C190 太陽與天梁兩向的亮度不同，缺年忌不套甲年例', () => {
  const east = make(1991, 9, 25),
    west = make(1994, 8, 10)
  assert.match(hit(east, 7, 'east').text, /借到卯.*轉旺/)
  assert.match(hit(west, 0, 'west').text, /借到酉.*落陷/)
  west.natal.fly = west.fly('乙')
  assert.ok(!hit(west, 0, 'west'))
  remove(get(east, 1), '天梁')
  assert.ok(!hit(east, 7, 'east'))
})
test('B265 乙丑天魁另法和 B269 命身文曲實坐，來源自化需完整', () => {
  const b = make(1988, 11, 1, 11)
  assert.ok(hit(b, 0, 'life'))
  assert.equal(hit(b, 0, 'poise').kind, '另法對照')
  assert.match(hit(b, 0, 'poise').text, /人情往來.*魄力/)
  for (const k of [0, 1]) {
    const g = make(1988, 11, 1, 11)
    get(g, 6).fly[k].pos = 2
    assert.ok(!hit(g, 0, 'poise'))
  }
  b.natal.fly = b.fly('丁')
  assert.ok(!hit(b, 0, 'poise'))
  for (const omit of ['body', '文曲', '文昌', 1, 2]) {
    const g = make(1980, 3, 1)
    assert.match(hit(g, 0, 'debate').text, /文曲.*天機自化權.*文昌自化科/)
    if (omit === 'body') get(g, 0).body = false
    else if (typeof omit === 'string') remove(get(g, omit === '文曲' ? 0 : 6), omit)
    else get(g, 6).fly[omit].pos = mod(g.natal.pos + 2)
    assert.ok(!hit(g, 0, 'debate'))
  }
})
test('B173 兄弟辛干追文昌，不能用交友丁干替代，父母第一段先決', () => {
  const b = make(1991, 10, 4, 7)
  assert.equal(get(b, 7).stem, '丁')
  assert.match(hit(b, 7, 'letters').text, /兄弟宮辛干.*擋回/)
  const q = get(b, 1),
    old = q.fly
  q.fly = b.fly('丁')
  assert.ok(!hit(b, 7, 'letters'))
  q.fly = old
  get(b, 11).fly[3].pos = 3
  assert.ok(!hit(b, 7, 'letters'))
})
test('C228 左右、武祿貪權都要齊，E325 忌沖田宅另核', () => {
  for (const key of ['左輔', '右弼', '武曲', '貪狼', 0, 1, 'gender']) {
    const b = make(1989, 10, 10)
    assert.match(hit(b, 4, 'resources').text, /左右.*行限/)
    if (key === 'gender') b.gender = '女'
    else if (typeof key === 'string') remove(get(b, 10), key)
    else b.natal.fly[key].pos = 4
    assert.ok(!hit(b, 4, 'resources'))
  }
  const b = make(1988, 8, 22)
  assert.match(hit(b, 8, 'space').text, /太陰忌.*田宅/)
  get(b, 8).fly[3].pos = at(b.natal, 4)
  assert.ok(!hit(b, 8, 'space'))
})
test('D97、157 日月從癸未借己丑，福德自化科不阻財庫，本宮自化或同宮多祿則排除', () => {
  const b = make(1995, 4, 26)
  const view = borrowing(b, get(b, 4).pos)
  assert.deepEqual(view.recheck, [])
  assert.deepEqual(
    view.sourceSelf.map((e) => e.star + e.mark),
    ['太陰科'],
  )
  assert.match(hit(b, 4, 'vault').text, /自化科留在福德/)
  assert.equal(reservoirs(b).find((r) => r.borrowed).rank, 1)
  assert.match(patterns({ b }).find((x) => x.id === 'vault.1').text, /福德宮.*借看/)
  const old = view.p.fly
  view.p.fly = b.fly('癸')
  assert.ok(!hit(b, 4, 'vault'))
  view.p.fly = old
  b.natal.fly[0].pos = view.q.pos
  assert.ok(!hit(b, 4, 'vault'))
})
test('B150 生年祿與借入自化權的發射干各自核對', () => {
  const b = make(1994, 10, 8, 9),
    p = get(b, 9)
  assert.match(hit(b, 9, 'guard').text, /廉貞有生年祿.*貪狼化權/)
  const old = p.fly
  p.fly = get(b, 3).fly
  assert.ok(!hit(b, 9, 'guard'))
  p.fly = old
  b.natal.fly = b.fly('乙')
  assert.ok(!hit(b, 9, 'guard'))
})
test('C387 昌曲一借一照，另一軸無主且四化逐一相符才合讀，右弼科不通借', () => {
  const sample = () => make(1988, 3, 16, 5)
  for (const [role, star] of [
    [5, '左輔'],
    [3, '右弼'],
    [6, '文昌'],
    [2, '文曲'],
    [4, '天府'],
    [0, '天相'],
    [2, '貪狼'],
    [6, '破軍'],
  ]) {
    const b = sample()
    for (const r of [0, 8, 9]) assert.match(hit(b, r, 'twoAxes').text, /右弼科.*牽制/)
    assert.deepEqual(
      borrowLayer(borrowing(b, get(b, 9).pos), b.natal).edges.map((e) => e.star),
      ['太陰', '天機'],
    )
    remove(get(b, role), star)
    assert.ok(!hit(b, 0, 'twoAxes') && !hit(b, 0, 'literary'))
  }
  for (const k of [0, 1, 2, 3]) {
    const b = sample()
    b.natal.fly[k].pos = 0
    assert.ok(!hit(b, 0, 'twoAxes') && hit(b, 0, 'literary'))
  }
  const b = sample()
  get(b, 9).main = ['天府']
  assert.ok(hit(b, 8, 'literary') && !hit(b, 9, 'twoAxes'))
  get(b, 8).main = ['天相']
  assert.ok(!hit(b, 0, 'literary') && !hit(b, 0, 'twoAxes'))
})
// 以下三例在開卷後才納入研究與回歸，不計作未見樣本。
test('B184 雙祿、左右、劫空鈴逐層可撤回', () => {
  for (const [role, s] of [
    [0, '地劫'],
    [4, '地空'],
    [8, '鈴星'],
    [4, '右弼'],
    [8, '左輔'],
    [8, '祿存'],
    [6, '巨門'],
  ]) {
    const b = make(2006, 2, 7, 2)
    const read = () => hit(b, 0, 'twoLu')
    assert.match(read().text, /雙祿朝垣.*左輔.*地劫/)
    remove(get(b, role), s)
    if (['祿存', '巨門'].includes(s)) assert.equal(read(), undefined)
    else {
      assert.equal(read().text.includes('左輔'), !['左輔', '右弼'].includes(s))
      assert.doesNotMatch(read().text, /地劫/)
    }
  }
  const b = make(2006, 2, 7, 2)
  b.natal.fly = b.fly('乙')
  assert.ok(!hit(b, 0, 'twoLu'))
})
test('C257 疾厄乙忌先到遷移，借入命宮。只見命干自化或本宮有星時不算', () => {
  const b = make(2001, 5, 26, 6)
  const read = () => hit(b, 0, 'direct')
  assert.match(read().text, /疾厄宮.*太陰化忌.*直接說/)
  const illness = get(b, 5),
    p = get(b, 0)
  p.main.push('天相')
  assert.ok(!read())
  p.main = []
  illness.fly[3].pos = p.pos
  assert.ok(!read())
  assert.ok(hit(b, 0, 'effects').text.includes('天同化忌'))
})
test('D211 只在指定大限查財帛發出的文昌忌，不外推至流年或其他宮位', () => {
  for (const r of [0, 4, 6, 8]) {
    const b = make(2019, 9, 16, 7),
      pos = at(b.natal, 6)
    const first = 2019 + get(b, 4).range[0] - 1
    const read = (y) => borrowDecade(b, pos, layers(b, y).decade)
    assert.ok(!read(first - 1) && !read(first + 10))
    assert.match(read(first).text, /文曲生年忌.*太陰自化忌.*辛干.*文昌.*回沖命宮/)
    assert.ok(read(first + 9))
    assert.ok(!borrowDecade(b, pos, layers(b, first).year))
    assert.ok(!borrowDecade(b, pos, null))
    if (r === 0) remove(get(b, 0), '文昌')
    if (r === 4) get(b, 4).fly[3].pos = pos
    if (r === 6) get(b, 6).main.push('天府')
    if (r === 8) get(b, 8).fly[3].pos = pos
    assert.ok(!read(first))
  }
})
