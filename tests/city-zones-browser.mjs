// Run after a local build, with URL_TO_TEST pointing at the local static server.
import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
const base = process.env.URL_TO_TEST || 'http://127.0.0.1:4173/'
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname))
const cases = [
  ['S03', '1980-06-01', '01:15', 'ID', 'Kota Sambas', ['Asia/Pontianak', '00:32:12', '跨過時辰']],
  ['S04', '1980-06-01', '23:15', 'ID', 'Kota Sambas', ['Asia/Pontianak', '22:32:12', '跨過時辰']],
  ['S05', '1987-12-31', '23:30', 'ID', 'Kota Sambas', ['出現兩次']],
  ['S07', '2024-06-01', '01:15', 'ID', 'Kota Sambas', ['01:32:12', '時辰不變']],
  ['Labuan', '1981-12-31', '23:45', 'MY', 'Labuan', ['Asia/Kuching', '23:25:59', '時辰不變']],
  ['KL', '1981-12-31', '23:45', 'MY', '吉隆坡', ['跳過']],
  ['P014', '2024-02-09', '22:54', 'TW', '台北市', ['23:00:16', '跨過時辰']],
  ['P015', '2024-02-09', '23:55', 'TW', '台北市', ['00:01:16', '時辰不變']],
  ['NY', '2024-11-03', '01:30', 'US', 'New York City', ['出現兩次']],
  ['Vincennes', '2024-01-15', '12:00', 'US', 'Vincennes', ['America/Indiana/Vincennes', '11:09:53']],
]
for (const engine of [chromium, webkit]) {
  const opts = engine === chromium && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}
  const browser = await engine.launch(opts)
  try {
    console.log(engine.name(), browser.version())
    for (const [i, [key, date, time, code, name, expected]] of cases.entries()) {
      const width = i % 2 ? 1200 : 390
      const p = await browser.newPage({
        viewport: { width, height: 844 }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', isMobile: width < 500,
      })
      p.setDefaultTimeout(15000)
      const errors = []
      p.on('pageerror', e => errors.push(e.message))
      p.on('response', r => { if (r.status() >= 400) errors.push(r.status()) })
      await p.goto(base)
      await p.locator('[data-do="topic.1"]').first().click()
      await p.check('[value="女"]')
      const [y, m, d] = date.split('-'), [hr, min] = time.split(':')
      await p.fill('[name=y]', y)
      for (const [k, v] of Object.entries({ m, d, hr, min }))
        await p.selectOption('[name=' + k + ']', String(Number(v)))
      await p.click('.primary')
      await p.locator('[data-do="chart"]').first().click()
      await p.locator('#solar > summary').click()
      const state = () => p.evaluate(() => [
        document.querySelector('.person small').textContent,
        document.querySelector('.facts').textContent,
        [...document.querySelectorAll('button.cell')].map(b => b.outerHTML),
        JSON.stringify(localStorage),
      ])
      const before = await state()
      assert.equal(before[2].length, 12)
      assert.ok(before[0].includes(time))
      await p.fill('#countrySearch', '(' + code + ')')
      await p.locator('#countrySearch + span button').click()
      await p.fill('#citySearch', name)
      await p.locator('#citySearch + span button').first().click()
      const submit = p.locator('#solar [type=submit]')
      await submit.click()
      const result = await p.locator('#solar .result').innerText()
      console.log(key, width, result)
      for (const fragment of expected) assert.ok(result.includes(fragment), key + ' missing ' + fragment)
      assert.deepEqual(await state(), before, key + ' chart changed')
      assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth))
      await p.fill('#citySearch', 'zzzzz')
      assert.ok(await submit.isDisabled())
      assert.equal(await p.locator('#solar .result').textContent(), '')
      assert.deepEqual(errors, [])
      await p.close()
    }
  } finally {
    await browser.close()
  }
}
