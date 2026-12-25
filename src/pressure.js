import { at, mod, roleOf, branches } from './chart.js'
import { evidence } from './evidence.js'

// D223–224 生年兩祿、馬星、沖兩福、年與月分開判。強弱只在先後條件齊備時改判。
export function pressure(f) {
  const { n, d, y, b, rule, ray, tag, seat, publish, source } = f
  const { star, born, from, natal, origin, link, pair } = evidence(f)
  const series = (key, needs, project, except = []) =>
    rule('protection', key, 'D223–224', needs, project, { except })
  const wealth = series('double', [born(0, 0), star('祿存', 6)], () => ({ pos: n.pos, face: at(n, 6) }))
  const speed = series('horses', [[pair(n, 0, '命馬', '月馬', 0)], born(0, 0)], () => ({ pos: n.pos }))
  const movement = series('movement', [[wealth], [speed]], () => ({ main: n.pos, opp: at(n, 6) }))
  publish(
    movement,
    n,
    [0, 6],
    [2, 3],
    '祿馬與兩端的支持',
    '命宮生年祿與命馬、月馬同坐，遷移宮祿存相照。機會與流動相連，名聲和收入能否發揮仍須核對當期宮位。',
  )
  if (!d) return
  const prosperity = series('period', [[movement], [origin(d, 4), { pos: n.pos }]], () => ({ role: 4 }), [
    [ray(d, 0, 3), { pos: n.pos }],
  ])
  publish(
    prosperity,
    d,
    [4],
    [3],
    '原來的祿馬重疊大限財帛',
    '原命的生年祿與雙馬正落到本限財帛，對面有祿存。這一限才可把原有的流動與收入機會接起來看。',
  )
  const first = series('direct', [[wealth, { pos: '$lu' }], from(d, 0, 3, n, { pos: '$lu' })], () => ({
    home: n.pos,
  }))
  if (!first.ok) return
  const fragile = series(
    'two',
    [[first], from(d, 0, 3, d, { clash: 10 }), from(d, 5, 3, n, { clash: 10 })],
    () => ({ two: true }),
  )
  const offset = series('help', [from(d, 5, 0, n, { dst: 5, pos: '$to' })], (v) => ({ at: v.$to }))
  const loss = series(
    'lost',
    [[offset, { at: '$at' }], natal(5, 2, 5, { from: '$at' }), natal(5, 3, 5, { from: '$at' })],
    () => ({ retained: false }),
  )
  const related = series(
    'sameStem',
    [born(3, 7), [origin(n, 7), { stem: '$stem', pos: at(d, 11) }], [origin(n, 5), { stem: '$stem' }]],
    () => ({ opp: at(d, 5) }),
  )
  const reduced = series('reduced', [[fragile], [loss]], () => ({ support: false }))
  publish(
    first,
    d,
    [0],
    [3, 6],
    '原有雙祿與這一限的忌',
    '大限命宮的忌入原命，牽動兩端的祿。只看這一條，雙祿仍有緩衝作用，還須另查兩層福德。',
  )
  publish(
    fragile,
    d,
    [0, 5, 10],
    [3, 6],
    '兩層福德分別受沖',
    '大限命宮的忌入原命又沖大限福德，大限疾厄的忌另沖本命福德。兩路齊見，雙祿的緩衝不足以概括全局。' +
      (reduced.ok ? '大限疾厄雖送祿到本命疾厄，受端又自化科、忌，不能只按助力看。' : '') +
      (related.ok ? '本命僕役與本命疾厄同干，僕役的生年忌也正對大限疾厄。' : ''),
    { supersedes: [first], support: [reduced, related].filter((x) => x.ok) },
  )
  if (!y || !fragile.ok) return
  const fortune = series('annual', [link(y, 10, 3, n, 0, '沖'), from(y, 10, 3, d, { dst: 10 })], () => ({
    from: at(y, 10),
  }))
  const echoed = series(
    'echo',
    [
      from(d, 0, 3, d, { stem: '$stem', clash: 10 }),
      from(y, 5, 3, y, { stem: '$stem', clash: 5 }),
      from(y, 5, 3, d, { clash: 10 }),
    ],
    (v) => ({ stem: v.$stem }),
    [[origin(y, 5), { pos: d.pos }]],
  )
  const annual = series('renewed', [[fragile], [fortune], [echoed]], () => ({ from: at(y, 5) }))
  publish(
    annual,
    y,
    [0, 5, 10],
    [6],
    '流年兩宮再接福德',
    '流年福德送忌入大限福德，沖本命。流年疾厄與大限命宮分屬兩處而同干，再沖大限福德及流年疾厄自身。須連同原來兩層福德的牽掛來看。',
  )
  if (!annual.ok) return
  for (const m of f.c.timeline || []) {
    const key = tag(m)
    const repeat = series(
      'repeat.' + key,
      [
        [annual, { from: '$root' }],
        [origin(m, 0), { pos: '$root' }],
        from(m, 0, 3, y, { clash: 0 }, true),
        from(m, 0, 3, d, { clash: 5 }, true),
        from(m, 5, 3, m, { dst: 0, from: at(y, 10) }),
      ],
      () => ({ month: m.n, pos: m.pos }),
    )
    if (!repeat.ok) continue
    const start = source(
      'annualStart',
      'year',
      { pos: y.dou ?? null },
      y.dou == null ? '' : '流年斗君在' + branches[y.dou],
      y.dou == null ? null : true,
    )
    const confirmed = series(
      'confirmed.' + key,
      [[repeat], [start, { pos: mod(m.pos - m.n + 1) }]],
      () => ({ m: m.n }),
      [[repeat, { month: -Math.abs(m.n) }]],
    )
    const accelerated = series(
      'speed.' + key,
      [[repeat], [speed], star('火星', 5, d), star('火星', 0, y)],
      () => ({ fire: y.pos, horses: n.pos }),
    )
    publish(
      repeat,
      m,
      [0, 5],
      [6],
      '月命與流年疾厄重疊',
      (confirmed.ok ? '從流年斗君順數到本月，' : '按所給月位，') +
        '月命與流年疾厄同位。月干的忌同沖年命與大限疾厄，月疾厄又疊流年福德，忌回到月命。' +
        (accelerated.ok
          ? '雙馬同坐，火星又在年命兼大限疾厄。書中用來形容變化較快，不能據此推定事件或日期。'
          : ''),
      { support: [confirmed, accelerated].filter((v) => v.ok) },
    )
  }
}
