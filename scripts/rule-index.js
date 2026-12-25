// Machine-readable ordinal references for the offline SQLite evidence index.
// Shared with the site via imports, so a key never requires retyping its rule text.
import { full, marks, stems } from '../src/chart.js'
import { flightDB, base, bookSelf, paired } from '../src/library.js'
import { combinations } from '../src/interactions.js'
import { profiles } from '../src/stars.js'
import { fields } from '../src/star-fields.js'
import { natalJi } from '../src/natal-ji.js'
const rows = []
function add(id, category, condition, summary, ref) {
  rows.push({ id, category, condition, summary, ref })
}
for (const [key, list] of Object.entries(flightDB)) {
  const [a, b] = key.split('-').map(Number)
  list.forEach(({ id, ref, text }, k) =>
    add(id, '宮干飛化', full(a) + '化' + marks[k] + '入' + full(b), text, ref),
  )
}
for (const [key, { text, ref }] of Object.entries(combinations)) {
  const [r, b, s] = key.split('-').map(Number)
  add('combination-' + key, '生年與自化', full(r) + '生年' + marks[b] + '自化' + marks[s], text, ref)
}
for (const [family, items] of [
  ['生年', base],
  ['自化', bookSelf],
]) {
  for (const [r, [ref, ...list]] of Object.entries(items)) {
    list.forEach((text, k) =>
      add(family + '-' + r + '-' + k, family, full(+r) + family + marks[k], text, ref),
    )
  }
}
paired.forEach(([ref, text], i) => add('paired-' + stems[i], '干祿忌', stems[i] + '干祿忌', text, ref))
for (const [star, [page, tag, ...entries]] of Object.entries(profiles)) {
  entries.forEach((text, i) =>
    add(
      'star-' + star + '-' + i,
      '主星',
      star + '坐' + full([0, 8, 4, 2][i]) + ' · ' + tag,
      text,
      'A' + page,
    ),
  )
}
for (const [key, { read, ref }] of Object.entries(fields)) {
  const [star, r] = key.split('-')
  const title = star + '實坐' + full(+r)
  add('field-' + key, '主星分宮', title, typeof read === 'string' ? read : title + '，分支見 src/star-fields.js', ref)
}
for (const { id, star, r, ref, text } of Object.values(natalJi))
  add(id, '生年忌星', star + '生年忌坐' + full(r), text, ref)
console.log(JSON.stringify(rows))
