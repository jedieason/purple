// 合成日期，僅為產生 B84 第六圖。從正式入口輸入，沒有樣本路由或預填資料。
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('tmp', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
})
const base = process.env.URL_TO_TEST || 'http://127.0.0.1:4173/'
const native = [
  '太陽巨門',
  '天相',
  '天機天梁',
  '紫微七殺',
  '',
  '',
  '',
  '廉貞破軍',
  '',
  '天府',
  '天同太陰',
  '武曲貪狼',
]
const targets = [
  [4, 10, '父母', '長輩如何表達關心', '文昌', '火星', '太陰化科、天同化忌', '兩側夾住巳位'],
  [5, 11, '福德', '達成目標', '天鉞', '地空', '武曲的科可借照', '天魁'],
  [6, 0, '田宅', '家人談得攏', '文曲', '無', '太陽的忌借入後回沖', '鈴星'],
  [8, 2, '僕役', '朋友能出主意', '無', '無', '天機自化忌留在原宮', '天刑'],
]
try {
  for (const width of [320, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      isMobile: width < 600,
      timezoneId: 'Asia/Taipei',
      locale: 'zh-TW',
    })
    const errors = []
    page.setDefaultTimeout(9500)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    await page.clock.setFixedTime(new Date('2026-06-01T12:00:00+08:00'))
    await page.goto(base, { waitUntil: 'networkidle' })
    const tap = (key) =>
      page
        .locator('[data-do="' + key + '"]')
        .first()
        .click()
    await page.check('[value="女"]')
    await page.fill('[name=y]', '1944')
    for (const [k, v] of Object.entries({ m: 9, d: 28, hr: 8, min: 0 }))
      await page.selectOption('[name=' + k + ']', String(v))
    await page.click('.primary')
    await page.waitForSelector('#year')
    assert.equal(await page.inputValue('#year'), '2026')
    await tap('chart')
    const cell = (i) => page.locator('.grid [data-do="go.' + i + '"]')
    const check = async () => {
      const spill = await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(
            '.grid,.cell,.cell strong,.palace,.starReview,.starReview dd,.finding',
          ),
        ]
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => [el.className, el.clientWidth, el.scrollWidth]),
      )
      assert.deepEqual(spill, [], String(width))
      assert.doesNotMatch(await page.locator('#palace').textContent(), /undefined|NaN/)
    }
    await check()
    assert.equal(await page.locator('.cell').count(), 12)
    assert.equal(await page.locator('.borrowed').count(), 4)
    assert.match(await page.locator('.center').innerText(), /木三局.*甲申/s)
    assert.equal(await cell(11).locator('.body').count(), 1)
    for (const [i, star] of native.entries()) {
      const text = (await cell(i).locator('strong').textContent()).replace(/\s/g, '')
      assert.equal(text, star || '借對宮' + native[(i + 6) % 12])
    }
    await page
      .locator('.grid')
      .screenshot({ animations: 'disabled', path: 'tmp/borrow-grid-' + width + '.png' })
    for (const [i, j, role, meaning, helpers, sha, edge, other] of targets) {
      await cell(i).click()
      const detail = page.locator('#palace')
      assert.match(await detail.locator('h3').innerText(), new RegExp(role))
      const content = await detail.innerText()
      for (const fragment of ['無主星', '借對宮', meaning, edge])
        assert.ok(content.includes(fragment), fragment + ' ' + content)
      assert.equal(await cell(i).locator('.symbols b').count(), 0)
      const box = detail.locator('.starReview')
      await box.locator('summary').click()
      const entries = await box.locator('dl').first().locator('dd').allTextContents()
      assert.equal(entries[0], '無')
      assert.ok(entries[1].includes(helpers))
      assert.ok(entries[2].includes(sha))
      const source = await box.locator('dl').last().locator('dd').first().textContent()
      assert.equal(source.replace(/（.*?）|、/g, ''), native[j])
      assert.ok((await detail.innerText()).includes(other))
      await check()
      if (i === 4 && [390, 1440].includes(width))
        await detail.screenshot({ animations: 'disabled', path: 'tmp/borrow-details-' + width + '.png' })
    }
    await cell(4).click()
    for (const mode of ['decade', 'year', 'month', 'natal']) {
      await tap('layer.' + mode)
      await check()
      assert.match(await cell(4).innerText(), /借對宮/)
      assert.equal(await page.locator('.starReview > .note').count(), mode === 'natal' ? 0 : 1)
      if (mode === 'year') {
        assert.match(await page.locator('.starReview > .note').textContent(), /天同化祿仍在子位/)
        assert.equal(await cell(10).locator('.m0').count(), 1)
        assert.equal(await cell(4).locator('.m0').count(), 0)
        assert.equal(await cell(4).locator('.m2').count(), 1)
      }
    }
    await cell(3).click()
    assert.match(await page.locator('.starReview').innerText(), /主星實坐/)
    assert.match(await page.locator('#palace').innerText(), /兩側夾住巳位/)
    if ([390, 1440].includes(width)) {
      const redraw = async (y, m, d, slot) => {
        await tap('read')
        await tap('edit')
        await page.check('[value=lunar]')
        await page.check('[value=slot]')
        await page.fill('[name=y]', String(y))
        await page.check('[value=男]')
        for (const [k, v] of Object.entries({ m, d, slot }))
          await page.selectOption('[name=' + k + ']', String(v))
        await page.click('.primary')
      }
      await redraw(1990, 6, 7, 0)
      await tap('chart')
      await cell(5).click()
      assert.match(await cell(5).innerText(), /借命主/)
      assert.match(await page.locator('#palace').innerText(), /身宮另借身主.*另法.*明珠出海/s)
      await check()
      await redraw(2019, 9, 16, 7)
      await page.selectOption('#year', '2064')
      await tap('chart')
      await cell(7).click()
      await tap('layer.decade')
      assert.match(await page.locator('#palace').innerText(), /文昌忌怎麼回沖/)
      await check()
      await tap('layer.year')
      assert.doesNotMatch(await page.locator('#palace').innerText(), /文昌忌怎麼回沖/)
      console.log('OK', width, '命身另法及大限文昌回沖、切換流年撤回')
    }
    assert.deepEqual(errors, [])
    console.log('OK', width, '12 格、4 組借照、兩宮輔煞、四層切換、實坐、無橫溢')
    await page.close()
  }
} finally {
  await browser.close()
}
