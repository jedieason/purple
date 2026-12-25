import { marks, mod, domains, roleOf, at } from './chart.js'
import { emission } from './turns.js'

// D169–173 每次續跳都須在實際宮位再查同類自化。保留終止原因，不改寫坐星。
export function jumps(b) {
  const routes = []
  for (const p of b.palaces)
    for (const move of p.fly) {
      if (!Number.isInteger(move.pos)) continue
      const delta = mod(move.pos - p.pos)
      if (![2, 10].includes(delta) || b.palaces[move.pos].stem !== p.stem) continue
      const k = move.k,
        step = delta === 2 ? 2 : -2
      const first = emission(b, b.natal, p.role, k)
      if (!first) continue
      const path = [p.pos, first.pos]
      let stop
      for (;;) {
        const target = path.at(-1)
        const local = emission(b, b.natal, b.palaces[target].role, k)
        if (!local) {
          stop = 'unknown'
          break
        }
        if (local.mode !== '自化') {
          stop = 'no-self'
          break
        }
        const next = mod(target + step)
        if (path.includes(next)) {
          stop = 'cycle'
          break
        }
        path.push(next)
      }
      if (path.length > 2) routes.push({ path, step, k, stop })
    }
  return routes
}

export function jumpRules(f) {
  const { n, d, y, b, ray, rule, tag, seat, publish, place } = f
  for (const { path, step, k, stop } of jumps(b)) {
    if (![0, 3].includes(k)) continue
    const key = path[0] + '.' + k
    const edges = path.slice(0, -1).map((i) => ray(n, roleOf(n, i), k))
    const start = rule(
      'jump',
      key,
      'D169–173、B205',
      [
        [edges[0], { stem: '$stem', pos: '$through' }],
        [edges[1], { stem: '$stem', mode: '自化', pos: '$through' }],
        ...edges.slice(2).map((x) => [x, { mode: '自化' }]),
      ],
      () => ({
        path,
        k,
        step,
        from: path[0],
        to: path.at(-1),
        stop,
        star: edges[0].value.star,
        via: path[1],
      }),
      { explain: () => path.map((i) => b.palaces[i].label).join(' → ') + '，按同方向隔一宮續看' + marks[k] },
    )
    if (!start.ok) continue
    const { from, to } = start.value
    const roles = path.map((i) => roleOf(n, i)),
      dst = roles.at(-1)
    const label = (step > 0 ? '進馬' : '退馬') + marks[k]
    publish(
      start,
      n,
      roles,
      [0],
      label + '從' + domains[roles[0]] + '到' + domains[dst],
      '先從' +
        domains[roles[0]] +
        '看' +
        (k ? '牽掛' : '助力') +
        '的來處，經' +
        roles
          .slice(1, -1)
          .map((r) => domains[r])
          .join('、') +
        '，再看' +
        domains[dst] +
        '。' +
        (stop === 'no-self'
          ? '末宮沒有同類自化，連動到此為止。'
          : stop === 'cycle'
            ? '回到走過的宮位，停止續推。'
            : '末宮資料不足，未定是否續轉。') +
        (step === 2 && !k ? '進二格依圖示讀法，另有只取退二格的說法。' : ''),
    )
    const effects = [0, 1, 2, 3].map((m) => ray(n, dst, m))
    const finish = effects.filter((e) => e.ok && e.value.pos === to)
    const weak = rule(
      'jumpRelief',
      key,
      'B174',
      [
        [start],
        [
          f.source(
            'terminalSelf',
            key,
            { present: finish.length ? true : effects.every((e) => e.ok) ? false : null },
            '末位另有自化',
          ),
          { present: true },
        ],
        ...finish.map((e) => [e]),
      ],
      { relief: true, via: finish.map((e) => e.id) },
    )
    if (weak.ok && k === 3)
      publish(
        weak,
        n,
        roles,
        [0],
        label + '的末位另有自化',
        '從' +
          domains[roles[0]] +
          '經' +
          domains[roles[1]] +
          '連到' +
          domains[dst] +
          '。落點還有其他自化，依另一段的讀法，牽制有所緩和。',
        { supersedes: [start] },
      )
    if (!d) continue
    const overlap = rule(
      'jumpOverlay',
      key,
      'D169–173',
      [[start, { to: '$to' }]],
      (v) => ({ to: v.$to, src: roleOf(d, from), dst: roleOf(d, v.$to), k, step }),
      { explain: (x) => place(d, from) + '連到' + place(d, x.to) },
    )
    if (!y || k !== 3) continue
    const now = f.source('year', 'position', { pos: y.pos }, '流年走到' + b.palaces[y.pos].branch)
    const active = rule(
      'jumpYear',
      key,
      'D169–173',
      [
        [overlap, { to: '$spot' }],
        [now, { pos: '$spot' }],
      ],
      () => overlap.value,
    )
    if (active.ok)
      publish(
        active,
        y,
        [0],
        [0],
        label + '落在流年命宮',
        '本命的' +
          domains[dst] +
          '，在大限是' +
          domains[active.value.dst] +
          '。流年正走到連動末位，這裡只核對疊宮，仍需另查起動的干化。',
      )
  }
  // B205 生祿在發射端、實射到對面，與進馬、受方自忌各有獨立前提。
  for (const g of [n]) {
    const birth = ray(n, 0, 0, true),
      send = ray(g, 4, 0),
      self = ray(g, 10, 3)
    const outgoing = rule(
      'outgoing',
      tag(g),
      'B205',
      [
        [birth, { pos: '$wallet' }],
        [send, { from: '$wallet', mode: '射出', pos: '$rest' }],
      ],
      (v) => ({ src: v.$wallet, to: v.$rest }),
    )
    publish(
      outgoing,
      g,
      [4, 10],
      [3],
      '收入和花用都輕快',
      '生年祿在財帛，財帛又向對面射祿。書中把這組合讀作錢較容易來，花起來也痛快。',
    )
    const receive = rule(
      'receiver',
      tag(g),
      'B205',
      [
        [outgoing, { to: '$rest', src: '$wallet' }],
        [self, { mode: '自化', pos: '$rest' }],
      ],
      (v) => ({ to: v.$rest, src: v.$wallet }),
    )
    if (!receive.ok) continue
    const mirror = rule(
      'mirror',
      tag(g),
      'B205',
      [
        [receive, { to: '$sun', src: '$moon' }],
        [seat('太陽'), { pos: '$sun' }],
        [seat('太陰'), { pos: '$moon' }],
      ],
      (v) => ({ to: v.$sun, src: v.$moon }),
    )
    for (const j of f.select('jump', { k: 0, to: receive.value.to })) {
      const rest = rule(
        'enjoyment',
        j.id,
        'B205',
        [
          [j, { to: '$to' }],
          [receive, { to: '$to' }],
        ],
        (v) => ({ to: v.$to }),
      )
      publish(
        rest,
        n,
        [4, 10],
        [3, 6],
        '花得痛快，享受時卻難放鬆',
        '財帛有生年祿又射出祿，錢來得容易也花得快。福德再接到馬祿卻自化忌，較捨得花在自己身上，替別人花時較斟酌，享用時心裡仍有牽掛。',
        { supersedes: [outgoing] },
      )
      const swing = rule(
        'alternation',
        j.id,
        'B205',
        [
          [rest, { to: '$point' }],
          [mirror, { to: '$point' }],
        ],
        (v) => ({ to: v.$point }),
      )
      publish(
        swing,
        n,
        [4, 10],
        [3, 6],
        '容易花用，為何還是難以安心',
        '生年祿在財帛又射祿到福德，書中讀作易得易花。福德另接馬祿又自化忌，自己享用較慷慨，為別人花錢較節制。太陽和太陰分坐兩端，想享受和難安心交替出現，心緒也跟著起伏。',
        { supersedes: [rest] },
      )
    }
  }
  // B205 古論分開核三方四正、同坐與實際限位，不由舊例事跡推出事件。
  const support = [0, 4, 6, 8].map((r) => at(n, r))
  const assemble = rule(
    'convergence',
    'trio',
    'B205',
    [
      ...[0, 1, 2].map((k) => [ray(n, 0, k, true), { pos: support }]),
      ...['左輔', '右弼', '文昌', '文曲'].map((s) => [seat(s), { pos: support }]),
    ],
    { support },
  )
  const pair = rule(
    'convergence',
    'pair',
    'B205',
    [[assemble], [seat('天同'), { pos: n.pos }], [seat('天梁'), { pos: n.pos }]],
    { pos: n.pos },
  )
  publish(
    pair,
    n,
    [0, 4, 6, 8],
    [0, 2],
    '才學與協助要分限看',
    '科權祿會命，左右與昌曲也會照。同梁坐命時，古論先看助力，再另查行限是否會到羊陀火鈴。',
  )
  if (d && pair.ok) {
    const band = [0, 4, 6, 8].map((r) => at(d, r))
    const obstacles = ['擎羊', '陀羅', '火星', '鈴星']
      .map(seat)
      .filter((x) => x.ok && band.includes(x.value.pos))
    for (const s of obstacles) rule('obstacle', s.value.star, 'B205', [[s, { pos: band }]], s.value)
    if (obstacles.length) {
      const caution = rule(
        'convergence',
        'limit',
        'B205',
        [[pair], ...f.select('obstacle').map((x) => [x])],
        { stars: obstacles.map((x) => x.value.star) },
      )
      publish(
        caution,
        d,
        [0, 4, 6, 8],
        [0, 2],
        '原有助力也有條件',
        '原有同梁與科權祿、左右昌曲的助力，行限另會' +
          caution.value.stars.join('、') +
          '，古論另查是否失地，不能只沿用原來的順遂解讀。',
      )
    }
  }
}
