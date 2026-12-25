import { axisRules } from './axis.js'
// 有些條文要同時知道兩個命盤和兩個以上的飛化。不能存成單一「起點、終點」判詞。
import { at, full, roleOf, branches } from './chart.js'
const band = (r, a) => r === a || r === a + 6
const peer = (r) => band(r, 1)
const assets = (r) => band(r, 4)
const family = (r) => band(r, 3)
const local = (p, k) => p.fly[k].pos === p.pos
const describe = (g, p, e, target) =>
  g.name +
  full(roleOf(g, p.pos)) +
  '（' +
  p.label +
  '）' +
  e.star +
  '化' +
  e.mark +
  '入' +
  target.name +
  full(roleOf(target, e.pos)) +
  '（' +
  branches[e.pos] +
  '）'
const road = (i) => '寅申巳亥'.includes(branches[i])

// E118–121，實入和對照分列，每一層都使用該層遷移宮的宮干。
export function travelLinks(b, g, targets) {
  const p = b.palaces[at(g, 6)]
  return targets.flatMap((target) => {
    const parent = at(target, 11)
    const rays = p.fly.filter((e) => e.pos === parent || e.opp === parent)
    if (!rays.length) return []
    const direct = rays.filter((e) => e.pos === parent)
    const marks = rays.map((e) => e.k)
    return [
      {
        target: target.name,
        road: road(parent),
        direct: direct.map((e) => e.k),
        marks,
        proof: rays.map((e) => describe(g, p, e, target) + (e.pos === parent ? '' : '，照父母宮')).join('、'),
        rank: marks.includes(0) && marks.includes(3) ? 3 : marks.some((k) => k === 0 || k === 3) ? 2 : 1,
      },
    ]
  })
}

export function peerLinks(b, g, upper) {
  const p = b.palaces[at(g, 4)],
    life = b.palaces[g.pos]
  const links = []
  for (const a of [...upper, g]) {
    if (peer(roleOf(a, p.fly[3].pos))) links.push({ mode: 'cash', proof: describe(g, p, p.fly[3], a) })
  }
  if (g !== b.natal) {
    const j = life.fly[3],
      r = roleOf(g, j.pos)
    for (const a of upper) {
      const u = roleOf(a, j.pos)
      if ((assets(u) && peer(r)) || (peer(u) && assets(r)))
        links.push({ mode: 'overlap', proof: describe(g, life, j, a) + '，疊' + g.name + full(r) })
      if (roleOf(a, g.pos) === 4 && (peer(u) || peer(r)))
        links.push({
          mode: 'life',
          proof: g.name + '命宮在' + a.name + '財帛，' + describe(g, life, j, peer(u) ? a : g),
        })
    }
  }
  return links
}
export function homeLinks(b, d) {
  const n = b.natal
  const out = []
  const check = (g, r, target, to) => {
    const p = b.palaces[at(g, r)],
      e = p.fly[3]
    const opposite = e.opp === at(target, to)
    if (opposite || e.pos === at(target, to))
      out.push({
        opposite,
        proof: describe(g, p, e, target) + (opposite ? '，沖' + target.name + full(to) : ''),
      })
  }
  if (!d) {
    check(n, 4, n, 9)
    check(n, 9, n, 4)
  } else {
    check(d, 4, n, 9)
    check(d, 4, d, 9)
    const a = b.palaces[d.pos],
      e = a.fly[3],
      r = roleOf(n, e.pos),
      s = roleOf(d, e.pos)
    if ((assets(r) && family(s)) || (family(r) && assets(s))) {
      const opposite = (assets(r) ? r === 10 : r === 3) || (assets(s) ? s === 10 : s === 3)
      out.push({
        opposite,
        proof:
          describe(d, a, e, n) +
          '，疊大限' +
          full(s) +
          '，沖本命' +
          full(roleOf(n, e.opp)) +
          '及大限' +
          full(roleOf(d, e.opp)),
      })
    }
    if (d.pos === at(n, 4)) {
      check(d, 0, n, 9)
      check(d, 0, d, 9)
    }
  }
  return out
}

export function relations(c, add, nodes) {
  const { b, decade: d, year: y } = c,
    n = b.natal
  const house = (a, r) => b.palaces[at(a, r)]
  const bro = house(n, 1),
    peers = house(n, 7),
    fortune = house(n, 10),
    cash = house(n, 4),
    chief = house(n, 0)
  const proof = (p, k) => describe(n, p, p.fly[k], n)
  const same = (p, k, r) => p.fly[k].pos === at(n, r)
  axisRules(b, add)
  const spirit = fortune.fly[3]
  const parent = house(n, 11)
  if (n.fly[3].pos === parent.pos) {
    const keys = parent.fly.filter((e) => local(parent, e.k) && e.k !== 3).map((e) => e.k)
    if (keys.length)
      add(
        'parent.reply',
        'natal',
        [0, 5, 6],
        '話說出口之後的反應',
        '情緒來得快，說話容易刺到人。' +
          (keys.includes(1) ? '自化權時，事後可能另找話題試著拉回氣氛。' : '') +
          (keys.some((i) => i !== 1) ? '自化祿或科時，開頭的語氣可能重，收尾卻能比較圓融。' : ''),
        '父母宮生年忌，' + keys.map((i) => proof(parent, i)).join('、'),
        'D54',
        { keys },
      )
  }
  const concern = [
    n.fly[3].pos === fortune.pos ? '生年忌入福德' : '',
    local(fortune, 3) ? '福德自化忌' : '',
    spirit.opp === fortune.pos ? '福德射忌沖回本宮' : '',
  ].filter(Boolean)
  const strain = ['地空', '地劫', '擎羊', '陀羅', '火星', '鈴星', '天刑'].filter(
    (s) => b.stars[s] === fortune.pos,
  )
  if (concern.length || strain.length)
    add(
      'rest.pressure',
      'natal',
      [6],
      '小事為什麼掛在心上',
      (concern.length ? '對自己的看法相當堅持。' : '') +
        '有時事情已經過去，心裡還在反覆想。書中也提到，處理事情的方式改變後，這份煩惱會跟著變。',
      [...concern, ...strain.map((s) => s + '坐福德')].join('、'),
      'E199、D104',
      { concern, strain },
    )
  const exchange = [0, 3].filter((k) => peers.fly[k].pos === n.fly[3 - k].pos)
  if (exchange.length)
    add(
      'peers.exchange',
      'natal',
      [0, 5],
      '交友與原有的牽掛交會',
      '交友宮帶來的機會和原本的牽掛落在同一處，或是原本順手的事遇到人際壓力。先看實際牽動的宮位，不能把所有往來都當作助力。',
      exchange.map((k) => proof(peers, k) + '，同見生年' + n.fly[3 - k].mark).join('。'),
      'E441',
      { exchange },
    )
  if (
    n.fly[3].pos === peers.pos &&
    peers.fly[3].star === '巨門' &&
    [0, 4, 8, 9].includes(roleOf(n, peers.fly[3].pos)) &&
    !peers.fly.slice(0, 3).some((e) => e.pos === peers.fly[3].pos) &&
    !(same(peers, 3, 0) && chief.main.length === 2 && !house(n, 6).main.length)
  )
    add(
      'peers.separate',
      'natal',
      [0, 5],
      '與人往來也能得到回應',
      '交友宮的巨門忌回到自己能掌握的宮位，且和同一宮發出的祿、權、科分開。原書在這組條件下較看好付出後的回應。',
      '僕役生年忌，' + proof(peers, 3) + '，與該宮所發祿權科分開。',
      'D95',
    )

  if (same(fortune, 3, 4) && n.fly[3].pos === cash.pos && !cash.fly.some((e) => e.pos === cash.pos))
    add(
      'rest.keep',
      'natal',
      [3, 6],
      '在意利潤，也願意花在自己身上',
      '財帛有生年忌又無自化，書例先看對利潤的重視。福德的忌回到財帛，另提到願意把錢花在自己的享受上。',
      proof(fortune, 3) + '，本財有生年忌且沒有自化。',
      'B259',
      { star: spirit.star },
      'conditional',
    )
  if (same(bro, 3, 5)) {
    const own = same(chief, 3, 11)
    add(
      'siblings.parents',
      'natal',
      [5],
      '同一對父母，手足的連結有差異',
      '原書以兄弟宮的忌沖父母，解釋手足和父母之間緣分較淡。' +
        (own ? '命宮的忌卻進父母宮，原例就用這個差異說明本人的牽掛。' : '') +
        '這是書中一張命例的對照，不能單憑它判定手足人數。',
      proof(bro, 3) + '，沖父母。' + (own ? proof(chief, 3) : ''),
      'B172',
      { own },
      'conditional',
    )
  }
  if (!bro.main.length && n.fly[3].pos === peers.pos && same(bro, 3, 6) && same(chief, 3, 7))
    add(
      'siblings.distance',
      'natal',
      [5],
      '手足間比較難親近',
      '兄弟宮本身沒有主星，對面又有生年忌。命宮和兄弟宮兩邊的忌互相沖到對方，書中才加重緣分較淡的判斷。',
      '兄弟空宮，僕役坐生年忌。' + proof(bro, 3) + '，' + proof(chief, 3),
      'B172',
    )
  if (n.fly[3].pos === bro.pos && local(bro, 3) && same(bro, 0, 0) && same(bro, 1, 4))
    add(
      'siblings.return',
      'natal',
      [3, 5],
      '付出與回報可以同時存在',
      '這裡雖有兩重牽掛，兄弟宮的祿和權也分別回到命、財。原書把回報與可能要替人承擔的損失一起看。',
      '兄弟宮生年忌又自化忌，' + proof(bro, 0) + '，' + proof(bro, 1),
      'D95–96',
    )
  if (n.fly[3].pos === peers.pos) {
    const j = peers.fly[3]
    const borrowed = j.pos === n.pos && chief.main.length === 2 && house(n, 6).main.length === 0
    if (j.star === '巨門' && same(peers, 3, 6) && peers.stem === '丁')
      add(
        'peers.words',
        'natal',
        [0, 5],
        '幫忙也可能引來爭議',
        '原書把交友宮的生年忌看成容易替人付出。這裡又有巨門忌進遷移，額外留意在外往來時的口舌。',
        '僕役宮生年忌，' + proof(peers, 3),
        'D95',
      )
    if (borrowed)
      add(
        'peers.borrow',
        'natal',
        [0, 5],
        '付出之後，別人的回應不一',
        '命宮有兩顆主星，能借到對面沒有主星的遷移宮。書中在這個條件下提醒，有的人會回報，有的人未必，甚至可能產生爭議。',
        '僕役宮生年忌，' + proof(peers, 3) + '，命宮雙星借至空遷移。',
        'D95',
      )
  }
  const cashPeer = peerLinks(b, n, [])
  const peerLimit = d ? peerLinks(b, d, [n]) : []
  for (const [scope, links] of [
    ['natal', cashPeer],
    ['decade', peerLimit],
    ['year', d && y ? peerLinks(b, y, [n, d]) : []],
  ]) {
    if (!links.length) continue
    const repeat =
      scope === 'year' &&
      cashPeer.some((e) => e.mode === 'cash') &&
      peerLimit.some((e) => e.mode === 'cash') &&
      links.some((e) => e.mode === 'cash')
    add(
      'cash.peers.' + scope,
      scope,
      [3],
      repeat ? '三層收支都牽涉他人' : '代付和借貸中的人情壓力',
      '原書所指的是把錢交給別人處理的情境，包括代付、借款和合資。' +
        (repeat
          ? '本命、大限和流年的財帛都飛到兄友線，這一年特別強調交付後難以收回的情形。'
          : '這條只在涉及他人經手時適用。'),
      (repeat ? [...cashPeer, ...peerLimit, ...links] : links).map((v) => v.proof).join('。'),
      'E164',
      { repeat, modes: links.map((v) => v.mode) },
    )
  }
  for (const [scope, g] of [
    ['natal', null],
    ['decade', d],
  ]) {
    if (scope === 'decade' && !g) continue
    const paths = homeLinks(b, g)
    if (!paths.length) continue
    const severe = paths.some((e) => e.opposite)
    add(
      'cash.house.' + scope,
      scope,
      [3, 5],
      severe ? '居家與積蓄的牽制較強' : '家庭開銷牽動積蓄',
      '書中把財帛和田宅的化忌連在一起看，關注的是錢進來後能否留下。' +
        (severe ? '其中有忌沖到財帛或田宅，按較重的情形看。' : '這裡是忌入，程度比直接沖到財帛或田宅輕。') +
        '單靠命盤無法認定實際房屋有問題。',
      paths.map((e) => e.proof).join('。'),
      'E166',
      { severe },
    )
  }
  for (const [g, scope] of [
    [n, 'natal'],
    [d, 'decade'],
  ]) {
    if (!g) continue
    const p = house(g, 1)
    for (const a of g === n ? [n] : [n, d]) {
      if (p.fly[0].pos !== at(a, 9) || p.fly[3].pos !== at(a, 11)) continue
      const light = g === d && a === d
      add(
        g === n ? 'siblings.swings' : light ? 'siblings.local' : 'siblings.cross',
        scope,
        [3, 5],
        '兄弟宮兩條線牽動收支',
        '同一個兄弟宮的祿入田宅、忌入父母。' +
          (light
            ? '兩個落點都按大限盤看，原書把這一種的財務起伏列得較輕。'
            : g === n
              ? '原書把這組結構列為收支起伏較大，年幼時另有不同解釋。'
              : '從大限飛入本命盤，書中尤其看重這段時間的收支起伏。'),
        describe(g, p, p.fly[0], a) + '，' + describe(g, p, p.fly[3], a),
        'B168',
        { light },
      )
    }
  }
  for (const [g, scope] of [
    [n, 'natal'],
    [d, 'decade'],
    [d && y, 'year'],
  ]) {
    if (!g) continue
    const links = travelLinks(b, g, g === n ? [n] : g === d ? [n, d] : [n, d, y].filter(Boolean))
    if (!links.length) continue
    const prior = g === d ? travelLinks(b, n, [n]) : []
    const all = [...prior, ...links].flatMap((e) => e.marks)
    const marks = [...new Set(links.flatMap((e) => e.marks))].sort()
    const names = ['自己樂意出去', '傾向事先規畫', '重視求知與文化收穫', '受情勢推動而出門']
    const both = all.includes(0) && all.includes(3)
    const group = nodes?.['travelLinks.' + scope]
    const together = group?.value?.together ?? links.some((v) => v.rank === 3)
    const repeat = prior.length > 0
    const far = links.some((v) => v.road)
    const weak = links.every((v) => !v.direct.length)
    add(
      'movement.' + scope,
      scope,
      [0, 1, 2],
      repeat ? '本命和大限都見長途移動' : '外出的動機和條件',
      '遷移宮飛到父母宮或從對面照過來。' +
        marks.map((k) => names[k]).join('，也可能') +
        '。' +
        (together ? '同一遷移宮的祿、忌都連到同一條父疾線，原書列為較強的組合。' : '') +
        (weak ? '這裡只從疾厄照父母，力道比直接飛入弱。' : '') +
        (far ? '父母宮在四馬地，移動的傾向再加強。' : '') +
        (repeat ? '兩個時期都出現這個條件，書中也會考慮在海外停留一段時間的可能。' : ''),
      [...prior, ...links].map((v) => v.proof).join('。'),
      'E118–121',
      { weak, far, both, together, repeat, marks, node: group?.id },
    )
  }
  if (!d) return
  const friend = house(d, 7),
    job = house(d, 8),
    joy = house(d, 10)
  // E441 的入照分開看。未明列需幾星齊備，個別路徑只列條件，並保留 B168 的限制。
  for (const [r, id, topic, title, meaning] of [
    [9, 'home', 5, '朋友和家庭的支持', '家人或居住方面'],
    [2, 'couple', 4, '朋友和伴侶的相處', '伴侶相處方面'],
    [4, 'money', 3, '交友與財務的連結', '收支方面'],
    [8, 'work', 2, '人際往來與事業', '工作方面'],
  ]) {
    const edges = friend.fly.filter(
      (e) =>
        e.k !== 3 &&
        (r === 8 || e.k !== 1) &&
        (same(friend, e.k, r) || ([4, 8].includes(r) && e.opp === at(n, r))),
    )
    if (!edges.length) continue
    const block = r === 4 && same(friend, 0, 4) && (local(cash, 3) || local(cash, 0) || same(friend, 3, 6))
    const conflict = friend.fly[3].pos === at(n, r) || ([4, 8].includes(r) && friend.fly[3].opp === at(n, r))
    add(
      'peers.' + id,
      'decade',
      [topic],
      title,
      '在' +
        meaning +
        '見到朋友可能帶來支持的條件。' +
        (block ? '但另有不接受、僅屬應酬或後續流失的條件，不能直接算作收入。' : '') +
        (conflict
          ? '同時也有忌的牽制，原書沒有給出相抵後的淨結果。'
          : '原文沒有明定要幾顆同時出現，這裡只列實際路徑。'),
      [...edges, ...(conflict ? [friend.fly[3]] : [])]
        .map((e) => describe(d, friend, e, n) + (e.pos === at(n, r) ? '' : '，對照' + full(r)))
        .join('。'),
      'E441',
      { block, conflict, keys: edges.map((e) => e.k) },
      'conditional',
    )
  }
  if (same(friend, 0, 4)) {
    const declines = local(cash, 3),
      gift = local(cash, 0),
      loss = same(friend, 3, 6),
      help = same(friend, 3, 0) || same(friend, 3, 9)
    const text =
      declines && gift
        ? '財帛宮同時自化祿和忌，兩條例外都成立。書中沒有指定先後，不能直接判成增加收入。'
        : declines
          ? '本命財帛又自化忌，書中解作自己未接受這份幫助。'
          : gift
            ? '本命財帛又自化祿，往來可能只是禮物或應酬，不能當作收入。'
            : loss
              ? '一開始有助力，後來卻容易把所得帶走。'
              : '原書把這條祿看成朋友可能協助自己取得收入。'
    add(
      'peers.income',
      'decade',
      [3, 2],
      '朋友帶來的是收入還是人情',
      text +
        (help ? '同時也提到朋友或共事者的支持，原書仍把入股合夥分開看。' : '') +
        (loss && (gift || declines) ? '另有忌沖命的流失條件，兩種解釋不能合併成確定結果。' : ''),
      describe(d, friend, friend.fly[0], n) +
        (gift ? '，本財自祿' : '') +
        (declines ? '，本財自忌' : '') +
        (help || loss ? '，' + describe(d, friend, friend.fly[3], n) : ''),
      'B168',
      { gift, declines, loss, help },
      declines || gift || loss ? 'conditional' : 'match',
    )
  }
  // E441 未定義「生命有關的宮位」，只記錄結構，不作個人安危判斷。
  const own = peers.fly.filter((e) => e.pos === peers.pos)
  if (friend.fly[3].opp === peers.pos && own.length)
    add(
      'peers.unresolved',
      'decade',
      [0],
      '交友宮自化遇沖',
      '只記飛化結構。原文的救解範圍無法確定。',
      describe(d, friend, friend.fly[3], n) + '，沖本友，' + own.map((e) => proof(peers, e.k)).join('、'),
      'E441',
      { self: own.map((e) => e.k), reliefCandidates: [friend.fly[0].pos, friend.fly[2].pos] },
      'conditional',
    )
  // E167 先查本財沖本田，再找它在大限的落點。反向只核大命、大財對本財、本田的明示路徑。
  const cf = cash.fly[3]
  if (cf.opp === at(n, 9) && [0, 4, 6, 10].includes(roleOf(d, cf.pos))) {
    const reverse = [house(d, 0), house(d, 4)].filter((p) => [4, 9].includes(roleOf(n, p.fly[3].opp)))
    add(
      'cash.return',
      'decade',
      [3],
      '家庭開銷的兩層影響',
      '本命財帛的忌沖田宅，又牽動大限的命宮或財帛。' +
        (reverse.length
          ? '大限也反向沖到本命財帛或田宅，兩層都牽動時才加重解讀。'
          : '尚未見大限命、財反向沖本財或本田，先保留較輕的解釋。'),
      proof(cash, 3) +
        '，沖本田，疊大限' +
        full(roleOf(d, cf.pos)) +
        '。' +
        reverse.map((p) => describe(d, p, p.fly[3], n)).join('、'),
      'E166–167',
      { reverse: reverse.length },
      'conditional',
    )
  }
  const a = job.fly[3]
  for (const r of [1, 7]) {
    const usage = nodes?.['usage.decade.8.' + (r === 1 ? 6 : 12) + '.3']
    if (nodes && !usage?.ok) continue
    const destinations = [n, d].filter((g) => roleOf(g, a.pos) === r)
    if (!destinations.length) continue
    const mechanism =
      r === 7
        ? '上司、主管或雇主與自己的配合可能不順。'
        : a.star === '天機'
          ? '團隊想法容易分歧，流程和分工也可能跟著亂。'
          : a.star === '武曲'
            ? '書中另提到公司內部的款項處理問題。這條不能用來指認任何人。'
            : '著重工作單位內部的運作或協調問題。'
    add(
      r === 7 ? 'staff.manager' : 'staff.team',
      'decade',
      [2],
      r === 7 ? '和主管的配合' : '團隊內部的運作',
      '這一條由大限官祿宮發出，所以用工作的角度讀。' + mechanism,
      destinations.map((g) => describe(d, job, a, g)).join('。'),
      'E435',
      { star: a.star, node: usage?.id, identity: usage?.value.identity },
    )
  }
  if (joy.fly[3].pos === at(d, 8))
    add(
      'rest.dress',
      'decade',
      [2],
      '工作場合與穿著',
      '原書舉例，這時工作上可能因衣著或場合要求而覺得不方便。這個例子只適用於服裝確實影響工作的情況。',
      describe(d, joy, joy.fly[3], d),
      'E184–185',
      {},
      'conditional',
    )
  if (same(joy, 3, 10) && peer(roleOf(d, fortune.pos)))
    add(
      'rest.peers',
      'decade',
      [6],
      '人際往來牽動心情',
      '大限福德的忌回到本命福德，這個位置又和大限兄友線重疊。原書把它看作心裡的牽掛與人際連在一起，特別區別忌入和忌沖。',
      describe(d, joy, joy.fly[3], n) + '，疊大限' + full(roleOf(d, fortune.pos)),
      'E209',
    )
}
