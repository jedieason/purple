import { at, full, mod, roleOf } from './chart.js'
import { evidence } from './evidence.js'

export function contexts(f) {
  const { n, d, y, b, ray, view, rule, seat, context, publish, nodes } = f
  const { star, born, link, natal, from, origin, pair, relative, hour } = evidence(f)
  // E398 正文的「至」涵蓋入及沖，仍由實際位置決定方向，不另造一條忌。
  const express = rule(
    'expression',
    'axis',
    'E398',
    [from(n, 11, 3, n, { axis: [1, 3], dst: [1, 3, 7, 9] })],
    () => ({
      dst: ray(n, 11, 3).value.natal,
      face: [3, 7].includes(ray(n, 11, 3).value.natal) ? '入' : '沖',
    }),
    { except: [born(3, 11)] },
  )
  if (express.ok) {
    const tone = rule('expression', 'tone', 'E398', [[express], natal(11, 1, 0, { star: '巨門' })], () => ({
      mark: '權',
      kind: '語氣',
    }))
    const { dst, face } = express.value
    publish(
      express,
      n,
      [11, 0, dst, mod(dst + 6)],
      [6],
      '表達與情緒',
      '父母宮未坐生年忌，所發的忌' +
        face +
        full(face === '入' ? dst : mod(dst + 6)) +
        '，這一層先看情緒的表達，不據此判定身體狀況。' +
        (tone.ok ? '同源巨門權到命，語氣可能較強，權仍按權記。' : ''),
      { support: tone.ok ? [tone] : [] },
    )
    if (d) {
      const bodily = rule('expression', 'limit', 'E398', [[express], from(d, 11, 3, n, { dst: 5 })], () => ({
        role: 5,
      }))
      publish(
        bodily,
        d,
        [11, roleOf(d, at(n, 5))],
        [6],
        '本命與這一限的著眼點不同',
        '本命這條線先看情緒。大限父母另發忌，實入本命疾厄，這時才把身體負擔納入觀察。單靠命盤無法判斷健康狀況。',
      )
    }
  }
  // E278 夫妻為起點。父母與疾厄是兩端，對宮、實落不能對調。
  const distance = rule(
    'relationship',
    'distance',
    'E278',
    [link(n, 2, 3, n, 0, '沖', { star: '武曲' })],
    () => ({ role: 2 }),
  )
  publish(
    distance,
    n,
    [0, 2],
    [4],
    '關係中的距離',
    '夫妻宮用武曲化忌沖命。這裡取武曲的孤獨一面，觀察親近時仍有距離的感覺，不能據此斷定關係的結果。',
  )
  if (!d) return
  const docs = relative(n, 2, 11),
    tie = relative(n, 2, 5)
  const pairDocs = rule(
    'relationship',
    'documents',
    'E278',
    [
      [docs, { pos: '$near' }],
      [tie, { pos: '$far' }],
      [seat('文昌'), { pos: '$near' }],
      [seat('文曲'), { pos: '$near' }],
    ],
    (v) => ({ document: v.$near, body: v.$far }),
  )
  const hourDocs = rule(
    'relationship',
    'letters',
    'E278',
    [[pairDocs], [hour(), { value: '卯' }]],
    () => pairDocs.value,
  )
  for (const r of [0, 2, 5]) {
    const crossed = rule(
      'relationship',
      'cross.' + r,
      'E278–279',
      [
        [pairDocs, { document: '$doc', body: '$body' }],
        [ray(d, r, 3), { pos: '$doc', opp: '$body' }],
      ],
      (v) => ({ from: r, document: v.$doc, body: v.$body }),
    )
    if (crossed.ok)
      publish(
        crossed,
        d,
        [r, roleOf(d, crossed.value.document), roleOf(d, crossed.value.body)],
        [4],
        '從夫妻宮看文書與連結',
        '大限' +
          full(r) +
          '發忌，落在有昌曲的本命兄弟宮，也就是夫妻的父母位，另沖夫妻的疾厄位。前者牽涉文書，後者看關係的連結。' +
          (hourDocs.ok ? '明示的卯時也和昌曲同在這一端相應。' : '') +
          '有這些條件仍無法推斷個人的婚姻事件。',
        { support: hourDocs.ok ? [hourDocs] : [] },
      )
  }
  const same = rule(
    'relationship',
    'reinforce',
    'E278',
    [
      [nodes.get('relationship.cross.0'), { document: '$a', body: '$b' }],
      [nodes.get('relationship.cross.2'), { document: '$a', body: '$b' }],
    ],
    (t) => ({ document: t.$a, body: t.$b }),
  )
  publish(
    same,
    d,
    [0, 2],
    [4],
    '兩個起點同向',
    '大限命宮與夫妻宮分別送忌，同入夫妻的父母位又沖其疾厄位。昌曲在文書這端，與另一端的相處壓力合看，這一限維繫關係可能更費力。',
    { supersedes: [nodes.get('relationship.cross.0'), nodes.get('relationship.cross.2')] },
  )
  const inverse = rule(
    'relationship',
    'inverse',
    'E278–279',
    [
      [pairDocs, { document: '$a', body: '$b' }],
      [ray(d, 0, 3), { pos: '$b', opp: '$a' }],
      from(d, 2, 3, d, { clash: 5 }),
    ],
    (v) => ({ document: v.$a, body: v.$b }),
  )
  publish(
    inverse,
    d,
    [0, 2, 5],
    [4],
    '關係的另一端',
    '大限命宮發忌，入夫妻的疾厄位而沖其父母位，大限夫妻又沖大限疾厄。兩條線合看，延續聯繫可能較費力。',
  )
  const prev = b.partial ? f.c.previous : b.palaces.find((p) => p.range?.[1] === d.range?.[0] - 1)
  if (inverse.ok && prev) {
    const prevRole = (r) => roleOf(n, at(prev, r))
    const prior = rule(
      'relationship',
      'prior',
      'E278–279',
      [
        [pairDocs, { document: '$a', body: '$b' }],
        [ray(n, prevRole(0), 3), { pos: '$a', opp: '$b' }],
        [ray(n, prevRole(2), 3), { pos: '$a', opp: '$b' }],
        [origin(n, prevRole(0)), { pos: [mod(d.pos - 1), mod(d.pos + 1)] }],
      ],
      () => ({ pos: prev.pos }),
    )
    const change = rule(
      'relationship',
      'shift',
      'E278–279',
      [[prior], [inverse], [distance], [hourDocs]],
      () => ({ from: prev.pos, to: d.pos }),
    )
    publish(
      change,
      d,
      [0, 2, 5],
      [4],
      '兩限的方向改變',
      '夫妻的父母位有昌曲，與卯時相應。前一限的命與夫妻兩處同向，落文書端而沖連結端。這一限命宮改從另一端沖回，夫妻再沖大限疾厄，關係的壓力從維持形式轉到延續聯繫。',
      { supersedes: [inverse] },
    )
  }
  // E236、238 先選有福德關聯的來源，再取該路的星性。不同條件不得共用外情。
  const entering = rule(
    'environment',
    'gate',
    'E236',
    [from(d, 10, 3, n, { dst: 10 }), from(d, 10, 3, d, { clash: 0 })],
    () => ({ pos: at(n, 10) }),
  )
  const terrace = rule(
    'environment',
    'terrain',
    'E236',
    [
      [entering, { pos: '$site' }],
      [ray(d, 10, 3), { pos: '$site', star: '天機' }],
    ],
    (v) => ({ pos: v.$site }),
  )
  const water = rule(
    'environment',
    'water',
    'E236',
    [
      [terrace, { pos: '$site' }],
      [seat('太陰'), { pos: '$site' }],
    ],
    () => ({ kind: '同宮' }),
  )
  const unrelated = rule(
    'environment',
    'separate',
    'E236',
    [[terrace], [view(ray(d, 0, 3), n)], [view(ray(d, 0, 3), d)]],
    () => ({ independent: true }),
    {
      except: [
        [view(ray(d, 0, 3), n), { axis: 4 }],
        [view(ray(d, 0, 3), d), { axis: 4 }],
      ],
    },
  )
  publish(
    terrace,
    d,
    [0, 10],
    [5],
    '福德一路的環境取象',
    (unrelated.ok ? '大限命宮所發的忌沒有接到兩層福德。' : '') +
      '大限福德的天機忌入本命福德，回沖大限命宮。若問家族墓地，天機取階梯、階地' +
      (water.ok ? '，太陰同坐再取水，才合看階地臨水或積水的象意' : '') +
      '。實際地形與環境須另查。',
    { support: [water, unrelated].filter((x) => x.ok) },
  )
  const family = rule(
    'environment',
    'pair',
    'E238–239',
    [
      [origin(d, 0), { natal: 10, pos: '$center' }],
      from(d, 0, 3, n, { star: ['太陰', '巨門'], clash: 0, from: '$center' }),
      from(d, 10, 3, n, { star: ['太陰', '巨門'], clash: 10, opp: '$center' }),
    ],
    (v) => ({ center: v.$center, stars: [ray(d, 0, 3).value.star, ray(d, 10, 3).value.star] }),
    { except: [[ray(d, 10, 3), { star: ray(d, 0, 3).value?.star ?? '?' }]] },
  )
  const burden = rule(
    'environment',
    'burden',
    'E238',
    [
      [family, { center: '$site' }],
      [ray(n, 0, 3, true), { pos: '$site' }],
    ],
    () => ({ additional: true }),
  )
  if (family.ok) {
    const rights = context('家族決定權', (v) => typeof v === 'boolean'),
      consent = context('共同同意', (v) => typeof v === 'boolean')
    const authority = rule(
      'environment',
      'authority',
      'E239',
      [[family], [rights, { value: true }], [consent, { value: true }]],
      () => ({ permission: true }),
    )
    publish(
      family,
      d,
      [0, 10],
      [5],
      '兩路水象與家族議題',
      '大限命宮疊本命福德，發忌沖本命，大限福德另發忌回沖。太陰與巨門分屬兩路，兩者都取水象。' +
        (burden.ok ? '起點又帶生年忌，負擔更明顯。' : '') +
        '書中用來討論祖墳與水的關係，不能據此認定墓地現況。共同居住和分居各地的家族議題也要分辨。' +
        (!authority.ok
          ? '家族決定權與共同同意須另行確認，無權處置時，原文另談個人信仰上的寄託。'
          : '即使另有家族授權與共同同意，也不能由盤推定處理結果。'),
      { support: [burden, authority].filter((x) => x.ok) },
    )
  }
}
