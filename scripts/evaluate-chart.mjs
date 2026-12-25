// 明示的圖盤與生日盤互斥。沒有查詢生日、預期答案或原圖的依賴。
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import { roles, marks, birth, period, branches, mod, roleOf, transform } from '../src/chart.js'
import { reading } from '../src/reading.js'
import { emission, overlays } from '../src/turns.js'
import assert from 'node:assert/strict'
const main = '紫微天機太陽武曲天同廉貞天府太陰貪狼巨門天相天梁七殺破軍'.match(/../gu)
const seq = '命兄夫子財疾遷友官田福父'
const index = (s) => (s?.length === 1 && branches.includes(s) ? branches.indexOf(s) : null)
export function plate(a, remove = null) {
  assert.ok(index(a.life) != null, '圖盤需指明命宮')
  const cells = Array.isArray(a.cells) ? a.cells : a.cells.trim().split(/\s+/)
  assert.equal(cells.length, 12)
  assert.equal(a.stems.length, 12)
  if (a.month)
    assert.ok(
      index(a.monthPos) != null && Number.isInteger(a.m) && a.m !== 0 && Math.abs(a.m) <= 12,
      '月盤需有月命與月序',
    )
  if (a.year) assert.ok(index(a.year[1]) != null, '流年需有支')
  for (const k of ['birthHour', 'small']) if (a[k] != null) assert.ok(index(a[k]) != null, k + ' 需明示地支')
  for (const [k, max] of [
    ['birthMonth', 12],
    ['dayIndex', 30],
    ['decadeIndex', 12],
  ]) {
    if (a[k] != null) assert.ok(Number.isInteger(a[k]) && a[k] >= 1 && a[k] <= max, k + ' 序號有誤')
  }
  if (a.decadeIndex != null) assert.ok(a.decade, '限序須有大限')
  if (a.dayIndex != null) assert.ok(a.month, '日序須有月層')
  const shown = [...a.stems]
  for (const s of [a.decade, a.previous].filter(Boolean)) {
    const i = index(s[1])
    assert.ok(i != null, '大限需有支')
    if (shown[i] === '?') shown[i] = s[0]
  }
  const stars = {},
    duplicate = new Set()
  const natal = { name: '本命', pos: index(a.life), stem: a.gz?.[0] || null }
  const bodyPos = index(a.body)
  if (a.day || a.dayPos)
    assert.ok(
      a.year && a.month && a.day?.length === 2 && (a.dayPos == null || index(a.dayPos) != null),
      '流日須有年、月及明示日干支，日命未知時省略 dayPos',
    )
  if (a.dou) assert.ok(a.year && index(a.dou) != null, '斗君須明示年層及地支')
  const palaces = cells.map((s, pos) => {
    const items = (Array.isArray(s) ? s : s.match(/../gu) || []).filter((x) => x !== remove)
    for (const star of items) {
      if (star in stars) duplicate.add(star)
      stars[star] = pos
    }
    const stem = shown[pos],
      branch = branches[pos]
    return {
      pos,
      light: {},
      role: roleOf(natal, pos),
      stem,
      branch,
      label: stem + branch,
      body: bodyPos == null ? null : pos === bodyPos,
      unknown: s === '-' || s === '?' || a.sparse || s.includes(remove || '!'),
      main: items.filter((x) => main.includes(x)),
      minor: items.filter((x) => !main.includes(x)),
      other: [],
    }
  })
  for (const s of duplicate) delete stars[s]
  const fly = (stem) =>
    [0, 1, 2, 3].map((k) => {
      const star = transform[stem]?.[k],
        pos = stars[star] ?? null
      return { k, mark: marks[k], star, pos, opp: pos == null ? null : mod(pos + 6) }
    })
  for (const p of palaces) p.fly = fly(p.stem)
  natal.fly = fly(natal.stem)
  const b = {
    mainComplete: !a.sparse && main.every((s) => s in stars),
    sparse: !!a.sparse || shown.includes('?') || main.some((s) => !(s in stars)),
    palaces,
    natal,
    bodyPos,
    stars,
    fly,
    yearGZ: a.gz,
    gender: a.gender,
    lunarMonth: a.birthMonth,
    slot: a.birthHour == null ? undefined : mod(index(a.birthHour) + 2),
    partial: true,
    duplicate: [...duplicate],
  }
  const decade = (s, name) => {
    if (!s) return null
    const p = palaces[index(s[1])]
    if (s[0] !== '?') assert.equal(p.stem, s[0])
    return { name, pos: p.pos, stem: p.stem, fly: p.fly }
  }
  const time = (s, name) => (s ? { name, stem: s[0], pos: index(s[1]), fly: fly(s[0]) } : null)
  return {
    b,
    context: a.context || {},
    small: index(a.small),
    dayIndex: a.dayIndex,
    decadeIndex: a.decadeIndex,
    age: Number.isInteger(a.age) ? a.age : undefined,
    decade:
      a.decade && Array.isArray(a.range) && a.range.length === 2
        ? { ...decade(a.decade, '大限'), range: a.range.slice() }
        : decade(a.decade, '大限'),
    previous: decade(a.previous, '前一大限'),
    year: a.year ? { ...time(a.year, '流年'), dou: index(a.dou) } : null,
    day: a.day ? { ...time(a.day, '流日'), pos: index(a.dayPos) } : null,
    timeline: a.month ? [{ ...time(a.month, '流月'), pos: index(a.monthPos), n: a.m }] : [],
  }
}
export function evaluate(a) {
  if (
    a.birth &&
    (a.cells ||
      a.life ||
      a.decade ||
      a.stems ||
      a.range ||
      a.age != null ||
      a.day ||
      a.dayPos ||
      a.year ||
      a.month ||
      a.previous ||
      a.dou ||
      [
        'birthHour',
        'birthMonth',
        'small',
        'dayIndex',
        'decadeIndex',
        'gender',
        'gz',
        'body',
        'monthPos',
        'm',
      ].some((k) => a[k] != null))
  )
    throw Error('請分開圖盤與生日')
  const c = a.birth ? { ...period(birth(a.birth), a.targetYear), context: a.context || {} } : plate(a)
  const { b, decade, year, timeline, previous } = c
  const model = reading(c)
  const layers = [b.natal, decade, year, ...timeline].filter(Boolean)
  const facts = [],
    topics = {},
    chart = {},
    rows = new Map()
  const ids = (lines) =>
    lines.map((row) => {
      const key = JSON.stringify([row.id, row.head, row.text, row.proof, row.period, row.facts?.node])
      if (!rows.has(key)) rows.set(key, { ...row, index: rows.size })
      return rows.get(key).index
    })
  ids(model.all)
  for (const g of [...layers, previous].filter(Boolean)) {
    const projections = [b.natal, decade, year, ...(g.n ? [g] : []), previous].filter(Boolean)
    for (const clock of [false, true]) {
      if (clock && (g === decade || g === previous)) continue
      for (let src = 0; src < (clock ? 1 : 12); src++)
        for (let k = 0; k < 4; k++) {
          const e = emission(b, g, src, k, clock)
          facts.push({
            layer: g.name,
            source: clock ? '干' : seq[src],
            k,
            src,
            clock,
            known: !!e,
            ...e,
            projections: overlays(e, projections),
          })
        }
    }
    if (g === previous) continue
    topics[g.name] = Array.from({ length: 7 }, (_, t) => {
      const s = model.section(t, g)
      return {
        hits: ids(s.hits),
        lines: ids(s.lines || s.list || []),
        more: ids(s.more || []),
        turns: ids(model.turns(t, g)),
        summary: s.l,
      }
    })
    chart[g.name] = roles.map((_, r) => ids(model.turns(0, g, r, true)))
  }
  if (c.day) {
    const day = c.day
    topics[day.name] = Array.from({ length: 7 }, (_, t) => ({
      hits: [],
      lines: ids(model.section(t, day).lines),
      more: [],
      turns: [],
    }))
    if (day.pos != null) chart[day.name] = roles.map((_, r) => ids(model.turns(0, day, r, true)))
  }
  return {
    daily: model.daily?.facts,
    observations: {
      age: c.age ?? null,
      range: decade?.range ?? null,
      decadeIndex: c.decadeIndex ?? null,
      small: c.small ?? null,
      dayIndex: c.dayIndex ?? null,
      dou: year?.dou ?? null,
      birthMonth: b.lunarMonth ?? null,
      birthHour: b.slot == null ? null : branches[mod(b.slot - 2)],
      gender: b.gender ?? null,
    },
    id: a.id,
    method: a.birth ? 'birth' : 'chart',
    duplicate: b.duplicate,
    facts,
    nodes: model.reasoning.nodes,
    overrides: model.reasoning.overrides,
    rows: [...rows.values()],
    topics,
    chart,
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const input = JSON.parse(readFileSync(0, 'utf8'))
  process.stdout.write(JSON.stringify(Array.isArray(input) ? input.map(evaluate) : evaluate(input)) + '\n')
}
