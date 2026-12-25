// C58–74, C127–420。只讀取同一星系的固定關係，另一系同坐的星仍屬原宮。
// 順序由星系起點沿地支正向，空位只表示本系未列星。
import { full, mod, roleOf, transform } from './chart.js'
import { emission } from './turns.js'
const groups = [
  ['紫微', '', '', '', '廉貞', '', '', '天同', '武曲', '太陽', '', '天機'],
  ['天府', '太陰', '貪狼', '巨門', '天相', '天梁', '七殺', '', '', '', '破軍', ''],
]
// C70–71 明列的體。照與坐分列，尤其巨門的第六位坐破軍，另取天相照。
const bodies = {
  紫微: '天同',
  天機: '照紫微',
  太陽: '廉貞',
  武曲: '照太陽',
  天同: '照武曲',
  廉貞: '天機',
  天府: '照太陰',
  太陰: '照貪狼',
  貪狼: '照巨門',
  巨門: '照天相',
  天相: '照天梁',
  天梁: '照七殺',
  七殺: '太陰',
  破軍: '天梁',
}
const family = (s) =>
  ['天機', '太陽', '天同', '太陰', '巨門', '天梁'].includes(s)
    ? '機巨同梁'
    : Object.hasOwn(bodies, s)
      ? '殺破狼'
      : null
const seated = (b, s) => Number.isInteger(b.stars[s]) && b.palaces[b.stars[s]]?.main.includes(s)
export function structure(b, pos) {
  if (!Number.isInteger(pos) || pos < 0 || pos > 11) return null
  const axis = [pos, mod(pos + 6)]
  const stars = axis.flatMap((i) => b.palaces[i]?.main.filter((s) => b.stars[s] === i && family(s)) || [])
  const kinds = new Set(stars.map(family))
  if (kinds.size !== 1) return null
  return { pos, stars, kind: family(stars[0]) }
}
export function roots(b) {
  const stem = b.palaces.filter((p) => p.stem === b.natal.stem).map((p) => p.pos)
  const branch = b.palaces.find((p) => p.branch === b.yearGZ[1])?.pos
  return { stem, branch }
}
export function starFrame(b, star, layer = b.natal) {
  const group = groups.find((a) => star && a.includes(star))
  if (!group || !seated(b, star) || !Number.isInteger(layer?.pos) || layer.pos < 0 || layer.pos > 11)
    return null
  const pos = b.stars[star]
  const slots = Array.from({ length: 12 }, (_, relative) => {
    const i = mod(pos - relative),
      p = b.palaces[i],
      expected = group[mod(group.indexOf(star) - relative)]
    return {
      relative,
      pos: i,
      label: p.label,
      natal: p.role,
      layer: roleOf(layer, i),
      star: expected && b.stars[expected] === i && seated(b, expected) ? expected : null,
      missing: !!expected && (!seated(b, expected) || b.stars[expected] !== i),
    }
  })
  const tag = bodies[star],
    reflect = tag.startsWith('照'),
    s = slots[reflect ? 11 : 5]
  const body =
    s.star === tag.replace('照', '')
      ? { star: s.star, mode: reflect ? '對宮照' : '實坐', pos: s.pos, target: slots[5].pos }
      : null
  const relative = (e) => ({
    ...e,
    relative: roleOf({ pos }, e.pos),
    linked: slots[roleOf({ pos }, e.pos)].star === e.star,
  })
  const outbound = [0, 1, 2, 3]
    .map((k) => emission(b, b.natal, b.palaces[pos].role, k))
    .filter(Boolean)
    .map(relative)
  return { star, pos, kind: family(star), slots, body, outbound, complete: !slots.some((s) => s.missing) }
}
export function structureSummary(c) {
  const { b, decade: d } = c,
    life = structure(b, b.natal.pos)
  if (!life) return ''
  const direct = life.kind === '殺破狼'
  const body = b.palaces[b.natal.pos].main
    .map((s) => {
      const f = starFrame(b, s)
      return f?.complete && f.body ? s + '的第六位有' + bodyDescription(f) : ''
    })
    .filter(Boolean)
  const inner = body.length ? '從命宮主星再看內在，' + body.join('。') + '。' : ''
  const step = d && structure(b, d.pos)
  const text = direct
    ? '遇到新局面，通常先動手，再從實作中修正。'
    : '碰到變化，通常先釐清關係和細節，再決定怎麼做。'
  const timing = !step
    ? ''
    : step.kind === life.kind
      ? '這一限的做事節奏和本命較接近。'
      : direct
        ? '這一限轉到機巨同梁，事情慢下來時，原本習慣的推進方式可能使不上力。'
        : '這一限轉到殺破狼，常要邊做邊決定。等到每個細節都想清楚，可能已經跟不上進度。'
  return '命遷線見' + life.stars.join('、') + '，屬' + life.kind + '。' + text + inner + timing
}
// 四化啟示將同干的兩星並讀。不能任選兩條不同來源的邊拼合。
const pairs = {
  紫微: {
    乙: [2, 3, '太重視名聲或面子，可能讓家人和居住安排承受代價。'],
    壬: [1, 3, '掌握決定權的同時，得留意付出的金錢和人際距離。'],
  },
  天機: {
    乙: [0, 3, '擅長想辦法，回到家卻可能因為反覆講道理而失了和氣。'],
    丙: [1, 3, '一心把安排抓在手上，容易讓周圍的人也跟著緊張。'],
    丁: [2, 3, '聰明的表達能引人注意，也容易招來議論。'],
    戊: [3, 0, '忙著追求更多，反而可能忽略原本的判斷。'],
  },
  太陽: {
    庚: [0, 3, '喜歡交際，來往愈多，愈要留意有沒有協調好彼此的需要。'],
    辛: [1, 3, '用強勢的方式向外爭取，可能遇到反彈或文書上的阻礙。'],
    甲: [3, 0, '想守住原來的規矩，對外的表達反而容易顯得生硬。'],
  },
  武曲: {
    己: [0, 3, '談錢時若只看得失，可能傷了感情。'],
    庚: [1, 3, '積極開拓收入和維持相處的和諧，兩件事容易互相拉扯。'],
    甲: [2, 3, '希望別人看到自己的實力，事業與交際上的支出可能跟著增加。'],
    壬: [3, 0, '把資源用在維護、照顧他人時，也要看自己能否負擔。'],
  },
  天同: {
    丙: [0, 3, '越想讓大家相處愉快，越可能被自己訂的框架綁住。'],
    丁: [1, 3, '急著主導協調，反而容易把意見分歧變成爭論。'],
  },
  太陰: {
    丁: [0, 3, '內心在意關係安穩，說出口的話卻可能讓家人有壓力。'],
    戊: [1, 3, '有主見時也容易為另一半、工作和資源分配反覆費心。'],
    庚: [2, 3, '願意把事情做得周到，協調彼此期待仍可能費力。'],
    癸: [2, 3, '外在看來平順，內心仍可能覺得情感上有所欠缺。'],
  },
  貪狼: {
    癸: [3, 0, '想突破現狀，卻容易因為距離理想太遠而感到不滿。'],
    己: [1, 3, '處處要強時，容易忽略對方的感受。'],
  },
  巨門: {
    辛: [0, 3, '能用言語說服人，文件和文字細節仍可能讓人吃虧。'],
    癸: [1, 3, '急著在言語上占上風，容易留下心結。'],
  },
  天梁: {
    乙: [1, 3, '願意照顧別人，也可能把家裡的責任一併攬在身上。'],
    己: [2, 3, '喜歡替人安排，對方卻未必覺得貼心。'],
  },
}
export function starPair(b, star, g = b.natal) {
  const entry = Object.hasOwn(pairs, star) && pairs[star][g?.stem]
  if (!entry || g !== b.natal || !starFrame(b, star)) return null
  const [a, z, text] = entry
  const edges = [a, z].map((k) => emission(b, g, 0, k, true))
  if (edges.some((e) => !e) || transform[g.stem][a] !== star) return null
  return {
    text,
    edges,
    proof: edges.map((e) => e.star + e.mark + '在' + full(b.palaces[e.pos].role)).join('、'),
  }
}

// 各星「星盤結構」下段取用的相對位置。只列圖、文均能定位的部分。
// 天相的章圖另作保留檢查，這裡只按 C70 取其體，不借用該頁判詞。
const topicsByStar = {
  紫微: {
    1: '與人來往的方式',
    3: '對待子女和家中事務',
    4: '看待收支的方式',
    5: '如何看待自己',
    8: '處理事情的方式',
  },
  天機: { 11: '與長輩相處及內在想法', 2: '對待伴侶', 3: '對待子女', 4: '面對財務', 7: '待人交友' },
  太陽: { 1: '與人交際', 2: '對待伴侶', 9: '對待家宅與子女', 10: '內心取向如何影響收支' },
  武曲: { 1: '人際往來', 8: '做事方式', 9: '對待家宅與子女', 4: '金錢觀與收支' },
  天同: { 7: '人際往來', 8: '做事方式', 3: '對待子女與家宅', 10: '內心取向如何影響收支' },
  廉貞: { 7: '人際往來', 8: '做事方式', 9: '對待家宅與子女', 4: '金錢觀與收支' },
  天府: { 7: '交際方式', 8: '做事方式', 9: '對待家宅與子女', 10: '內在偏好' },
  太陰: { 1: '與人往來', 8: '做事方式', 9: '家宅安排', 3: '對待子女', 10: '內心取向如何影響收支' },
  貪狼: { 1: '對待同輩', 2: '對待伴侶', 8: '做事方式', 9: '家宅與子女', 10: '內心取向如何影響收支' },
  巨門: {
    1: '人際往來',
    2: '伴侶關係與做事方式',
    9: '對待家宅',
    10: '內心取向如何影響收支',
    5: '自身身心的表現',
  },
  天梁: {
    1: '對待同輩',
    7: '人際往來',
    2: '與伴侶相處及做事方式',
    3: '對待子女與家宅',
    4: '收支情形',
    11: '對待長輩',
    5: '自身身心的表現',
  },
  七殺: { 1: '交際方式', 2: '對待伴侶', 8: '做事方式', 3: '子女與家宅', 4: '收支與內心取向' },
  破軍: { 8: '做事方式及對待伴侶', 9: '對待家宅與子女', 4: '收支與內心取向', 7: '對待同輩' },
}
// C149 點明的星系關係。不能因為同宮，便把另系的化星算作該相對宮的那一顆。
const purpleLinks = {
  甲: [
    [0, 8],
    [2, 4],
    [3, 3],
  ],
  丙: [
    [0, 5],
    [3, 8],
  ],
  戊: [[3, 1]],
  庚: [
    [0, 3],
    [1, 4],
    [3, 5],
  ],
  壬: [
    [1, 0],
    [3, 4],
  ],
}
export function frameContext(b, f) {
  if (!f?.complete || !seated(b, f.star) || b.stars[f.star] !== f.pos) return null
  const sixth = f.slots[5],
    notes = topicsByStar[f.star] || {}
  const locations = f.slots.flatMap((v) => {
    if (!v.star || !notes[v.relative]) return []
    return [{ ...v, meaning: notes[v.relative] }]
  })
  const list = f.star === '紫微' && purpleLinks[b.natal.stem]
  const hits = list
    ? list.map(([k, r]) => {
        const edge = emission(b, b.natal, 0, k, true),
          slot = f.slots[r]
        if (!edge || edge.pos !== slot.pos || slot.star !== edge.star) return null
        return { ...slot, mark: edge.mark }
      })
    : []
  return { locations, sixth, links: hits.every(Boolean) ? hits : [] }
}
export function bodyDescription(f) {
  if (!f?.body || !f.complete) return '本體關係待核'
  const seat = f.slots[5].star
  return (
    (seat ? seat + '實坐' : '') +
    (f.body.mode === '對宮照' ? (seat ? '，另有' : '') + f.body.star + '從對宮照入' : '')
  )
}
