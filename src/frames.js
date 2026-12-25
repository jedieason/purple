import { full, at, roleOf } from './chart.js'
import { pivotPath, layerName, emission, traceTurns } from './turns.js'
import { starFrame } from './star-frame.js'

// E42、59–61 不能把第二層的相對位置本身當作啟用條件。
// 同一盤的起點向承接位置實飛，或後一層的對應宮與起點重疊。
export function frameLink(c, g, base, path, upper = null) {
  const { b } = c
  const route = pivotPath(b, g, base, path)
  if (!route || route.status !== 'complete') return null
  const steps = []
  for (const slot of route.trail) {
    const origin = at(g, slot.base)
    const reverse =
      upper && upper !== g && (origin === at(upper, slot.role) || slot.pos === at(upper, slot.base))
    const links = []
    let complete = true
    for (const key of [slot.base]) {
      const src = at(g, key)
      const to = slot.pos
      for (const e of b.palaces[src].fly) {
        if (!Number.isInteger(e.pos)) complete = false
        else if (e.pos === to) {
          const current = emission(b, g, key, e.k)
          if (current) links.push(current)
          else complete = false
        }
      }
    }
    const ok = links.length || reverse ? true : complete ? false : null
    steps.push({ slot, links, overlap: !!reverse, ok, origin })
  }
  const ok = steps.some((x) => x.ok === false) ? false : steps.some((x) => x.ok === null) ? null : true
  return { ok, base, path, steps, position: steps.at(-1).slot.pos }
}

const readings = [
  [
    4,
    10,
    [3],
    '仍在流動的小財庫',
    '兄弟宮仍看手足。從財帛起第十位，才兼看還在進出、可以周轉的錢，和長期留在田宅的積累有別。',
    'E59–60',
  ],
  [
    10,
    10,
    [6],
    '心境和人際環境',
    '僕役保留交友的原義。從福德起第十位，又有實際連結，才從平常接觸的人看心情如何安頓。',
    'E209–210',
  ],
  [
    2,
    6,
    [4],
    '從交友回看兩人相處',
    '交友宮仍指自己與人往來的情形，從夫妻立極又是第六位。兩處連動時，可以從交往方式回看相處的基礎。',
    'E42、E259',
  ],
  [
    8,
    6,
    [2],
    '一起做事的基礎',
    '兄弟原看手足。從官祿起第六位，又有工作上的連結，才把一起做事的同伴納入考量。',
    'E35–42、E59–61',
  ],
]
export function frames(f) {
  const { n, d, b, ray, rule, source, publish, tag } = f
  for (const g of [n, d].filter(Boolean))
    for (const [base, ordinal, topics, head, text, ref] of readings) {
      const frame = frameLink(f.c, g, base, [ordinal], n)
      if (!frame) continue
      const { slot, links, overlap, ok } = frame.steps[0]
      const key = [tag(g), base, ordinal].join('.')
      const place = source(
        'relative',
        key,
        { base, ordinal, role: slot.role, original: slot.natal, pos: slot.pos },
        layerName(g) +
          full(base) +
          '起第' +
          ordinal +
          '位在' +
          f.place(g, slot.pos) +
          '，原為本命' +
          full(slot.natal),
      )
      const evidence = links.map((e) => [ray(g, e.role, e.k)])
      const bridge = source('frameBridge', key, { overlap }, overlap ? '本命與大限兩個宮職相疊' : '', ok)
      const opened = rule(
        'frame',
        key,
        ref,
        [[place, { pos: '$target' }], [bridge], ...evidence],
        () => place.value,
      )
      // 相對位置直接呈現在該宮格。未啟動時保留原義。
      if (opened.ok && base === 4) publish(opened, g, [base, slot.role], topics, head, text)
      else if (opened.ok && base !== 8)
        opened.reading = { head, text, roles: [base, slot.role], scope: tag(g) }
    }
  // 星系本體與同坐星不混。原星盤只在實坐成立時具有相應的體或照。
  for (const s of Object.keys(b.stars)) {
    if (!b.palaces[b.stars[s]]?.main.includes(s)) continue
    const q = starFrame(b, s)
    if (!q) continue
    if (q.body) {
      const v = q.body
      rule(
        'starBody',
        s,
        'C70–71',
        [
          [f.seat(s), { pos: '$start' }],
          [f.seat(v.star), { pos: v.pos }],
        ],
        (x) => ({ ...v, base: x.$start }),
        { explain: () => s + '第六位取' + v.star + v.mode },
      )
    }
  }
}

export function alternate(f) {
  const { b, n, d, rule, ray } = f
  // B163–164 同一物理起線只轉一次。保留每一轉與停止處，和 E337 的連續送忌分開。
  for (let r = 0; r < 12; r++)
    for (const k of [0, 3]) {
      const route = traceTurns(b, n, r, k, d)
      let parent
      for (const [i, e] of route.steps.entries()) {
        const last = i === route.steps.length - 1
        const checks = parent ? [[parent, { to: '$at', terminal: false }]] : []
        checks.push([ray(n, e.role, e.k), { from: '$at', pos: '$to' }])
        parent = rule(
          'turn',
          [r, k, i + 1].join('.'),
          'B163–164',
          checks,
          (v) => ({
            from: v.$at,
            to: v.$to,
            src: r,
            first: k,
            k: e.k,
            index: i + 1,
            terminal: last && route.status !== 'incomplete',
            natal: e.natal,
            local: e.local,
            status: last ? route.status : 'next',
            stops: last ? route.stops : [],
            weak: route.weak,
          }),
          { explain: () => (last ? route.stops.join('、') : '') },
        )
      }
    }
}
