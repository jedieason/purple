import { branches, stems, transform, marks, roleOf, at, full, mod } from './chart.js'
import { borrowing } from './borrow.js'
import { emission } from './turns.js'
export function validYear(gz) {
  return (
    typeof gz === 'string' &&
    gz.length === 2 &&
    [...stems].includes(gz[0]) &&
    [...branches].includes(gz[1]) &&
    stems.indexOf(gz[0]) % 2 === branches.indexOf(gz[1]) % 2
  )
}
// E288–296、D204–206。每一次都由接受方的實星承接，不把來人的生年干換成我方年干。
export function projection(c, gz) {
  if (!validYear(gz) || !c?.b?.natal) return null
  const { b, decade: d } = c,
    n = b.natal
  const pos = branches.indexOf(gz[1]),
    p = b.palaces[pos]
  if (!p || p.branch !== gz[1]) return null
  const decorate = (e, source) => ({
    ...e,
    source,
    natal: roleOf(n, e.pos),
    oppRole: roleOf(n, e.opp),
    decade: d ? roleOf(d, e.pos) : null,
    decadeOpp: d ? roleOf(d, e.opp) : null,
  })
  const first = transform[gz[0]].map((star, k) => {
    const i = b.stars[star],
      home = b.palaces[i]
    return home && [...home.main, ...home.minor].includes(star)
      ? decorate({ pos: i, opp: mod(i + 6), star, k, mark: marks[k], stem: gz[0] }, '生年干')
      : null
  })
  const second = [0, 1, 2, 3].map((k) => {
    const e = emission(b, n, p.role, k)
    return e && decorate(e, '年支宮干')
  })
  if ([...first, ...second].some((e) => !e)) return null
  const own = [0, 1, 2, 3].map((k) => emission(b, n, 2, k))
  if (own.some((e) => !e)) return null
  const overlap = first.filter((e, k) => e.pos === second[k].pos)
  const reverse = first.filter((e, k) => [0, 3].includes(k) && e.pos === second[3 - k].pos)
  const notes = []
  if (n.fly[3].pos === at(n, 2) && first[0].natal === 2)
    notes.push('本命夫妻宮原有生年忌，對方的祿也入夫妻。按這個例外，原有的爭執傾向有緩和的條件。')
  if (n.fly[1].pos === at(n, 2))
    notes.push('本命夫妻有生年權，自己本來就重視伴侶的主見。這項傾向在加入對方資料前就已存在。')
  if (overlap.length)
    notes.push(
      overlap.map((e) => e.mark + '同落' + full(e.natal)).join('、') +
        '。兩次落點重疊，不能當成兩份獨立證據。',
    )
  for (const e of reverse)
    notes.push(
      full(e.natal) +
        '同時接到對方生年' +
        e.mark +
        '、年支宮干的' +
        marks[3 - e.k] +
        '。兩面都要保留，不能用一面抵銷另一面。',
    )
  if (!notes.length)
    notes.push('把對方的兩組落點和自己夫妻宮的四化分開看。兩組著眼點可能不同，無法由單方資料斷定彼此的感受。')
  return {
    gz,
    pos,
    stem: p.stem,
    first,
    second,
    own,
    notes,
    readings: [interpret(first, b, false), interpret(second, b, true)],
    combined: combinedReading(first, second),
  }
}
function interpret(edges, b, branch) {
  const [lu, power, ke, ji] = edges
  const out = []
  const match = (e, r) => e.natal === r
  const axis = (e, r) => match(e, r) || e.oppRole === r
  const say = (e, t) => out.push(e.star + e.mark + '入' + full(e.natal) + '，' + t + '。')
  if (!branch) {
    if (match(lu, 1))
      say(
        lu,
        '對方願意照顧你的手足' + (lu.decade === 6 ? '，這一限又疊遷移，原例特別提到時而熱絡、時而疏遠' : ''),
      )
    if (match(lu, 5))
      say(lu, '對方的關心容易落在你身體不適時的照料' + (lu.decade === 9 ? '，這一限也連到家中事務' : ''))
    if (match(lu, 4))
      say(lu, '彼此的接觸可能和錢有關，也可能是對方協助你找收入來源，兩種情況不能單靠這一項分辨')
    if (match(power, 8))
      say(
        power,
        '工作和專業上的決定較能由你作主' + (power.decade === 1 ? '，這一限也包括工作上的往來對象' : ''),
      )
    if (match(power, 1))
      say(
        power,
        '和自己手足往來時，對方較願意讓你作主' +
          ([5, 11].includes(power.decade) ? '，同時連到大限父疾線，和長輩的往來也有自主空間' : ''),
      )
    if (match(power, 7))
      say(power, '對方在人際往來中有自己的主張' + (power.decade === 4 ? '，這一限也牽動金錢安排' : ''))
    if (
      power.star === '紫微' &&
      match(power, 7) &&
      [4, 10].includes(power.decade) &&
      b.palaces[power.pos].main.includes('貪狼')
    )
      out.push('紫微和貪狼雙星同坐，大限財福線兼看入、照。對方既可能讓你自行支配金錢，也會關心錢花在哪裡。')
    if (match(ke, 0)) say(ke, '對方傾向講道理，也較願意聽你解釋')
    if (match(ke, 10)) say(ke, '對方在意你的心情和想法' + (ke.decade === 3 ? '，這一限也關心孩子' : ''))
    if (match(ke, 5))
      say(
        ke,
        '能看見體貼和照顧的意味' +
          (ke.star === '左輔' && [2, 8].includes(ke.decade)
            ? '，這一限同時牽到夫官線，工作上可能得到一些協助'
            : ''),
      )
    if (match(ji, 9))
      say(
        ji,
        '家中事務容易成為彼此干涉的地方' + (ji.decade === 3 ? '，這一限也疊到子女，還牽涉管教分工' : ''),
      )
    if (
      match(ji, 9) &&
      ji.star === '貪狼' &&
      b.natal.fly[3].pos === ji.pos &&
      b.natal.fly[3].star === '廉貞'
    ) {
      out.push('家裡原有廉貞生年忌，現在貪狼忌也落在這裡，對家庭的關心容易變成過問。')
      const v = borrowing(b, ji.opp)
      if (v.double && v.stars.includes('貪狼') && v.stars.includes('廉貞')) {
        out.push(
          '對宮子女無主星，可以借看這組雙星。' +
            (ji.decadeOpp === 8 ? '這一限子女位又疊大限官祿，關注可能從孩子延伸到工作。' : ''),
        )
      }
    }
    if (match(ji, 8)) say(ji, '對方對你的工作容易有意見，這個落點也正沖夫妻宮')
    if (match(ji, 11)) say(ji, '相處的摩擦可能牽動長輩，並沖到疾厄宮')
    if (match(ji, 3) && match(lu, 3)) out.push('祿忌都落在子女，親密和關心也可能成為需要協調的地方。')
  } else {
    if (match(lu, 0)) say(lu, '對方比較願意順著你')
    if (match(lu, 8))
      say(lu, '對方較能支持你在工作上的安排' + (lu.decade === 1 ? '，也較願意善待你接觸的客戶和手足' : ''))
    if (match(lu, 3)) say(lu, '兩人私下相處的親近感受到重視')
    if (lu.oppRole === 0) say(lu, '祿從對面照命，這一層看對方願意順著你的地方')
    if (match(power, 4))
      say(
        power,
        '錢如何分配，對方較願意讓你決定' +
          (power.star === '太陽' && b.palaces[power.pos].branch === '戌'
            ? '，但太陽在戌，這項支持未必明顯'
            : ''),
      )
    if (match(power, 8)) say(power, '對方願意把工作上的決定權留給你')
    if (match(power, 11)) say(power, '對方在意你家中長輩的意見')
    if (match(ke, 0)) say(ke, '對方在意你的想法和感受')
    if (match(ke, 11)) say(ke, '對待你的長輩有禮，也有照應的意思')
    if (axis(ke, 9)) say(ke, '家事有透過溝通慢慢調整的空間')
    if (match(ke, 10)) say(ke, '對方願意在意你的感受')
    if (match(ji, 3) && match(lu, 0)) say(ji, '親密上的牽掛與順著你的一面同時存在')
    if (match(ji, 2))
      say(ji, '對方希望介入兩人的私事' + (ji.decade === 7 ? '，這一限又落在僕役，容易延伸到你的朋友圈' : ''))
    if (match(ji, 5))
      say(
        ji,
        '關心你的生活和身體，也可能變成過度過問' +
          (axis(ke, 9) ? '，家事可以談，生活習慣卻不一定能協調' : ''),
      )
    if (match(ji, 10))
      say(ji, '心裡怎麼想很容易成為彼此爭執的部分' + (ji.decade === 1 ? '，這一限還會牽動工作圈的相處' : ''))
    if (match(ji, 8)) say(ji, '工作上的分歧也會牽動伴侶關係')
    if (match(ji, 6)) say(ji, '對外活動和交際上可能有不同期待')
  }
  if (!branch && lu.decade === 7 && match(lu, 4))
    out.push('這一限財帛疊僕役，原例才把金錢與朋友間的照應連起來。')
  if (!out.length) out.push('尚無可直接套用的相處判詞，保留四個落點供核對。')
  return out
}
// E293–296 同一接收方的連續比較。只取文字、圖位一致的線；同一條件可由不同命盤命中。
// 每組均同時檢查兩次發射的星與實際落宮。空項表示原文沒有取用或圖文未能相合。
const joint = [
  [
    '甲',
    [3, 3, 11, 10],
    '丙',
    [0, 8, null, 3],
    '先看到子女宮的廉貞祿、破軍權，親密吸引很強，武曲科在父母也有禮貌的一面，但太陽忌落福德，未必相處得輕鬆。再看天同祿到命、天機權到官祿，對方平常願意配合、讓你決定工作。廉貞忌又回到子女，最在意的親密關係反而容易起爭執。',
  ],
  [
    '乙',
    [8, 8, null, 0],
    '丁',
    [0, 0, 8, 10],
    '天機祿和天梁權都在官祿，看來願意支持你的工作，但太陰忌在命，心裡的感受未必傳得出去。第二步祿權同入命，天機科又在官祿，看得見配合和商量的空間。巨門忌落福德，仍須留意言語造成的心結。',
  ],
  [
    '丙',
    [0, 8, null, 3],
    '戊',
    [11, 0, 4, 8],
    '天同祿入命、天機權到官祿，日常容易商量，親密相處卻有廉貞忌的牽掛。換到年支，貪狼祿到父母、太陰權入命、右弼科在財帛，對長輩有禮，也願意讓你作主和為你花錢。天機忌回到官祿，先前工作上的自主和後來的過問需要一起看。',
  ],
  [
    '丁',
    [0, 0, 8, 10],
    '己',
    [11, 11, 8, 4],
    '太陰祿和天同權同到命，日常願意配合，天機科在官祿也能談工作。巨門忌在福德，容易有話留在心裡。另一組祿權同到父母，對長輩有禮，天梁科到官祿帶來照應，文曲忌到財帛則把麻煩帶到金錢往來。',
  ],
  [
    '戊',
    [11, 0, 4, 8],
    '庚',
    [10, 11, 0, 0],
    '對長輩和氣、願意讓你作主，金錢上也有照應，但天機忌在官祿，工作容易被過問。再看太陽祿到福德、武曲權到父母，太陰科和天同忌同到命。體貼和想管你同時存在。',
  ],
  [
    '己',
    [11, 11, 8, 4],
    '辛',
    [10, 10, 4, 6],
    '對長輩有禮，也願意照應工作，但文曲忌落財帛。第二步巨門祿、太陽權都到福德，文曲科也到財帛，彼此能談心、在金錢上相助。文昌忌入遷移，對外活動的規矩卻容易成為爭執點。',
  ],
  [
    '庚',
    [10, 11, 0, 0],
    '壬',
    [8, 7, 6, 11],
    '太陽祿在福德，武曲權到父母，命宮既見太陰科又有天同忌，關心裡也有干涉。第二步天梁祿到官祿，紫微權入僕役、左輔科在遷移，工作和交友有協助。武曲忌卻回到父母，和長輩相處仍有摩擦。',
  ],
]
export function combinedReading(first, second) {
  const fits = (edges, stem, dest) =>
    dest.every((r, k) => {
      if (r === null) return true
      const e = edges?.[k]
      return e?.stem === stem && e.k === k && e.star === transform[stem][k] && e.natal === r
    })
  return joint.find(([a, x, b, y]) => fits(first, a, x) && fits(second, b, y))?.[4] ?? null
}
