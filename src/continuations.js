import { roleOf, marks, at } from './chart.js'
import { follow } from './changes.js'

// 同一來源的主化與隨化共用第一條邊。隨星的實坐須獨立確認。
export function continuations(f) {
  const { n, d, y, b, rule, ray, view, seat, publish, select, tag, source, place } = f
  function shadow(g, r) {
    const host = ray(g, r, 3)
    const extra = follow(b, host.value)
    if (extra.state === 'none') return null
    const star = extra.state === 'known' ? extra.edge.star : extra.star
    const entry = rule(
      'shadow',
      host.id,
      'D100–101、D178–179',
      [
        [host, { from: '$sender', star: '$via' }],
        [seat(star), { pos: '$site' }],
      ],
      (t) => ({ ...extra.edge, primary: host.id, via: t.$via, from: t.$sender, pos: t.$site }),
      { explain: (q) => q.star + '隨' + q.via + '化忌，落在' + place(n, q.pos) },
    )
    return entry
  }

  // D106 三宮皆須實入。順序僅兩種。以命為唯一出發點，免將輪轉視為三證。
  for (const [a, z] of [
    [4, 8],
    [8, 4],
  ]) {
    const row = rule(
      'circulation',
      a,
      'D106',
      [
        [view(ray(n, 0, 3), n), { dst: a, from: '$root', pos: '$one' }],
        [view(ray(n, a, 3), n), { dst: z, from: '$one', pos: '$two' }],
        [view(ray(n, z, 3), n), { dst: 0, from: '$two', pos: '$root' }],
      ],
      (t) => ({ roles: [0, a, z], path: [t.$root, t.$one, t.$two, t.$root] }),
    )
    publish(
      row,
      n,
      [0, 4, 8],
      [0, 2, 3],
      '命、財帛與官祿三方相接',
      '三處的忌依次實入下一宮再回到命宮。書中把這種完整往來看作有收束，收入與工作仍有忙碌和牽掛。',
    )
  }

  // D115–117 生年與同宮自化、流年同支同化、限命財官送往再自化。
  for (const k of [0, 1, 2]) {
    const born = ray(n, 0, k, true)
    for (const [g, r, clock, type] of [
      [n, 0, true, 'natal'],
      [y, 0, true, 'year'],
      ...[0, 4, 8].map((r) => [d, r, false, 'decade']),
    ]) {
      if (!g) continue
      const cause = ray(g, r, k, clock)
      if (!cause.ok) continue
      const pos = cause.value.pos
      if (g === d && cause.value.from === pos) continue
      const second =
        g === y
          ? source('address', tag(g), { pos: g.pos }, '流年在' + place(n, g.pos))
          : ray(n, roleOf(n, pos), k)
      const requirements =
        g === y
          ? [
              [born, { pos: '$to' }],
              [cause, { pos: '$to' }],
              [second, { pos: '$to' }],
            ]
          : [
              [cause, { pos: '$to' }],
              [second, { from: '$to', pos: '$to', mode: '自化' }],
            ]
      rule('sameMark', [type, r, k].join('.'), 'D115–117', requirements, (t) => ({
        type,
        r,
        k,
        mark: marks[k],
        pos: t.$to,
      }))
    }
  }
  if (!d) return
  // D179 由大命自忌及馬忌走到限福，隨星同落，再起該宮，以隨星回到原局同一職位。
  for (const j of select('jump', { k: 3, step: 2, via: d.pos })) {
    const first = shadow(d, 0)
    if (!first) continue
    const dst = roleOf(d, j.value.to)
    const together = rule(
      'convergeShadow',
      j.id,
      'D179',
      [
        [j, { to: '$site', via: '$source' }],
        [ray(d, 0, 3), { mode: '自化', from: '$source' }],
        [first, { from: '$source', pos: '$site' }],
      ],
      (t) => ({ src: t.$source, to: t.$site, role: dst }),
    )
    const next = shadow(d, dst)
    if (!next) continue
    const row = rule(
      'repeatShadow',
      j.id,
      'D179',
      [
        [together, { role: 10, to: '$at' }],
        [next, { from: '$at', pos: at(n, dst) }],
      ],
      (t) => ({ via: t.$at, role: dst, to: at(n, dst) }),
    )
    publish(
      row,
      d,
      [0, 10],
      [0, 6],
      '兩層福德的牽動',
      '大限命宮自化忌，進馬和隨化都連到大限福德。再由這一宮發出，隨化落到本命福德。兩層指向相同的心境議題，流年另查。',
    )
  }
}
