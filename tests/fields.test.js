import test from 'node:test'
import assert from 'node:assert/strict'
import { birth, at, mod } from '../src/chart.js'
import { fields, fieldReading } from '../src/star-fields.js'
import { palaceRead } from '../src/rules.js'
import { profiles } from '../src/stars.js'
import { axisRules, expression } from '../src/axis.js'
const chart = () => birth({ y: 2003, m: 3, d: 10, time: '08:00', gender: '女' })
test('主星七宮實坐與借星分流，移星不保留前一宮判詞', () => {
  const b = chart(),
    seen = new Set()
  for (const star of Object.keys(profiles)) {
    for (const role of [1, 3, 6, 7, 9, 10, 11]) {
      const p = b.palaces[at(b.natal, role)],
        opp = b.palaces[mod(p.pos + 6)]
      p.main = [star]
      b.stars[star] = p.pos
      const find = () => palaceRead(b, p.pos).find((x) => x.id === 'field-' + star + '-' + role)
      const hit = find()
      assert.match(hit.ref, /^[AC]\d+/)
      assert.equal(hit.kind, '書義整理')
      assert.ok(hit.proof.includes('坐' + star))
      assert.doesNotMatch(hit.text, /undefined|NaN|這個面向/)
      seen.add(hit.id)
      p.main = []
      b.stars[star] = opp.pos
      opp.main = [star]
      assert.equal(find(), undefined)
      assert.equal(fieldReading(b, p, star), null)
    }
    assert.equal(fieldReading(b, b.palaces[at(b.natal, 5)], star), null)
  }
  assert.equal(seen.size, 98)
  assert.equal(Object.keys(fields).length, 98)
})
function fixture(star, r) {
  const b = chart(),
    p = b.palaces[at(b.natal, r)]
  b.stars = { [star]: p.pos }
  p.main = [star]
  p.branch = '寅'
  p.light[star] = '旺'
  for (const e of [...p.fly, ...b.natal.fly]) e.pos = mod(p.pos + 2)
  return { b, p, read: () => fieldReading(b, p, star).text }
}
test('A6 兄弟忌入命又自化時撤回，A22、23 生科與自科各能解', () => {
  const { p, b, read } = fixture('天機', 1)
  assert.doesNotMatch(read(), /牽累/)
  p.fly[3].pos = b.natal.pos
  assert.match(read(), /受牽累/)
  for (let i = 0; i < 3; i++) {
    p.fly[i].pos = p.pos
    assert.match(read(), /撤回/)
    p.fly[i].pos = mod(p.pos + 1)
    assert.doesNotMatch(read(), /撤回/)
  }
  for (const r of [1, 6]) {
    const { p, b, read } = fixture('天府', r)
    const base = read()
    for (const edges of [b.natal.fly, p.fly]) {
      edges[2].pos = p.pos
      assert.notEqual(read(), base)
      edges[2].pos = mod(p.pos + 2)
      assert.equal(read(), base)
    }
  }
})
test('A45–46 破軍的子午例外只及於各自條文', () => {
  for (const r of [1, 3, 6, 7, 9, 10, 11]) {
    const { p, read } = fixture('破軍', r)
    const base = read()
    if (r === 6) assert.match(base, /四馬/)
    for (p.branch of ['子', '午']) {
      if ([1, 3, 6].includes(r)) assert.match(read(), /沒有在這一段另給判詞/)
      else if (r === 9) assert.match(read(), /不直接採用/)
      else if (r === 10) assert.match(read(), /滿足感/)
      else assert.equal(read(), base)
    }
  }
})
test('A10–11 明暗與同宮優先，A13 家產分支，A34 四墓，A42 昌曲缺一', () => {
  const sun = fixture('太陽', 3)
  assert.doesNotMatch(sun.read(), /出色/)
  sun.b.stars.八座 = mod(sun.p.pos + 4)
  assert.match(sun.read(), /出色/)
  for (const light of ['陷', '平']) {
    sun.p.light.太陽 = light
    assert.doesNotMatch(sun.read(), /出色/)
  }
  const home = fixture('太陽', 9)
  home.p.branch = '未'
  assert.match(home.read(), /耗用/)
  home.b.stars.太陰 = home.p.pos
  assert.doesNotMatch(home.read(), /耗用/)
  const wu = fixture('武曲', 9)
  for (const [star, word] of [
    ['天相', '先失後得'],
    ['七殺', '不適合'],
    ['天府', '守住'],
  ]) {
    wu.b.stars = { [star]: wu.p.pos }
    assert.ok(wu.read().includes(word))
    wu.b.stars.擎羊 = mod(wu.p.pos + 6)
    assert.match(wu.read(), /耗損/)
  }
  const ju = fixture('巨門', 10)
  for (ju.p.branch of '辰戌丑未') assert.match(ju.read(), /看得開/)
  ju.b.natal.fly[3] = { star: '巨門', pos: ju.p.pos }
  assert.match(ju.read(), /看得開.*鑽牛角尖/)
  const qi = fixture('七殺', 1)
  for (const names of [['文昌'], ['文曲'], ['文昌', '文曲']]) {
    qi.b.stars = Object.fromEntries(names.map((k) => [k, mod(qi.p.pos + 6)]))
    assert.equal(qi.read().includes('難關'), names.length === 2)
  }
})
test('D124、130 兩組各六種路徑，互換先後與缺邊，遷移同時自祿自忌', () => {
  for (const k of [0, 2])
    for (const [a, z] of [
      ['life', 'self'],
      ['life', 'out'],
      ['life', 'away'],
      ['life', 'farSelf'],
      ['self', 'farSelf'],
      ['away', 'farSelf'],
    ]) {
      for (const [i, j, mode] of [
        [k, 3, 'ji'],
        [3, k, 'positive'],
      ]) {
        const rows = [
          { kind: a, k: i },
          { kind: z, k: j },
        ]
        assert.equal(expression(rows, k), mode)
        for (const row of rows) assert.equal(expression([row], k), 'unknown')
      }
    }
  assert.equal(
    expression(
      [0, 3].map((k) => ({ k, kind: 'farSelf' })),
      0,
    ),
    'both',
  )
  const { b, p } = fixture('天機', 6)
  b.natal.fly[0].pos = p.pos
  for (const k of [0, 3]) p.fly[k].pos = p.pos
  assert.match(palaceRead(b, p.pos).find((l) => l.id === 'combination-6-0-3').text, /兩面/)
})
test('E66–67 三化並列，四化有序，撤去忌後不殘留，雙忌不與同一來源重算', () => {
  const b = chart(),
    n = b.natal,
    m = n.pos,
    away = b.palaces[at(n, 6)],
    chief = b.palaces[m]
  for (const e of [...chief.fly, ...away.fly, ...n.fly]) e.pos = mod(m + 1)
  const out = () => {
    const ids = []
    axisRules(b, (id, ...args) => ids.push([id, args[6]]))
    return Object.fromEntries(ids)
  }
  for (let k = 0; k < 4; k++) n.fly[k].pos = m
  assert.deepEqual(out()['axis.order'].order, ['02', '23', '13'])
  assert.deepEqual(Object.keys(out()), ['axis.order', 'axis.speech', 'axis.force'])
  for (const [i, id] of ['axis.mood', 'axis.force', 'axis.speech'].entries()) {
    n.fly[i].pos = mod(m + 1)
    assert.equal(Object.keys(out()).length, 2)
    assert.ok(!(id in out()))
    n.fly[i].pos = m
  }
  b.stars.陀羅 = m
  assert.ok(out()['axis.speech'].strong)
  away.fly[3].pos = away.pos
  assert.ok('axis.double' in out())
  away.fly[3].pos = n.fly[3].pos = mod(m + 1)
  assert.deepEqual(out(), {})
})
