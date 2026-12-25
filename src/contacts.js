import { at, roleOf, full, marks } from './chart.js'
import { chartFacts } from './fact-base.js'
import { owned, emission, emitFour } from './turns.js'

// D144–149 同向的權、祿、科會阻斷。D145 是雙主星借照，不能把所有對宮自化都當作射出。
export function reverseProof(f) {
  const { b, n, ray, contact, rule, seat } = f
  const natal = ray(n, 0, 3, true)
  const ref = 'D144–149'
  if (!natal.ok) return { ok: null, direct: null, blocked: [], missing: [natal.id] }
  const { pos: target, opp: from } = natal.value
  const r = roleOf(n, from),
    t = roleOf(n, target)
  const incoming = contact(ray(n, r, 3), n)
  const direct = rule(
    'reversal',
    'incoming',
    ref,
    [
      [natal, { pos: '$to', opp: '$from' }],
      [incoming, { from: '$from', target: '$to' }],
    ],
    (v) => ({ from: v.$from, target: v.$to }),
  )
  const except = []
  for (const k of [0, 1, 2]) {
    const other = ray(n, 0, k, true)
    except.push([other, { pos: target }, '生年忌同宮另有生年' + marks[k]])
    const edge = ray(n, r, k)
    for (const relation of ['入', '借照']) {
      const q = contact(edge, n, relation)
      except.push([
        q,
        { target },
        (relation === '入' ? '同時射出' : '同源借照') + (edge.value?.star ?? '') + '化' + marks[k],
      ])
    }
  }
  except.push([seat('祿存'), { pos: target }, '生年忌同宮有祿存'])
  for (const k of [0, 1, 2, 3]) {
    const local = ray(n, t, k)
    except.push([local, { pos: target }, '生年忌坐宮' + (local.value?.star ?? '') + '自化' + marks[k]])
  }
  const result = rule('reversal', 'eligible', ref, [[direct, {}, '對宮未射忌']], () => direct.value, {
    except,
  })
  const blocked = result.blocked,
    missing = result.missing
  const leak =
    direct.ok === true && !b.sparse && !b.palaces[from].main.length && !!b.palaces[target].main.length
  if (direct.ok && result.ok === false) {
    const causes = result.checks
      .filter((x) => x.kind === 'except' && x.ok)
      .map((x) => [f.nodes.get(x.parent)])
    const row = rule('reversal', 'excluded', ref, [[direct], ...causes], () => ({ from, target, blocked }))
    if (b.partial)
      f.publish?.(
        row,
        n,
        [r, t],
        [0, 2, 3],
        '對宮回忌另有排除條件',
        full(r) +
          '的忌雖然射回生年忌所在的' +
          full(t) +
          '，但有' +
          blocked.join('、') +
          '，不能據此判為逆水忌。',
      )
  }
  return { from, target, direct: direct.ok, blocked, missing, leak, ok: result.ok, node: result.id }
}
export const reverse = (b) => reverseProof(chartFacts({ b }))

// B169 的抵消只比同一化別與實際位置。保留原本的第三限區間門檻。
export function weakened(c) {
  const { b, decade: d } = c,
    n = b.natal
  if (!d || d.range?.[0] !== b.palaces[n.pos].range?.[0] + 20) return []
  const birth = emitFour(b, n, 0, true)
  if (!birth) return []
  const matches = []
  for (const [nr, dr] of [
    [5, 7],
    [7, 5],
  ]) {
    const target = at(n, nr)
    if (target !== at(d, dr)) continue
    for (const original of birth.filter((e) => e.pos === target)) {
      const hits = []
      for (let i = 0; i < 12; i++) {
        const e = emission(b, d, i, original.k)
        if (e?.pos === target) hits.push(e)
      }
      if (hits.length) matches.push({ original, hits, nr, dr })
    }
  }
  return matches
}

// E148–149 大限原發射 → 回本 → 逐年對讀。借照只補回本一段，不得把忌的回沖改作助力。
export function returnsToBase(c, r, f = chartFacts(c), losses = weakened(c)) {
  const { n, d, y, contact, ray, rule } = f
  if (!d || !owned.includes(r)) return []
  const result = []
  for (const k of [0, 1, 2]) {
    const origin = ray(d, r, k)
    if (!origin.ok) continue
    const e = origin.value
    const kind = owned.includes(e.natal) ? '入' : '借照'
    if (kind === '借照' && !owned.includes(e.natalOpp)) continue
    const q = contact(origin, n, kind)
    const key = r + '.' + k
    const root = rule(
      'backToBase',
      key,
      'E148–149',
      [[q, { role: owned, from: at(d, r), target: '$to' }]],
      (t) => ({ ...q.value, to: t.$to, srcRole: r }),
    )
    if (!root.ok) continue
    const cancelled = losses.some((x) => x.original.k === k && x.original.pos === e.pos)
    const borrowed = kind === '借照'
    const lit = y && owned.includes(roleOf(y, e.opp)) ? roleOf(y, e.opp) : null
    const value = {
      e: emission(c.b, d, r, k),
      lit,
      cancelled,
      borrowed,
      target: root.value.to,
      natal: root.value.role,
      node: root.id,
    }
    if (borrowed) {
      const opposite = contact(ray(d, r, 3), n, '沖')
      const limit = rule(
        'crossImpact',
        key,
        'E149',
        [
          [root, { from: '$sender', to: '$at' }],
          [opposite, { from: '$sender', target: '$at' }],
        ],
        (v) => ({ from: v.$sender, to: v.$at, star: opposite.value.star }),
      )
      value.interference = limit.ok
      const decision = rule(
        'borrowReturn',
        key,
        'E149',
        [[root]],
        () => ({ ...root.value, interference: limit.ok }),
        { also: [[limit]] },
      )
      value.node = decision.id
      if (!cancelled)
        f.publish?.(
          decision,
          d,
          [r, roleOf(d, value.target)],
          [2, 3],
          '大限的投入如何連回本命',
          '大限' +
            full(r) +
            '的' +
            e.star +
            '化' +
            e.mark +
            '實入本命' +
            full(e.natal) +
            '，由雙主星借照本命' +
            full(value.natal) +
            '。' +
            (limit.ok
              ? '同宮干另有' +
                limit.value.star +
                '化忌沖到這裡，助力和牽制須分開看，不能把投入直接算成淨收入。'
              : limit.ok === null
                ? '同源的忌尚未能核定，收支結果待核。'
                : '借照只連結兩宮的用途，不另算一筆收入。'),
        )
    }
    if (y && lit != null && !cancelled) {
      const year = rule(
        'annualUse',
        key,
        'E148–149',
        [
          [f.nodes.get(value.node), { edge: '$edge' }],
          [contact(origin, y, '照'), { edge: '$edge', role: owned }],
        ],
        () => ({ r, k, lit, target: value.target, borrowed }),
      )
      value.annual = year.id
    }
    result.push(value)
  }
  return result
}
export function contactRules(f) {
  const summary = { reversal: reverseProof(f), returns: {} }
  if (f.d) {
    const losses = weakened(f.c)
    for (const r of owned) summary.returns[r] = returnsToBase(f.c, r, f, losses)
  }
  return summary
}
