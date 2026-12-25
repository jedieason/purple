// 僅由表單輸入合成排盤，不使用預設、研究版入口或後台注入。
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('tmp', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
})
const base = process.env.URL_TO_TEST || 'http://127.0.0.1:5173/'
try {
  for (const width of [320, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      isMobile: width < 600,
      timezoneId: 'Asia/Taipei',
      locale: 'zh-TW',
    })
    page.setDefaultTimeout(12000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const tap = (k) =>
      page
        .locator('[data-do="' + k + '"]')
        .first()
        .click()
    const box = (id) => page.locator('#' + id + ' .turns')
    async function check() {
      const bad = await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll('.turns,.turns .finding,.turns details,.turns summary,.grid'),
        ]
          .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
          .map((el) => [el.className, el.scrollWidth, el.clientWidth]),
      )
      assert.deepEqual(bad, [], String(width))
      assert.doesNotMatch(await page.locator('body').textContent(), /undefined|NaN|\[object Object\]/)
      assert.deepEqual(errors, [])
    }
    async function enter(y, m, d, hr, gender, year) {
      await page.check('[value="' + gender + '"]')
      await page.fill('[name=y]', String(y))
      for (const [key, v] of Object.entries({ m, d, hr, min: 0 }))
        await page.selectOption('[name=' + key + ']', String(v))
      await page.click('.primary')
      await page.selectOption('#year', String(year))
    }
    await page.goto(base, { waitUntil: 'networkidle' })
    await enter(1949, 7, 31, 16, '男', 1982)
    await tap('topic.0')
    assert.match(await box('natal').innerText(), /朋友.*自化科.*停/s)
    const first = box('natal').locator('.finding').first()
    await first.locator('summary').click()
    assert.match(await first.innerText(), /丙子.*廉貞化忌.*壬申.*天梁化祿.*己巳.*自化科/s)
    assert.doesNotMatch(await first.innerText(), /文曲化忌|結果由/)
    assert.match(await box('decade').textContent(), /大限僕役宮.*天梁化祿/s)
    assert.match(await box('yearly').textContent(), /太歲干/)
    await check()
    if ([390, 1440].includes(width))
      await first.screenshot({ path: 'tmp/turns-' + width + '.png', animations: 'disabled' })
    await tap('topic.3')
    assert.match(await box('natal').innerText(), /交友宮自化科/)
    await tap('chart')
    await page.locator('.grid [data-do="go.10"]').click()
    for (const layer of ['natal', 'decade', 'year', 'month']) {
      await tap('layer.' + layer)
      await box('palace').locator('details.expand > summary').first().click()
      assert.match(await box('palace').innerText(), /出發看十二宮/)
      if (layer === 'natal') assert.match(await box('palace').innerText(), /交友宮自化科/)
      await check()
    }
    await tap('read')
    await tap('topic.0')
    await tap('edit')
    await enter(1950, 2, 17, 0, '女', 1974)
    await tap('month.2')
    await box('monthly').locator('details.expand > summary').first().click()
    assert.match(await box('monthly').innerText(), /出行的條件逐層出現/)
    await check()
    await tap('month.0')
    assert.doesNotMatch(await box('monthly').textContent(), /出行的條件逐層出現/)
    await tap('month.4')
    assert.doesNotMatch(await box('monthly').textContent(), /出門前要多核對/)
    await tap('month.5')
    assert.match(await box('monthly').textContent(), /出門前要多核對/)
    await check()
    await page.close()
    console.log('OK', width, '雙轉停止、財運、大限、太歲、四層太極、跨期出行和閏月切換')
  }
} finally {
  await browser.close()
}
