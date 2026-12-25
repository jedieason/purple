import { test } from 'node:test'
import assert from 'node:assert/strict'
import { birth, layers, at, mod, marks } from '../src/chart.js'
import { flights, palaceRead } from '../src/rules.js'
import { patterns } from '../src/patterns.js'
const sample = (y, d, t = 0, gender = '男') =>
  birth({ y, m: 1, d, time: String(t * 2).padStart(2, '0') + ':00', gender, calendar: 'lunar' })
test('命宮四化到五條對軸，核對四十個目的宮和四化，命遷不代填', () => {
  const b = sample(1995, 1),
    g = b.natal,
    p = b.palaces[g.pos]
  const cases = {
    1: ['同輩', '決定權', '講理', '義務'],
    7: ['同輩', '決定權', '講理', '圈子'],
    2: ['伴侶', '做主', '道理', '工作'],
    8: ['另一半', '事業', '經驗', '相處'],
    3: ['晚輩', '決定權', '教導', '操心'],
    9: ['家裡', '家庭', '美感', '家務'],
    4: ['輕鬆', '收入', '研究', '入帳'],
    10: ['精神', '內心', '精神', '說服'],
    5: ['情緒', '權力', '情緒', '直接'],
    11: ['父母', '長輩', '文書', '責備'],
  }
  for (let i = 0; i < 12; i++) {
    p.fly = p.fly.map((v) => ({ ...v, pos: at(g, i), opp: at(g, mod(i + 6)) }))
    for (const edge of flights(b, g, 0)) {
      if (!cases[i]) {
        assert.equal(edge.meta, undefined)
        continue
      }
      assert.equal(edge.dst, i)
      assert.equal(edge.mark, marks[edge.k])
      assert.equal(edge.meta.id, 'E-0-' + i + '-' + edge.k)
      assert.ok(edge.meta.text.includes(cases[i][edge.k]), edge.meta.id)
    }
  }
})
test('雙星借照要有飛權和空夫妻，撤掉任一前提即停止合讀', () => {
  const b = sample(1995, 2, 0, '女'),
    c = layers(b, 2010)
  const get = () => patterns(c).find((r) => r.id === 'work.share.decade')
  const partner = b.palaces[at(c.decade, 2)],
    work = b.palaces[at(c.decade, 8)]
  assert.deepEqual(get().facts, { exact: true, power: '貪狼', from: '未', to: '丑' })
  partner.main.push('天同')
  assert.equal(get(), undefined)
  partner.main.pop()
  const former = work.main.pop()
  assert.equal(get(), undefined)
  work.main.push(former)
  c.decade.fly[1].pos = partner.pos
  assert.equal(get(), undefined)
})
test('太陽太陰的廟旺與陷需分支，亮度不明時不推論', () => {
  for (const [y, d, t, star] of [
    [1994, 1, 4, '太陽'],
    [1995, 6, 0, '太陰'],
  ]) {
    const b = sample(y, d, t),
      p = b.palaces[at(b.natal, 4)]
    const get = () => patterns({ b }).find((r) => r.id === 'finance.light.' + star)
    assert.equal(get().facts.dark, false)
    p.light[star] = '陷'
    assert.equal(get().facts.dark, true)
    p.light[star] = '平'
    assert.equal(get(), undefined)
  }
})
test('會照的附加條件，移出三方四正只保留該星原義', () => {
  for (const [y, d, t, id, expected] of [
    [1996, 8, 1, 'affection', '廉貞'],
    [1997, 22, 0, 'debate', '巨門'],
    [2002, 4, 0, 'dispute', '武曲'],
    [2001, 1, 0, 'paper', '文昌'],
  ]) {
    const b = sample(y, d, t),
      p = b.palaces[at(b.natal, 4)]
    const get = () => patterns({ b }).find((r) => r.id === 'finance.' + id)
    const evidence = get().facts
    const stars = evidence.peers || evidence.obstacles
    assert.ok(stars.length)
    for (const s of stars) b.stars[s] = mod(p.pos + 1)
    if (id !== 'paper') assert.equal(get(), undefined)
    else {
      assert.deepEqual(get().facts.obstacles, [])
      assert.match(get().text, /較輕/)
    }
    assert.ok(palaceRead(b, p.pos).some((e) => e.id === 'ji-4-' + expected))
  }
})
