import { at, branches, full, mod, roleOf, domains } from './chart.js'
import { luAt, horseAt } from './placements.js'

// C217、251、439–441。取四個核心宮位。B157、161 的六宮口徑不套到這一段。
const core = [0, 4, 8, 9]
const owns = (g, i) => core.includes(roleOf(g, i))
const pairAt = (a, b, i) => (a === mod(i - 1) && b === mod(i + 1)) || (a === mod(i + 1) && b === mod(i - 1))
const scopeOf = (k) => ['natal', 'decade', 'year'][k]
export function support(c, add) {
  const { b, decade: d, year: y } = c,
    n = b.natal,
    s = b.stars
  const place = (i) => full(roleOf(n, i)) + '（' + b.palaces[i].label + '）'
  const layers = [n, d, y].flatMap((g, k) =>
    g
      ? [
          {
            k,
            g,
            lu: k === 0 ? s.祿存 : luAt(g.stem),
            ji: g.fly[3],
            name: ['生年', '大限', '流年'][k],
            horses:
              k === 0
                ? [
                    ['命馬', s.命馬],
                    ['月馬', s.月馬],
                  ]
                : [[g.name + '天馬', horseAt(branches[g.pos])]],
          },
        ]
      : [],
  )
  // 同一宮同時有兩匹馬或兩層祿存，只出一次，並保留每一條通路。
  const meetings = new Map()
  const restraints = new Map()
  for (const l of layers) {
    for (const h of layers) {
      const k = Math.max(l.k, h.k)
      const i = l.lu
      const key = k * 12 + i
      for (const [name, p] of h.horses)
        if (i === p) {
          if (!meetings.has(key)) meetings.set(key, { i, k, paths: [] })
          meetings.get(key).paths.push(l.name + '祿存與' + name)
        }
      // 生年與生年由 sandwich 處理。運限祿存的羊、陀也隨該層天干移動。
      if (!k || h.ji.pos !== i || (!l.k && !pairAt(s.擎羊, s.陀羅, i))) continue
      if (!restraints.has(key)) restraints.set(key, { i, k, paths: [] })
      restraints.get(key).paths.push(h.name + h.ji.star + '忌入' + l.name + '祿存')
    }
  }
  for (const { i, k, paths } of meetings.values()) {
    const self = owns(n, i)
    const proof = paths.join('、') + '同在' + place(i)
    const ji = layers.filter((t) => t.k <= k && t.ji.pos === i)
    const conflict = ji.length > 0
    const facts = { i, k, paths, self, conflict }
    const head = self ? '往來帶來的機會' : '資源經過別人的位置'
    const text = self
      ? '書中把祿存和馬星同宮看作在往來中取得資源的機會。'
      : '祿存和馬星在命、財、官、田以外。要先看機會由誰掌握，不能直接當作自己的收穫。'
    add(
      'travel.' + scopeOf(k),
      scopeOf(k),
      [2, 3],
      head,
      text + (conflict ? '同一位置也有化忌，過程還會受到牽制。' : ''),
      proof + (conflict ? '，另見' + ji.map((t) => t.name + t.ji.star + '忌').join('、') : ''),
      'C439',
      facts,
      conflict || !self ? 'conditional' : 'match',
    )
  }
  for (const { i, k, paths } of restraints.values()) {
    const r = roleOf(n, i)
    const sources = b.palaces.filter((p) => p.fly[3].pos === i).map((p) => p.role)
    const trace = owns(n, i) || (d && owns(d, i))
    add(
      'flank.' + scopeOf(k),
      scopeOf(k),
      [0, 3],
      domains[r] + '方面的限制',
      '祿存兩邊有擎羊與陀羅，化忌又落在中間。' +
        (owns(n, i)
          ? '自己能調度的資源受到限制。'
          : r === 7
            ? '書中特別提到交友圈可能縮小，也多了些清靜。'
            : '先分清這個位置代表的人和事，避免直接當作自己的損失。'),
      paths.join('、') +
        '，在' +
        place(i) +
        '，兩側為' +
        branches[mod(i - 1)] +
        '、' +
        branches[mod(i + 1)] +
        (trace && sources.length ? '。從本命' + sources.map(full).join('、') + '飛忌至此。' : ''),
      'C440',
      { i, k, r, paths, sources: trace ? sources : [] },
      'conditional',
    )
  }
  // C441。必須同時有本財疊大命、甲干太陽忌、庚干太陽祿才取書例的緩解條件。
  const home = at(n, 9),
    mind = b.palaces[at(n, 10)]
  if (
    d &&
    n.stem === '壬' &&
    d.stem === '甲' &&
    d.pos === at(n, 4) &&
    home === s.祿存 &&
    s.太陽 === home &&
    d.fly[3].pos === home &&
    pairAt(s.擎羊, s.陀羅, home)
  ) {
    const relief = mind.stem === '庚' && mind.fly[0].star === '太陽' && mind.fly[0].pos === home
    add(
      'flank.home',
      'decade',
      [3, 5],
      '用錢節奏牽動家庭累積',
      '這十年的命宮疊在本命財帛，書中把牽制的來源指向自己的用錢方式。' +
        (relief
          ? '福德宮又把祿送回同一顆太陽，原例把放慢步調、靜下來觀察列為轉機。'
          : '缺少福德宮的同星化祿，不套用原例的轉機。'),
      '大命甲干太陽忌入' +
        place(home) +
        '，祿存同在，羊陀夾宮' +
        (relief ? '。福德庚干太陽祿也入田宅。' : ''),
      'C441',
      { relief, monthHorse: s.月馬 === home },
      'conditional',
    )
  }
  // B116–117。先看原局，再查移入大限的宮位、照向、忌沖與忌入，分開記錄。
  if (d && s.祿存 === at(n, 7) && [s.命馬, s.月馬].includes(s.祿存) && s.祿存 === at(d, 10)) {
    const i = s.祿存,
      cash = b.palaces[at(d, 4)],
      work = b.palaces[at(d, 8)]
    const strike = cash.fly[3].pos === i && cash.fly[3].opp === cash.pos,
      retain = work.fly[3].pos === at(n, 4)
    const proof =
      '本命僕役疊大限福德，祿馬在' +
      branches[i] +
      '，對照大限財帛。' +
      (strike ? '大財' + cash.label + cash.fly[3].star + '忌入祿馬，回沖大財。' : '') +
      (retain ? '大官' + work.label + work.fly[3].star + '忌入本財。' : '')
    add(
      'travel.partners',
      'decade',
      [2, 3],
      '機會和回收要分開看',
      '書中先看朋友或同業帶來的機會。' +
        (strike ? '大限財帛的忌進入祿馬又回沖財帛，往來的款項可能卡住。' : '') +
        (strike && retain ? '但官祿的忌落入本命財帛，原例仍有收回的意思，沒有據此斷成永久的損失。' : ''),
      proof,
      'B116–117',
      { strike, retain, i },
      strike ? 'conditional' : 'match',
    )
  }
  // C444–446。兩星分夾、對照、同坐分開。只列有明確適用宮位者。
  const a = s.左輔,
    h = s.右弼
  for (const r of [...core, 2]) {
    const i = at(n, r),
      opp = mod(i + 6)
    const spread = pairAt(a, h, i)
    const both = a === i && h === i
    const proof = '左輔在' + place(a) + '，右弼在' + place(h)
    if (r === 2) {
      if (a === i || h === i)
        add(
          'aids.pair',
          'natal',
          [4],
          '兩人怎麼配合',
          '書中同時列出兩種相處方式。伴侶可以成為最直接的幫手，遇到分歧也可能需要第三人協調。' +
            (a === i && h !== i
              ? '左輔偏向主動分擔。'
              : h === i && a !== i
                ? '右弼偏向直截了當地提醒。'
                : ''),
          proof,
          'C444–446',
          { both },
          'conditional',
        )
      continue
    }
    if (spread || both || (a === opp && h === opp)) {
      if (spread) {
        const center = n.fly[3].pos === i
        const dangers = ['擎羊', '陀羅', '火星', '鈴星', '地空', '地劫'].filter((star) =>
          [a, h].includes(s[star]),
        )
        if ([a, h].includes(n.fly[3].pos)) dangers.push(n.fly[3].star + '化忌')
        if (center || dangers.length) {
          add(
            'aids.mixed',
            'natal',
            [0, r === 4 ? 3 : r === 9 ? 5 : 2],
            domains[r] + '方面的助力有條件',
            (center ? '兩側有人支持，自己仍受中間的牽掛限制。' : '') +
              (dangers.length ? '幫忙的人也可能帶來阻力，分工前先對齊彼此的期待。' : ''),
            proof +
              '，夾' +
              full(r) +
              (center ? '，中間有生年忌' : '') +
              (dangers.length ? '，鄰宮另見' + dangers.join('、') : ''),
            'C445',
            { r, center, dangers },
            'conditional',
          )
          continue
        }
      }
      const kind = spread ? 'flank' : both ? 'sit' : 'face'
      const name = spread ? '分夾' : both ? '同坐' : '對照'
      const peers = ['紫微', '天府', '天相'].filter((star) => [0, 4, 8].includes(mod(s[star] - i)))
      add(
        'aids.' + kind,
        'natal',
        [0, r === 4 ? 3 : r === 9 ? 5 : 2],
        domains[r] + '方面的分工',
        (spread
          ? '兩側都有人接應，書中把這一種扶持看得最重。'
          : both
            ? '幫手就在身邊，自己也要投入心力把事情協調好。'
            : '助力從對面來，書中認為比兩星同坐更能發揮。') +
          (r === 0 && both && peers.length
            ? '命宮三方又有' + peers.join('、') + '，有帶頭和分工的條件。'
            : ''),
        proof + '，' + name + full(r),
        'C444–446',
        { r, peers },
      )
    }
  }
}
