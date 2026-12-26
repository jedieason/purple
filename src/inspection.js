import { localOffset, picker, setupPlace } from './birth-place.js'
import { birth, period, stems, full, roles, branches } from './chart.js'
import { projection } from './partner.js'
import { fineTime, meanTime, yearReference } from './chronology.js'
const options = (v) => [...v].map((x) => '<option>' + x + '</option>').join('')
const card = (id, title, body) =>
  '<details class="perspective inspector" id="' +
  id +
  '"><summary>' +
  title +
  '</summary>' +
  body +
  '<div class="result" aria-live="polite"></div></details>'
const submit = (label) => '<button class="outline" type="submit">' + label + '</button>'
const badge = (e) => '<b class="m' + e.k + '">' + e.mark + '</b>'
const yearSelect =
  '<label>生年干<select name="stem" required><option value="">選天干</option>' +
  options(stems) +
  '</select></label><label>生年支<select name="branch" required><option value="">選地支</option>' +
  options('子丑寅卯辰巳午未申酉戌亥') +
  '</select></label>'
export function partnerPanel() {
  return card(
    'partner',
    '伴侶合參',
    '<p>輸入對方的農曆生年干支，先看對方如何影響你。若要反向看你如何影響對方，請改用完整資料。只在本機運算，切換頁面即清除輸入。</p><form data-tool="pair">' +
      yearSelect +
      submit('看對方對我') +
      '</form><details><summary>用對方的出生資料雙向合參</summary><form data-tool="both"><label>西曆生日<input type="date" name="date" min="1800-01-01" max="2199-12-31" required></label><label>出生時間<input type="time" name="time" required></label><label>排盤性別<select name="gender" required><option value="">請選擇</option>' +
      options('男女') +
      '</select></label>' +
      submit('雙向合參') +
      '</form></details>',
  )
}
function renderProjection(c, gz, title) {
  const r = projection(c, gz)
  if (!r) return '請確認生年干支是否相配。'
  const list = (edges, own = false) =>
    edges
      .map(
        (e) =>
          '<div class="ray">' +
          badge(e) +
          '<span>' +
          e.star +
          ' → ' +
          full(e.natal) +
          ' ' +
          branches[e.pos] +
          '</span><small>' +
          (e.k === 3 ? '沖' : '照') +
          roles[own ? e.clash : e.oppRole] +
          (!own && e.decade != null ? ' · 大' + roles[e.decade] : '') +
          '</small></div>',
      )
      .join('')
  const read = (lines) => lines.map((t) => '<p>' + t + '</p>').join('')
  return (
    '<h3>' +
    title +
    ' · ' +
    gz +
    '年</h3><small>' +
    c.y +
    ' 年，接收方' +
    (c.decade ? '在 ' + c.decade.range.join('–') + ' 歲大限' : '尚未起限') +
    '</small><h4>第一步　生年' +
    gz[0] +
    '干</h4>' +
    list(r.first) +
    read(r.readings[0]) +
    '<h4>第二步　' +
    gz[1] +
    '位取接收方的' +
    r.stem +
    '干</h4>' +
    list(r.second) +
    read(r.readings[1]) +
    (r.combined ? '<h4>兩步合看</h4><p>' + r.combined + '</p>' : '') +
    '<div class="callout">' +
    read(r.notes) +
    '</div><details><summary>另看接收方自己的夫妻宮</summary>' +
    list(r.own, true) +
    '</details>'
  )
}
export function timePanel(c, m, today) {
  const min = m.date > c.b.solar ? m.date : c.b.solar
  return card(
    'fine',
    '流日與流時',
    '<p>選定' +
      m.name +
      '內的鐘錶時間。23 時起按次日，遇換月、換年會重查上層。這裡看日干與時干四化，未推定日時命宮。</p><form data-tool="time"><label>西曆日期<input type="date" min="' +
      min +
      '" max="' +
      m.end +
      '" value="' +
      (today >= min && today <= m.end ? today : min) +
      '" name="date" required></label><label>當地時間<input type="time" name="time" required></label>' +
      submit('查看日時') +
      '</form>',
  )
}
export function timeResult(z) {
  if (!z) return '超出可解析的日期，或早於出生時間。'
  return (
    '<h4>' +
    z.effective +
    ' · ' +
    z.year +
    ' 年 ' +
    z.month +
    ' · 斗君在' +
    z.dou +
    '</h4><p>' +
    z.note +
    '</p>' +
    z.layers
      .map(
        (g) =>
          '<h4>' +
          g.name +
          ' ' +
          g.gz +
          '</h4>' +
          g.fly
            .map(
              (e) =>
                '<div class="moment">' +
                badge(e) +
                ' ' +
                e.star +
                '入' +
                branches[e.pos] +
                '，' +
                (e.k === 3 ? '沖' : '照') +
                branches[e.opp] +
                '<small>' +
                e.roles.map((r, i) => z.upper[i].name + roles[r]).join(' · ') +
                '</small>' +
                (e.matches.length ? '<small>同宮另見 ' + e.matches.join('、') + '</small>' : '') +
                '</div>',
            )
            .join(''),
      )
      .join('')
  )
}
export function solarPanel(slot) {
  return card(
    'solar',
    '出生地會影響時辰嗎？',
    '<p>排盤採輸入的鐘錶時間。經度每差一度約差四分鐘，靠近時辰交界時，命身宮和時系星可能改變。這裡只試算地方平太陽時，未加均時差，不等同完整真太陽時。結果不會改動命盤。</p>' +
      (slot
        ? '<p>只提供時辰，缺少實際時分，無法比較。</p>'
        : '<p>使用城市中心概略經度及瀏覽器的歷史時區資料。找不到出生地時，可選鄰近城市近似比較。早期時間及交界附近請核對當地紀錄。</p><form data-tool="solar">' + picker +
          submit('比較時辰') +
          '</form><small>城市資料取自 <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a>（<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>），經整理並補充臺灣縣市。</small>'),
  )
}
export function referencePanel(y) {
  return card(
    'reference',
    '流年遁數 · 經濟史例',
    '<p>按農曆年起寅，順數到當年地支。這是獨立的時代背景讀法，與個人財帛分開。書例為 1988 和 1989 年。</p><form data-tool="economic"><label>年份<input type="number" name="y" min="1800" max="2325" value="' +
      y +
      '" required></label>' +
      submit('查看遁數') +
      '</form>',
  )
}
export function inspect(root, c, m, onTime) {
  root.querySelectorAll('[data-tool]').forEach((form) => {
    if (form.dataset.bound) return
    form.dataset.bound = '1'
    const place = form.dataset.tool === 'solar' ? setupPlace(form) : null
    if (form.dataset.tool === 'time')
      form.addEventListener('input', () => {
        const result = form.closest('.inspector').querySelector('.result')
        if (!result.hasChildNodes()) return
        result.replaceChildren()
        onTime(null)
      })
    form.addEventListener('submit', (e) => {
      e.preventDefault()
      const dest = form.closest('.inspector').querySelector('.result')
      const v = Object.fromEntries(new FormData(form))
      const { b } = c
      try {
        switch (form.dataset.tool) {
          case 'pair':
            dest.innerHTML = renderProjection(c, v.stem + v.branch, '對方對我')
            break
          case 'both': {
            const [y, month, d] = v.date.split('-').map(Number)
            const b2 = birth({ y, m: month, d, gender: v.gender, time: v.time, school: b.school })
            if (v.date > new Date().toLocaleDateString('sv-SE')) throw Error('請確認出生日期。')
            dest.innerHTML =
              renderProjection(c, b2.yearGZ, '對方對我') +
              (c.y < b2.lunarYear || c.y > b2.lastYear
                ? '<p>當前年份超出對方的運限，暫不做反向判讀。</p>'
                : renderProjection(period(b2, c.y), b.yearGZ, '我對對方'))
            break
          }
          case 'solar': {
            const city = place()
            if (!city) throw Error('請從清單選取國家與城市。')
            const [name, longitude, zone] = city
            const offset = localOffset(b.solar, b.time, zone)
            // The historical offset already includes daylight saving, including non-hour changes.
            const x = meanTime(b.solar, b.time, longitude, offset.hours, false)
            dest.textContent = x
              ? name + '（經度 ' + longitude + '°，' + zone + '，' + offset.label + '，已計入當地夏令規則）。地方平太陽時 ' +
                x.date +
                ' ' +
                x.time +
                '，' +
                x.before.day +
                '日 ' +
                x.before.hour +
                '時 → ' +
                x.after.day +
                '日 ' +
                x.after.hour +
                '時。' +
                (x.changed ? '跨過時辰或換日界線，值得核對出生紀錄。' : '按這組經度和時區，時辰不變。')
              : '該地歷史偏移或日期超出可比較範圍。'
            break
          }
          case 'time': {
            const z = fineTime(b, v.date, v.time)
            dest.innerHTML = timeResult(z)
            onTime(z)
            break
          }
          case 'economic': {
            const x = yearReference(+v.y)
            dest.innerHTML = x
              ? '<h4>' +
                x.gz +
                '年 · 遁得' +
                x.hidden +
                '</h4><p>' +
                x.walk.join(' → ') +
                '</p><p>年干 ' +
                x.outer +
                '</p><p>遁干 ' +
                x.inner +
                '</p><p>' +
                (x.example || '此年只列推算。未找到該年經濟判詞，不據此推算行業表現。') +
                '</p>'
              : '請確認年份。'
          }
        }
      } catch (error) {
        dest.textContent = error.message
      }
    })
  })
}
