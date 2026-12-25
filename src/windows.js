import { branches, full, domains } from './chart.js'
import { emission, trio } from './turns.js'

// 限內歲次只能由同一限的首尾與虛歲核實，不能由流年干支逆推。
export function phase(c) {
  const [start, end] = c.decade?.range ?? []
  const age = c.age
  const valid = [start, end, age].every(Number.isInteger) && start > 0 && end - start === 9
  const known = valid && age >= start && age <= end
  return {
    state: !valid ? 'unknown' : !known ? 'outside' : end - age < 3 ? 'late' : 'early',
    age: age ?? null,
    start: start ?? null,
    end: end ?? null,
    elapsed: known ? age - start : null,
    window: known ? end - age < 3 : null,
  }
}
export function movingHorse(c, r) {
  const { b, decade: d } = c
  const e = d && emission(b, d, r, 3)
  if (!e || !'寅申巳亥'.includes(branches[e.pos])) return null
  const { window } = phase(c)
  // late 僅保留原有大命的查詢。限末和主要發射宮分查。
  return {
    e,
    late: r === 0 && window === true,
    emphasis: trio.includes(r),
    window,
    link: e.natal,
    overlay: e.dst,
  }
}
export function phaseText(window) {
  return window === null
    ? '缺少可核對的歲數或大限區間，無法定位限末。'
    : window
      ? '目前約在這一限的最後三年，可與前七年對照。'
      : '目前在這一限的前七年。'
}
export function horseTiming(f) {
  const { d, n, b, rule, source, ray, view, tag, publish } = f
  if (!d) return
  const age = phase(f.c)
  const when = source(
    'ageWindow',
    tag(d),
    age,
    age.window === null ? '歲次待核' : '虛歲' + age.age + '，大限' + age.start + '至' + age.end + '歲',
  )
  for (let r = 0; r < 12; r++) {
    const data = movingHorse(f.c, r)
    if (!data) continue
    const edge = ray(d, r, 3)
    const loc = source(
      'branch',
      data.e.pos,
      { pos: data.e.pos, branch: branches[data.e.pos] },
      '落在' + branches[data.e.pos],
    )
    const route = rule(
      'mobile',
      r,
      'D165–166',
      [
        [view(edge, n), { edge: '$ray', pos: '$pos', dst: '$home' }],
        [view(edge, d), { edge: '$ray', src: r, dst: '$overlay' }],
        [loc, { pos: '$pos', branch: [...'寅申巳亥'] }],
      ],
      (v) => ({
        r,
        link: v.$home,
        overlay: v.$overlay,
        pos: v.$pos,
        emphasis: trio.includes(r),
        self: v.$overlay === r,
      }),
    )
    const invalid = rule('outsideWindow', r, 'D166', [[when, { state: 'outside' }]], () => ({
      applicable: false,
    }))
    const active = rule(
      'lateHorse',
      r,
      'D166',
      [
        [route, { emphasis: true }],
        [when, { window: true }],
      ],
      () => route.value,
      { except: [[invalid]] },
    )
    const fixed = [ray(n, 0, 3, true), ray(n, data.link, 3)].map((e, i) =>
      rule(
        'horseOrigin',
        r + '.' + i,
        'D162–166',
        [
          [route, { pos: '$pos' }],
          [e, { pos: '$pos' }],
        ],
        () => ({ mode: i ? '自忌' : '生年忌' }),
      ),
    )
    const prior = f.any('fixedAt', r, 'D162–166', fixed)
    const meaning = rule(
      'mobileReading',
      r,
      'D162–166',
      [[route], [when]],
      () => ({ ...route.value, window: age.window, fixed: prior.ok }),
      { also: [[active], [prior]] },
    )
    // 一處同時有生忌與自忌時，靜態疊宮只陳述一次。普通支線留給原有轉宮。
    if (!data.emphasis || !meaning.ok) continue
    const { link, overlay, window } = meaning.value
    const phrase =
      link === overlay
        ? '兩層同看' + domains[link] + '。'
        : '本命牽涉' + domains[link] + '，這一限疊到' + domains[overlay] + '。'
    publish(
      meaning,
      d,
      [...new Set([r, overlay])],
      [r === 4 ? 3 : r === 8 ? 2 : 0],
      '大限' + full(r) + '的變動時段',
      '大限' +
        full(r) +
        '化忌在四馬地。' +
        phrase +
        (prior.ok
          ? '這一處原有' +
            fixed
              .filter((x) => x.ok)
              .map((x) => x.value.mode)
              .join('和') +
            '，原有的分散與本限的調整分屬兩層。'
          : '') +
        phaseText(window) +
        (active.ok ? '限末要留意原有分工的調整，仍可能有成果。' : ''),
    )
  }
}

// B148 以流月干為發射來源。月宮自己的干、日干和時干都不可替代。
export function monthOpposes(c, m) {
  if (!c.timeline?.includes(m) || !Number.isInteger(m.n) || !Number.isInteger(c.year?.dou)) return null
  const e = emission(c.b, m, 0, 3, true)
  return e ? e.opp === c.year.dou : null
}
export function monthRules(f) {
  const { y, rule, source, ray, tag } = f
  if (!y || !f.c.timeline?.length) return
  const dou = source(
    'start',
    'dou',
    { pos: y.dou ?? null },
    Number.isInteger(y.dou) ? '斗君在' + branches[y.dou] : '',
    Number.isInteger(y.dou) ? true : null,
  )
  for (const m of f.c.timeline) {
    const node = rule(
      'monthClash',
      tag(m),
      'B148',
      [
        [dou, { pos: '$at' }],
        [ray(m, 0, 3, true), { opp: '$at', mode: '月干', source: tag(m) }],
      ],
      (v) => ({ pos: v.$at, period: tag(m), scope: 'month' }),
    )
    if (!node.ok) continue
    node.reading = {
      head: '本月的安排',
      text: '月干化忌沖斗君，這一項只按本月的安排來看。',
      scope: 'month',
      roles: [0],
      period: m.date || m.name,
    }
  }
}
