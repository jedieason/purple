import { at, mod, roleOf, branches, full } from './chart.js'
const tri = (i, j) => [0, 4, 8].includes(mod(i - j))
const sides = (a, b, p) => a !== b && [a, b].every((i) => [1, 11].includes(mod(p - i)))
// B112–115。借照只在該條明列的兩側缺星時使用。不得把一顆星借成兩顆。
export function spouseFlank(b) {
  const r = (star) => roleOf(b.natal, b.stars[star])
  for (const [left, right] of [
    ['左輔', '右弼'],
    ['右弼', '左輔'],
  ]) {
    const u = r(left),
      v = r(right)
    if ([1, 7].includes(u) && [3, 9].includes(v))
      return { left, right, u, v, borrowed: Number(u === 7) + Number(v === 9) }
  }
  return null
}
export function letters({ b, decade: d, year: y }, add) {
  const n = b.natal,
    s = b.stars,
    sp = at(n, 2)
  const pos = (i) => full(b.palaces[i].role) + '（' + b.palaces[i].label + '）'
  const arrow = (p) => pos(p.pos) + '的' + p.fly[3].star + '忌入' + pos(p.fly[3].pos)
  const f = spouseFlank(b)
  if (f) {
    const { left, right, u, v, borrowed } = f
    add(
      'aids.spouse' + borrowed,
      'natal',
      [4],
      '兩邊的意見都要聽嗎？',
      '左右兩側都有幫手，也可能各有一套主張。書中特別提醒，兩人若常因旁人的意見失和，先把彼此的立場說清楚。' +
        (borrowed ? '這裡有一部分是由對宮借照。' : ''),
      left +
        '在' +
        full(u) +
        (u === 7 ? '借照兄弟宮' : '') +
        '，' +
        right +
        '在' +
        full(v) +
        (v === 9 ? '借照子女宮' : '') +
        '，兩側夾夫妻宮。',
      'B115',
      f,
      'conditional',
    )
  }
  const chang = n.chang
  const peers = ['天魁', '天鉞', '文昌', '文曲'].filter((star) => b.book.stars[star] === chang)
  const lines = [n.pos, b.bodyPos].some((i) => tri(i, chang)) || [5, 11].includes(roleOf(n, chang))
  if (peers.length && lines)
    add(
      'letters.school',
      'natal',
      [1],
      '學習時有人指點，或擅長用文字整理',
      '按年干排的文昌，和貴人星或時辰昌曲在同一宮，又在命身三合或父疾線上。書中以此看求學表現。',
      '生年文昌與' + peers.join('、') + '同在' + pos(chang) + '。魁鉞依《紫微進階》年干表。',
      'B113',
      { peers, chang },
    )
  const partners = ['左輔', '右弼'].filter((v) => tri(s[v], chang))
  if (partners.length) {
    const obstacles = ['火星', '鈴星', '擎羊', '陀羅', '地空', '地劫'].filter((v) => s[v] === mod(chang + 6))
    add(
      'letters.public',
      'natal',
      [1, 2],
      '制度明確的工作環境',
      obstacles.length
        ? '生昌會左右，對面又有煞星或空劫。書中保留公職的可能，但提醒起步與後續發展有差別。'
        : '書中把生昌會左右視為適應公職的一項條件。還要看考試和任用條件。',
      '生年文昌在' +
        pos(chang) +
        '，同宮或三合見' +
        partners.join('、') +
        (obstacles.length ? '，對宮有' + obstacles.join('、') : ''),
      'B113',
      { partners, obstacles },
      obstacles.length ? 'conditional' : 'match',
    )
  }
  for (const [i, k] of [
    [n.pos, 'life'],
    [b.bodyPos, 'body'],
  ]) {
    if (k === 'body' && i === n.pos) continue
    if (i === s.文昌 && i === s.武曲)
      add(
        'letters.skill.' + k,
        'natal',
        [1, 2],
        '讀得懂，也能動手做',
        '文昌和武曲一起守命或身，書中重視文字能力與實作能力能否相互配合。',
        '文昌、武曲同在' + pos(i) + (k === 'body' ? '，也是身宮。' : '。'),
        'B114',
        { i },
      )
  }
  if (sides(s.文昌, s.文曲, n.pos)) {
    const sun = s.太陽 === n.pos && s.太陰 === n.pos && '丑未'.includes(branches[n.pos])
    add(
      'letters.flank',
      'natal',
      [1],
      '書寫和表達互相配合',
      '命宮兩旁分別有文昌、文曲。書中把這種配置視為有利條件。' +
        (sun && b.gender === '男' ? '同時日月同守命宮，也符合書中另列的昌曲夾墀。' : ''),
      '文昌在' + pos(s.文昌) + '，文曲在' + pos(s.文曲) + (sun ? '，日月同在' + pos(n.pos) : ''),
      'B114',
      { sun, classic: sun && b.gender === '男' },
    )
  }
  const career = b.palaces[at(n, 8)],
    rest = b.palaces[at(n, 10)]
  const doubled =
    n.fly[3].star === '文昌' &&
    n.fly[3].opp === sp &&
    career.fly[3].star === '文昌' &&
    career.fly[3].pos === career.pos &&
    rest.fly[3].star === '文曲' &&
    rest.fly[3].opp === sp
  if (doubled)
    add(
      'letters.spouse',
      'natal',
      [4],
      '一件事反覆談，還是有落差',
      '書中把表達上的反覆和伴侶間的摩擦連起來。雙方是否願意調整說法，比單看有沒有交往機會更重要。',
      '生年文昌忌沖夫妻。' + arrow(career) + '，形成自化。' + arrow(rest) + '，也沖夫妻。',
      'B112–113',
      { target: sp },
    )
  for (const [g, k] of [
    [d, 'decade'],
    [y, 'year'],
  ]) {
    if (!g) continue
    const both = [s.左輔, s.右弼].every((i) => tri(i, g.pos))
    const flank = sides(s.左輔, s.右弼, at(g, 6))
    if (both || flank)
      add(
        'aids.away.' + k,
        k,
        [0, 2],
        '有往遠處跑的機會',
        '書中提到可能遠行，甚至跨海。實際行程還要看這段時間的工作和生活安排。',
        g.name +
          (both ? '命宮三方見左右' : '左右夾遷移') +
          '，左輔在' +
          branches[s.左輔] +
          '，右弼在' +
          branches[s.右弼] +
          '。',
        'B115',
        { both, flank },
      )
  }
  if (!d) return
  const partner = b.palaces[at(d, 2)],
    base = b.palaces[at(d, 10)]
  if (
    doubled &&
    s.巨門 === partner.pos &&
    base.fly[3].star === '巨門' &&
    base.fly[3].pos === partner.pos &&
    [s.文昌, s.文曲].every((i) => tri(i, partner.pos))
  )
    add(
      'letters.gate',
      'decade',
      [4],
      '這十年更需要談清楚期待',
      '大限夫妻宮有巨門，原先昌曲兩路的牽制也在三方相會。原例把有機會相識與能否穩定相處分開判斷。',
      arrow(base) + '，落在大限夫妻宮。昌曲在' + pos(s.文昌) + '與大夫三合。',
      'B112–113',
      { partner: partner.branch, peach: s.天姚 === partner.pos },
    )
  if (
    doubled &&
    partner.fly[3].opp === partner.pos &&
    partner.fly[3].star === '武曲' &&
    base.fly[3].pos === d.pos &&
    base.fly[3].star === '廉貞'
  )
    add(
      'letters.return',
      'decade',
      [4],
      '兩人之間的壓力又回到自己身上',
      '夫妻宮送出的忌回沖自己，福德宮的忌也進入大限命宮。相處上的問題和自己心裡放不下的事會互相影響。',
      arrow(partner) + '，回沖大夫。' + arrow(base) + '，入大命。',
      'B112–113',
      { partner: partner.branch },
    )
}
