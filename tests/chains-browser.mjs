// 驗證公開表單、四層、切換年月、宮格。輸入為合成生日。
import { chromium, webkit } from 'playwright-core'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
import { mkdirSync, writeFileSync } from 'node:fs'
const base = process.env.URL_TO_TEST || 'http://127.0.0.1:5173/'
const dir = process.env.CHAIN_LOG || 'tmp/chains'
mkdirSync(dir, { recursive: true })
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch({
    headless: true,
    ...(engine === chromium
      ? {
          executablePath:
            process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        }
      : {}),
  })
  try {
    for (const width of [320, 390, 768, 1024, 1440]) {
      const page = await browser.newPage({
        viewport: { width, height: 880 },
        isMobile: width < 600,
        timezoneId: 'Asia/Taipei',
        locale: 'zh-TW',
      })
      page.setDefaultTimeout(15000)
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
      async function check() {
        assert.deepEqual(errors, [])
        assert.deepEqual(
          await page.evaluate(() =>
            [document.documentElement, ...document.querySelectorAll('.card,.grid,.finding,.lead,.turns')]
              .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
              .map((el) => [el.className, el.clientWidth, el.scrollWidth]),
          ),
          [],
        )
        assert.doesNotMatch(await page.locator('body').textContent(), /undefined|NaN|\[object Object\]/)
      }
      async function enter(y) {
        await page.check('[value="男"]')
        await page.fill('[name=y]', String(y))
        for (const [name, v] of Object.entries({ m: 4, d: 21, hr: 6, min: 0 }))
          await page.selectOption('[name=' + name + ']', String(v))
        await page.click('.primary')
        await page.selectOption('#year', '2021')
      }
      await page.goto(base, { waitUntil: 'networkidle' })
      await enter(1981)
      for (let t = 0; t < 7; t++) {
        await tap('topic.' + t)
        for (const id of ['natal', 'decade', 'yearly', 'monthly']) {
          const block = await page.locator('#' + id).textContent()
          assert.ok(block.length > 50)
          if (id === 'decade' && t === 3) assert.match(block, /大限財帛宮的變動時段.*小財庫/s)
          if (id === 'natal' && t === 0) assert.match(block, /籌劃與發揮/)
          if (id === 'decade' && t === 0) assert.match(block, /大限的外出條件/)
          values.push(block)
          if (id === 'decade' && [2, 3].includes(t)) assert.match(block, /共同經營的收支.*同一筆收支關係/s)
        }
        await check()
      }
      await tap('topic.2')
      await tap('chart')
      await tap('layer.decade')
      await page.locator('.grid [data-do="go.0"]').click()
      const plate = await page.locator('#palace .turns').textContent()
      assert.match(plate, /共同經營的收支/)
      values.push(plate)
      await check()
      await tap('read')
      await page.selectOption('#year', '2031')
      assert.doesNotMatch(await page.locator('#decade').textContent(), /共同經營的收支/)
      await tap('edit')
      await enter(1971)
      await tap('topic.0')
      for (const idx of [0, 3]) {
        await tap('month.' + idx)
        const output = await page.locator('#monthly').textContent()
        assert.match(output, /流月的外出條件.*第一路.*遷移一路/s)
        values.push(output)
      }
      await tap('topic.6')
      await tap('month.3')
      const month = await page.locator('#monthly').textContent()
      assert.match(month, /主化2次，隨化1次/)
      values.push(month)
      await tap('month.4')
      assert.doesNotMatch(await page.locator('#monthly').textContent(), /主化2次，隨化1次/)
      await check()
      const sha = createHash('sha256').update(JSON.stringify(values)).digest('hex')
      writeFileSync(
        dir + '/' + engine.name() + '-' + width + '.json',
        JSON.stringify({ width, sha, count: values.length, values }, null, 1),
      )
      console.log(engine.name(), width, values.length, sha)
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
