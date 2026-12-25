// 宮職、命身用星與四化的借照分開查。所有 pos 都是原盤位置，不建立虛擬坐星。
import { at, full, mod, roleOf } from './chart.js'
import { reservoirs } from './patterns.js'
import { profiles } from './stars.js'
import { fieldReading } from './star-fields.js'

const exceptions = ['祿存', '天魁', '天鉞', '左輔', '右弼']
const six = ['擎羊', '陀羅', '火星', '鈴星', '地空', '地劫']
const names = (a) => a.join('、')
const pair = (p, ...stars) => p.main.length === stars.length && stars.every((s) => p.main.includes(s))
const place = (p) => full(p.role) + '（' + p.label + '）'
const effect = (e) => e.star + '化' + e.mark
const seated = (p, star) => p.main.includes(star) || p.minor.includes(star) || p.other.includes(star)
export function satellites(p) {
  return {
    helpers: p.minor.filter((s) => !six.includes(s)),
    obstacles: p.minor.filter((s) => six.includes(s)),
    others: p.other,
  }
}
// A128 依畫面排盤的實際五曜。B 的魁鉞表若有差別，保留另一種取法供核對。
export function borrowing(b, pos) {
  const p = b.palaces[pos],
    q = b.palaces[mod(pos + 6)]
  const empty = !p.main.length
  const triggers = empty && (!p.role || p.body) ? exceptions.filter((s) => seated(p, s)) : []
  const bookTriggers =
    empty && (!p.role || p.body) && b.book ? exceptions.filter((s) => b.book.stars[s] === pos) : triggers
  const lifeMaster = !p.role && triggers.length > 0
  const bodyMaster = p.body && triggers.length > 0
  const kind = !empty ? 'native' : lifeMaster ? 'master' : q.main.length ? 'opposite' : 'unknown'
  const stars = kind === 'opposite' ? q.main.slice() : kind === 'master' && b.soul ? [b.soul] : []
  const double = kind === 'opposite' && stars.length === 2
  const label = {
    native: names(p.main),
    master: '借命主' + (b.soul || '待核'),
    opposite: '借對宮' + names(stars),
    unknown: '無主星，對宮待核',
  }[kind]
  // D140、157，查接收宮自己的干。對宮自化只作來源註記。
  const recheck = double ? p.fly.filter((e) => e.pos === q.pos && stars.includes(e.star)) : []
  const sourceSelf = q.fly.filter((e) => e.pos === q.pos && seated(q, e.star))
  return {
    p,
    q,
    kind,
    stars,
    triggers,
    bookTriggers,
    lifeMaster,
    bodyMaster,
    double,
    label,
    recheck,
    sourceSelf,
  }
}

// E176 分照與沖，D141 不把運限再疊成本命自化。只處理有明文支持的雙主星。
// 不把原在對宮的所有輔星一律搬來。昌曲與左右有另列書例。
export function borrowLayer(view, layer) {
  if (!layer || view.kind !== 'opposite') return null
  const { p, q, stars, double } = view
  const edges = layer.fly
    .filter((e) => e.pos === q.pos && stars.includes(e.star))
    .map((e) => ({
      ...e,
      target: p.pos,
      relation: !double ? '僅對照' : e.k === 3 ? '借入回沖' : '借照',
    }))
  return { role: roleOf(layer, p.pos), sourceRole: roleOf(layer, q.pos), edges }
}

const finding = (id, head, text, proof, ref, kind = '書義整理') => ({
  id: 'borrow.' + id,
  head,
  text,
  proof,
  ref,
  kind,
})
const masterTraits = {
  貪狼: '交際與吸引力',
  巨門: '口才與辨析',
  祿存: '資源的保存和分享',
  文曲: '表達與人情往來',
  廉貞: '做事的分寸與堅持',
  武曲: '執行力與財務安排',
  破軍: '改變既有做法的意願',
  火星: '迅速而直接的反應',
  天相: '協調與把關',
  天梁: '照應與引導',
  天同: '讓雙方都自在的做法',
  文昌: '條理和文字表達',
  天機: '思考與調整步驟的習慣',
}
function masterRows(b, v) {
  const { p, lifeMaster, bodyMaster, triggers, bookTriggers } = v,
    result = []
  for (const [yes, who, star] of [
    [lifeMaster, '命', b.soul],
    [bodyMaster, '身', b.body],
  ]) {
    if (!yes) continue
    const home = b.palaces[b.stars[star]]
    const locator =
      home && seated(home, star)
        ? p === home
          ? '這顆星本來就在這裡，不重複計入。'
          : star + '實際在' + place(home) + '，四化仍按原位查。'
        : '實際星位待核。'
    result.push(
      finding(
        who === '命' ? 'life' : 'body',
        who + '宮另取' + who + '主' + (star || '（待核）'),
        who +
          '宮沒有十四主星，但有' +
          names(triggers) +
          '。依這一種借法，' +
          (star
            ? (who === '命' ? '看你怎麼作決定時' : '看你如何付諸行動時') +
              '，先從' +
              star +
              '的' +
              masterTraits[star] +
              '來觀察。' +
              locator
            : '需要先確認' + who + '主。') +
          (who === '身' && p.role ? '身宮和' + full(p.role) + '同位，這項判斷只用於身宮。' : ''),
        place(p) +
          '見' +
          names(triggers) +
          '。以命宮地支定命主，以生年地支定身主。原書另分中年前後看命主、身主，未定切換歲數。',
        'A128、B69',
        '取星規則與星性延伸',
      ),
    )
  }
  if (names(triggers) !== names(bookTriggers))
    result.push(
      finding(
        'variant',
        '兩套排星表有差異',
        '本頁依盤面上的輔曜判定。若按另一張安星表，這裡' +
          (bookTriggers.length ? '有' + names(bookTriggers) : '沒有這五顆輔曜') +
          (Boolean(triggers.length) !== Boolean(bookTriggers.length) ? '，命身取星會不同。' : '，取法相同。'),
        '盤面見' + (names(triggers) || '無') + '，書表見' + (names(bookTriggers) || '無') + '。',
        'A128、B59–62',
        '排法差異',
      ),
    )
  return result
}

// 只在原圖指定的兩鄰宮與對宮都相符時成立。兩側之一借照，另一側仍須實坐。
const flanks = [
  ['C417', '巳亥', ['紫微', '七殺'], ['天府'], 11, ['天同', '太陰'], ['天機', '天梁']],
  ['C414', '子午', ['七殺'], ['武曲', '天府'], 11, ['太陽', '太陰'], ['天梁']],
  ['C261', '辰戌', ['天同'], ['巨門'], 1, ['紫微', '貪狼'], ['武曲', '破軍']],
  ['C291', '辰戌', ['廉貞', '天府'], ['七殺'], 1, ['太陽', '天梁'], ['太陰']],
  ['C309', '巳亥', ['天府'], ['紫微', '七殺'], 1, ['天機', '天梁'], ['天同', '太陰']],
]
export function flank(b) {
  const get = (r) => b.palaces[at(b.natal, r)],
    life = get(0),
    far = get(6)
  for (const [ref, branch, center, across, r, via, near] of flanks) {
    if (!branch.includes(life.branch) || !pair(life, ...center) || !pair(far, ...across)) continue
    const side = get(r),
      other = get(12 - r),
      source = get(r + 6)
    if (side.main.length || !pair(source, ...via) || !pair(other, ...near)) continue
    return { ref, life, far, side, source, other }
  }
}
function flankRow(b, p) {
  if (![0, 1, 11].includes(p.role)) return
  const f = flank(b)
  if (!f || (p !== f.life && p !== f.side)) return
  const { life, side, other, source, far, ref } = f
  const text =
    side.branch +
    '位的' +
    full(side.role) +
    '向' +
    place(source) +
    '借' +
    names(source.main) +
    '，另一側' +
    place(other) +
    '實坐' +
    names(other.main) +
    '。兩側夾住' +
    life.branch +
    '位的' +
    names(life.main) +
    '。'
  const comment = {
    C417: '所以看紫微、七殺做決定的方式時，也要看兩旁的調和與籌劃。這組夾照本身沒有給出父母吉凶。',
    C414: '書中稱這一型為「朝斗仰斗」，七殺作主，兩旁有日月與天梁相夾。',
    C261: '天同在辰戌，遇到困難以後，有人反而更珍惜已有的福分，也有人做不到。原書還看生年干，不能只由夾照選定一種反應。',
    C291:
      '太陽由交友宮借照，太陰在另一側，形成日月夾命。' +
      (life.branch === '戌' ? '廉貞、天府在戌，還符合天府守垣的位置。' : '辰位不套用戌位的天府守垣。'),
    C309: '這裡機梁從交友一側參照，判讀的中心仍是命宮的天府。',
  }[ref]
  return finding(
    'flank.' + ref,
    '命宮兩旁如何形成夾照',
    text + comment,
    place(life) + '對' + place(far) + names(far.main) + '。' + text,
    ref,
    ref === 'C417' ? '夾照與星性延伸' : '書義整理',
  )
}

// 三合要逐一核實。B104 的優先序和 C263 的破例都要保留。
function pearl(b, v) {
  const { p, q } = v
  const money = b.palaces[at(b.natal, 4)],
    work = b.palaces[at(b.natal, 8)]
  if (
    p.role ||
    p.branch !== '未' ||
    !pair(q, '天同', '巨門') ||
    money.branch !== '卯' ||
    !pair(money, '太陽', '天梁') ||
    work.branch !== '亥' ||
    !pair(work, '太陰')
  )
    return
  const ji = b.natal.fly[3]
  const exception =
    ji.pos === q.pos &&
    ((ji.star === '巨門' && b.natal.stem === '丁') || (ji.star === '天同' && b.natal.stem === '庚'))
  return finding(
    'pearl' + (exception ? '.blocked' : ''),
    '明珠出海的三方條件',
    '命在未，對宮雖有天同、巨門，這裡的關鍵在財帛卯宮的太陽、天梁，還要看官祿亥宮的太陰。日月分從工作與財帛兩面照命。' +
      (exception
        ? '但遷移宮的' + effect(ji) + '是生年忌，這一型不取人緣與長輩助力突出的判詞。'
        : '按這個格局，與人結緣和獲得長輩賞識是較能發揮的兩面。'),
    '未命無主星，丑遷同巨、卯財陽梁、亥官太陰。' +
      b.natal.stem +
      '年' +
      effect(ji) +
      '在' +
      place(b.palaces[ji.pos]) +
      '。',
    'B104、C263',
  )
}

// C387 先驗左右夾財與昌曲照命，再查第二組借照。右弼科只在本例參看。
function pairedAxes(b, p) {
  if (![0, 8, 9].includes(p.role) || b.natal.stem !== '戊') return
  const get = (r) => b.palaces[at(b.natal, r)]
  const life = get(0),
    money = get(4),
    road = get(6),
    work = get(8),
    spouse = get(2),
    home = get(9),
    child = get(3)
  if (
    life.branch !== '亥' ||
    !pair(life, '天相') ||
    !pair(money, '天府') ||
    !seated(get(5), '左輔') ||
    !seated(child, '右弼') ||
    work.main.length ||
    !pair(spouse, '紫微', '貪狼') ||
    !pair(road, '武曲', '破軍') ||
    !seated(road, '文昌') ||
    !seated(spouse, '文曲')
  )
    return
  const proof = '午左輔、申右弼夾未財。巳遷文昌，酉夫文曲借到卯官，會亥命。'
  const complete =
    !home.main.length &&
    pair(child, '天機', '太陰') &&
    ['貪狼', '太陰', '右弼', '天機'].every(
      (star, k) => b.natal.fly[k].star === star && b.natal.fly[k].pos === (k ? child : spouse).pos,
    )
  if (!complete) {
    if (p === home) return
    return finding(
      'literary',
      '昌曲從兩路照命',
      '左右分夾財帛。文昌在遷移正對命宮，文曲和紫微、貪狼在夫妻，經由官祿的借照加入命宮三方。這裡只取昌曲的會照關係。',
      proof,
      'C387',
      '書例對照',
    )
  }
  return finding(
    'twoAxes',
    '工作和居家各借一組星',
    '左右分夾財帛。文昌從遷移照命，夫妻的文曲借到官祿後也來會命。貪狼祿從夫妻借照工作，太陰權、右弼科與天機忌則從子女借到田宅。這個組合把能施展的機會與反覆操心的事一起帶進來，四化齊見仍有牽制。',
    proof + '申子女機陰與右弼借到寅田，生年祿權科忌的原位仍在夫妻和子女。',
    'C387',
    '書例對照',
  )
}

// 開卷後的書例。以發射宮及實際星位驗路徑，沒有用生日或姓名比對。
function lifeExamples(b, v) {
  const { p, q } = v
  if (p.role || !v.double) return
  const get = (r) => b.palaces[at(b.natal, r)]
  const illness = get(5)
  if (
    p.label === '庚子' &&
    pair(q, '天同', '太陰') &&
    illness.stem === '乙' &&
    illness.fly[3].star === '太陰' &&
    illness.fly[3].pos === q.pos
  )
    return finding(
      'direct',
      '心裡怎麼想，說出口就很接近',
      '天同、太陰從午位借到命宮。關鍵在疾厄宮的乙干使太陰化忌，先落遷移，再隨同陰借入命宮。書例把這條路徑解作內心感受容易直接說出來，話和想法之間少了一層修飾。',
      place(illness) + '乙干太陰忌入' + place(q) + '，借至' + place(p) + '。與命宮庚干另起的天同忌分開。',
      'C257、C295',
      '書例對照',
    )
  const work = get(8),
    money = get(4),
    lu = b.natal.fly[0]
  if (
    p.branch !== '丑' ||
    !pair(q, '天同', '巨門') ||
    lu.star !== '天同' ||
    lu.pos !== q.pos ||
    !seated(work, '祿存')
  )
    return
  const support = seated(work, '左輔') && seated(money, '右弼')
  const limits = support && seated(p, '地劫') && seated(money, '地空') && seated(work, '鈴星')
  return finding(
    'twoLu',
    '向外爭取的機會，如何接回工作',
    '遷移宮的天同帶生年祿，和巨門一起借到命宮，官祿又有祿存。這裡取雙祿朝垣，看重往來中的活力和主動開拓。要判斷兩祿能否交流，還要看有沒有實際向外發展。' +
      (support ? '左輔從官祿、右弼從財帛來會，工作上的助力與資源可以相互配合。' : '') +
      (limits ? '但命有地劫、財有地空、官有鈴星，機會能否持續、成果能否留下，仍有變數。' : ''),
    '丑命借未同巨，天同生年祿在遷移，祿存實在官祿。' +
      (support ? '左右分在官財。' : '') +
      (limits ? '命財官另見劫空鈴。' : ''),
    'B184、E138–141',
    '書例對照',
  )
}

// D211 大財飛忌有別於大限命干化忌。限於書例的組合，文昌並不通借。
export function borrowDecade(b, pos, decade) {
  if (!decade || decade.name !== '大限' || decade.pos !== at(b.natal, 4)) return
  const { p, q, double } = borrowing(b, pos)
  if (
    !double ||
    p.role !== 6 ||
    q.label !== '丁卯' ||
    p.label !== '癸酉' ||
    !pair(q, '太陽', '天梁') ||
    !seated(q, '文昌')
  )
    return
  const m = b.palaces[decade.pos],
    f = b.palaces[at(decade, 4)],
    annual = b.natal.fly[3]
  if (
    m.label !== '乙亥' ||
    annual.star !== '文曲' ||
    annual.pos !== m.pos ||
    !seated(m, '文曲') ||
    !seated(m, '太陰') ||
    m.fly[3].star !== '太陰' ||
    m.fly[3].pos !== m.pos ||
    f.stem !== '辛' ||
    f.fly[3].star !== '文昌' ||
    f.fly[3].pos !== q.pos
  )
    return
  return finding(
    'return',
    '大限財帛的文昌忌怎麼回沖',
    '這十年的命宮疊在本命財帛，原有文曲生年忌，乙干又使太陰自化忌。另從大限財帛看，辛干使文昌化忌入本命命宮，書例又借到遷移回沖命宮。這是同一條路徑的兩個步驟，不能多算一顆忌。',
    '本命丁卯陽梁與文昌，癸酉無主星。大命乙亥、大財辛未。',
    'D211',
    '書例對照',
  )
}

// 已核的宮職與星組。借看單星分宮義屬延伸，不繼承實坐、獨守、會煞或同宮格局。
function axis(b, v) {
  const { p, q, recheck, sourceSelf } = v
  const [lu, power, ke, ji] = b.natal.fly
  const has = (e, s) => e.pos === q.pos && e.star === s && seated(q, s)
  const proof = place(p) + '無主星，借' + place(q) + '的' + names(q.main) + '。'
  const read = (key, head, text, ref, extra = '', kind = '星宮延伸') =>
    finding(key, head, text, proof + extra, ref, kind)
  const example = (...args) => read(...args, '書例對照')
  if (
    p.role === 9 &&
    p.label === '己巳' &&
    q.label === '乙亥' &&
    pair(q, '廉貞', '貪狼') &&
    has(lu, '廉貞') &&
    recheck.some((e) => e.k === 1 && e.star === '貪狼')
  ) {
    return example(
      'guard',
      '哪一面接得住機會',
      '子女宮的廉貞有生年祿，對面的田宅宮借來廉貞、貪狼，再按己干查到貪狼化權。這個書例用田宅作為承接這份祿的位置，重點在機會有沒有相應的掌握力。要判斷哪個階段發揮，還要查大限疊到哪一宮。',
      'B150',
      '乙亥廉貞生年祿，己巳借入後貪狼自化權。',
    )
  }
  if (p.role === 11 && pair(q, '天同', '太陰') && q.branch === '子') {
    const two =
      recheck.some((e) => e.star === '太陰' && e.k === 2) &&
      recheck.some((e) => e.star === '天同' && e.k === 3)
    return read(
      'care',
      '長輩如何表達關心',
      '天同這一面看長輩願不願意聽你說、對你的選擇有多寬容。太陰這一面特別看母親與日常照料。兩顆星在子，借到午時不能沿用子位太陰的明亮，也要留意彼此能否接收到對方的關心。' +
        (two
          ? '午宮用庚干重看，太陰化科、天同化忌並見。可以分開觀察長輩願意解釋的事，和談到哪裡仍會掛心。'
          : ''),
      'A17、A27、B94、B100、D140、D157、E373',
      two ? '庚干重查同時見科與忌。' : '',
    )
  }
  if (p.role === 10 && pair(q, '武曲', '貪狼')) {
    const certified = has(ke, '武曲')
    return read(
      'rest',
      '達成目標以後，心能不能停下來',
      '武曲從財帛照來，會把休息和手邊的事做完了沒有連在一起。貪狼又容易在一件事告一段落時找到下一個想投入的興趣。可以回想，忙完以後是享受成果，還是已經在盤算下一個目標？' +
        (certified
          ? '財帛宮的武曲有生年科，先看收支安排是否有條理。借到福德，只用來對照這種安排能否讓人安心。'
          : ''),
      'A14、A31、E176',
      certified ? '武曲生年科實在財帛。' : '',
    )
  }
  if (p.role === 9 && pair(q, '太陽', '巨門') && '寅申'.includes(p.branch)) {
    const pressure = has(ji, '太陽')
    return read(
      'home',
      '住得安定和家人談得攏，分開看',
      '太陽從子女宮照過來，先看家中資源怎麼承接。' +
        (p.branch === '申'
          ? '申位的太陽有資源到手又耗用的說法，不能照搬寅位逐漸累積的解讀。'
          : '寅位的太陽偏向逐漸累積，不能直接套用申位耗用的說法。') +
        '巨門讓另一個問題浮現出來，即使住處已有著落，家人對使用方式和分工也可能各有意見。' +
        (pressure
          ? '太陽的生年忌落在子女宮。若居住安排牽涉晚輩，可先分清誰在操心、誰負責執行，不能據此斷定房產會有損失。'
          : ''),
      'A11、A34、D66、E176',
      pressure ? '太陽生年忌在' + q.label + '，借照回沖原位。' : '',
    )
  }
  if (p.role === 7 && pair(q, '天機', '天梁')) {
    const local = sourceSelf.some((e) => e.star === '天機' && e.k === 3)
    return read(
      'mentor',
      '朋友能出主意，也能當前輩',
      '天機偏向靠專長和點子結識的同伴，討論時反應快，合作中也可能反覆改動。天梁則指能給經驗、照應後輩的人。看這段交情時，可分辨誰適合一起想辦法，誰願意在事情有變時繼續扶持。' +
        (local ? '兄弟宮的天機另有自化忌，這是親近同輩一側的反應，不能一併算成朋友反覆失約。' : ''),
      'A7、A40、D157',
      local ? '天機自化忌留在' + q.label + '。' : '',
    )
  }
  if (p.role === 7 && p.branch === '卯' && pair(q, '太陽', '天梁'))
    return example(
      'east',
      '朋友和手足，互動可以很不同',
      '太陽實在酉，對手足的一面較不顯。借到卯看朋友，太陽轉旺，和朋友相處反而容易熱絡，也較願意付出而不計回報。',
      'C190',
      '太陽酉失輝、借卯旺。',
    )
  if (!p.role && p.branch === '酉' && pair(q, '太陽', '天梁') && has(ji, '太陽') && b.natal.stem === '甲')
    return example(
      'west',
      '向外表現和內在感受',
      '對宮卯位的太陽雖亮，借到酉位看自己時按落陷論，又遇太陽生年忌。書例把兩重牽制合看，單憑這一層還不能指定哪一年發生什麼事。',
      'B116–117',
      '甲年太陽忌在卯。',
    )
  if (
    !p.role &&
    p.label === '乙丑' &&
    q.label === '己未' &&
    b.natal.stem === '戊' &&
    pair(q, '武曲', '貪狼') &&
    has(lu, '貪狼') &&
    sourceSelf.some((e) => e.star === '武曲' && e.k === 0) &&
    sourceSelf.some((e) => e.star === '貪狼' && e.k === 1)
  )
    return example(
      'poise',
      '穩得住，也推得動',
      '在外容易由人情往來打開局面。貪狼生年祿又逢遷移宮自化權，讓人緣有機會接上行動力。武曲同在遷移自化祿，借回來看，給人的印象可以既穩重又有魄力。',
      'B150、B265',
      '貪狼生年祿，己未武曲自祿、貪狼自權。',
    )
  if (
    !p.role &&
    p.body &&
    p.branch === '辰' &&
    q.label === '丙戌' &&
    pair(q, '天機', '天梁') &&
    seated(p, '文曲') &&
    seated(q, '文昌') &&
    sourceSelf.some((e) => e.star === '天機' && e.k === 1) &&
    sourceSelf.some((e) => e.star === '文昌' && e.k === 2)
  )
    return example(
      'debate',
      '如何把思路說清楚',
      '天機、天梁借到命身看分析和辯論。命身原有的文曲仍參與表達，對面天機自化權、文昌自化科，讓說理時的主張更鮮明，層次也更分明。',
      'B269',
      '命身同辰有文曲，遷移丙戌有文昌，機權、昌科均為遷移自化。',
    )
  if (
    p.role === 4 &&
    p.label === '己丑' &&
    q.label === '癸未' &&
    pair(q, '太陽', '太陰') &&
    has(ji, '太陰') &&
    sourceSelf.some((e) => e.star === '太陰' && e.k === 2)
  ) {
    const vault = reservoirs(b).find((x) => x.borrowed && x.target === p.pos)
    if (vault?.rank === 1)
      return example(
        'vault',
        '財帛能否留得住',
        '生年太陰忌落在福德宮，和太陽一同借到財帛。癸未的太陰自化科留在福德，己丑這邊沒有自化，按財帛入庫看。何時能累積，還要看大限命、財、官有沒有化忌引動。',
        'D97、D156–157',
        '財帛丑位無祿存、無生年祿權科混入，己干沒有另起自化。',
      )
  }
  if (
    p.role === 4 &&
    p.label === '辛未' &&
    b.gender === '男' &&
    b.natal.stem === '己' &&
    pair(b.palaces[b.natal.pos], '天府') &&
    pair(q, '武曲', '貪狼') &&
    has(lu, '武曲') &&
    has(power, '貪狼') &&
    seated(q, '左輔') &&
    seated(q, '右弼')
  )
    return example(
      'resources',
      '收入與能留下的部分',
      '這一例把福德宮的武曲祿、貪狼權和左右兩顆輔星一併參看，著重能調度資源。能否累積還要另查行限的忌是否沖照財帛，不能只按這個組合推算金額。',
      'C228',
      '己年男命天府在亥，丑位有武祿、貪權、左右。',
    )
  if (
    p.role === 8 &&
    p.label === '乙丑' &&
    pair(q, '武曲', '貪狼') &&
    has(lu, '貪狼') &&
    p.fly[3].star === '太陰' &&
    p.fly[3].pos === at(b.natal, 3)
  )
    return example(
      'space',
      '工作和住處的距離',
      '夫妻宮的貪狼生年祿可以借照官祿。但官祿又化太陰忌入子女，沖到田宅。書例因此把工作和居住空間能否分開列為另一個問題，不能只看化祿。',
      'E325',
      '貪狼祿在未，乙丑太陰忌入午沖子。',
    )
  if (
    p.role === 7 &&
    p.branch === '酉' &&
    q.label === '辛卯' &&
    pair(q, '紫微', '貪狼') &&
    has(ji, '文昌') &&
    q.fly[3].star === '文昌' &&
    q.fly[3].pos === q.pos &&
    b.palaces[at(b.natal, 11)].fly[3].pos === q.pos
  )
    return example(
      'letters',
      '兩次落在手足一側的文昌忌',
      '父母宮先化忌入兄弟。書例把文昌借到酉位，再從兄弟宮辛干追到借照的文昌，碰到生年忌而擋回。這裡沿用書例的逆水忌說法，和一般成格檢查分開。',
      'B173、D145',
      '文昌實在辛卯，酉無主星。此處追查兄弟宮發出的忌，沒有把辛干移到酉宮。',
    )
}

// 沒有核過的借入分宮判詞，改讀來源宮實際成立的條件。不可對 p 假造一組主星。
const axes = [
  '在陌生環境的反應，和熟悉的人看到的你有哪些差別？',
  '在朋友之間的分工，和手足之間有哪些不同？',
  '工作裡誰做決定，這種分工也會帶回伴侶關係嗎？',
  '家裡的空間和資源如何分給晚輩？',
  '哪些開銷是為了自己喜歡的事？',
  '面對長輩的要求時，你通常如何回應壓力？',
  '自己的行事習慣，在外面容易被看見嗎？',
  '和手足的相處方式，在朋友之間也會出現嗎？',
  '和伴侶分配責任的習慣，會怎麼影響工作？',
  '照顧晚輩的需要會牽動哪些居住安排？',
  '怎樣安排收支，你才比較能放鬆？',
  '你的日常感受，哪些容易和長輩說清楚？',
]
function fromSource(b, v, star) {
  const { p, q } = v
  const field = fieldReading(b, q, star)
  const col = { 0: 2, 8: 3, 4: 4, 2: 5 }[q.role]
  const [pages, tag] = profiles[star]
  const meaning = field?.text || (col && profiles[star][col])
  return {
    id: 'star-' + star + '-' + p.role,
    kind: '星性延伸',
    head: star + '在對宮的作用',
    text: meaning
      ? '先看' + full(q.role) + '實坐的' + star + '。' + meaning
      : star + '從' + full(q.role) + '照來，這裡只參看「' + tag + '」的星性，沒有套用實坐的判詞。',
    proof: place(q) + '實坐' + star + '，' + place(p) + '借照。' + (field?.proof.join('、') || ''),
    ref: field?.ref || 'A' + pages,
  }
}
export function borrowRead(b, pos) {
  const v = borrowing(b, pos),
    { p, q, kind } = v
  const rows = []
  const axesExample = pairedAxes(b, p)
  if (axesExample && kind === 'native') rows.push(axesExample)
  if (kind === 'opposite') {
    const specific = axesExample || lifeExamples(b, v) || pearl(b, v) || axis(b, v)
    if (specific) rows.push(specific)
    else {
      const note =
        p.role === 0
          ? '可以從自己在外的表現回看個性，能否在外地發展還要查遷移宮的四化。'
          : p.role === 2
            ? '借星後仍保留夫妻宮原本沒有主星這項條件，先看兩人的關係如何建立。'
            : ''
      rows.push(
        finding(
          'axis',
          '從' + full(q.role) + '看' + full(p.role),
          note + axes[p.role] + '以下分開看' + q.branch + '位的實際星曜，供' + p.branch + '位參照。',
          place(p) + '借' + place(q) + names(v.stars) + '。',
          p.role === 0 ? 'A128、B75、D136' : p.role === 2 ? 'E74、E253' : 'C190、E176',
          '對宮延伸',
        ),
      )
      rows.push(...v.stars.map((s) => fromSource(b, v, s)))
    }
    const source = borrowLayer(v, b.natal).edges
    if (v.recheck.length || v.sourceSelf.length || source.length) {
      const notes = [
        source.length
          ? '生年' +
            names(source.map(effect)) +
            '落在' +
            place(q) +
            '。' +
            (v.double
              ? source
                  .map((e) =>
                    e.k === 3
                      ? e.star + '的忌借入後回沖' + q.branch + '位。'
                      : e.star + '的' + e.mark + '可借照' + p.branch + '位。',
                  )
                  .join('')
              : '單星只列原位。')
          : '',
        v.sourceSelf.length
          ? q.label + '原有的' + names(v.sourceSelf.map((e) => e.star + '自化' + e.mark)) + '留在原宮。'
          : '',
        v.double
          ? '按' +
            p.branch +
            '宮的' +
            p.stem +
            '干重查，' +
            (v.recheck.length
              ? '借入的主星另見' + names(v.recheck.map(effect)) + '。'
              : '借入的主星沒有再自化。')
          : '',
      ].join('')
      rows.push(
        finding(
          'effects',
          '哪些四化可以一起看',
          notes,
          place(q) + ' → ' + place(p) + '。只重查借入主星，盤上的四化仍標在原位。',
          'D140、D157、E176',
          '四化分層',
        ),
      )
    }
  } else if (kind === 'unknown')
    rows.push(
      finding(
        'missing',
        '對宮資料待核',
        '兩端都沒有可核對的主星，暫不作借星判斷。',
        place(p) + '對' + place(q),
        'A128',
        '資料不足',
      ),
    )
  rows.push(...masterRows(b, v))
  // B265 乙丑、C263 庚年未命等可同時符合 A128。分列特定書例，不覆蓋命主。
  if (kind === 'master' && q.main.length === 2) {
    const alternative = pearl(b, v) || axis(b, v)
    if (alternative)
      rows.push({
        ...alternative,
        kind: '另法對照',
        head: '另法 · ' + alternative.head,
        text: '另有書例按對宮' + names(q.main) + '論命，與前面的借命主法分開看。' + alternative.text,
      })
  }
  const flanked = flankRow(b, p)
  if (flanked) rows.push(flanked)
  return rows
}
