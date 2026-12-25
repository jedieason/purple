import { at, full, roleOf, branches, mod } from './chart.js'
import { emission } from './turns.js'
import { borrowing, satellites } from './borrow.js'
import { roots, starFrame, starPair } from './star-frame.js'

// 顯示和判讀共用發射邊，投射到另一宮的線不會加入實星陣列。
export function graph(c, month, pos) {
  const { b, decade, year } = c
  if (!Number.isInteger(pos) || !b.palaces[pos] || !c.timeline.includes(month)) return null
  const edges = b.palaces.flatMap((p) => [0, 1, 2, 3].map((k) => emission(b, b.natal, p.role, k)))
  if (edges.some((e) => !e)) return null
  const frames = [b.natal, decade, year, month]
  const layers = frames.map((g, i) => g && [0, 1, 2, 3].map((k) => emission(b, g, 0, k, i !== 1)))
  if (layers.some((row) => row?.some((e) => !e))) return null
  const selected = edges.filter((e) => e.from === pos),
    rootsAt = roots(b)
  const cells = b.palaces.map((p) => {
    const i = p.pos
    return {
      p,
      origin: p.origin,
      root: rootsAt.stem.includes(i),
      branchRoot: rootsAt.branch === i,
      borrow: borrowing(b, i),
      ...satellites(p),
      selected: selected.filter((e) => e.pos === i),
      opposed: selected.filter((e) => e.opp === i),
      self: edges.filter((e) => e.from === i && e.mode === '自化'),
      sent: edges.filter((e) => e.from === i && e.mode === '射出'),
      incoming: edges.filter((e) => e.pos === i && e.from !== i),
      overlays: frames.flatMap((g, j) =>
        g ? [{ key: '本大年月'[j], role: roleOf(g, i), events: layers[j].filter((e) => e.pos === i) }] : [],
      ),
    }
  })
  return { edges, cells, selected, layers, roots: rootsAt }
}
// 非通表。條件依章節分開，既有跨期規則保留原先的多項門檻。
export function specialFlight(b, src, e) {
  const p = b.palaces[at(b.natal, src)]
  if (!p || e.from !== p.pos || e.clock || e.pos !== p.fly[e.k]?.pos) return null
  const dest = b.palaces[e.pos],
    dst = dest.role
  const { k } = e
  if (src === 6 && [5, 11].includes(dst)) {
    const direct = dst === 11
    return {
      ref: 'E118–120',
      text:
        (direct
          ? '遷移直接連到父母宮'
          : '遷移落疾厄，從對面' + (k === 3 ? '沖' : '照') + '父母，作用較間接') +
        '。' +
        [
          '往往是自己願意出門。',
          '外出前傾向先安排計畫。',
          '外出的收穫偏向文化或學習。',
          '有事情催著走，未必出於自願。',
        ][k] +
        ('寅申巳亥'.includes(branches[at(b.natal, 11)]) ? '父母宮又在四馬地，外出的意味更突出。' : ''),
    }
  }
  if (src === 6 && dst === 0 && k === 3)
    return {
      ref: 'D141–142',
      text:
        '到了外面，心思仍容易回到家裡，辦完事便想回去。' +
        (b.palaces[b.natal.pos].fly[0].pos === p.pos
          ? '命宮又向遷移射祿，常是興致勃勃出門，很快就想折返。'
          : ''),
    }
  if (src === 1 && dst === 0 && k === 3 && p.main.includes('天機'))
    return {
      ref: 'A6',
      text: '天機坐兄弟，這一宮又化忌入命。原書把這組條件連到手足間的爭端，沒有要求另見化權。',
    }
  if (src === 1 && dst === 5 && k === 3)
    return {
      ref: 'B172',
      text: '兄弟的忌沖到父母，原例把它看成手足和父母較疏。還須另看命宮與父母的關係，不能用它斷定手足人數。',
    }
  if (src === 7 && b.natal.fly[3].pos === p.pos && k === 3 && e.star === '巨門') {
    if (dst === 6)
      return { ref: 'D95', text: '本來容易替朋友付出，這條巨門忌又走到外面，幫忙的過程可能增加口舌。' }
    if (
      [0, 4, 8, 9].includes(dst) &&
      !p.fly.slice(0, 3).some((f) => f.pos === dest.pos) &&
      !(dst === 0 && dest.main.length === 2 && !b.palaces[mod(dest.pos + 6)].main.length)
    )
      return {
        ref: 'D95',
        text: '交友有生年忌，巨門忌回到自己的宮位，又和同源祿權科分開。付出也有得到回應的條件。',
      }
  }
  if (
    src === 10 &&
    k === 3 &&
    dst === 4 &&
    b.natal.fly[3].pos === dest.pos &&
    !dest.fly.some((f) => f.pos === dest.pos)
  )
    return {
      ref: 'B259',
      text: '財帛本有生年忌而沒有自化，較重視實際利潤。福德再把忌送回財帛，原例同時看見願意花在自己身上的一面。',
    }
  return null
}
export function peerCases(c) {
  const { b, decade: d } = c,
    n = b.natal,
    result = []
  const links = [1, 7].map((r) => b.palaces[at(n, r)])
  for (const p of links) {
    const list = n.fly.filter((e) => e.pos === p.pos).map((e) => e.k)
    const local = p.fly.filter((e) => e.pos === p.pos).map((e) => e.k)
    if (
      [1, 3].every((k) => list.includes(k) || local.includes(k)) &&
      ((list.includes(1) && local.includes(3)) || (list.includes(3) && local.includes(1)))
    )
      result.push(
        full(p.role) + '權忌同見。和同輩的來往較受工作或責任牽動，有時像只為辦事才見面。這一條沒有區分先後。',
      )
  }
  if (!d) return result
  const roles = [1, 7],
    themes = [
      '來往的人較有資源，自己也容易多付出。',
      '往來對象較有主見，要留意誰有最後決定權。',
      '同輩間的交流帶來讀書或進修的機會。',
      '來往圈子較雜，容易替別人的事費心。',
    ]
  for (const k of [0, 1, 2, 3]) {
    const origins = []
    for (const [a, g] of [
      [n, d],
      [d, n],
      [d, d],
    ]) {
      const e = a.fly[k],
        r = roleOf(g, e.pos)
      if (roles.includes(r))
        origins.push((a === n ? '生年' : '大限命宮') + e.star + e.mark + '入' + g.name + full(r))
    }
    if (origins.length) result.push(origins.join('、') + '。' + themes[k])
  }
  const e = d.fly[1],
    bro = links[0]
  if (n.fly[3].pos === bro.pos && e.pos === bro.pos && roleOf(d, bro.pos) === 8)
    result.push('本命兄弟有生年忌，又疊大限官祿並接到大限權，原例把同輩的壓力具體放在工作和上下班的配合上。')
  return result
}
export function starViews(b, p, layer) {
  return p.main
    .map((star) => ({ frame: starFrame(b, star, layer), pair: starPair(b, star) }))
    .filter((x) => x.frame)
}
