import test from 'node:test'
import assert from 'node:assert/strict'
import { birth, period, branches, yearOf, mod, at, transform } from '../src/chart.js'
import { exam, flights, trend } from '../src/rules.js'
const ref = birth({ y: 1893, m: 12, d: 26, time: '08:20', gender: '男' })
const palaceData = (b) => b.palaces.map((p) => p.label + p.main.join(''))
test('兩張參考圖 • 十二宮、空宮、身主、八字、大限與六月', () => {
  assert.deepEqual(
    palaceData(ref),
    '甲寅廉貞 乙卯 丙辰破軍 丁巳天同 戊午武曲天府 己未太陽太陰 庚申貪狼 辛酉天機巨門 壬戌紫微天相 癸亥天梁 甲子七殺 乙丑'.split(
      ' ',
    ),
  )
  assert.deepEqual(
    [ref.bazi, ref.soul, ref.body, ref.group, ref.bodyPos, ref.natal.pos, ref.lunarMonth, ref.lunarDay],
    ['癸巳 甲子 丁酉 甲辰', '廉貞', '天機', '木三局', 2, 6, 11, 19],
  )
  assert.deepEqual(
    ref.natal.fly.map((a) => a.star),
    ['破軍', '巨門', '太陰', '貪狼'],
  )
  const c = period(ref, 1934),
    m = c.timeline.find((a) => a.date <= '1934-07-16' && a.end >= '1934-07-16')
  assert.deepEqual(
    [c.age, c.decade.range, c.decade.pos, c.year.pos, m.pos, m.stem, m.branch],
    [42, [33, 42], 3, 8, 7, '辛', '未'],
  )
  assert.deepEqual(
    c.decade.fly.map((e) => e.pos),
    [5, 3, 7, 7],
  )
  assert.deepEqual(
    c.year.fly.map((e) => e.pos),
    [0, 2, 4, 5],
  )
  assert.deepEqual(
    m.fly.map((e) => e.pos),
    [7, 5, 6, 4],
  )
  assert.deepEqual(period(ref, 1935).decade.range, [43, 52])
})
test('《紫微進階》PDF 62，己亥十月初一午時陰女', () => {
  const b = birth({ y: 1959, m: 10, d: 1, time: '12:00', gender: '女', calendar: 'lunar' })
  assert.equal(b.group, '木三局')
  assert.deepEqual(
    palaceData(b),
    '丙寅貪狼 丁卯天機巨門 戊辰紫微天相 己巳天梁 庚午七殺 辛未 壬申廉貞 癸酉 甲戌破軍 乙亥天同 丙子武曲天府 丁丑太陽太陰'.split(
      ' ',
    ),
  )
  assert.deepEqual(
    b.natal.fly.map((a) => a.pos),
    [10, 0, 3, 8],
  )
  assert.equal(b.bodyPos, b.natal.pos)
})
test('《四化泄天機》PDF 120–121 鄭博士，書中生日遮去，僅驗證相同盤式與飛化', () => {
  const fits = []
  for (let d = 1; d < 30; d++) {
    const b = birth({ y: 1974, m: 6, d, gender: '男', calendar: 'lunar', time: '07:00' })
    if (b.stars.紫微 !== 1) continue
    fits.push(b)
    assert.deepEqual(
      palaceData(b),
      '丙寅天機太陰 丁卯紫微貪狼 戊辰巨門 己巳天相 庚午天梁 辛未廉貞七殺 壬申 癸酉 甲戌天同 乙亥武曲破軍 丙子太陽 丁丑天府'.split(
        ' ',
      ),
    )
    const c = period(b, 1992)
    assert.equal(c.decade.pos, at(b.natal, 11))
    assert.equal(c.decade.fly[0].pos, b.natal.pos)
    assert.equal(flights(b, c.decade, 8)[2].pos, at(b.natal, 6))
    assert.equal(flights(b, c.decade, 6)[2].opp, at(c.decade, 11))
    assert.ok(exam(c, c.year).some((a) => a.id === 'away-1'))
    assert.ok(!exam(period(b, 1985), c.year).some((a) => a.id === 'away-1'))
  }
  assert.ok(fits.length > 1)
})
test('斗君實例《紫微進階》PDF 148 及流昌曲十干表《星曜鐵關刀》PDF 455', () => {
  let f = birth({ y: 1970, m: 9, d: 1, calendar: 'lunar', time: '13:10', gender: '女' })
  assert.equal(branches[period(f, 1988).year.dou], '卯')
  for (let i = 0; i < 10; i++) {
    const g = period(f, 2024 + i).year
    assert.equal(branches[g.chang], '巳午申酉申酉亥子寅卯'[i])
    assert.equal(branches[g.qu], '亥子寅卯寅卯巳午申酉'[i])
  }
})
test('正月、晚子、閏月、童限與年齡邊界', () => {
  assert.equal(yearOf(new Date(2026, 1, 16, 23, 59)), 2025)
  assert.equal(yearOf(new Date(2026, 1, 17)), 2026)
  const data = { y: 2001, m: 9, d: 9, time: '23:00', gender: '女' }
  const b = birth(data)
  assert.equal(period(b, 2001).decade, null)
  const c = period(b, 2026)
  assert.deepEqual(
    c.year.fly.map((s) => s.star),
    ['天同', '天機', '文昌', '廉貞'],
  )
  const leap = period(b, 2025).timeline
  assert.equal(leap.length, 14)
  for (let i = 1; i < leap.length; i++)
    assert.equal(Date.parse(leap[i].date) - Date.parse(leap[i - 1].end), 86400000)
  assert.equal(leap[6].pos, leap[5].pos)
  assert.equal(leap[7].pos, leap[8].pos)
  assert.throws(() => birth({ ...data, y: 2026, d: 2, m: 6, calendar: 'leap' }))
  assert.throws(() => birth({ ...data, m: 2, d: 30 }))
  assert.throws(() => period(b, b.lastYear + 1))
})

import { highlights, moreRules, lens } from '../src/synthesis.js'
test('手機月曆用完整落宮而非只列化祿到化忌', () => {
  const c = period(birth({ y: 2003, m: 3, d: 10, time: '08:00', gender: '女' }), 2026)
  const g = highlights(c)
  assert.ok(g.hits.some((e) => e.id === 'meet-流年'))
  assert.equal(new Set(c.timeline.map((m) => lens(c, 1, m).heading)).size, 12)
  assert.equal(g.picks.length, new Set(g.picks.map((p) => p.i)).size)
  for (const t of [0, 1, 2, 3, 4, 5, 6]) {
    for (const layer of [c.decade, c.year, ...c.timeline]) {
      const out = moreRules(c, t, layer, trend(c, t, layer))
      for (const e of out) assert.ok(e.proof && e.ref && e.text)
    }
  }
})

import { palaceRead } from '../src/rules.js'
import { combinations } from '../src/interactions.js'

test('四化泄天機 PDF 125–127，財帛宮生年祿自忌與生年忌自祿分流', () => {
  const find = (y, m) => {
    const b = birth({ y, m, d: 1, time: '06:20', gender: '女' })
    return palaceRead(b, at(b.natal, 4)).filter((x) => x.id.startsWith('combination-'))
  }
  const incoming = find(1997, 4).find((e) => e.id === 'combination-4-0-3')
  const outgoing = find(1995, 1).find((e) => e.id === 'combination-4-3-0')
  assert.match(incoming.proof, /太陰化祿.*天機自化忌/)
  assert.match(outgoing.proof, /太陽化忌.*太陽自化祿/)
  assert.match(incoming.text, /初期有進帳/)
  assert.match(outgoing.text, /原有收支壓力/)
  assert.equal(Object.keys(combinations).filter((k) => !/^(0|1|6|7)-/.test(k)).length, 128)
  assert.equal(Object.keys(combinations).length, 151)
  assert.equal(find(1974, 4).length, 2)
})
test('星曜鐵關刀 PDF 455–457，生年與流年昌曲分算，三台八座須齊會', () => {
  const b = birth({ y: 1970, m: 1, d: 1, time: '06:20', gender: '女' })
  const c = period(b, 2026)
  assert.equal(branches[b.natal.chang] + branches[b.natal.qu], '酉卯')
  assert.equal(branches[c.year.chang] + branches[c.year.qu], '申寅')
  assert.notEqual(b.natal.chang, b.stars.文昌)
  assert.ok(exam(c, c.year).some((e) => e.id === 'tai-zuo'))
  const x = { ...c, b: { ...b, stars: { ...b.stars, 八座: at(b.natal, 7) } } }
  assert.ok(!exam(x, x.year).some((e) => e.id === 'tai-zuo'))
})
