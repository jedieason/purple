// Find all UTC instants that map back to this local wall time, including both sides of DST.
export function localOffset(date, time, zone) {
  const wall = Date.parse(date + 'T' + time + 'Z')
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    timeZoneName: 'longOffset',
  })
  function offset(t) {
    const name = fmt
      .formatToParts(t)
      .find((p) => p.type === 'timeZoneName').value
    if (name === 'GMT') return 0
    const m = /^GMT([+-])(\d\d):(\d\d)(?::(\d\d))?$/.exec(name)
    if (!m) throw Error('無法辨識歷史時區，請更新瀏覽器。')
    return (
      (m[1] === '-' ? -1 : 1) * (+m[2] * 3600 + +m[3] * 60 + Number(m[4] || 0))
    )
  }
  const possible = new Set([-36, 0, 36].map((h) => offset(wall + h * 3600000)))
  const valid = [...possible].filter((s) => offset(wall - s * 1000) === s)
  if (valid.length !== 1)
    throw Error(
      valid.length
        ? '此時間在時區切換時出現兩次，請核對出生紀錄，暫不換算。'
        : '此地當天跳過了這段鐘錶時間，請核對出生紀錄。',
    )
  const sec = valid[0]
  return {
    hours: sec / 3600,
    label: fmt
      .formatToParts(wall - sec * 1000)
      .find((p) => p.type === 'timeZoneName')
      .value.replace('GMT', 'UTC'),
  }
}

export const picker = `<div><label for="countrySearch">出生國家／地區</label><input id="countrySearch" type="search" name="country" placeholder="搜尋國家或地區" autocomplete="off" disabled><span></span></div>
<div><label for="citySearch">出生地（城市）</label><input id="citySearch" type="search" name="city" placeholder="搜尋城市或英文地名" autocomplete="off" disabled><span></span></div>`
let request
const normalize = (s) => s.trim().toLowerCase().replaceAll('台', '臺')
export function setupPlace(form) {
  const country = form.elements.country,
    city = form.elements.city,
    submit = form.querySelector('[type=submit]')
  const result = form.closest('details').querySelector('.result')
  let selected
  submit.disabled = true
  function reset() {
    selected = undefined
    result.textContent = ''
    submit.disabled = true
  }
  function search(input, rows, choose, clear) {
    const list = input.nextElementSibling
    function show() {
      const query = normalize(input.value)
      const matches = rows.filter(([label]) =>
        normalize(label).includes(query),
      )
      list.replaceChildren()
      if (!matches.length) list.textContent = '沒有相符地點，請換個關鍵字。'
      for (const row of matches.slice(0, 60)) {
        const button = document.createElement('button')
        button.type = 'button'
        button.textContent = row[0]
        button.onclick = () => {
          input.value = row[0]
          list.replaceChildren()
          choose(row)
        }
        list.append(button)
      }
      if (matches.length > 60) list.append('請輸入更多文字縮小範圍')
    }
    input.disabled = false
    input.oninput = () => {
      clear()
      show()
    }
    input.onfocus = () => {
      if (!input.value) show()
    }
    input.onclick = () => {
      input.select()
      show()
    }
    input.onkeydown = (e) => {
      if (e.key === 'Escape') list.replaceChildren()
      if (e.key === 'Enter') {
        e.preventDefault()
        list.querySelector('button')?.focus()
      }
    }
    input.parentElement.onfocusout = (e) => {
      if (e.relatedTarget && !input.parentElement.contains(e.relatedTarget))
        list.replaceChildren()
    }
  }
  const panel = form.closest('details')
  panel.addEventListener('toggle', async () => {
    if (!panel.open || !country.disabled) return
    try {
      request ??= fetch('./cities.json').then((r) => r.json())
      const db = await request
      const zh = new Intl.DisplayNames('zh-TW', { type: 'region' }),
        en = new Intl.DisplayNames('en', { type: 'region' })
      const countries = [
        ...new Set(['TW', 'MY', 'US', ...Object.keys(db).sort()]),
      ].map((code) => [
        zh.of(code) + ' ' + en.of(code) + ' (' + code + ')',
        code,
      ])
      function clearCity() {
        reset()
        city.value = ''
        city.disabled = true
        city.nextElementSibling.replaceChildren()
      }
      search(
        country,
        countries,
        ([, code]) => {
          clearCity()
          search(
            city,
            db[code],
            (row) => {
              reset()
              selected = row
              submit.disabled = false
              submit.focus({ preventScroll: true })
            },
            reset,
          )
          city.focus()
        },
        clearCity,
      )
    } catch {
      request = undefined
      result.textContent = '城市資料無法載入，請重新展開重試。'
    }
  })
  return () => selected
}
