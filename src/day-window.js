import { roleOf, mod, transform, full } from './chart.js'
import { follow } from './changes.js'

// D88、D100–101 以年、月、日為三個發射與三個受端。日干和日命是兩種資料。
// 沒有日命仍可查實星和已知的年、月位置，但不以兩盤結果冒充三盤總數。
const valid = (i) => Number.isInteger(i) && i >= 0 && i < 12
export function dailyWindow(b, year, month, day) {
  const layers = [year, month, day]
  const labels = ['流年', '流月', '流日']
  const missing = []
  const marks = []
  for (const [i, g] of layers.entries()) {
    if (!valid(g?.pos)) missing.push(labels[i] + '命位')
    const e = g?.fly?.[3],
      stem = g?.stem ?? g?.gz?.[0]
    const p = b.palaces[e?.pos]
    if (
      !p ||
      e.k !== 3 ||
      e.mark !== '忌' ||
      e.opp !== mod(e.pos + 6) ||
      e.star !== transform[stem]?.[3] ||
      b.stars[e.star] !== e.pos ||
      ![p.main, p.minor, p.other].some((list) => list.includes(e.star))
    ) {
      missing.push(labels[i] + '干化忌')
      continue
    }
    const source = labels[i] + '干'
    const add = (edge, kind) => {
      const matches = []
      for (const [j, target] of layers.entries()) {
        if (!valid(target?.pos)) continue
        const role = roleOf(target, edge.pos)
        if ([0, 10, 11].includes(role)) matches.push({ layer: labels[j], role })
      }
      marks.push({ source, kind, stem, star: edge.star, via: edge.via, pos: edge.pos, matches })
    }
    add(e, '主化')
    const extra = follow(b, e)
    if (extra.edge) add(extra.edge, '隨化')
    if (extra.state === 'unknown') missing.push(source + '的隨星' + extra.star)
  }
  const count = (kind) => marks.filter((x) => x.kind === kind).reduce((n, x) => n + x.matches.length, 0)
  const primary = count('主化'),
    extra = count('隨化')
  return {
    type: 'dayWindow',
    ref: 'D100–101',
    ok: missing.length ? null : true,
    missing,
    marks,
    primary,
    extra,
    total: missing.length ? null : primary + extra,
    met: missing.length ? null : primary + extra >= 3,
  }
}

export function dayReading(c) {
  const f = dailyWindow(c.b, c.year, c.timeline?.[0], c.day)
  if (!f.met) return { facts: f, rows: [] }
  const proof = f.marks
    .filter((m) => m.matches.length)
    .map(
      (m) =>
        m.source +
        m.star +
        (m.via ? '隨' + m.via : '') +
        '化忌，對應' +
        m.matches.map((h) => h.layer + full(h.role)).join('、'),
    )
    .join('。')
  return {
    facts: f,
    rows: [
      {
        id: 'concerns.day',
        kind: '條件合讀',
        head: '年、月、日的牽掛重疊',
        text:
          '只對照流年、流月與流日的命宮、父母和福德。主化' +
          f.primary +
          '次，隨化' +
          f.extra +
          '次。書中把這種反覆牽動連到掛心的事，重疊次數不能當作事件次數。',
        proof,
        ref: f.ref,
        facts: f,
      },
    ],
  }
}
