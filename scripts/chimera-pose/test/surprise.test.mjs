import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { offspring } from '../out/page/lineage.js'

const file = new URL('../out/chimera-pose.html', import.meta.url).href
const mobile = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }

// Observe the click in the same task, before either a paint or the worker's
// response. A very slow renderer must not make the skip test miss the spin.
function draw(page, seed, skip = false) {
  return page.evaluate(({ seed, skip }) => {
    const button = document.getElementById('surprise')
    const overlay = document.getElementById('roulette')
    const original = Math.random
    try {
      Math.random = () => (seed - 100000 + .5) / 900000
      button.click()
      const start = {
        state: structuredClone(monster.state),
        hidden: overlay.hidden,
        wheel: !!overlay.querySelector('.wheel'),
        idle: monster.idle()
      }
      if (skip) {
        Math.random = () => .99 // A second draw would produce a different child.
        button.click()
      }
      return { start, hidden: overlay.hidden, state: monster.state }
    } finally {
      Math.random = original
    }
  }, { seed, skip })
}

test('mobile おまかせ · one seeded draw, a skippable spin and one undo', { timeout: 60000 }, async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const errors = []
    const page = await browser.newPage({ ...mobile, reducedMotion: 'no-preference' })
    page.on('pageerror', e => errors.push(e.message))
    const idle = () => page.waitForFunction(() => window.monster?.result && monster.idle())
    const state = () => page.evaluate(() => monster.state)
    const tap = async selector => { await page.locator(selector).tap(); await idle() }
    await page.goto(file)
    await idle()
    const griffin = await state()
    assert.deepEqual([griffin.w.face, griffin.w.base, griffin.w.wings], ['bird', 'paws', 'bird'])
    assert.equal(await page.locator('#roulette').isHidden(), true)

    const seed = 345678
    const expected = offspring(griffin, seed % 9, seed)
    const spin = await draw(page, seed)
    assert.equal(spin.start.hidden, false)
    assert.equal(spin.start.wheel, true)
    assert.equal(spin.start.idle, false)
    assert.deepEqual(spin.start.state, expected)
    // Check the first idle frame itself, not a later poll after the spin.
    const done = await page.waitForFunction(() => monster.idle() && ({
      hidden: document.getElementById('roulette').hidden, state: monster.state
    }))
    assert.deepEqual(await done.jsonValue(), { hidden: true, state: expected })
    await tap('#undo')
    assert.deepEqual(await state(), griffin)
    assert.equal(await page.locator('#undo').isDisabled(), true)

    await tap('#t-parts')
    await tap('[data-lock="face"]')
    const pinned = await state()
    assert.ok(pinned.w.locks.includes('face'))
    const skipped = await draw(page, seed, true)
    assert.equal(skipped.start.hidden, false)
    assert.equal(skipped.hidden, true)
    assert.deepEqual(skipped.start.state, offspring(pinned, seed % 9, seed))
    assert.deepEqual(skipped.state, skipped.start.state)
    await idle()
    assert.deepEqual(await state(), skipped.state)
    assert.equal(skipped.state.w.face, pinned.w.face)
    assert.ok(skipped.state.w.locks.includes('face'))
    await tap('#undo')
    assert.deepEqual(await state(), pinned)
    await page.close()

    const reduced = await browser.newPage({ ...mobile, reducedMotion: 'reduce' })
    reduced.on('pageerror', e => errors.push(e.message))
    await reduced.goto(file)
    await reduced.waitForFunction(() => window.monster?.result && monster.idle())
    const instant = await draw(reduced, seed)
    assert.equal(instant.start.hidden, true)
    assert.deepEqual(instant.start.state, expected)
    await reduced.waitForFunction(() => monster.idle())
    assert.equal(await reduced.locator('#roulette').isHidden(), true)
    assert.deepEqual(await reduced.evaluate(() => monster.state), expected)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})
