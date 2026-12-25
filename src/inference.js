import { compose } from './chains.js'
import { full, marks, mod } from './chart.js'
import { combinations } from './interactions.js'
import { localMarks, owned } from './turns.js'
import { deductions, observations, fact, equals } from './inference-core.js'

const natal = (roles, topics, head, text, replaces = []) => ({
  scope: 'natal',
  roles,
  topics,
  head,
  text,
  replaces,
})
const decade = (...args) => ({ ...natal(...args), scope: 'decade' })
const annual = (...args) => ({ ...natal(...args), scope: 'year' })
const self = (star) => (star ? { mode: '自化', star } : { mode: '自化' })
const yes = (p) => p.ok === true

// C437–438 先分直接與間接，再查同一個人如何說話。大命疊本夫與大夫有別。
function reserve(o, rule) {
  const { n, d, y, seat, edge, location, role, overlap, starSlot } = o
  const atPartner = seat('祿存', 2)
  rule('reserve.partner', 'C437–438', [atPartner], {
    output: natal(
      [2],
      [4],
      '伴侶的意見有多重',
      '祿存實坐夫妻，書中一面看伴侶給的助力，一面看自己對對方反應的顧慮。單從這一點還看不出誰的語氣強。',
    ),
  })
  const r = role(n, location('祿存'))
  const arrivals = [0, 1, 2, 3].map((k) => edge(n, r, k, { dst: 2 }))
  const hits = arrivals.filter(yes)
  rule(
    'reserve.indirect',
    'C437–438',
    [
      fact(
        '祿存坐宮發射到夫妻',
        hits.length ? true : arrivals.some((x) => x.ok === null) ? null : false,
        hits.map((x) => x.proof).join('。'),
        arrivals,
      ),
    ],
    {
      except: [atPartner],
      output: () =>
        natal(
          [r, 2],
          [4],
          '顧及伴侶的另一條路徑',
          '祿存留在' +
            full(r) +
            '，由這裡牽動夫妻宮。' +
            (hits.some((x) => x.value.k === 3) ? '見忌，較像是怕對方介意，做決定時顧慮較多。' : '') +
            (hits.some((x) => x.value.k === 1) ? '見權，尤其重視對方的意見。' : '') +
            (hits.some((x) => [0, 2].includes(x.value.k)) ? '見祿或科，會顧及對方的選擇。' : ''),
        ),
    },
  )
  rule('voice.lead', 'C391、C437', [seat('天梁', 0), edge(n, 0, 1, self('天梁'))])
  rule('voice.argument', 'C390、C394、C437', [
    seat('巨門', 0, d, 'speaker'),
    edge(d, 0, 1, self('巨門'), { speaker: 'from' }),
  ])
  rule(
    'voice.partner',
    'C390、C394、C437',
    ['voice.lead', 'voice.argument', overlap(d, 0, n, 2, 'speaker'), starSlot('天梁', 2, '巨門')],
    {
      output: decade(
        [0, 2],
        [0, 4],
        '想拿主意，也容易追問到底',
        '天梁的主導性遇到權，容易先替兩人拿主意。這一限由自己走到原來的夫妻宮，巨門的權表現在說話上，容易堅持把道理講到底。',
      ),
    },
  )
  rule('voice.tension', 'C390–391、C394、C437–438', ['voice.partner', 'reserve.partner'], {
    output: decade(
      [0, 2],
      [0, 4],
      '愈在意回應，說話反而愈硬',
      '心裡顧忌伴侶的反應，外在卻習慣由自己拿主意。這一限的巨門把主導欲帶到兩人的對話裡，愈怕被回絕，愈可能用強硬的語氣追問，讓對方更難回話。',
      ['voice.partner'],
    ),
  })
  // C438–440 祿存守疾與命宮生祿。夾忌不得只靠星名或相鄰一方。
  rule('reserve.visible', 'C438', [seat('祿存', 5), edge(n, '干', 0, { dst: 0 })], {
    output: natal(
      [0, 5],
      [3, 6],
      '明祿和暗祿怎麼分',
      '命宮見生年祿，疾厄有祿存。這裡把能看見的資源與留在內部的儲備合看，不據此估計收入。',
    ),
  })
  const i = location('祿存')
  rule('reserve.flanked', 'C439–440', [
    equals('羊在祿存後一支', location('擎羊'), i == null ? null : mod(i + 1), '擎羊與陀羅分在祿存兩側'),
    equals('陀在祿存前一支', location('陀羅'), i == null ? null : mod(i - 1), '擎羊與陀羅分在祿存兩側'),
  ])
  rule('reserve.bracket', 'C439–440', ['reserve.flanked', edge(n, '干', 3, { pos: i })], {
    output: () =>
      natal(
        [r],
        [0, 3],
        '保留資源也有束縛',
        '祿存和生年忌同在' + full(r) + '，兩旁又有羊陀。原本想保留的東西，在這個面向反而可能限制自己的選擇。',
      ),
  })
  for (const [g, id, make] of [
    [d, 'decade', decade],
    [y, 'year', annual],
  ]) {
    if (!d || !g) continue
    rule(
      'reserve.pressure.' + id,
      'C439–441',
      [
        'reserve.flanked',
        edge(g, g === y ? '干' : 0, 3, { pos: i }),
        fact('祿存在本命命財官田', i == null ? null : owned.includes(r), '祿存實坐' + full(r)),
      ],
      {
        output: () =>
          make(
            [role(g, i)],
            [3],
            '原有的儲備遇到牽制',
            '忌落在本來有祿存的地方，原有的餘裕可能受到限制。先分辨壓力從哪裡來，不能只憑祿存論寬裕。',
          ),
      },
    )
  }
}

// E310–311、323，C473。把「為何投入」和「牽制在哪裡」綁到同一發射台。
function livelihood(o, rule) {
  const { b, n, d, previous: p, seat, edge, overlap, starSlot } = o
  const opposite = edge(n, 8, 3, { clash: [0, 5] }, { work: 'from', pressure: 'clash' })
  rule('work.strain', 'E323', [opposite], {
    output: natal(
      [8],
      [2],
      '工作與自身的磨合',
      '官祿宮的忌沖到命宮或疾厄，工作安排和自己的生活較難兼顧，尤其要分開看能否開始和能否長期維持。',
    ),
  })
  rule(
    'work.income',
    'C472–473、E310–311、E323',
    ['work.strain', edge(n, 8, 0, { dst: 4 }, { work: 'from', income: 'pos' })],
    {
      output: ({ pressure }) =>
        natal(
          [8, 4],
          [2, 3],
          '有收入機會，能否長久要分開看',
          '同一個官祿宮先以祿連到財帛，工作報酬或有人邀約投入，是願意開始的原因。忌卻沖' +
            full(pressure) +
            '，初期有進展，後續仍可能因難以負荷而中斷。',
          ['work.strain'],
        ),
    },
  )
  rule(
    'money.overlay',
    'C210–211、C218、E323',
    [seat('武曲', 0, n, 'resource'), edge(n, 0, 3, self('武曲'), { resource: 'pos' })],
    {
      output: natal(
        [0, 4],
        [0, 3],
        '自己的取捨如何影響花費',
        '武曲把財帛的意義帶進命宮，命宮自化忌就要回看自己的決定。即使有進帳，也容易因原有的想法和習慣把錢花掉。',
      ),
    },
  )
  rule(
    'money.intent',
    'C210–211、C473、E323–324',
    [
      'money.overlay',
      'work.income',
      starSlot('武曲', 4, '廉貞'),
      edge(n, 8, 0, { star: '廉貞' }, { income: 'pos' }),
      edge(n, 8, 3, { star: '太陽', dst: 11, clash: 5 }, { work: 'from' }),
    ],
    {
      also: [seat('文曲', 0)],
      output: (_, [qu]) =>
        natal(
          [0, 4, 8],
          [2, 3],
          '工作帶來進帳，為何仍難留住',
          (yes(qu) ? '文曲與武曲同坐命宮。' : '') +
            '武曲是財星，落在命宮又自化忌，先看自己的花費決定。官祿的廉貞祿入財，是願意投入、起初能見到回報的原因。同宮發出的太陽忌入父母、沖疾厄，後續可能難以持續。收入的機會和自己如何花用，兩邊都會影響最後留下的錢。',
          ['work.income', 'work.strain', 'money.overlay'],
        ),
    },
  )
  // 前限與現限共用同一組必要條件。沒有年齡區段或明示前限，絕不按地支猜順逆。
  for (const [key, g, label] of [
    ['now', d, '這一限'],
    ['past', p, '前一限'],
  ]) {
    const id = 'home.' + key
    const lu = edge(g, 0, 0, self(), { release: 'star' })
    rule(
      id,
      'D132、E355',
      [overlap(g, 0, n, 9, 'store'), edge(n, '干', 3, { dst: 9 }, { store: 'pos', burden: 'star' }), lu],
      {
        output: decade(
          [0],
          [3, 5],
          label + '的轉圜來得較晚',
          label + '走到田宅，原有的牽掛遇上自化祿。外表可以維持，家用和積蓄的壓力卻可能拖到後段才有轉機。',
        ),
      },
    )
    rule(
      id + '.source',
      'C160–161、D132、E324',
      [
        id,
        edge(n, '干', 3, { star: '天機' }, { stem: 'stem' }),
        edge(g, 0, 0, self('天機')),
        edge(n, 4, 3, { dst: 9 }, { stem: 'stem', store: 'pos' }),
        edge(g, 0, 3, { natal: 7, clash: 4 }),
      ],
      {
        also: [seat('天梁', 3)],
        output: (_, [help]) =>
          decade(
            [0, 4],
            [3, 5],
            label + '的周轉為何先緊後鬆',
            '田宅裡的天機既有生年忌，又因本財同干送忌，壓力和自己的收支有關。' +
              label +
              '天機自化祿，看來仍有餘裕，但同一限的忌又入本友、沖大財，涉及別人經手的款項時，可能到很吃緊才見轉機。' +
              (yes(help) ? '對宮天梁使原書另從長輩支援理解這個轉折。' : ''),
            [id],
          ),
      },
    )
    rule(
      id + '.sequence',
      'C160–161、C210、D132、E323–324',
      ['money.intent', id + '.source', seat('文曲', 0), seat('天梁', 3), starSlot('武曲', 9, '天機')],
      {
        output: decade(
          [0, 4, 8],
          [2, 3, 5],
          label + '的投入、周轉與支援',
          '文武雙曲同在命宮，武曲自忌使收支受自己的決定牽動。工作起初有報酬或投入的機會，後來卻難以維持。' +
            label +
            '的天機又是武曲星盤的田宅，財帛送來的忌在這裡遇自祿，表面撐得住，周轉的壓力可能到最後才鬆動。天梁在對面，原例把轉機連到長輩協助，不能據此認定有人會代償。',
          [id, id + '.source'],
        ),
      },
    )
  }
  rule(
    'money.outside',
    'C218–219',
    [
      edge(n, '干', 3, { star: '武曲', dst: 10 }),
      seat('武曲', 10),
      overlap({ pos: o.pos(n, 6), name: '遷移立極' }, 4, n, 10),
    ],
    {
      also: [edge(n, 11, 0, { star: '武曲', dst: 10 }), edge(n, 11, 3, self('文曲'))],
      output: (_, [support, cost]) =>
        natal(
          [6, 10, 11],
          [2, 3],
          '從外出看財帛的另一面',
          '從遷移起算第五位正是福德。武曲在這裡帶生年忌，書中把外出奔波與取得報酬的辛勞連在一起。' +
            (yes(support) && yes(cost)
              ? '父母宮又把祿送到武曲，文曲卻在原宮自忌。長輩的支援和接受時的顧慮可以同時存在。'
              : ''),
        ),
    },
  )
  rule(
    'money.ease',
    'A17、B139、B194',
    [
      seat('天同', 4),
      seat('巨門', 4),
      edge(n, '干', 0, { star: '天同', dst: 4 }),
      edge(n, 4, 0, self('巨門')),
    ],
    {
      output: natal(
        [4],
        [3],
        '錢來得容易，花在口福上也快',
        '天同的生年祿和巨門的自化祿留在同一個財帛宮。進帳較輕鬆，花用也容易，尤其體現在飲食和招待。',
      ),
    },
  )
  const source = b.palaces.find((p) => p.origin)
  rule(
    'money.origin',
    'C73–74、C160–161',
    [
      equals('排盤來因宮', source?.role, 4, '排盤來因在財帛宮'),
      edge(n, '干', 3, { dst: 9 }, { root: 'stem' }),
      edge(n, 4, 3, { dst: 9 }, { root: 'stem' }),
    ],
    {
      output: natal(
        [4, 9],
        [3, 5],
        '家用的牽掛從哪裡來',
        '排盤標記的來因在財帛，財帛宮干又與生年干同把忌送進田宅。這個重合指向平時的收支安排，不能當成兩次獨立損失。',
      ),
    },
  )
}

// 星盤的夫、妻取象與「從夫妻起第六」是兩種操作。前者不受實際落宮限制。
function partnership(o, rule) {
  const { n, d, y, edge, body, seat, overlap, location, pos } = o
  for (const [star, symbol] of [
    ['太陽', '夫'],
    ['太陰', '妻'],
  ]) {
    const key = 'partner.' + star
    rule(key, 'C194、E259、E270', [edge(n, 2, 3, { star }, { image: 'pos' })], {
      output: natal(
        [2],
        [4],
        symbol + '星和相處期待',
        '夫妻宮發出的忌落在' +
          star +
          '。書中把這顆星當作' +
          symbol +
          '星來讀，著重在關係裡看不清彼此期待的地方，不能推知他人的私事。',
      ),
    })
    rule(key + '.body', 'E35–42、E259、E270', [key, body(n, 2, 'image')], {
      output: natal(
        [2, 7],
        [4],
        '從夫妻宮看彼此的感受',
        star +
          '既是書中所取的' +
          symbol +
          '星，又實坐夫妻之疾。夫妻宮的忌直接落在這個本體，對關係的疑慮容易影響相處時的感受。',
        [key],
      ),
    })
  }
  rule('partner.change', 'E259–260、E270', ['partner.太陽.body', seat('破軍', 2)], {
    output: natal(
      [2, 7],
      [4],
      '相處方式一變，原來的默契還在嗎',
      '太陽在僕役，從夫妻宮起算是第六位，亦即夫妻之疾。夫妻宮的忌落在這顆夫星，實際沖兄弟。破軍又在夫妻宮，原本就難摸清的期待，遇上相處方式改變時更難安放。',
      ['partner.太陽.body', 'partner.太陽'],
    ),
  })
  rule(
    'partner.circuit',
    'B143、B186',
    [edge(n, 2, 3, { dst: 8 }, { a: 'from', z: 'pos' }), edge(n, 8, 3, { dst: 2 }, { a: 'pos', z: 'from' })],
    {
      output: natal(
        [2, 8],
        [4, 2],
        '關係與工作的顧慮來回牽動',
        '夫妻宮和官祿宮互送忌。關係緊密時，兩人的安排容易緊扣在一起。一旦分歧，原先的工作安排又會把顧慮帶回關係裡，較難回到原來的默契。',
      ),
    },
  )
  // E254–264 用相同的星義解釋不同發射端，只接受該章明列的起訖。
  const meanings = {
    天機: '反覆猜想彼此的用意',
    巨門: '各自堅持自己的說法，談著談著變成爭辯',
    廉貞: '用各自的標準理解同一句話',
    貪狼: '對理想生活和美感有不同期待',
  }
  for (const [id, g, r, targets] of [
    ['natal', n, 2, [[n, 2]]],
    [
      'life',
      d,
      0,
      [
        [n, 2],
        [d, 2],
      ],
    ],
    [
      'spouse',
      d,
      2,
      [
        [n, 0],
        [d, 0],
      ],
    ],
  ]) {
    const e = edge(g, r, 3)
    const hit = targets.filter(([layer, k]) => layer && [e.value?.pos, e.value?.opp].includes(pos(layer, k)))
    const star = e.value?.star
    const paths = hit.map(
      ([layer, k]) => (pos(layer, k) === e.value.pos ? '入' : '沖') + layer.name + full(k),
    )
    rule(
      'partner.idea.' + id,
      'E254–264',
      [
        e,
        fact('思想星', star ? Object.hasOwn(meanings, star) : null, star + '化忌'),
        fact('夫妻與命的指定方向', yes(e) ? hit.length > 0 : null, paths.join('、'), paths),
      ],
      {
        output: () =>
          (g === n ? natal : decade)(
            [r, 2],
            [4],
            '兩人的分歧從哪裡來',
            '這條' + star + '忌' + paths.join('、') + '，原書特別提醒，雙方可能' + meanings[star] + '。',
          ),
      },
    )
  }
  rule(
    'partner.work',
    'E259–260',
    [
      overlap(d, 0, n, 9),
      edge(n, '干', 3, { star: '天機' }, { strain: 'pos' }),
      edge(d, 0, 3, { star: '文曲', dst: 8, clash: 2 }, { strain: 'pos' }),
    ],
    {
      output: decade(
        [0, 2, 8],
        [2, 4, 5],
        '兩種壓力同在工作這一端',
        '這一限走到田宅。天機的生年忌和大限文曲忌同在大限官祿、沖夫妻。忙著反覆處理工作難題時，也容易忽略伴侶感受到的壓力。',
      ),
    },
  )
  rule(
    'partner.feedback',
    'E259–260',
    ['partner.work', edge(d, 2, 3, { star: '巨門', dst: 0, natal: 9 }), 'partner.idea.spouse'],
    {
      output: decade(
        [0, 2, 8],
        [2, 4, 5],
        '工作上的壓力如何帶回家',
        '工作一端的天機與文曲兩忌同沖大限夫妻。另一頭，大限夫妻又以巨門忌回到大限命宮，這裡正是原來的田宅。工作壓力和對方說出口的疑慮，容易在家中來回牽動。',
        ['partner.work', 'partner.idea.spouse'],
      ),
    },
  )
  rule('partner.uncertainty', 'E259–260、E270', ['partner.feedback', 'partner.change'], {
    output: decade(
      [0, 2, 8],
      [4],
      '對方的回應為什麼更難讀懂',
      '原局夫妻宮的破軍帶來調整，太陽夫星又在夫妻之疾受忌。這一限工作上的兩忌沖向伴侶，大限夫妻再把巨門忌送回家中。愈忙著找答案，愈可能把對方的感受聽成質疑。',
      ['partner.feedback'],
    ),
  })
  rule(
    'partner.gap',
    'E35–42、E257、E262',
    [edge(d, 0, 3, { star: '天機', natalOpp: 10, dst: 7, clash: 1 }, { veil: 'pos' }), body(d, 2, 'veil')],
    {
      output: decade(
        [0, 1, 2, 7],
        [4, 6],
        '反覆揣測形成隔閡',
        '天機忌入本財、沖本福，又落在大限兄友線，實入大友、沖大兄。大友是大限夫妻的第六位，連到伴侶的感受。愈想猜透彼此的心思，反而愈難理解對方。',
      ),
    },
  )
  rule('partner.frame', 'E261–263', [overlap(d, 2, n, 11), edge(d, 2, 3, self('廉貞'))], {
    output: decade(
      [2],
      [4],
      '同一件約定，兩套理解',
      '大限夫妻宮自化廉貞忌，兩人容易困在各自的標準裡。又疊原來管文書的父母宮，尤其要核對彼此如何理解約定。',
    ),
  })
  rule('partner.distance', 'E261–263', ['partner.gap', 'partner.frame'], {
    output: decade(
      [0, 2, 7],
      [4],
      '心裡的猜測和說好的條件走了樣',
      '天機忌入大友、沖大兄，也沖本福。從夫妻之疾看，反覆揣測容易造成隔閡。大限夫妻又自化廉貞忌，還疊本父母，連寫下來的約定也可能各有解讀。',
      ['partner.frame', 'partner.gap'],
    ),
  })
  rule('year.words', 'E259–260、E262–263', [edge(y, '干', 3, { star: '文曲', dst: 2 }, { words: 'pos' })])
  rule(
    'year.echo',
    'E259–260',
    [
      'partner.feedback',
      'year.words',
      edge(d, 0, 3, { clash: 2 }, { words: 'pos' }),
      edge(y, 2, 3, { star: '貪狼', natal: 10 }, { paper: 'pos' }),
      fact('大夫之父母', d ? true : null, '由大限夫妻宮起第十二位，為大限兄弟宮', null, { paper: pos(d, 1) }),
    ],
    {
      output: () =>
        annual(
          [2],
          [4],
          '今年同一個話題又繞回來',
          '大限的工作壓力已經回到家裡。今年太歲再把文曲忌送到同一位置，這次又是流年夫妻，仍沖大限夫妻。流年夫妻發出的貪狼忌進入大限夫妻的文書位，對生活的期待和彼此說好的內容都要一起看。',
        ),
    },
  )
  rule('year.dialogue', 'E259–260', ['partner.uncertainty', 'year.echo'], {
    output: annual(
      [2],
      [4],
      '工作、相處和約定在同一年碰頭',
      '破軍在夫妻宮，太陽夫星又在夫妻之疾受忌，彼此的期待本就不容易看清。這一限工作壓力經巨門的爭辯回到家中，流年夫妻又接到文曲忌，和大限同沖大夫。流夫的貪狼忌再進大夫的文書位，對生活的期待容易和說好的條件出現落差。',
      ['year.echo'],
    ),
  })
  const i = location('文曲')
  rule(
    'year.bound',
    'E262–263、C440',
    [
      'partner.distance',
      'year.words',
      equals('羊夾', location('擎羊'), i == null ? null : mod(i + 1), '流年夫妻兩側有本命羊陀'),
      equals('陀夾', location('陀羅'), i == null ? null : mod(i - 1), '流年夫妻兩側有本命羊陀'),
      edge(y, 2, 3, { star: '文昌', natal: 2 }, { contract: 'opp' }),
      fact('沖大父', d ? true : null, '對面是大限父母宮', null, { contract: pos(d, 11) }),
    ],
    {
      output: annual(
        [2],
        [4],
        '今年更難把約定說清楚',
        '這一限已見猜疑和標準不一。今年流年夫妻夾在羊陀之間，又接到太歲的文曲忌。流年夫妻再把文昌忌送進本命夫妻、沖大限父母。感受上的隔閡也會反映在文字和約定的理解上。',
      ),
    },
  )
}

function expression(o, rule) {
  const { b, n, edge, seat, location, role, house } = o
  const meet = (s, rs) => {
    const i = location(s),
      r = role(n, i)
    return fact(
      s + '在' + rs.map(full).join('或'),
      i == null ? null : rs.includes(r),
      i == null ? '' : s + '在' + full(r),
      { i, r },
    )
  }
  for (const [a, z] of [
    ['天魁', '天鉞'],
    ['天鉞', '天魁'],
  ]) {
    const id = 'help.' + a
    rule(id, 'B122、B186', [seat(a, 0), seat(z, 6)], {
      output: natal(
        [0, 6],
        [0, 2],
        '坐貴向貴的兩端',
        '命宮坐' + a + '，對宮有' + z + '。有機會受到提攜，但這一組單獨成立，仍看不出幫助能否落實。',
      ),
    })
    rule(
      id + '.letters',
      'A48、A50、B122、B186',
      [
        id,
        meet('文曲', [4, 8]),
        meet('文昌', [4, 8]),
        fact(
          '昌曲分在三合兩方',
          location('文昌') == null || location('文曲') == null ? null : location('文曲') !== location('文昌'),
          '昌曲分會命宮',
        ),
      ],
      {
        output: natal(
          [0, 6, 8, 4],
          [0, 1, 4],
          '受到提攜時，表達方式也受矚目',
          '命宮坐' +
            a +
            '、向' +
            z +
            '，加上昌曲從財官兩方會入。別人注意到的除了文字能力，還有文曲帶出的談吐和人際吸引力。這組條件不能保證獲得提拔。',
          [id],
        ),
      },
    )
  }
  rule('charm.return', 'B186', [
    edge(n, 3, 2, { dst: 9 }, { out: 'pos', in: 'from' }),
    edge(n, 9, 0, { dst: 3 }, { out: 'from', in: 'pos' }),
  ])
  rule(
    'charm.exchange',
    'B186',
    [seat('天姚', 6), edge(n, '干', 0, { star: '廉貞', dst: 3 }), 'charm.return'],
    {
      output: natal(
        [6, 3, 9],
        [4, 5],
        '在外結識，也願意主動回應',
        '天姚在遷移，吸引力先從外面的來往看。子女宮的廉貞生年祿碰上子田之間送科、回祿，原書把這種桃花解作願意回應、難以割捨。',
      ),
    },
  )
  for (const a of ['天魁', '天鉞'])
    rule(
      'charm.bound.' + a,
      'A50、B122、B186',
      [
        'charm.exchange',
        'partner.circuit',
        'help.' + a + '.letters',
        seat('太陽', 10),
        edge(n, '干', 3, { star: '太陽', dst: 10 }),
        equals('身在福德', b.bodyPos, o.pos(n, 10), '身宮與福德同位'),
      ],
      {
        output: natal(
          [0, 2, 6, 10],
          [4],
          '容易得到回應，也容易放不下',
          '坐貴向貴又有昌曲三合，談吐和才情容易受注意。天姚在外，廉貞祿與子田的科、祿往來又讓自己樂於回應。身宮所在的福德有太陽忌，心裡仍會掛念。夫妻和官祿兩頭互送忌，相處時容易黏得緊，起了分歧也較難鬆開。',
          ['help.' + a + '.letters', 'charm.exchange', 'partner.circuit'],
        ),
      },
    )
  rule(
    'charm.spending',
    'B186',
    ['charm.exchange', edge(n, 3, 2, { star: '右弼' }), edge(n, 9, 0, { star: '廉貞' })],
    {
      output: natal(
        [3, 9],
        [3],
        '想把場面辦得周到',
        '從田宅看儲備，祿流向已有生年祿的子女宮，子女宮又把科送回。為了讓招待體面，較容易花得比原先打算的多。',
      ),
    },
  )
  rule('ideas.power', 'B89、B194', [seat('天機', 0), edge(n, '干', 1, { star: '天機', dst: 0 })], {
    output: natal(
      [0],
      [0, 1],
      '不只想通，也想說服人',
      '天機坐命又得生年權，想法轉得快，遇到在意的題目也會設法把主張說清楚。',
    ),
  })
  rule(
    'ideas.public',
    'B89、B100、B194',
    [
      'ideas.power',
      edge(n, 0, 2, { star: '太陰', dst: 6 }),
      seat('太陰', 6),
      equals('月朗天門', house(n, 6)?.branch, '亥', '太陰在亥，為月朗天門'),
    ],
    {
      output: natal(
        [0, 6],
        [0, 1, 2],
        '自己的想法到了外面更容易被看見',
        '天機生年權使想法有說服力。命宮又把科送給遷移的太陰，月朗天門，對外發表時尤其容易把想法的長處帶出來。',
        ['ideas.power'],
      ),
    },
  )
  rule(
    'ideas.space',
    'B194',
    [equals('命身重合', b.bodyPos, n.pos, '命身同宮'), seat('地空', 0), seat('地劫', 0)],
    {
      also: [seat('孤辰', 0)],
      output: (_, [alone]) =>
        natal(
          [0],
          [0, 1, 6],
          '保留追問的空間',
          '空劫同在命身，原書把反覆質疑連到鑽研學問。' +
            (yes(alone) ? '孤辰又同坐，獨自思考的傾向更明顯，和別人商量時也可能顯得不合群。' : ''),
        ),
    },
  )
  rule('ideas.aid', 'B194、C443–446', [meet('左輔', [0, 4, 8]), meet('右弼', [0, 4, 8])], {
    also: [seat('左輔', 4), seat('右弼', 4)],
    output: (_, [a, z]) =>
      natal(
        [0, 4, 8],
        [1, 2],
        '誰能幫想法落地',
        yes(a) && yes(z)
          ? '左右都從財帛會命，談到資源和實際分工時，較有機會得到旁人協助。'
          : '左右同在命財官三方，協助可以是一起分擔，也可以是提醒遺漏的地方。',
      ),
  })
  rule('ideas.review', 'B89、B194、C443–446', ['ideas.public', 'ideas.space'], {
    also: ['ideas.aid', seat('孤辰', 0)],
    output: (_, [aid, alone]) =>
      natal(
        [0, 6],
        [0, 1, 2],
        '能把新想法說動人，也會回頭質疑',
        '天機權的主張經命宮化科帶到亥位太陰，在外較能以文才說服人。命身同坐空劫，卻會回頭挑出原先說法的問題，讓研究有轉折。' +
          (yes(alone) ? '孤辰同宮，更傾向自己反覆推敲。' : '') +
          (yes(aid) ? '左右在命財官相會，推動想法仍可借助別人的分工。' : ''),
        ['ideas.public', 'ideas.space', 'ideas.aid'],
      ),
  })
  rule(
    'ideas.resources',
    'B194、C443–446',
    ['ideas.review', 'money.ease', 'ideas.aid', seat('左輔', 4), seat('右弼', 4)],
    {
      output: natal(
        [0, 4],
        [0, 3],
        '才思有助力，資源也流動得快',
        '機權透過遷移的太陰科讓才思受注意，命身空劫又讓自己反覆追問。左右都從財帛會命，能得到實際支援。但同巨在財，天同帶來生年祿，巨門又自祿出，得到資源和把它花在飲食招待上都很快。',
        ['ideas.review', 'money.ease'],
      ),
    },
  )
}

// 本宮自化、射入和對宮借照各留原發射端，不能交換方向。
function exchange(o, rule) {
  const { n, b, d, y, edge, seat, overlap, pos, turns, view } = o
  rule('brother.tie', 'A6', [seat('天機', 1), edge(n, 1, 3, { dst: 0 })])
  rule('brother.debate', 'A6', [seat('天機', 1), edge(n, '干', 1, { star: '天機', dst: 1 })], {
    output: natal(
      [1, 0],
      [5],
      '手足之間有話難說清',
      '天機在兄弟宮得生年權，手足各有主張，討論時較容易起爭執。',
    ),
  })
  const local = localMarks(b, pos(n, 1))
  rule('brother.cost', 'A6', ['brother.tie'], {
    except: [fact('兄弟宮另有自化', local == null ? null : local.length > 0, '兄弟宮另有自化', local)],
    output: natal(
      [1, 0],
      [5],
      '手足的事情也牽動自己',
      '天機坐兄弟，忌又入命，兄弟宮未見自化。書中讀作對方的事情較容易落到自己身上，這一條不必另見天機權。',
    ),
  })
  for (const [k, head, text] of [
    [
      0,
      '人在外面，仍惦記回去',
      '命宮的忌射到遷移，人難得在原地安定。遷移宮又回祿到命，出門後反而容易想回家。',
    ],
    [3, '出去和留下都坐不住', '命、遷兩端互送忌，待在原地想出門，到了外頭也很難安定。'],
  ]) {
    const ray = edge(n, 0, 3, { mode: '射出', dst: 6 }, { here: 'from', away: 'pos' })
    const back = edge(n, 6, k, { mode: '射出', dst: 0 }, { here: 'pos', away: 'from' })
    rule('away.return.' + k, 'D142', [ray, back], {
      also: [view(ray.value.star, 0), view(back.value.star, 6)],
      output: (_, a) =>
        natal([0, 6], [0, 6], head, text + (a.some(yes) ? '空宮借對面的主星來讀，化星仍在實坐的一端。' : '')),
    })
  }
  rule(
    'away.work',
    'B162',
    [fact('已入大限', d ? true : null, '已入大限'), edge(y, 6, 3, { natal: 2, natalOpp: 8 })],
    {
      output: annual(
        [6],
        [2],
        '外出安排牽動工作',
        '由流年遷移宮的宮干發忌，入本命夫妻、沖本命官祿。原書從外出安排看工作受到的干擾。',
      ),
    },
  )
  for (const [id, dst, head, text] of [
    ['life', 0, '有人從外面牽線', '朋友的祿送到遷移，忌回到命宮。原書在這一支仍保留有人願意幫忙的解讀。'],
    [
      'other',
      [1, 2, 3, 7, 11],
      '看見好意，還要看後續代價',
      '僕役宮送祿到遷移，忌卻落在他宮。朋友帶來的機會可能只是誘因，要回看忌沖到哪一宮，不能直接論為助力。',
    ],
  ])
    rule(
      'friends.away.' + id,
      'B162',
      [edge(n, 7, 0, { dst: 6 }, { peer: 'from' }), edge(n, 7, 3, { dst }, { peer: 'from' })],
      {
        output: natal([7, 6], [0, 2], head, text),
      },
    )
  rule(
    'friends.home',
    'B164',
    [
      edge(n, 7, 0, { dst: [0, 4, 8] }, { peer: 'from' }),
      edge(n, 7, 3, { dst: [0, 4, 8] }, { peer: 'from', impact: 'pos' }),
      fact('忌入大子沖大田', d ? true : null, '忌的落點疊大限子女，沖大限田宅', null, { impact: pos(d, 3) }),
    ],
    {
      output: decade(
        [3, 9],
        [5],
        '人情和家中的安排彼此牽動',
        '朋友的祿和忌都進入原來的命財官三方，卻又由忌沖到這一限的田宅。對自己有幫助的往來，也可能增加家裡要協調的事情。',
      ),
    },
  )
  // D142 的借對宮忌與兩顆星互射不同。保留同一個實落點，不搬星。
  const away = edge(n, 0, 3, { mode: '射出' }, { point: 'pos' })
  rule(
    'away.borrow',
    'D142、E176',
    [away, view(away.value.star, 0), edge(n, 6, 3, self(), { point: 'pos' })],
    {
      output: natal(
        [0, 6],
        [0, 6],
        '人在外面，心還是不安定',
        '命宮向遷移借主星，命忌射到遷移，那裡又自化忌。按借照看，出門後也難安定，實際兩條忌都留在遷移。',
      ),
    },
  )
  rule(
    'mind.echo',
    'B202',
    [
      edge(n, 10, 3, { star: '天機', dst: 0 }, { idea: 'pos' }),
      edge(n, 0, 1, self('天機'), { idea: 'pos' }),
      edge(n, '干', 3, { dst: 6 }),
    ],
    {
      output: natal(
        [10, 0, 6],
        [6, 0],
        '心裡愈在意，愈想照自己的方法做',
        '福德宮把天機忌送到命宮，碰到天機自化權。心裡反覆推敲，做起來卻堅持自己的主張。遷移又有生年忌，對外溝通時更容易卡住。',
      ),
    },
  )
  rule('mind.company', 'E209', [edge(n, 10, 3, { dst: [1, 7] })], {
    output: natal(
      [10, 7, 1],
      [6],
      '心事和人際往來',
      '福德宮的忌落在兄友線。從福德起算，交友又是第十位，書中把內在牽掛和身邊的人際環境一起看。',
    ),
  })
  rule(
    'mind.store',
    'E209–210',
    [overlap(d, 7, n, 10, 'store'), overlap({ name: '福德立極', pos: pos(n, 10) }, 9, n, 7)],
    {
      output: decade(
        [7],
        [6],
        '從交友看內心的牽掛',
        '從福德起算，第十位是交友。這一限交友宮又疊本命福德，所以人際往來成了觀察心境的另一個角度。',
      ),
    },
  )
  rule(
    'mind.repeated',
    'E209–210',
    [
      'mind.store',
      overlap(d, 0, n, 3),
      edge(n, '干', 3, { dst: 10 }, { store: 'pos', worry: 'star' }),
      edge(d, 0, 3, { natal: 10 }, { store: 'pos', worry: 'star' }),
      edge(d, 10, 3, { natal: 10 }, { store: 'pos', worry: 'star' }),
    ],
    {
      also: [seat('七殺', 10), edge(n, '干', 3, { star: '文昌' })],
      output: ({ worry }, [kill, letter]) =>
        decade(
          [0, 7, 10],
          [6],
          '同一個心事被反覆提起',
          '本福已有' +
            worry +
            '生年忌。大限走到原來的子女宮，大命與大福又把忌送進同一處，也就是大限交友。' +
            (yes(kill) && yes(letter) ? '文昌忌又和七殺同坐，書中另有隨化的讀法。' : '') +
            '書中從人際關係看反覆的掛念。這裡是忌入福德，沖的是財帛。',
          ['mind.store'],
        ),
    },
  )
  // 兩條起線要在同一個本財轉到同一個本友，只有查到自科和早停才准合讀。
  for (const [key, g, r] of [
    ['life', n, 0],
    ['peer', d, 7],
  ]) {
    const chain = turns(g, r, 3),
      path = chain.value
    rule('relay.' + key, 'B163–164', [
      chain,
      edge(g, r, 3, { natal: 4 }, { cash: 'pos' }),
      edge(n, 4, 0, { dst: 7 }, { cash: 'from', friend: 'pos' }),
      edge(n, 7, 2, self(), { friend: 'from' }),
      fact(
        '二轉入友遇自科即止',
        chain.ok === null
          ? null
          : path.steps.length === 2 &&
              path.status === 'stopped' &&
              path.steps[1].natal === 7 &&
              path.steps[1].local.includes(2),
        '二轉見自科，不再追第三轉',
        path.stops,
      ),
    ])
  }
  rule('relay.shared', 'B163–164', ['relay.life', 'relay.peer'], {
    output: decade(
      [7],
      [3, 2],
      '兩條線都停在同一個人際環節',
      '本命和大限僕役都把忌送到本財，再由財帛轉祿到本友。交友自化科，兩條線都在這一步停下。涉及他人經手的收支，先看這層關係，不能再追加第三轉的結果。',
    ),
  })
}

// B139–140 是通義。先證明各只有一化，宮別專條存在時讓位。
const common = {
  '00': '有機會取得的資源，也容易隨手用掉。',
  '01': '資源到手後，會想自己控制怎麼用。',
  '02': '有餘裕時，容易把花費放在場面和體面上。',
  '03': '取得的資源隨後又有了非用不可的去處。',
  10: '有主張，也需要透過別人把力量用出來。',
  11: '想主導的力道反覆用在同一處，反而容易落空。',
  12: '能出力幫忙，未必連帶有收入。',
  13: '想把事情撐住，卻容易卡在周轉或表達上。',
  20: '才學有了引薦，較容易被人看見。',
  21: '願意把所學拿出來發揮。',
  22: '表面有機會，真正能用上的部分有限。',
  23: '重視表面周全，心裡卻仍有牽掛。',
  31: '心裡愈在意，做法愈容易顯得好強。',
  33: '在同一件事上反覆費心，還要回看對面的宮位。',
}
function pairs(o, rule) {
  const { n, b, edge, pos } = o
  const born = [0, 1, 2, 3].map((k) => edge(n, '干', k))
  for (const r of [0, 1, 6, 7]) {
    const here = born.filter((v) => v.ok && v.value.dst === r),
      local = localMarks(b, pos(n, r))
    const a = here[0]?.value.k,
      z = local?.[0],
      key = '' + a + z
    const unique = born.every(yes) && local != null
    rule(
      'pair.' + r,
      'B139–140、D117–125、E431–432',
      [
        fact('同宮各僅一化', unique ? here.length === 1 && local.length === 1 : null, '生年與自化各一項', {
          born: born.map((e) => e.value.dst),
          local,
        }),
        here[0] ?? fact('生年同位', unique ? false : null),
        edge(n, r, z, self()),
        fact('有通義', unique ? !!common[key] : null, '只取通義', key),
      ],
      {
        except: [
          fact('已有宮別專條', unique ? !!combinations[[r, a, z].join('-')] : null),
          fact('權忌另查軸線或不分順序', unique ? ['13', '31'].includes(key) : null),
        ],
        output: () =>
          natal(
            [r],
            [r === 1 ? 5 : r === 7 ? 2 : 0],
            full(r) + '的生年' + marks[a] + '遇自化' + marks[z],
            '按兩化的通義，' +
              common[key] +
              '這一組只能描述兩化的先後，不能單憑它推定' +
              full(r) +
              '的具體事件。',
          ),
      },
    )
  }
}

function natalBurden(o, rule) {
  const { n, edge, seat } = o
  for (const [r, star, ref, head, text] of [
    [10, '文昌', 'A48–49', '心緒與閱讀興趣', '原本對文字、文史有興趣，心情不暢時，閱讀的興致也容易起伏。'],
    [10, '巨門', 'A34', '思緒繞著一點打轉', '對話結束後，仍容易追究字句裡的意思，愈想愈難放下。'],
    [11, '巨門', 'A34', '和長輩說話時的代溝', '同一句話，兩代人的理解不同，愈急著分辯，愈容易引起爭執。'],
    [10, '太陰', 'A27', '有些心事不容易開口', '在意的事容易留在心裡，想找人談，又怕說出口。'],
    [11, '太陰', 'A27', '對母親的掛念', '和母親有關的事情容易放在心上，單憑這一項看不出對方的處境。'],
    [10, '天同', 'A17', '享受也要費心', '很在意生活能否過得舒服，連想要放鬆時，也容易為了如何安排而操心。'],
    [10, '貪狼', 'A31', '理想中的生活', '心裡對生活有一套理想，追求周全時容易覺得眼前的安排總差一點。'],
    [9, '天同', 'B253、C253–254', '居家用水的細節', '書中以水來取象，落在田宅時，留意家中的用水和相關器具。'],
  ]) {
    rule('burden.' + r + '.' + star, ref, [edge(n, '干', 3, { dst: r, star }), seat(star, r)], {
      output: natal([r], r === 10 ? [6] : [5], head, star + '生年忌實坐' + full(r) + '。' + text),
    })
  }
  rule('mind.ideal', 'A31', ['burden.10.貪狼', o.starSlot('貪狼', 2, '天府'), seat('天府', 0)], {
    output: natal(
      [0, 10],
      [0, 6],
      '理性衡量，仍覺得不夠',
      '貪狼在福德，對應命宮的天府。平常會衡量條件，遇到貪狼生年忌，心裡的理想卻越加越多，真正能實現的反而變少。',
      ['burden.10.貪狼'],
    ),
  })
  rule('water.repeat', 'B253、C253–254', ['burden.9.天同', edge(n, 9, 3, self('天同'))], {
    output: natal(
      [9],
      [5],
      '同一件用水問題反覆費心',
      '田宅的天同既帶生年忌又自化忌。書中從水的取象，特別提出反覆處理用水器具的情況。',
      ['burden.9.天同'],
    ),
  })
  for (const [r, label, meaning] of [
    [0, '日常起居', '這一限的命宮疊田宅。原有的水象又遇自化，書中從住處和日常用品看反覆需要處理的事。'],
    [
      8,
      '做事的場所',
      '大限官祿疊在本命田宅。天同的生年忌和自化忌留在同一處，原書把居家用水的取象，轉到做事場所的環境。',
    ],
  ])
    rule('water.period.' + r, 'C253–254', ['water.repeat', o.overlap(o.d, r, n, 9)], {
      output: decade([r], [5], label + '的用水環境', meaning),
    })
  rule('water.pair', 'C254', [seat('天同', 2), edge(o.d, 0, 3, { star: '天同', natal: 2 })], {
    also: [o.overlap(o.d, 0, n, 4)],
    output: (_, [money]) =>
      decade(
        [0, 2],
        [4],
        '相處上的分歧要回看起點',
        '天同坐本命夫妻，這一限由大命送忌。' +
          (yes(money)
            ? '發射的位置是原來的財帛，雙方對怎麼用錢較容易有不同意見。'
            : '需要回查發射宮在本命的身分，單看天同不足以把分歧歸給花費。'),
      ),
  })
}

export function infer(c, calendar = true) {
  const flow = deductions(),
    o = observations(c)
  for (const fn of [reserve, livelihood, partnership, expression, exchange, pairs, natalBurden])
    fn(o, flow.derive)
  return compose(c, flow.result(), calendar)
}
