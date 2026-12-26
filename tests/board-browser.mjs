// 由首頁輸入合成排盤，測正式站時網址不含輸入。
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('tmp', { recursive: true })
const base = process.env.URL_TO_TEST || 'http://127.0.0.1:5173/'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
})
try {
  for (const width of [320, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 915 },
      isMobile: width < 600,
      locale: 'zh-TW',
      timezoneId: 'Asia/Taipei',
    })
    page.setDefaultTimeout(7500)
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
    const check = async () => {
      const bad = await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(
            '.wheel,.hub,.denseCell,.perspective,.inspector form,.ray,.underlays,.cellHead,.actual,.key,.frameSlots,.picked,.sent,.moment,.detailBoard',
          ),
        ]
          .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
          .map((el) => [el.className, el.scrollWidth, el.clientWidth]),
      )
      assert.deepEqual(bad, [], width + ' ' + JSON.stringify(bad))
      assert.doesNotMatch(await page.locator('body').textContent(), /undefined|NaN|\[object Object\]/)
      assert.deepEqual(errors, [])
    }
    const open = (id) => page.locator('#' + id + '>summary').click()
    await page.goto(base, { waitUntil: 'networkidle' })
    await page.check('[value="女"]')
    await page.fill('[name=y]', '1944')
    for (const [k, v] of Object.entries({ m: 9, d: 28, hr: 8, min: 0 }))
      await page.selectOption('[name=' + k + ']', String(v))
    await page.click('.primary')
    await page.selectOption('#year', '2026')
    await tap('topic.4')
    await open('partner')
    const form = page.locator('[data-tool=pair]')
    await form.locator('[name=stem]').selectOption('丙')
    await form.locator('[name=branch]').selectOption('丑')
    await form.locator('button').click()
    assert.match(await page.innerText('#partner .result'), /相配/)
    await form.locator('[name=branch]').selectOption('申')
    await form.locator('button').click()
    assert.match(await page.innerText('#partner .result'), /第一步.*丙干.*第二步.*申位.*壬干/s)
    await page.locator('#partner details').first().locator('summary').click()
    const both = page.locator('[data-tool=both]')
    await both.locator('[name=date]').fill('1947-03-22')
    await both.locator('[name=time]').fill('11:00')
    await both.locator('select').selectOption('男')
    await both.locator('button').click()
    assert.match(await page.innerText('#partner .result'), /對方對我.*我對對方/s)
    await check()
    await tap('chart')
    await tap('go.3')
    await tap('density.full')
    await page.locator('.wheel').waitFor()
    const cell = (i) => page.locator('.denseCell[data-do="go.' + i + '"]')
    assert.equal(await page.locator('.denseCell').count(), 12)
    assert.equal(await page.locator('.denseCell .major').count(), 14)
    assert.equal(await page.locator('.denseCell .underlays>span').count(), 48)
    for (const [i, pat] of [
      [11, /祿武曲.*權貪狼/s],
      [2, /科天梁/],
      [6, /忌文曲/],
      [8, /來因/],
      [7, /↻破軍祿/],
      [4, /→子太陰科.*→子天同忌/s],
      [10, /↻天同祿/],
      [2, /↻天機忌/],
    ])
      assert.match(await cell(i).textContent(), pat)
    assert.match(await cell(11).innerText(), /天魁/)
    await check()
    if ([320, 390, 1440].includes(width))
      await page.locator('.wheel').screenshot({ path: 'tmp/board-' + width + '.png' })
    await open('noble')
    await tap('school.book')
    assert.match(await cell(5).innerText(), /天魁/)
    assert.doesNotMatch(await cell(11).innerText(), /天魁/)
    await tap('school.native')
    await tap('layer.month')
    await open('fine')
    await page.fill('#fine [name=time]', '08:45')
    await page.click('#fine button')
    assert.equal(await page.locator('#fine .moment').count(), 8)
    assert.match(await page.innerText('#fine .result'), /流日.*流時/s)
    assert.equal(await page.locator('.underlays b').count(), 24)
    await page.fill('#fine [name=time]', '09:00')
    assert.equal(await page.locator('.underlays b').count(), 16)
    assert.equal(await page.locator('#fine .moment').count(), 0)
    await page.click('#fine button')
    assert.equal(await page.locator('.underlays b').count(), 24)
    await open('solar')
    await page.fill('[name=country]', '台灣')
    await page.locator('#solar span button').first().click()
    await page.fill('[name=city]', '台北')
    await page.locator('#solar span button').first().click()
    await page.click('#solar [type=submit]')
    assert.match(await page.innerText('#solar .result'), /Asia\/Taipei.*地方平太陽時/)
    await open('reference')
    await page.fill('#reference input', '1988')
    await page.click('#reference button')
    assert.match(await page.innerText('#reference .result'), /甲寅 → 乙卯 → 丙辰/)
    await check()
    for (let i = 0; i < 12; i++) {
      await cell(i).click()
      assert.equal(await cell(i).getAttribute('aria-pressed'), 'true')
      assert.equal(await page.locator('.picked b').count(), 4)
      if (i === 3) {
        await page.locator('#palace summary').filter({ hasText: '紫微的星盤' }).click()
        assert.match(await page.innerText('#palace'), /生年甲干牽動紫微星系.*廉貞化祿.*武曲化科.*太陽化忌/s)
      }
      if (i === 10) {
        const detail = page.locator('#palace summary').filter({ hasText: '太陰的星盤' })
        await detail.click()
        assert.match(await page.innerText('#palace'), /太陰的福德宮是巨門/)
        assert.match(await page.innerText('#palace'), /內心取向如何影響收支/)
      }
      await check()
    }
    await tap('density.simple')
    assert.equal(await page.locator('.grid .cell').count(), 12)
    await check()
    await tap('new')
    assert.equal(await page.inputValue('[name=y]'), '')
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0)
    await page.close()
    console.log(width, 'OK')
  }
} finally {
  await browser.close()
}
