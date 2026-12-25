import { emitFour } from './turns.js'
import { infer } from './inference.js'
import { relations } from './relations.js'
import { ordered } from './ordered.js'
import { conditions } from './conditions.js'
import { alternative, reverseDetail, outward } from './variants.js'
import { letters } from './letters.js'
import { support } from './support.js'
import { compound } from './compound.js'
// 複合格局的觸發條件及排除條件。所有位置一律用「寅為 0」的絕對地支索引。
// ref 指掃描 PDF 頁序。書中採不同層次的說法各留一筆，不作加權平均。
import { at, branches, full, mod, roleOf, marks, domains, stems } from './chart.js'

const core = [0, 4, 8],
  own = [...core, 9]
const family = [1, 2, 3, 7, 11]
const moving = '寅申巳亥',
  stores = '辰戌丑未'
const union = ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未']
const harm = ['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌']
const includesPair = (pairs, a, b) =>
  a !== b && pairs.some((x) => x.includes(branches[a]) && x.includes(branches[b]))
const opposite = (i) => mod(i + 6)
const mainOf = (b, i) => b.palaces[i].main.length > 0
const palace = (b, p) => full(b.palaces[p].role) + '（' + b.palaces[p].label + '）'
const note = (b, e) => e.star + '化' + e.mark + '入' + palace(b, e.pos)
const travel = (b, p, e) => palace(b, p) + '飛' + note(b, e)
const self = (b, i) => b.palaces[i].fly.filter((e) => e.pos === i)
const effects = (b, i) => b.natal.fly.filter((e) => e.pos === i)
const hidden = new Set([
  'peers.unresolved',
  'severe.follow',
  'severe.recheck',
  'severe.five',
  'reverse.disputed',
  'work.lines',
  'severe.return',
  'severe.cross',
  'severe.relief',
  'reverse.health',
  'reverse.health.fail',
])
// 額外隨化只用於有依據的章節，不覆蓋十干四化表。
export function extended(b, edges) {
  const e = edges[3],
    other = { 文曲: '破軍', 文昌: '七殺' }[e.star]
  if (!other || b.stars[other] === undefined) return edges
  const pos = b.stars[other]
  return [...edges, { k: 3, mark: '忌', star: other, via: e.star, pos, opp: opposite(pos) }]
}
export function activity(b, { includeOutgoingLu = false } = {}) {
  return b.palaces
    .map((p) => {
      const i = p.pos,
        o = opposite(i),
        borrow = !mainOf(b, i) || !mainOf(b, o)
      const list = extended(b, p.fly).filter(
        (e) => e.pos === i || (e.pos === o && (borrow || e.k === 3 || (includeOutgoingLu && e.k === 0))),
      )
      return {
        pos: i,
        events: list.map((e) => ({ ...e, mechanism: e.pos === i ? '自化' : borrow ? '借對宮自化' : '射出' })),
      }
    })
    .filter((d) => d.events.length)
}
// 單一十干射到對宮的四化中，僅忌可射入。生年忌坐宮與發射宮不可混為一談。
export function reverse(b) {
  const target = b.natal.fly[3].pos,
    from = opposite(target)
  const rays = b.palaces[from].fly.filter((e) => e.pos === target)
  const direct = rays.some((e) => e.k === 3)
  const blocked = []
  if (!direct) blocked.push('對宮未射忌')
  if (effects(b, target).some((e) => e.k !== 3)) blocked.push('生年忌同宮另有生年祿權科')
  if (b.stars.祿存 === target) blocked.push('生年忌同宮有祿存')
  for (const e of self(b, target)) blocked.push('生年忌坐宮' + e.star + '自化' + e.mark)
  for (const e of rays.filter((e) => e.k !== 3)) blocked.push('同時射出' + e.star + '化' + e.mark)
  const leak = !mainOf(b, from) && mainOf(b, target) && direct
  return { from, target, direct, blocked, leak, ok: !blocked.length }
}
// 空宮是借入的目的地。用該空宮自己的宮干重新算自化，不能把原星所在宮的自化帶過去。
export function reservoirs(b) {
  const starPos = b.natal.fly[3].pos,
    oppositeStar = opposite(starPos)
  const targets = [starPos]
  if (!mainOf(b, oppositeStar) && mainOf(b, starPos)) targets.push(oppositeStar)
  return targets.map((target) => {
    const r = b.palaces[target].role
    const borrowed = target !== starPos
    const reasons = []
    const same = new Set([target, starPos])
    if ([...same].some((i) => effects(b, i).some((e) => e.k !== 3))) reasons.push('另有生年祿權科')
    if (same.has(b.stars.祿存)) reasons.push('同宮祿存')
    if (b.palaces[target].fly.some((e) => same.has(e.pos))) reasons.push('本宮干另有自化')
    const store = stores.includes(branches[target])
    const rank = reasons.length
      ? 0
      : store
        ? [4, 9].includes(r)
          ? 1
          : [0, 8].includes(r)
            ? 2
            : 0
        : [4, 9].includes(r)
          ? 3
          : 0
    return { target, starPos, borrowed, role: r, store, rank, reasons }
  })
}
// 同干隔兩宮連結到自化，按原行進方向再跳兩宮。逐段列出，避免重複繞行。
export function horsePaths(b) {
  const paths = []
  for (const p of b.palaces)
    for (const e of p.fly) {
      const delta = mod(e.pos - p.pos)
      if (![2, 10].includes(delta) || b.palaces[e.pos].stem !== p.stem) continue
      const step = delta === 2 ? 2 : -2
      const path = [p.pos, e.pos]
      while (self(b, path.at(-1)).some((x) => x.k === e.k)) {
        const n = mod(path.at(-1) + step)
        if (path.includes(n)) break
        path.push(n)
      }
      if (path.length > 2) paths.push({ path, step, k: e.k })
    }
  return paths
}
export const overActivityThreshold = (rows) => new Set(rows.map((row) => row.pos)).size > 6
export function patterns(c, reasoning = infer(c)) {
  const { b, year: y, decade: d } = c
  const result = []
  function add(id, scope, topics, head, text, proof, ref, facts = {}, state = 'match') {
    result.push({
      id,
      scope,
      topics,
      head,
      text,
      proof,
      ref,
      facts,
      state,
      kind: state === 'exclude' ? '排除條件' : state === 'conditional' ? '附帶條件' : '書義整理',
      researchOnly: hidden.has(id),
    })
  }
  if (b.partial) {
    // 圖上沒有歲段、時辰或完整雜曜。僅在整組宮干和生年四化可證時啟用舊模組。
    if (!b.sparse && emitFour(b, b.natal, 0, true) && b.palaces.every((p) => emitFour(b, b.natal, p.role))) {
      ordered({ b }, add)
      relations(c, add)
      if (['火星', '鈴星', '擎羊', '陀羅'].every((s) => Number.isInteger(b.stars[s]))) conditions(c, add)
      if (
        ['七殺', '天魁', '天鉞', '地空', '地劫', '火星', '鈴星', '擎羊', '陀羅'].every((s) =>
          Number.isInteger(b.stars[s]),
        )
      )
        compound(c, add)
    }
    return result.concat(reasoning.rows)
  }
  const natal = b.natal,
    j = natal.fly[3],
    money = natal.fly[0],
    deposit = b.stars.祿存
  const role = (i) => roleOf(natal, i)
  const say = (i) => palace(b, i)
  const source = (g, r) => b.palaces[at(g, r)]
  const ji = (g, r) => source(g, r).fly[3]
  const good = money.pos,
    rg = role(good),
    rl = role(deposit)
  const pairProof = note(b, money) + '，祿存在' + say(deposit)
  const important = [0, 2, 3]
  const entered = [good, deposit].every((i) => core.includes(role(i)))
  const land = [rg, rl].includes(9) && [rg, rl].some((r) => core.includes(r))
  const both = entered || land
  const harmed = includesPair(harm, good, deposit)
  const united = includesPair(union, good, deposit)
  const six =
    (mod(rg - rl) === 5 || mod(rl - rg) === 5) &&
    Math.abs(stems.indexOf(b.palaces[good].stem) - stems.indexOf(b.palaces[deposit].stem)) === 5
  const outside = [rg, rl].includes(6) && [rg, rl].some((r) => core.includes(r))
  const conflict = [good, deposit].flatMap((i) =>
    [good, deposit].filter((p) => i !== p && b.palaces[i].fly[3].pos === p).map((p) => [i, p]),
  )
  if (entered)
    add(
      'lu.trade',
      'natal',
      important,
      '雙祿交流',
      '生年祿和祿存都落在自己、工作或收入這三個位置。書中看作取得資源的條件，還要查兩宮是否互相牽制。',
      pairProof,
      'E138–141',
      { rg, rl },
    )
  if (land)
    add(
      'lu.home',
      'natal',
      important,
      '雙祿都有',
      '一祿在命、財或官，另一祿落在田宅。取得資源與保留下來是兩個環節。',
      pairProof,
      'E143–144',
      { rg, rl },
    )
  if (outside)
    add(
      'lu.away',
      'natal',
      important,
      '雙祿交流須往外發展',
      '其中一祿在遷移，外出發展是書中附加的條件。沒有外出這項資訊，不能直接認定雙祿已交流。',
      pairProof,
      'E138–141',
      { rg, rl },
      'conditional',
    )
  if (!harmed && (united || six))
    add(
      'lu.hidden',
      'natal',
      important,
      '明暗祿交流',
      united
        ? '兩祿所在的地支相合，兩個面向有互相呼應的條件。'
        : '兩祿的位置相隔五步，按一、六的關係，有一方支持另一方的意思。',
      pairProof + '，' + (united ? '地支六合' : '一六天干合'),
      'E143–145',
      { united, six },
    )
  if (both && harmed)
    add(
      'lu.harm',
      'natal',
      important,
      '雙祿相害',
      '兩祿雖都落在自己的宮位，所在的地支卻相害。原書把這種情況判為兩祿相抵。',
      pairProof + '，' + branches[good] + branches[deposit] + '相害',
      'E143–144',
      { rg, rl },
      'exclude',
    )
  if ((entered || outside) && conflict.length)
    add(
      'lu.break',
      'natal',
      important,
      '雙祿交流受阻',
      '其中一祿的宮干化忌飛到另一祿的位置，原有助力受到牽制。要分清楚能取得資源和能否留住資源。',
      pairProof + '。' + conflict.map(([i]) => travel(b, i, b.palaces[i].fly[3])).join('、'),
      'E139–142',
      { conflict },
      'exclude',
    )
  if (entered && good === deposit && self(b, good).some((e) => e.k === 3))
    add(
      'lu.same',
      'natal',
      important,
      '雙祿同宮也有自化忌',
      '雙祿聚在一起，同一宮又有自化忌。書中把這一組看作有重新累積的能力，過程仍有起落。',
      pairProof + '，' + travel(b, good, b.palaces[good].fly[3]),
      'E138',
      { r: rg },
    )
  if (j.star === '太陽' && role(j.pos) === 9 && branches[j.pos] === '亥' && !self(b, j.pos).length)
    add(
      'home.save',
      'natal',
      [3, 5],
      '在家用上特別節省',
      '書中這一例為人和氣，在花用上很節儉。田宅沒有自化時，原書也把願意將資源留在家中和實際擁有的多寡分開看。',
      note(b, j) + '，田宅宮無自化。',
      'A125',
      { r: 9 },
    )
  const rev = reverse(b)
  const variant = alternative(b, rev)
  if (variant) {
    const [ref, head, text] = variant
    add(
      'reverse.disputed',
      'natal',
      [],
      head,
      text,
      note(b, j) + '。' + rev.blocked.join('、'),
      ref,
      rev,
      'conditional',
    )
  }
  if (rev.direct) {
    const { from, target } = rev
    const p = role(from),
      proof = note(b, j) + '，' + travel(b, from, b.palaces[from].fly[3])
    if (!rev.ok)
      add(
        'reverse.block',
        'natal',
        important,
        '不成立的逆水忌',
        '雖有化忌回到生年忌所在位置，仍有條件未通過，不能套用逆水忌。',
        proof +
          '。排除原因為' +
          rev.blocked.join('、') +
          (result.find((r) => r.id === 'reverse.disputed')
            ? '。同書有不同說法。' + result.find((r) => r.id === 'reverse.disputed').text
            : ''),
        'D144–156',
        rev,
        'exclude',
      )
    else {
      const meaning = [
        '在命宮，書中同時列出堅持己見的一面。',
        '重點在手足一方，不能直接解釋成自己的收入。',
        '著力點在伴侶，兩人的分工需要分開來看。',
        '重點在子女或晚輩一方。',
        '在財帛宮，主題在資源的回收。',
        '屬於疾厄宮的特殊用法。',
        '在外發展的條件比原地等待重要。',
        '落在朋友的一側，要區分對方得到的好處和自己的付出。',
        '在官祿宮，書中特別重視工作與事業的發展。',
        '在田宅宮，著重家庭資源與累積。',
        '在福德宮，要合看個人生活方式。',
        '落在長輩的一側，不能直接套用財帛宮的說法。',
      ][p]
      add(
        'reverse.valid',
        'natal',
        important,
        full(p) + '逆水忌',
        meaning + reverseDetail(b, p),
        proof + '。生年忌未見同宮吉化、祿存或自化，對宮單射忌。',
        'D144–156',
        { ...rev, role: p },
      )
      if (rev.leak)
        add(
          'reverse.leak',
          'natal',
          important,
          '逆水之後又有自化忌',
          '發出忌的宮位沒有主星，借對宮的星重新看，又形成自化忌。書中將先有回收、隨後流出分開論。',
          proof + '，' + say(from) + '借入後自化忌',
          'D145–146',
          { p },
        )
      if (p === 5)
        add(
          rev.leak || self(b, from).some((e) => e.k === 3) ? 'reverse.health.fail' : 'reverse.health',
          'natal',
          [6],
          '健康忌的辨別',
          '僅作書中術語的結構核對。',
          proof,
          'D145、152',
          rev,
        )
    }
  }
  const tri = natal.fly.slice(0, 3).map((e) => role(e.pos))
  const strict = tri.every((r) => core.includes(r))
  const loose = tri.filter((r) => r === 6).length === 1 && tri.every((r) => [...core, 6].includes(r))
  const triProof = natal.fly.map((e) => note(b, e)).join('、')
  if (strict || loose) {
    for (const r of core)
      if (ji(natal, r).pos === good)
        add(
          'trio.natalBlock',
          'natal',
          important,
          '三奇遇本命忌入祿',
          '命、財、官的宮干又把化忌送到生年祿的位置，書中提醒三奇的條件在這裡受到牽制。',
          triProof + '。' + travel(b, at(natal, r), ji(natal, r)),
          'E146',
          { r },
          'exclude',
        )
    add(
      strict ? 'trio.true' : 'trio.wide',
      'natal',
      important,
      strict ? '三奇嘉會' : '三奇嘉會的寬取法',
      strict
        ? '生年祿、權、科都在命、財、官三方。仍要分開看前幾個大限是否受到化忌干擾。'
        : '有一項在遷移宮，其餘在命、財、官。書中另外列出這種較寬的看法。',
      triProof,
      'E145–147',
      { tri },
    )
    if ([0, 5].includes(role(j.opp)))
      add(
        'trio.clash',
        'natal',
        important,
        '三奇遇忌沖命或疾厄',
        '三項助力之外，生年忌也沖到自己的核心位置，不能只看三奇便推斷一路順利。',
        triProof + '，忌沖' + say(j.opp),
        'E146–147',
        { hit: role(j.opp) },
        'exclude',
      )
    if (rev.ok || reservoirs(b).some((x) => x.rank === 1))
      add(
        'trio.reserve',
        'natal',
        important,
        '三奇另見回收條件',
        '三奇與' + (rev.ok ? '逆水忌' : '入庫忌') + '同時成立。書中另看能否在相應大限發揮。',
        triProof + '，' + (rev.ok ? say(rev.from) + '逆水忌' : '財田入庫'),
        'E145–146',
        { reverse: rev.ok },
      )
  }
  for (const obj of reservoirs(b)) {
    const { target, starPos, rank, store, borrowed, reasons, role: r } = obj
    const why =
      note(b, j) +
      (borrowed ? '，借入空宮' + say(target) + '，改用' + b.palaces[target].stem + '干檢查自化' : '')
    if (!rank) {
      if (store && reasons.length && [...own].includes(r))
        add(
          'vault.block',
          'natal',
          important,
          '入庫忌的例外',
          '落在四庫地，仍缺少清純入庫的條件。',
          why + '，' + reasons.join('、'),
          'D156–160',
          obj,
          'exclude',
        )
      continue
    }
    add(
      'vault.' + rank,
      'natal',
      important,
      ['', '標準入庫忌', '命官入庫忌', '二流入庫忌'][rank],
      [
        '',
        '生年忌在財帛或田宅的四庫地。能否發揮留存作用，要接著看大限的命、財、官。',
        '生年忌落在命或官的四庫地，原書另外檢查大限同宮化忌，與財田的判斷不同。',
        '生年忌在財帛或田宅，沒有自化，但地支不在辰戌丑未。書中把這一類和標準入庫分開。',
      ][rank].replace('生年忌', borrowed ? '從' + say(starPos) + '借看的生年忌' : '生年忌'),
      why + '，未見自化、祿存及生年祿權科。',
      'D156–160',
      obj,
    )
    if (rank !== 1 || !d) continue
    if (b.palaces[starPos].main.length === 2)
      add(
        'vault.two',
        'natal',
        important,
        '兩顆主星共同入庫',
        '原書提醒，留住資源的條件和另一端的牽掛可以同時存在。兩顆主星若分別被接連兩限引動，需要逐限查看。',
        why + '，' + b.palaces[starPos].main.join('、') + '同宮。',
        'D157–158',
        { borrowed },
      )
    const hits = [...core, 6].filter((k) => [starPos, target].includes(ji(d, k).pos))
    if (hits.includes(0)) {
      const next = b.palaces.find((p) => p.range[0] === d.range[0] + 10)
      if (next && [starPos, target].includes(next.fly[3].pos))
        add(
          'vault.repeat',
          'decade',
          important,
          '前後兩個大限連續引動',
          '這一限和緊接著的下一限，命宮化忌都進入同一庫位。原書把它當作連續兩段累積條件，仍要分開看年齡和生活狀況。',
          travel(b, d.pos, d.fly[3]) + '，下一限' + travel(b, next.pos, next.fly[3]) + '。' + why,
          'D157–158',
          { stems: d.stem + next.stem, stars: [d.fly[3].star, next.fly[3].star] },
        )
    }
    for (const k of hits) {
      const index = (d.range[0] - Math.min(...b.palaces.map((p) => p.range[0]))) / 10 + 1
      const edge = ji(d, k)
      const caveat =
        index <= 2
          ? '前兩個大限有在學的可能，書中另看能否實際運用。'
          : index === 3
            ? '第三大限還需考慮經驗是否充足。'
            : '仍要配合實際工作條件。'
      add(
        k === 6 ? 'vault.away' : 'vault.open',
        'decade',
        important,
        k === 6 ? '走動時才有開庫條件' : '大限' + full(k) + '引動入庫忌',
        k === 6
          ? '大遷的化忌入庫，原書另有往外活動才能發揮的條件。'
          : (borrowed && edge.pos === starPos
              ? '這一步大限化忌到原星所在宮，借照引動庫位。'
              : '這一步大限的化忌直接飛入庫位。') + caveat,
        '大限' +
          full(k) +
          '（' +
          source(d, k).label +
          '）' +
          note(b, edge) +
          (borrowed && edge.pos === starPos ? '，借至' + say(target) : ''),
        'D156–158',
        { k, index, target, borrowed, star: edge.star },
      )
    }
  }
  const count = activity(b)
  const positions = count.map((m) => branches[m.pos])
  const proof = count
    .map((m) => branches[m.pos] + m.events.map((e) => e.star + e.mechanism + e.mark).join('、'))
    .join('，')
  if (overActivityThreshold(count))
    add(
      'busy',
      'natal',
      [0, 2],
      '日程容易有許多變化',
      '自化或射出忌超過六宮。原書把這和難以維持固定作息的工作型態連在一起。重疊在同一宮只算一次。',
      proof,
      'D140–141',
      { positions, count: count.length },
    )
  for (const p of b.palaces) {
    const i = p.pos,
      r = p.role
    const sy = extended(b, p.fly).filter((e) => e.pos === i)
    const luck = effects(b, i)
    if (luck.some((e) => e.k === 3) && sy.some((e) => e.k === 3))
      add(
        'twice',
        'natal',
        [0],
        full(r) + '生年忌又自化忌',
        '原有牽掛和外在的反覆表現同時存在。書中特別指出，兩者疊在一起的解讀不能直接當作兩個獨立事件。',
        note(b, j) + '，' + travel(b, i, p.fly[3]),
        'D120–121',
        { r },
      )
    if (
      j.pos === i &&
      b.stars.祿存 === i &&
      b.stars.擎羊 !== b.stars.陀羅 &&
      [b.stars.擎羊, b.stars.陀羅].every((x) => [mod(i + 1), mod(i - 1)].includes(x))
    )
      add(
        'sandwich',
        'natal',
        [0, 3],
        full(r) + '羊陀夾忌',
        '擎羊、陀羅夾住祿存，生年忌又在中間。書中提醒可能在過度投入與難以投入之間擺盪。',
        note(b, j) + '，祿存同宮，擎羊陀羅在兩旁。',
        'D160–161',
        { r, star: j.star },
      )
    if (moving.includes(p.branch) && (j.pos === i || sy.some((e) => e.k === 3))) {
      const repeated = sy.filter((e) => e.k === 3).map((e) => e.star)
      if (d) {
        const k = roleOf(d, i)
        const desc = [
          '自己的計畫常需分頭處理',
          '與手足合作要先談好責任分配',
          '伴侶之間適合保留各自的空間',
          '和晚輩商量時留給對方選擇',
          '有多種收入或支出要整理',
          '給自己留一點休息空間',
          '出門常要兼顧好幾個地方',
          '和朋友合作要分清彼此的責任',
          '可能同時接下不同的任務',
          '家人有不同的安排要協調',
          '休息時仍會掛念別的事',
          '和長輩相處要先聽彼此的需求',
        ][k]
        add(
          'horse.overlay',
          'decade',
          [0, k === 2 ? 4 : k === 4 ? 3 : k === 8 ? 2 : 5],
          '這十年的' + domains[k] + '課題',
          desc + '。本命拆馬忌的位置固定，這一限換成大限' + full(k) + '來看。',
          say(i) +
            '疊大限' +
            full(k) +
            '，' +
            [j.pos === i ? j.star + '生年忌' : '', ...repeated.map((v) => v + '自化忌')]
              .filter(Boolean)
              .join('、'),
          'D162–163',
          { r, k, repeated, branch: p.branch },
        )
      }
      const line = [0, 8].includes(r)
        ? '同時要推進的事較多，把分散的工作整合為一個方向是重點。'
        : r === 4
          ? '容易有多種收支管道，宜放在一起檢視。'
          : r === 5
            ? '想法容易分散，整理優先順序是重點。'
            : family.includes(r)
              ? '相處上要給彼此空間，尤其留意因過度介入而疏遠。'
              : '這個面向容易出現分散、調整或距離的課題。'
      add(
        'horse.fixed',
        'natal',
        [0, r === 4 ? 3 : r === 2 ? 4 : r === 5 ? 6 : r === 8 ? 2 : 5],
        full(r) + '的拆馬忌',
        line,
        say(i) +
          '在四馬地，' +
          [j.pos === i ? '生年忌' : '', sy.some((e) => e.k === 3) ? '自化忌' : ''].filter(Boolean).join('、'),
        'D162–165',
        { r, pos: i },
      )
    }
  }
  if (b.palaces[j.pos].fly[3].pos === j.opp)
    add(
      'entangle.birth',
      'natal',
      [0],
      '兩個面向難以取捨',
      '生年忌所在宮位又把忌送到對宮。原書形容這種狀況像對兩邊都還有牽掛。',
      note(b, j) + '，' + travel(b, j.pos, b.palaces[j.pos].fly[3]),
      'D182',
      { r: role(j.pos) },
    )
  for (let i = 0; i < 12; i++)
    for (let l = i + 1; l < 12; l++) {
      const first = b.palaces[i].fly[3],
        other = b.palaces[l].fly[3]
      if (first.pos === l && other.pos === i && i !== natal.pos && l !== natal.pos)
        add(
          'loop.pair',
          'natal',
          [0],
          '循環忌的兩個位置',
          domains[role(i)] +
            '和' +
            domains[role(l)] +
            '互相牽動。原書以互有回應來形容，可以先留意自己如何回應對方。',
          travel(b, i, first) + '，' + travel(b, l, other),
          'D184',
          { i, l },
        )
    }
  const direct = natal.pos,
    out = opposite(direct)
  const onAxis = (star, i) => b.stars[star] === i || b.stars[star] === opposite(i)
  const together = (i, ...names) => names.every((name) => b.stars[name] === i)
  const tm = b.stars.天同
  if (
    '寅申'.includes(branches[tm]) &&
    onAxis('天同', direct) &&
    together(tm, '天同', '天梁') &&
    (direct === tm || !mainOf(b, direct))
  ) {
    const proof =
      '天同、天梁在' +
      say(tm) +
      (tm === direct ? '坐命' : '，從對宮照命') +
      '。' +
      [2, 8].map((r) => say(at(natal, r)) + source(natal, r).main.join('、')).join('，')
    add(
      'pair.companion',
      'natal',
      [0, 4, 5],
      '答應朋友容易，對伴侶卻有自己的標準',
      '人情上的請託常會先答應。回到親近的關係，反而可能堅持某件事應該怎麼做。可以留意自己對伴侶的要求，是否也願意讓對方一起討論。',
      proof,
      'C264–266',
      { branch: branches[tm], borrowed: tm !== direct },
    )
    if (
      d &&
      d.fly[3].star === '文曲' &&
      ji(d, 2).star === '巨門' &&
      [d.fly[3], ji(d, 2)].every((e) => e.opp === at(natal, 2))
    )
      add(
        'pair.voice',
        'decade',
        [4],
        '兩人都需要把話說完',
        '文曲和巨門的兩條化忌同時沖到夫妻宮。書中用一起唱歌的例子說明，兩個人都能表達、也願意聽對方，才是關鍵。',
        travel(b, d.pos, d.fly[3]) + '，' + travel(b, at(d, 2), ji(d, 2)) + '，同沖本命夫妻。',
        'C265–266',
        { stars: ['文曲', '巨門'] },
      )
  }
  const sun = b.stars.太陽,
    door = b.stars.巨門
  if (onAxis('太陽', direct) && opposite(sun) === door && '巳亥'.includes(branches[sun])) {
    const bright = branches[sun] === '巳'
    const hasJi = [sun, door].includes(j.pos)
    if (!bright || !hasJi)
      add(
        bright ? 'pair.light' : 'pair.shade',
        'natal',
        [0, 4, 5],
        bright ? '明暗各得其所' : '明暗反背',
        bright
          ? '書中把太陽在巳、巨門在亥且不帶生年忌，視作公開表達和私下思考各有所長。'
          : '太陽在亥、巨門在巳，表達時容易出現理解落差。' +
              (hasJi ? '同一條線又有生年忌，書中更重視口舌爭議。' : '即使沒有生年忌，也要留意口舌爭議。'),
        '太陽在' + say(sun) + '，巨門在' + say(door) + '，' + note(b, j),
        'C376',
        { hasJi },
      )
  }
  if (onAxis('天同', direct) && '巳亥'.includes(branches[tm]) && b.stars.天梁 === opposite(tm))
    add(
      'pair.distant',
      'natal',
      [0, 4],
      '同梁分在兩地',
      '天同和天梁分居命宮與遷移。書中談到感情裡的浪漫與多情，也提醒讀者對不同性別採用相同標準。',
      '天同在' + say(tm) + '，天梁在' + say(opposite(tm)),
      'C267',
    )
  if (b.stars.廉貞 === out && b.stars.貪狼 === out && !mainOf(b, direct) && ji(natal, 5).opp === direct)
    add(
      'pair.direct',
      'natal',
      [0, 5],
      '想法容易直接說出口',
      '疾厄宮的忌沖空命宮，借對宮後作入命看。書中以說話直率來說明，並和心裡有想法卻不急著說的情形分開。',
      travel(b, at(natal, 5), ji(natal, 5)) + '，廉貞貪狼照空命宮。',
      'C295',
    )
  if (moving.includes(branches[j.pos]) && (!mainOf(b, j.pos) || !mainOf(b, j.opp)))
    add(
      'horse.borrow',
      'natal',
      [0],
      '拆馬忌也牽動對宮',
      '命盤一側是空宮，原書在此例把兩端合看。多頭進行的事要一起安排，才不會分散心力。',
      note(b, j) + '，' + say(j.opp) + '與之相對，兩端有空宮。',
      'D165',
      { r: role(j.pos), other: role(j.opp) },
    )

  const x = b.palaces[direct],
    z = b.palaces[out]
  const outgoing = x.fly.filter((e) => e.pos === out),
    back = z.fly.filter((e) => e.pos === direct)
  for (const [k, l, desc] of [
    [0, 3, '興致來時想出門，但辦完事又急著回到熟悉的環境。'],
    [3, 3, '在家容易想往外走，到了外面又掛念家裡，兩邊都不容易久待。'],
    [3, 0, '在家想往外走，到了外面又可能覺得少了些樂趣。'],
  ]) {
    if (outgoing.some((e) => e.k === k) && back.some((e) => e.k === l))
      add(
        'move.' + k + l,
        'natal',
        [0, 5],
        '出門與回家的心情',
        desc,
        travel(b, direct, x.fly[k]) + '，' + travel(b, out, z.fly[l]),
        'D141–142',
        { k, l },
      )
  }
  const child = at(natal, 3),
    home = at(natal, 9)
  const reach = (e, i) => e.pos === i || (e.opp === i && (!mainOf(b, i) || !mainOf(b, e.pos)))
  if (x.fly[3].pos === out && reach(z.fly[3], child) && reach(b.palaces[child].fly[3], out))
    add(
      'move.chain',
      'natal',
      [0, 5],
      '在不同地方來回走動',
      '命宮向外化忌，遷移與子女兩宮再互相牽動。原書在這裡用子女宮看外出的另一個去處，形容到了某處還想再換地方。',
      [direct, out, child].map((i) => travel(b, i, b.palaces[i].fly[3])).join('，') +
        '。空宮借對宮後再查遷移與子女。',
      'D142',
      { branches: [direct, out, child, out].map((i) => branches[i]).join('') },
    )
  if (b.palaces[child].fly[3].pos === home && b.palaces[home].fly[3].pos === child)
    add(
      'move.family',
      'natal',
      [5],
      '家庭安排與外出互相牽動',
      '書中以田宅代表家中、子女代表在外。這條線互相化忌時，兩頭的安排都可能臨時變動。',
      travel(b, child, b.palaces[child].fly[3]) + '，' + travel(b, home, b.palaces[home].fly[3]),
      'D142',
    )
  const travelStar = source(natal, 6).fly[1]
  if (travelStar.pos === at(natal, 11))
    add(
      'study.natal',
      'natal',
      [1],
      '外出求學與師長相連',
      '遷移宮化權到代表文書與師長的父母宮。原書把這點放在異地求學的案例裡，還要對照大限。',
      travel(b, out, travelStar),
      'E121',
      { star: travelStar.star },
    )
  const kill = b.palaces[b.stars.七殺]
  for (const e of kill.fly.slice(0, 3)) {
    const r = role(e.pos),
      career = [0, 8].includes(r)
    if (!career && (![4, 9].includes(r) || e.k === 1)) continue
    const label = career ? '工作' : '資源累積'
    add(
      'seven.' + e.k,
      'natal',
      [0, career ? 2 : 3],
      '七殺所在宮位牽動' + label,
      '從七殺坐宮的天干起算，' +
        label +
        '方面' +
        (e.k === 2 ? '偏向小幅進展。' : '較可能出現一段集中的變化。') +
        '還要看何時走到對應宮位。',
      '七殺在' + kill.label + '，' + travel(b, kill.pos, e),
      'E147–148',
      { r, star: e.star },
    )
    if (
      d &&
      e.k === 0 &&
      r === 9 &&
      d.pos === e.pos &&
      [good, deposit].every((i) => i === e.pos || i === e.opp)
    )
      add(
        'seven.both',
        'decade',
        [0, 3],
        '大限走到田宅，三項條件重合',
        '原書將田宅同坐或對照的兩祿、七殺所在宮飛來的祿，以及大限命宮走到這裡合看。這十年較值得留意長期累積的機會。',
        pairProof + '，七殺在' + kill.label + '，' + travel(b, kill.pos, e) + '，大限命宮在本田。',
        'E147–148',
        { r, star: e.star },
      )
  }
  for (const r of family) {
    const other = at(natal, r),
      reply = b.palaces[other]
    for (const [k, h] of [
      [0, 3],
      [3, 0],
      [3, 3],
    ]) {
      if (x.fly[k].pos !== other || reply.fly[h].pos !== direct) continue
      add(
        k === h ? 'loop' : 'friction.' + k + h,
        'natal',
        [0, r === 2 ? 4 : 5],
        full(r) + (k === h ? '與命宮互化忌' : '與命宮的禮尚往來'),
        k === h
          ? '彼此都很掛心，也都可能想介入對方的決定。書中稱作循環忌，互相回應的方式會影響結果。'
          : k === 0
            ? '自己想關心對方，收到的回應卻可能像管束。這種不平衡在書中稱為是非忌。'
            : '對方本意是關心，你卻可能因操心而管得多。書中把這種往來的不平衡稱為是非忌。',
        travel(b, direct, x.fly[k]) + '，' + travel(b, other, reply.fly[h]),
        'D183–184',
        { r, k, h },
      )
    }
  }
  for (const e of horsePaths(b)) {
    if (![0, 3].includes(e.k)) continue
    add(
      'jump.' + (e.step > 0 ? 'forward' : 'back') + e.k,
      'natal',
      [0],
      (e.step > 0 ? '進馬' : '退馬') + marks[e.k] + '的連動',
      '前兩宮同干，後一宮有相同的自化。向原方向隔一宮再看，觀察' +
        domains[role(e.path.at(-1))] +
        '如何受到連動。',
      e.path.map(say).join(' → ') + '，' + marks[e.k] + '沿同方向連動。',
      'D169–173',
      e,
    )
  }
  compound(c, add)
  support(c, add)
  letters(c, add)
  outward(c, add)
  conditions(c, add)
  ordered(c, add)
  relations(c, add)
  if (d) withPeriods(c, result, add)
  return result.concat(reasoning.rows)
}
function withPeriods(c, result, add) {
  const { b, decade: d, year: y } = c
  const n = b.natal,
    role = (i) => roleOf(n, i),
    pos = (r) => at(d, r)
  const ds = (r) => b.palaces[pos(r)]
  const jp = (r) => ds(r).fly[3]
  const route = (r, e) =>
    '大限' +
    full(r) +
    '（' +
    ds(r).label +
    '）' +
    e.star +
    (e.via ? '隨' + e.via : '') +
    '化' +
    e.mark +
    '入本命盤的' +
    palace(b, e.pos) +
    (e.k === 3 ? '，沖本命盤的' : '，照本命盤的') +
    full(role(e.opp))
  const focus = [0, 2, 3]
  const j = n.fly[3],
    lc = b.stars.祿存
  const multi = []
  const step = b.palaces.filter((p) => p.range[0] <= d.range[0]).length
  if (
    step === 2 &&
    ((j.star === '文昌' && j.pos === d.pos) || (d.fly[3].star === '文昌' && d.fly[3].pos === d.pos))
  )
    add(
      'study.focus',
      'decade',
      [1],
      '想讀書，卻一直被打斷',
      '文昌化忌在第二大限，書裡另有想讀、也讀得好，卻受環境打斷的例子。先看看有沒有連續而安靜的準備時間。',
      note(b, j.star === '文昌' && j.pos === d.pos ? j : d.fly[3]) + '，正逢第二大限。',
      'A115',
      { step },
    )
  const hook = mod([10, 7, 4, 1][mod(y.pos + 2) % 4] + 1)
  const letters = ['文昌', '文曲'].filter((star) => b.stars[star] === hook)
  if (letters.length && [n.pos, b.bodyPos, at(n, 8)].includes(hook))
    add(
      'study.saddle',
      'year',
      [1],
      '今年有利於展現文才',
      '攀鞍和文星同宮，又落在命、身或官祿。書中視為應試和文章表現的助力。',
      '流年攀鞍與' +
        letters.join('、') +
        '同在' +
        palace(b, hook) +
        (hook === b.bodyPos ? '，也是身宮。' : '。'),
      'A130–132',
      { hook, letters },
    )
  if (y.chang === b.bodyPos && ![n.pos, pos(0), at(n, 8), pos(8)].includes(y.chang))
    add(
      'study.body',
      'year',
      [1],
      '把握書面表達的機會',
      '流年文昌進入身宮，書中將這個位置列作考試與升遷的助力。',
      '流昌在' + branches[y.chang] + '，與本命身宮重合。',
      'A132',
      { pos: y.chang },
    )

  const away = ds(6).fly,
    teacher = ds(11).fly
  if (
    [0, 6].includes(role(away[2].pos)) &&
    [2, 8].includes(roleOf(d, away[2].pos)) &&
    away[1].pos === pos(11) &&
    teacher[1].pos === pos(6)
  )
    add(
      'study.link',
      'decade',
      [1],
      '異地求學的三個條件相連',
      '遷移宮牽動課業表現，還和代表文書的父母宮互相化權。書中用這一組合看外出進修，可以一併考慮外地學校的申請和文件準備。',
      [route(6, away[2]), route(6, away[1]), route(11, teacher[1])].join('。'),
      'E121',
      { stars: [away[2].star, away[1].star, teacher[1].star] },
    )
  const weight = [11, 8, 2, 5]
  for (const r of core) {
    const [lu, , ke, ji] = ds(r).fly
    for (const e of [lu, ds(r).fly[1], ke, ji]) {
      const hit = [n, d, y].map((l, i) => ({ i, r: roleOf(l, e.pos) })).filter((f) => weight.includes(f.r))
      if (!hit.length) continue
      const h = hit[0]
      const layers = ['本命', '大限', '流年']
      add(
        'work.lines',
        h.i === 2 ? 'year' : 'decade',
        [2, 3],
        full(r) + '的' + e.mark + '落在' + layers[h.i] + full(h.r),
        '原書把本命、大限、流年的落點依序比較，同一層再依父母、官祿、夫妻、疾厄排列。這裡先看' +
          domains[h.r] +
          '帶來的' +
          (e.k === 3 ? '負擔。' : '支持。'),
        route(r, e) + '，' + hit.map((v) => layers[v.i] + full(v.r)).join('、'),
        'E150',
        { r, k: e.k, hit, rank: 4 * h.i + weight.indexOf(h.r) },
      )
    }
    if (r === 4)
      for (const [i, k] of [
        [n, d],
        [d, n],
      ])
        if (roleOf(i, lu.pos) === 11 && roleOf(k, ji.pos) === 11)
          add(
            'salary.balance',
            'decade',
            [2, 3],
            '比較收入與負擔的落點',
            '同樣牽動父母宮，書中把本命的影響看得比大限重。這一組合是' +
              (i === n ? '助力較大，負擔較小。' : '負擔較大，助力較小。'),
            route(4, lu) + '，' + route(4, ji),
            'E150',
            { gain: i === n },
          )
  }
  if (
    [5, 11].includes(role(d.fly[0].pos)) &&
    [2, 8].includes(roleOf(d, d.fly[0].pos)) &&
    roleOf(d, ds(4).fly[2].pos) === 11 &&
    [5, 11].includes(role(jp(4).pos)) &&
    jp(8).pos === lc &&
    role(lc) === 0
  )
    add(
      'salary.case',
      'decade',
      [0, 2, 3],
      '受僱和自行經營有不同的表現',
      '受僱時，待遇與上級賞識是助力。自行經營時，收入和支出可能大起大落。書中把差異歸在兩處，一是財帛雖有化科，也同時化忌，二是官祿的忌又進了命宮。' +
        (d.fly[3].pos === d.pos ? '大限命宮本身也有自化忌，書例仍保留受僱的正面判斷。' : ''),
      [route(0, d.fly[0]), route(4, ds(4).fly[2]), route(4, jp(4)), route(8, jp(8))].join('。'),
      'E151',
      { employment: true, volatile: true, self: d.fly[3].pos === d.pos },
    )

  for (const r of core) {
    const error = jp(r)
    if ([4, 8].includes(role(d.pos)) && core.includes(role(error.opp)))
      multi.push({ src: r, dst: role(error.opp), pos: error.pos, star: error.star })
    if (error.pos === lc)
      add(
        'period.sandwich',
        'decade',
        focus,
        '大限引動羊陀夾忌',
        '祿存原本就由擎羊、陀羅夾著，這十年又有化忌進入。原書另查責任和資源會集中在哪個面向。',
        route(r, error) + '，忌入祿存。',
        'D160–161',
        { src: r, dst: role(lc) },
      )
  }
  for (const r of own) {
    const track = ds(r)
      .fly.slice(0, 3)
      .filter((e) => own.includes(role(e.pos)))
    if (track.length) {
      const seen = track.filter((e) => own.includes(roleOf(y, e.opp)))
      if (seen.length)
        add(
          'period.core',
          'year',
          focus,
          '十年的累積和今年的發揮',
          '大限的助力回到本命的命、財、官或田宅，今年又照到相應的生活領域。書中將留在手上的成果與短期機會分開觀察。',
          seen.map((e) => route(r, e) + '，照流年' + full(roleOf(y, e.opp))).join('。'),
          'E148–149',
          { r, entries: seen.map((e) => [e.k, role(e.pos), roleOf(y, e.opp)]) },
        )
    }
  }
  if (multi.length) {
    add(
      'bow',
      'decade',
      focus,
      multi.length + ' 條反弓忌',
      '大限命宮在本命' +
        full(role(d.pos)) +
        '，大限命、財、官的化忌又沖到本命三方。書中著重工作與資源互相牽動。' +
        (multi.length > 1 ? '這裡有多條路徑，不能只看其中一項。' : ''),
      multi.map((a) => route(a.src, jp(a.src))).join('。'),
      'D167–169',
      { rays: multi },
    )
    const hit = multi.filter((a) => a.pos === y.pos)
    if (hit.length)
      add(
        'bow.year',
        'year',
        focus,
        '本年走到反弓忌的落點',
        '流年命宮到了大限化忌落入的一端。原書在這個命例以坐忌的一端取年。',
        hit.map((a) => route(a.src, jp(a.src)) + '，流年命宮在' + branches[y.pos]).join('。'),
        'D169',
        { hit },
      )
  }
  const a = jp(4),
    z = ds(4).fly[2],
    u = d.fly[0]
  if ([5, 11].includes(role(u.pos)) && [2, 8].includes(roleOf(d, u.pos)))
    add(
      'salary.double',
      'decade',
      [2, 3],
      '工作中的肯定與待遇',
      '大限化祿同時落在本命父疾和大限夫官兩條線。書中的受僱命例把這組合連到待遇與上級賞識。',
      route(0, u) + '，疊大限' + full(roleOf(d, u.pos)),
      'E150–151',
      { r: role(u.pos), d: roleOf(d, u.pos) },
    )
  if ([5, 11].includes(role(a.pos)) && roleOf(d, z.pos) === 11)
    add(
      'salary.mixed',
      'decade',
      [2, 3],
      '工作肯定與經營壓力並存',
      '大限財帛的化科與化忌同時存在。書例將受僱工作和自己承擔經營風險分開看，兩種情境的解讀不同。',
      route(4, z) + '，科入大父。' + route(4, a),
      'E150–151',
      { pos: a.pos },
    )
  if ([0, 4, 8].every((r) => [0, 4, 8].includes(role(n.fly[r / 4].pos)))) {
    for (const src of core)
      for (const e of extended(b, ds(src).fly).filter((e) => e.k === 3)) {
        const mark = n.fly.slice(0, 3).find((v) => v.pos === e.pos)
        if (mark)
          add(
            'trio.interrupted',
            'decade',
            focus,
            '三奇的助力受到干擾',
            '本來的生年' +
              mark.mark +
              '，這一步運又遇到' +
              e.star +
              '化忌。書中的例外提醒，不能只靠三奇判這十年。',
            route(src, e) + '，同宮有' + mark.star + '生年' + mark.mark,
            'E146–147',
            { src, star: e.star, mark: mark.mark },
            'exclude',
          )
      }
  }
  for (const p of b.palaces) {
    const r = roleOf(d, p.pos),
      e = p.fly[3]
    if (moving.includes(branches[e.pos]) && r !== roleOf(d, e.pos)) {
      const dest = roleOf(d, e.pos)
      const echo = e.pos === j.pos || self(b, e.pos).some((f) => f.k === 3)
      add(
        'horse.flow',
        'decade',
        r === 0 ? [0] : r === 4 ? [3] : r === 8 ? [2] : r === 2 ? [4] : [5],
        '大限' + full(r) + '牽動' + full(dest),
        '這十年，' +
          domains[r] +
          '和' +
          domains[dest] +
          '有連動，容易需要分頭處理。' +
          (echo ? '落點本來已有生年忌或自化忌，原書把靜態與運限分開記為兩層。' : ''),
        route(r, e) + '，落大限' + full(dest) + '，地支屬四馬。',
        'D165–166',
        { src: r, dst: dest, echo },
      )
    }
    if (r === 4 && [5, 11, 2, 8].includes(role(p.fly[0].pos)))
      add(
        'work.salary',
        'decade',
        [2, 3],
        '大限收入的來源',
        '大限財帛的化祿進入與工作或機構相關的宮位，書中以此觀察職務帶來的收入。',
        route(r, p.fly[0]),
        'E150',
        { r, dst: role(p.fly[0].pos) },
      )
  }
  // 兩類分開驗，不能以單條大限忌沖直接推論。涉及生命的傳統術語僅列於研究稽核。
  const borrowedAt = (e, i) =>
    e.pos === i || (e.opp === i && !mainOf(b, i) && b.palaces[e.pos].main.length === 2)
  const severe1 = [0, 8].filter((r) => borrowedAt(j, at(n, r)) && borrowedAt(jp(r), at(n, r)))
  const severeRays = [0, 6, 8, 9].flatMap((r) =>
    extended(b, ds(r).fly)
      .filter(
        (e) =>
          e.k === 3 &&
          ([0, 8, 9].includes(role(e.opp)) ||
            ((e.pos === pos(r) || (!mainOf(b, e.opp) && b.palaces[e.pos].main.length === 2)) &&
              [0, 8, 9].includes(role(e.pos)))),
      )
      .map((e) => ({ r, e })),
  )
  const primary = severeRays.filter((a) => !a.e.via)
  const additional = severeRays.filter((a) => a.e.via)
  const severe2 = [...new Set(primary.map((a) => a.r))]
  if (additional.length)
    add(
      'severe.follow',
      'decade',
      [],
      '額外隨化',
      '另列昌曲引動的忌，不併入一般兩路的計數。',
      additional.map((a) => route(a.r, a.e)).join('。'),
      'D178',
      { sources: additional.map((a) => a.r) },
    )
  if (severeRays.length >= 5)
    add(
      'severe.five',
      'decade',
      [],
      '滿貫的五條路徑',
      '自沖與隨化在此例分列。',
      severeRays.map((a) => route(a.r, a.e)).join('。'),
      'D178',
      { stars: severeRays.map((a) => a.e.star) },
    )

  if (severe1.length)
    add(
      'severe.return',
      'decade',
      [],
      '第一類絕命忌',
      '只核對原書格局，不用於預測疾病或死亡。',
      severe1.map((r) => route(r, jp(r)) + (jp(r).pos !== at(n, r) ? '，借星入對宮。' : '')).join('。'),
      'D174',
      { sources: severe1 },
    )
  if (severe2.length >= 2)
    add(
      'severe.cross',
      'decade',
      [],
      '第二類絕命忌',
      '只核對兩條以上的來源及受沖位置。',
      primary
        .map(
          (a) =>
            route(a.r, a.e) +
            (a.e.pos === pos(a.r)
              ? '，本宮自沖'
              : ![0, 8, 9].includes(role(a.e.opp))
                ? '，對宮借入後回沖'
                : ''),
        )
        .join('。'),
      'D174–181',
      { sources: severe2 },
    )
  if (severe1.length || severe2.length >= 2)
    for (const r of new Set([...severe1, ...(severe2.length >= 2 ? severe2 : [])])) {
      const aids = [ds(r).fly[0], ds(r).fly[2]].filter((e) => [0, 5, 8, 9, 10].includes(role(e.pos)))
      for (const e of [ds(r).fly[0], ds(r).fly[2]])
        if (borrowedAt(e, at(n, 5)) && role(e.pos) === 11) {
          const again = b.palaces[at(n, 5)]
          if (again.stem === ds(r).stem)
            add(
              'severe.recheck',
              'decade',
              [],
              '借入後同干再化',
              '先借星至疾厄，再按該宮天干重查，不能停在第一次。',
              route(r, e) + '，借至' + again.label + '，再化' + again.fly[3].star + '忌。',
              'D175',
              { r, k: e.k },
            )
        }
      if (aids.length)
        add(
          'severe.relief',
          'decade',
          [],
          '同源的祿科條件',
          '按同一宮干找祿或科，財帛不列入。',
          aids.map((e) => route(r, e)).join('。'),
          'D174',
          { r },
        )
    }
  for (const [g, h] of [
    [n, d],
    [n, y],
    [d, y],
  ])
    if (opposite(g.fly[3].pos) === h.fly[3].pos)
      add(
        'entangle',
        h === y ? 'year' : 'decade',
        [0],
        '兩個方向都放不下',
        '兩層化忌落在同一條軸線的兩端。書中稱「糾纏忌」，可以先找出是哪兩件事讓你難以取捨。',
        g.name + note(b, g.fly[3]) + '，' + h.name + note(b, h.fly[3]),
        'D182–183',
        { source: g.name, dest: h.name },
      )
  if (d.fly[3].opp === y.fly[3].pos && [2, 8].includes(roleOf(d, y.fly[3].pos))) {
    const fortune = b.palaces[at(n, 10)],
      same = fortune.stem === y.stem && fortune.pos === at(y, 6)
    add(
      'entangle.choice',
      'year',
      [2, 4],
      '工作或感情裡的兩難',
      '大限和流年的化忌分居夫妻、官祿兩端。書中形容這是想放手又捨不得的情形。' +
        (same ? '本命福德又遇上同一個天干，外出時也容易掛心。' : ''),
      route(0, d.fly[3]) +
        '，流年' +
        note(b, y.fly[3]) +
        '，分居大限夫妻和官祿。' +
        (same ? '本福疊流遷，同干。' : ''),
      'D182–183',
      { same, work: roleOf(d, d.fly[3].pos), pair: roleOf(d, y.fly[3].pos) },
    )
  }
  const dep = role(n.fly[0].pos)
  const both = [dep, role(lc)].every((i) => core.includes(i))
  if (both)
    for (const p of [lc, n.fly[0].pos]) {
      if ([n.fly[0].pos, lc].includes(d.fly[3].pos) && d.pos === p && d.fly[3].pos !== p)
        add(
          'lu.dynamic',
          'decade',
          [3],
          '大限走到兩祿相破的位置',
          '生年祿與祿存的所在宮位被大限直接引動。書中先看靜態雙祿，再看十年中哪一宮成為發射端。',
          route(0, d.fly[3]),
          'E138–142',
          { p },
        )
    }
  return result
}
