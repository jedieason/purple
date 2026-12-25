import { at, roleOf, full, marks, domains, mod } from './chart.js'
import { reverse } from './patterns.js'
import {
  pivot,
  traceTurns,
  emitFour,
  emission,
  localMarks,
  exchange,
  place,
  birthTurn,
  owned,
} from './turns.js'

export const reading = (id, head, text, proof, ref, kind = '書義整理') => ({
  id: 'turn.' + id,
  head,
  text,
  proof,
  ref,
  kind,
})
const labels = (roles) => roles.map(full).join('、')
const paths = (edges) => edges.map((e) => e.path).join('。')
const interests = [
  '你在外表現的性情，和內在的身心狀態有關。把疾厄再當作起點，它的第六宮是福德，往前還能看到平日的心境。',
  '從手足的角度看生活基礎，會連到你盤中的遷移。若從你的收支看兄弟宮，兄弟宮另有周轉金的意思，兩種問題要分開。',
  '談伴侶本身，要合看夫妻、官祿與交友。官祿在這裡是對方的遷移，交友是對方的疾厄。夫妻宮的第九位是福德，還能從你的心境看兩人如何相處。',
  '從子女的位置看，官祿是他們的本體，父母是他們的氣數位。後一處也關乎你的情緒表達，彼此的反應可以分開觀察。',
  '財帛看錢如何進出，田宅看累積下來的部分。財帛的第十位在兄弟，另指身邊和帳上的周轉金，仍在流動。兩處都談存放，時間長短有別。',
  '從身心狀態往前推，福德反映較早的心念。從疾厄往後看，兄弟是它的氣數位。這裡只對照感受與表現。',
  '從出外活動看，父母是其第六位，夫妻是其第九位。這個角度還能看見兄弟和交友兩個位置互換了角色。',
  '交友的第六位回到命宮。從你的立場看同伴，和從同伴的立場看你，起點不同。工作、婚姻的特殊稱謂要另有相應宮位連結。',
  '工作表面看職責，往內看團隊如何運作。把官祿當第一宮，兄弟是它的疾厄，交友是它的父母。須有工作上的連結才進一步論同事或主管。',
  '看居家，夫妻是它的第六位。從收支看，這一格又和財帛能否累積有關。住家情況與財物留存是同一格的不同用法。',
  '心境的第六位在子女。若把福德當成父母的父母，還需和相應宮位連起來，不能把單一心情直接說成長輩的事。',
  '從父母宮起算，財帛是它的第六位。換成看父母之間的互動，兄弟宮是父母的夫妻位，只有兩邊連得上時才用這個角度。',
]
export function pivotReading(b, g, r) {
  const f = pivot(b, g, r)
  if (!f) return null
  const fields = [
    [f.body, '第六位，本體'],
    [f.work, '第九位，後天表現'],
    [f.store, '第十位，留存'],
    [f.peers, '第八位，交友'],
  ]
  return reading(
    'pivot',
    '從' + full(r) + '出發看十二宮',
    g === b.natal
      ? interests[r]
      : '這一層的' +
          full(r) +
          '疊在本命' +
          full(f.slots[0].natal) +
          '。從這裡看，先看' +
          full(f.body.role) +
          '所代表的基礎，再看' +
          full(f.work.role) +
          '所代表的後續表現。這些是相對位置，沒有改動本命星位。',
    place(b, g, f.pos) +
      '起第一位，為用，屬陽、後天。第六位為體，屬陰、先天。再從第六位起算，其本體在' +
      full(f.innerBody.role) +
      '。' +
      fields
        .map(
          ([s, tag]) => tag + '在' + place(b, g, s.pos) + (g === b.natal ? '' : '，疊本命' + full(s.natal)),
        )
        .join('。') +
      '。',
    'B71–72、E35–42、E49–61、E430、E435、E437、E439–440',
    '宮位關係',
  )
}
const peerSelf = [
  '朋友較願意先花用這筆資源，留下多少還要再看。',
  '資源怎麼分配，較由朋友決定。',
  '朋友先處理自己的需要，仍可能留下一部分。往來中容易反覆解釋。',
  '資源到了對方手中，較難再留給自己。',
]
const stageName = ['起因', '過程', '結果']
export function turnLine(b, g, r, k, d) {
  const route = traceTurns(b, g, r, k, d)
  if (!route.steps.length || route.status === 'incomplete') return null
  const [a, m, z] = route.steps
  const isNatal = g === b.natal
  const own = isNatal && r === 0
  const caseA = own && k === 3 && a.natal === 4 && m?.natal === 7
  const caseB = own && k === 3 && a.natal === 7 && [4, 8, 9].includes(m?.natal)
  const caseD = g === d && r === 7 && k === 3 && a.natal === 4 && m?.natal === 7
  const stopKe = route.stops.some((x) => x.includes('自化科'))
  const stopTrio = route.stops.includes('兩次皆入本命三合')
  const focus = (e) => domains[e.natal]
  const text = []
  if (caseA || caseD) {
    text.push(
      caseA
        ? '自己平常花用會算得仔細，遇到朋友需要時，卻可能願意把錢拿出來。'
        : '這十年的朋友往來先牽動原有收支，資源又從財帛轉回交友。要分清自己負擔的費用和對方拿去使用的部分。',
    )
    if (stopKe) text.push('交友宮自化科，判讀停在款項能否說清楚，不能由此確定還款結果。')
    else if (z?.natal === 0)
      text.push('最後的忌回到命宮。向朋友收回款項，反而可能變成自己一再開口，能否取回還取決於對方。')
  } else if (caseB) {
    text.push(
      '起初像是欠了朋友一份人情。接著朋友把資源帶到' + full(m.natal) + '，重點轉到合作或協助取得成果。',
    )
    if (z)
      text.push(
        '分配時還牽動' + full(z.natal) + '。這條線只能追到分配所涉的範圍，不能單憑落點認定對方會分紅。',
      )
  } else {
    text.push((k === 0 ? '先有投入或機會，連到' : '先有在意的事，牽動') + focus(a) + '。')
    if (m) text.push((k === 0 ? '接著要承擔的部分在' : '再看能從哪裡得到助力，這一步落在') + focus(m) + '。')
    if (z) text.push((k === 0 ? '最後的資源去向與' : '最後還要處理的牽掛與') + focus(z) + '有關。')
  }
  if (stopKe && !caseA && !caseD) text.push('第二步的祿落在交友，同宮自化科，在這裡停止。')
  if (stopKe && (caseA || caseD) && emission(b, b.natal, 7, 3)?.dst === 0)
    text.push('圖上另畫了交友回命的箭頭，這裡依停止條件保留，不把它算成第三步。')
  if (route.friends.length) {
    text.push('事情經過朋友之手，有中途耗用或說法不一的可能。後續只作參考。')
    for (const { local } of route.friends.slice(0, 1)) {
      for (const key of local) text.push(peerSelf[key])
      if (local.length > 1) text.push('交友宮同時有幾種反應，原例沒有排出先後。')
    }
  }
  if (stopTrio)
    text.push(
      '前兩步都在本命的命、財、官，這裡就能收束。' +
        (d
          ? route.overlap.length
            ? '其中有一處疊到大限交友，仍保留較弱的人際牽連。'
            : '另核大限，兩處都沒有疊到大限交友。'
          : '大限重疊要另查。'),
    )
  if (route.status === 'stopped' && !stopTrio && !stopKe)
    text.push(
      a.mode === '自化' || m?.mode === '自化'
        ? '這一步在原宮自化，沒有換到新的發射宮，先停在這裡。'
        : '已回到走過的位置，停止重複推演。',
    )
  const proof =
    route.steps
      .map(
        (e, i) =>
          stageName[i] +
          '由' +
          e.path +
          (isNatal ? '' : '，疊本命' + full(e.natal)) +
          (e.borrow ? '，對面' + full(e.natalOpp) + '可' + e.borrow.relation + '，仍按實坐宮定位' : '') +
          (e.local.length ? '，落宮自化' + e.local.map((x) => marks[x]).join('、') : '') +
          (e.decade !== null && isNatal ? '，疊大限' + full(e.decade) : ''),
      )
      .join('。') +
    '。' +
    route.stops.join('、') +
    '。'
  return {
    ...reading(
      'path.' + k,
      caseA
        ? '平日節省，朋友開口時卻願意付出'
        : caseB
          ? '朋友帶來的機會怎麼分配'
          : caseD
            ? '這十年的人情與款項'
            : k === 0
              ? '從機會看後續負擔'
              : '從牽掛看助力與去向',
      text.join(''),
      proof,
      'B163–164',
      caseA || caseB || caseD ? '書例對照' : '祿忌路徑延伸',
    ),
    route,
  }
}
const trades = {
  internal: '取得和付出都在自己這一側。要看兩處如何配合，不必先歸因於別人。',
  give: '資源往別人那裡去，留下來的事由自己承擔。付出和回收容易不對稱。',
  trade: '看來有所得，代價卻在與別人的往來。涉及借貸或交易時，原本的好處也可能跟著支出走。',
  together: '所得和負擔擠在自己同一個位置，有收也有失，原書對留下成果比較保留。',
  togetherClash: '祿與忌同處，對面又牽動自己一側。原本可能有的助力也受到限制。',
  awayBoth: '好處和責任一同落在對方，自己比較難掌握最後留下的部分。',
  mutual: '對方帶來的兩條線各落在自己不同的地方。可把兩處連起來看對方怎麼參與。',
  sameLoss: '對方給的助力和要求落在自己同一處，接手後可能還有額外成本。',
  mixed: '祿雖然進來，忌卻從另一頭沖到自己。表面的好處和最後承擔的壓力不相稱。',
  reflect: '助力從外面照回，責任則落到自己手裡。要分清對方有沒有實際出力。',
  illusive: '起初像是對方有意幫忙，最後要處理的事卻落回自己。還要看對方的好處究竟照向哪裡。',
  outside: '資源歸到別人一側，壓力卻從對面回來。投入心力後，成果可能由別人使用。',
  peerJob: '朋友把機會帶到工作上，收支也跟著連動。這裡可以看合作與分配所得的關係。',
  peerCash: '朋友從外面帶來機會，財帛宮接下責任。若由朋友實際出資，與自己把錢借出去，是相反的兩種情況。',
  awayClash: '忌入遷移，同時沖命。這一條先看外界要求怎樣回到自己身上。',
  awayGive: '本來像是自己的外出或往來，祿卻去了他人的位置，自己出力也可能讓別人得益。',
  awayIn:
    '對方的祿先到遷移，忌直接入命。原書在談遷移時保留外來協助的可能，前一段卻把忌入命列為不利。兩段有分歧，先不定得失。',
  awayHelp: '朋友可能牽線，但接下來的利益另有去處。還要留意忌所沖的位置。',
  awayOwn: '遷移可供自己或他人使用，只知道忌到了外面，還無法判定最後的得失。',
  outward: '機會先進入自己的範圍，後續又交給他人。原書另看忌沖到哪裡，再判斷自己承受的部分。',
}
export function luJi(lu, ji) {
  const keys = exchange(lu, ji)
  if (!keys.length) return null
  const distinct = keys.filter(
    (id) =>
      !((keys.includes('peerJob') && id === 'mutual') || (keys.includes('peerCash') && id === 'reflect')),
  )
  const conflict =
    (keys.includes('mutual') && keys.includes('mixed')) ||
    (keys.includes('reflect') && keys.includes('mixed'))
  const clash = '忌沖' + full(ji.clash) + '，祿照' + full(lu.clash) + '。'
  return {
    ...reading(
      'exchange.' + keys[0],
      '誰出力，誰得到成果',
      distinct.map((id) => trades[id]).join('') + (conflict ? '入與沖同時符合，原書沒有給單一勝負。' : ''),
      paths([lu, ji]) + '。' + clash + '這一章把命、財、官、田、福、疾歸自己，遷移兩用。',
      'B157、B161–162',
    ),
    keys,
  }
}
const triadMeaning = {
  '4-0': '錢回到自己手上，會想仔細控制日常開銷。有時過分在意小數目，反而忽略整體代價。',
  '0-4': '一面想節省，一面容易提前安排還沒收到的款項。要分開看眼前花用和預計進帳。',
  '4-8': '收支往工作裡去。投入事業可能很費力，回收還要看其他運限是否支持。',
  '8-4': '工作與收入緊扣，常見投入多、回收慢，也有把收入再投入工作的情況。',
  '0-8': '自己願意為工作花很多時間和心力，越忙越難放下。原書另看工作持續性。',
  '8-0': '事情從工作找上自己，較像有必須完成的責任，和主動把心力放進工作不同。',
}
export function triad(lu, ji) {
  if (!lu || !ji) return []
  const key = ji.role + '-' + ji.dst
  const out = []
  if (triadMeaning[key])
    out.push(
      reading(
        'triad.' + key,
        '命、財、官之間的方向',
        triadMeaning[key],
        ji.path + '。同一盤內先讀習性，跨期另核。',
        'B158',
      ),
    )
  if (lu.role === 8 && lu.dst === 4)
    out.push(
      reading(
        'triad.income',
        '工作帶來的收入',
        '資源從工作進入財帛，原書把這一路讀成工作收入的助力。實際能留下多少要另看庫位。',
        lu.path,
        'B158',
      ),
    )
  return out
}
// B155 印306 依「收到射忌的宮」讀圖。D144 再審逆水，不以見生忌直接成格。
const across = [
  ['外出時容易惦記家裡，事情一辦完就想回來。', '對外活動較能持續，也可能把外面的事情當成重心。'],
  ['周轉的錢容易受朋友往來影響，要分清誰實際負擔開支。', '較有利的是發射端的朋友，不能直接當成自己的收益。'],
  [
    '官祿的忌從對面射入，書中一面談工作變動，一面談相處容易受外務影響。',
    '書中另看經營能否穩定。這是工作的方向，不能據此認定感情事件。',
  ],
  ['家裡的資源往外用，原書還提到交際與娛樂的花費。', '外面的往來也可能帶來招待或資源。'],
  ['錢和享受連在一起，閒置的資源也可能想拿來使用。', '對面這股牽動被擋住，仍要留意休閒享受的比重。'],
  ['對面是父母，原書關注長輩為自己操心的情形。', '要分開看父母的發展和自己與人分擔責任的條件。'],
  ['想往外走，也容易對固定不變的安排失去耐性。', '對外經營另有發展空間，命宮自化時不能直接沿用。'],
  [
    '原書把兄弟宮看成財帛的周轉庫，這筆可用資源在同伴之間流動。',
    '受益方偏在兄弟一側，不能把它全部算到自己手上。',
  ],
  [
    '配偶與工作的安排互相牽制，工作也可能得到另一半的實際參與。',
    '兩人在做事上有互相支持的一面。是否有其他感情事件，不能由這一條推定。',
  ],
  ['家中留存與外面的交際支出拉扯，花費容易發生在外。', '同一條線在原書另有留住關係的說法，仍需伴侶宮支持。'],
  ['收支與心裡想要的生活互相拉扯，工作上也可能牽涉交易。', '原書特別區分有進帳和自己再次把錢用出去。'],
  [
    '身心與長輩之間互有牽掛，還需分清問題落在自己或家人。',
    '原書把這項作用放回疾厄的發射端，不能從中判定身體狀況。',
  ],
]
export function outgoing(b, r) {
  const e = emission(b, b.natal, r, 3)
  if (e?.mode !== '射出' || !emitFour(b, b.natal, 0, true) || !emitFour(b, b.natal, r)) return null
  const t = e.dst,
    rev = reverse(b),
    birth = rev.target === e.pos,
    local = localMarks(b, e.pos)
  if (!local) return null
  const ok = birth && rev.ok && !rev.leak
  let note = ok ? across[t][1] : across[t][0]
  if (birth && !ok)
    note += rev.leak
      ? '發射宮無主星，另有借照流失的疑義，先保留。'
      : '雖遇生年忌，另有排除條件，不能改用逆水的解釋。'
  if (ok && localMarks(b, e.from)?.length) note += '發射端另有自化，不能只看接收端的助力。'
  if (local.length)
    note += local.includes(3)
      ? '接收宮又自化忌，原書把來回消耗看得較重。'
      : '接收宮也有自化，原書另看投入後能否留存。'
  return {
    ...reading(
      'opposite.' + t,
      full(r) + '向對宮射出忌',
      note,
      e.path +
        '，回沖' +
        full(r) +
        '。' +
        (birth ? '落點有生年忌。' + rev.blocked.join('、') : '') +
        (local.length ? '對宮自化' + local.map((k) => marks[k]).join('、') + '。' : ''),
      'B155、D142–145',
    ),
    ok,
    birth,
    local,
  }
}
// D122–124。只取成對的生年星。不將同軸但不同來源的星無條件合併。
export function barriers(b, r) {
  const n = b.natal,
    fly = emitFour(b, n, 0, true)
  if (!fly || ![0, 4, 8, 9, 5, 10].includes(r)) return []
  const out = []
  for (const [a, t, key, meaning] of [
    [1, 3, 'power', '權在自己這一側，能把對面的阻力擋在外面。'],
    [3, 0, 'keep', '忌在自己一側，反而有把對面資源隔在外面的可能。'],
    [1, 0, 'hold', '權在內，對面的資源不容易直接到手。'],
    [0, 3, 'save', '原書用命遷的收支來說明，自己有資源，外面的牽掛沒有把它帶走。'],
  ]) {
    const left = fly[a],
      right = fly[t]
    if (left.dst !== r || left.pos !== right.opp || (key === 'save' && r !== 0)) continue
    const endpoints = [left.pos, right.pos]
    const axis = endpoints.map((p) => emitFour(b, n, roleOf(n, p)))
    if (!axis.every(Boolean)) continue
    const breaks = axis.flat().filter((e) => endpoints.includes(e.pos))
    const strict = !breaks.length
    const relaxed = key === 'power' && !strict && !breaks.some((e) => e.k === 3)
    const proof = paths([left, right]) + '。' + (strict ? '兩端無自化或對射。' : paths(breaks) + '。')
    out.push({
      ...reading(
        'barrier.' + key,
        '對面這股力量能否進來',
        strict
          ? meaning
          : relaxed
            ? '按兩端都安靜的讀法，條件不足。另一段另許非忌的自化或射出，仍保留兩種解釋。'
            : '這條線又發生自化或射出，不能用兩端互不往來的解釋。',
        proof,
        'D122–123',
      ),
      strict,
      relaxed,
    })
  }
  return out
}
// B139–141 按先有的生年組合，再查同位自化。不能把任何轉入祿當生年祿。
const mixedBirth = [
  [
    '01',
    [
      '資源來得快也用得快，仍有主導權。',
      '主導力量相互抵銷，剩下可以動用的資源。',
      '比較能把能力表達出來，向外發展。',
      '資源跟著付出走，留下責任與操勞。',
    ],
  ],
  [
    '02',
    [
      '資源去得快，留下外在的體面。',
      '有力氣把能力表現出來。',
      '對外的名聲淡去，手上還有可運用的資源。',
      '資源跟著負擔走，外表還維持得住。',
    ],
  ],
  [
    '03',
    [
      '兩祿相抵仍有忌，表面往來不等於有所得。',
      '主導與負擔交纏，取得資源較費力。',
      '錢或資源花出去，表面仍維持體面。',
      '還要留意對面受沖的位置。',
    ],
  ],
  [
    '12',
    [
      '有機會把實力帶到外面，也能得到協助。',
      '主導的力量相抵，留下能被看見的表現。',
      '外在表現收斂下來，仍有決定權。',
      '周轉費力，仍有得到別人協助、留下一些餘裕的可能。',
    ],
  ],
  [
    '13',
    [
      '負擔仍在，卻可能先周轉資源去幫別人。',
      '權的力量相抵，結果偏向徒勞。',
      '雖然外表維持得住，背後仍有辛苦。',
      '忙於應付之外，對面也會承受壓力。',
    ],
  ],
  [
    '23',
    [
      '資源跟著負擔離開，表面還維持得住。',
      '容易有不同聲音，應對時仍能保持風度。',
      '求名不容易如願，反而可能添了爭議。',
      '外在形象仍在，心情和事情的好壞容易反覆。',
    ],
  ],
]
export function mixed(b, r) {
  const edges = emitFour(b, b.natal, 0, true)?.filter((e) => e.dst === r),
    local = localMarks(b, at(b.natal, r))
  if (edges?.length !== 2 || local?.length !== 1) return null
  const key = edges.map((e) => e.k).join(''),
    k = local[0],
    meaning = mixedBirth.find((a) => a[0] === key)?.[1][k]
  // B141 印278 對生年祿忌同宮另有限制，不能反套至其他來源。
  if (!meaning || (key === '03' && !['己', '辛'].includes(b.natal.stem))) return null
  const self = emission(b, b.natal, r, k)
  return reading(
    'mixed.' + key + '.' + k,
    '兩個生年四化遇到自化' + marks[k],
    meaning,
    paths([...edges, self]) + '。源於同一組生年四化，單看一顆星的意思要一起校正。',
    'B139–141',
  )
}
export function related(b, r) {
  const n = b.natal,
    edges = emitFour(b, n, r)
  if (!edges) return []
  const [lu, , , ji] = edges
  const out = []
  const add = (key, head, text, es, ref) => out.push(reading(key, head, text, paths(es) + '。', ref))
  if (r === 0 && b.stars.破軍 === n.pos) {
    // C420 圖例所稱的「三轉」是軸線的次序，無祿忌交替。
    const axes = [
      ['破軍', '天相'],
      ['巨門', ''],
      ['貪狼', ''],
      ['太陰', ''],
      ['七殺', '天府'],
      ['天梁', ''],
    ]
    const roles = [0, 7, 8, 9, 4, 5]
    if (
      axes.every(
        ([a, z], i) =>
          b.palaces[at(n, roles[i])].main.includes(a) &&
          (!z || b.palaces[at(n, roles[i] + 6)].main.includes(z)),
      )
    ) {
      out.push(
        reading(
          'axes',
          '從行事方式看人際和收支',
          '命宮的破軍看自己如何做事，遷移的天相看對外怎麼應對。看工作方式要換到官祿的貪狼，另一端是伴侶。收支則合看財帛的七殺和福德的天府，分辨動用和留存。',
          roles
            .map((r, i) => axes[i][0] + '在' + full(r) + '，對宮' + full(mod(r + 6)) + (axes[i][1] || ''))
            .join('。') + '。這裡按六條軸線對照，沒有另發四化。',
          'C420',
          '星盤結構',
        ),
      )
    }
  }
  if ([0, 1, 2, 3, 7, 11].includes(r) && [0, 1, 2, 3, 7, 11].includes(ji.dst) && ji.dst !== r) {
    const back = emission(b, n, ji.dst, 3)
    if (back?.dst === r && (ji.dst === 0 || r === 0))
      add(
        'mutual.' + ji.dst,
        '兩邊都在意對方的反應',
        '雙方的忌各自從本宮出發，又落到對方。這種反覆可能是彼此照顧，也可能是相互干涉。要看雙方實際如何回應，方向改變後不能沿用同一判斷。',
        [ji, back],
        'D184',
      )
  }
  if (r === 2 && ji.star === '廉貞' && ji.dst === 0)
    add(
      'care.boundary',
      '關心與代替對方決定之間',
      '夫妻宮的廉貞忌進命，書中用伴侶對行動的期待來解釋。若彼此對能做主的範圍看法不同，管束感會比較明顯。能否轉成關心取決於雙方做法，星位不會因此變成化祿。',
      [ji],
      'E261、D184',
    )
  if (r === 0 && ji.dst === 2) {
    const back = emission(b, n, 2, 3)
    if (back)
      add(
        'spouse',
        '關心是否能讓對方感受到',
        back.dst === 0
          ? '你和對方都把心力放在對方身上。兩邊同時成立時，原書也有放不下彼此的讀法。'
          : '自己容易因為太在意而反覆過問，未見同樣的方向回來，不代替對方判斷心意。',
        [ji, back],
        'B144',
      )
  }
  if (r === 2 && lu.dst === 4 && ji.dst === 6)
    add(
      'spouseCash',
      '兩個人怎麼處理開銷',
      '財帛是夫妻的夫妻位，遷移在這裡牽動外出。原書分看一起出門的開銷、替伴侶負擔，以及各自動用款項的習慣。',
      [lu, ji],
      'B145',
    )
  if ([2, 3, 11].includes(r) && ji.dst === 0) {
    const pair = emitFour(b, n, 0)
    if (pair) {
      const a = pair[0].mode === '自化',
        z = pair[0].mode === '射出',
        person = { 2: '伴侶', 3: '孩子', 11: '父母' }[r]
      add(
        'care.' + r,
        person + '的叮嚀，你怎麼回應',
        person +
          '較容易把注意力放到你身上。' +
          (a ? '命宮自化祿時，自己有主見，未必照著對方的意思做。' : '') +
          (z ? '命宮向外射祿，離開熟悉環境時，對方比較難干預。' : '') +
          (!a && !z ? '書中提到較願意聽從的可能，還要看平日實際相處。' : ''),
        [ji, pair[0]],
        { 2: 'E245', 3: 'E345', 11: 'E389' }[r],
      )
    }
  }
  if (r === 4 && ji.dst === 0) {
    const text =
      lu.dst === 11
        ? '對自己節省，遇到待客、門面卻較願意花費。'
        : lu.dst === 4
          ? '財帛又自化祿，手邊的錢較容易流動。'
          : [6, 1, 7].includes(lu.dst)
            ? '涉及外出或與人來往，花錢時可能反而大方。'
            : '是否節省還需看祿到哪裡，單憑忌入命不足以認定。'
    add('hosting', '自己花用和對外花用', text, [ji, lu], 'D207')
  }
  if (r === 7 && ji.dst === 0 && lu.dst === 4)
    add(
      'friends',
      '朋友帶來資源，也有期待',
      '錢和人情同時連到你。原書的這個方向把朋友看成主動提供資源的一方，不能反推成自己應該出資。',
      [ji, lu],
      'B146',
    )
  if (r === 8 && [1, 7].includes(ji.dst)) {
    const team = ji.dst === 1
    add(
      'staff.' + ji.dst,
      team ? '工作中的內部分工' : '工作與主管的關係',
      team
        ? '兄弟在此是官祿的第六位，讀作公司內部。' +
            ({
              天機: '不同想法容易形成小圈子，協調成本較高。',
              廉貞: '重點在行政作業與流程容易紊亂。',
              武曲: '重點在內部經手錢款的責任，不據此指認他人。',
            }[ji.star] || '先看工作流程及同事如何協調。')
        : '交友是官祿的父母位。由工作發出的這一條才讀成上司或雇主之間的配合問題。',
      [ji],
      'E330、E435',
    )
  }
  if (r === 8 && [3, 9].includes(ji.dst))
    add(
      'partners',
      '合作時由誰負責',
      '由工作這一端連到子女或田宅，這一對宮位才借來看合夥分工。原書對共同出資較保留，沒有合夥情境時不推斷實際得失。',
      [ji],
      'E310',
    )
  if (r === 1 || r === 7) {
    const work = emission(b, n, 8, 3)
    if (work?.dst === r)
      add(
        'workLink.' + r,
        '同一宮位的工作含義',
        r === 1
          ? '從官祿的角度，這裡談的是單位內部協調，不能據此說手足有問題。'
          : '因為有官祿的忌直接到這裡，才另外看主管和雇主。日常交友仍分開解讀。',
        [work],
        'E435',
      )
  }
  if (r === 3 || r === 9) {
    const partner = emission(b, n, 2, 3)
    if (partner?.dst === r)
      add(
        'relationship',
        '與伴侶的互動連到這裡',
        '這條由夫妻宮發出，才把子女與田宅這條軸放到兩人的相處中看。只有子女宮受忌，不能認定有第三人。',
        [partner],
        'C474–475、D208',
      )
  }
  if (r === 2 && edges.some((e) => e.dst === 1)) {
    add(
      'inlaws',
      '從伴侶的角度看長輩',
      '兄弟宮同時是伴侶的父母位。夫妻宮有四化直接到這裡，才把這條線放到對方家庭中看。原來的手足關係仍是另一個問題。',
      edges.filter((e) => e.dst === 1),
      'E439–440',
    )
  }
  const parents = r === 11 ? 1 : r === 10 ? 0 : null
  if (parents !== null && edges.some((e) => e.dst === parents)) {
    const family =
      r === 11
        ? '父母宮的夫妻位在兄弟。這裡有父母宮的直接連結，才可從母親的角度看兄弟宮。不能只因兄弟宮本身有忌就指向母親。'
        : '福德的夫妻位在命宮。若問題涉及祖輩，這條連結才讓命宮兼作祖母的觀察位置。'
    add(
      'family.' + r,
      '同一格在家人之間的角色',
      family,
      edges.filter((e) => e.dst === parents),
      'C476、E439–440',
    )
  }
  return out
}
export function natalTurns(b, r, d) {
  if (!pivot(b, b?.natal, r)) return []
  const rays = emitFour(b, b.natal, r)
  if (!rays) return []
  const [lu, , , ji] = rays
  const out = [
    ...related(b, r),
    ...repeatedSource(b, r),
    sharedTarget(b, r),
    ...quadrants(b, r),
    mixed(b, r),
    ...barriers(b, r),
    outgoing(b, r),
    ...triad(lu, ji),
    luJi(lu, ji),
  ]
  for (const k of [0, 3]) {
    const p = birthTurn(b, k)
    if (p && p[0].dst === r)
      out.push(
        reading(
          'birth.' + k,
          k === 0 ? '得到之後，負擔在哪裡' : '牽掛裡還有哪些助力',
          k === 0
            ? '生年祿所在的宮位再發忌，取得資源以後，還會在' + full(p[1].dst) + '所代表的事情上費心。'
            : '從生年忌所在的位置再找祿，會連到' +
                full(p[1].dst) +
                '。它提示可用的方向，原有的負擔仍要處理。',
          paths(p) + '。',
          'D108–109',
          '生年轉化延伸',
        ),
      )
  }
  return [
    ...out,
    turnLine(b, b.natal, r, 3, d),
    turnLine(b, b.natal, r, 0, d),
    pivotReading(b, b.natal, r),
  ].filter(Boolean)
}
// B170 印336。發射宮前二或後二也把忌送到同一格才算。下圖兩忌同入而沒有射出。
export function sharedTarget(b, r) {
  const n = b.natal,
    ray = emission(b, n, r, 3)
  if (ray?.mode !== '射出') return null
  const others = [mod(r - 2), mod(r + 2)].map((x) => emission(b, n, x, 3)).filter((e) => e?.pos === ray.pos)
  if (!others.length) return null
  const text = others
    .map((e) =>
      r === 4 && e.role === 2
        ? '財帛直接射到福德，夫妻也把忌送到福德。婚後支出和享受可能牽動兩人，原例也保留伴侶協助收支的一面。'
        : r === 2 && e.role === 0
          ? '夫妻直接射到官祿，命宮也有忌入官祿。原書另有伴侶帶來工作機會的讀法。'
          : full(e.role) + '也指向同一個位置，這一側可能對' + full(r) + '的事提供協助。',
    )
    .join('')
  return reading(
    'shared',
    '兩條忌指向同一宮時的例外',
    text + '仍須保留原來的壓力，不能把所有忌都反讀成祿。',
    paths([ray, ...others]) + '。',
    'B170',
  )
}
export function quadrants(b, r) {
  const e = emission(b, b.natal, r, 3)
  if (!e) return []
  const rows = []
  const zone = (z) => ('寅申巳亥'.includes(z) ? '馬' : '辰戌丑未'.includes(z) ? '庫' : '正')
  const a = zone(b.palaces[e.from].branch),
    z = zone(b.palaces[e.pos].branch)
  const detail = {
    '0-2': '忌進夫妻，對面受沖的是官祿，原書在這裡關注工作。',
    '4-11': '忌進父母，父母又是官祿四正之一，還要看工作的留存條件。',
    '7-3': '忌進子女，對面是田宅。從財帛看田宅是第六位，這樣才連到財庫。',
  }[r + '-' + e.dst]
  if (detail)
    rows.push(
      reading(
        'four.' + r,
        '先找忌落在哪一組宮位',
        detail,
        e.path + '，沖' + full(e.clash) + '。',
        'B159、D209',
      ),
    )
  if (a === '庫' && z === '馬')
    rows.push(
      reading(
        'storeRoad',
        '留存和變動兩種力量',
        '發射宮在四庫，忌卻進了四馬。原書把原有積累先經過變動、之後才可能另有發展的說法留在這一類。' +
          (r === 0 && e.dst === 8 ? '命宮向官祿的例子，特別談到經營初期的本金消耗。' : ''),
        e.path + '。',
        'B159',
      ),
    )
  if (a === '正' && z === '馬')
    rows.push(
      reading(
        'road',
        '變動的起點',
        '子午卯酉發出的忌落在寅申巳亥，書中著重臨時變動和之後回復的可能。單憑這一條不能決定何時出門。',
        e.path + '。',
        'B171',
      ),
    )
  return rows
}

// B174 印344–345。只取發射端祿忌之一自化、另一化外送。落點再自化另論。
// 權科只可作落點條件。保留加重和減輕同見，不能先互相抵銷。
export function repeatedSource(b, r) {
  const n = b.natal
  const rays = emitFour(b, n, r),
    birth = emitFour(b, n, 0, true)
  if (!rays || !birth) return []
  const out = []
  for (const k of [0, 3]) {
    const a = rays[k],
      z = rays[3 - k]
    if (a.mode !== '自化' || z.mode === '自化') continue
    const enters = owned.includes(z.dst),
      hits = z.k === 3 && owned.includes(z.clash)
    if (!enters && !hits) continue
    const local = localMarks(b, z.pos)
    if (!local) continue
    const extra = birth[3 - k].pos === a.from
    const notes = []
    if (r === 2 && [0, 9].includes(z.dst))
      notes.push(
        '夫妻宮自身的反應又連到命遷或子田，相處中容易把個人安排和家庭安排混在一起。不能憑這一條判定關係會結束。',
      )
    else if (r === 4)
      notes.push(
        enters
          ? '收支雖回到自己一側，原書在財帛先自化的條件下，反而提醒留存可能不足。'
          : '財帛先自化，另一端再受沖。即使有進出，經手的錢也不一定能留下。',
      )
    else
      notes.push(
        '起點已經自化，另一條又牽動自己的宮位。即使落在通常看作能留下成果的地方，也不能直接沿用一般的收藏說法。',
      )
    if (extra) notes.push('發射宮又遇相反的生年祿忌，原書把這一層看得較重。')
    if (local.length) notes.push('落點另有自化，原書又有減輕的說法。')
    if (extra && local.length) notes.push('兩個條件並見，未指定誰優先。')
    out.push({
      ...reading(
        'source.' + k,
        '先分清是哪一端自化',
        notes.join(''),
        paths([a, z, ...(extra ? [birth[3 - k]] : [])]) +
          (hits ? '，沖' + full(z.clash) : '') +
          '。' +
          (local.length ? '接收端另有自化' + local.map((i) => marks[i]).join('、') + '。' : ''),
        'B174',
      ),
      extra,
      local,
      enters,
      hits,
    })
  }
  return out
}
