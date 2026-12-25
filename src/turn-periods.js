import { at, roleOf, marks, full, domains, mod, branches, transform } from './chart.js'
import {
  emitFour,
  emission,
  layerOrder,
  overlays,
  place,
  owned,
  trio,
  layerName,
  localMarks,
} from './turns.js'
import { borrowing } from './borrow.js'
import { reading, turnLine } from './turn-readings.js'
const path = (edges) => edges.map((e) => e.path).join('。')
const has = (e, rs) => rs.includes(e.natal)
const home = (b, e) => place(b, b.natal, e.pos)
const same = (g, pos, r) => at(g, r) === pos
// C474–476。只在有體用連結或疊位時啟用宮位的第二個意思。
// 連結與重疊可並存，體的依據不是另一顆忌，也不把飛到對面算成實入。
export function workPartnership(c) {
  const { b, decade: d } = c
  const rays = d && emitFour(b, d, 0)
  if (!rays) return null
  const ji = rays[3]
  if (ji.natal !== 3 && ji.dst !== 3) return null
  const links = rays.slice(0, 3).filter((e) => e.natal === 8 || e.dst === 8)
  const overlap = []
  if (b.palaces[d.pos].role === 8) overlap.push('大限命宮疊本命官祿')
  if (same(b.natal, at(d, 3), 8)) overlap.push('大限子女疊本命官祿')
  if (!overlap.length && !links.length) return null
  return { ji, links, overlap }
}
// B169 印335。第三大限的六八重疊，同類指化別相同，未要求同一顆星。
export function weakened(c) {
  const { b, decade: d } = c,
    n = b.natal
  if (!d || d.range?.[0] !== b.palaces[n.pos].range?.[0] + 20) return []
  const birth = emitFour(b, n, 0, true)
  if (!birth) return []
  const pairs = [
    [5, 7],
    [7, 5],
  ]
  const matches = []
  for (const [nr, dr] of pairs) {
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
// B147 先看落點自化，再查對宮射忌及同時相遇的條件。B147 的歷驗不當作總分。
export function incoming(b, edge) {
  if (!edge || edge.k !== 3) return null
  const local = localMarks(b, edge.pos)
  const ray = emission(b, b.natal, edge.natalOpp, 3)
  if (!local || !ray) return null
  const against = ray.pos === edge.pos
  const hard = against || local.length === 0 || local.includes(3)
  const easing = local.filter((k) => k !== 3)
  return { local, against, hard, easing, conflict: hard && !!easing.length }
}
// E148–149 只把大限的同一條三吉從本命對到流年。不能用流年自己的四化替換。
export function returnsToBase(c, r) {
  const { b, decade: d, year: y } = c
  const rays = owned.includes(r) && d && emitFour(b, d, r)
  if (!rays) return []
  return rays
    .slice(0, 3)
    .filter((e) => owned.includes(e.natal))
    .map((e) => ({
      e,
      lit: y && owned.includes(roleOf(y, e.opp)) ? roleOf(y, e.opp) : null,
      cancelled: weakened(c).some((x) => x.original.k === e.k && x.original.pos === e.pos),
    }))
}
// B171 的遠行宮干法。按大對本、年對本或大、月對大或年。
// 原父疾星不能化祿忌才使用後備四正。空缺資料與無可化的坐星分開。
const luJiStars = new Set(Object.values(transform).flatMap((row) => [row[0], row[3]]))
export function journey(c, g) {
  const seq = layerOrder(c, g)
  if (!seq) return []
  const { b } = c,
    n = b.natal
  const pair = [5, 11],
    road = '寅申巳亥',
    four = '子午卯酉'
  const near = pair.map((r) => b.palaces[at(n, r)])
  const far = near.every((p) => road.includes(p.branch))
  const inactive = near.every((p) => p.main.length && ![...p.main, ...p.minor].some((s) => luJiStars.has(s)))
  const groups = g === n ? [n] : seq.slice(-3, -1)
  const results = []
  for (const r of [3, 6])
    for (const k of [3, 0]) {
      const e = emission(b, g, r, k)
      if (!e) continue
      const dst = groups.filter((group) => pair.includes(roleOf(group, e.pos)))
      const fallback = !dst.length && g !== n && inactive && [0, 3, 6, 9].includes(e.natal)
      const toHorse = road.includes(b.palaces[e.pos].branch)
      if (g === n ? !far || (!dst.length && !toHorse) : !dst.length && !fallback) continue
      const z = b.palaces[e.pos].branch,
        u = b.palaces[e.from].branch
      const style = !road.includes(z)
        ? null
        : four.includes(u)
          ? '突然'
          : '辰戌丑未'.includes(u)
            ? '計畫'
            : null
      results.push({
        e,
        dst: dst.length ? dst.map((h) => place(b, h, e.pos)) : [home(b, e) + '的四馬位'],
        fallback,
        style,
        road: road.includes(z),
        far,
      })
    }
  return results
}
// B147–148、156 與 C478 的時間尺度。把同一條射線逐層定位。
// 本命發射、太歲/月干、流年或流月宮干各有來源，不能拿前層直接當後層成立。
export function timelinePaths(c, g, r) {
  const seq = layerOrder(c, g)
  if (!seq || seq.length === 1) return []
  const first = seq.length === 4 ? 1 : 0
  const groups = seq.slice(first)
  const rays = emitFour(c.b, g, r)
  if (!rays) return []
  const clock = emission(c.b, g, 0, 3, true)
  const out = []
  for (const e of [...rays, ...(seq.length >= 3 && clock ? [clock] : [])]) {
    const cross = overlays(e, groups)
    out.push({ e, cross, upper: cross.slice(0, -1), now: cross.at(-1) })
  }
  return out
}
// C479–483，反弓先看哪一個宮受沖，再逐條保留另兩組關係。
// 反弓的兩個重疊觀點不是兩筆不同支出。
export function bentBow(c) {
  const { b, decade: d } = c
  if (!d || ![4, 8].includes(b.palaces[d.pos].role)) return []
  const hits = []
  for (const r of trio) {
    const e = emission(b, d, r, 3)
    if (!e || !trio.includes(e.natalOpp)) continue
    const issues = []
    if (e.natalOpp === 0) issues.push('本命命宮受沖，先看自己承受的壓力')
    if (e.natalOpp === 4) issues.push('本命財帛受沖，先看收支能否留有餘裕')
    if (e.natalOpp === 8) issues.push('本命官祿受沖，先看工作上的牽制')
    if (e.clash !== e.natalOpp) issues.push('同一條線也沖大限' + full(e.clash))
    hits.push({ e, issues })
  }
  return hits
}
// E225 同干只對寅卯與子丑的實際發射宮平行對位。
// 同一化星仍只有一個落點。這是同象，不是從受照端繼續轉化。
export function pairedStem(b, g, r, k) {
  const edge = emission(b, g, r, k)
  if (!edge || ![0, 1, 10, 11].includes(edge.from)) return null
  const other = edge.from < 2 ? edge.from + 10 : edge.from - 10
  if (b.palaces[other]?.stem !== edge.stem) return null
  const pair = emission(b, g, roleOf(g, other), k)
  return pair && pair.pos === edge.pos && pair.star === edge.star ? [edge, pair] : null
}
// D217–218 在大限命宮疊生忌、又從這裡沖破生祿時，分開原有壓力及對面的資源。
export function breakBenefit(c) {
  const { b, decade: d } = c
  const source = d && emission(b, d, 0, 3)
  const birth = emitFour(b, b.natal, 0, true)
  if (!source || !birth || birth[3].pos !== source.from || birth[0].pos !== source.opp) return null
  return { source, burden: birth[3], benefit: birth[0], returns: source.opp === source.from }
}
// B148。流年的宮干和當年天干有兩種時間含義，後者不能用前者代算。
export function annualOrigins(c) {
  const { b, year: y } = c
  if (!y || !layerOrder(c, y)) return []
  const prior = emitFour(b, y, 0),
    now = emitFour(b, y, 0, true)
  if (!prior || !now) return []
  return prior.map((edge, k) => ({ edge, now: now[k], same: edge.star === now[k].star }))
}
// B166 不是 E149 的「照」。只在流年命宮行到本命三合時取同一組大限三吉。
export function alignedTrio(c) {
  const { b, decade: d, year: y } = c
  if (!y || !layerOrder(c, y) || !trio.includes(roleOf(b.natal, y.pos))) return []
  return trio.flatMap((r) =>
    returnsToBase(c, r)
      .filter((v) => trio.includes(v.e.natal) && !v.cancelled)
      .map(({ e }) => ({ e, annualRole: roleOf(y, e.pos) })),
  )
}
// D166 第二類拆馬。本命宮職是連結，落點當期宮職是重疊。
// 大命發射才查限末，不套到其他發射宮。
export function movingHorse(c, r) {
  const { b, decade: d } = c
  const e = d && emission(b, d, r, 3)
  if (!e || !'寅申巳亥'.includes(branches[e.pos])) return null
  const left = d.range?.[1] - c.age
  return { e, late: r === 0 && left >= 0 && left < 3, link: e.natal, overlay: e.dst }
}
// D208。先核同一大財的祿和忌，再以兄友的忌入宮為新起點。只查書中指定的一次續查。
export function peerRelay(c) {
  const { b, decade: d } = c
  const cash = d && emitFour(b, d, 4)
  if (!cash || cash[3].natal !== 4 || !has(cash[0], [1, 7])) return null
  const peers = emitFour(b, b.natal, cash[0].natal)
  if (!peers) return null
  const next = peers[3]
  if (next.pos === cash[0].pos || next.pos === cash[0].from)
    return { cash, peers, last: [], stop: '回到已查過的宮位' }
  const last = emitFour(b, b.natal, next.natal)
  if (!last) return null
  return { cash, peers, last, stop: '已查到兄友忌入宮的四化' }
}
// B152 擇業的二轉條件。不套用到本命財帛，也不將收入解作保證。
export function vocation(c) {
  const { b, decade: d } = c
  const a = d && emission(b, d, 4, 0)
  if (!a || a.mode === '自化') return null
  const z = emission(b, d, a.dst, 3)
  return z ? [a, z] : null
}
// D210–211 書例的移居假設須知道地點和性質，排盤表單不提供這兩項。
export function relocation(c, location, reason) {
  const g = c.decade
  if (!g || !layerOrder(c, g)) return null
  if (location === '南半球' && reason === '移民') return { base: at(g, 6), use: g.pos, shift: true }
  if (location === '北半球' && ['移居', '長住', '旅行'].includes(reason))
    return { base: g.pos, use: at(g, 6), shift: false }
  return null
}
export function crossReadings(c, g, r) {
  const { b, decade: d, year: y } = c,
    n = b.natal
  const seq = layerOrder(c, g)
  if (!seq || seq.length < 2) return []
  const rays = emitFour(b, g, r)
  if (!rays) return []
  const decade = g === d,
    annual = g === y,
    m = seq.length === 4
  const [lu, , , ji] = rays
  const out = []
  function add(key, head, text, proof, ref, kind) {
    out.push(reading(key, head, text, proof, ref, kind))
  }
  if (annual && trio.includes(r)) {
    const hits = alignedTrio(c)
    if (hits.length)
      add(
        'aligned',
        '流年的命、財、官和本命重疊',
        '大限由命、財或官發出的助力已落回本命三合。今年又走到同一組位置，原書在這裡看收入或工作機會較能發揮。若同時有支出牽制，兩件事要分開看，不能推算金額。',
        hits
          .map(({ e, annualRole }) => e.path + '，入' + home(b, e) + '，疊流年' + full(annualRole))
          .join('。') + '。',
        'B166',
      )
  }
  if (annual && r === 0) {
    const pair = annualOrigins(c)[3]
    if (pair)
      add(
        'origins',
        '以前延續下來的事，和今年新增的牽掛',
        '從流年命宮原來的宮干看，延續下來的事連到' +
          domains[pair.edge.dst] +
          '。從今年太歲干看，新出現的課題連到' +
          domains[pair.now.dst] +
          '。' +
          (pair.same ? '兩條用的是同一顆星，只能看成重疊。' : '兩者是否屬於同一件事，還要對照實際經歷。'),
        path([pair.edge, pair.now]) + '。分別按原宮干和太歲干讀。',
        'B148',
        '跨期位置延伸',
      )
  }
  if (decade) {
    const horse = movingHorse(c, r)
    if (horse) {
      const { e, late, link, overlay } = horse
      add(
        'horse',
        '變動牽涉哪兩件事',
        '本命的' +
          domains[link] +
          '和這十年的' +
          domains[overlay] +
          '落在同一處。' +
          (link === overlay
            ? '這兩層談的是同一個主題。'
            : '先看' +
              domains[r] +
              '如何牽動' +
              domains[link] +
              '，再對照這十年在' +
              domains[overlay] +
              '上的變化。') +
          (r === 0
            ? late
              ? '目前在這個大限的最後三年，書中另看原有安排容易調整。'
              : '大限命宮發出這條忌，原書對最後三年另有提醒，現在還沒到這一段。'
            : '這條忌不是由大限命宮發出，不能據此指定限末三年。') +
          '有變動仍可能有成果。',
        e.path + '，落在四馬地，疊' + home(b, e) + '。',
        'D166',
      )
    }
    if ([4, 8].includes(r)) {
      const route = vocation(c)
      if (route) {
        const [a, z] = route
        add(
          'vocation',
          '收入線怎麼連到工作選擇',
          '大限財帛把祿送到' +
            full(a.dst) +
            '，再從這一宮看忌到哪裡。前一處的' +
            a.star +
            '提示可用的資源，後一處的' +
            z.star +
            '提醒職務上要承擔的部分。' +
            (z.mode === '自化' ? '後一條留在原宮，兩端是同一個議題。' : '這兩處宜一起看。') +
            '只按宮位和星曜列出範圍，無法指定職業。',
          path(route) + '。',
          'B152',
          '擇業位置延伸',
        )
      }
    }
    const broken = breakBenefit(c)
    if (broken && [0, broken.benefit.natal].includes(r))
      add(
        'benefit',
        '原來的助力為何可能打折',
        '大限從生年忌的位置出發，這一宮的忌又沖到生年祿。前一層是原有的負擔，後一層是' +
          domains[broken.benefit.natal] +
          '上的助力受到牽制。這裡是沖祿，與祿忌同宮的交戰分開。',
        path([broken.burden, broken.benefit, broken.source]) + '，沖' + home(b, broken.benefit) + '。',
        'D217–218',
      )
    const paired = pairedStem(b, d, r, 3)
    if (paired && r === 0)
      add(
        'pair.stem',
        '兩個起點，牽動同一件事',
        '大限命宮和' +
          full(paired[1].role) +
          '同干，發出的忌落在同一顆星上。這表示兩個角度連到' +
          domains[paired[0].dst] +
          '，不能把它當成兩件事，也不能把落點移去同干宮。',
        path(paired) + '。',
        'E225',
        '同干位置對照',
      )

    if ([0, 3, 8].includes(r)) {
      const work = workPartnership(c)
      if (work)
        add(
          'partners.period',
          '合作需要哪些條件',
          '子女宮在這裡兼看合夥。大限命宮的忌到子女，另有官祿的連結或重疊，工作合作的分工和出資才需要一起看。若沒有共同經營，不能推成合夥損失。',
          [
            ...work.overlap,
            path([work.ji, ...work.links]),
            '忌落' + home(b, work.ji),
            ...work.links.map((e) => e.mark + '落' + home(b, e)),
          ].join('。'),
          'C474–476',
        )
    }
    if ([0, 2, 3, 9].includes(r)) {
      const couple = emission(b, d, 2, 3)
      if (couple && ([3, 9].includes(couple.dst) || has(couple, [3, 9]))) {
        const specific = [3, 9].includes(couple.dst)
        add(
          'pair.layer',
          '看兩人互動時，先分清是哪一層',
          specific
            ? '大限夫妻宮直接連到大限子田線，書中從當事人的相處角度看。不能反推是另一半有其他關係。'
            : '這一步連到本命子田線。原書保留本人或配偶兩種可能，不能據此指向其中一人。',
          couple.path + '，疊' + home(b, couple) + '。',
          'D208',
        )
      }
    }
    if ([0, 2, 10].includes(r) && [2, 10].includes(b.palaces[d.pos].role)) {
      const base = b.palaces[d.pos].role
      if (base === 2 && r === 0)
        add(
          'spouse.work',
          '伴侶和工作是同一條軸',
          '這十年的命宮在本命夫妻，遷移宮同時疊官祿。若要判斷工作，還要核對大限命、官各自發出的四化，不能只從婚姻作結論。',
          path([ji, emission(b, d, 8, 3)].filter(Boolean)),
          'C477',
        )
      if (base === 10 && r === 0 && ji.natalOpp === 0)
        add(
          'ancestor',
          '心境和長輩兩種讀法',
          '大限命宮在本命福德，忌又沖命。若問題涉及祖輩，原書以這項連結兼看祖母。沒有這個情境時仍從自己的心境看。',
          ji.path + '，沖本命命宮。',
          'C476',
        )
    }
    if ([0, 4, 7].includes(r)) {
      const a = turnLine(b, d, 7, 3, d)
      if (a?.route.steps[0].natal === 4 && a.route.steps[1]?.natal === 7) out.push(a)
      const relay = peerRelay(c)
      if (relay) {
        const { cash, peers, last, stop } = relay
        const returns = last.filter((e) => e.k !== 3 && has(e, owned))
        add(
          'relay',
          '經過別人手裡的資源，最後用在哪裡',
          '大限財帛的忌落回本命財帛，同宮發出的祿卻進入' +
            full(cash[0].natal) +
            '。這裡要分清替別人做事取得收入，和把錢交給別人處理。再從' +
            full(cash[0].natal) +
            '追忌，牽掛落在' +
            full(peers[3].natal) +
            '。' +
            (!last.length
              ? '這一步已回到查過的位置，先不重複推。'
              : returns.length
                ? '從這裡再看，' +
                  returns.map((e) => e.mark + '到' + full(e.natal)).join('、') +
                  '。仍有回到自己這一側的線索，但不能推成一定收回。'
                : '從這裡再查，祿權科沒有回到命、財、官或田，難以單憑前面的祿判斷有所得。'),
          path([cash[3], cash[0], peers[3], ...last]) + '。前兩條同源，之後依實際落宮干續查。' + stop + '。',
          'D207–208',
          '書義與路徑延伸',
        )
      }
    }
    if ([0, 5, 7, 8, 10].includes(r))
      for (const { original, hits, nr, dr } of weakened(c)) {
        if (![0, nr, dr, ...hits.map((e) => e.role)].includes(r)) continue
        add(
          'sixEight.' + original.k,
          '看似加強，還要核對是否落實',
          '第三大限的疾厄和交友跨盤重疊，原有生年' +
            original.mark +
            '又逢同一類四化。這時原書反而保留名義與實際不一致的可能。' +
            (original.k === 1
              ? '例如有了職稱，實際能作主的範圍卻沒有跟上。'
              : original.k === 0
                ? '例如一段往來開始了，未必就能定下來。'
                : ''),
          path([original, ...hits]) + '。大限' + full(dr) + '疊本命' + full(nr) + '，同類不重複計算。',
          'B169',
        )
      }
    if (trio.includes(r)) {
      const bow = bentBow(c)
      if (bow.length)
        add(
          'bow.detail',
          '同一件事牽動哪兩層',
          bow.map((v) => v.issues.join('，') + '。').join('') +
            '原書還要核對當事人的工作型態。受僱和自己經營的情況不同，不能直接推成虧損。',
          path(bow.map((v) => v.e)) + '。大限命宮疊本命' + full(b.palaces[d.pos].role) + '。',
          'C479–481、D167–169',
        )
      const work = emitFour(b, d, 8),
        cash = emitFour(b, d, 4)
      if (
        work &&
        cash &&
        b.palaces[d.pos].role === 4 &&
        cash[3].natal === 7 &&
        cash[3].dst === 3 &&
        cash[3].star === '貪狼' &&
        cash[0].natal === 11 &&
        cash[0].dst === 7 &&
        cash[0].star === '破軍' &&
        bow.some((h) => h.e.role === 0) &&
        bow.some((h) => h.e.role === 8)
      ) {
        const cross = cash[1].natal === 6 && cash[2].natal === 8 && work[1].natal === 0 && work[2].dst === 10
        add(
          'bow.people',
          '朋友帶來的機會和合作中的落差',
          '財帛的祿指向長輩或較年長的朋友，忌落在人際往來，又沖到這十年的田宅。原例把介紹機會的人和後來的估算落差分開看。' +
            (cross ? '財帛和官祿之間還有權、科的牽引，機會可能顯得特別吸引人。' : ''),
          path([cash[0], cash[3], ...(cross ? [cash[1], cash[2], work[1], work[2]] : [])]) + '。',
          'C479–483',
          '書例對照',
        )
      }
      const set = incoming(b, ji)
      if (set && ji.mode !== '自化' && (set.local.length || set.against)) {
        const reasons = [set.against ? '對宮亦射忌' : '', ...set.local.map((k) => '自化' + marks[k])].filter(
          Boolean,
        )
        const shift = set.easing
          .map(
            (k) =>
              ['原來的助力可能跟著流出。', '有機會重新取得主導，改變局勢。', '有重新整理、轉圜的可能。'][k],
          )
          .join('')
        add(
          'incoming',
          '落宮如何回應這份壓力',
          set.conflict
            ? '落宮同時有緩和及加重條件。原書沒有說哪一條優先，兩面都保留。' + shift
            : set.hard
              ? set.against
                ? '落宮還受對面射忌，原書把這一重壓力看得較重。'
                : '落宮又見自化忌，事情較容易反覆。'
              : '落宮另有回應，原書不把這條忌直接判重。' + shift,
          ji.path + '，落' + home(b, ji) + '。' + reasons.join('、') + '。',
          'B147',
        )
      }
    }
    if ([0, 2, 5, 10].includes(r)) {
      const a = emission(b, d, 0, 3),
        z = emission(b, d, 2, 3)
      if (
        a &&
        z &&
        a.star === '天機' &&
        a.natal === 11 &&
        a.dst === 2 &&
        b.natal.fly[3].star === '文曲' &&
        b.natal.fly[3].pos === a.pos &&
        z.natalOpp === 0
      ) {
        add(
          'pause',
          '先停在眼前的牽掛',
          '心裡牽掛的是長輩和伴侶。原例明說，若能放下反覆猜測，追忌到這裡即可停止。只有事情仍糾纏時，才另看夫妻宮的忌沖命。不能由這條路徑斷定關係結局。',
          a.path + '，與生年文曲忌同位。若繼續才查' + z.path + '。',
          'E256–257',
          '條件未定',
        )
      }
    }
  }
  if (owned.includes(r) && !m) {
    const hits = returnsToBase(c, r).filter((v) => !v.cancelled && (!annual || v.lit !== null))
    if (hits.length)
      add(
        'return.' + r,
        annual ? '十年的累積在今年哪裡派得上用場' : '這十年的投入能留下什麼',
        annual
          ? '大限原來落回本命的助力，從對面照到今年的' +
              [...new Set(hits.map((x) => domains[x.lit]))].join('、') +
              '。這一年看如何發揮，不能把照到的星再算一次進帳。'
          : '由大限的' +
              full(r) +
              '發出，落回本命的' +
              [...new Set(hits.map((x) => domains[x.e.natal]))].join('、') +
              '。原書重視長期留下的成果，分開看短期機會。',
        hits
          .map(({ e, lit }) => e.path + '，入' + home(b, e) + (annual ? '，照流年' + full(lit) : ''))
          .join('。') + '。',
        'E148–149',
      )
  }
  return out
}
// C478、484–485。分層保存每一步。財運另由既有 moneySequence 嚴格驗兩路。
// 這一條依 C485 用「入」觀察移動，絕不拿「沖」或收支規則替代。
export function movementSequence(c, g) {
  const order = layerOrder(c, g)
  if (!order || order.length < 2) return []
  const { b, decade: d } = c,
    n = b.natal,
    chain = []
  const edge = emission(b, d, 0, 3),
    travel = emission(b, d, 6, 3)
  if (!edge || !travel) return []
  const test = (e, groups) => groups.filter((a) => [0, 6, 3, 9].includes(roleOf(a, e.pos)))
  const primary = has(edge, [0, 6, 3, 9]) || '寅申巳亥'.includes(branches[edge.pos])
  if (!primary || !test(travel, [n]).length) return []
  chain.push({ a: edge, b: travel, target: [n] })
  for (let i = 2; i < order.length; i++) {
    const group = order[i],
      targets = order.slice(i - 2, i + 1)
    const a = emission(b, group, 0, 3, true),
      z = emission(b, group, 6, 3)
    if (!a || !z || !test(a, targets).length || !test(z, targets).length) break
    chain.push({ a, b: z, target: targets })
  }
  return chain
}
export function periodTurns(c, g, r) {
  const seq = layerOrder(c, g)
  if (!seq) return []
  const { b, decade: d, year: y } = c,
    n = b.natal
  const rows = timelinePaths(c, g, r)
  if (!rows.length && g !== n) return []
  const out = crossReadings(c, g, r)
  const annual = g === y,
    month = seq.length === 4,
    now = layerName(g)
  const add = (...args) => out.push(reading(...args))
  if (month && [0, 6, 11].includes(r)) {
    const ji = rows[4]?.e
    const targets = [d, y, g].filter((h) => ji && roleOf(h, ji.pos) === 11)
    if (targets.length) {
      const letter = ['文昌', '文曲'].includes(ji.star)
      add(
        'travel.month',
        '出門前要多核對什麼',
        '這個月的忌直接進入父母宮。若已有旅行安排，書中以此提醒留意能否適應外地環境。' +
          (letter
            ? '又是昌曲的忌，出發前可再核對證件、訂單和隨身物品。'
            : '沒有昌曲化忌，這一條不另加文書判斷。') +
          '這是出行前的提醒，不能由此認定會出事。',
        ji.path + '。同一位置是' + targets.map((h) => place(b, h, ji.pos)).join('、') + '。',
        'E120',
        '書義與出行應用',
      )
    }
  }
  if ([0, 3, 6, 8, 11].includes(r)) {
    const travel = journey(c, g)
    const evidence = travel.filter(({ e }) => r === 0 || r === 8 || r === 11 || e.role === r)
    if (evidence.length) {
      const strongest = evidence.find((v) => v.e.k === 3) || evidence[0]
      const style = strongest.style
      add(
        'journey',
        '外出是臨時變動，還是事先規畫',
        (strongest.fallback
          ? '本命父疾兩宮的坐星都不化祿忌，這裡才改查命、遷、子、田。'
          : g === n
            ? '本命父疾線在四馬，子女或遷移的祿忌又入父疾或四馬，原書把兩者合看遠行。'
            : '子女或遷移發出的祿忌連到父疾線，原書把它用來看較遠的移動。') +
          (style
            ? '發射和落點的位置配合，較像' + (style === '突然' ? '臨時需要動身。' : '先排好時間再動身。')
            : '這條線還不能分出臨時或計畫性的移動。') +
          (strongest.e.k === 3 ? '忌的牽動較強，動身時可能較趕。' : '只有祿的線索，外出較從容。') +
          '不能由此確定出國或移居。',
        evidence
          .map(({ e, dst, fallback }) => e.path + '，對到' + (fallback ? home(b, e) : dst.join('、')))
          .join('。') + '。',
        'B171',
      )
    }
  }
  if (g === n) return out
  if ([0, 6].includes(r)) {
    const seqPath = movementSequence(c, g)
    if (seqPath.length === seq.length - 1)
      add(
        'movement',
        '出行的條件逐層出現',
        '先核大限命宮與遷移宮的兩個落點。' +
          (annual || month ? '當年太歲和流年遷移兩條線都接上。' : '') +
          (month ? '本月的月干和流月遷移也重現這個組合。' : '') +
          '這裡只標出外出議題重疊的時段，不據此判定事故。',
        seqPath.map((q) => path([q.a, q.b])).join('。') + '。',
        'C485',
        '宮位關係',
      )
  }
  if (annual || month) {
    const up = seq.at(-2),
      earlier = seq.at(-3)
    const incomingEdge = emission(b, up, r, 3)
    const [, , , j, clock] = rows
    if (incomingEdge) {
      const sameAxis = [incomingEdge.pos, incomingEdge.opp]
      const selected = clock && sameAxis.includes(clock.e.pos)
      const local = sameAxis.includes(j.e.pos)
      const rising = emission(b, earlier, r, 3)
      const prior = rising && [rising.pos, rising.opp].includes(incomingEdge.pos)
      if (selected && local) {
        const line = place(b, up, incomingEdge.pos) + '與' + place(b, up, incomingEdge.opp)
        const isReturn = clock.e.pos === incomingEdge.pos
        add(
          'repeat',
          '前後兩層都牽動' + domains[r],
          '上一層的' +
            full(r) +
            '已經牽動這條軸。' +
            now +
            '的時間干和' +
            full(r) +
            '宮干都再碰到這一線，時間干落在' +
            (isReturn ? '原來忌入的一端。' : '原來受沖的一端。') +
            (month && !prior ? '但更早的大限沒有相同軸線，不能當成三層連續發生。' : '') +
            '這裡只比較重疊位置，沒有專條就不斷具體事件。',
          line + '。' + path([...(prior ? [rising] : []), incomingEdge, clock.e, j.e]) + '。',
          'B147–148、C484–485',
          '跨期位置延伸',
        )
      }
    }
  }
  if (g === d && r === 7 && !out.some((x) => x.id === 'turn.path.3')) {
    const chain = turnLine(b, g, r, 3, d)
    if (chain?.route.steps[0].natal === 4) out.push(chain)
  }
  return out
}
// E54–55 專談求學習慣，本命、十年可看。原文不把單年當作養成。
// E120–121 外地求學合讀命官父與遷，保留原例「照父」和「入父」兩種不同方向。
export function studyTurns(c, g) {
  const { b, decade: d } = c,
    n = b.natal
  const result = []
  if ((g !== n && g !== d) || !layerOrder(c, g)) return result
  const stars = ['廉貞', '貪狼', '天同', '天梁', '天府']
  const pair = [0, 8].flatMap((r) => {
    const p = b.palaces[at(g, r)],
      v = borrowing(b, p.pos)
    const native = p.main.length > 0
    if (!native && v.kind !== 'opposite') return []
    return (native ? p.main : v.stars)
      .filter((s) => stars.includes(s))
      .map((s) => ({ r, s, native, label: place(b, g, p.pos) + (native ? '實坐' : '借對宮') + s }))
  })
  if (pair.length)
    result.push(
      reading(
        'study.habit',
        '課外興趣和正課的分配',
        (g === n ? '命宮和官祿一起看長期的學習習慣。' : '這個大限可觀察十年間的學習習慣。') +
          '原書把' +
          pair.map((p) => p.s).join('、') +
          '連到反應快、容易被課外材料吸引的傾向。' +
          (pair.length > 1 ? '幾顆同時出現時，這個傾向更值得留意。' : '') +
          '可把正課拆成問題，再用不同材料交叉練習。這裡不能推算考試分數。',
        pair.map((p) => p.label).join('。') + '。',
        'E54–56',
        '書義與學習應用',
      ),
    )
  if (g !== d) return result
  const work = emission(b, d, 8, 2),
    parent = emission(b, d, 11, 1)
  if (!work || !parent) return result
  const onRoad = (r) => '寅申巳亥'.includes(branches[at(d, r)])
  if (parent.dst === 6 && work.dst === 6 && onRoad(6)) {
    result.push(
      reading(
        'study.meet',
        '兩條求學線都通向外地',
        '父母宮的權與官祿宮的科同到大限遷移，還落在四馬地。這個組合把學習安排和外地求知連在一起，尚不能判定錄取哪一所學校。',
        path([parent, work]) + '。',
        'E121',
      ),
    )
  }
  const move = emitFour(b, d, 6)
  // E121 印118 的戊辰、己巳是連續兩限，後半不能倒用到前一限。
  function earlierStudy(h) {
    const own = emission(b, h, 0, 0),
      work = emission(b, h, 8, 2),
      road = emission(b, h, 6, 2)
    if (
      !own ||
      !work ||
      !road ||
      b.palaces[h.pos].role !== 11 ||
      own.natal !== 0 ||
      work.natal !== 6 ||
      road.clash !== 11 ||
      !'寅申巳亥'.includes(branches[at(h, 11)])
    )
      return null
    return [own, work, road]
  }
  const first = earlierStudy(d)
  if (first)
    result.push(
      reading(
        'study.far',
        '外地學習和文書如何連起來',
        '大限從本命父母宮起，先把文書和自己連起來。官祿的科到本命遷移，另從遷移以科照到大限父母，父母又在四馬地。原例由這幾步合看離家求學。',
        path(first) + '。一條進本命遷移，另一條照大限父母。',
        'E120–121',
        '書例對照',
      ),
    )
  const prev = b.palaces.find((p) => p.range?.[1] === d.range?.[0] - 1)
  const before = prev && earlierStudy({ pos: prev.pos, name: '前一大限' })
  if (
    before &&
    move &&
    move[2].natal === 0 &&
    move[2].clash === 8 &&
    move[1].dst === 11 &&
    parent.dst === 6
  ) {
    result.push(
      reading(
        'study.next',
        '前後兩個大限都連到外地求學',
        '前一限先見官祿科入本命遷移，另有遷移的科照父母。這一限改由遷移的科回到本命，從對面照官祿。遷移和父母又互送權，原例把這兩個階段連起來看異地進修。',
        path([...before, move[2], move[1], parent]) + '。這次是照官祿，不能改寫成官祿化科入遷移。',
        'E120–121',
        '書例對照',
      ),
    )
  }
  return result
}
