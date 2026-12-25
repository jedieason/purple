import test from 'node:test'
import assert from 'node:assert/strict'
import { at, birth, mod } from '../src/chart.js'
import { fieldReading } from '../src/star-fields.js'
import { natalJi } from '../src/natal-ji.js'
import { execFileSync } from 'node:child_process'

// 以普通位置核對每格的主旨，另測條件分支。測試盤只用於切換特定條件。
const core = {
  紫微: '照應 才能 長輩 地位 高樓 資深 拘謹',
  天機: '聰明 反應 走動 專長 搬家 想問題 管教',
  太陽: '成就 活潑 離開 好客 擴大 積極 名望',
  武曲: '指導 拆開 競爭 深交 累積 錢 謹慎',
  天同: '和氣 依賴 出門 融洽 承接 美食 照顧',
  廉貞: '時好時壞 自主 遠地 變化 變動 閒 距離',
  天府: '計較 向心力 幫人 主管 維持 滿足 實際支援',
  太陰: '藝術 文藝 女性 女性 光線 精神 母親',
  貪狼: '分開 爭先 表現 玩 建立 享受 母親',
  巨門: '能辯 落差 言語 圈子 鄰里 推敲 拌嘴',
  天相: '情分 儀表 歡迎 興趣 產業 吃穿 開明',
  天梁: '扶持 文學 年長 年齡 老屋 寄託 長輩',
  七殺: '各自 好動 外務 剛烈 挫折 忙碌 獨立',
  破軍: '各走 拆開 奔波 想法 重新 心力 沉默',
}
const sample = () => birth({ y: 1999, m: 4, d: 2, time: '02:00', gender: '女' })
function example(b, star, r) {
  const p = b.palaces[at(b.natal, r)]
  b.stars = { [star]: p.pos }
  p.main = [star]
  p.branch = '寅'
  p.light[star] = '廟'
  p.stem = '乙'
  const chief = b.palaces[b.natal.pos]
  chief.main = ['太陽']
  chief.light.太陽 = '廟'
  chief.stem = '丙'
  for (const e of [...b.natal.fly, ...p.fly]) e.pos = mod(p.pos + 2)
  return { p, chief, read: () => fieldReading(b, p, star).text }
}
test('主星七宮 98 格各自核對主旨，與 813 筆離線查表代碼銜接', () => {
  const b = sample()
  const catalog = JSON.parse(execFileSync(process.execPath, ['scripts/rule-index.js'], { encoding: 'utf8' }))
  const rows = new Map(catalog.map((r) => [r.id, r]))
  assert.equal(rows.size, 813)
  assert.equal(catalog.length, rows.size)
  for (const [star, words] of Object.entries(core)) {
    for (const [i, r] of [1, 3, 6, 7, 9, 10, 11].entries()) {
      const { p, read } = example(b, star, r)
      const v = fieldReading(b, p, star)
      assert.equal(rows.get(v.id).ref, v.ref)
      assert.ok(read().includes(words.split(' ')[i]), v.id + ' ' + read())
    }
  }
  for (const v of Object.values(natalJi)) assert.equal(rows.get(v.id).summary, v.text)
})
test('C221 命宮失輝、壬干或兄弟甲干各自引發無力，無太陽不套用', () => {
  const { p, chief, read } = example(sample(), '武曲', 1)
  const base = read()
  for (const [o, k, newValue] of [
    [chief.light, '太陽', '陷'],
    [chief, 'stem', '壬'],
    [p, 'stem', '甲'],
  ]) {
    const old = o[k]
    o[k] = newValue
    assert.match(read(), /使不上力/)
    o[k] = old
    assert.equal(read(), base)
  }
  chief.main = []
  assert.doesNotMatch(read(), /指導/)
})
test('田宅雙星只取實際同宮，借星與移出宮位不保留該分支', () => {
  const b = sample()
  for (const [star, other, word] of [
    ['紫微', '貪狼', '熱鬧'],
    ['紫微', '破軍', '熱鬧'],
    ['天同', '巨門', '有限'],
    ['廉貞', '貪狼', '維持'],
    ['廉貞', '七殺', '自己'],
    ['太陰', '天機', '遠'],
    ['太陰', '太陽', '多處'],
    ['太陰', '天同', '自己'],
    ['天相', '武曲', '安定'],
    ['天相', '紫微', '添置'],
    ['天梁', '天機', '進展'],
    ['天梁', '天同', '先難'],
  ]) {
    const { p, read } = example(b, star, 9)
    const before = read()
    b.stars[other] = p.pos
    assert.notEqual(read(), before)
    assert.ok(read().includes(word), star + other)
    b.stars[other] = mod(p.pos + 6)
    assert.equal(read(), before)
  }
})
