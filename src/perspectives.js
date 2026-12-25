import { full, roleOf, at, branches, mod } from './chart.js'
import { structure } from './star-frame.js'

// 比較對象是必要欄位。E51 同一個「命」對財官為陰，與第六位比較時則為陽用。
export function perspective(f, relation, g, r = 0, other = null) {
  const { tag, source, groups, n } = f
  if (!groups.includes(g) || !Number.isInteger(r) || r < 0 || r > 11) throw Error('缺少立極層或起點')
  const slot = (level, offset = 0) => {
    const role = mod(r + offset),
      pos = at(level, role)
    return { layer: tag(level), role, pos, natal: roleOf(n, pos) }
  }
  const here = slot(g)
  let body, use, ref
  if (relation === 'sixth') {
    body = [slot(g, 5)]
    use = [here]
    ref = 'E42、E59'
  } else if (relation === 'trio' && r === 0) {
    body = [here]
    use = [slot(g, 4), slot(g, 8)]
    ref = 'E51'
  } else if (relation === 'period') {
    const order = [n, f.d, f.y]
    if (
      !other ||
      !groups.includes(other) ||
      !(
        order.indexOf(g) >= 0 &&
        (order.indexOf(other) === order.indexOf(g) + 1 || (g === f.y && Number.isInteger(other.n)))
      )
    )
      return null
    body = [here]
    use = [slot(other)]
    ref = 'B32、B148'
  } else if (relation === 'palace') {
    body = [here]
    use = [{ ...here, kind: '星曜' }]
    ref = 'B32'
  } else return null
  return source(
    'perspective',
    [tag(g), r, relation, other ? tag(other) : ''].join('.'),
    { relation, ref, body, use, yin: body, yang: use },
    '',
  )
}

export function rootRoles(f) {
  const { b, n, d, y, rule, source, ray, publish } = f
  const gz = b.yearGZ
  const atBranch = branches.indexOf(gz?.[1] ?? '？')
  if (!gz || atBranch < 0 || !/^[甲乙丙丁戊己庚辛壬癸]$/.test(gz[0])) return
  const annual = source('yearIdentity', 'natal', { pos: atBranch, stem: gz[0] }, '生年干支為' + gz)
  const same = b.palaces.filter((p) => p.stem === gz[0])
  const positions = same.map((p) =>
    source(
      'stemHome',
      p.pos,
      { pos: p.pos, stem: p.stem, role: p.role },
      '本命' + full(p.role) + '與生年同干',
    ),
  )
  const home = positions.find((x) => x.value.pos === atBranch)
  if (home && positions.length === 2 && [0, 1, 10, 11].includes(atBranch)) {
    const pair = positions.find((x) => x !== home)
    const rank = rule(
      'stemPriority',
      'natal',
      'C73–74',
      [
        [annual, { pos: '$where', stem: '$s' }],
        [home, { pos: '$where', stem: '$s' }],
        [pair, { stem: '$s' }],
      ],
      (v) => ({
        preferred: v.$where,
        secondary: pair.value.pos,
        stem: v.$s,
        origin: b.palaces.find((p) => p.origin)?.pos ?? null,
      }),
    )
    const a = structure(b, n.pos),
      z = structure(b, atBranch)
    if (rank.ok && a && z && a.kind !== z.kind && !b.sparse) {
      const native = source('system', n.pos, a, '命宮屬' + a.kind)
      const shadow = source('system', atBranch, z, '暗命屬' + z.kind)
      const contrast = rule(
        'systemContrast',
        'natal',
        'C73–74',
        [[rank, { preferred: '$site' }], [native], [shadow, { pos: '$site' }]],
        () => ({ ordinary: a.kind, additional: z.kind }),
      )
      publish(
        contrast,
        n,
        [0, home.value.role],
        [0],
        '本命與暗命的不同側面',
        '命宮看' +
          a.kind +
          '，兩個同干宮中，與生年地支相同的' +
          full(home.value.role) +
          '較重，另帶' +
          z.kind +
          '的特性。兩種取法各有用途，原來的命宮不變。',
      )
    }
  }
  const t = roleOf(n, atBranch)
  const origin = rule(
    'branchOrigin',
    'natal',
    'C74–75',
    [
      [annual, { pos: '$where', stem: '$s' }],
      [ray(n, 0, 3, true), { pos: '$where', stem: '$s' }],
      [ray(n, t, 3), { pos: '$where', from: '$where', stem: '$s' }],
    ],
    (v) => ({ pos: v.$where, role: t, stem: v.$s }),
    { except: [[annual, { pos: n.pos }]] },
  )
  if (origin.ok) {
    const members = [0, 1, 2].map((k) => ray(n, t, k))
    const network = rule(
      'originSpread',
      'natal',
      'C74–75',
      [[origin, { pos: '$src', stem: '$s' }], ...members.map((e) => [e, { from: '$src', stem: '$s' }])],
      () => ({ role: t, to: members.map((x) => x.value.natal) }),
    )
    publish(
      network,
      n,
      [0, t],
      [0],
      '從年支位置回查三化',
      '生年忌在命宮以外的' +
        full(t) +
        '，該處同干又自化忌。由此處發出的祿、權、科也各有牽掛，遇到助力時仍要分清背後的壓力。',
    )
  }
}

// E51、59–60：有周轉連結才把兄弟的財務角色與原本財庫並讀。
export function perspectives(f) {
  const { n, d, y, rule, nodes, publish } = f
  rootRoles(f)
  for (const g of [n, d].filter(Boolean)) {
    const group = perspective(f, 'trio', g)
    const vault = perspective(f, 'sixth', g, 4)
    const circulation = nodes.get('frame.' + f.tag(g) + '.4.10')
    if (!circulation) continue
    const linked = rule(
      'circulationRole',
      f.tag(g),
      'E51、E59–60',
      [
        [group, { relation: 'trio' }],
        [vault, { relation: 'sixth' }],
        [circulation, { role: 1, base: 4, ordinal: 10 }],
      ],
      () => ({ source: group.value.use[0], store: vault.value.body[0], working: circulation.value }),
    )
    if (!linked.ok) continue
    if (linked.value.store.role !== 9) throw Error('財之疾的原位錯置')
    publish(
      linked,
      g,
      [1, 4, 9],
      [3],
      '周轉的小財庫與長期留存',
      '兄弟宮仍看手足。從財帛起第十位，兄弟又牽涉手邊進出的周轉款。財帛與官祿偏向運用，從財帛起第六位的田宅才看較長期的留存。不能從進出頻繁推定已經存下多少。',
      { supersedes: [circulation] },
    )
  }
}
