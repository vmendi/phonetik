// Generate the packaged icon sizes with the same browser used for tests.
import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chromium' })
try {
  const page = await browser.newPage()
  for (const size of [16, 32, 48, 128]) {
    await page.setViewportSize({ width: size, height: size })
    await page.setContent(`<style>*{margin:0}</style>
    <svg width="${size}" height="${size}" viewBox="0 0 128 128">
      <rect width="128" height="128" rx="29" fill="#112f39"/>
      <path d="M30 85 L43 42" fill="none" stroke="#7decc8" stroke-width="8" stroke-linecap="round" transform="translate(-18 0)"/>
      <path d="M87 85 L100 42" stroke="#7decc8" stroke-width="8" stroke-linecap="round" transform="translate(15 0)"/>
      <path d="M42 64 H86 C86 47 77 36 63 36 C54 36 48 40 44 45 M86 64 C86 81 78 92 64 92 C50 92 42 81 42 64" stroke="#fff" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="10"/>
    </svg>`)
    await page.screenshot({
      path: 'public/icon' + size + '.png',
      omitBackground: true,
    })
  }
} finally {
  await browser.close()
}
