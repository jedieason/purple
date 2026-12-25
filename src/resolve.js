// 同題的較窄說法只在相同層、相同位置優先。排序只負責顯示，不能改動成立與否。
export function resolve(rows, reasoning, b) {
  const groups = new Map()
  for (const row of rows) {
    if (row.researchOnly) continue
    const { id, scope, facts } = row
    const reserve = id === 'sandwich' || (id.startsWith('flank.') && facts.i === b.stars.祿存)
    const general = id === 'infer.reserve.bracket' || id.startsWith('infer.reserve.pressure.')
    const jump = id.startsWith('jump.') || id.startsWith('chain.jump.')
    if (!reserve && !general && !jump) continue
    const key =
      scope +
      '/' +
      (jump
        ? 'jump/' + (facts.path || facts.value.path).join('.') + '/' + (facts.k ?? facts.value.k)
        : 'reserve/' + b.stars.祿存)
    if (!groups.has(key)) groups.set(key, { covers: [], fallback: [] })
    groups.get(key)[reserve || id.startsWith('chain.jump.') ? 'covers' : 'fallback'].push(row)
  }
  const result = new Map()
  for (const { covers, fallback } of groups.values()) {
    for (const row of fallback)
      for (const t of row.topics) {
        const specific = covers.find((w) => w.topics.includes(t))
        if (!specific) continue
        reasoning.overrides[[row.scope, row.id, t].join('/')] = specific.id
        if (!result.has(row)) result.set(row, new Set())
        result.get(row).add(t)
      }
  }
  const selected = rows.map((row) =>
    result.has(row) ? { ...row, topics: row.topics.filter((t) => !result.get(row).has(t)) } : row,
  )
  return selected.filter((row) => row.topics.length)
}

export function byTopic(rows, scope, t) {
  const matched = rows.filter((row) => !row.researchOnly && row.scope === scope && row.topics.includes(t))
  // 合讀、直接、附帶條件分段；各段維持規則宣告順序。
  const combined = (v) => ['條件合讀', '書例對照'].includes(v.kind)
  return [
    ...matched.filter(combined),
    ...matched.filter((v) => !combined(v) && v.state !== 'conditional'),
    ...matched.filter((v) => !combined(v) && v.state === 'conditional'),
  ]
}
