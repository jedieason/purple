// 事實只來自當前盤。null 是無法確認，false 是已知不符合。
import { at, full, marks, mod, roleOf, transform } from './chart.js'
import { emission, layerName, pivot, place, traceTurns } from './turns.js'
import { starFrame } from './star-frame.js'
import { borrowing } from './borrow.js'

const valid = (p) => Number.isInteger(p) && p >= 0 && p < 12
export const fact = (test, ok, proof = test, value = null, bind = {}) => ({
  test,
  ok: ok == null ? null : Boolean(ok),
  proof,
  value,
  bind,
})
export const equals = (name, actual, wanted, proof) =>
  fact(name, actual == null || wanted == null ? null : actual === wanted, proof, { actual, wanted })

// 父節點只可指向已建立的節點。每個節點是一條充分路徑，平行路徑各自成案。
// 同名變數必須統一。未查明的排除條件不能當作「沒有」，附帶項不影響成立。
export function deductions() {
  const nodes = new Map()
  function derive(id, ref, required, options = {}) {
    if (nodes.has(id)) throw Error('重複推論 ' + id)
    const { except = [], also = [], output } = options
    const bindings = {},
      parents = [],
      checks = [],
      evidence = new Set()
    const check = (p, kind) => {
      if (typeof p === 'string') {
        const parent = nodes.get(p)
        if (!parent) throw Error('前提不存在或循環 ' + p)
        parents.push(p)
        p = fact(p, parent.ok, parent.proof, null, parent.bindings)
      }
      checks.push({ ...p, kind })
      if (p.ok !== true || kind === 'except') return
      if (p.proof) for (const step of p.proof.split('。')) if (step) evidence.add(step)
      if (kind === 'also') return
      for (const [key, value] of Object.entries(p.bind)) {
        if (Object.hasOwn(bindings, key)) {
          checks.push({ ...equals(key, value, bindings[key]), kind: 'join' })
        } else bindings[key] = value
      }
    }
    for (const p of required) check(p, 'need')
    for (const p of except) check(p, 'except')
    for (const p of also) check(p, 'also')
    const missing = checks.filter((p) => p.ok === null && p.kind !== 'also').map((p) => p.test)
    const blocked = checks
      .filter((p) => p.kind !== 'also' && p.ok === (p.kind === 'except'))
      .map((p) => p.test)
    const ok = blocked.length ? false : missing.length ? null : true
    const proof = [...evidence].join('。')
    const node = { id, ref, parents, checks, bindings, missing, blocked, ok, proof }
    if (ok && output)
      node.output =
        typeof output === 'function'
          ? output(
              bindings,
              checks.filter((p) => p.kind === 'also'),
            )
          : output
    nodes.set(id, node)
    return node
  }
  function result() {
    const rows = [],
      hidden = new Map()
    // 只覆蓋同一層、同一主題明列的上位說法，保留其餘主題及推論紀錄。
    for (const { id, output: o } of nodes.values()) {
      if (!o) continue
      for (const replaced of o.replaces || [])
        for (const t of o.topics) hidden.set([o.scope, replaced, t].join('/'), id)
    }
    for (const { id, output: o, proof, ref, bindings, parents } of nodes.values()) {
      if (!o) continue
      const topics = o.topics.filter((t) => !hidden.has([o.scope, id, t].join('/')))
      if (!topics.length) continue
      rows.push({
        ...o,
        id: 'infer.' + id,
        topics,
        proof,
        ref,
        facts: { parents, bindings },
        state: 'match',
        kind: '條件合讀',
      })
    }
    return { nodes: Object.fromEntries(nodes), rows, overrides: Object.fromEntries(hidden) }
  }
  return { derive, result }
}

export function observations(c) {
  const { b, decade: d = null, year: y = null } = c,
    n = b.natal
  const prev = d?.range && b.palaces.find((p) => p.range?.[1] === d.range[0] - 1)
  const previous = !d
    ? null
    : prev
      ? { ...prev, name: '前一大限' }
      : !d.range && valid(c.previous?.pos) && [1, 11].includes(mod(c.previous.pos - d.pos))
        ? c.previous
        : null
  const pos = (g, r) => (valid(g?.pos) && valid(r) ? at(g, r) : null)
  const house = (g, r) => b.palaces[pos(g, r)]
  const role = (g, p) => (valid(g?.pos) && valid(p) ? roleOf(g, p) : null)
  const location = (s) => {
    const i = b.stars[s],
      p = b.palaces[i]
    return valid(i) && [p?.main, p?.minor, p?.other].some((a) => a?.includes(s)) ? i : null
  }
  function seat(s, r, g = n, variable) {
    const i = location(s),
      target = pos(g, r)
    const test = (layerName(g) || '缺層') + full(r) + '實坐' + s
    return fact(
      test,
      i == null || target == null ? null : i === target,
      i == null || !g ? '' : place(b, g, i) + '實坐' + s,
      { star: s, pos: i, target },
      variable ? { [variable]: i } : {},
    )
  }
  function view(s, r, g = n) {
    const p = house(g, r)
    if (!p || location(s) == null) return fact('借照' + (s || '待核星'), null)
    if (b.sparse || p.unknown || p.main == null) return fact('借照' + s, null)
    const v = borrowing(b, p.pos)
    return fact(
      '借照' + s,
      v.kind === 'opposite' && v.stars.includes(s),
      place(b, g, p.pos) + '向' + v.q.label + '借' + s,
      { kind: v.kind, from: v.q.pos, to: p.pos },
    )
  }
  function edge(g, r, k, wanted = {}, bind = {}) {
    const clock = r === '干'
    if (!clock && !valid(r)) return fact('發射宮未知', null)
    const name = (layerName(g) || '缺層') + (clock ? '干' : full(r)) + (marks[k] || '待定')
    const e = emission(b, g, clock ? 0 : r, k, clock)
    if (!e) return fact(name + '缺星位、宮干或飛化不一致', null, '', { wanted })
    const scope = { ...e, layer: layerName(g), source: clock ? e.mode : '宮干' }
    const pass = Object.values(wanted).some((v) => v == null)
      ? null
      : Object.entries(wanted).every(([key, v]) => (Array.isArray(v) ? v.includes(e[key]) : e[key] === v))
    const assignments = Object.fromEntries(Object.entries(bind).map(([key, field]) => [key, scope[field]]))
    const end = e.mode === '自化' ? '（自化' + e.mark + '）' : '，' + e.aspect + full(e.clash)
    const overlay = g !== n ? '，原位在' + full(e.natal) + '、對面為' + full(e.natalOpp) : ''
    return fact(
      name + JSON.stringify(wanted),
      pass,
      e.path + end + overlay,
      { ...scope, wanted },
      assignments,
    )
  }
  function overlap(g, r, upper, ur, variable) {
    const i = pos(g, r),
      u = pos(upper, ur)
    return fact(
      (layerName(g) || '缺層') + full(r) + '疊' + full(ur),
      i == null || u == null ? null : i === u,
      i == null || !upper ? '' : place(b, g, i) + '疊' + layerName(upper) + full(ur),
      { pos: i, target: u },
      variable ? { [variable]: i } : {},
    )
  }
  function body(g, r, key) {
    const v = pivot(b, g, r)?.body
    return fact(
      full(r) + '第六位',
      v ? true : null,
      v ? layerName(g) + full(r) + '起第六位為' + full(v.role) + '（' + v.label + '）' : '',
      v,
      { [key]: v?.pos },
    )
  }
  function starSlot(s, r, expected) {
    const slot = starFrame(b, s)?.slots[r]
    return fact(
      s + '星盤' + full(r),
      !slot || slot.missing ? null : slot.star === expected,
      s + '星盤的' + full(r) + '為' + expected,
      slot,
    )
  }
  function turns(g, r, k) {
    const route = traceTurns(b, g, r, k, d)
    return fact(
      '交替轉化',
      ['complete', 'stopped'].includes(route.status) ? true : null,
      [...route.steps.map((e) => e.path), ...route.stops].join('。'),
      route,
    )
  }
  return {
    b,
    n,
    d,
    y,
    previous,
    pos,
    house,
    role,
    location,
    seat,
    view,
    edge,
    overlap,
    body,
    starSlot,
    turns,
  }
}

// 日時僅取干化，不據此安日命或時命。
export function clockEvidence(b, layers, dou) {
  return layers.map(({ name, gz, fly }) => {
    const e = fly?.[3]
    const validEdge =
      valid(dou) &&
      valid(e?.pos) &&
      e.k === 3 &&
      e.opp === mod(e.pos + 6) &&
      e.mark === '忌' &&
      e.star === transform[gz[0]]?.[3] &&
      b.stars[e.star] === e.pos &&
      ['main', 'minor', 'other'].some((k) => b.palaces[e.pos][k].includes(e.star))
    return fact(
      name === '流日' ? '流日忌沖斗君' : '流時干化有效',
      validEdge ? (name === '流日' ? e.opp === dou : true) : null,
      name + gz + (e?.star || '待核') + '忌',
      { source: name + '干', e, dou, applicable: name === '流日' },
    )
  })
}

// E211 日干忌 → 實落宮干祿 → 祿所在宮干忌。逐段核實，不從對宮替換天干。
// 原例另有干位異文。只認兩端確在兄友的路徑，不推及時辰或事件。
export function dayTurns(c, month, day) {
  const { b, decade } = c
  const first = day?.value?.e
  const steps = [],
    matches = []
  const end = (status) => ({ steps, matches, status, ref: 'E211' })
  if (!day?.value?.applicable || day.ok == null || !first || !c.timeline.includes(month))
    return end('unknown')
  steps.push(first)
  const seen = new Set([first.pos])
  for (const k of [0, 3]) {
    const at = steps.at(-1).pos
    const e = emission(b, b.natal, roleOf(b.natal, at), k)
    if (!e) return end('unknown')
    steps.push(e)
    if (seen.has(e.pos)) return end('stopped')
    seen.add(e.pos)
  }
  const [, give, take] = steps
  if (give.pos === take.opp) {
    for (const g of [decade, month]) {
      if (g && [1, 7].includes(roleOf(g, give.pos))) matches.push(layerName(g))
    }
  }
  return end('complete')
}
