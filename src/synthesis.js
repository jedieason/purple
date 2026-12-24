import { at, mod, domains, full, roleOf, branches } from './chart.js'
import { row, flights, trend, exam } from './rules.js'

// 先對照本命、大限，再找下層是否重複引動同一個位置。
// 這裡的短句是生活應用，和典籍整理分開顯示。
const studyFocus = [
  ['穩定自己的作答節奏', '先做一回不看時間的題目，再限時做同類題，比較失分是來自理解還是壓力。'],
  ['和同學互相出題', '找同學交換各自最常錯的三道題，輪流說明為什麼其他選項不成立。'],
  ['留一段不被打斷的時間', '事先和重要的人講好哪段時間需要專心，結束後再回覆訊息。'],
  ['試著教會一個人', '選一個熟悉的觀念，用兩分鐘向初學者說清楚。講不下去的地方就是要補的缺口。'],
  ['盤點手上的教材', '把教材分成必做、補弱和備查。用最近的錯題決定下一份要打開的資料。'],
  ['安排高專注時段', '在兩個不同時段各做一回短題組，記下看錯題目的次數，把難題排在較清醒的時段。'],
  ['換個環境做模考', '在接近考場的陌生環境試寫一回。若要跨區應試，也實際走一次路線。'],
  ['把同儕意見用在訂正', '請同伴只看你的答案，指出哪一步他看不懂。先補齊那一步，再對標準解答。'],
  ['練習完整交卷', '照正式題型完成一回，從讀題、配時到檢查都走一次，找出最常被擠掉的步驟。'],
  ['整理讀書環境', '把常用資料固定在一個地方，收起不需要的書和通知。用相同時長比較完成題數。'],
  ['找回能持續的讀書方式', '先選一個有興趣的小題，寫出它和必考觀念的關係。讓進度從能完成的部分開始。'],
  ['用評分規準校正答案', '拿一題請老師指出評分關鍵，下一題自己照標準改，確認有沒有漏掉必要的詞。'],
]
const verbs = ['最容易投入的是', '需要你拿主意的是', '值得說清楚的是', '最容易讓你掛心的是']
const crossTopics = [
  [
    '自己的方向',
    '親近同輩的分工',
    '和伴侶的相處',
    '對晚輩的照顧',
    '資源如何運用',
    '日常節奏',
    '在外的變化',
    '人際往來',
    '工作安排',
    '家庭生活',
    '內心的滿足感',
    '長輩與文書',
  ],
  [],
  [
    '自己想接的角色',
    '同事之間的分工',
    '工作和陪伴的取捨',
    '帶人和授權',
    '投入和報酬',
    '工作量與休息',
    '對外發展',
    '團隊合作',
    '職責與交付',
    '在家與工作的界線',
    '工作的意義',
    '主管與制度',
  ],
  [
    '自己決定的支出',
    '手足間的金錢往來',
    '共同開銷',
    '照顧晚輩的花費',
    '日常收支',
    '照顧自己的開銷',
    '外地的花費',
    '朋友之間的帳目',
    '工作收入與成本',
    '家用與累積',
    '興趣與享受',
    '長輩與單據',
  ],
  [
    '自己的需要',
    '彼此的手足關係',
    '兩人的承諾',
    '照顧晚輩的分工',
    '兩人如何用錢',
    '照顧彼此的方式',
    '兩人各自的空間',
    '共同朋友圈',
    '忙碌時的陪伴',
    '一起生活的習慣',
    '情緒與期待',
    '雙方長輩的意見',
  ],
  [
    '自己在家的角色',
    '手足分工',
    '和伴侶一起生活',
    '晚輩的需要',
    '家庭預算',
    '日常作息',
    '外出與返家',
    '親友往來',
    '工作和家務',
    '居家空間',
    '在家能否放鬆',
    '長輩的需要',
  ],
  [
    '對自己的要求',
    '同輩間的比較',
    '相處時的感受',
    '照料別人的心力',
    '開銷帶來的感受',
    '身體的節奏',
    '外出時的狀態',
    '人情往來的負擔',
    '下班後的心情',
    '休息的空間',
    '獨處時的念頭',
    '面對期待的壓力',
  ],
]
export function lens(c, t, layer, tr = trend(c, t, layer)) {
  const { b, year, decade } = c
  const outer = layer === decade ? b.natal : layer === year ? decade || b.natal : year
  const role = roleOf(outer, layer.pos)
  const isMonth = layer !== decade && layer !== year
  const on = tr.events.length > 0
  const f = flights(b, layer, tr.role)
  const hit = f[3],
    aid = f[0]
  let [heading, practice] = studyFocus[role]
  const links = tr.events.map((e) => e.star + '化' + e.mark + '入' + e.g.name + full(e.role))
  const topicRole = roleOf(outer, at(layer, tr.role))
  const p = at(layer, tr.role),
    palace = b.palaces[p]
  const proof =
    layer.name +
    '命宮落' +
    outer.name +
    full(role) +
    '，' +
    layer.name +
    full(tr.role) +
    '疊' +
    outer.name +
    full(topicRole) +
    '（' +
    palace.label +
    '）'
  const interest = crossTopics[t][topicRole]
  if (t !== 1) {
    heading = (on ? verbs[tr.focus.k] : '留意') + interest
    practice = tr.tip
  }
  let context = ''
  if (t === 1) {
    const [title] = studyFocus[topicRole]
    context =
      (isMonth ? '本月' : layer === year ? '今年' : '這十年') +
      '的學習重點可以從「' +
      heading +
      '」著手。' +
      (title !== heading ? '在實際練習時，試著「' + title + '」。' : '')
  } else {
    const why = on ? crossTopics[t][tr.focus.role] : ''
    context =
      why && why !== interest
        ? '把「' + why + '」和「' + interest + '」放在一起看。'
        : '這段時間，' + interest + '值得多花一點心思。'
  }
  return { heading, proof, practice, context, links, hit, aid, topicRole, role }
}
export function moreRules(c, t, layer, tr) {
  const { b, decade: d, year } = c
  const a = [],
    push = (...args) => a.push(row(...args))
  const isD = layer === d,
    isY = layer === year
  const outer = isD ? b.natal : isY ? d || b.natal : year

  const sub = flights(b, layer, tr.role)
  const support = sub[0],
    drag = sub[3]
  if (t === 1) {
    const material = flights(b, layer, 11)
    const papers = material[3]
    const onPaper = [11, 8, 0].includes(papers.dst)
    const visible = [11, 8, 0].includes(sub[2].dst)
    if (visible)
      push(
        'edu-output',
        '把解題過程交給別人看',
        '學習成果和表達直接相連。' +
          {
            0: '可以試著不看提示，把整題重做一遍。',
            8: '整理的方法容易直接用在考題裡，注意是否過度著重形式。',
            11: '讓師長批改一份正式的作答，比多讀一次講義更能看出缺口。',
          }[sub[2].dst],
        layer.name + sub[2].path,
        'E120–121',
        '規則延伸',
      )
    if (onPaper)
      push(
        'paper-ji',
        '文件與作答要一起核對',
        {
          0: '容易把外界要求放在心上。核對時，將題目真的要求和自己猜測的要求分開。',
          8: '注意答題格式和交付時點，避免內容會寫、卻因規定漏分。',
          11: '容易在文件細節上來回檢查。把期限、格式和必要附件各核對一次。',
        }[papers.dst],
        layer.name + papers.path,
        'E120、385',
        '規則延伸',
      )
    const move = flights(b, layer, 6)
    if ([move[1], move[2]].some((e) => [11, 5].includes(e.dst))) {
      const m = move.find((e) => [1, 2].includes(e.k) && [11, 5].includes(e.dst))
      push(
        'move-exam',
        '有跨區應試或外地求學計畫時',
        '移動和文書這兩件事在同一條軸線上。若要到外地應試，建議把交通和報到文件放在同一份清單。',
        layer.name + m.path + '，與書例部分結構相似',
        'E120–121',
        '規則延伸',
      )
    }
    if (isY && year.fly[3].pos === year.dou)
      push(
        'dou-annual',
        '年度安排保留彈性',
        '年度的牽掛落在起算正月的位置。這項訊號適用全年，不能用它單獨挑出某個月。',
        '流年化忌入斗君宮',
        'B148',
      )
  } else {
    for (const f of [support, drag]) {
      if (!f.meta) continue
      push(
        'flow-' + tr.role + '-' + f.k,
        (f.k === 0 ? '投入的地方' : '分心的原因') + ' · ' + domains[f.dst],
        f.meta.text,
        layer.name + f.path + '。以本命宮義延伸對照這一層。',
        f.meta.ref,
        '規則延伸',
      )
    }
  }
  if (!d) return a
  if ((t === 3 || t === 2 || t === 0) && (isD || isY)) {
    const income = flights(b, d, 4),
      work = flights(b, d, 8)
    const bag = [4, 9].map((r) => b.palaces[at(b.natal, r)])
    for (const p of isD ? bag : []) {
      const stored =
        p.pos === b.natal.fly[3].pos &&
        '辰戌丑未'.includes(p.branch) &&
        !p.fly.some((e) => e.pos === p.pos) &&
        b.natal.fly.slice(0, 3).every((e) => e.pos !== p.pos) &&
        b.stars.祿存 !== p.pos
      if (!stored) continue
      const bust = d.fly[3].opp === p.pos
      push(
        'store-' + p.role,
        '資源的留存條件',
        '書中稱為「入庫忌」，重心在守住和累積。' +
          (bust ? '大限的化忌又沖到這個位置，原本的留存條件出現變動。' : '這組條件本身不能推斷實際金額。'),
        full(p.role) +
          '在' +
          p.branch +
          '，只有生年忌，無祿權科、祿存或自化' +
          (bust ? '，大限忌沖此宮' : ''),
        'D97–98',
      )
    }
    if (!isD) {
      const links = [d.fly[3], income[3], work[3]].filter((e) => [0, 4, 8].includes(roleOf(b.natal, e.opp)))
      const signals = [year.fly[3], flights(b, year, 4)[3]]
      const repeated = links.find((e) => signals.some((f) => f.opp === e.opp))
      if (repeated && isY)
        push(
          'repeat-fin',
          '同一個位置再次受沖',
          '大限已出現的收支壓力，這一年再度牽動同一處。要先確認現實中是工作成本、家庭支出還是付款時差。',
          '大限命財官有化忌沖本命' + full(roleOf(b.natal, repeated.opp)) + '，太歲干或流財再沖同宮',
          'C484',
          '規則延伸',
        )
    }
  }
  if (isD && [0, 4].includes(t)) {
    const peer = d.fly.filter(
      (e) => [1, 7].includes(b.palaces[e.pos].role) || [1, 7].includes(roleOf(d, e.pos)),
    )
    for (const e of peer)
      push(
        'dec-peer-' + e.k,
        '這十年接觸的圈子',
        [
          '往來對象中，資源較多、願意分享的人容易出現。',
          '容易和有主見、能作決定的人一起做事。',
          '有機會認識有學問的人，也適合結伴進修。',
          '交友圈較廣，人情請託可能讓你感到吃力。',
        ][e.k],
        '大限' +
          e.star +
          '化' +
          e.mark +
          '入本命' +
          full(b.palaces[e.pos].role) +
          '、大限' +
          full(roleOf(d, e.pos)),
        'E73',
      )
  }
  return a
}
export function highlights(c) {
  const hits = exam(c, c.year).filter(
    (r) => r.id.includes('流年') || r.id.startsWith('away') || r.id === 'liang',
  )
  const cases = c.timeline.map((m, i) => ({ m, i, e: trend(c, 1, m).events }))
  const chosen = new Set()
  const picks = []
  for (const [k, label] of [
    [2, '表達與成果'],
    [1, '主動練習'],
    [3, '核對與訂正'],
    [0, '請益與吸收'],
  ]) {
    const candidates = cases.filter((r) => !chosen.has(r.i) && r.e.some((x) => x.k === k))
    const found =
      candidates.find((r) => r.e.some((x) => x.k === k && ['文昌', '文曲'].includes(x.star))) ||
      candidates.find((r) => r.e.filter((x) => x.k === k).length > 1) ||
      candidates[0]
    if (!found) continue
    chosen.add(found.i)
    const e = found.e.find((v) => v.k === k)
    picks.push({
      label,
      i: found.i,
      name: found.m.name,
      why: e.star + '化' + e.mark + '入' + e.g.name + full(e.role),
    })
  }
  return { hits, picks: picks.sort((a, b) => a.i - b.i) }
}
