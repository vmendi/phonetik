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
import { SZ } from '../src/focus.ts'

// Use a genuine Chrome toolbar gesture, with no test host permissions.
async function activateToolbar(page, worker) {
  const session = await page.context().browser().newBrowserCDPSession()
  const { targetInfos } = await session.send('Target.getTargets', {
    filter: [{ type: 'tab' }],
  })
  const { targetId } = targetInfos.find(t => t.url === page.url())
  await session.send('Extensions.triggerAction', {
    id: new URL(worker.url()).hostname, targetId,
  })
  await session.detach()
  await worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    for (let i = 0; i < 100; i++) {
      try {
        if (typeof await chrome.tabs.sendMessage(tab.id, 'status') === 'boolean') return
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 20))
    }
    throw Error('No reader after toolbar activation')
  })
  await page.bringToFront()
}

test('offline reading and restore', async (t) => {
  // Capture the native command callbacks and audio timings in a temporary copy.
  const dir = mkdtempSync(tmpdir() + '/phonetik-')
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  cpSync('dist', dir, { recursive: true })
  // Probe only the test copy. Count real PCM frames without storing the sound.
  const audio = dir + '/audio.js'
  writeFileSync(
    audio,
    `
    const start = AudioBufferSourceNode.prototype.start
    const close = AudioContext.prototype.close
    let frames = 0
    let onset = null
    let finishedAtFirstFrame = false
    const stream = PhononTTS.prototype.stream
    let voice
    let sample
    const samples = {
      word: 'read',
      selection: 'design',
      secondParagraph: 'I read, Zzqqvxx! Don’t.',
      formattedParagraph: 'The design of the system. It works.',
    }
    let finished = false
    PhononTTS.prototype.stream = function(...args) {
      sample = Object.keys(samples).find(key => samples[key] === args[0])
      voice = args[1].voice
      finished = false
      const result = stream.apply(this,args)
      result.done.then(()=>{finished=true},()=>{})
      return result
    }
    let first = 0
    let gaps = 0
    let next = 0
    AudioBufferSourceNode.prototype.start = function(time) {
      if (!frames++) {
        first = Date.now()
        finishedAtFirstFrame = finished
      }
      if (time - next > 0.002 && next) gaps++
      next = time + this.buffer.duration
      const sample = this.buffer.getChannelData(0).findIndex(v=>Math.abs(v)>0.01)
      if(sample>=0 && onset===null) onset = Math.round((time+sample/this.buffer.sampleRate)*1000)
      return start.call(this,time)
    }
    AudioContext.prototype.close = function(){
      chrome.runtime.sendMessage({probe:true, sample, voice, speed:preferences().speed, frames, onset, first, gaps, finishedAtFirstFrame})
      frames = first = gaps = next = 0
      onset = null
      return close.call(this)
    }
  ` + readFileSync(audio, 'utf8'),
  )
  const script = dir + '/worker.js'
  writeFileSync(
    script,
    `
    globalThis.stats = []
    chrome.runtime.onMessage.addListener(msg=>{if(msg.probe) globalThis.stats.push(msg)})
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
    args: ['--enable-unsafe-extension-debugging', '--disable-extensions-except=' + dir, '--load-extension=' + dir],
  })
  t.after(() => context.close())
  context.on('console', (m) => console.log(m.text()))
  const worker =
    context.serviceWorkers()[0] ??
    (await context.waitForEvent('serviceworker', { timeout: 5000 }))
  const command = (await worker.evaluate(() => chrome.commands.getAll())).find(
    (c) => c.name === 'toggle-ipa',
  )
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
  await activateToolbar(page, worker)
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
    const count = await page.locator('article span > span').count()
    console.log('Article words annotated', count)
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
  const designIPA = page.locator('em > span > span')
  assert.equal(await designIPA.evaluate(el => getComputedStyle(el).fontFamily), 'Georgia')
  const style = await page.addStyleTag({ content: 'em { font-family: monospace }' })
  assert.equal(await designIPA.evaluate(el => getComputedStyle(el).fontFamily), 'monospace')
  await style.evaluate(el => el.remove())
  const read = page.getByText('rɛd', { exact: true }).last()
  const unknown = page.locator('article').getByText('Zzqqvxx', { exact: true })
  const background = (word) =>
    word.evaluate((el) => getComputedStyle(el).backgroundColor)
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
  const status = page.getByRole('status')
  const passage = page.getByRole('button', { name: 'Hear passage' })
  const stop = page.getByRole('button', { name: 'Stop' })
  const waitPlaying = async () => {
    await page
      .getByRole('status')
      .filter({ hasText: /Playing|failed/ })
      .waitFor({ timeout: 10000 })
    assert.match(await status.innerText(), /Playing/)
  }
  const stats = async (count) => {
    for (let i = 0; i < 100; i++) {
      const result = await worker.evaluate(() => globalThis.stats)
      if (result.length >= count) return result[count - 1]
      await page.waitForTimeout(20)
    }
    assert.fail('Playback did not close')
  }
  await page.evaluate(() => {
    document.addEventListener(
      'click',
      () => {
        window.clickedAt = Date.now()
      },
      true,
    )
  })
  await read.click({ modifiers: ['Alt'], timeout: 1500 })
  assert.equal(await stop.isVisible(), false)
  await read.click({ timeout: 1500 })
  await waitPlaying()
  assert.equal(await status.innerText(), 'Playing · read')
  assert.equal(await background(read), highlight)
  await stop.waitFor({ state: 'hidden', timeout: 10000 })
  const wordResult = await stats(1)
  assert.equal(wordResult.sample, 'word')
  assert.notEqual(wordResult.onset, null)
  console.log(
    'word click to scheduling ms',
    wordResult.first - (await page.evaluate(() => window.clickedAt)),
    wordResult,
  )

  await passage.click({ timeout: 1500 })
  await waitPlaying()
  const passageStart = await page.evaluate(() => window.clickedAt)
  await page.waitForTimeout(250)
  await stop.click({ timeout: 1500 })
  const passageResult = await stats(2)
  assert.equal(passageResult.sample, 'secondParagraph')
  console.log(
    'passage click to scheduling ms',
    passageResult.first - passageStart,
    passageResult,
  )
  assert.ok(passageResult.frames > 1)
  assert.equal(passageResult.finishedAtFirstFrame, false)
  assert.notEqual(passageResult.onset, null)
  await passage.click({ timeout: 1500 })
  await waitPlaying()
  await page.keyboard.press('Escape')
  await page.locator('a').click({ timeout: 1500 })
  assert.match(page.url(), /#test/)
  assert.equal(await page.locator('em').innerText(), 'dɪˈzaɪn')
  await page.evaluate(() =>
    getSelection().selectAllChildren(document.querySelector('a')),
  )
  await trigger('shortcut')
  await stats(3)
  assert.equal(await page.locator('a').innerText(), 'system')
  assert.equal(await page.locator('em').innerText(), 'dɪˈzaɪn')
  assert.equal((await trigger()).title, 'Convert to IPA')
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
    el.removeAttribute('contenteditable')
    el.textContent =
      'We need to design a better solution for our customers. '.repeat(12)
  })
  const popup = await context.newPage()
  await popup.goto(await worker.evaluate(() => chrome.action.getPopup({})))
  await popup.getByRole('radio', { name: 'Juniper' }).check()
  await popup.getByRole('slider').press('Home')
  await popup.close()
  await page.bringToFront()
  // Simulate Chrome retiring the offscreen document after a period of silence.
  await worker.evaluate(() => chrome.offscreen.closeDocument())
  await select()
  await trigger()
  await page
    .getByText('dɪˈzaɪn', { exact: true })
    .first()
    .hover({ timeout: 2000 })
  await word.click({ timeout: 1500 })
  await waitPlaying()
  await stop.waitFor({ state: 'hidden', timeout: 10000 })
  const design = await stats(4)
  assert.notEqual(design.onset, null)
  assert.equal(design.voice, 'Juniper')
  assert.equal(design.speed, 0.5)
  await passage.click({ timeout: 1500 })
  await waitPlaying()
  const longStart = await page.evaluate(() => window.clickedAt)
  await page.waitForTimeout(500)
  await stop.click({ timeout: 1500 })
  const long = await stats(5)
  console.log(
    '120-word passage click to scheduling ms',
    long.first - longStart,
    long,
  )
  assert.equal(long.voice, 'Juniper')
  assert.equal(long.speed, 0.5)
  assert.equal(long.finishedAtFirstFrame, false)
  assert.notEqual(long.onset, null)
  await trigger()
  await article.evaluate((el) => {
    el.textContent = 'The design works.'
    getSelection().setBaseAndExtent(el.firstChild, 4, el.firstChild, 10)
  })
  const menuButton = (name) => page.getByRole('button', { name, exact: true })
  await menuButton('Add Full IPA').click({ timeout: 2000 })
  await article.getByText('dɪˈzaɪn', { exact: true })
    .evaluate(el => getSelection().selectAllChildren(el))
  await menuButton('Hear').click({ timeout: 2000 })
  await menuButton('Stop').waitFor({ timeout: 2000 })
  await menuButton('Hear').waitFor({ timeout: 8000 })
  assert.equal((await stats(6)).sample, 'selection')
  await menuButton('Remove').click({ timeout: 2000 })
  assert.equal(await article.innerText(), 'The design works.')

  // The same full paragraph should reach the voice from a single converted
  // word and from a page with Sound Focus marks inside links and emphasis.
  await article.evaluate(el => {
    el.innerHTML = '<p>The <em>design</em> of the <a href="#">system</a>.<br>It works.' +
      '<button>Skip</button><span aria-hidden="true">Skip</span></p><p>Another paragraph.</p>'
    getSelection().selectAllChildren(el.querySelector('em'))
  })
  await trigger('shortcut')
  async function checkParagraph(count) {
    await page.locator('em').hover()
    await passage.click({ timeout: 1500 })
    await waitPlaying()
    await stop.click({ timeout: 1500 })
    assert.equal((await stats(count)).sample, 'formattedParagraph')
    await page.mouse.move(1, 1)
  }
  await checkParagraph(7)
  await worker.evaluate(async mask => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true })
    await chrome.tabs.sendMessage(tab.id, { action: 'page-add', mask })
  }, SZ)
  assert.equal(await page.locator('em').innerText(), 'dezign')
  await checkParagraph(8)

  // An untagged run of inline text between two blocks is one paragraph too.
  await article.evaluate(el => {
    const p = el.querySelector('p')
    p.replaceWith(...p.childNodes)
    const heading = document.createElement('h2')
    heading.textContent = 'Previous heading'
    el.prepend(heading)
    getSelection().selectAllChildren(el.querySelector('em'))
  })
  await menuButton('Add Full IPA').click({ timeout: 2000 })
  assert.equal(await page.locator('em').innerText(), 'dɪˈzaɪn')
  await checkParagraph(9)
  await trigger()
  await article.evaluate((el) => {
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

test('release selection menu on ordinary web pages', async (t) => {
  const dir = process.cwd() + '/dist'
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    headless: true,
    args: ['--enable-unsafe-extension-debugging', '--disable-extensions-except=' + dir, '--load-extension=' + dir],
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
  assert.ok(result.permissions.permissions.includes('activeTab'))
  assert.ok(result.commands.find((c) => c.name === 'toggle-ipa')?.shortcut)

  const page = context.pages()[0]
  page.setDefaultTimeout(3500)
  await page.route('https://example.org/', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><style>body{margin:90px;font:24px/1.6 Georgia}</style><p>The design of the system.</p><div contenteditable>Editable design</div>`,
    }),
  )
  await page.goto('https://example.org/')
  await page.locator('p').evaluate(el => getSelection().selectAllChildren(el))
  await page.waitForTimeout(200)
  assert.equal(await page.getByRole('button', { name: 'Add' }).count(), 0)
  await page.evaluate(() => getSelection().removeAllRanges())
  await activateToolbar(page, worker)
  await context.setOffline(true)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const article = page.locator('p')
  const box = await article.boundingBox()
  await page.mouse.move(box.x + 1, box.y + 15)
  await page.mouse.down()
  await page.mouse.move(box.x + 330, box.y + 15, { steps: 8 })
  await page.mouse.up()
  await button('Add Full IPA').waitFor()
  if (process.env.MENU_SHOT)
    await page.screenshot({
      path: process.env.MENU_SHOT,
      clip: { x: 0, y: 0, width: 500, height: 210 },
    })
  await button('Hear').click()
  await button('Stop').waitFor()
  await page.waitForTimeout(500)
  await button('Stop').click()
  assert.equal(
    await page.evaluate(() => String(getSelection())),
    'The design of the system.',
  )
  await button('Add Full IPA').click()
  await page.getByText('dɪˈzaɪn', { exact: true }).waitFor()
  await article.evaluate((el) => getSelection().selectAllChildren(el))
  await button('Remove').waitFor()
  assert.equal(await page.getByRole('button', { name: /^Add / }).count(), 0)
  await button('Hear').click()
  await button('Stop').waitFor()
  await button('Remove').click()
  assert.equal(await article.innerHTML(), 'The design of the system.')
  // Match selected occurrences, even inside one original text node.
  await article.evaluate((el) => {
    el.textContent = 'design the design'
  })
  const selectOffsets = async (start, end) => {
    await article.evaluate(
      (el, [first, last]) => {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        const range = document.createRange()
        let pos = 0
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const limit = pos + n.length
          if (first >= pos && first < limit) range.setStart(n, first - pos)
          if (last > pos && last <= limit) {
            range.setEnd(n, last - pos)
            break
          }
          pos = limit
        }
        const sel = getSelection()
        sel.removeAllRanges()
        sel.addRange(range)
      },
      [start, end],
    )
  }
  async function change(name, expected) {
    await button(name).click()
    await page.waitForFunction(
      (text) => document.querySelector('p').textContent === text,
      expected,
    )
  }
  const ipa = 'dɪˈzaɪn'
  await selectOffsets(0, 6)
  await change('Add Full IPA', ipa + ' the design')
  await selectOffsets(ipa.length + 5, ipa.length + 11)
  await button('Add Full IPA').waitFor()
  assert.equal(await button('Remove').count(), 0)
  await change('Add Full IPA', ipa + ' the ' + ipa)
  await selectOffsets(0, ipa.length + 4)
  await button('Add Full IPA').waitFor()
  await button('Remove').waitFor()
  await change('Add Full IPA', ipa + ' ðə ' + ipa)
  await selectOffsets(1, 4)
  await button('Remove').waitFor()
  assert.equal(await page.getByRole('button', { name: /^Add / }).count(), 0)
  await change('Remove', 'design ðə ' + ipa)
  await selectOffsets(0, 9)
  await button('Add Full IPA').waitFor()
  await change('Remove', 'design the ' + ipa)
  await selectOffsets(11, 11 + ipa.length)
  await change('Remove', 'design the design')
  assert.equal(await article.innerHTML(), 'design the design')

  const choose = (name) => page.getByRole('checkbox', { name, exact: true })
  await selectOffsets(0, 17)
  await button('Sound Focus').click()
  assert.ok(await choose('Full IPA').isChecked())
  assert.ok(await choose('Vowels').isDisabled())
  await choose('Full IPA').uncheck()
  assert.ok(await choose('Exceptions only for S and Z').isHidden())
  await choose('S and Z').check()
  assert.ok(!(await choose('Exceptions only for S and Z').isChecked()))
  await choose('Exceptions only for S and Z').check()
  const exceptions = article.getByText('z', { exact: true })
  await change('Apply', 'dezign the dezign')
  assert.equal(await exceptions.count(), 2)
  await selectOffsets(2, 3)
  await change('Remove', 'design the dezign')
  assert.equal(await exceptions.count(), 1)
  await selectOffsets(0, 6)
  await change('Add S/Z exceptions', 'dezign the dezign')
  assert.equal(await exceptions.count(), 2)
  await selectOffsets(0, 17)
  await change('Remove', 'design the design')
  assert.equal(await article.innerHTML(), 'design the design')
  await article.evaluate((el) => {
    el.textContent = 'system'
  })
  await selectOffsets(0, 6)
  await button('Sound Focus').click()
  assert.ok(await choose('S and Z').isChecked())
  assert.ok(await choose('Exceptions only for S and Z').isChecked())
  await choose('Exceptions only for S and Z').uncheck()
  await choose('Vowels').check()
  assert.ok(await choose('Schwas').isChecked())
  assert.ok(await choose('Schwas').isDisabled())
  await change('Apply', 'sɪstəm')
  await selectOffsets(0, 6)
  await change('Remove', 'system')
  await selectOffsets(0, 6)
  await button('Sound Focus').click()
  await button('Add Sound Focus').waitFor()
  await choose('Vowels').uncheck()
  await choose('S and Z').uncheck()
  await choose('Schwas').check()
  await change('Apply', 'systəm')
  await selectOffsets(0, 6)
  await change('Remove', 'system')
  await selectOffsets(0, 6)
  await button('Sound Focus').click()
  await choose('Full IPA').check()
  await change('Apply', 'ˈsɪstəm')
  await selectOffsets(0, 7)
  await change('Remove', 'system')
  await article.evaluate((el) => {
    el.textContent = 'of phone'
  })
  await selectOffsets(0, 8)
  await button('Sound Focus').click()
  await choose('Full IPA').uncheck()
  await choose('V and F').check()
  await change('Apply', 'ov fone')
  await selectOffsets(0, 7)
  await change('Remove', 'of phone')
  await selectOffsets(0, 8)
  await button('Sound Focus').click()
  const vfOnly = choose('Exceptions only for V and F')
  assert.ok(!(await vfOnly.isChecked()))
  await vfOnly.check()
  await change('Apply', 'ov phone')
  await selectOffsets(0, 8)
  await change('Remove', 'of phone')
  await article.evaluate((el) => {
    el.textContent = 'this think'
  })
  await selectOffsets(0, 10)
  await button('Sound Focus').click()
  assert.ok(await vfOnly.isChecked())
  await choose('V and F').uncheck()
  assert.ok(await vfOnly.isHidden())
  await choose('Voiced and unvoiced TH').check()
  await change('Apply', 'ðis θink')
  await selectOffsets(0, 8)
  await change('Remove', 'this think')
  await article.evaluate((el) => {
    el.textContent = 'walked played wanted'
  })
  await selectOffsets(0, 20)
  await button('Sound Focus').click()
  await choose('Voiced and unvoiced TH').uncheck()
  await choose('-ed endings').check()
  await change('Apply', 'walkt playd wantɪd')
  await selectOffsets(0, 18)
  await change('Remove', 'walked played wanted')
  await page
    .locator('[contenteditable]')
    .evaluate((el) => getSelection().selectAllChildren(el))
  await page.waitForTimeout(180)
  assert.equal(await page.getByRole('button', { name: /^Add / }).count(), 0)
})

test('toolbar applies and replaces page IPA without selecting text', async (t) => {
  const dir = process.cwd() + '/dist'
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    headless: true,
    args: ['--enable-unsafe-extension-debugging', '--disable-extensions-except=' + dir, '--load-extension=' + dir],
  })
  t.after(() => context.close())
  const worker =
    context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'))
  const page = context.pages()[0]
  await page.route('https://example.org/', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><p>design <a href="#test">system</a></p><button>design</button><div contenteditable>design</div><div hidden>design</div><section style="margin-top:1400px;height:1400px">design</section>',
    }),
  )
  await page.goto('https://example.org/')
  await activateToolbar(page, worker)
  await context.setOffline(true)
  const popup = await context.newPage()
  popup.setDefaultTimeout(4000)
  await popup.goto(await worker.evaluate(() => chrome.action.getPopup({})))
  await page.bringToFront()
  await page.evaluate(() => scrollTo(0, 1350))
  const click = (name) =>
    popup.getByRole('button', { name, exact: true }).click()
  const run = async (name, expected) => {
    await click(name)
    await popup
      .waitForFunction(
        (text) => document.querySelector('#result').textContent === text,
        expected,
      )
      .catch(async (e) => {
        throw Error((await popup.locator('#result').innerText()) || e.message)
      })
  }
  const add = () => run('Add IPA to page', 'IPA applied to this page.')
  const html = () => page.locator('body').innerHTML()
  const before = await html()
  await add()
  assert.equal(await popup.locator('#mode').innerText(), 'Full IPA')
  assert.equal(await page.locator('p').innerText(), 'dɪˈzaɪn ˈsɪstəm')
  assert.equal(await page.locator('section').innerText(), 'dɪˈzaɪn')
  assert.equal(await page.locator('button,div').locator('span').count(), 0)
  await click('Sound Focus')
  await popup.getByLabel('Full IPA').uncheck()
  await popup.getByLabel('S and Z', { exact: true }).check()
  await popup.getByLabel('Exceptions only for S and Z').check()
  await popup.getByLabel('V and F', { exact: true }).check()
  await popup.getByLabel('Exceptions only for V and F').check()
  await popup.getByLabel('Voiced and unvoiced TH').check()
  await popup.getByLabel('-ed endings').check()
  await run('Apply', 'IPA applied to this page.')
  assert.equal(await page.locator('p').innerText(), 'dezign system')
  assert.equal(await page.locator('p').getByText('z', { exact: true }).count(), 1)
  assert.equal(await page.locator('p a span').count(), 0)
  assert.equal(await page.evaluate(() => scrollY), 1350)
  assert.equal(
    await popup.locator('#mode').innerText(),
    'S/Z exceptions + V/F exceptions + TH + -ed',
  )
  await page.evaluate(() =>
    document.body.append("walked this think of phone design doesn't isn’t"),
  )
  assert.ok((await html()).endsWith("doesn't isn’t"))
  await add()
  assert.ok(
    (await page.locator('body').textContent()).endsWith(
      "walkt ðis θink ov phone dezign doezn't izn’t",
    ),
  )
  await run('Remove IPA from page', 'Original text restored.')
  assert.equal(await html(), before + "walked this think of phone design doesn't isn’t")
  assert.equal(await page.evaluate(() => scrollY), 1350)
})

test('page Sound Focus lets a selection use Full IPA without changing saved practice', async (t) => {
  const dir = process.cwd() + '/dist'
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    headless: true,
    args: ['--enable-unsafe-extension-debugging', '--disable-extensions-except=' + dir, '--load-extension=' + dir],
  })
  t.after(() => context.close())
  context.setDefaultTimeout(4000)
  const worker =
    context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'))
  const page = context.pages()[0]
  await page.route('https://example.org/', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><style>body{margin:120px;font:24px/1.6 Georgia}</style>
        <p><em>design</em> <a href="#test">above</a> <b>butter</b> system design.</p>
        <p>design</p>`,
    }),
  )
  await page.goto('https://example.org/')
  await activateToolbar(page, worker)
  await context.setOffline(true)
  const popup = await context.newPage()
  await popup.goto(await worker.evaluate(() => chrome.action.getPopup({})))
  await page.bringToFront()
  const original = await page.locator('body').innerHTML()
  await page.evaluate(() => {
    window.link = document.querySelector('a')
    window.text = window.link.firstChild
  })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const select = async (selector) => {
    await page.locator(selector).evaluate((el) => getSelection().selectAllChildren(el))
    await button('Hear').waitFor()
  }
  const addFull = async (expected) => {
    await button('Add Full IPA').click()
    await page.waitForFunction(
      text => document.querySelector('p').innerText === text, expected,
    )
  }
  const saved = () => worker.evaluate(async () =>
    (await chrome.storage.local.get('soundFocus')).soundFocus,
  )
  const restore = async () => {
    await popup.locator('#remove').click()
    await page.waitForFunction(text => document.body.innerHTML === text, original)
    assert.ok(await page.evaluate(() =>
      window.link === document.querySelector('a') && window.link.firstChild === window.text,
    ))
  }
  await popup.getByRole('button', { name: 'Sound Focus' }).click()
  await popup.getByLabel('Full IPA').uncheck()
  await popup.getByLabel('Schwas').check()
  await popup.getByRole('button', { name: 'Apply' }).click()
  await popup.getByText('IPA applied to this page.').waitFor()
  assert.equal(await page.locator('p').first().innerText(), 'design əbʌve bʌttɚ systəm design.')
  const preference = await saved()
  assert.equal(preference, 4)

  // A word without a schwa can now be converted, even in an untouched block.
  await select('p:last-child')
  await button('Add Full IPA').click()
  assert.equal(await page.locator('p').last().innerText(), 'dɪˈzaɪn')
  await select('p:last-child')
  assert.ok(await button('Remove').isVisible())
  assert.equal(await page.getByRole('button', { name: /^Add / }).count(), 0)
  await button('Remove').click()

  // Selecting just one nested schwa must expand the entire word exactly once.
  await select('a span span span:first-child')
  assert.ok(await button('Remove').isVisible())
  assert.equal(await button('Sound Focus').count(), 0)
  await addFull('design əˈbʌv bʌttɚ systəm design.')
  await page.locator('a').hover()
  await page.getByText('above', { exact: true }).waitFor()
  await select('p:first-child')
  await addFull('dɪˈzaɪn əˈbʌv ˈbʌtɚ ˈsɪstəm dɪˈzaɪn.')
  await select('p:first-child')
  assert.equal(await page.getByRole('button', { name: /^Add / }).count(), 0)
  assert.equal(await saved(), preference)
  await page.keyboard.press('Escape')
  await restore()

  // Ordinary selection practice remains in Schwas across individual additions.
  await select('a')
  await button('Add Schwa').click()
  assert.equal(await page.locator('a').innerText(), 'əbʌve')
  await select('b')
  await button('Add Schwa').click()
  assert.equal(await page.locator('b').innerText(), 'bʌttɚ')
  await select('a')
  assert.equal(await button('Add Full IPA').count(), 0)
  await page.keyboard.press('Escape')
  await restore()

  // A full-page conversion has no redundant Add, including for mixed markup.
  await popup.getByRole('button', { name: 'Sound Focus' }).click()
  assert.ok(await popup.getByLabel('Schwas').isChecked())
  await popup.getByLabel('Full IPA').check()
  await popup.getByRole('button', { name: 'Apply' }).click()
  await popup.getByText('IPA applied to this page.').waitFor()
  await select('p:first-child')
  assert.ok(await button('Remove').isVisible())
  assert.equal(await page.getByRole('button', { name: /^Add / }).count(), 0)
  await page.keyboard.press('Escape')
  await restore()
})

test('ambiguous S/Z marks show grammatical examples offline and restore by word', async (t) => {
  const dir = process.cwd() + '/dist'
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    headless: true,
    args: ['--enable-unsafe-extension-debugging', '--disable-extensions-except=' + dir, '--load-extension=' + dir],
  })
  t.after(() => context.close())
  context.setDefaultTimeout(4000)
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker')
  const page = context.pages()[0]
  await page.route('https://example.org/', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><meta charset=utf-8><style>
    body{margin:80px;font:28px/1.6 Georgia;color:#142c34;background:#fafaf8}
    </style><p>She doesn’t <em>use</em> the old design.</p>
    <p style="margin-top:260px">Please <b>close</b> the door of the <a href="#home">house</a>.</p>`,
  }))
  await page.goto('https://example.org/')
  await activateToolbar(page, worker)
  await context.setOffline(true)
  const popup = await context.newPage()
  await popup.goto(await worker.evaluate(() => chrome.action.getPopup({})))
  await page.bringToFront()
  const original = await page.locator('body').innerHTML()
  await popup.getByRole('button', {name:'Sound Focus'}).click()
  await popup.getByLabel('Full IPA').uncheck()
  await popup.getByLabel('S and Z', {exact:true}).check()
  await popup.getByLabel('Exceptions only for S and Z').check()
  await popup.getByRole('button', {name:'Apply'}).click()
  await popup.getByText('IPA applied to this page.').waitFor()
  assert.equal(await page.locator('p').first().innerText(), 'She doezn’t use the old dezign.')
  const letter = page.locator('em span span span')
  assert.equal(await letter.innerText(), 's')
  const appearance = mark => mark.evaluate(el => {
    const css = getComputedStyle(el)
    return {
      ink: css.color, fill: css.backgroundColor, radius: css.borderRadius,
      font: css.fontFamily, weight: css.fontWeight, line: css.textDecorationLine,
      style: css.textDecorationStyle,
    }
  })
  const ordinary = page.locator('p').first().getByText('z', {exact:true}).last()
  const normal = await appearance(ordinary)
  assert.deepEqual([normal.ink, normal.fill, normal.line], ['rgb(8, 44, 85)', 'rgb(168, 217, 255)', 'none'])
  assert.notEqual(normal.radius, '0px')
  assert.equal(normal.font, 'Georgia')
  assert.equal(normal.weight, '400')
  assert.equal((await appearance(page.locator('b span span span'))).weight, '700')
  const ambiguous = { ...normal, line: 'underline', style: 'solid' }
  assert.deepEqual(await appearance(letter), ambiguous)
  const word = page.locator('em > span > span')
  assert.equal(await word.evaluate(el => getComputedStyle(el).textDecorationLine), 'none')
  await letter.hover()
  const card = page.locator('[popover]')
  for (const text of ['Verb','/juːz/','use a tool','Noun','/juːs/','a good use']) {
    await card.getByText(text, {exact:true}).waitFor()
  }
  assert.equal(await word.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(220, 238, 255)')
  assert.deepEqual(await appearance(letter), ambiguous)
  if (process.env.FOCUS_PREVIEW)
    await page.screenshot({path:process.env.FOCUS_PREVIEW,clip:{x:30,y:45,width:480,height:310}})
  await page.locator('b').hover()
  await card.getByText('the close of trading').waitFor()
  await card.getByText('close friends').waitFor()
  await card.getByText('close the door').waitFor()
  await page.locator('a').hover()
  await card.getByText('/haʊz/', {exact:true}).waitFor()
  await page.mouse.move(10,10)
  await card.waitFor({state:'hidden'})
  await letter.evaluate(el => getSelection().selectAllChildren(el))
  await page.getByRole('button', {name:'Add Full IPA'}).click()
  await page.getByText('juːs', {exact:true}).first().waitFor()
  assert.equal(await letter.count(),0)
  assert.deepEqual(await word.evaluate(el => {
    const css = getComputedStyle(el)
    return [css.fontFamily, css.textDecorationStyle, css.textDecorationThickness]
  }), ['Georgia', 'dotted', '1px'])
  await page.locator('em').hover()
  await card.getByText('use a tool').waitFor()
  await popup.locator('#remove').click()
  await page.waitForFunction(html=>document.body.innerHTML===html, original)
})

async function offlineFocusFixture(t, body) {
  const dir = process.cwd() + '/dist'
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true,
    args: ['--enable-unsafe-extension-debugging', '--disable-extensions-except=' + dir, '--load-extension=' + dir],
  })
  t.after(() => context.close())
  context.setDefaultTimeout(4500)
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker')
  const page = context.pages()[0]
  await page.route('https://example.org/', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><meta charset=utf-8>
      <style>body{margin:220px 64px 0;font:28px/1.6 Georgia;color:#142c34;background:#fafaf8}</style>
      ${body}`,
  }))
  await page.goto('https://example.org/')
  await activateToolbar(page, worker)
  await context.setOffline(true)
  const popup = await context.newPage()
  await popup.goto(await worker.evaluate(() => chrome.action.getPopup({})))
  await page.bringToFront()
  return { page, popup }
}

test('page actions reach an article written into a same-origin frame offline', async t => {
  const { page, popup } = await offlineFocusFixture(t, `
    <iframe id="story" sandbox="allow-same-origin allow-scripts allow-forms"
      style="width:520px;height:320px"></iframe>
    <script>
      const doc = document.querySelector('#story').contentDocument
      doc.open()
      doc.write('<!doctype html><body-text style="display:block;margin-top:600px">The <a href="#music">design</a> of music.</body-text><div style="height:600px"></div>')
      doc.close()
    </script>
    <iframe hidden srcdoc="<p>design</p>"></iframe>
    <iframe aria-hidden="true" srcdoc="<p>design</p>"></iframe>
    <iframe sandbox srcdoc="<p>design</p>"></iframe>`)
  const story = page.frameLocator('#story')
  const body = story.locator('body')
  const original = await body.innerHTML()
  await body.evaluate(() => {
    window.link = document.querySelector('a')
    window.spelling = link.firstChild
    scrollTo(0, 490)
  })
  const open = () => popup.getByRole('button', { name: 'Sound Focus' }).click()
  const apply = async () => {
    await popup.getByRole('button', { name: 'Apply' }).click()
    await popup.getByText('IPA applied to this page.').waitFor()
  }
  await open()
  await popup.getByLabel('Full IPA').uncheck()
  await popup.getByLabel('S and Z', { exact: true }).check()
  await popup.getByLabel('Exceptions only for S and Z').check()
  await apply()
  const article = story.locator('body-text')
  assert.equal(await article.innerText(), 'The dezign of muzic.')
  assert.equal(await body.evaluate(() => scrollY), 490)
  for (const selector of ['iframe[hidden]', 'iframe[aria-hidden]', 'iframe[sandbox=""]'])
    assert.equal(await page.frameLocator(selector).locator('p').innerHTML(), 'design')
  const mark = article.getByText('z', { exact: true }).last()
  await mark.hover()
  await story.getByRole('button', { name: 'Hear passage' }).waitFor()
  await mark.evaluate(el => getSelection().selectAllChildren(el))
  await story.getByRole('button', { name: 'Add Full IPA' }).click()
  await article.getByText('ˈmjuːzɪk', { exact: true }).waitFor()
  assert.equal(await article.innerText(), 'The dezign of ˈmjuːzɪk.')
  await open()
  await popup.getByLabel('Full IPA').check()
  await apply()
  assert.equal(await article.innerText(), 'ðə dɪˈzaɪn ʌv ˈmjuːzɪk.')
  await popup.locator('#remove').click()
  await popup.getByText('Original text restored.').waitFor()
  assert.equal(await body.innerHTML(), original)
  assert.ok(await body.evaluate(() =>
    document.querySelector('a') === window.link && link.firstChild === window.spelling))

  await popup.locator('#add').click()
  await popup.getByText('IPA applied to this page.').waitFor()
  await page.locator('#story').evaluate(el => el.remove())
  await popup.locator('#remove').click()
  await popup.getByText('No IPA to remove.').waitFor()
})

test('a frame added later accepts selections without changing the outer page', async t => {
  const { page, popup } = await offlineFocusFixture(t, '<p>design</p>')
  await popup.locator('#add').click()
  await popup.getByText('IPA applied to this page.').waitFor()
  await page.evaluate(() => {
    const frame = document.createElement('iframe')
    document.body.append(frame)
    const doc = frame.contentDocument
    doc.open()
    doc.write('<!doctype html><p>design</p>')
    doc.close()
  })
  const story = page.frameLocator('iframe')
  const select = async () => {
    await story.locator('p').evaluate(el => {
      window.focus()
      getSelection().selectAllChildren(el)
    })
  }
  assert.equal(await story.locator('p').innerHTML(), 'design')
  await select()
  await story.getByRole('button', { name: 'Add Full IPA' }).click()
  await story.getByText('dɪˈzaɪn', { exact: true }).waitFor()
  await select()
  await popup.evaluate(async () => {
    const [tab] = await chrome.tabs.query({active:true, currentWindow:true})
    await chrome.tabs.sendMessage(tab.id, 'toggle-frame', {frameId:0})
  })
  assert.equal(await story.locator('p').innerHTML(), 'design')
  assert.equal(await page.locator('p').innerText(), 'dɪˈzaɪn')
  await popup.locator('#remove').click()
  await popup.getByText('Original text restored.').waitFor()
  assert.equal(await page.locator('p').innerHTML(), 'design')
})

test('the hover card stays open from the word to either audio button', async t => {
  const { page, popup } = await offlineFocusFixture(t,
    '<p style="position:fixed;top:0">The design works.</p><p style="margin-top:400px">They built a new system.</p>')
  await popup.locator('#add').click()
  await popup.getByText('IPA applied to this page.').waitFor()
  const card = page.locator('[popover]')
  for (const [ipa, spelling, above, button] of [
    ['dɪˈzaɪn', 'design', false, 'Hear passage'],
    ['ˈsɪstəm', 'system', true, 'Hear word'],
  ]) {
    const word = page.locator('p').getByText(ipa, { exact: true })
    await word.hover()
    const r = await word.boundingBox()
    const box = await card.locator('div').first().boundingBox()
    const edge = above ? r.y : r.y + r.height
    const gap = above ? edge - (box.y + box.height) : box.y - edge
    assert.ok(gap >= 0 && gap <= 3, `Unexpected hover gap of ${gap}px`)

    // Pause between the highlight and the visible card past the dismissal delay.
    await page.mouse.move(r.x + r.width / 2, edge + (above ? -1 : 1))
    await page.waitForTimeout(450)
    assert.ok(await card.isVisible())
    await card.getByRole('button', { name: button }).hover()
    assert.equal(await card.locator('strong').innerText(), spelling)
  }

  // The diagonal path from "a" to Hear word clips the edge of "built".
  await page.locator('p').getByText('ə', { exact: true }).hover()
  const hear = await card.getByRole('button', { name: 'Hear word' }).boundingBox()
  await page.mouse.move(hear.x + hear.width / 2, hear.y + hear.height / 2, { steps: 16 })
  assert.equal(await card.locator('strong').innerText(), 'a')
})

test('U sounds shares both pairs and partial choices between menus offline', async t => {
  const { page, popup } = await offlineFocusFixture(t,
    '<p>Cut, <em>cute</em>. Pull, pool! <b>New</b> about.</p>')
  await popup.setViewportSize({ width: 332, height: 578 })
  const original = await page.locator('body').innerHTML()
  const button = (target, name) => target.getByRole('button', { name, exact: true })
  const box = (target, name) => target.getByRole('checkbox', { name, exact: true })
  const select = async () => {
    await page.locator('p').evaluate(el => getSelection().selectAllChildren(el))
    await button(page, 'Hear').waitFor()
  }
  const restore = async () => {
    await popup.locator('#remove').click()
    await page.waitForFunction(html => document.body.innerHTML === html, original)
  }
  const pairs = ['Cut / Cute', 'Pull / Pool']
  await button(popup, 'Sound Focus').click()
  for (const mode of ['Full IPA', 'Vowels']) {
    await box(popup, mode).check()
    for (const name of ['U sounds', ...pairs]) {
      assert.ok(await box(popup, name).isDisabled())
      assert.ok(await box(popup, name).isChecked())
    }
    await box(popup, mode).uncheck()
  }
  await box(popup, 'U sounds').check()
  for (const name of pairs) assert.ok(await box(popup, name).isChecked())
  await box(popup, 'U sounds').uncheck()
  assert.ok(await button(popup, 'Apply').isDisabled())
  await box(popup, 'Pull / Pool').check()
  await button(popup, 'Apply').click()
  await popup.getByText('IPA applied to this page.').waitFor()
  assert.equal(await popup.locator('#mode').innerText(), 'Pull / Pool')
  assert.equal(await page.locator('p').innerText(), 'Cut, cute. Pʊll, puːl! Nuː about.')
  const vowel = page.locator('b').getByText('uː', { exact: true })
  assert.deepEqual(await vowel.evaluate(el => [
    getComputedStyle(el).backgroundColor, getComputedStyle(el.parentElement).textDecorationStyle,
  ]), ['rgb(168, 217, 255)', 'dotted'])
  await vowel.hover()
  await page.locator('[popover]').getByText('Practice /nuː/').waitFor()
  await page.locator('[popover]').getByText('Also listed /njuː/').waitFor()
  await page.mouse.move(5, 5)
  await restore()

  await select()
  await button(page, 'Add Pull / Pool').waitFor()
  await button(page, 'Sound Focus').click()
  assert.ok(await box(page, 'U sounds').evaluate(el => el.indeterminate))
  assert.ok(await box(page, 'Pull / Pool').isChecked())
  await box(page, 'Cut / Cute').check()
  assert.ok(await box(page, 'U sounds').isChecked())
  await box(page, 'Pull / Pool').uncheck()
  await button(page, 'Apply').click()
  await page.locator('em').getByText('juː', { exact: true }).waitFor()
  assert.equal(await page.locator('p').innerText(), 'Cʌt, cjuːt. Pull, pool! New about.')
  assert.equal(await page.locator('b span').count(), 0)
  await restore()

  await button(popup, 'Sound Focus').click()
  assert.ok(await box(popup, 'Cut / Cute').isChecked())
  assert.ok(!await box(popup, 'Pull / Pool').isChecked())
  await box(popup, 'U sounds').click()
  await button(popup, 'Apply').click()
  await popup.getByText('IPA applied to this page.').waitFor()
  assert.equal(await popup.locator('#mode').innerText(), 'U sounds')
  assert.equal(await page.locator('p').innerText(), 'Cʌt, cjuːt. Pʊll, puːl! Nuː about.')
  await restore()
  await select()
  await button(page, 'Add U sounds').waitFor()
})

test('reviewed weak forms retain dotted underlines and every reading offline', async t => {
  const { page, popup } = await offlineFocusFixture(t,
    '<p>I <i>can</i> go <em>to</em> <b>the</b> pool <u>for</u> a swim.</p>')
  const original = await page.locator('body').innerHTML()
  const apply = async (mode, previous) => {
    await popup.getByRole('button', { name: 'Sound Focus' }).click()
    await popup.getByLabel(previous, { exact: true }).uncheck()
    await popup.getByLabel(mode, { exact: true }).check()
    await popup.getByRole('button', { name: 'Apply' }).click()
    await popup.getByText('IPA applied to this page.').waitFor()
  }
  const dotted = async tag => {
    const word = page.locator(tag + ' > span > span')
    assert.deepEqual(await word.evaluate(el => {
      const css = getComputedStyle(el)
      return [css.textDecorationLine, css.textDecorationStyle]
    }), ['underline', 'dotted'])
  }
  const hover = async (tag, texts) => {
    await page.locator(tag).hover()
    for (const text of texts)
      await page.locator('[popover]').getByText(text).waitFor()
    await page.mouse.move(5, 5)
    await page.locator('[popover]').waitFor({ state: 'hidden' })
  }
  await apply('U sounds', 'Full IPA')
  assert.equal(await page.locator('p').innerText(), 'I can go to the puːl for a swim.')
  assert.equal(await page.locator('p span span span').count(), 1)
  await apply('Schwas', 'U sounds')
  assert.equal(await page.locator('p').innerText(), 'I cən go tə thə pool fɚ ə swim.')
  for (const tag of ['i', 'em', 'b', 'u']) {
    await dotted(tag)
    const mark = page.locator(tag + ' span span span')
    assert.deepEqual(await mark.evaluate(el => {
      const css = getComputedStyle(el)
      return [css.backgroundColor, css.fontWeight]
    }), ['rgb(168, 217, 255)', tag === 'b' ? '700' : '400'])
  }
  const to = ['Weak', '/tə/', 'go to the pool', 'Strong', '/tuː/', 'Also listed /tɪ/']
  await hover('em', to)
  await hover('b', ['/ðə/', '/ði/', 'Also listed /ðʌ/'])
  await hover('u', ['/fɚ/', '/fɔr/', 'Also listed /frɚ/'])
  await page.locator('i').evaluate(el => getSelection().selectAllChildren(el))
  await page.getByRole('button', { name: 'Add Full IPA' }).click()
  await page.locator('i').getByText('kən', { exact: true }).waitFor()
  await dotted('i')
  await hover('i', ['Weak', '/kən/', 'Strong', '/kæn/'])
  await apply('Full IPA', 'Schwas')
  assert.equal(await page.locator('p').innerText(), 'aɪ kən ɡoʊ tə ðə puːl fɚ ə swɪm.')
  await dotted('em')
  await hover('em', to)
  await popup.locator('#remove').click()
  await page.waitForFunction(html => document.body.innerHTML === html, original)
})

test('practice readings and comparisons retain all alternatives offline', async t => {
  const { page, popup } = await offlineFocusFixture(t,
    '<p><em>Good</em> <b>tissue</b>, today. <i>New</i> <strong>transfer</strong>! <u>Boogie</u>.</p>')
  const original = await page.locator('body').innerHTML()
  const hover = async (tag, texts) => {
    await page.locator(tag).hover()
    for (const text of texts) await page.locator('[popover]').getByText(text).waitFor()
    await page.mouse.move(5, 5)
    await page.locator('[popover]').waitFor({ state: 'hidden' })
  }
  await popup.getByRole('button', { name: 'Sound Focus' }).click()
  await popup.getByLabel('Full IPA').uncheck()
  await popup.getByLabel('U sounds', { exact: true }).check()
  await popup.getByRole('button', { name: 'Apply' }).click()
  await popup.getByText('IPA applied to this page.').waitFor()
  assert.equal(await page.locator('p').innerText(), 'Gʊd tissuː, today. Nuː transfer! Boogie.')
  assert.deepEqual(await page.locator('u').getByText('oo', { exact: true }).evaluate(el => {
    const css = getComputedStyle(el)
    return [css.backgroundColor, css.textDecorationLine, css.textDecorationStyle]
  }), ['rgb(168, 217, 255)', 'underline', 'solid'])
  assert.deepEqual(await page.locator('em > span > span').evaluate(el => [
    getComputedStyle(el).textDecorationStyle, getComputedStyle(el.firstElementChild).backgroundColor,
  ]), ['dotted', 'rgb(168, 217, 255)'])
  await hover('em', ['Practice /ɡʊd/', 'Also listed /ɡɪd/'])
  await hover('i', ['Practice /nuː/', 'Also listed /njuː/'])
  await hover('u', ['Compare /ʊ/ as in pull with /uː/ as in pool.'])
  await page.locator('b').evaluate(el => getSelection().selectAllChildren(el))
  await page.getByRole('button', { name: 'Add Full IPA' }).click()
  await page.locator('b').getByText('ˈtɪʃuː', { exact: true }).waitFor()
  await hover('b', ['Practice /ˈtɪʃuː/', 'Also listed /ˈtɪsˌjuː/'])
  await popup.getByRole('button', { name: 'Sound Focus' }).click()
  await popup.getByLabel('Full IPA').check()
  await popup.getByRole('button', { name: 'Apply' }).click()
  await popup.getByText('IPA applied to this page.').waitFor()
  assert.equal(await page.locator('p').innerText(), 'ɡʊd ˈtɪʃuː, təˈdeɪ. nuː trænsˈfɝ! ˈbuːɡi.')
  await hover('i', ['Practice /nuː/', 'Also listed /njuː/'])
  await hover('strong', [/^Noun$/, 'a bank transfer', /^Verb$/, 'transfer the money',
    'The verb can also start with a stressed syllable.'])
  await popup.locator('#remove').click()
  await page.waitForFunction(html => document.body.innerHTML === html, original)
})

test('dictionary-wide cues and reviewed cards work offline with and without explanations', async t => {
  const { page, popup } = await offlineFocusFixture(t, `
      <p>I <em>read</em> <b>with</b> <i>either</i> teacher.</p>
      <p>A <u>vase</u>, an <strong>associate</strong> and a <small>record</small>.</p>`)
  const original = await page.locator('body').innerHTML()
  await popup.getByRole('button', {name:'Sound Focus'}).click()
  await popup.getByLabel('Full IPA').uncheck()
  for (const name of ['Vowels', 'Voiced and unvoiced TH', 'S and Z'])
    await popup.getByLabel(name, {exact:true}).check()
  await popup.getByRole('button', {name:'Apply'}).click()
  await popup.getByText('IPA applied to this page.').waitFor()
  const card = page.locator('[popover]')
  const mark = (tag, text) => page.locator('p ' + tag).getByText(text, {exact:true})
  for (const [tag, letter] of [['em','ea'],['b','th'],['i','ei'],['u','s']]) {
    const style = await mark(tag, letter).evaluate(el => {
      const css = getComputedStyle(el)
      return [css.backgroundColor, css.textDecorationLine, css.textDecorationStyle]
    })
    assert.deepEqual(style, ['rgb(168, 217, 255)', 'underline', 'solid'], tag)
  }
  await mark('em', 'ea').hover()
  for (const text of ['I read it yesterday', 'I read every day', '/rɛd/', '/riːd/'])
    await card.getByText(text, {exact:true}).waitFor()
  await mark('b', 'th').hover()
  await card.getByText('come with me').waitFor()
  await card.getByText(/voiced.*voiceless/).waitFor()
  await mark('i', 'ei').hover()
  await card.getByText('either choice').waitFor()
  if (process.env.VARIANT_PREVIEW) await page.screenshot({path:process.env.VARIANT_PREVIEW})
  await page.locator('p strong').hover()
  for (const text of ['a business associate', 'associate colors with sounds'])
    await card.getByText(text, {exact:true}).waitFor()
  const index = JSON.parse(readFileSync('dist/lexicon.json'))
  for (const [tag, word] of [['strong','associate'],['small','record'],['u','vase']]) {
    await page.locator('p ' + tag).hover()
    await card.getByText(word, {exact:true}).first().waitFor()
    const content = await card.locator('div').first().innerText()
    for (const ipa of index[word]) assert.ok(content.includes('/'+ipa+'/'), word)
    assert.ok(!content.includes('either choice'))
    if (word !== 'associate') assert.equal(await card.getByText('Verb', {exact:true}).count(), 0)
  }
  await page.mouse.move(5, 5)
  await card.waitFor({state:'hidden'})
  await mark('em', 'ea').evaluate(el => getSelection().selectAllChildren(el))
  await page.getByRole('button', {name:'Add Full IPA'}).click()
  await page.locator('p em').getByText('rɛd', {exact:true}).waitFor()
  await page.locator('p em').hover()
  await card.getByText('I read every day').waitFor()
  await popup.locator('#remove').click()
  await page.waitForFunction(html => document.body.innerHTML === html, original)
})
