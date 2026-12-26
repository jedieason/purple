import { validate } from './validate.js?v=roadmap'

const get = (id) => document.getElementById(id)
function add(parent, tag, text) {
  const el = document.createElement(tag)
  if (text) el.textContent = text
  parent.append(el)
  return el
}
function describe(parent, item) {
  add(parent, 'p', item.note)
  for (const rows of [item.checks, item.counts]) {
    if (!rows) continue
    const list = add(parent, 'dl')
    for (const [label, value, total] of rows) {
      add(list, 'dt', label)
      add(list, 'dd', total ? value + ' / ' + total : String(value))
    }
  }
}
async function render() {
  const response = await fetch('./progress.json', { cache: 'no-store' })
  if (!response.ok) throw Error('讀取失敗')
  const {
    verifiedAt,
    production,
    estimate,
    a1,
    milestones,
    baseline,
    roadmap,
  } = validate(await response.json())
  get('update').textContent =
    '最後驗證 ' +
    verifiedAt.slice(0, 16).replace('T', ' ') +
    '（台灣時間）　每次階段驗收後更新'
  get('version').textContent = production
  get('stage').textContent = milestones.at(-1).status
  get('estimate').textContent = '約 ' + estimate + '%'
  const detail = get('detail')
  const buttons = []
  function select(index) {
    buttons.forEach((btn, i) =>
      btn.setAttribute('aria-pressed', String(i === index)),
    )
    const step = roadmap[index]
    detail.replaceChildren()
    add(detail, 'h2', step.label + '驗收條件')
    add(detail, 'p', step.gate)
    for (const ref of step.refs) {
      const item = milestones[ref - 1]
      const row = add(detail, 'div')
      row.className = 'bar'
      add(row, 'h3', item.title)
      add(row, 'span', item.status)
      if (step.a1 && ref === step.refs[0])
        add(
          detail,
          'b',
          'A1 合約項已驗收 ' +
            a1.accepted +
            ' / ' +
            a1.total +
            '（' +
            Math.round((100 * a1.accepted) / a1.total) +
            '%）',
        )
      describe(detail, item)
    }
    if (!step.refs.length) add(detail, 'p', '此規劃階段尚無獨立驗收紀錄。')
  }
  roadmap.forEach((step, i) => {
    const status = milestones[step.refs[0] - 1]?.status || '規劃中'
    const li = add(get('timeline'), 'li')
    const button = add(li, 'button')
    buttons.push(button)
    button.setAttribute('aria-controls', 'detail')
    const done = ['已完成', '已驗收', '已部署'].includes(status)
    if (done) li.className = 'done'
    if (step.current) button.setAttribute('aria-current', 'step')
    add(button, 'span', done ? '✓' : String(i + 1)).className = 'dot'
    add(button, 'b', step.label)
    add(button, 'span', step.current ? '目前階段' : status)
    button.onclick = () => {
      select(i)
      if (detail.getBoundingClientRect().top > innerHeight - 150)
        detail.scrollIntoView({ block: 'start' })
    }
  })
  select(roadmap.findIndex((step) => step.current))
  add(get('baseline'), 'h2', baseline.title)
  describe(get('baseline'), baseline)
  get('content').hidden = false
}
render().catch(() => {
  get('update').textContent = '無法讀取進度，請稍後重新整理。'
})
