import { at, mod, full, roleOf } from './chart.js'
import { evidence } from './evidence.js'
import { follow } from './changes.js'

export function crossings(f) {
  const { b, n, d, y, c, rule, ray, contact, view, publish, source, seat, any, select } = f
  const { origin, link, from } = evidence(f)
  // D171 權忌同到同退，終點自忌另起一條，並非整宮星曜移位。
  for (const j of select('jump', { k: 3, step: -2 })) {
    const { from: start, via, to, path } = j.value
    if (path.length !== 3) continue
    const r = roleOf(n, start),
      m = roleOf(n, via),
      z = roleOf(n, to)
    const retreat = rule(
      'pairedRetreat',
      j.id,
      'D171–173',
      [
        [j, { from: '$origin', via: '$through' }],
        [ray(n, r, 1), { from: '$origin', pos: '$through', stem: '$s' }],
        [ray(n, m, 1), { pos: '$through', mode: '自化', stem: '$s' }],
      ],
      () => ({ r, m, z, to, marks: [1, 3] }),
    )
    const tail = rule(
      'pairedTerminal',
      j.id,
      'D171',
      [
        [retreat, { to: '$p' }],
        [ray(n, z, 3), { pos: '$p', from: '$p' }],
      ],
      (v) => ({ pos: v.$p, star: ray(n, z, 3).value.star }),
    )
    publish(
      retreat,
      n,
      [r, m, z],
      [0],
      '同源的權忌一同退移',
      full(r) +
        '的權、忌同到' +
        full(m) +
        '，受端同干又兼自化權、忌，兩者一起退到' +
        full(z) +
        '。' +
        (tail.ok ? '此處另有' + tail.value.star + '自化忌，仍須留意後續變動。' : ''),
      { support: tail.ok ? [tail] : [] },
    )
    if (d && y) {
      const time = rule(
        'pairedTime',
        j.id,
        'D171',
        [
          [retreat, { r: 4 }],
          [origin(n, 4), { pos: at(d, 1) }],
          from(y, 0, 3, y, { dst: 7, pos: at(n, 4) }, true),
        ],
        () => ({ source: start }),
      )
      publish(
        time,
        y,
        [7],
        [3],
        '財帛的退移與當年往來',
        '財帛原有權忌退移，流年干的忌又到財帛，這一處同時是大限兄弟與流年僕役。金錢往來要連同手足、朋友的角色一起看，不能推定已有借貸。',
      )
    }
  }
  if (!d) return
  const bow = [0, 4, 8].map((r) =>
    rule(
      'bowRoute',
      r,
      'D167–169',
      [
        [origin(d, 0), { natal: [4, 8] }],
        link(d, r, 3, n, [0, 4, 8], '沖', { actual: '$to', role: [0, 4, 8] }),
      ],
      (v) => ({ src: r, dst: roleOf(n, mod(v.$to + 6)), pos: v.$to, star: ray(d, r, 3).value.star }),
    ),
  )
  const paths = bow.filter((x) => x.ok)
  if (paths.length) {
    const joined = rule(
      'bowGroup',
      'decade',
      'D167–169',
      paths.map((x) => [x]),
      () => ({ rays: paths.map((x) => x.value), complete: bow.every((x) => x.ok != null) }),
    )
    if (b.partial)
      publish(
        joined,
        d,
        paths.map((x) => x.value.src),
        [0, 2, 3],
        '反弓的發射與受沖',
        '本限命宮落在原來的財帛或官祿。已核定' +
          paths.map((x) => '大限' + full(x.value.src) + '發忌沖本命' + full(x.value.dst)).join('、') +
          '。所沖宮位看受牽動的一端，無法由路數推算金額。',
      )
    if (y) {
      const hit = paths.filter((x) => x.value.pos === y.pos)
      if (hit.length) {
        const now = rule(
          'bowGroup',
          'year',
          'D169',
          [[joined], [origin(y, 0), { pos: '$site' }], ...hit.map((x) => [x, { pos: '$site' }])],
          () => ({ hit: hit.map((x) => x.value) }),
        )
        if (b.partial)
          publish(
            now,
            y,
            [0],
            [2, 3],
            '流年走到反弓落點',
            '流年命宮落到這條忌的實入端，不能拿沖到的另一端代替。',
          )
      }
    }
  }
  // D180 先核前限起點和本限相鄰，再問舊忌是否到本限的遷移。換限後獨立發射。
  const prev = b.partial ? c.previous : b.palaces.find((p) => p.range?.[1] === d.range?.[0] - 1)
  if (prev && [1, 11].includes(mod(prev.pos - d.pos))) {
    const prevKey = source(
      'priorPeriod',
      'before',
      { pos: prev.pos, now: d.pos },
      '前一大限為' + b.palaces[prev.pos].label,
    )
    const carried = rule(
      'handoff',
      'migration',
      'D180',
      [[prevKey, { pos: '$old' }], from(n, roleOf(n, prev.pos), 3, d, { from: '$old', dst: 6 })],
      () => ({ old: prev.pos, now: d.pos }),
    )
    publish(
      carried,
      d,
      [0, 6],
      [0],
      '從前一限承接的變動',
      '上一限命宮的忌實落在這一限遷移宮。外界牽掛可能延續，仍要另查這一限本身的發射。',
    )
  }
  // D174–181 只供書內結構核對。按發射宮去重，借用不改實落。隨支不參加普通門檻。
  const direct = [],
    branch = [],
    extras = []
  const ref = 'D174–181',
    roles = [0, 8, 9]
  const annual = ray(n, 0, 3, true)
  const gate = (edge, r) => {
    const v = view(edge, n)
    return rule('sameOffice', edge.id + '.' + r, ref, [[v, { dst: r }]], () => ({ role: r, borrowed: false }))
  }
  for (const r of [0, 8]) {
    const go = ray(d, r, 3)
    const ends = [annual, go].map((e) => {
      const real = gate(e, r)
      const borrowed = rule(
        'officeBorrow',
        e.id + '.' + r,
        ref,
        [[e, { opp: at(n, r), borrowable: true }]],
        () => ({ role: r, borrowed: true, actual: e.value.pos }),
      )
      return any('officePath', e.id + '.' + r, ref, [real, borrowed])
    })
    const pair = rule(
      'officeReturn',
      r,
      ref,
      ends.map((x) => [x]),
      () => ({ src: r, from: at(d, r) }),
    )
    direct.push(pair)
  }
  const first = any(
    'officeOrigin',
    'birth',
    ref,
    [0, 8].map((r) => f.nodes.get('officePath.' + annual.id + '.' + r)),
  )
  for (const r of [0, 6, 8, 9]) {
    const e = ray(d, r, 3),
      where = view(e, n)
    const options = [{ clash: roles }, { dst: roles, mode: '自化' }, { dst: roles, borrowable: true }]
    const tests = options.map((want, i) =>
      rule('crossKind', r + '.' + i, ref, [[where, want]], () => ({
        from: at(d, r),
        kind: ['受沖', '自沖', '借入回沖'][i],
        actual: e.value.pos,
      })),
    )
    const hit = any('crossPath', r, ref, tests)
    const main = rule('crossIssuer', r, ref, [[hit], [e, { from: '$from' }]], (v) => ({
      src: r,
      from: v.$from,
      edge: e.id,
    }))
    branch.push(main)
    const added = follow(b, e.value)
    if (added.state === 'none') continue
    const star = added.star ?? added.edge.star
    const targets = roles.map((k) => at(n, mod(k + 6)))
    const part = rule(
      'crossExtra',
      r,
      'D178',
      [
        [e, { from: '$from' }],
        [seat(star), { pos: targets }],
      ],
      (v) => ({ src: r, from: v.$from, primary: e.id, via: e.value.star, star, pos: added.edge.pos }),
    )
    extras.push(part)
  }
  const passing = branch.filter((x) => x.ok),
    added = extras.filter((x) => x.ok)
  const count = source(
    'crossCount',
    'ordinary',
    { count: passing.length, complete: branch.every((x) => x.ok != null) },
    '按發射宮去重',
    passing.length >= 2
      ? true
      : passing.length + branch.filter((x) => x.ok == null).length >= 2
        ? null
        : false,
  )
  const common = rule('crossForm', 'ordinary', ref, [[count], ...passing.map((x) => [x])], () => ({
    sources: passing.map((x) => x.value.src),
  }))
  rule('crossForm', 'strict', 'D174', [[common]], () => common.value, { except: [[first]] })
  rule(
    'crossForm',
    'coexist',
    'D175',
    [[common], [any('officeGroup', 'returned', ref, direct)]],
    () => common.value,
  )
  if (added.length)
    rule('crossForm', 'additional', 'D178', [[common], ...added.map((x) => [x])], () => ({
      primary: passing.length,
      extra: added.length,
    }))
  const emitters = new Map()
  for (const item of [...direct, ...(common.ok ? passing : [])])
    if (item.ok) emitters.set(item.value.src, item)
  for (const [r, parent] of emitters)
    for (const k of [0, 2]) {
      const e = ray(d, r, k),
        id = r + '.' + k
      const primary = rule(
        'issuerHelp',
        id,
        ref,
        [
          [parent, { from: '$from' }],
          [view(e, n), { from: '$from', dst: [0, 5, 8, 9, 10] }],
        ],
        () => ({ k, r, pos: e.value.pos }),
      )
      if (!e.ok || primary.ok || e.value.natal !== 11) continue
      const transfer = rule(
        'borrowHelp',
        id,
        'D175',
        [
          [parent, { from: '$from' }],
          [contact(e, n, '借照'), { from: '$from', role: 5, target: '$to' }],
        ],
        (v) => ({ from: v.$from, to: v.$to, stem: e.value.stem }),
      )
      const again = rule(
        'helpBlocked',
        id,
        'D175',
        [
          [transfer, { to: '$via', stem: '$stem' }],
          [ray(n, 5, 3), { from: '$via', stem: '$stem' }],
        ],
        () => ({ reason: '借入端同干再發忌' }),
      )
      rule('helpRetained', id, 'D175', [[transfer]], () => transfer.value, { except: [[again]] })
    }
}
