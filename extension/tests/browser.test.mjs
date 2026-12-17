import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import {
  mkdtempSync,
  cpSync,
  readFileSync,
  writeFileSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'

test('offline reading and restore', async (t) => {
  // Playwright cannot grant activeTab via native Chrome menus. Only the temporary
  // copy gets access to the synthetic page and captures the registered callbacks.
  const dir = mkdtempSync(tmpdir() + '/phonetik-')
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  cpSync('dist', dir, { recursive: true })
  const manifest = JSON.parse(readFileSync(dir + '/manifest.json'))
  manifest.host_permissions = ['https://example.org/*']
  writeFileSync(dir + '/manifest.json', JSON.stringify(manifest))
  // Instrument only the isolated test reader. No audio leaves the fixture.
  const reader = dir + '/reader.js'
  writeFileSync(reader, `
    const local = { name: 'Samantha', localService: true, lang: 'en-US' }
    const remote = { name: 'Online', localService: false, lang: 'en-US' }
    speechSynthesis.getVoices = () => document.body.hasAttribute('no-local') ? [remote] : [remote, local]
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text } }
    speechSynthesis.speak = u => document.body.dataset.spoken = u.voice.name + '|' + u.text
    speechSynthesis.cancel = () => delete document.body.dataset.spoken
  ;` + readFileSync(reader))
  const script = dir + '/worker.js'
  writeFileSync(
    script,
    `
    for (const [key,event] of Object.entries({menu:chrome.contextMenus.onClicked,shortcut:chrome.commands.onCommand})) {
      const add = event.addListener.bind(event)
      event.addListener = fn => {globalThis[key] = fn; add(fn)}
    }
    const update = chrome.contextMenus.update.bind(chrome.contextMenus)
    chrome.contextMenus.update = async (...args) => {
      await update(...args)
      globalThis.title = args[1].title
    }
  ` + readFileSync(script),
  )
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    headless: true,
    args: ['--disable-extensions-except=' + dir, '--load-extension=' + dir],
  })
  t.after(() => context.close())
  context.on('console', (m) => console.log(m.text()))
  const worker =
    context.serviceWorkers()[0] ??
    (await context.waitForEvent('serviceworker', { timeout: 5000 }))
  const [command] = await worker.evaluate(() => chrome.commands.getAll())
  assert.equal(command.name, 'toggle-ipa')
  assert.ok(command.shortcut)
  const page = context.pages()[0]
  await page.route('https://example.org/', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><meta charset=utf-8>
  <style>article{width:620px;margin:60px;font:24px/1.7 Georgia}</style>
  <article><p>The <em>design</em> of the <a href="#test">system</a>.</p>
  <p>I read, Zzqqvxx! Don’t.</p></article>`,
    }),
  )
  await page.goto('https://example.org/')
  await context.setOffline(true)
  await page.evaluate(() =>
    getSelection().selectAllChildren(document.querySelector('article')),
  )
  async function trigger(action = 'menu') {
    return worker.evaluate(async (action) => {
      const [tab] = await chrome.tabs.query({
        active: true,
        lastFocusedWindow: true,
      })
      globalThis.title = ''
      const start = performance.now()
      if (action === 'menu')
        globalThis.menu({ menuItemId: 'phonetik', frameId: 0 }, tab)
      else globalThis.shortcut('toggle-ipa', tab)
      for (let i = 0; i < 500 && !globalThis.title; i++)
        await new Promise((r) => setTimeout(r, 1))
      return { title: globalThis.title, time: performance.now() - start }
    }, action)
  }
  if (process.env.ARTICLE_HTML) {
    // Optional offline regression check for an externally supplied article.
    const html = readFileSync(process.env.ARTICLE_HTML, 'utf8')
    const before = await page.evaluate((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html')
      const paragraphs = Array.from(doc.querySelectorAll('p'))
        .filter((p) => p.textContent.length > 200)
        .slice(0, 3)
      const article = document.querySelector('article')
      article.replaceChildren(...paragraphs)
      getSelection().selectAllChildren(article)
      return article.innerHTML
    }, html)
    assert.equal(await page.locator('article p').count(), 3)
    assert.equal((await trigger()).title, 'Restore original text')
    const count = await page
      .locator('article span[style*="font-family"]')
      .count()
    console.log('Article words converted', count)
    assert.ok(count > 60)
    assert.equal((await trigger('shortcut')).title, 'Convert to IPA')
    assert.equal(await page.locator('article').innerHTML(), before)
    return
  }
  const original = await page.locator('article').innerHTML()
  await page.evaluate(() => {
    window.link = document.querySelector('a')
  })
  const cold = await trigger()
  assert.equal(cold.title, 'Restore original text')
  assert.equal(
    await page.locator('article p').first().innerText(),
    'ðə dɪˈzaɪn ʌv ðə ˈsɪstəm.',
  )
  assert.equal(
    await page.locator('article p').last().innerText(),
    'aɪ rɛd, Zzqqvxx! doʊnt.',
  )
  assert.equal(
    await page
      .getByText('Zzqqvxx', { exact: true })
      .evaluate((el) => getComputedStyle(el).textDecorationStyle),
    'dashed',
  )
  assert.equal(await page.locator('em').innerText(), 'dɪˈzaɪn')
  const read = page.getByText('rɛd', { exact: true }).last()
  const unknown = page.locator('article').getByText('Zzqqvxx', { exact: true })
  const background = (word) => word.evaluate(el => getComputedStyle(el).backgroundColor)
  const normal = await background(read)
  await unknown.hover({ timeout: 1500 })
  const highlight = await background(unknown)
  assert.notEqual(highlight, normal)
  await read.hover({ timeout: 1500 })
  assert.equal(await background(unknown), normal)
  assert.equal(await background(read), highlight)
  await page.mouse.move(1, 1)
  await page.locator('[popover]').waitFor({ state: 'detached', timeout: 1500 })
  assert.equal(await background(read), normal)
  await read.hover({ timeout: 1500 })
  assert.equal(
    await read.evaluate((el) => getComputedStyle(el).textDecorationStyle),
    'dotted',
  )
  assert.equal(
    await page.locator('[popover] strong').innerText({ timeout: 1500 }),
    'read',
  )
  assert.match(
    await page.locator('[popover] div').first().innerText({ timeout: 1500 }),
    /riːd/,
  )
  const word = page.getByRole('button', { name: 'Hear word' })
  const spoken = () => page.locator('body').getAttribute('data-spoken')
  await word.click({ timeout: 1500 })
  assert.equal(await spoken(), 'Samantha|read')
  assert.equal(await background(read), highlight)
  await page.getByRole('button', { name: 'Hear passage' }).click({ timeout: 1500 })
  assert.equal(await spoken(), 'Samantha|The design of the system. I read, Zzqqvxx! Don’t.')
  await page.getByRole('button', { name: 'Stop' }).click({ timeout: 1500 })
  assert.equal(await spoken(), null)
  await page.evaluate(() => document.body.setAttribute('no-local', ''))
  await word.click({ timeout: 1500 })
  assert.equal(await spoken(), null)
  assert.match(await page.getByRole('status').innerText(), /No offline/)
  await page.evaluate(() => document.body.removeAttribute('no-local'))
  await word.click({ timeout: 1500 })
  await page.keyboard.press('Escape')
  await page.locator('a').click({ timeout: 1500 })
  assert.match(page.url(), /#test/)
  assert.equal(await page.locator('em').innerText(), 'dɪˈzaɪn')
  await page.evaluate(() =>
    getSelection().selectAllChildren(document.querySelector('a')),
  )
  assert.equal((await trigger('shortcut')).title, 'Convert to IPA')
  assert.equal(await spoken(), null)
  assert.equal(await page.locator('article').innerHTML(), original)
  assert.ok(
    await page.evaluate(() => window.link === document.querySelector('a')),
  )

  const select = () =>
    page.evaluate(() =>
      getSelection().selectAllChildren(document.querySelector('article')),
    )
  const article = page.locator('article')
  await article.evaluate((el) => {
    el.textContent = 'design the system'
    getSelection().setBaseAndExtent(el.firstChild, 2, el.firstChild, 14)
  })
  assert.equal((await trigger('shortcut')).title, 'Restore original text')
  assert.equal(await article.innerText(), 'design ðə system')
  assert.equal((await trigger()).title, 'Convert to IPA')
  assert.equal(await article.innerText(), 'design the system')

  await select()
  await trigger()
  await article
    .locator('span span')
    .first()
    .evaluate((el) => (el.textContent = 'Changed'))
  await trigger()
  assert.equal(await article.innerText(), 'Changed the system')
  assert.equal(await article.locator('span').count(), 0)
  await article.evaluate((el) => (el.contentEditable = 'true'))
  await select()
  assert.equal((await trigger()).title, 'Convert to IPA')
  await article.evaluate((el) => {
    el.contentEditable = 'false'
    el.textContent =
      'We need to design a better solution for our customers. '.repeat(12)
  })
  const times = []
  for (let i = 0; i < 10; i++) {
    await select()
    const result = await trigger('shortcut')
    assert.equal(result.title, 'Restore original text')
    times.push(result.time)
    assert.equal((await trigger()).title, 'Convert to IPA')
  }
  times.sort((a, b) => a - b)
  console.log(
    'Chrome',
    context.browser()?.version(),
    'cold ms',
    cold.time,
    '120 words warm ms',
    times,
  )
})

test('release folder loads without persistent website permissions', async (t) => {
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
  const result = await worker.evaluate(async () => ({
    permissions: await chrome.permissions.getAll(),
    commands: await chrome.commands.getAll(),
  }))
  assert.deepEqual(result.permissions.origins, [])
  assert.equal(result.commands[0].name, 'toggle-ipa')
  assert.ok(result.commands[0].shortcut)
})
