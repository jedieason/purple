const states = [
  '已完成',
  '已驗收',
  '部分已驗收',
  '進行中',
  '待處理',
  '尚未部署',
  '已部署',
]
const text = (value) => typeof value === 'string' && value.trim().length > 0
const count = (n) => Number.isSafeInteger(n) && n >= 0
const ratio = (a, b) => count(a) && count(b) && a <= b && b > 0
function rows(list, size) {
  return (
    Array.isArray(list) &&
    list.length > 0 &&
    list.every(
      (row) =>
        Array.isArray(row) &&
        row.length === size &&
        text(row[0]) &&
        (size === 2 ? count(row[1]) : ratio(row[1], row[2])),
    )
  )
}
function section(s) {
  return (
    text(s.title) &&
    text(s.note) &&
    (s.checks === undefined || rows(s.checks, 3)) &&
    (s.counts === undefined || rows(s.counts, 2))
  )
}
export function validate(data) {
  const { verifiedAt, production, estimate, a1, milestones, baseline } = data
  if (
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+08:00$/.test(verifiedAt) ||
    !Number.isFinite(Date.parse(verifiedAt)) ||
    !text(production) ||
    !ratio(estimate, 100) ||
    !ratio(a1.accepted, a1.total) ||
    !Array.isArray(milestones) ||
    !milestones.length ||
    !milestones.every((s) => states.includes(s.status) && section(s)) ||
    !Array.isArray(data.roadmap) ||
    data.roadmap.length !== 8 ||
    data.roadmap.filter((step) => step.current === true).length !== 1 ||
    data.roadmap.filter((step) => step.a1 === true).length !== 1 ||
    !data.roadmap.every(
      (step) =>
        text(step.label) &&
        text(step.gate) &&
        [step.current, step.a1].every(
          (v) => v === undefined || typeof v === 'boolean',
        ) &&
        Array.isArray(step.refs) &&
        step.refs.every((n) => count(n) && n > 0 && n <= milestones.length),
    ) ||
    !section(baseline) ||
    !rows(baseline.checks, 3)
  )
    throw Error('進度資料格式錯誤')
  return data
}
