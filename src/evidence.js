import { at, mod, branches, roleOf, full } from './chart.js'
import { perspective } from './perspectives.js'

// 宮職是觀察座標，射出、實落和對位仍用同一實體位置。
// 只有使用這條線的規則才決定取「入」或「沖照」。不能以同軸通過有方向的條件。
export function evidence(f) {
  const { n, b, c, rule, ray, view, seat, source, tag, place } = f
  const star = (name, r, g = n) => [seat(name), { pos: at(g, r) }]
  const born = (k, r, terms = {}) => [ray(n, 0, k, true), { pos: at(n, r), ...terms }]
  const from = (g, r, k, seen, terms, clock = false) => [view(ray(g, r, k, clock), seen), terms]
  const natal = (r, k, dst, terms = {}) => from(n, r, k, n, { dst, ...terms })
  const origin = (g, r) => {
    const pos = at(g, r),
      p = b.palaces[pos]
    return source(
      'originRole',
      tag(g) + '.' + r,
      { pos, layer: tag(g), role: r, natal: p.role, branch: p.branch, stem: p.stem === '?' ? null : p.stem },
      place(g, pos),
    )
  }
  function relative(g, start, role) {
    const dest = mod(start + role),
      id = tag(g) + '.' + start + '.' + role
    return rule(
      'relativeRole',
      id,
      'E42、E59',
      [[origin(g, start)], [origin(g, dest)]],
      () => ({ base: start, ordinal: role + 1, role: dest, pos: at(g, dest), natal: roleOf(n, at(g, dest)) }),
      { explain: () => place(g, at(g, dest)) + '也是從' + full(start) + '起算的' + full(role) },
    )
  }
  function pair(g, r, x, y, delta) {
    const pos = at(g, r),
      key = [tag(g), r, x, y, delta].join('.')
    const ends = [mod(pos - delta), mod(pos + delta)]
    const both = rule(
      'pairPositions',
      key,
      'B216、221、228',
      [[seat(x), { pos: ends }], [seat(y), { pos: ends }], [origin(g, r)]],
      () => ({ pos, a: b.stars[x], z: b.stars[y], delta }),
      { except: delta ? [[seat(y), { pos: b.stars[x] ?? -1 }]] : [] },
    )
    if (!both.ok) return both
    return rule(
      'starPair',
      key,
      'B216、221、228',
      [[both], [perspective(f, 'palace', g, r)]],
      () => both.value,
      { explain: () => x + '、' + y + ['同坐', '夾', '', '', '拱'][delta] + place(g, pos) },
    )
  }
  function given(key, value, label) {
    return source(
      'observation',
      key,
      { value: value ?? null },
      value == null ? '' : label + value,
      value == null ? null : true,
    )
  }
  const index = () => given('decade', c.decadeIndex, '大限序號')
  const hour = () =>
    given('birthHour', Number.isInteger(b.slot) ? branches[mod(b.slot - 2)] : null, '出生時支')
  const month = () => given('birthMonth', b.isLeap ? null : b.lunarMonth, '出生農曆月份')
  const body = () => given('body', b.bodyPos == null ? null : roleOf(n, b.bodyPos), '身宮所在宮序（命為零）')
  const noSelf = (g, r) => [0, 1, 2, 3].map((k) => [ray(g, r, k), { mode: '自化' }])
  // 星表不全時，只有已列出的星在別處才能作排除證據。
  const absent = (names, r, g = n) => names.map((name) => star(name, r, g))
  const link = (a, r, k, z, s, kind = '入', terms = {}) => [
    f.contact(ray(a, r, k), z, kind),
    { role: s, ...terms },
  ]
  return {
    star,
    born,
    from,
    natal,
    origin,
    relative,
    pair,
    given,
    index,
    hour,
    month,
    body,
    noSelf,
    absent,
    link,
  }
}
