import { perspective } from './perspectives.js'
import { at, branches, full } from './chart.js'
import { layerName } from './turns.js'

// C484–485 的兩條線必須同時有根據。支援的視角是可替代證明，不增計次數。
// 大限用宮干，年、月首路用時干。續層直接依賴前一層的結論。
const assets = [0, 4, 8, 9, 11, 5, 1, 7]
const cardinal = [0, 3, 6, 9]
const policies = [
  { type: 'cash', ref: 'C484–485', other: 4, kind: '沖', first: [4], later: assets },
  {
    type: 'travel',
    ref: 'C485、E103–104',
    other: 6,
    kind: '入',
    first: cardinal,
    later: cardinal,
    horse: true,
  },
]

function step(f, policy, g, targets, previous) {
  const { type, ref, other, kind, first, later, horse } = policy
  const { d, rule, any, tag, ray, contact } = f
  const key = type + '.' + tag(g)
  const arms = [0, other].map((r) => {
    const edge = ray(g, r, 3, g !== d && r === 0)
    const source = key + '.' + r
    const roles = g === d && !r ? first : later
    const options = targets.map((h) => {
      const q = contact(edge, h, kind)
      return rule(
        'destination',
        source + '.' + tag(h),
        ref,
        [[q, { from: at(g, r), role: roles, target: '$to', edge: edge.id }]],
        (v) => ({ edge: edge.id, to: v.$to, layer: tag(h), role: q.value.role, kind }),
        { explain: (v) => layerName(g) + (g !== d && !r ? '干' : full(r)) + kind + f.place(h, v.to) },
      )
    })
    if (horse && r === 6 && g === d && !options.some((x) => x.ok))
      options.push(...reception(f, edge, targets, source))
    if (horse) {
      const site = edge.value?.pos
      const location = f.source('zodiac', edge.id, { pos: site, branch: branches[site] }, '', edge.ok)
      options.push(
        rule(
          'horseSite',
          source,
          ref,
          [
            [edge, { pos: '$site' }],
            [location, { pos: '$site', branch: [...'寅申巳亥'] }],
          ],
          (v) => ({ to: v.$site, edge: edge.id, kind: '四馬' }),
          { explain: () => '入四馬地' },
        ),
      )
    }
    return any('destinationSet', source, ref, options)
  })
  const upper = g === d ? f.n : g === f.y ? d : f.y
  const req = [[perspective(f, 'period', upper, 0, g), { relation: 'period' }]]
  if (previous) req.push([previous, { next: tag(g).split('.')[0] }])
  const node = rule('stage', key, ref, [...req, ...arms.map((x) => [x])], () => ({
    layer: tag(g),
    next: g === d ? 'year' : g === f.y ? 'month' : 'stop',
    kind,
    route: arms.map((x) => x.value.matches.map((id) => f.nodes.get(id).value)),
    steps: (previous?.value.steps ?? 0) + 1,
  }))
  if (!node.ok) return node
  const home = type === 'cash'
  const label = home ? '收支' : '外出'
  const lead =
    (g === d ? '大限命宮' : g === f.y ? '先有大限兩路成立，今年太歲干' : '大限與流年都成立，本月月干') +
    '與' +
    layerName(g) +
    full(other) +
    '兩路'
  const reading = {
    scope: f.scope(g),
    period: g.n ? g.date || g.name : null,
    roles: [0, other],
    topics: home ? [3] : [0, 2],
    head: layerName(g) + '的' + label + '條件',
    text:
      lead +
      (home
        ? '的忌都沖到相關宮位，書中據此縮小需要注意收支的時段。'
        : '的忌都落入移動相關位置。可核對已有的出行安排，不能由此斷定發生事故。'),
  }
  if (!home) travelReading(f, node, g, reading, lead)
  else if (f.b.partial) f.publish(node, g, reading.roles, reading.topics, reading.head, reading.text)
  else if (home) node.reading = reading
  return node
}
export function sequenceRules(f) {
  const { d, y, n } = f
  if (!d) return
  for (const policy of policies) {
    const decade = step(f, policy, d, policy.horse ? [n, d] : [n])
    if (!y || !decade.ok) continue
    const year = step(f, policy, y, [n, d, y], decade)
    if (!year.ok) continue
    for (const m of f.c.timeline ?? []) step(f, policy, m, [d, y, m], year)
  }
}

// E118–121 一次比較須固定發射及受照的兩宮，不把不同宮職的祿和忌拼為同源。
export function migrationLinks(f) {
  const { d, n, y, tag, rule, ray, view } = f
  for (const g of [n, d, d && y].filter(Boolean)) {
    const links = []
    for (const h of g === n ? [n] : g === d ? [n, d] : [n, d, y]) {
      const key = tag(g) + '.' + tag(h)
      const rays = [0, 1, 2, 3].map((k) => view(ray(g, 6, k), h))
      const found = rays.filter((z) => z.ok && z.value.axis === 5)
      if (!found.length) continue
      const same = rule(
        'travelPair',
        key,
        'E118–119',
        [rays[0], rays[3]].map((z) => [z, { from: '$from', axis: 5, layer: tag(h) }]),
        (v) => ({ from: v.$from, parent: at(h, 11), layer: tag(h) }),
      )
      const group = rule(
        'travelAxis',
        key,
        'E118–121',
        found.map((z) => [z, { from: '$from', layer: tag(h), axis: 5 }]),
        (v) => ({
          from: v.$from,
          parent: at(h, 11),
          layer: tag(h),
          marks: found.map((z) => z.value.k),
          direct: found.filter((z) => z.value.dst === 11).map((z) => z.value.k),
          together: same.ok,
        }),
        { also: [[same]] },
      )
      links.push(group)
    }
    if (!links.length) continue
    const node = rule(
      'travelLinks',
      tag(g),
      'E118–121',
      links.map((z) => [z, { from: '$from' }]),
      (v) => ({
        from: v.$from,
        axes: links.map((z) => z.value),
        together: links.some((z) => z.value.together),
        weak: links.every((z) => !z.value.direct.length),
      }),
    )
    if (f.b.partial) {
      const marks = [...new Set(links.flatMap((z) => z.value.marks))].sort()
      const motives = ['有意外出', '事先規劃', '到外地求知', '受情勢推動']
      f.publish(
        node,
        g,
        [6, 11],
        [0, 1, 2],
        '外出的動機與條件',
        layerName(g) +
          '遷移宮連到父疾線，可從' +
          marks.map((k) => motives[k]).join('、') +
          '來看。' +
          (node.value.weak ? '只從疾厄一側對照，較實入父母弱。' : '') +
          (node.value.together ? '同一宮發出的祿忌都在同一條父疾線上，原書把這種組合看得較重。' : ''),
      )
    }
  }
}
// E108 大遷的接收端。僅核子寅、丑卯兩組同干，且必須是原落點未對到四正的續查。
// 同干只能當此路的旁證，原星、原宮干從未移動。
function reception(f, edge, targets, key) {
  const i = edge.value?.pos
  const mate = { 0: 10, 1: 11, 10: 0, 11: 1 }[i]
  if (mate == null) return []
  const p = f.b.palaces
  const check = (pos) =>
    f.source(
      'receiver',
      pos,
      { pos, stem: p[pos].stem },
      '受端' + p[pos].label,
      /^[甲乙丙丁戊己庚辛壬癸]$/.test(p[pos].stem) ? true : null,
    )
  const rows = []
  for (const h of targets) {
    const r = cardinal.find((r) => at(h, r) === mate)
    if (r === undefined) continue
    rows.push(
      f.rule(
        'receiverPair',
        key + '.' + f.tag(h),
        'E108',
        [
          [edge, { pos: '$pos' }],
          [check(i), { pos: '$pos', stem: '$stem' }],
          [check(mate), { stem: '$stem' }],
        ],
        (v) => ({
          edge: edge.id,
          kind: '同干',
          layer: f.tag(h),
          role: r,
          actual: v.$pos,
          to: mate,
          stem: v.$stem,
        }),
        { explain: () => p[i].label + '與' + p[mate].label + '同干，另對照' + f.place(h, mate) },
      ),
    )
  }
  return rows
}

// E108 第二路成立，才看同一遷移宮的祿科。先篩本命五宮，再由實到之宮發忌回查。
const lifeGroup = [0, 8, 9, 5, 10]
function reviewRelief(f, stage, g) {
  const { ray, contact, rule, n, tag } = f
  const list = []
  for (const k of [0, 2]) {
    const to = contact(ray(g, 6, k), n)
    const key = tag(g) + '.' + k
    const entry = rule(
      'supportEntry',
      key,
      'E108',
      [[stage], [to, { role: lifeGroup, target: '$to' }]],
      (t) => ({ pos: t.$to, role: to.value.role, k }),
    )
    if (!entry.ok) continue
    const clash = contact(ray(n, entry.value.role, 3), n, '沖')
    const blocked = rule(
      'supportBlocked',
      key,
      'E108',
      [
        [entry, { pos: '$at' }],
        [clash, { from: '$at', role: lifeGroup }],
      ],
      () => ({ role: clash.value.role }),
    )
    const usable = rule('supportRemains', key, 'E108', [[entry]], () => entry.value, { except: [[blocked]] })
    list.push({ key, k, role: entry.value.role, ok: usable.ok, blocked: blocked.ok, node: usable.id })
  }
  return list
}

function travelReading(f, node, g, reading, lead) {
  const { route } = node.value
  const kinds = route.map((part) => {
    const road = part.some((x) => x.kind === '四馬')
    const literal = part.some((x) => x.kind === '入')
    const peer = part.some((x) => x.kind === '同干')
    return literal ? (road ? '宮位兼四馬' : '宮位') : peer ? '受端同干' : '僅四馬'
  })
  const review = reviewRelief(f, node, g)
  const more = review.map((q) => [f.nodes.get(q.node)])
  const summary = f.rule(
    'travelReading',
    f.tag(g),
    'E103–108、C485',
    [[node]],
    () => ({
      ...node.value,
      kinds,
      review,
    }),
    { also: more },
  )
  const what = kinds
    .map(
      (v, i) =>
        (i ? '遷移一路' : '第一路') +
        (v === '宮位兼四馬'
          ? '既在命遷子田又逢四馬，兩項重疊'
          : v === '宮位'
            ? '到命遷子田'
            : v === '僅四馬'
              ? '只到四馬地，依較輕一層看'
              : '另由受端同干連到命遷子田'),
    )
    .join('，')
  const check = review
    .map(
      (q) =>
        '遷移宮的' +
        (q.k ? '科' : '祿') +
        '入本命' +
        full(q.role) +
        (q.ok
          ? '，回查未見該宮的忌沖回所查五宮，仍保留這一層助力。'
          : q.blocked
            ? '，但該宮的忌又沖回所查五宮，不能只取助力。'
            : '，回查資料不足，助力待核。'),
    )
    .join('')
  f.publish(
    summary,
    g,
    reading.roles,
    reading.topics,
    reading.head,
    lead + '相連。' + what + '。' + check + '僅供對照行程，不據此推定事件。',
  )
}

// E107 指定婚後代位。對方的命與遷從夫妻立極。只可另參原局四正，不能把本人的大限四正混作對方的。
// 此處只檢兩個大限起點，流年另起，禁止將本人移動狀態填入。
export function relativeTravel(f) {
  const { d, n, rule, ray, any, view, context, publish, tag } = f
  if (!d) return
  const married = context('married', (v) => typeof v === 'boolean')
  const persona = rule('relativeTravel', 'context', 'E107', [[married, { value: true }]], () => ({ base: 2 }))
  const parts = [0, 6].map((offset) => {
    const r = 2 + offset
    const e = ray(d, r, 3)
    const options = []
    for (const [g, start] of [
      [n, 2],
      [d, 2],
      [n, 0],
    ]) {
      const id = [offset, tag(g), start].join('.')
      const roles = cardinal.map((k) => k + start)
      options.push(
        rule('relativeAxis', id, 'E107', [[view(e, g), { dst: roles, pos: '$landing' }]], (v) => ({
          base: start,
          layer: tag(g),
          actual: v.$landing,
          role: view(e, g).value.dst - start,
        })),
      )
    }
    return any('relativePaths', offset, 'E107', options)
  })
  const pair = rule('relativeTravel', 'limit', 'E107', [[persona], ...parts.map((x) => [x])], () => ({
    from: 2,
    opposite: 8,
  }))
  publish(
    pair,
    d,
    [2, 8],
    [4],
    '以夫妻宮為起點看行程',
    '已明示婚後情境。從夫妻宮另立命宮，再看它的遷移，兩路都連到移動相關的位置。這是代位取象，只能在討論雙方行程時作參考。',
  )
}
