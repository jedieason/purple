import { test } from 'node:test'
import assert from 'node:assert/strict'
import { birth, at, layers, mod } from '../src/chart.js'
import { palaceRead } from '../src/rules.js'
import { patterns } from '../src/patterns.js'
import { combinations } from '../src/interactions.js'

const example = (y, m, d, hr = 0) =>
  birth({ y, m, d, time: String(hr).padStart(2, '0') + ':00', gender: '男', calendar: 'lunar' })
const find = (b, y, id) => patterns(layers(b, y)).find((r) => r.id === id)

// 每列分別是生年祿、權、科、忌。每格核對指定語意詞，另測撤掉兩條邊及對宮的排除。
// 條件隔離測試修改飛化位置，不當作另外排出的書中命例。
const readings = {
  2: ['242–243', '感情 積極 溫和 牽制 柔軟 聲勢 表達 強勢 樂觀 原則 平和 反覆 表面 家人 順著 介入'],
  3: ['342–343', '好意 進取 好聲 管束 能力 氣勢 理由 強勢 友善 退讓 助力 打轉 心裡 接受 調整 責任'],
  4: ['125–127', '珍惜 衡量 場面 喊窮 開拓 收穫 體面 損耗 爽快 實行 體面 消失 付帳 盈餘 面子 回饋'],
  5: ['403–404', '善意 主動 柔和 不好 放鬆 未必 分寸 負擔 友善 堅持 和善 笑容 想開 調整 想開 理不清'],
  8: ['305–307', '可惜 開創 機會 受阻 掌握 聲勢 互相 伴侶 樂觀 管理 教學 研究 改善 改善 修正 放手'],
  9: ['355–357', '忽略 發展 好處 調整 擴大 白忙 擴大 強勢 便利 設備 忽略 瑣碎 緩和 調整 轉圜 割捨'],
  10: ['182–184', '滿足 期許 優雅 煩惱 快樂 自信 安靜 掛心 滿足 期待 平靜 干擾 想通 自信 寬解 放下'],
  11: ['386–388', '察覺 開朗 和氣 僵持 商量 聲勢 道理 強硬 樂觀 調整 用心 叮嚀 心結 強勢 順勢 情緒'],
}
test('八宮完整表和命遷兄友部分表逐格查表，含空組、僅一條邊和複數配對', () => {
  const b = example(1994, 1, 1)
  const covered = new Set()
  for (const p of b.palaces) {
    const r = p.role,
      pos = p.pos
    const move = (edges, set) =>
      edges.map((e) => {
        const place = set.includes(e.k) ? pos : mod(pos + 6)
        return { ...e, pos: place, opp: mod(place + 6) }
      })
    const rows = (a, v) => {
      b.natal.fly = move(b.natal.fly, a)
      p.fly = move(p.fly, v)
      return palaceRead(b, pos).filter((l) => l.id.startsWith('combination-'))
    }
    for (let i = 0; i < 16; i++) {
      const a = Math.floor(i / 4),
        v = i % 4
      const lines = rows([a], [v])
      const extra = [1, 7].includes(r)
        ? { 3: '融洽', 12: '禮貌', 11: '叮嚀', 14: '繞圈', 15: '兩重', 5: '主導權' }[i]
        : r === 6 && i === 5
          ? '養成的習慣'
          : r === 0 && { 0: '樂觀', 5: '主導' }[i]
      const partial = extra || ([0, 6].includes(r) && { 3: '不開朗', 12: '開朗', 11: '舒服', 14: '接受' }[i])
      if (partial) {
        assert.equal(lines.length, 1)
        assert.equal(lines[0].id, 'combination-' + [r, a, v].join('-'))
        assert.equal(
          lines[0].ref,
          extra ? (i === 5 ? 'D119' : i === 0 ? 'D117–118' : 'E432') : [3, 12].includes(i) ? 'D130' : 'D124',
        )
        assert.ok(lines[0].text.includes(partial))
        assert.deepEqual(rows([a], []), [])
        assert.deepEqual(rows([], [v]), [])
        covered.add(lines[0].id)
        continue
      }
      if (!readings[r]) {
        assert.deepEqual(lines, [])
        continue
      }
      assert.equal(lines.length, 1)
      const [l] = lines,
        id = 'combination-' + [r, a, v].join('-')
      assert.equal(l.id, id)
      assert.equal(l.ref, 'E' + readings[r][0])
      assert.ok(l.text.includes(readings[r][1].split(' ')[i]), id + ' ' + l.text)
      assert.equal(l.head, '生年' + '祿權科忌'[a] + '遇自化' + '祿權科忌'[v])
      assert.deepEqual(rows([a], []), [])
      assert.deepEqual(rows([], [v]), [])
      covered.add(l.id)
    }
    assert.equal(rows([0, 2], [1, 3]).length, readings[r] ? 4 : 2)
  }
  assert.deepEqual(
    [...covered].sort(),
    Object.keys(combinations)
      .map((k) => 'combination-' + k)
      .sort(),
  )
})
test('財帛太陽生權，戌亥子三宮分開驗，子宮自祿仍保留例外', () => {
  for (const [m, d, branch] of [
    [1, 2, '戌'],
    [2, 3, '亥'],
    [3, 4, '子'],
  ]) {
    const b = example(2001, m, d)
    const p = b.palaces[at(b.natal, 4)]
    const read = () => palaceRead(b, p.pos).filter((r) => ['birth-4-1', 'combination-4-1-0'].includes(r.id))
    assert.deepEqual(find(b, 2010, 'income.sun').facts, { also: branch === '子', branch })
    assert.equal(read().length, branch === '子' ? 2 : 1)
    assert.ok(read().every((r) => r.text.includes('替別人')))
    p.branch = '酉'
    assert.equal(find(b, 2010, 'income.sun'), undefined)
    assert.ok(read().every((r) => !r.text.includes('替別人')))
  }
})
test('田宅生祿或權遇自忌只加看一四限，查交界前後年', () => {
  for (const [m, d, h, k] of [
    [1, 7, 6, 0],
    [2, 1, 2, 1],
  ]) {
    const b = example(1994, m, d, h),
      home = b.palaces[at(b.natal, 9)]
    const start = b.lunarYear + Math.min(...b.palaces.map((p) => p.range[0])) - 1
    const get = (offset) => find(b, start + offset, 'residence.limit.' + k)
    for (const offset of [-1, 0, 9, 10, 29, 30, 39, 40, 119]) {
      const index = Math.floor(offset / 10) + 1
      assert.equal(get(offset)?.facts.index, [1, 4].includes(index) ? index : undefined)
    }
    home.fly[3].pos = mod(home.pos + 6)
    assert.equal(get(0), undefined)
    assert.equal(get(30), undefined)
  }
})
test('福德同宮煞曜、財帛權的兩個方向、對沖及大官忌入本官的必要條件', () => {
  for (const [star, d, h] of [
    ['擎羊', 10, 2],
    ['陀羅', 4, 6],
  ]) {
    const b = example(1994, 1, d, h)
    assert.equal(find(b, 2020, 'mind.' + star).facts.star, star)
    b.stars[star] = mod(b.stars[star] + 6)
    assert.equal(find(b, 2020, 'mind.' + star), undefined)
  }
  const b = example(1994, 1, 4)
  const p = b.palaces[at(b.natal, 4)]
  const pay = () => find(b, 2020, 'income.pay')
  assert.ok(pay())
  for (let x = 0; x < 12; x++) {
    p.fly[1].pos = mod(p.pos + x)
    p.fly[1].opp = mod(p.pos + x + 6)
    assert.equal(pay()?.facts.self, x === 0 ? true : x === 6 ? false : undefined)
  }
  const q = example(1994, 1, 2)
  const c = layers(q, 2029)
  assert.ok(find(q, 2029, 'income.break'))
  for (const r of [0, 4, 8]) q.palaces[at(c.decade, r)].fly[3].opp = mod(at(q.natal, 4) + 6)
  assert.equal(find(q, 2029, 'income.break'), undefined)
  const w = example(1994, 1, 12, 4),
    business = w.palaces[at(w.natal, 8)]
  const get = () => find(w, 2055, 'work.stored')
  assert.ok(get())
  for (const e of [...w.natal.fly.slice(0, 3), ...business.fly]) {
    const prior = e.pos
    e.pos = business.pos
    assert.equal(get(), undefined)
    e.pos = prior
  }
  w.stars.祿存 = business.pos
  assert.equal(get(), undefined)
})
