import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { adjustTempo } from '../dist/tempo.js'

test('speed changes duration while retaining the frequency of a steady tone', async () => {
  const samples = Float32Array.from({ length: 24000 }, (_, i) =>
    Math.sin((2 * Math.PI * 200 * i) / 24000),
  )
  for (const speed of [0.5, 0.85, 1, 1.5]) {
    const chunks = []
    for (let i = 0; i < samples.length; i += 1920)
      chunks.push(samples.slice(i, i + 1920))
    const out = []
    for await (const block of adjustTempo(chunks, 24000, speed))
      out.push(...block)
    assert.equal(out.length, Math.round(samples.length / speed))
    const middle = out.slice(2400, -2400)
    const cycles = middle.filter((v, i) => v > 0 && middle[i - 1] <= 0).length
    assert.ok(Math.abs((cycles * 24000) / middle.length - 200) < 4)
  }
})

test('toolbar previews four voices offline and remembers settings', async (t) => {
  const dir = process.cwd() + '/dist'
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    headless: true,
    args: ['--disable-extensions-except=' + dir, '--load-extension=' + dir],
  })
  t.after(() => context.close())
  const worker =
    context.serviceWorkers()[0] ??
    (await context.waitForEvent('serviceworker', { timeout: 5000 }))
  const url = await worker.evaluate(() => chrome.action.getPopup({}))
  assert.ok(url.endsWith('/popup.html'))
  await context.setOffline(true)
  const page = context.pages()[0]
  page.setDefaultTimeout(6000)
  await page.goto(url)
  const voice = (name) => page.getByRole('radio', { name })
  const slider = page.getByRole('slider')
  assert.ok(await voice('Easton').isChecked())
  if (process.env.SNAPSHOT)
    await page.locator('body').screenshot({ path: process.env.SNAPSHOT })
  await slider.press('End')
  for (const name of ['Easton', 'Micah', 'Juniper', 'Zoey']) {
    await voice(name).check()
    await page.getByText('Preview voice').click()
    await page.getByText('Stop preview').waitFor()
    await page.getByText('Preview voice').waitFor()
    assert.equal(await page.locator('[role=status]').innerText(), '')
  }
  await page.reload()
  assert.ok(await voice('Zoey').isChecked())
  assert.equal(await slider.inputValue(), '1.5')
  await slider.press('Home')
  await page.getByText('Preview voice').click()
  await page.getByText('Stop preview').click()
  await page.getByText('1× Normal').click()
  assert.equal(await slider.inputValue(), '1')
})
