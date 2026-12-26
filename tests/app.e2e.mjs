// Uses the built app the way a person does, in the Edge or Chrome that is already on this computer.
// Run with: npm run test:app
import { after, before, describe, it as test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

let server, browser, url
before(async () => {
  server = await preview({ preview: { port: 5210, strictPort: false }, logLevel: 'error' })
  url = server.resolvedUrls.local[0] + 'app/'
  browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : 'chrome', args: ['--use-fake-device-for-media-stream'] })
})
after(async () => { await browser?.close(); await server?.close() })

/** A new phone each time, so tests never share a kitchen. */
async function phone(saved, more = {}) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', ...more }), p = await c.newPage(), errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  if (saved !== undefined) await p.addInitScript((v) => { if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); localStorage.setItem('whats-inside-v1', v) } }, saved)
  await p.addInitScript(() => { window.shift = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.shift += e.value })).observe({ type: 'layout-shift', buffered: true }) })
  await p.goto(url)
  return { p, errors, close: () => c.close() }
}
const kitchen = async (x) => { await x.p.getByRole('button', { name: /See a full kitchen/ }).click(); await x.p.getByRole('heading', { name: 'On your shelf' }).waitFor() }
const open = (x, name) => x.p.locator('.shelf button', { hasText: name }).click()

describe('the app', { concurrency: 2 }, () => {
test('an allergy is shown for the right person, and the shelf does not jump', async () => {
  const x = await phone(); await kitchen(x)
  assert.ok(await x.p.evaluate(() => window.shift) < 0.1, 'layout shift')
  await open(x, 'Toned milk'); await x.p.locator('.answer').getByText('Asha avoids milk').waitFor()
  assert.match(await x.p.locator('.answer').innerText(), /Kabir: nothing on the list is printed/)
  assert.deepEqual(x.errors, []); await x.close()
})
test('it opens and reads a new pack without internet', async () => {
  const x = await phone(undefined, { serviceWorkers: 'allow' })
  const read = async (name) => {
    if (!(await x.p.getByRole('button', { name: /No pack near you/ }).count())) await x.p.getByRole('button', { name: /^Scan/ }).first().click()
    await x.p.getByRole('button', { name: /No pack near you/ }).click(); await x.p.getByRole('button', { name }).last().click()
    await x.p.getByRole('button', { name: 'Show me the answer' }).click({ timeout: 25000 }); await x.p.getByText('only what the pack prints').waitFor()
  }
  await read(/Salted chips/); await x.p.waitForTimeout(1000)
  await x.p.context().setOffline(true); await x.p.goto(url); await x.p.getByRole('button', { name: /^Scan/ }).first().waitFor()
  await read(/Butter biscuits/); assert.deepEqual(x.errors, []); await x.close()
})
test('every demo screen says it is a demo', async () => {
  const x = await phone(); const sign = x.p.locator('.demo-tag'); await sign.getByText('Demo page').waitFor()
  await x.p.getByRole('button', { name: 'Settings' }).click(); assert.ok(await sign.isVisible())
  assert.ok(await x.p.evaluate(() => document.documentElement.scrollHeight <= innerHeight), 'the page itself scrolls'); await x.close()
})
test('the star on the front leads to its note', async () => {
  const x = await phone(); await kitchen(x); await open(x, 'Badam milk mix')
  await x.p.getByRole('button', { name: 'Turn it to the front' }).click(); await x.p.getByRole('button', { name: /Follow the/ }).click()
  await x.p.getByText('Moomeadow is only a brand name and does not represent its true nature.').waitFor()
  await x.p.getByText('This is not an allergy check.').waitFor(); await x.close()
})
test('a picture is really read, and nobody looks checked while it is', async () => {
  const x = await phone(); await kitchen(x)
  await x.p.locator('nav.tabs').getByText('Scan').click(); await x.p.getByRole('button', { name: /No pack near you/ }).click()
  await x.p.locator('.samples button', { hasText: 'Salted chips' }).click()
  await x.p.getByText('Asha, Kabir: not checked yet').waitFor()
  await x.p.getByRole('button', { name: 'Show me the answer' }).click({ timeout: 90000 })
  await x.p.locator('.answer').getByText(/May contain nuts.*Kabir avoids/).waitFor(); assert.deepEqual(x.errors, []); await x.close()
})
test('a photo with no words gives help, never an answer', async () => {
  const x = await phone(); await kitchen(x); await x.p.locator('nav.tabs').getByText('Scan').click()
  const blank = Buffer.from(await x.p.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 800; const g = c.getContext('2d'); g.fillStyle = '#998877'; g.fillRect(0, 0, 600, 800); return c.toDataURL('image/png').split(',')[1] }), 'base64')
  await x.p.locator('.scan input[type=file]').setInputFiles({ name: 'blank.png', mimeType: 'image/png', buffer: blank })
  await x.p.getByRole('alert').getByText(/could not read this photo|print is too small/).waitFor({ timeout: 40000 }); await x.close()
})
test('damaged data is kept, not replaced by an empty kitchen', async () => {
  const x = await phone('{"packs":[{"id"'); await x.p.locator('nav.tabs').getByText('Settings').click()
  await x.p.getByRole('alert').getByText('We could not open what was saved here before').waitFor()
  assert.equal(await x.p.evaluate(() => localStorage.getItem('whats-inside-v1-damaged')), '{"packs":[{"id"'); await x.close()
})
test('search finds an ingredient, and says so when there is none', async () => {
  const x = await phone(); await kitchen(x); await x.p.getByRole('button', { name: /Find a pack on your shelf/ }).click()
  const box = x.p.getByRole('searchbox'); await box.fill('palmolein'); await x.p.getByRole('heading', { name: /packs found/ }).waitFor()
  await box.fill('zzz'); await x.p.getByRole('heading', { name: 'No match for “zzz”' }).waitFor(); await x.close()
})
test('nothing is wider than the screen, from a small phone to a computer', async () => {
  const x = await phone(); await kitchen(x)
  for (const [width, height] of [[320, 640], [390, 844], [820, 1180], [1440, 800]]) for (const to of ['', '../']) {
    await x.p.setViewportSize({ width, height }); await x.p.goto(url + to); await x.p.waitForLoadState('load')
    assert.ok(await x.p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `${to || 'app'} at ${width}`)
  }
  await x.close()
})
const camera = async (x) => { await kitchen(x); await x.p.locator('nav.tabs').getByText('Scan').click(); await x.p.getByRole('button', { name: /Photograph the back/ }).click() }
test('a laptop takes the photo with its own camera, and switches it off after', async () => {
  const x = await phone(undefined, { permissions: ['camera'] }); await x.p.addInitScript(() => { const m = navigator.mediaDevices, f = m.getUserMedia.bind(m); window.tracks = []; m.getUserMedia = async (q) => { const s = await f(q); window.tracks.push(...s.getTracks()); return s } }); await x.p.reload()
  await camera(x); await x.p.getByRole('status').getByText(/Move closer|Looks sharp|Hold still|Too/).waitFor(); await x.p.getByRole('button', { name: 'Take the photo' }).click()
  await x.p.getByText('not checked yet').waitFor()
  assert.ok(await x.p.evaluate(() => window.tracks.length > 0 && window.tracks.every((t) => t.readyState === 'ended')), 'camera still on')
  assert.deepEqual(x.errors, []); await x.close()
})
test('a refused camera still leaves a way to add a photo', async () => {
  const x = await phone(); await x.p.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')) }); await x.p.reload()
  await camera(x); await x.p.getByRole('alert').getByText('The camera is blocked').waitFor()
  const files = x.p.waitForEvent('filechooser'); await x.p.getByRole('dialog').getByRole('button', { name: 'Upload a photo' }).click(); await files; await x.close()
})
test('a star with no note is pointed out, and the pack is never judged', async () => {
  const x = await phone('{"packs":[{"id":"a","name":"Masala noodles","text":"Masala*\\nInstant Noodles®","nut":{},"source":"photo","added":"2026-12-25","checked":true}],"people":[],"eaten":[],"started":true}')
  await open(x, 'Masala noodles'); await x.p.getByRole('heading', { name: 'There is a * on this pack' }).waitFor()
  await x.p.getByRole('button', { name: 'Photograph the note' }).waitFor()
  assert.doesNotMatch(await x.p.locator('main').innerText(), /mislead|fake|lie\b/i); assert.deepEqual(x.errors, []); await x.close()
})
test('a phone offers the camera and an upload, side by side', async () => {
  const x = await phone(undefined, { hasTouch: true, isMobile: true }); await kitchen(x); await x.p.locator('nav.tabs').getByText('Scan').click()
  const kind = async (name) => { const c = x.p.waitForEvent('filechooser'); await x.p.getByRole('button', { name }).click(); return (await c).element().getAttribute('capture') }
  assert.equal(await kind(/Photograph the back/), 'environment'); assert.equal(await kind('Upload a photo'), null)
  await x.close()
})
test('with nobody added, the allergens still come first', async () => {
  const x = await phone('{"packs":[{"id":"a","name":"Milk bar","text":"Ingredients: Sugar, Milk Solids. Contains milk and soy.","nut":{},"mark":"veg","source":"photo","added":"2026-12-25","checked":true}],"people":[],"eaten":[],"started":true}')
  await x.p.locator('.for').getByRole('button', { name: 'Add a person' }).waitFor()
  await open(x, 'Milk bar'); await x.p.locator('.answer').getByText('Contains milk and soy').waitFor(); await x.close()
})
test('"I ate this" chooses nobody, and warns the person who avoids it', async () => {
  const x = await phone(); await kitchen(x); await open(x, 'Badam milk mix'); await x.p.getByRole('button', { name: 'I ate this' }).click()
  const box = x.p.getByRole('dialog'), asha = box.getByRole('button', { name: 'Asha' })
  assert.equal(await asha.getAttribute('aria-pressed'), 'false')
  await box.getByRole('button', { name: 'I ate this much' }).click(); await box.getByRole('alert').getByText('Choose who had it').waitFor(); await asha.click(); await box.getByRole('alert').getByText('Asha avoids milk').waitFor(); await x.close()
})
test('an empty form does not become a pack', async () => {
  const x = await phone(); await x.p.getByRole('button', { name: 'Type it' }).click(); await x.p.getByRole('button', { name: 'Check this pack' }).click()
  await x.p.getByRole('alert').getByText('Add the ingredients first').waitFor(); await x.close()
})
test('on the website the pack turns by itself while scrolling, and by key or swipe', async () => {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const x = await phone(undefined, { reducedMotion }); await x.p.goto(url + '../'); await x.p.waitForLoadState('load')
    const pack = x.p.locator('.star-pack button'), side = async (name) => x.p.waitForFunction((n) => document.querySelector('.star-pack button').ariaLabel.includes(n), name)
    const to = (f) => x.p.evaluate((f) => { const r = document.querySelector('.star-pack button').getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight * f, behavior: 'instant' }) }, f)
    await to(0.7); await x.p.waitForTimeout(400); await to(0.7); await side('front'); await to(0.42); await side('back')
    await pack.focus(); await x.p.keyboard.press('Enter'); await side('front')
    await pack.dispatchEvent('pointerdown', { pointerType: 'touch', clientX: 260 }); await pack.dispatchEvent('pointerup', { pointerType: 'touch', clientX: 120 }); await side('back')
    assert.deepEqual(x.errors, []); await x.close()
  }
})
test('a blurry photo says so, can wait on the shelf, and is read again in its place', async () => {
  const x = await phone(); await kitchen(x); const scan = () => x.p.locator('.scan input[type=file]')
  const picture = async (blur) => ({ name: 'p.png', mimeType: 'image/png', buffer: Buffer.from(await x.p.evaluate(async (blur) => { const i = await createImageBitmap(await (await fetch('/img/b-salted.webp')).blob()), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const k = c.getContext('2d'); k.fillStyle = '#8a7560'; k.fillRect(0, 0, c.width, c.height); if (blur) k.filter = `blur(${blur}px)`; k.drawImage(i, 0, 0); return c.toDataURL('image/png').split(',')[1] }, blur), 'base64') })
  await x.p.locator('nav.tabs').getByText('Scan').click(); await scan().setInputFiles(await picture(9))
  await x.p.getByRole('alert').getByText('too blurry to read').waitFor({ timeout: 60000 }); await x.p.getByText('Nothing is checked for Asha and Kabir yet.').waitFor()
  await x.p.getByRole('button', { name: 'Save it as not read' }).click()
  const wait = x.p.locator('.shelf button', { hasText: 'Not read yet' }); await wait.click()
  assert.doesNotMatch(await x.p.locator('.answer').innerText(), /nothing on the list is printed/i)
  await x.p.getByRole('button', { name: 'Photograph it again' }).click(); await scan().setInputFiles(await picture(0))
  await x.p.getByRole('button', { name: 'Show me the answer' }).click({ timeout: 60000 }); await x.p.locator('.answer').getByText(/May contain nuts/).waitFor()
  assert.deepEqual(await x.p.evaluate(() => { const p = JSON.parse(localStorage.getItem('whats-inside-v1')).packs; return [p.length, p.filter((q) => !q.text.trim()).length] }), [11, 0])
  assert.deepEqual(x.errors, []); await x.close()
})
})
