import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
fs.mkdirSync('tmp', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
})
const base = process.env.URL_TO_TEST || 'http://127.0.0.1:5173/'
const mobile = [390, 844]
try {
  for (const [width, height] of [[1440, 900], mobile, [320, 677], [768, 1024], [1024, 768]]) {
    const p = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
      isMobile: width < 600,
      locale: 'zh-TW',
      timezoneId: 'Asia/Taipei',
    })
    const errors = []
    p.setDefaultTimeout(11000)
    p.on('pageerror', (e) => {
      console.error(e)
      errors.push(e)
    })
    p.on('response', (r) => {
      if (r.status() >= 400) console.error(r.status(), r.url())
    })
    const doIt = (x) =>
      p
        .locator('[data-do="' + x + '"]')
        .first()
        .click()
    const check = async (name) => {
      await p.screenshot({ path: 'tmp/' + name + width + '.png' })
      assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth), name + ' overflow ' + width)
    }
    if (width === 390) await p.clock.setFixedTime(new Date('2026-02-16T12:00:00+08:00'))
    await p.goto(base, { waitUntil: 'networkidle' })
    await check('home')
    await doIt('topic.1')
    await p.fill('[name=name]', '星星')
    await p.check('[value="女"]')
    await p.fill('[name=y]', '2003')
    for (const [k, v] of Object.entries({ m: 3, d: 10, hr: 8, min: 0 }))
      await p.selectOption('[name=' + k + ']', String(v))
    await p.click('.primary')
    await p.waitForSelector('#year').catch(async (err) => {
      console.log(await p.locator('body').innerText())
      throw err
    })
    if (width === 390) {
      assert.equal(await p.inputValue('#year'), '2025')
      assert.match(await p.locator('.months .selected').innerText(), /臘月/)
      await p.clock.setFixedTime(new Date('2026-02-17T00:01:00+08:00'))
      await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
      assert.equal(await p.inputValue('#year'), '2026')
      assert.match(await p.locator('.months .selected').innerText(), /正月/)
      assert.match(await p.locator('.summary').innerText(), /2026.02.17/)
    }
    assert.equal(await p.locator('.lettertable tbody tr').count(), 3)
    await check('exam')
    await p.locator('#decade details').last().locator('summary').click()
    await p.waitForSelector('#ten button')
    assert.equal(await p.locator('#ten button').count(), 10)
    await p.locator('#ten button').first().click()
    await p.locator('.picks button').first().click()
    assert.doesNotMatch(await p.locator('article').innerText(), /undefined|NaN/)
    await p.selectOption('#year', '2026')
    await doIt('scroll.monthly')
    await doIt('month.4')
    await check('monthly')
    await doIt('chart')
    await check('chart')
    await doIt('go.11')
    await doIt('layer.month')
    await doIt('read')
    for (let i = 0; i < 7; i++) await doIt('topic.' + i)
    await doIt('now')
    assert.equal(await p.locator('.this.selected').count(), 1)
    await doIt('edit')
    await p.check('[value=lunar]')
    await p.check('[value=slot]')
    await p.fill('[name=y]', '1893')
    await p.check('[value=男]')
    for (const [k, v] of Object.entries({ m: 11, d: 19, slot: 4 }))
      await p.selectOption('[name=' + k + ']', String(v))
    await p.click('.primary')
    await p.selectOption('#year', '1934')
    await doIt('month.5')
    assert.match(await p.locator('#monthly .dateline').innerText(), /父母/)
    await doIt('chart')
    assert.match(await p.locator('[data-do="go.6"]').first().innerText(), /貪狼/)
    await doIt('books')
    await doIt('close')
    await doIt('new')
    assert.equal(await p.locator('[name=y]').inputValue(), '')
    assert.equal(errors.length, 0)
    console.log('ok', width)
    await p.close()
  }
} finally {
  await browser.close()
}
