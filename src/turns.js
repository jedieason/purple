// E35–42、49–61。起點算第一宮，沿宮職順序數。角色為 0–11，ordinal 為 1–12。
// 回傳原位的描述，不複製星曜，也不將相對的「疾厄」寫回命盤。
import { at, roleOf, mod, full, roles, transform, marks } from './chart.js'
import { borrowing } from './borrow.js'
const valid = (n) => Number.isInteger(n) && n >= 0 && n < 12
const sides = ['我', '他', '他', '他', '我', '我', '兩用', '他', '我', '我', '我', '他']
export const trio = [0, 4, 8]
export const owned = [...trio, 9]
const axes = { 1: '用', 6: '本體', 8: '交友位', 9: '氣數位', 10: '庫位' }
export function pivot(b, g, role) {
  if (!valid(g?.pos) || !valid(role) || !valid(b?.natal?.pos)) return null
  const pos = at(g, role)
  const slots = Array.from({ length: 12 }, (_, relative) => {
    const target = at({ pos }, relative)
    const p = b.palaces?.[target]
    if (!p || p.pos !== target || p.role !== roleOf(b.natal, target)) return null
    return {
      ordinal: relative + 1,
      relative,
      relation: axes[relative + 1],
      role: roleOf(g, target),
      natal: p.role,
      pos: target,
      label: p.label,
      stem: p.stem,
    }
  })
  if (slots.some((x) => !x)) return null
  return {
    pos,
    role,
    slots,
    body: slots[5],
    peers: slots[7],
    work: slots[8],
    store: slots[9],
    polarity: {
      use: { relative: 0, quality: '陽', time: '後天' },
      body: { relative: 5, quality: '陰', time: '先天' },
    },
    // B71–72、E42。第六位再起一，不能把第十一位直接當作第一層的體。
    innerBody: slots[10],
  }
}
export function relativeAt(frame, pos) {
  if (!valid(frame?.pos) || !valid(pos)) return null
  return frame.slots?.[roleOf(frame, pos)] ?? null
}
export function layerName(g) {
  return Number.isInteger(g?.n) ? '流月' : g?.name
}
export function layerOrder(c, g) {
  const { b, decade: d, year: y } = c
  if (!g || !b?.natal) return null
  const seq = [b.natal, d, y]
  if (Number.isInteger(g.n)) {
    if (!c.timeline?.includes(g) || !g.n || Math.abs(g.n) > 12) return null
    seq.push(g)
  }
  const i = seq.indexOf(g)
  if (i < 0 || seq.slice(0, i + 1).some((x) => !valid(x?.pos))) return null
  return seq.slice(0, i + 1)
}
export function place(b, g, pos) {
  return layerName(g) + full(roleOf(g, pos)) + '（' + b.palaces[pos].label + '）'
}
// 宮干與生年、太歲、月干是不同的發射來源。化星只能從實際所在的宮轉。
// D139–140 原位自化與射出分開。E176 的借照只是另一條有條件的對宮關係。
export function emission(b, g, role, k, clock = false) {
  if (!valid(g?.pos) || !valid(role) || !Number.isInteger(k) || k < 0 || k > 3 || (clock && role !== 0))
    return null
  const from = at(g, role),
    p = b?.palaces?.[from]
  if (!p || p.pos !== from || !valid(b.natal?.pos) || p.role !== roleOf(b.natal, from)) return null
  if (clock && g !== b.natal && !['流年', '流月'].includes(layerName(g))) return null
  const source = clock ? g : p
  const star = transform[source.stem]?.[k],
    e = source.fly?.[k],
    pos = b.stars?.[star]
  if (
    !star ||
    !valid(pos) ||
    e?.star !== star ||
    e.pos !== pos ||
    e.opp !== mod(pos + 6) ||
    e.k !== k ||
    e.mark !== marks[k]
  )
    return null
  const q = b.palaces[pos],
    o = b.palaces[e.opp]
  if (
    q?.pos !== pos ||
    o?.pos !== e.opp ||
    !q.main ||
    !q.minor ||
    !q.other ||
    !o.main ||
    !o.minor ||
    !o.other ||
    !Array.isArray(o.fly) ||
    !Array.isArray(q.fly) ||
    q.role !== roleOf(b.natal, pos) ||
    o.role !== roleOf(b.natal, e.opp)
  )
    return null
  const seated = q.main.includes(star)
    ? '主星'
    : q.minor.includes(star)
      ? '輔星'
      : q.other.includes(star)
        ? '其他'
        : null
  if (!seated) return null
  const view = !o.main.length && q.main.includes(star) ? borrowing(b, o.pos) : null
  const borrow =
    view?.kind === 'opposite' && view.double
      ? { from: pos, to: o.pos, relation: k === 3 ? '借入回沖' : '借照' }
      : null
  const mode = clock
    ? g === b.natal
      ? '生年干'
      : layerName(g) === '流年'
        ? '太歲干'
        : '月干'
    : pos === from
      ? '自化'
      : e.opp === from
        ? '射出'
        : '飛入'
  const name = clock ? (g === b.natal ? '生年' : layerName(g)) + source.stem + '干' : place(b, g, from)
  return {
    from,
    role,
    stem: source.stem,
    k,
    mark: e.mark,
    star,
    pos,
    opp: e.opp,
    mode,
    clock,
    seated,
    borrow,
    dst: roleOf(g, pos),
    clash: roleOf(g, e.opp),
    natal: q.role,
    natalOpp: o.role,
    aspect: k === 3 ? '沖' : '照',
    path: name + '使' + star + '化' + e.mark + (mode === '自化' ? '，留在本宮' : '入' + place(b, g, pos)),
  }
}
export function overlays(edge, groups) {
  if (
    !edge ||
    !valid(edge.pos) ||
    !valid(edge.from) ||
    edge.opp !== mod(edge.pos + 6) ||
    !Array.isArray(groups) ||
    !groups.length ||
    groups.some((g) => !valid(g?.pos))
  )
    return []
  return groups.map((g) => ({
    layer: layerName(g),
    src: roleOf(g, edge.from),
    dst: roleOf(g, edge.pos),
    opp: roleOf(g, edge.opp),
  }))
}
export function emitFour(b, g, role, clock = false) {
  const rays = [0, 1, 2, 3].map((k) => emission(b, g, role, k, clock))
  return rays.every(Boolean) ? rays : null
}
export function localMarks(b, pos) {
  if (!valid(pos)) return null
  const rays = emitFour(b, b.natal, roleOf(b.natal, pos))
  return rays?.filter((e) => e.pos === pos).map((e) => e.k) ?? null
}
// B163–164。上層命名只用於讀出落宮。第二轉回到前一化星的實坐宮干。
// 一次只追一條起線，不將權科另開成新線。回到起點時保留最後一段，再停止。
export function traceTurns(b, g, role, k, decade = null) {
  const result = { steps: [], stops: [], friends: [], weak: false, overlap: [], status: 'incomplete' }
  const end = (status, ...reasons) => ({ ...result, status, stops: reasons })
  if (![0, 3].includes(k)) return end('unsupported', '起線只取祿或忌')
  if (!valid(g?.pos) || !valid(role) || !valid(b?.natal?.pos)) return end('incomplete', '缺發射宮或盤層')
  let r = role
  const visited = new Set([at(g, r)])
  for (const [i, mark] of [k, 3 - k, k].entries()) {
    const e = emission(b, g, r, mark)
    if (!e) return end('incomplete', '缺第' + (i + 1) + '段星位或干化不一致')
    const local = localMarks(b, e.pos)
    if (!local) return end('incomplete', '落宮自化未能確認')
    const around = valid(decade?.pos) ? roleOf(decade, e.pos) : null
    const step = {
      ...e,
      stage: ['初化', '二轉', '三轉'][i],
      previous: i ? result.steps[i - 1].from : null,
      local,
      decade: around,
      returns: visited.has(e.pos),
    }
    result.steps.push(step)
    if (e.natal === 7) {
      result.friends.push({ index: i, local })
      result.weak = true
    }
    if (trio.includes(e.natal) && around === 7) result.overlap.push(i)
    const stop = []
    if (i === 1) {
      if (result.steps.every((a) => trio.includes(a.natal))) stop.push('兩次皆入本命三合')
      if (e.natal === 7 && mark === 0 && local.includes(2)) stop.push('二轉祿入交友，交友自化科')
    }
    if (e.mode === '自化') stop.push('本段自化')
    else if (step.returns) stop.push('回到已經過的宮位')
    if (i === 1 && result.overlap.length && result.steps.every((a) => trio.includes(a.natal)))
      result.weak = true
    if (i === 2) return end('complete', ...stop, '三轉已足')
    if (stop.length) return end('stopped', ...stop)
    visited.add(e.pos)
    r = e.dst
  }
}
// D108–109 生年祿或忌的下一步，並非把生年干當命宮干。
export function birthTurn(b, k) {
  if (![0, 3].includes(k)) return null
  const a = emission(b, b?.natal, 0, k, true)
  const next = a && emission(b, b.natal, a.dst, 3 - k)
  return next ? [a, next] : null
}
// B157、161 我宮六位的分類僅用於這一章。B162 遷移一宮兩用。
// 同一發射宮可以有幾個觀點，以具體例外優先並保留其他符合的條件。
export function exchange(lu, ji) {
  if (
    !lu ||
    !ji ||
    lu.clock ||
    ji.clock ||
    !valid(lu.from) ||
    lu.stem !== ji.stem ||
    lu.from !== ji.from ||
    lu.k !== 0 ||
    ji.k !== 3
  )
    return []
  const src = lu.role,
    a = lu.dst,
    b = ji.dst
  if (![src, a, b].every(valid) || src !== ji.role) return []
  const x = sides[src],
    y = sides[a],
    z = sides[b],
    hits = []
  const add = (key, ok) => {
    if (ok) hits.push(key)
  }
  if (src === 6) {
    add('outward', y === '我' && z === '他')
    return hits
  }
  if (a === 6 || b === 6) {
    add('awayClash', b === 6)
    add('awayGive', x === '我' && b === 6 && y === '他')
    add('peerCash', src === 7 && a === 6 && b === 4)
    add('awayIn', x === '他' && a === 6 && b === 0)
    add('reflect', x === '他' && a === 6 && z === '我' && b !== 0)
    add('awayHelp', src === 7 && a === 6 && z === '他')
    add('awayOwn', x === '我' && b === 6 && y !== '他')
    return hits
  }
  const same = a === b,
    hit = sides[ji.clash] === '我'
  if (x === '我') {
    add('togetherClash', same && hit)
    add('together', same && y === '我')
    add('awayBoth', same && y === '他')
    add('internal', !same && y === '我' && z === '我')
    add('give', y === '他' && z === '我')
    add('trade', y === '我' && z === '他')
  } else {
    add('peerJob', src === 7 && a === 8 && b === 4)
    add('illusive', y === '他' && b === 0)
    add('mixed', y === '我' && hit)
    add('mutual', y === '我' && z === '我' && !same)
    add('sameLoss', y === '我' && same)
    add('outside', y === '他' && hit)
  }
  return hits
}

// E42、59–61。轉位只給座標。迭代必須逐步承接，回到已走過的宮即止。
export function pivotPath(b, g, r, ordinals) {
  if (!Array.isArray(ordinals) || !ordinals.length || ordinals.length > 12) return null
  const trail = [],
    seen = new Set([r])
  for (const ordinal of ordinals) {
    const slot = pivot(b, g, r)?.slots[ordinal - 1]
    if (!slot || !Number.isInteger(ordinal)) return null
    trail.push({ ...slot, base: r })
    if (seen.has(slot.role)) return { trail, status: 'cycle' }
    seen.add(slot.role)
    r = slot.role
  }
  return { trail, status: 'complete' }
}

// C475–476。以同一發射者在本層或上層的實入為連結，重疊另查。
// subject 是所問宮職，anchor 是要連結的宮職。主線不能再充當旁證。
export function activation(b, g, upper, sourceRole, subject, anchor, k = 3) {
  if (
    ![sourceRole, subject, anchor].every(valid) ||
    subject === anchor ||
    !valid(g?.pos) ||
    !valid(upper?.pos)
  )
    return null
  const rays = [0, 1, 2, 3].map((m) => emission(b, g, sourceRole, m))
  const e = rays[k]
  const touches = (x) => x && (x.dst === anchor || roleOf(upper, x.pos) === anchor)
  const links = rays.filter((x) => x && x.k !== k && x.k !== 3 && touches(x))
  const overlap = []
  if (g !== upper)
    for (const r of new Set([sourceRole, subject])) {
      if (at(g, r) === at(upper, anchor))
        overlap.push(layerName(g) + roles[r] + '疊' + layerName(upper) + roles[anchor])
    }
  const trigger = e ? e.dst === subject || roleOf(upper, e.pos) === subject : null
  const bridge =
    links.length > 0 || overlap.length > 0 ? true : rays.slice(0, 3).includes(null) ? null : false
  const ok = trigger === false || bridge === false ? false : trigger && bridge ? true : null
  return { ok, trigger, bridge, links, overlap, e, subject, anchor }
}
