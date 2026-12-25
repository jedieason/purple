import { board, starReading, peersPanel } from './board.js'
import { structureSummary } from './star-frame.js'
import { partnerPanel, timePanel, timeResult, solarPanel, referencePanel, inspect } from './inspection.js'
import { natalTurns, pivotReading } from './turn-readings.js'
import { periodTurns, studyTurns } from './turn-periods.js'
import { borrowing, borrowLayer, borrowDecade, satellites } from './borrow.js'
import { natalJi } from './natal-ji.js'
import { patterns } from './patterns.js'
import { lens, moreRules, highlights } from './synthesis.js'
import { combinations } from './interactions.js'
import {
  birth,
  period,
  yearOf,
  months,
  full,
  at,
  mod,
  roleOf,
  roles,
  branches,
  marks,
  domains,
} from './chart.js'
import { topics, trend, linked, exam, flights, palaceRead, timing, origin, row } from './rules.js'
import { focusText, keywords, profiles } from './stars.js'
import { books, citation, flightDB } from './library.js'
import { icon, sky } from './visual.js'
import { scrollToSection, setTabStops, updateShortcut } from './navigation.js'
const $ = (q) => document.querySelector(q),
  app = $('#app'),
  dialog = $('dialog')
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const pad = (n) => String(n).padStart(2, '0')
const today = () => {
  const d = new Date()
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
}
const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const chosen = (a, b) => (a === b ? ' selected' : '')
const pill = (text, a, c = '') => `<button type="button" class="${c}" data-do="${a}">${text}</button>`
const small = (i, a, label) =>
  `<button type="button" class="small" aria-label="${label}" title="${label}" data-do="${a}">${icon(i)}</button>`
let dense = false, moment = null
let beforeEdit = 0,
  b,
  c,
  mi = 0,
  t = 0,
  view = 'home',
  pos,
  mode = 'natal',
  editing = false,
  fields = {},
  clockDate = today(),
  follow = true
const mark = (size, cls = '') =>
  `<img class="${cls}" src="./mark.png" width="${size}" height="${size}" alt="">`
const topicButton = (item, i) =>
  `<button type="button" class="topic ${i === t ? 'selected' : ''}" aria-pressed="${i === t}" data-do="topic.${i}">${icon(i === 0 ? 'compass' : item[3], 19)}${item[0]}</button>`
function shell() {
  $('header').innerHTML =
    `<div class="bar"><div class="brand">${mark(42)}星序<span>紫微斗數</span></div><nav aria-label="工具"><button type="button" class="navtext" data-do="books" aria-label="典籍與方法" aria-haspopup="dialog">${icon('book')}<span>典籍與方法</span></button>${view === 'home' ? small('help', 'help', '使用說明') : small('print', 'print', '列印或儲存 PDF')}${view === 'home' ? '' : pill(icon('plus') + '新命盤', 'new', 'outline')}</nav></div>`
  $('footer').innerHTML =
    `<span>星序　紫微斗數</span><span>傳統命理僅供自我探索，請依實際情況做決定。</span>${pill('使用說明', 'help', 'navtext')}`
  document.body.className = view
}
function home() {
  view = 'home'
  shell()
  const f = fields
  app.innerHTML = `<section class="welcome">
 <div class="intro">${sky()}
 <h1>探索你的<span>紫微命盤</span></h1>
 <p>從性格到每月運勢，選個想了解的主題。</p>
 <div class="startTopics" role="toolbar" aria-label="解析主題">${topics
   .slice(0, editing ? topics.length : 5)
   .map(topicButton)
   .join('')}</div>
 </div>
 <form class="sheet" autocomplete="off">
 <div class="formtop"><h2>${editing ? '編輯' : '填寫'}出生資料</h2>${editing ? pill('取消', 'cancel', 'navtext') : ''}</div>
 <div class="duo">
 <label>稱呼 <span class="muted">選填</span><input name="name" value="${esc(f.name || '')}" maxlength="32" placeholder="怎麼稱呼你？"></label>
 <fieldset><legend>性別</legend><div class="radios">${['男', '女'].map((g) => `<label><input type="radio" name="gender" value="${g}" ${f.gender === g ? 'checked' : ''} required><span>${g}</span></label>`).join('')}</div></fieldset></div>
 <fieldset aria-label="出生日期"><div class="labelrow"><span>出生日期</span><div class="switch">${['西曆', '農曆'].map((s, i) => `<label><input type="radio" name="calendar" value="${i ? 'lunar' : 'solar'}" ${(!!f.calendar && f.calendar !== 'solar') === !!i ? 'checked' : ''}><span>${s}</span></label>`).join('')}</div></div>
 <div class="datecols">
 <input aria-label="出生年" type="text" name="y" inputmode="numeric" placeholder="年 YYYY" pattern="[0-9]{4}" maxlength="4" required value="${f.y || ''}">
 ${select('m', '月', 12, f.m, (i) => i + ' 月')}${select('d', '日', 31, f.d, (i) => i + ' 日')}</div>
 <label class="leap" hidden><input type="checkbox" name="leap" ${f.leap ? 'checked' : ''}>這是閏月</label></fieldset>
 <fieldset aria-label="出生時間"><div class="labelrow"><span>出生時間</span><div class="switch">${['時分', '時辰'].map((s, i) => `<label><input type="radio" name="format" value="${i ? 'slot' : 'time'}" ${!!i === (f.format === 'slot') ? 'checked' : ''}><span>${s}</span></label>`).join('')}</div></div>
 <div class="two time">${select('hr', '時（24h）', 24, f.hr, (i) => pad(i) + ' 時', 0)}${select('min', '分', 60, f.min, (i) => pad(i) + ' 分', 0)}</div>
 <div class="slot">${select('slot', '選擇出生時辰', 13, f.slot, (i) => (i === 0 ? '早子時　00:00 – 00:59' : i === 12 ? '晚子時　23:00 – 23:59' : '子丑寅卯辰巳午未申酉戌亥'[i] + '時　' + pad(i * 2 - 1) + ':00 – ' + pad(i * 2) + ':59'), 0)}</div>
 </fieldset>
 <div id="err" role="alert"></div>
 <button class="primary" type="submit">${editing ? '更新解析' : t ? '查看' + topics[t][0] + '解析' : '開始解析'}</button>
 <p class="private">${icon('lock', 14)} 出生資料僅在本機運算，不上傳或儲存</p>
 </form></section>`
  setTabStops()
  const form = $('form')
  function inputs() {
    const lunar = form.calendar.value === 'lunar'
    $('.leap').hidden = !lunar
    const slots = form.format.value === 'slot'
    for (const el of form.querySelectorAll('.time,.slot')) {
      el.hidden = el.classList.contains('slot') !== slots
      el.querySelectorAll('select').forEach((s) => (s.disabled = el.hidden))
    }
    form.m.querySelectorAll('option').forEach((opt, i) => {
      if (i) opt.textContent = lunar ? months[i - 1] : i + ' 月'
    })
  }
  form.addEventListener('change', inputs)
  inputs()
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const v = Object.fromEntries(new FormData(form))
    try {
      const time = v.format === 'slot' ? pad(Math.min(+v.slot * 2, 23)) + ':00' : pad(v.hr) + ':' + pad(v.min)
      const data = birth({
        ...v,
        school: editing ? b.school : 'native',
        y: +v.y,
        m: +v.m,
        d: +v.d,
        time,
        calendar: v.calendar === 'lunar' && v.leap ? 'leap' : v.calendar,
      })
      if (data.solar > today()) throw Error('出生日期不能晚於今天。')
      moment = null
      dense = false
      fields = v
      b = data
      pos = at(b.natal, topics[t][2])
      editing = false
      view = 'report'
      mode = 'natal'
      setNow()
      render(true)
    } catch (e) {
      $('#err').textContent = e.message
    }
  })
}
function select(name, placeholder, n, value, format, offset = 1) {
  const label = { m: '出生月', d: '出生日', hr: '出生時（24 小時制）', min: '出生分' }[name] || placeholder
  return `<div class="select"><select required name="${name}" aria-label="${label}"><option value="" disabled ${value == null || value === '' ? 'selected' : ''}>${placeholder}</option>${seq(n, (i) => `<option value="${i + offset}"${chosen(value, String(i + offset))}>${format(i + offset)}</option>`)}</select>${icon('down', 16)}</div>`
}
function setNow() {
  moment = null
  clockDate = today()
  const y = yearOf(new Date())
  follow = y <= b.lastYear
  c = period(b, follow ? Math.max(b.lunarYear, y) : b.lunarYear)
  mi = Math.max(
    0,
    c.timeline.findIndex((x) => x.date <= clockDate && x.end >= clockDate),
  )
}
const current = () => c.timeline[mi]
const decadeText = () => (c.decade ? c.decade.range.join('–') + ' 歲' : '起限前')
const sub = (layer) => (layer ? full(b.palaces[layer.pos].role) : '尚未起限')
const yearText = () => c.y + ' ' + c.year.stem + branches[c.year.pos] + '年'
const inDate = (x) => x.date <= today() && x.end >= today()
function yearNav() {
  return `<div class="yearnav">${small('prev', 'prev', '上一流年').replace('<button', '<button ' + (c.y === b.lunarYear ? 'disabled' : ''))}
 <div class="select"><select aria-label="選擇流年" id="year">${seq(b.lastYear - b.lunarYear + 1, (i) => `<option value="${i + b.lunarYear}"${chosen(c.y, i + b.lunarYear)}>${c.y === i + b.lunarYear ? yearText() : i + b.lunarYear + ' 年 · ' + (i + 1) + ' 歲'}</option>`)}</select>${icon('down', 15)}</div>
 ${small('next', 'next', '下一流年').replace('<button', '<button ' + (c.y === b.lastYear ? 'disabled' : ''))}${yearOf(new Date()) <= b.lastYear ? pill('今天', 'now', 'now') : ''}</div>`
}
function viewTab(action, glyph, label, active) {
  return `<button role="tab" id="tab-${action}" aria-controls="reading" aria-selected="${active}" data-do="${action}">${icon(glyph)}${label}</button>`
}
function reportTop() {
  return `<div class="topline"><div class="person">${mark(52, 'avatar')}<div><h2>${esc(b.name) || '我的命盤'} ${small('edit', 'edit', '編輯出生資料')}</h2><small>${b.solar.replaceAll('-', '/')}　${fields.format === 'slot' ? '子丑寅卯辰巳午未申酉戌亥子'[b.slot] + '時' : b.time}　${b.gender}　${b.group}</small></div></div>${yearNav()}</div>
 ${yearOf(new Date()) > b.lastYear ? '<p class="notice">今天已超出這張命盤的十二大限，請從上方選擇要回顧的流年。</p>' : ''}
 <div class="tabs" id="topTabs" role="tablist" aria-label="命盤檢視">${viewTab('read', 'list', '主題解析', view === 'report')}${viewTab('chart', 'grid', '十二宮命盤', view === 'chart')}</div>`
}
function render(toTop = false, focus) {
  const previous = document.activeElement
  const action = previous.dataset.do
  const chartOpen = view === 'chart'
  shell()
  app.innerHTML = `<div class="workspace">${reportTop()}<div role="tabpanel" id="reading" aria-labelledby="tab-${chartOpen ? 'chart' : 'read'}">${chartOpen ? chart() : report()}</div></div>`
  setupInspectors()
  setTabStops()
  if (toTop) window.scrollTo(0, 0)
  $('#year').onchange = (e) => changeYear(+e.target.value)
  const target = focus ? $(focus) : action ? $(`[data-do="${action}"]:not(:disabled)`) : null
  if (target) target.focus({ preventScroll: true })
  else if (previous.id === 'year' || action === 'prev' || action === 'next') $('#year').focus()
  else if (toTop) $('[role="tab"][aria-selected="true"]').focus({ preventScroll: true })
  updateShortcut()
}
function setupInspectors() {
  const m = current()
  inspect(app, c, m, (x) => {
    moment = x && x.year === c.y && x.month === m.name ? x : null
    if (x && !moment) $('#fine .result').insertAdjacentHTML('afterbegin', '<p>已跨月，以下依新月份計算，不疊入目前盤格。</p>')
    if (view === 'chart' && dense) {
      const source = chart()
      const template = document.createElement('template')
      template.innerHTML = source
      $('.detailBoard').replaceWith(template.content.querySelector('.detailBoard'))
      setTabStops()
    }
  })
  if (moment && moment.year === c.y && moment.month === m.name && $('#fine')) {
    $('#fine input[name=date]').value = moment.date
    $('#fine input[name=time]').value = moment.time
    $('#fine .result').innerHTML = timeResult(moment)
  }
}
function changeYear(y) {
  moment = null
  const prev = current()
  c = period(b, y)
  const exact = c.timeline.findIndex((x) => x.name === prev.name)
  const same = exact < 0 ? c.timeline.findIndex((x) => x.n === Math.abs(prev.n)) : exact
  mi = Math.max(0, same)
  follow = inDate(current())
  render()
}
function evidence(lines) {
  return lines
    .map(
      (line) =>
        `<div class="finding"><h4>${line.head}</h4><p>${line.text}</p><details><summary><span>${line.kind}</span> 查看依據</summary><div>${line.proof}<br>${citation(line.ref)}</div></details></div>`,
    )
    .join('')
}
const patternCache = new WeakMap()
function matched(scope) {
  if (!patternCache.has(c)) patternCache.set(c, patterns(c))
  const hits = patternCache.get(c).filter((v) => !v.researchOnly && v.scope === scope && v.topics.includes(t))
  if (!hits.length) return ''
  const priority = (v) => {
    if (
      [
        'salary.case',
        'study.link',
        'study.far',
        'seven.team',
        'seven.both',
        'trio.interrupted',
        'lu.harm',
        'lu.break',
        'vault.repeat',
        'bow.year',
        'pair.voice',
      ].includes(v.id)
    )
      return -3
    if (v.id === 'reverse.block' || v.id.startsWith('double.') || v.id === 'bow' || v.id === 'vault.open')
      return -2
    return v.state === 'exclude' ? -1 : v.id.startsWith('horse.') ? 3 : v.state === 'conditional' ? 2 : 0
  }
  hits.sort((a, b) => priority(a) - priority(b))
  const rest = hits.slice(2)
  return (
    '<div class="pattern-list"><h4>格局與例外</h4>' +
    evidence(hits.slice(0, 2)) +
    (rest.length
      ? '<details class="expand"><summary>再看 ' +
        rest.length +
        ' 項判斷 ' +
        icon('down', 16) +
        '</summary>' +
        evidence(rest) +
        '</details>'
      : '') +
    '</div>'
  )
}
function badges(layer) {
  return `<div class="badges">${layer.fly.map((e) => `<span><b class="m${e.k}">${e.mark}</b>${e.star} <em>${roles[b.palaces[e.pos].role]}</em></span>`).join('')}</div>`
}
function flyRead(layer, r) {
  return flights(b, layer, r)
    .filter((f) => f.meta)
    .map((f) =>
      row(
        f.meta.id,
        domains[f.dst] + ' · ' + ['投入', '主導', '交流', '牽掛'][f.k],
        f.meta.text,
        layer.name + f.path,
        f.meta.ref,
      ),
    )
}
// 詳細路徑沿用原有的判讀卡片。盤格以地支定位，主題以當層的宮職定位。
function turnGroup(layer, role, chartMode = false) {
  const baseline = layer === b.natal
  let rows
  if (!chartMode && t === 1) {
    rows = studyTurns(c, layer)
  } else if (baseline) {
    rows = [...natalTurns(b, role, c.decade), ...periodTurns(c, layer, role)]
    if (!chartMode && [0, 3].includes(t)) {
      const money = role === 0 ? rows : natalTurns(b, 0, c.decade)
      const link = money.find((a) => a.id === 'turn.path.3')
      if (link?.kind === '書例對照') rows = [link, ...rows.filter((a) => a !== link)]
    }
  } else {
    rows = periodTurns(c, layer, role)
    if (chartMode) rows.push(pivotReading(b, layer, role))
  }
  if (!rows.length) return ''
  const first = rows[0]
  const top =
    first.kind === '書例對照' ||
    first.id === 'turn.study.habit' ||
    [
      'turn.sixEight.1',
      'turn.pause',
      'turn.partners.period',
      'turn.bow.people',
      'turn.shared',
      'turn.relay',
    ].includes(first.id)
  const rest = top ? rows.slice(1) : rows
  const label = (baseline ? '本命' : layer.name) + full(role)
  return (
    '<div class="turns">' +
    (top ? evidence([first]) : '') +
    (rest.length
      ? '<details class="expand"><summary>' +
        label +
        '的轉宮與飛化' +
        icon('down', 16) +
        '</summary>' +
        evidence(rest) +
        '</details>'
      : '') +
    '</div>'
  )
}
function layerMore(layer, tr) {
  return `<details class="expand"><summary>四化落宮與推演 ${icon('down', 16)}</summary>${badges(layer)}
 <p class="note">四化旁標示本命宮位。下列是各層宮位的對照。</p>
 <p>${tr.path}</p>
 ${tr.cross.map(({ g, edge, dest, opp }) => `<p>${g.name}${edge.path}，入${layer.name}${full(dest)}、沖${full(opp)}。</p>`).join('')}
 <p class="note">${citation('B147–148')} · ${citation('C477–485')}<br>上方的生活建議是依條件做的延伸，非書中原句。</p></details>`
}
function timeBlock(layer) {
  const tr = trend(c, t, layer)
  const isD = layer === c.decade,
    isY = layer === c.year
  const id = isD ? 'decade' : isY ? 'yearly' : 'monthly'
  const title = isD ? '這十年的主題' : isY ? c.y + ' 年的重點' : layer.name + '的節奏'
  const periodLabel = isD
    ? layer.range.map((n) => b.lunarYear + n - 1).join(' – ') + ' · 虛歲 ' + decadeText()
    : isY
      ? yearText() + ' · 虛歲 ' + c.age
      : layer.date.replaceAll('-', '/') + ' – ' + layer.end.replaceAll('-', '/')
  const l = lens(c, t, layer, tr)
  const lines = [...timing(c, t, layer), ...moreRules(c, t, layer, tr)]
  if (t === 1) {
    const tests = exam(c, layer)
    lines.push(
      ...tests.filter(
        (e) =>
          e.id.startsWith('cw-') ||
          (isD ? e.id.includes('大限') || e.id.startsWith('away') : isY ? e.id.includes('流年') : false),
      ),
    )
  } else if (!t) lines.push(linked(b, layer))
  const rest = tr.detail.filter((e) => e.id !== 'touch-' + tr.focus.k)
  return `<section class="card" id="${id}">
 <div class="cardhead"><h3>${title}</h3>${inDate(layer) ? '<span class="live">本月</span>' : ''}</div>
 <div class="dateline"><span>${periodLabel}</span><span>${isD ? '大限' : isY ? '流年' : '流月'}命宮在本命${sub(layer)}</span></div>
 ${!isD && !isY ? monthMenu() : ''}
 <div class="lead"><strong>${!isD && !isY ? l.heading : tr.head}</strong><p>${tr.line}</p>
 ${isD || isY ? '<p>' + l.context + '</p>' : ''}
 ${tr.events.length ? `<div class="from">${tr.detail.find((e) => e.id === 'touch-' + tr.focus.k).proof} · 延伸解讀</div>` : ''}</div>
 <details class="reason"><summary>${icon('book', 14)} 本段的宮位關係</summary><p>${l.proof}。參考${citation('B147–148')}與${citation('C477–485')}，本段為生活應用。</p></details>
 ${isD || isY ? matched(isD ? 'decade' : 'year') : ''}
 ${turnGroup(layer, topics[t][2])}
 ${evidence(lines)}
 <div class="tip"><b>試試這樣做</b><p>${isD || isY ? tr.tip : l.practice}</p></div>
 ${rest.length ? `<details class="expand"><summary>其他相關面向（${rest.length}） ${icon('down', 16)}</summary>${evidence(rest)}</details>` : ''}
 ${layerMore(layer, tr)}${isD ? decadeOverview() : ''}
 </section>`
}
function monthMenu() {
  return `<div class="months" role="toolbar" aria-label="選擇流月">${c.timeline.map((m, i) => `<button class="${mi === i ? 'selected' : ''} ${inDate(m) ? 'this' : ''}" aria-pressed="${mi === i}" ${inDate(m) ? 'aria-current="date"' : ''} data-do="month.${i}">${m.name}<small>${m.date.slice(5).replace('-', '/')}</small></button>`).join('')}</div>`
}
function foundational() {
  const r = topics[t][2],
    p = b.palaces[at(b.natal, r)]
  let list =
    t === 1
      ? exam(c, b.natal).filter(
          (e) =>
            ['natal-cw', 'stem-cw', 'ke-work', 'tai-zuo', 'liang', 'research'].includes(e.id) ||
            e.id.startsWith('honor'),
        )
      : palaceRead(b, p.pos)
  if (t === 1) {
    const g = [0, 8, 11].map((r) => b.palaces[at(b.natal, r)])
    list.push(
      row(
        'edu',
        '讀書時從三處觀察',
        g
          .map(
            (p, i) =>
              ['你面對壓力的方式', '把所學用出來的方式', '處理文字和師長意見的方式'][i] +
              (p.main.length
                ? '，可留意「' + p.main.map((s) => keywords[s]).join('、') + '」這一面。'
                : '，本宮無主星，' + borrowing(b, p.pos).label + '。'),
          )
          .join(''),
        g.map((p) => full(p.role) + ' ' + borrowing(b, p.pos).label).join(' · ') + '。外地求學另看遷移宮。',
        'E120–121',
        '星性延伸',
      ),
    )
  }
  if (!t) list.push(origin(b), linked(b, b.natal))
  if (t === 3) list.push(...palaceRead(b, at(b.natal, 9)).filter((e) => e.id.startsWith('birth')))
  const more =
    t === 1 ? palaceRead(b, at(b.natal, 11)).filter((e) => e.id.startsWith('birth')) : flyRead(b.natal, r)
  return `<section class="card" id="natal"><div class="cardhead"><h3>${['你的性格底色', '你怎麼學得更好', '你習慣怎麼工作', '你和金錢的關係', '你的相處方式', '你在家中的角色', '你如何感受壓力'][t]}</h3>${pill('對照命盤 ' + icon('next', 14), 'go.' + p.pos, 'text')}</div>
 ${!t ? '<p class="callout">' + structureSummary(c) + '</p>' : ''}
 ${t === 4 ? partnerPanel() : ''}
 ${matched('natal')}
 ${turnGroup(b.natal, r)}
 ${evidence(list)}
 ${more.length ? `<details class="expand"><summary>${t === 1 ? '文書與師長' : '和其他宮位的關聯'} ${icon('down', 16)}</summary>${evidence(more)}</details>` : ''}
 </section>`
}
function quick() {
  const m = current(),
    s = trend(c, t, c.year),
    lead = t === 1 ? highlights(c).hits[0] : null
  const p = b.palaces[b.natal.pos]
  const label = topics[t][1]
  const headline = lead
    ? lead.head
    : t
      ? s.head
      : p.main.length
        ? p.main.map((st) => profiles[st][1]).join('，')
        : borrowing(b, p.pos).lifeMaster
          ? '從命主看你的處事方式'
          : '從你和環境的關係看個性'
  const line = lead ? lead.text : t ? s.line : palaceRead(b, b.natal.pos)[0].text
  return `<div class="summary"><div class="over">${label}<small>${follow ? '今天 ' + today().replaceAll('-', '/') : c.y + ' 年'}</small></div>
 <h1>${headline}</h1><p>${line}</p>
 ${t === 1 ? '<small>考運看準備與臨場表現，無法預測分數或保證錄取。</small>' : ''}
 <div class="anchors">${[
   ['大限', c.decade ? decadeText() : '虛歲 ' + c.age + ' 歲', sub(c.decade), 'decade'],
   ['流年', c.year.stem + branches[c.year.pos], sub(c.year), 'yearly'],
   ['流月', m.name, sub(m), 'monthly'],
 ]
   .map(
     ([label, value, palace, id]) =>
       `<button data-do="scroll.${id}"><small>${label} <span>${value}</span></small><strong>${palace}</strong></button>`,
   )
   .join('')}</div></div>`
}
function examGuide() {
  const { picks } = highlights(c)
  const positions = [
    ['出生時辰', b.stars.文昌, b.stars.文曲],
    ['出生年（' + b.natal.stem + '）', b.natal.chang, b.natal.qu],
    ['流年（' + c.year.stem + '）', c.year.chang, c.year.qu],
  ]
  const letters =
    '<details class="expand"><summary>三種昌曲怎麼看 ' +
    icon('down', 16) +
    '</summary><p>前兩列依出生資料排定，最後一列隨流年改變。下列宮名均對照本命。</p><table class="lettertable"><thead><tr><th>排法</th><th>文昌</th><th>文曲</th></tr></thead><tbody>' +
    positions
      .map(
        ([title, ...pair]) =>
          '<tr><th>' +
          title +
          '</th>' +
          pair
            .map((index) => '<td>' + branches[index] + ' · ' + roles[b.palaces[index].role] + '</td>')
            .join('') +
          '</tr>',
      )
      .join('') +
    '</tbody></table><p class="note">' +
    citation('C455–457') +
    '</p></details>'
  if (!picks.length) return '<section class="card"><h3>學習與表達</h3>' + letters + '</section>'
  return `<section class="card"><h3>備考月曆</h3><p class="note">按四化在命宮、官祿宮和父母宮的落點，各挑一個月作為練習示例。這些月份可以點選，不代表錄取機率。</p>
 <div class="picks">${picks.map((x) => pill('<span>' + x.name + '</span><span>' + x.label + '<small>' + x.why + '</small></span>' + icon('next', 15), 'jump.' + x.i)).join('')}</div>${letters}</section>`
}
function decadeOverview() {
  return `<details class="expand"><summary>比較這十年的${t ? topics[t][0] : '主題'} ${icon('down', 16)}</summary><div id="ten"></div></details>`
}
document.addEventListener(
  'toggle',
  (e) => {
    const dest = e.target.querySelector?.('#ten')
    if (!e.target.open || !dest || dest.innerHTML || !c?.decade) return
    dest.innerHTML =
      '<div class="monthlist">' +
      seq(10, (i) => {
        const year = b.lunarYear + c.decade.range[0] + i - 1
        const model = period(b, year),
          tr = trend(model, t, model.year)
        const lt = lens(model, t, model.year, tr)
        return pill(
          '<span>' +
            year +
            '<small>' +
            model.age +
            ' 歲</small></span><span>' +
            lt.heading +
            '<small>流年命宮在' +
            sub(model.year) +
            '</small></span>' +
            icon('next', 16),
          'year.' + year,
          year === c.y ? 'active' : '',
        )
      }) +
      '</div>'
  },
  true,
)
function report() {
  return `<div class="layout"><aside><div class="side"><h3>探索主題</h3><div class="choices" role="toolbar" aria-label="探索主題">${topics.map(topicButton).join('')}</div></div></aside>
 <article>${quick()}
 <nav class="shortcut" aria-label="解析段落">${[
   ['natal', '本命'],
   ['decade', '大限'],
   ['yearly', '流年'],
   ['monthly', '逐月分析'],
   ['all', '全年月曆'],
 ]
   .map(([k, n]) => pill(n, 'scroll.' + k))
   .join('')}${small('up', 'scroll.topTabs', '返回主題選單')}</nav>
 ${t === 1 ? examGuide() : ''}${t === 0 ? foundational() : ''}${c.decade ? timeBlock(c.decade) : '<section id="decade" class="card">尚未進入第一大限，以下顯示流年和流月。</section>'}
 ${timeBlock(c.year)}${timeBlock(current())}
 <div id="inspectTime">${timePanel(c, current(), today())}</div>
 <section class="card" id="all"><h3>${c.y} 年逐月看${t ? topics[t][0] : '運勢'}</h3><p class="note">農曆月份下方為西曆起日。選擇月份查看完整解析。</p><div class="monthlist">${c.timeline.map((m, i) => `<button data-do="jump.${i}" class="${i === mi ? 'active' : ''}"><span>${m.name}<small>${m.date.slice(5).replace('-', '/')} 起</small></span><span>${lens(c, t, m).heading}<small>流月命宮在${sub(m)} · ${m.stem}${m.branch}</small></span>${icon('next', 16)}</button>`).join('')}</div></section>
 ${t ? foundational() : ''}
 ${pill(icon('grid') + ' 開啟十二宮命盤', 'chart', 'outline end')}</article></div>`
}
function cellStars(v) {
  if (v.kind === 'native')
    return '<strong>' + v.p.main.map((s) => '<span>' + s + '</span>').join(' ') + '</strong>'
  const label = v.kind === 'master' ? '借命主' : v.kind === 'opposite' ? '借對宮' : '無主星'
  return (
    '<strong class="borrowed"><small>' +
    label +
    '</small>' +
    (v.stars.map((s) => '<span>' + s + '</span>').join(' ') || '待核') +
    '</strong>'
  )
}
function palaceStars(v, layer) {
  const { p, q, kind } = v
  const describe = (x, stars) =>
    stars.map((s) => s + (x.light[s] ? '（' + x.light[s] + '）' : '')).join('、') || '無'
  const list = (x) => {
    const { helpers, obstacles, others } = satellites(x)
    return (
      '<dl>' +
      [
        ['主星', x.main],
        ['輔星', helpers],
        ['煞星', obstacles],
        ['雜曜', others],
      ]
        .map(([label, stars]) => '<dt>' + label + '</dt><dd>' + describe(x, stars) + '</dd>')
        .join('') +
      '</dl>'
    )
  }
  const source = full(q.role) + '（' + q.label + '）'
  const primary = p.main.length
    ? '主星實坐　' + describe(p, p.main)
    : '無主星　' + (kind === 'opposite' ? '借對宮 ' + v.stars.join('、') : v.label)
  const title = kind === 'opposite' ? '主星實坐在' + source + '。' : ''
  const body = v.bodyMaster ? '身宮另借身主' + (b.body || '待核') + '。' : ''
  const facts = borrowLayer(v, layer)
  const overlay =
    layer !== b.natal && facts
      ? '<p class="note">' +
        (mode === 'month' ? '流月 ' : '') +
        layer.name +
        '的' +
        full(facts.sourceRole) +
        '在' +
        q.branch +
        '位。' +
        (facts.edges.length
          ? facts.edges
              .map(
                (e) =>
                  e.star +
                  '化' +
                  e.mark +
                  '仍在' +
                  q.branch +
                  '位，' +
                  e.relation +
                  (e.relation === '借照' ? p.branch + '位' : '') +
                  '。',
              )
              .join('')
          : '這一層沒有四化落在借看的主星上。') +
        '</p>'
      : ''
  return (
    '<div class="starReview"><b>' +
    primary +
    '</b>' +
    (title || body ? '<p>' + title + body + '</p>' : '') +
    overlay +
    '<details class="expand"><summary>兩宮實坐星曜與輔煞' +
    icon('down', 16) +
    '</summary><p>本宮 · ' +
    full(p.role) +
    '（' +
    p.label +
    '）</p>' +
    list(p) +
    '<p>對宮 · ' +
    source +
    '</p>' +
    list(q) +
    '<p class="note">亮度依各星原位標示。煞星欄列羊、陀、火、鈴、地空、地劫。</p></details></div>'
  )
}
function chart() {
  const p = b.palaces[pos],
    r = p.role
  const modes = { natal: b.natal, decade: c.decade, year: c.year, month: current() }
  const layer = modes[mode] || b.natal
  const coords = [
    [1, 4],
    [1, 3],
    [1, 2],
    [1, 1],
    [2, 1],
    [3, 1],
    [4, 1],
    [4, 2],
    [4, 3],
    [4, 4],
    [3, 4],
    [2, 4],
  ]
  const supported = topics.findIndex((topic, i) => i !== 1 && topic[2] === r)
  const overlay = layer !== b.natal
  const periodCase = mode === 'decade' && borrowDecade(b, pos, c.decade)
  const [links, related] = [[4, 8, 6].map((k) => mod(pos + k)), flights(b, b.natal, r)]
  return `<div class="chartLayout ${dense ? 'expandedChart' : ''}"><div class="chartLeft">
 <div class="layers density" role="toolbar" aria-label="命盤詳略">
 <button data-do="density.simple" aria-pressed="${!dense}">簡明盤</button>
 <button data-do="density.full" aria-pressed="${dense}">完整盤</button></div>
 <div class="layers" role="toolbar" aria-label="命盤層次">${Object.entries(modes)
   .filter(([, v]) => v)
   .map(
     ([k, v]) =>
       `<button data-do="layer.${k}" aria-pressed="${v === layer}">${k === 'month' ? '流月 ' + current().name : v.name}</button>`,
   )
   .join('')}</div>
 ${mode === 'month' ? monthMenu() : ''}
 ${dense ? board(c, current(), pos, layer, coords, moment) : `<div class="grid" role="toolbar" aria-label="十二宮">
 ${b.palaces
   .map((x, i) => {
     const v = borrowing(b, i)
     const f = layer.fly.filter((e) => e.pos === i)
     return `<button data-do="go.${i}" aria-label="${full(x.role)} ${x.label} ${x.main.length ? '實坐' : '無主星 '}${v.label}${v.bodyMaster ? ' 身宮借身主' + b.body : ''}" aria-pressed="${pos === i}" class="cell ${pos === i ? 'active' : links.includes(i) ? 'link' : ''}" style="grid-column:${coords[i][0]};grid-row:${coords[i][1]}"><span><b>${roles[x.role]}</b><small>${x.label}</small></span>
   ${cellStars(v)}
   <span class="symbols">${x.body ? '<b class="body">身</b>' : ''}${f.map((e) => `<b class="m${e.k}">${e.mark}</b>`).join('')}</span>
   <small>${overlay ? (mode === 'decade' ? '大' : mode === 'year' ? '年' : '月') + roles[roleOf(layer, i)] : x.range.join('–')}</small></button>`
   })
   .join('')}
 <div class="center">${mark(44)}<h3>${b.group}</h3><p>${b.yearGZ}年　${b.gender}　虛歲 ${c.age}</p><p><span>命主 ${b.soul}</span> <span>身主 ${b.body}</span></p><small>${layer.name}命宮在${branches[layer.pos]}</small></div></div>
 <p class="note legend">點選宮位閱讀解析，淺紫色標示三方四正。<br>標有「借」的宮位沒有主星，星曜仍在原宮。<br>宮名固定為本命，四化及下方宮名隨選取層次切換。</p>`}
 ${timePanel(c, current(), today())}
 ${solarPanel(fields.format === 'slot')}
 ${referencePanel(c.y)}
 <details class="card facts"><summary>出生資料與四柱 ${icon('down')}</summary>
 <p>西曆　${b.solar}　${fields.format === 'slot' ? '子丑寅卯辰巳午未申酉戌亥子'[b.slot] + '時' : b.time}</p><p>農曆　${b.lunar}${b.slot === 12 ? '（晚子時按次日排盤）' : ''}</p><p>八字　${b.bazi}</p><p>命主　${b.soul}　身主　${b.body}</p>
 <p>生年四化</p>${badges(b.natal)}<p>當前檢視　${yearText()}　${current().name}</p>
 ${[c.decade, c.year, current()]
   .filter(Boolean)
   .map((g) => `<p>${g.name}命宮在本命${sub(g)}　${g.stem}干</p>${badges(g)}`)
   .join('')}</details></div>
 <section class="card palace" id="palace">
 <div class="cardhead">${small('up', 'scroll.topTabs', '返回十二宮命盤')}<h3>${full(r)} ${p.label} ${p.body ? '（身宮）' : ''}</h3>${supported >= 0 ? pill('看' + topics[supported][0] + icon('next', 14), 'topic.' + supported, 'text') : ''}</div>
 <p class="note">${focusText[r]}</p>
 <div class="related">${links.map((i, k) => pill((k === 2 ? '對宮' : '三合') + ' ' + roles[b.palaces[i].role], 'go.' + i)).join('')}</div>
 ${palaceStars(borrowing(b, pos), layer)}
 ${starReading(c, p, layer)}
 ${[1, 7].includes(r) ? peersPanel(c) : ''}
 ${r === 2 ? partnerPanel() : ''}
 ${
   overlay
     ? `<p class="notice">此處疊${layer.name}${full(roleOf(layer, pos))}。${layer.fly
         .filter((f) => f.pos === pos)
         .map((f) => f.star + '化' + f.mark + '。')
         .join('')}${periodCase ? '先看大限條件，再回到本命。' : '以下解讀本命。'}</p>`
     : ''
 }
 ${periodCase ? evidence([periodCase]) : ''}
 ${turnGroup(layer, roleOf(layer, pos), true)}
 ${evidence(palaceRead(b, pos))}
 <h4 class="flyTitle">${p.stem}干飛化與其他宮位的關係</h4>
 ${related
   .map(
     (
       f,
     ) => `<div class="fly"><button data-do="go.${f.pos}"><b class="m${f.k}">${f.mark}</b>${f.star} → ${f.pos === pos ? '自化' : full(f.dst)}</button>
 ${f.meta ? '<p>' + f.meta.text + '</p><small>' + citation(f.meta.ref) + '</small>' : '<small>' + (f.pos === pos ? '本宮自化' : '此組目前只列飛化位置') + ' · ' + citation('B61–62') + '</small>'}</div>`,
   )
   .join('')}
 </section></div>`
}
function openDialog(k) {
  const lib = k === 'books'
  dialog.innerHTML = `<div class="cardhead"><h2 id="dialogtitle">${lib ? '典籍與方法' : '使用說明'}</h2>${small('x', 'close', '關閉')}</div>
 ${
   lib
     ? `<p>依勸學齋主的五部著作整理。頁碼按 PDF 檔案順序計算，封面是第 1 頁。兩種掃描版本不重複計算。</p>
 ${Object.entries(books)
   .map(
     ([k, s], i) =>
       `<h4>《${s}》</h4><p>${['主星性質、同宮星曜與讀書條件。', '十干四化、三方四正、斗君及運限的判法。', '星曜組合、流年昌曲、行運條件的連結與重疊。', '生年四化、宮位自化與多層命盤的關係。', '宮位之間的飛化、個性、工作、感情與外地求學命例。'][i]}</p>`,
   )
   .join('')}
 <h4>怎麼看出處</h4><p>「書義整理」是書中條件的白話摘要。「命例比對」表示部分條件與書例相符。「規則延伸」與生活建議是本站的應用，並非原書結論。</p>
 <p>收錄 ${Object.keys(flightDB).length * 4} 條通表宮干飛化對照及部分條件式判讀，另有 ${Object.keys(combinations).length} 組生年四化與自化的配對、${Object.keys(natalJi).length} 項生年忌星落宮的解讀，以及星性、考運與跨期規則。尚未涵蓋全書或全部例外，未收錄的組合只列盤面。傳統命理沒有經科學驗證的預測效力。</p>
 <h4>格局與例外</h4><p>本命、大限、流年分層顯示。條件有衝突時保留排除理由。逆水忌先依《四化滴天髓》PDF 144 頁檢查，同書 153 與 154 頁對辛年文昌在酉有兩種說法，這裡採同宮祿存不成立的判法。</p>
 <h4>排盤設定</h4><p>以 iztro 和 lunar-typescript 在裝置內計算。完整盤可另選本命魁鉞書表。依當地鐘錶時間，不另換算真太陽時或夏令時間。23 時起算次日，八字依節氣，斗數按農曆。閏月前十五天隨本月，十六日起併次月。本命昌曲依時辰排定，生年昌曲另依出生年干安星。生年和流年昌曲按《星曜鐵關刀》PDF 455–457 頁，從該年祿存順逆各三宮。</p>`
     : `
 <h4>先選你想了解的主題</h4><p>可以先看總覽，或選「考運」直達考試分析。輸入西曆或農曆生日和出生時間，選擇傳統排盤用的性別。只知道時辰時，可以切換為「時辰」。</p>
 <h4>怎麼看現在走到哪裡？</h4><p>開盤時依你的裝置日期（${today()}）選取當下的農曆年和月份。大限代表約十年的階段，依虛歲計算。流年於農曆正月初一更換。上方可改選年份，按「今天」復原。</p>
 <h4>查看細節</h4><p>選「逐月分析」可切換月份，「全年月曆」可比較整年。命盤頁能切換大限、流年及流月，點選任一宮看主星、對宮及飛化。</p>
 <h4>隱私與儲存</h4><p>不會把輸入寫入網址、伺服器或瀏覽器儲存空間。重新整理即清除。需要保留時，用列印按鈕另存目前頁面的 PDF。</p>`
 }
 `
  dialog.showModal()
  dialog.scrollTop = 0
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-do]')
  if (!btn) return
  const [action, arg] = btn.dataset.do.split('.'),
    i = +arg
  if (action === 'close') return dialog.close()
  if (action === 'books' || action === 'help') return openDialog(action)
  if (action === 'print') return window.print()
  if (action === 'new') {
    fields = {}
    b = c = null
    t = 0
    editing = false
    home()
    window.scrollTo(0, 0)
    $('.topic.selected').focus({ preventScroll: true })
    return
  }
  if (action === 'edit') {
    beforeEdit = t
    editing = true
    home()
    window.scrollTo(0, 0)
    $('[name="name"]').focus()
    return
  }
  if (action === 'cancel') {
    t = beforeEdit
    editing = false
    view = 'report'
    return render(true)
  }
  if (action === 'topic') {
    if (t === i && view !== 'chart') return
    t = i
    if (view === 'home') {
      document.querySelectorAll('.topic').forEach((el, j) => {
        el.classList.toggle('selected', t === j)
        el.setAttribute('aria-pressed', t === j)
      })
      setTabStops()
      if (editing) return
      $('.primary').textContent = t ? '查看' + topics[t][0] + '解析' : '開始解析'
      return
    }
    pos = at(b.natal, topics[t][2])
    view = 'report'
    return render(true, '.choices .selected')
  }
  if (action === 'scroll') return scrollToSection(arg)
  if (action === 'year') {
    changeYear(i)
    return scrollToSection('yearly')
  }
  if (action === 'now') {
    setNow()
    return render(true)
  }
  if (action === 'next' || action === 'prev') return changeYear(c.y + (action === 'next' ? 1 : -1))
  if (action === 'chart' || action === 'read') {
    if (btn.getAttribute('aria-selected') === 'true') return
    view = action === 'chart' ? 'chart' : 'report'
    return render(true, '[role="tab"][aria-selected="true"]')
  }
  if (action === 'density') {
    dense = arg === 'full'
    return render()
  }
  if (action === 'school') {
    if (b.school === arg) return
    const [y, m, d] = b.solar.split('-').map(Number)
    b = birth({ y, m, d, gender: b.gender, time: b.time, name: b.name, school: arg })
    c = period(b, c.y)
    render()
    $('#noble').open = true
    $('#noble [aria-pressed="true"]').focus({ preventScroll: true })
    return
  }
  if (action === 'layer') {
    if (mode === arg) return
    mode = arg
    return render()
  }
  if (action === 'go') {
    const already = view === 'chart'
    pos = i
    view = 'chart'
    if (dense) {
      render(false, '.denseCell.active')
      if (!already || !btn.closest('.wheel')) scrollToSection('topTabs')
      return
    }
    render(false, '.cell.active')
    if (already && matchMedia('(max-width: 850px)').matches) scrollToSection('palace')
    else if (!already) window.scrollTo(0, 0)
    else {
      if ($('#palace').getBoundingClientRect().top < 0) $('#palace').scrollIntoView()
      $('.cell.active').scrollIntoView({ block: 'nearest' })
    }
    return
  }
  if (action === 'jump' || action === 'month') {
    if (action === 'month' && mi === i) return
    mi = i
    moment = null
    follow = inDate(current())
    if (view === 'chart') return render()
    $('#monthly').outerHTML = timeBlock(current())
    $('#inspectTime').innerHTML = timePanel(c, current(), today())
    setupInspectors()
    $('.summary').outerHTML = quick()
    document
      .querySelectorAll('#all .monthlist button')
      .forEach((el, j) => el.classList.toggle('active', j === mi))
    setTabStops()
    if (action === 'jump') scrollToSection('monthly')
    else $('.months .selected').focus({ preventScroll: true })
    updateShortcut()
  }
})
function refresh() {
  if (!b || view === 'home' || clockDate === today()) return
  clockDate = today()
  if (follow) setNow()
  render()
}
document.addEventListener('visibilitychange', refresh)
setInterval(refresh, 60000)
home()
