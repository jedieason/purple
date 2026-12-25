import { marks, domains, roleOf } from './chart.js'
import { emission, overlays, layerOrder } from './turns.js'
import { doubleRules } from './compound.js'

// D100–101 僅供有明文採用隨化的規則。未列坐星屬未知，不補座標。
const followers = { 文昌: '七殺', 文曲: '破軍' }
export function follow(b, e) {
  if (e?.k !== 3 || !followers[e.star]) return { state: 'none' }
  const star = followers[e.star],
    pos = b.stars[star]
  if (!Number.isInteger(pos) || !b.palaces[pos]?.main.includes(star)) return { state: 'unknown', star }
  return {
    state: 'known',
    edge: { from: e.from, k: 3, mark: '忌', star, via: e.star, pos, opp: (pos + 6) % 12 },
  }
}
export function concernState(c, g) {
  const order = layerOrder(c, g)
  if (!order || order.length < 3) return null
  const layers = order.slice(-3),
    steps = []
  const targets = (e) => overlays(e, layers).filter((m) => [0, 10, 11].includes(m.dst))
  for (const source of layers) {
    const e = emission(c.b, source, 0, 3, source !== c.decade)
    if (!e) return null
    const extra = follow(c.b, e)
    steps.push({ e, targets: targets(e), extra, additional: extra.edge ? targets(extra.edge) : [] })
  }
  const primary = steps.reduce((sum, s) => sum + s.targets.length, 0)
  const increment = steps.reduce((sum, s) => sum + s.additional.length, 0)
  const complete = steps.every((s) => s.extra.state !== 'unknown')
  return { steps, primary, increment, complete, count: primary + increment }
}

// D137–139 同一發射來源、二化同落、對應自化。消長後的狀態只在該組有效。
export function changeRules(f) {
  const { b, n, d, ray, rule, tag } = f
  for (const g of [n, d].filter(Boolean)) {
    const group = [0, 1, 2, 3].map((k) => ray(g, 0, k, g === n))
    for (const [pair, k, left, text, ref] of doubleRules) {
      const [a, z] = [...pair].map((m) => group[m])
      if (!a.ok || !z.ok || a.value.pos !== z.value.pos) continue
      const pos = a.value.pos
      const local = ray(n, roleOf(n, pos), k)
      const key = tag(g) + '.' + pair + k
      const both = rule(
        'together',
        tag(g) + '.' + pair,
        'D137–139',
        [
          [a, { source: '$type', from: '$source', pos: '$spot' }],
          [z, { source: '$type', from: '$source', pos: '$spot' }],
        ],
        (v) => ({ pos: v.$spot, from: v.$source, pair, layer: tag(g) }),
      )
      const node = rule(
        'balance',
        key,
        ref,
        [
          [both, { pos: '$spot' }],
          [local, { mode: '自化', from: '$spot' }],
        ],
        (v) => ({
          pos: v.$spot,
          pair,
          k,
          left,
          text,
          scope: tag(g),
          stage: k === 3 ? '加重或交戰' : '消長',
          retained: left.length === 1 ? marks.indexOf(left) : null,
        }),
      )
      if (node.ok && b.partial && b.sparse) {
        const role = roleOf(g, pos)
        const topics = [0, ...[1, 2, 3].filter((t) => pair.includes(String([null, 2, 1, 0][t])))]
        f.publish(node, g, [role], topics, '兩化同落後的變化', text)
      }
      if (!node.ok || k !== 3) continue
      const localCause = f.nodes.get('localCause.' + pos)
      if (!localCause) continue
      rule(
        'balanceCause',
        key,
        ref,
        [
          [node, { pos: '$root' }],
          [localCause, { from: '$root', to: '$to' }],
        ],
        (v) => ({ source: v.$root, pos: v.$to, role: roleOf(n, v.$to), focus: domains[roleOf(n, v.$to)] }),
      )
    }
  }
}

export function timingRules(f) {
  const { d, y, c, ray, tag, rule } = f
  if (!d || !y) return
  for (const g of [y, ...(c.timeline || [])]) {
    const state = concernState(c, g)
    if (!state) continue
    const layers = layerOrder(c, g).slice(-3)
    const checks = []
    for (const [i, layer] of layers.entries()) {
      const e = ray(layer, 0, 3, layer !== d)
      checks.push([e])
      const { extra } = state.steps[i]
      if (extra.state !== 'none') {
        const other = f.seat(extra.edge?.star || extra.star)
        const series = rule(
          'follow',
          e.id,
          'D100–101',
          [
            [e, { star: ['文昌', '文曲'] }],
            [other, { pos: '$pos' }],
          ],
          (v) => ({ via: e.value.star, pos: v.$pos, star: other.value.star }),
        )
        if (series.ok) checks.push([series])
      }
    }
    const counts = rule('concernCount', tag(g), 'D100–101', checks, () => ({
      primary: state.primary,
      extra: state.increment,
      total: state.count,
      complete: state.complete,
      targets: state.steps.map((s) => ({ main: s.targets, follow: s.additional })),
    }))
    const threshold = f.source(
      'threshold',
      tag(g),
      { met: state.count >= 3 ? true : state.complete ? false : null },
      '三層命、父母與福德合計' + state.count + '次',
    )
    rule('repeated', tag(g), 'D100–101', [[counts], [threshold, { met: true }]], () => counts.value)
  }
}

// 同目的不等於同源。把外來飛化依發射台分組，保留混源標記。
// 只沿自化忌的實坐位置回查祿，避免把別宮同干的祿誤認為伴隨路徑。
export function origins(f) {
  const { rule, n, b } = f
  for (const p of b.palaces) {
    const arrivals = f.select('cause', { layer: 'natal', result: p.pos })
    if (!arrivals.length) continue
    const grouped = rule(
      'origins',
      p.pos,
      'C472–473、D139',
      arrivals.map((a) => [a, { result: '$result' }]),
      (v) => ({
        pos: v.$result,
        sources: arrivals.map((a) => ({ from: a.value.from, lu: a.value.cause })),
        multiple: arrivals.length > 1,
      }),
    )
    const own = arrivals.find((a) => a.value.from === p.pos)
    if (!own) continue
    rule(
      'localCause',
      p.pos,
      'D138–139',
      [
        [grouped, { pos: '$pos' }],
        [own, { from: '$pos', result: '$pos', cause: '$to' }],
      ],
      (v) => ({ from: v.$pos, to: v.$to, role: roleOf(n, v.$to) }),
    )
  }
}
