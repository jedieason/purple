import { validate } from './validate.js'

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
  const { verifiedAt, production, estimate, a1, milestones, baseline } =
    validate(await response.json())
  get('update').textContent =
    '最後驗證 ' +
    verifiedAt.slice(0, 16).replace('T', ' ') +
    '（台灣時間）　每次階段驗收後更新'
  get('version').textContent = production
  get('stage').textContent = milestones.at(-1).status
  get('estimate').textContent = '約 ' + estimate + '%'
  const bar = document.querySelector('progress')
  bar.max = a1.total
  bar.value = a1.accepted
  get('percent').textContent = Math.round(100 * bar.position) + '%'
  get('fraction').textContent =
    '已驗收 ' + a1.accepted + ' / ' + a1.total + ' 項，僅計 A1 合約項目。'
  for (const item of milestones) {
    const li = add(get('timeline'), 'li')
    li.dataset.status = item.status
    const heading = add(li, 'div')
    heading.className = 'bar'
    add(heading, 'h3', item.title)
    add(heading, 'span', item.status)
    describe(li, item)
  }
  add(get('baseline'), 'h2', baseline.title)
  describe(get('baseline'), baseline)
  get('content').hidden = false
}
render().catch(() => {
  get('update').textContent = '無法讀取進度，請稍後重新整理。'
})
