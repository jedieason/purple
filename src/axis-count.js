import { concernState } from './changes.js'
// E410–412。計的是落點對三層宮職的重疊次數，沒有加權。缺一化就不排名。
import { layerOrder, overlays, emitFour } from './turns.js'
import { branches, full } from './chart.js'
const names = ['命遷', '兄友', '夫官', '子田', '財福', '父疾']
export function axisCount(c, month) {
  const order = layerOrder(c, month)
  if (order?.length !== 4) return null
  const layers = order.slice(1),
    totals = names.map(() => 0),
    sources = []
  for (const g of layers) {
    const edges = emitFour(c.b, g, 5)
    if (!edges) return null
    const steps = edges.map((e) => {
      const map = overlays(e, layers)
      for (const m of map) totals[m.dst % 6]++
      return { e, map }
    })
    sources.push({ steps, counts: [...totals] })
  }
  const most = (counts) => names.filter((_, i) => counts[i] === Math.max(...counts))
  const initial = sources[1].counts
  return { sources, initial, totals, before: most(initial), after: most(totals) }
}
export function axisReading(c, t, month) {
  if (t !== 0 && t !== 6) return null
  const data = axisCount(c, month)
  if (!data) return null
  const { sources, initial, totals, before, after } = data
  const top = after.join('、')
  const proof = sources
    .map(
      ({ steps }, i) =>
        ['大', '年', '月'][i] +
        '疾' +
        steps[0].e.stem +
        '干入' +
        steps.map(({ e }) => branches[e.pos]).join(''),
    )
    .join('，')
  return {
    id: 'axis.month',
    head: '本月較常牽動' + top + '線',
    kind: '條件合讀',
    ref: 'E410–412',
    facts: data,
    text:
      '先看大限與流年疾厄宮的四化，' +
      before.join('、') +
      '線出現最多。加入流月疾厄宮後，' +
      (top === before.join('、') ? '仍以' : '改以') +
      top +
      '線' +
      (after.length > 1 ? '並列最多' : '最多') +
      '。這是三層宮位重合的次數，可用來整理本月關注的事情。按' +
      names.join('、') +
      '順序，從 ' +
      initial.join('、') +
      ' 次變為 ' +
      totals.join('、') +
      ' 次。',
    proof: proof + '。每個落點各查大限、流年與流月的宮位，對宮合計。',
  }
}

export const concerns = concernState
export function repeatedConcerns(c, t, g) {
  if (t !== 6) return null
  const facts = concerns(c, g)
  if (!facts || facts.count < 3) return null
  const proof = facts.steps
    .filter((x) => x.targets.length || x.additional.length)
    .map(
      ({ e, targets, extra, additional }) =>
        e.path +
        (targets.length ? '，對應' + targets.map((m) => m.layer + full(m.dst)).join('、') : '') +
        (additional.length
          ? '，' + extra.edge.star + '隨化到' + additional.map((m) => m.layer + full(m.dst)).join('、')
          : ''),
    )
    .join('。')
  return {
    id: 'concerns.three',
    ref: 'D100–101',
    head: '一件事為何反覆掛心',
    kind: '條件合讀',
    facts,
    proof,
    text:
      '把三層的忌逐一對回各層，命宮、父母與福德共對上' +
      facts.count +
      '次，其中主化' +
      facts.primary +
      '次，隨化' +
      facts.increment +
      '次。' +
      (facts.complete ? '' : '尚有隨化星位不明，僅列已知次數。') +
      '書中用來看反覆掛心。同一落點可能在不同層重現，次數不能當成事件數量。',
  }
}
