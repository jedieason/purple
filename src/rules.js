import { emission } from './turns.js'
import { specialFlight } from './chart-graph.js'
import { borrowRead } from './borrow.js'
import { fieldReading } from './star-fields.js'
import { periodReadings } from './period-readings.js'
import { jiAt } from './natal-ji.js'
import { marks, stems, mod, domains, full, at, roleOf, branches } from './chart.js'
import { flightDB, base, bookSelf, paired } from './library.js'
import { combinations, dimSunIncome, interactionText } from './interactions.js'
import { profiles, keywords } from './stars.js'
export const topics = [
  ['總覽', '個性與整體運勢', 0, 'spark'],
  ['考運', '考試與學習', 8, 'cap'],
  ['事業', '事業與工作', 8, 'case'],
  ['財運', '收入與花費', 4, 'wallet'],
  ['感情', '感情與相處', 2, 'heart'],
  ['家庭', '家庭與居住', 9, 'house'],
  ['身心', '心情與生活', 5, 'leaf'],
]
export function row(id, head, text, proof, ref, kind = '書義整理') {
  return { id, head, text, proof, ref, kind }
}
const relation = (b, x) => full(b.palaces[x].role)
export function flights(b, layer, src) {
  const p = b.palaces[at(layer, src)]
  return p.fly.map((e) => {
    const dst = roleOf(layer, e.pos)
    let meta = flightDB[src + '-' + dst]?.[e.k]
    if (!meta && layer === b.natal && [1, 6, 7, 10].includes(src)) {
      const edge = emission(b, layer, src, e.k)
      const special = edge && specialFlight(b, src, edge)
      if (special) meta = { ...special, id: ['flight', src, dst, e.k].join('-') }
    }
    const path =
      full(src) +
      '（' +
      p.label +
      '）→ ' +
      e.star +
      '化' +
      e.mark +
      ' → ' +
      full(dst) +
      '（' +
      branches[e.pos] +
      '）'
    return { ...e, src, dst, path, meta }
  })
}
export function palaceRead(b, i) {
  const p = b.palaces[i],
    r = p.role
  const lines = []
  const col = { 0: 2, 8: 3, 4: 4, 2: 5 }[r]
  for (const star of p.main) {
    const [pages, tag] = profiles[star]
    const field = fieldReading(b, p, star)
    if (field) {
      lines.push(
        row(
          field.id,
          star + ' · ' + tag,
          field.text,
          [full(r) + '坐' + star, ...field.proof].join('，'),
          field.ref,
        ),
      )
      continue
    }
    const body = col
      ? profiles[star][col]
      : '用「' +
        keywords[star] +
        '」來看' +
        domains[r] +
        '這個面向。還要核對本宮的四化和對宮，才能分辨這個特質如何表現。'
    lines.push(
      row(
        'star-' + star + '-' + r,
        star + ' · ' + tag,
        body,
        full(r) + '坐' + star,
        'A' + pages,
        !col ? '星性延伸' : '書義整理',
      ),
    )
  }
  lines.push(...borrowRead(b, i))
  const natal = b.natal.fly.filter((e) => e.pos === i)
  const local = p.fly.filter((e) => e.pos === i)
  for (const e of natal) {
    const d = base[r]
    lines.push(
      row(
        'birth-' + r + '-' + e.k,
        '生年' + e.mark + '在' + full(r),
        e.k === 1 && dimSunIncome(b, p)
          ? '太陽化權在' + p.branch + '宮，書中把這種開創力放在替別人開拓收入上。'
          : d[e.k + 1],
        b.yearGZ + '年，' + e.star + '化' + e.mark + '入' + full(r),
        d[0],
      ),
    )
  }
  const detail = jiAt(b, p)
  if (detail) lines.push(detail)
  for (const e of local) {
    const d = bookSelf[r]
    const matches = natal.filter((a) => combinations[[r, a.k, e.k].join('-')])
    if (matches.length) {
      for (const a of matches) {
        const key = [r, a.k, e.k].join('-'),
          pair = combinations[key]
        lines.push(
          row(
            'combination-' + key,
            '生年' + a.mark + '遇自化' + e.mark,
            interactionText(b, p, a, e, pair),
            full(r) +
              '（' +
              p.label +
              '），生年' +
              b.natal.stem +
              '干使' +
              a.star +
              '化' +
              a.mark +
              '，本宮' +
              p.stem +
              '干使' +
              e.star +
              '自化' +
              e.mark,
            pair.ref,
          ),
        )
      }
      continue
    }
    const body =
      d?.[e.k + 1] ||
      '這裡的' +
        ['親和、樂意投入', '主動掌握', '說理、顧及體面', '牽掛與堅持'][e.k] +
        '容易表現在行動上。自化描述表現方式，生年四化才用來看原本的傾向。'
    lines.push(
      row(
        'self-' + r + '-' + e.k,
        '自化' + e.mark,
        body,
        p.label + '宮干使同宮的' + e.star + '化' + e.mark,
        d?.[0] || 'D57–58',
        d ? '書義整理' : '規則延伸',
      ),
    )
  }
  if (r === 0) {
    if (p.main.includes('貪狼') && natal.some((e) => e.k === 3 && e.star === '貪狼'))
      lines.push(
        row(
          'tan-ji',
          '興趣與期待之間',
          '腦中容易跑在現實前面。想試的事很多，越想一次做完，落差感也會越大。',
          '貪狼坐命，生年化忌',
          'A29',
        ),
      )
    if (p.main.includes('貪狼') && p.minor.some((s) => ['火星', '鈴星'].includes(s)))
      lines.push(
        row(
          'fire-tan',
          '機會來得突然',
          '短時間的爆發力強，但得到關注和真正得到回報，要分兩件事看。',
          '貪狼與火星或鈴星同宮',
          'A29',
        ),
      )
    if (p.main.includes('紫微') && p.minor.some((s) => ['左輔', '右弼'].includes(s)))
      lines.push(
        row(
          'zi-fu',
          '有幫手時更能統籌',
          '能分工、有人協力時，組織與帶人的能力比較容易發揮。',
          '紫微與輔弼同宮',
          'A2',
        ),
      )
  }
  if (r === 4 && natal.some((e) => !e.k))
    lines.push(
      row(
        'turnover',
        '進帳和積蓄分開看',
        '錢流動得多，實際累積多少要回頭看田宅宮。',
        '生年祿入財帛，田宅為財帛的第六宮',
        'D52',
      ),
    )
  if (r === 11 || r === 0) {
    const j = r === 0 ? 11 : 0
    if (p.fly[3].pos === at(b.natal, j))
      lines.push(
        row(
          'words-' + r,
          '直話容易傷人',
          r ? '情緒急了容易說重話，先分辨心情，再決定怎麼說。' : '掛心時容易直說，留意自己的措辭。',
          full(r) + '化忌入' + full(j),
          'E401',
        ),
      )
  }
  if (r === 0 || r === 8 || r === 4) {
    const main = b.palaces[b.natal.pos],
      set = '寅申巳亥'.includes(main.branch) ? 0 : '辰戌丑未'.includes(main.branch) ? 1 : 2
    const info = [
      [
        '比較坐不住，容易想去外面試一試。',
        '對開銷較敏感，花錢前會反覆衡量。',
        '期待工作能有成就和樂趣，也在意自己做得開不開心。',
      ],
      [
        '面對新事情願意做，常常很難真正閒下來。',
        '容易為興趣和人情花錢。',
        '工作上重視實際成果，但過程也比較費力。',
      ],
      [
        '與人交往、獲得注意是容易發揮的地方。',
        '錢多半和忙碌、往來及奔走連在一起。',
        '工作時很難一直靜下來，經常有向外活動的需求。',
      ],
    ]
    lines.push(
      row(
        'trio-' + r + '-' + set,
        '命、財、官的分工',
        info[set][[0, 4, 8].indexOf(r)],
        '命宮在' +
          main.branch +
          '，屬' +
          ['四馬地', '四庫地', '四敗地'][set] +
          '，' +
          full(r) +
          '在' +
          p.branch,
        'B153–154',
        '規則延伸',
      ),
    )
  }
  return lines
}
export function origin(b) {
  const core = [0, 4, 8, 9]
  const from = b.palaces.filter((p) => p.stem === b.natal.stem)
  const good = b.natal.fly.slice(0, 3).filter((e) => core.includes(b.palaces[e.pos].role))
  const outcome =
    good.length === 3
      ? '三項都落在自己較能掌握的範圍。'
      : good.length === 2
        ? '有兩項可以靠自己推動。'
        : '三項中有' + good.length + '項落在自己較能掌握的範圍，其餘要合看和誰配合。'
  const how = from.every((p) => core.includes(p.role))
    ? '起步時更常靠自己動手。'
    : from.every((p) => ![...core, 5, 10].includes(p.role))
      ? '一開始常需要他人引路，之後能否獨立是另一件事。'
      : '起步的條件有內外兩面，不單憑這一項定格。'
  return row(
    'origin',
    '從哪裡得到助力',
    outcome + how,
    '命、財、官、田得祿權科 ' +
      good.length +
      ' 項。生年干' +
      b.natal.stem +
      '在' +
      from.map((p) => full(p.role)).join('、'),
    'D47–48',
  )
}
export function linked(b, layer) {
  const [ref, t] = paired[stems.indexOf(layer.stem)],
    [l, , , j] = layer.fly
  return row(
    'paired-' + layer.stem,
    '動力和代價',
    t,
    layer.name +
      layer.stem +
      '干，' +
      l.star +
      '化祿在本命' +
      relation(b, l.pos) +
      '，' +
      j.star +
      '化忌在本命' +
      relation(b, j.pos),
    ref,
  )
}
export function exam(c, layer) {
  const { b, year, decade } = c,
    lines = []
  const add = (...args) => lines.push(row(...args))
  const groups = [b.natal, decade, year].filter(Boolean)
  const { stars } = b
  const birthCW = ['文昌', '文曲'].filter((s) => [b.natal.pos, b.bodyPos, at(b.natal, 8)].includes(stars[s]))
  if (birthCW.length)
    add(
      'natal-cw',
      '表達是可用的長處',
      birthCW
        .map((s) => (s === '文昌' ? '文昌重條理、正式書寫和規範。' : '文曲偏重口語、舉例和表達的變化。'))
        .join('') + '書中把這類位置列為應試的助力。',
      birthCW
        .map((s) => s + '在' + relation(b, stars[s]) + (stars[s] === b.bodyPos ? '（身宮）' : ''))
        .join('、'),
      'A48–52',
    )
  const birthYear = [
    ['生年文昌', b.natal.chang],
    ['生年文曲', b.natal.qu],
  ]
  const yearHits = birthYear.filter(([s, p]) => [b.natal.pos, b.bodyPos, at(b.natal, 8)].includes(p))
  if (yearHits.length)
    add(
      'stem-cw',
      '按出生年看學習條件',
      '依出生年排的昌曲落在書中重視的命、身或官祿位置。這是讀書與應試的助力，要和依出生時辰排出的昌曲分開看。',
      b.yearGZ +
        '年，' +
        yearHits
          .map(
            ([s, p]) =>
              s + '在' + branches[p] + '，屬' + relation(b, p) + (p === b.bodyPos ? '（身宮）' : ''),
          )
          .join('、'),
      'C455–457',
    )
  const trio = (g, s) => [0, 4, 8].includes(roleOf(g, stars[s]))
  if (['三台', '八座'].every((s) => trio(b.natal, s)))
    add(
      'tai-zuo',
      '互相配合的學習條件',
      '三台與八座同時進入命宮三方，書中將兩星齊會視為求學時期的助力。只有一顆時不採用這條判斷。',
      '三台在' + relation(b, stars.三台) + '，八座在' + relation(b, stars.八座),
      'A74–75',
    )
  const natalKe = b.natal.fly[2]
  if (natalKe.pos === at(b.natal, 8) && ['天機', '文昌', '文曲'].includes(natalKe.star))
    add(
      'ke-work',
      '能用在考試的專長',
      natalKe.star === '天機'
        ? '書中把這個位置連到企畫、思考與考試。先說出解題策略，再照順序完成每一步。'
        : '文字或技藝上有發揮創意的條件，讓解答條理清楚，能幫助別人看見你的想法。',
      natalKe.star + '生年化科在官祿宮',
      'A111',
      '星性延伸',
    )
  const ay = [
    ['流年文昌', year.chang],
    ['流年文曲', year.qu],
  ]
  for (const [s, i] of ay) {
    const hits = [b.natal, decade].filter((g) => g && [0, 8].includes(roleOf(g, i)))
    if (hits.length)
      add(
        'annual-' + s,
        s + '進入學習主位',
        s.endsWith('昌')
          ? '書中把這個位置看作正式應試的助力。書面作答、整理論點是值得發揮的地方。'
          : '口頭說明、舉例和臨場表達有發揮的空間。',
        s + '在' + branches[i] + '，疊' + hits.map((g) => g.name + full(roleOf(g, i))).join('及'),
        'C455–457',
      )
  }
  for (const g of groups.slice(1)) {
    const aligned = birthYear.filter(([s, p]) => [0, 8].includes(roleOf(g, p)))
    if (aligned.length)
      add(
        'stem-' + g.name,
        g.name + '遇到生年昌曲',
        '讀書和表達的長處在這段時間有發揮的機會。' +
          (aligned.some(([s]) => s.endsWith('昌')) ? '尤其留意正式寫作與條理。' : '可留意口頭表達與舉例。'),
        b.yearGZ +
          '年，' +
          aligned.map(([s, p]) => s + '在' + branches[p] + '，疊' + g.name + full(roleOf(g, p))).join('、'),
        'C455–457',
      )
    if (['龍池', '鳳閣'].every((s) => trio(g, s))) {
      const pair = stars.龍池 === stars.鳳閣
      const plus = ['天府', '天相'].filter((s) => trio(g, s))
      add(
        'dragon-' + g.name,
        g.name + '的讀書與表現',
        '書中把早年行運逢龍池、鳳閣連到讀書考試，在職場階段則連到升遷與交際。' +
          (pair ? '兩星同宮，配合較集中。' : '兩星分宮，不能套用同宮的強度。') +
          (plus.length === 2 ? '這裡也會天府和天相，助力條件更齊。' : ''),
        ['龍池', '鳳閣', ...plus].map((s) => s + '在' + g.name + full(roleOf(g, stars[s]))).join('、'),
        'A127',
        g === year ? '規則延伸' : '書義整理',
      )
    }
    const active = ['文昌', '文曲'].filter((s) => stars[s] === g.pos)
    if (active.length)
      add(
        'meet-' + g.name,
        g.name + '走到' + active.join('、'),
        '這段時間較有機會展現平時累積的表達能力。' +
          (active.includes('文昌') ? '正式書寫尤其值得發揮。' : '口頭說明尤其值得發揮。'),
        g.name + '命宮在' + branches[g.pos] + '，遇按時辰排的' + active.join('、'),
        'A48–52',
        '星性延伸',
      )
    if (stars['七殺'] === g.pos)
      add(
        'seven-' + g.name,
        '把握短時間的表現',
        '書中認為這時有突然脫穎而出的機會，但狀態也可能來去得快。',
        g.name + '命宮遇七殺',
        'C413',
      )
  }
  const pos = stars['天梁'],
    around = [0, 4, 6, 8].map((k) => mod(pos + k))
  if ('子午'.includes(branches[pos]) && ['祿存', '文昌'].every((s) => around.includes(stars[s])))
    add(
      'liang',
      '有利於學習的組合',
      '書中把這個組合與學問及考試表現連在一起，名次仍取決於實際作答。',
      '天梁在子午，三方四正見文昌與祿存',
      'A39',
    )
  for (const s of ['恩光', '天貴'])
    if (stars[s] === at(b.natal, 8))
      add(
        'honor-' + s,
        '師長的肯定',
        '在求學階段偏向應試有助，進入職場後偏向受主管賞識。',
        s + '在官祿宮',
        'A75–76',
      )
  if (b.natal.fly[2].pos === at(b.natal, 8))
    add(
      'research',
      '把研究做深',
      '你容易掌握一門學問的說法，實際執行卻可能省略步驟。研究和教學可以幫你把理解做得更扎實。',
      '生年科在官祿',
      'D78–79',
    )
  if (decade) {
    const a = flights(b, decade, 8)[2],
      m = flights(b, decade, 6)[2],
      d = decade.fly[0]
    if (a.pos === at(b.natal, 6) && [0, 6].includes(b.palaces[d.pos].role) && decade.pos === at(b.natal, 11))
      add(
        'away-1',
        '求學與外地相連',
        '這一步運和書中外出求學命例的三項條件吻合。讀書和離開熟悉的環境同時被提起，仍要看實際志願與條件。',
        '大命疊本父，大命祿入本命遷線，大官科入本遷',
        'E120–121',
        '命例比對',
      )
    if (m.opp === at(decade, 11) && '寅申巳亥'.includes(branches[m.opp]))
      add(
        'away-2',
        '異地學習的線索',
        '書中的求學案例也有移動與文書相連的情況。單憑這一點，還不能推斷是否錄取。',
        '大遷科照大父，落四馬地',
        'E121',
        '命例比對',
      )
  }
  if (layer !== b.natal) {
    const on = [0, 8, 11]
    for (const e of layer.fly.filter((e) => ['文昌', '文曲'].includes(e.star) && e.k >= 2)) {
      const g = (layer === decade ? [b.natal, decade] : groups).filter((g) => on.includes(roleOf(g, e.pos)))
      const what = e.star === '文昌' ? '正式書寫、題目規則與繳交格式' : '口頭陳述、舉例和用詞'
      add(
        'cw-' + e.star + e.mark,
        layer.name + '的' + (e.k === 2 ? '表達機會' : '核對重點'),
        (e.k === 2 ? '適合練習讓人看懂你的思路，重點是' : '容易因表達上的細節分心，宜特別複核') +
          what +
          '。' +
          (g.length ? '這顆星也落在讀書要看的位置。' : '這是表達方面的提醒，不能單獨用來推論考試成敗。'),
        layer.name +
          e.star +
          '化' +
          e.mark +
          '在' +
          branches[e.pos] +
          (g.length ? '，疊' + g.map((t) => t.name + full(roleOf(t, e.pos))).join('、') : ''),
        'C450–451',
        '規則延伸',
      )
    }
  }
  return lines
}

// Each column is an editorial application, never presented as an author's prediction.
const actions = [
  ['把力氣放回喜歡的事', '主動決定優先順序', '讓成果被看見', '替最掛心的事留一點餘裕'],
  ['從有興趣的題型找回手感', '把握主動練習的時間', '適合把懂的內容寫出來', '容易卡在細節，先守住會拿的分數'],
  ['找願意合作的人談想法', '適合主動接下明確的任務', '整理作品，讓成果能被檢視', '工作容易纏身，先界定責任'],
  ['看清收入從哪裡來', '掌握支出由誰決定', '把收支分門別類', '留意尚未結清的款項'],
  ['讓關心變成對方感受得到的陪伴', '兩人需要商量誰來決定', '適合談清楚彼此的期待', '關心容易變成壓力'],
  ['把時間留給共同生活', '重新分配家中責任', '適合整理住處與家庭規畫', '留意還沒說開的家務負擔'],
  ['保留一段喜歡的日常', '做事有衝勁，也要有停下來的時間', '替反覆的思緒找到出口', '事情容易掛在心上'],
]
const suggestions = [
  [
    '選一件自己願意投入、也能完成的事。',
    '先說明你想負責哪一段，其他部分交給合適的人。',
    '用一個具體成果，讓別人了解你在做什麼。',
    '把放不下的事拆成今天能處理的一步，其餘另外排時間。',
  ],
  [
    '從一組熟悉的題目開始，再接一組同觀念的變化題，看看能不能換一種方式解。',
    '限時完成一回試題，分別記錄答錯和來不及寫的題目，下一輪只調整最耗時的步驟。',
    '闔上筆記寫一次完整答案，再對照評分標準，把漏掉的關鍵詞補進去。',
    '把錯題分成觀念、看錯題目、時間不足三類。最後一輪只複查最常失分的那一類。',
  ],
  [
    '約熟悉工作內容的人聊一次，確認機會需要的條件。',
    '先釐清決策權、時程和交付標準，再承接新責任。',
    '把近期成果整理成一頁，寫清你解決了什麼問題。',
    '檢查哪些工作反覆退回，先和對方核對完成標準。',
  ],
  [
    '把經常性收入和一次性收入分開記錄。',
    '確認共同開銷由誰同意、由誰付款。',
    '核對帳單和收據，把未結清的項目單獨列出。',
    '先把已承諾的支出列出來，分清可用與尚未入帳的金額。',
  ],
  [
    '約一段能好好聽對方說話的時間。',
    '一人選一件想自己做主的事，確認彼此能接受的界線。',
    '先說自己的感受，再請對方說說理解到的意思。',
    '提意見之前，先問對方希望你陪著聽，還是一起想辦法。',
  ],
  [
    '安排一件全家可以一起完成的小事。',
    '把一週的家務列出來，輪流選自己能負責的部分。',
    '整理一處每天使用的空間，讓大家知道物品放在哪裡。',
    '把最常重複的家務說清楚，討論誰需要多一點支援。',
  ],
  [
    '留一段不需要交出成果的空白時間。',
    '替今天的工作訂一個明確的結束點。',
    '記下讓自己比較平靜的情境，看看一週內有沒有機會再安排一次。',
    '把擔心的事情寫下來，先分辨哪些能由自己處理。',
  ],
]
export const scopes = [
  [0, 4, 8, 6],
  [8, 11, 0],
  [8, 0, 6],
  [4, 9, 10],
  [2, 8],
  [9, 3, 11],
  [5, 10, 0],
]
const study = {
  0: [
    '找到想學的理由後，動力比較容易延續。',
    '自主安排的意願較強，小心把計畫排得太緊。',
    '在意自己的表現，能不能說清楚所學是重點。',
    '容易反覆懷疑自己的答案，難題可能占用太多時間。',
  ],
  8: [
    '容易在實作中找到樂趣，做過的題目比只讀過的內容更有用。',
    '推進的力量落在實作，適合有時限、能檢查進度的練習。',
    '整理與解說是著力點，也要提防懂得講，動手時卻漏步驟。',
    '容易花很多時間在同一種解法，作答節奏比再加題量重要。',
  ],
  11: [
    '回饋與教材是資源，遇到難題時可善用老師的解釋。',
    '外在要求比較有存在感，先確認老師或考試規章的標準。',
    '書面資料、表達與師長的回饋值得多花心力。',
    '文字和規則容易讓人費心，留意報名資料、題幹限制和答案格式。',
  ],
}
const periodMeaning = [
  ['更願意接近、投入', '想自己掌握節奏', '在乎別人怎麼看，也適合學習', '在意自己的要求，容易反覆推敲'],
  ['願意給同輩幫助', '同輩的意見分量較重', '適合與同輩交換方法', '同輩的請託容易分心'],
  ['有意願靠近彼此', '兩人誰拿主意是焦點', '願意坐下來說明彼此的理由', '容易過度掛心對方，也會牽動工作'],
  ['對晚輩願意付出', '晚輩的自主性較強', '適合解釋與示範', '晚輩或合作的事需要多費心'],
  [
    '接觸收入和資源的機會增加，留存要另看',
    '有開拓收入和掌握用度的動力',
    '適合研究收支的來龍去脈',
    '支出或尚未收回的資源容易占據心思',
  ],
  ['內心傾向接納、放鬆', '想有所行動，容易用力過多', '較能平和表達感受', '身心感受容易牽動日常決定'],
  ['出外能遇到機會，還需要自己去接觸', '有向外開展的推力', '外在形象與表達受重視', '外務容易牽制自己的節奏'],
  [
    '願意經營人脈，也容易遇到資源較多的人',
    '往來對象較有主見',
    '有和專業人士交流的機會',
    '容易被人情與請託牽住',
  ],
  [
    '做事較能用上自己的長處',
    '主動負責和開創的機會增加',
    '適合整理經驗、深入研究或帶領別人',
    '工作需要持續投入，可能壓縮相處時間',
  ],
  [
    '願意添置、改善居住環境',
    '家中的分工與空間有調整動力',
    '想把環境整理得更有秩序',
    '容易掛心住處與家務，留意資源是否被占住',
  ],
  ['容易從喜歡的事情獲得滿足', '自我期許提高', '需要平靜、能整理思緒的空間', '容易為沒發生的事情預先煩惱'],
  ['師長或文件往來有助力', '長輩或規章的影響較強', '適合整理文字、教導與說明', '溝通和文件容易成為負擔'],
]
export function trend(c, t, layer) {
  const { b, year, decade } = c,
    prior = layer === decade ? [b.natal] : layer === year ? [b.natal, decade] : [decade, year]
  const upper = prior.filter(Boolean)
  const relevant = scopes[t]
  const events = layer.fly.flatMap((e) =>
    upper.flatMap((g) => {
      const role = roleOf(g, e.pos)
      if (!relevant.includes(role)) return []
      return [{ ...e, role, g }]
    }),
  )
  // Prefer direct ties. No fabricated scores or dates of events.
  events.sort(
    (x, z) =>
      relevant.indexOf(x.role) - relevant.indexOf(z.role) ||
      (t === 1 ? [2, 3, 0, 1] : [3, 0, 1, 2]).indexOf(x.k) -
        (t === 1 ? [2, 3, 0, 1] : [3, 0, 1, 2]).indexOf(z.k),
  )
  const role = topics[t][2],
    p = b.palaces[at(layer, role)]
  const context = upper.at(-1),
    spot = roleOf(context, p.pos)
  const recurring = events.find((e) =>
    upper.some((g) => g.fly.some((a) => a.pos === e.pos && a.k === e.k && a.star === e.star)),
  )
  const event = events.find((e) => e.role === relevant[0] && e.k === 2 && t === 1) || recurring || events[0]
  const focus = event || p.fly[3],
    k = focus.k
  const echo = event ? upper.filter((g) => g.fly[k].pos === event.pos && g.fly[k].star === event.star) : []
  const ties = upper.map((g) => g.name + full(roleOf(g, p.pos))).join('、')
  const route = full(role) + '走到' + context.name + full(spot)
  const detail = events
    .filter((e, i, a) => a.findIndex((x) => x.k === e.k) === i)
    .map((e) => {
      const who = upper
        .filter((g) => relevant.includes(roleOf(g, e.pos)))
        .map((g) => g.name + full(roleOf(g, e.pos)))
        .join('、')
      return row(
        'touch-' + e.k,
        domains[e.role] + ' · ' + e.star + '化' + e.mark,
        t === 1 ? study[e.role][e.k] : periodMeaning[e.role][e.k] + '。',
        layer.name + layer.stem + '干 → ' + e.star + '化' + e.mark + ' → ' + who,
        'B147–148',
        '規則延伸',
      )
    })
  const repetition = echo.length
    ? echo.map((g) => g.name).join('和') +
      '也有相同的' +
      event.star +
      '化' +
      event.mark +
      '，同一個重點再次出現。'
    : ''
  const src = flights(b, layer, role).find((f) => f.k === 3)
  const path = full(role) + '疊' + ties + '，' + src.path + '，沖' + full(roleOf(layer, src.opp))
  const line = event
    ? detail.find((d) => d.id === 'touch-' + k).text
    : '四化沒有直接落入' +
      upper.map((g) => g.name).join('或') +
      '的主題宮位。這段時間可先看' +
      domains[spot] +
      '如何影響' +
      (t === 1 ? '讀書節奏' : domains[role]) +
      '。'
  let head = event ? actions[t][k] : domains[spot] + '與' + (t === 1 ? '學習' : domains[role]) + '的交集'
  let tip = suggestions[t][event ? k : 2]
  if (t === 1 && event?.role === 11)
    tip = [
      '拿一道錯題請老師指出第一個偏離題意的步驟。',
      '對照簡章列出必帶證件、題型及作答規則。',
      '把一份答案交給同學或老師，請對方圈出最難讀懂的一句。',
      '報名前把期限、證件、繳費和准考證逐項核對，考場上先圈出題目中的否定詞。',
    ][k]
  const cross = upper.map((g) => {
    const edge = flights(b, g, role)[3]
    const dest = roleOf(layer, edge.pos),
      opp = roleOf(layer, edge.opp)
    return { g, dest, opp, edge }
  })
  const monthly = Number.isInteger(layer.n) ? periodReadings(c, t, layer) : []
  return {
    head,
    tip,
    monthly,
    line: monthly.length
      ? monthly.map((v) => v.proof).join(' ')
      : (Number.isInteger(layer.n) ? '延伸解讀｜' : '') + line + repetition,
    detail,
    route,
    path,
    cross,
    events,
    spot,
    role,
    focus,
  }
}
export function timing(c, t, layer) {
  const { decade: d, b, year: y } = c
  const out = periodReadings(c, t, layer)
  const add = (...x) => out.push(row(...x))
  if (t === 3 && Number.isInteger(layer.horse) && layer.horse === b.stars.祿存)
    add(
      'month-horse',
      '這個月的往來與資源',
      '流月天馬走到生年祿存的位置。可留意哪些事情需要出門、交接或聯繫。書中分列各層天馬，流月的生活提示屬延伸應用。',
      layer.branch + '月，月支起馬在' + branches[layer.horse] + '，同見生年祿存。',
      'C48',
      '規則延伸',
    )
  if (!d) return out
  const role = topics[t][2],
    chk = flights(b, d, role)[3],
    actual = roleOf(b.natal, chk.pos),
    op = mod(actual + 6)
  const before = layer === d ? [b.natal] : layer === y ? [d] : [d, y]
  if ([0, 4, 8].includes(role) && t !== 1 && layer === d) {
    const inside = [0, 4, 8].includes(actual),
      outside = [0, 4, 8].includes(op)
    if (inside || outside)
      add(
        'direction-' + role,
        inside ? '付出與留存' : '壓力由對宮傳來',
        inside
          ? '責任落在自己能經營的範圍，雖然費心，仍有收回或累積的可能。'
          : '對面的位置牽動了自己的' + domains[op] + '。書中先看哪裡容易流失，再看這一宮的化祿能否提供支援。',
        '大限' + chk.path + '，入本命' + full(actual) + '，沖本命' + full(op),
        'B160',
      )
  }
  for (const g of before) {
    const up = flights(b, g, role)[3]
    if (up.pos === layer.pos || up.opp === layer.pos)
      add(
        'time-' + g.name,
        up.pos === layer.pos ? '先前的牽掛浮現' : '先前的壓力牽動當下',
        '這段時間，' +
          (t === 1 ? '平常的練習方式' : domains[role]) +
          '和' +
          domains[b.palaces[layer.pos].role] +
          '的關係更明顯。' +
          (up.pos === layer.pos
            ? '可回顧之前一直沒做完的事，看看什麼最占心力。'
            : '外在安排容易牽動手邊的進度，替臨時變動保留時間。') +
          '',
        g.name +
          up.path +
          '，' +
          layer.name +
          '命宮在' +
          branches[layer.pos] +
          '，' +
          (up.pos === layer.pos ? '坐忌' : '受沖'),
        'B156、160',
        '規則延伸',
      )
  }
  if ((t === 3 || t === 0) && layer === d) {
    const df = flights(b, d, 4),
      nf = flights(b, b.natal, 4),
      dc = flights(b, d, 8)
    if (df[3].pos === at(b.natal, 4) && [1, 7].includes(b.palaces[df[0].pos].role))
      add(
        'df-friends',
        '錢與人情往來相連',
        '收支壓力和交友活動一起出現。書中進一步區分資源來自同伴，與替同伴負擔開銷兩種方向。',
        '大財忌入本財，大財祿入本兄友',
        'D208',
      )
    if (dc[3].pos === at(b.natal, 8))
      add(
        'career-return',
        '工作回收要看資源去向',
        [0, 4, 8].includes(b.palaces[dc[0].pos].role)
          ? '工作付出和所得比較能在自己手裡接上。'
          : '工作會占去資源，還要看看成果最後由誰運用。',
        '大官忌入本官，祿入本命' + relation(b, dc[0].pos),
        'D207–208',
      )
    if (df[3].pos === at(b.natal, 0))
      add('saving', '錢收在自己手上', '書中著重節省和保留，不直接等同於收入增加。', '大財忌入本命', 'B160')
    if (df[3].pos === at(b.natal, 8))
      add('business', '資源流向事業', '這段時間比較容易把財力用於經營工作。', '大財忌入本官', 'B160')
    if (nf[3].pos === at(b.natal, 0) && nf[0].pos === at(b.natal, 11))
      add(
        'hosting',
        '平日節省，待客大方',
        '自己花用時留心預算，遇到招待客人卻願意把錢花在場面上。',
        '財帛化忌入命、化祿入父母',
        'D207',
      )
  }
  if (t === 0 && layer === d) {
    const hits = d.fly.slice(0, 3).filter((e) => [0, 4, 8].includes(b.palaces[e.pos].role))
    if (hits.length === 3)
      add(
        'triple',
        '三項助力落在自己這一側',
        '大限的資源、推動力和肯定，集中在自身、收入與工作這三個面向。',
        '大限祿權科皆入本命三方',
        'B147',
      )
    if (d.fly[3].pos === d.pos)
      add(
        'd-self',
        '十年間的反覆課題',
        '同一件事可能需要反覆處理，關鍵在本命' + domains[b.palaces[d.pos].role] + '這一面。',
        '大限命宮自化忌，疊本命' + relation(b, d.pos),
        'B147',
      )
  }
  return out
}
