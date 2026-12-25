// 由可見表單開始，不注入任何命盤。以相同輸入核對公開入口與本機的主題、月份、盤格和日時。
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const base = process.env.URL_TO_TEST || 'http://127.0.0.1:5173/'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
})
mkdirSync('tmp', { recursive: true })
try {
  for (const width of [320, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: width < 600 ? 770 : 910 },
      isMobile: width < 600,
      timezoneId: 'Asia/Taipei',
      locale: 'zh-TW',
    })
    page.setDefaultTimeout(11000)
    const errors = [],
      values = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const tap = (id) =>
      page
        .locator('[data-do="' + id + '"]')
        .first()
        .click()
    const read = async (sel, match, visible = true) => {
      const el = page.locator(sel).first()
      const value = visible ? await el.innerText() : await el.textContent()
      assert.match(value, match)
      values.push(value)
    }
    async function check() {
      assert.deepEqual(errors, [])
      assert.doesNotMatch(await page.locator('body').textContent(), /undefined|NaN|\[object Object\]/)
      assert.deepEqual(
        await page.evaluate(() =>
          [document.documentElement, ...document.querySelectorAll('.card,.finding,.lead,.turns,.grid')]
            .filter((x) => x.clientWidth && x.scrollWidth > x.clientWidth + 1)
            .map((x) => [x.className, x.scrollWidth, x.clientWidth]),
        ),
        [],
      )
    }
    async function enter(y, m, d, hr, year) {
      await page.check('[value="男"]')
      await page.fill('[name=y]', String(y))
      for (const [key, v] of Object.entries({ m, d, hr, min: 0 }))
        await page.selectOption('[name=' + key + ']', String(v))
      await page.click('.primary')
      await page.selectOption('#year', String(year))
    }
    await page.goto(base, { waitUntil: 'networkidle' })
    await enter(1976, 11, 30, 12, 2002)
    await tap('topic.0')
    await read('#natal .pattern-list', /才思有助力.*左右.*天同.*巨門/s)
    const detail = page.locator('#natal .pattern-list .finding').first()
    await detail.locator('summary').click()
    await read('#natal .pattern-list .finding', /天機化權.*太陰化科.*空.*劫.*天同化祿.*巨門化祿/s)
    await check()
    if ([390, 1440].includes(width))
      await detail.screenshot({ path: 'tmp/deduction-' + width + '.png', animations: 'disabled' })
    await tap('topic.1')
    await read('#natal .pattern-list', /能把新想法說動人/)
    await tap('topic.6')
    await tap('month.0')
    await read('#monthly', /本月較常牽動夫官線/)
    const old = await page.locator('#monthly .finding').filter({ hasText: '本月較常牽動' }).innerText()
    await tap('month.1')
    const current = await page.locator('#monthly .finding').filter({ hasText: '本月較常牽動' }).innerText()
    assert.notEqual(old, current)
    values.push(current)
    await check()
    await tap('chart')
    await page.locator('.grid [data-do="go.11"]').click()
    await tap('layer.natal')
    await page.locator('#palace .turns details.expand > summary').first().click()
    await read('#palace .turns', /才思有助力/)
    await check()
    await tap('read')
    await tap('edit')
    await enter(1949, 7, 31, 16, 1982)
    await tap('topic.3')
    await read('#decade .lead', /兩條線都停在同一個人際環節/)
    await read('#decade .pattern-list', /不.*第三轉/)
    await page.selectOption('#year', '1975')
    assert.doesNotMatch(await page.locator('#decade').textContent(), /兩條線都停在同一個人際環節/)
    await tap('edit')
    await enter(1986, 4, 21, 6, 2021)
    await tap('topic.2')
    await read('#yearly .pattern-list', /外出安排牽動工作/, false)
    await page.selectOption('#year', '2022')
    assert.doesNotMatch(await page.locator('#yearly').textContent(), /外出安排牽動工作/)
    await tap('edit')
    await enter(1982, 4, 21, 6, 2021)
    await tap('month.3')
    await tap('chart')
    await tap('layer.month')
    await page.locator('#fine>summary').click()
    await page.fill('#fine [name=date]', '2021-06-02')
    await page.fill('#fine [name=time]', '08:00')
    await page.click('#fine button')
    await read('#fine .result', /太陰祿.*太陽忌.*流月的兄友線.*流日.*流時/s)
    await page.fill('#fine [name=time]', '23:00')
    await page.click('#fine button')
    await read('#fine .result', /2021-06-03/)
    await check()
    const digest = createHash('sha256').update(JSON.stringify(values)).digest('hex')
    console.log('OK', width, values.length, digest)
    if (process.env.RESULT_FILE)
      writeFileSync(process.env.RESULT_FILE + '-' + width + '.json', JSON.stringify(values, null, 1))
    await page.close()
  }
} finally {
  await browser.close()
}
