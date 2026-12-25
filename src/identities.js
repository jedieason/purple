import { full, roleOf, at } from './chart.js'
import { pivotPath } from './turns.js'

// 相同的兄弟或交友座標，依「誰連過來」分支。方向不對就不轉義。
const useCases = [
  [8, 6, [3], '團隊內部', '一起做事的人如何分工', 'E435'],
  [8, 12, [3], '主管或雇主', '工作安排和主管的要求如何配合', 'E435'],
  [11, 3, [0, 1, 2, 3], '母親', '父母之間的互動', 'E439'],
  [2, 12, [0, 1, 2, 3], '伴侶的長輩', '與伴侶家人的相處', 'E439–440'],
  [10, 3, [0, 1, 2, 3], '祖母', '祖輩之間的相處', 'C476、E440'],
  [4, 10, [0, 1, 2, 3], '小財庫', '手邊或帳上仍在進出的周轉金', 'E59–60、E433、E437'],
]
export function deriveRoles(f) {
  const { n, d, b, ray, rule, tag } = f
  for (const g of [n, d].filter(Boolean)) {
    for (const [base, ordinal, marks, identity, meaning, ref] of useCases) {
      const path = pivotPath(b, g, base, [ordinal])
      const slot = path?.trail[0]
      if (!slot) continue
      const key = [tag(g), base, ordinal].join('.')
      for (const k of marks) {
        const e = ray(g, base, k)
        const target = e.ok ? [...new Set([g, n].filter((h) => roleOf(h, e.value.pos) === slot.role))] : []
        const contact = rule(
          'contact',
          key + '.' + k,
          ref,
          [[e, { from: at(g, base), pos: [slot.pos, at(n, slot.role)] }]],
          () => ({
            base,
            ordinal,
            layer: tag(g),
            target: slot.role,
            k,
            edge: e.id,
            pos: e.value.pos,
            natal: e.value.natal,
            views: target.map(tag),
            star: e.value.star,
          }),
          {
            explain: (x) =>
              target.map((h) => f.place(h, x.pos)).join('與') + '仍保留本命' + full(x.natal) + '的原義',
          },
        )
        if (!contact.ok) continue
        const use = rule('usage', key + '.' + k, ref, [[contact, { edge: '$line', pos: '$pos' }]], () => ({
          ...contact.value,
          identity,
          meaning,
        }))
        if (base === 8 && g === d) {
          // 留給 relations 的職場分支。稀疏圖即使缺其他星，也可走這一條。
          if (b.partial && b.sparse)
            f.publish(
              use,
              g,
              [base, roleOf(g, use.value.pos)],
              [2],
              identity + '的配合',
              '由官祿發出，才從工作角度看' + meaning + '。',
            )
        }
      }
    }
  }
}

// E268。忌由命或夫發射，實入與沖分列，後續語義只在指定關係成立時使用。
export function disagreements(f) {
  const { n, d, view, ray, rule, publish } = f
  if (!d) return
  for (const src of [0, 2]) {
    const line = ray(d, src, 3)
    for (const g of [n, d])
      for (const role of src === 0 ? [2] : [0, 2]) {
        const target = view(line, g)
        const key = [src, f.tag(g), role].join('.')
        const hit = rule('disagreement', key, 'E268', [[target, { star: '武曲', axis: role }]], () => ({
          src,
          role,
          layer: f.tag(g),
          edge: line.id,
          side: target.value.dst === role ? '入' : '沖',
        }))
        if (!hit.ok) continue
        const has = f.select('friction', { edge: line.id }).length
        if (has) continue
        const friction = rule('friction', key, 'E268', [[hit, { edge: '$edge' }]], () => hit.value)
        publish(
          friction,
          d,
          [src, 2],
          [4],
          '冷下來以後，還要再談一次',
          '武曲忌' +
            hit.value.side +
            (g === n ? '本命' : '大限') +
            full(role) +
            '，書中用來看各持己見、從沉默走向爭辯的情形。這條線無法說明對方實際做了什麼。',
        )
      }
  }
}

// C235 宮性先行。財星與印星須實際同坐。祿存、命馬是額外條件。
const roles = [
  [0, [0], '不同處境下的自己', '在不同場合，有時重視處理事情，有時更在意別人的看法。'],
  [2, [4], '伴侶相處的不同面向', '兩人相處時，做事方式和表達感受的方式要分開看。'],
  [4, [3], '財源和用途', '收入來源和使用方向都可能不只一種。'],
  [8, [2], '工作中的多重職責', '除了本職，書中也提到兼任其他工作的情形。'],
  [9, [5], '生活空間的分配', '書中以多處居所取象，也可先看不同地方各有什麼用途。'],
]
export function images(f) {
  const { n, b, seat, rule, publish } = f
  const meeting = rule(
    'meeting',
    'finance',
    'C235',
    [
      [seat('武曲'), { pos: '$spot' }],
      [seat('天相'), { pos: '$spot' }],
    ],
    (v) => ({ pos: v.$spot, role: roleOf(n, v.$spot) }),
  )
  if (!meeting.ok) return
  for (const [r, t, head, meaning] of roles) {
    const meaningAt = rule('meaningAt', r, 'C235–236', [[meeting, { role: r, pos: '$spot' }]], () => ({
      ...meeting.value,
      meaning,
    }))
    publish(meaningAt, n, [r], t, head, '武曲與天相同坐' + full(r) + '。' + meaning)
    if (!meaningAt.ok) continue
    const held = rule(
      'sealSupport',
      r,
      'C235',
      [
        [meaningAt, { pos: '$spot' }],
        [seat('祿存'), { pos: '$spot' }],
      ],
      (v) => ({ pos: v.$spot, role: r }),
    )
    const moving = rule(
      'sealTravel',
      r,
      'C235',
      [
        [held, { pos: '$spot' }],
        [seat('命馬'), { pos: '$spot' }],
      ],
      () => held.value,
    )
    publish(
      moving,
      n,
      [r],
      t,
      '往來中調度資源',
      meaning + '武曲和天相同見祿存與命馬，書中從實際奔走看資源如何用得上。',
      { supersedes: [meaningAt] },
    )
  }
}

// E74、125–127。供舊宮別專條與合讀共用的門檻，未知不作反向判斷。
export function exceptions(f) {
  const { b, n, d, ray, rule, source, tag, view } = f
  const money = b.palaces[at(n, 4)]
  const sign = source('branch', 'cash', { branch: money.branch }, '財帛在' + money.branch)
  rule(
    'income',
    'dim',
    'E125–127',
    [
      [ray(n, 0, 1, true), { star: '太陽', pos: money.pos }],
      [sign, { branch: ['戌', '亥', '子'] }],
    ],
    { branch: money.branch, beneficiary: '他人' },
    { also: [[ray(n, 4, 0), { mode: '自化' }]] },
  )
  for (const g of [n, d].filter(Boolean)) {
    const edge = view(ray(g, 0, 1), g),
      s = b.palaces[at(g, 2)],
      p = b.palaces[at(g, 8)]
    const open = source(
      'borrowable',
      tag(g),
      { to: s.pos, from: p.pos, stars: p.main.slice() },
      '夫妻宮無主星，對面官祿有兩主星',
      b.sparse
        ? null
        : s.main.length === 0 && p.main.length === 2 && p.main.every((star) => b.stars[star] === p.pos),
    )
    rule(
      'share',
      tag(g),
      'E74',
      [
        [edge, { pos: '$from', opp: '$to', dst: 8 }],
        [open, { to: '$to', from: '$from' }],
      ],
      (v) => ({ from: v.$from, to: v.$to, stars: open.value.stars, star: edge.value.star }),
    )
  }
}

// C474 同一條忌的宮位界定議題，星曜再界定原因。不能由議題倒推星曜。
export function contextMeaning(f) {
  const { n, d, rule, ray, view, publish } = f
  const reasons = { 天同: '兩人如何協調和配合', 天機: '雙方想法有何不同' }
  for (const g of [n, d].filter(Boolean)) {
    const line = view(ray(g, 0, 3), g)
    const relation = rule('partnerTopic', f.tag(g), 'C474', [[line, { dst: 2, clash: 8 }]], () => ({
      star: line.value.star,
      pos: line.value.pos,
    }))
    const specific = rule(
      'partnerReason',
      f.tag(g),
      'C474',
      [[relation, { star: Object.keys(reasons) }]],
      () => ({ reason: reasons[relation.value.star] }),
    )
    if (specific.ok)
      publish(
        specific,
        g,
        [0, 2],
        [4],
        '相處上的牽掛從哪裡來',
        '忌實入夫妻，沖到官祿。這裡要先問相處，再依' +
          relation.value.star +
          '的星性看' +
          specific.value.reason +
          '。',
      )
  }
}
