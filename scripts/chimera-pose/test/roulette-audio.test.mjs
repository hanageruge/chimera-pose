import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const file = new URL('../out/chimera-pose.html', import.meta.url).href
const idle = page => page.waitForFunction(() => window.monster?.result && monster.idle())

async function draw(page) {
  const generation = () => page.evaluate(() => monster.state.w.generation)
  const before = await generation()
  await page.locator('#surprise').tap()
  await idle(page)
  assert.equal(await generation(), before + 1)
}

test('roulette · ticks and stop sound, persistent mute and silent fallback', { timeout: 60000 }, async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] })
  try {
    const errors = []
    const mobile = async () => {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' })
      page.on('pageerror', e => errors.push(e.message))
      return page
    }
    const page = await mobile()
    // Observe real Web Audio calls, including any made while loading the page.
    await page.addInitScript(() => {
      window.played = []
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function (...args) {
        start.apply(this, args)
        window.played.push(this.buffer.duration)
      }
    })
    const sound = page.locator('#rouletteSound')
    const played = () => page.evaluate(() => window.played)
    await page.goto(file)
    await idle(page)
    assert.equal(await sound.getAttribute('aria-pressed'), 'true')
    assert.deepEqual(await played(), [])
    await draw(page)
    const sounds = await played()
    assert.ok(sounds.filter(seconds => seconds < .05).length >= 2, 'multiple wheel clicks')
    assert.equal(sounds.filter(seconds => seconds >= .05).length, 1, 'single stop sound')

    await sound.tap()
    assert.equal(await sound.getAttribute('aria-pressed'), 'false')
    await draw(page)
    assert.deepEqual(await played(), sounds)
    await page.reload()
    await idle(page)
    assert.equal(await sound.getAttribute('aria-pressed'), 'false')
    await draw(page)
    assert.deepEqual(await played(), [])
    await page.close()

    // Separate contexts ensure the saved mute preference cannot mask a failure.
    for (const unavailable of ['missing', 'blocked']) {
      const fallback = await mobile()
      await fallback.addInitScript(mode => {
        const context = mode === 'missing' ? undefined : class {
          constructor() { throw new DOMException('Audio blocked', 'NotAllowedError') }
        }
        for (const name of ['AudioContext', 'webkitAudioContext']) {
          Object.defineProperty(window, name, { value: context, configurable: true })
        }
      }, unavailable)
      await fallback.goto(file)
      await idle(fallback)
      await draw(fallback)
      await fallback.close()
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})
