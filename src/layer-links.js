import { at, mod, roleOf, full, branches } from './chart.js'
import { evidence } from './evidence.js'
import { follow } from './changes.js'

// B223 守照、兩端自化、退二格、退後再判。年祿與權、原星都不改位置。
function protection(f) {
  const { b, n, d, rule, ray, view, select, seat, nodes, publish } = f
  const lu = ray(n, 0, 0, true),
    power = ray(n, 0, 1, true)
  const guard = rule(
    'guard',
    'axis',
    'B223',
    [
      [lu, { pos: '$home', opp: '$face' }],
      [power, { pos: '$face' }],
    ],
    (v) => ({ home: v.$home, face: v.$face }),
  )
  if (!guard.ok) return
  const { home, face } = guard.value,
    roles = [home, face].map((p) => roleOf(n, p))
  const sides = roles.map((r) => [0, 1, 2, 3].map((k) => ray(n, r, k)))
  const marks = sides.flat().filter((e) => e.value?.mode === '自化')
  const pressure = marks.filter((e) => e.value.k !== 1)
  const complete = sides.flat().every((e) => e.ok)
  const status = rule('guard', 'state', 'B223', [[guard], ...sides.flat().map((e) => [e])], () => ({
    loss: pressure.map((e) => e.id),
    exception: marks.filter((e) => e.value.k === 1).map((e) => e.id),
    level: [3, 0, 2].find((k) => pressure.some((e) => e.value.k === k)) ?? null,
  }))
  if (!complete) return
  const strength = ['自化祿仍有流失。', '', '自化科難以留住祿。', '自化忌的牽制最重。']
  publish(
    status,
    n,
    roles,
    [0, 3],
    '生年祿的守照與消耗',
    '生年祿與權相對，權有守住祿的作用。兩端還須分看自化，權是例外。' +
      (strength[status.value.level] || '兩端沒有另外三種自化牽制。'),
  )
  for (const j of select('jump', { k: 3, step: -2, via: home })) {
    if (j.value.path.length !== 3) continue
    const earlier = ray(n, roleOf(n, j.value.from), 2)
    const pair = rule(
      'guard',
      'retreat.' + home,
      'B223',
      [
        [status],
        [j, { via: '$at', from: '$start', to: '$end' }],
        [earlier, { from: '$start', stem: '$stem', pos: '$at' }],
        [sides[0][2], { stem: '$stem', mode: '自化', pos: '$at' }],
        [sides[0][3], { mode: '自化', pos: '$at' }],
      ],
      (v) => ({ original: v.$at, to: v.$end, shift: [2, 3], seated: false }),
      { explain: (q) => '科與忌一併退二格到' + b.palaces[q.to].label + '，只記作用位置' },
    )
    const restored = rule(
      'guard',
      'restored.' + home,
      'B223',
      [[pair], [guard]],
      () => ({ home, face, effective: pair.value.to }),
      { except: [sides[0][0], ...sides[1].filter((_, k) => k !== 1)].map((e) => [e, { mode: '自化' }]) },
    )
    publish(
      restored,
      n,
      roles,
      [0, 3],
      '退馬後再看祿權',
      '生年祿仍有對宮生年權守照。坐宮原本自化科、忌，兩化沿同干退二格，重查兩端，祿得以保留。' +
        ('子午酉'.includes(branches[home]) ? '此處另有長上照拂的象意。' : ''),
      { supersedes: [status] },
    )
    if (d) {
      const limit = rule('guard', 'limit', 'B223', [[restored, { home: d.pos }]], () => ({ role: roles[0] }))
      publish(
        limit,
        d,
        [0],
        [0, 2],
        '退後的另一面',
        '大限命宮正到本命' + full(roles[0]) + '。退馬雖讓祿有權守照，同時也移走了原位可以解忌的科。',
      )
    }
  }
}

// B223、D100–101 主化實際沖本命，增附支另查大命。田宅以同一中繼宮跨兩層。
function continuation(f) {
  const { n, d, y, b, rule, ray, seat, publish } = f
  if (!d) return
  const { link, from } = evidence(f)
  const friends = rule('concern', 'friends', 'B223', [link(d, 7, 3, n, 0, '沖', { star: '文曲' })], () => ({
    source: 7,
  }))
  const host = ray(d, 7, 3),
    extra = follow(b, host.value)
  if (extra.state !== 'none') {
    const plus = rule(
      'concern',
      'additional',
      'B223、D100–101',
      [[friends], [host, { from: '$src' }], [seat('破軍'), { pos: at(d, 6) }]],
      (v) => ({ from: v.$src, primary: host.id, via: '文曲', star: '破軍', pos: at(d, 6), opp: d.pos }),
      { explain: () => '破軍隨文曲，另沖' + f.place(d, d.pos) },
    )
    publish(
      plus,
      d,
      [0, 7],
      [0, 6],
      '大限交友一路的兩個落點',
      '大限僕役宮的文曲忌沖本命，破軍隨化再沖大限命宮，這裡也就是本命' +
        full(roleOf(n, d.pos)) +
        '。隨化只作附加，宮干原來的忌仍是文曲。',
    )
  }
  if (!y) return
  const links = [
    [n, d],
    [d, y],
  ].map(([g, h]) =>
    rule(
      'homeRelay',
      f.tag(g),
      'B223',
      [link(g, 9, 3, h, 9, '沖', { from: '$src', target: '$next' })],
      (v) => ({ from: v.$src, next: v.$next }),
    ),
  )
  const relay = rule(
    'homeRelay',
    'both',
    'B223',
    [
      [links[0], { next: '$bridge' }],
      [links[1], { from: '$bridge' }],
    ],
    (v) => ({ via: v.$bridge }),
  )
  const hit = rule(
    'homeRelay',
    'year',
    'B223',
    [[relay], [friends], from(d, 7, 3, y, { dst: 0 }), from(n, 0, 3, y, { dst: 9 }, true)],
    () => ({ role: 9 }),
  )
  publish(
    relay,
    y,
    [0, 9],
    [5],
    '田宅的前後承接',
    '本命田宅的忌沖大限田宅，再由大限田宅沖流年田宅。' +
      (hit.ok
        ? '流年命宮又接到大限僕役的文曲忌，流年田宅正坐生年忌，兩處牽掛一起看。'
        : '對照居住安排時，要分開兩個時段。'),
    { support: hit.ok ? [hit] : [] },
  )
}

// E418–419 受端與發射端不互換。只作書內關係比對，禁止將星性用作診斷。
function loadLinks(f) {
  const { b, n, d, y, ray, rule, view, seat, publish, nodes } = f
  if (!d) return
  const { from, link, origin } = evidence(f)
  const issued = rule(
    'load',
    'source',
    'E418',
    [
      [origin(d, 0), { natal: 10, pos: '$src' }],
      [ray(n, 0, 3, true), { pos: '$src' }],
      from(d, 0, 3, n, { clash: 5, from: '$src' }),
    ],
    (v) => ({ src: v.$src }),
  )
  const extra = rule('load', 'letters', 'E418', [[issued], [ray(d, 0, 3), { star: '文曲' }]], () => ({
    qualifier: '增數',
  }))
  const cause = nodes.get('cause.decade.5')
  const echo = rule(
    'load',
    'cause',
    'E418–419',
    [
      [cause, { from: '$src', cause: '$src', result: '$home' }],
      [origin(d, 0), { pos: '$home', natal: 10 }],
      [ray(d, 5, 0), { star: '$star' }],
    ],
    (v) => ({ from: v.$src, cause: v.$star, result: v.$home }),
  )
  const joint = rule(
    'load',
    'related',
    'E418–419',
    [
      [issued, { src: '$p' }],
      [echo, { result: '$p' }],
    ],
    () => echo.value,
    { also: [[extra]] },
  )
  if (joint.ok)
    publish(
      joint,
      d,
      [0, 5],
      [6],
      '先看發射，再看去向',
      '大限命宮在本命福德，帶生年忌，另發忌沖本命疾厄。' +
        (extra.ok ? '文曲在這裡有增數的取象。' : '') +
        '大限疾厄是另一個起點，' +
        echo.value.cause +
        '自化祿，忌則進大限命宮。按祿因忌果，須把起點與原有心境負擔合看。',
    )
  if (!y) return
  // E419 文稱沖，圖示實入。只共享同軸關係，方向、入沖輕重各自保留。
  const year = rule('load', 'year', 'E419', [[joint], from(y, 0, 3, d, { axis: 4 }, true)], () => ({
    layer: 'year',
    direction: view(ray(y, 0, 3, true), d).value.dst === 10 ? '入' : '沖',
  }))
  const direction = year.value?.direction
  const full = rule(
    'load',
    'reinforced',
    'E419',
    [[year], from(y, 5, 3, d, { clash: 5, pos: '$target' }), from(y, 5, 3, y, { dst: 10, pos: '$target' })],
    (v) => ({ pos: v.$target, roles: [5, 10] }),
  )
  publish(
    year,
    y,
    [0, 10],
    [6],
    '流年再牽動大限福德',
    '先有大限命宮與本命福德重疊、兩路疾厄關係，流年干又化忌' + direction + '大限福德。',
  )
  publish(
    full,
    y,
    [0, 5, 10],
    [6],
    '三層福德的牽動',
    '本命福德疊大限命宮，流年干化忌' +
      direction +
      '大限福德。流年疾厄另發忌，入流年福德、沖大限疾厄，多層相接的負擔比單線更值得留意。實際身心狀況和家人是否配合都要另行了解。',
    { supersedes: [year] },
  )
}

export function layerLinks(f) {
  protection(f)
  continuation(f)
  loadLinks(f)
}
