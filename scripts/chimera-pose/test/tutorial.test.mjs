import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const editor = new URL('../out/chimera-pose.html', import.meta.url).href

test('guide can be skipped or followed without changing the creature or its shared link', {timeout:120000}, async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']})
  try {
    const page = await browser.newPage({viewport:{width:390,height:744},hasTouch:true,isMobile:true})
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const tap = id => page.locator('#' + id).tap()
    const idle = () => page.waitForFunction(() => window.monster?.result && monster.idle())
    const state = () => page.evaluate(() => monster.state)
    const step = () => page.locator('#tourStep').innerText()
    await page.goto(editor + '?tutorial=1&lang=en')
    await idle()
    assert.equal(await step(), '1 / 5')
    assert.equal(await page.locator('#tour').getAttribute('lang'), 'en')
    const before = await state()
    await page.locator('#tourSpot').waitFor()
    await tap('tourLanguage')
    assert.equal(await page.locator('#tourNext').innerText(), '次へ')
    await tap('tourNext')
    assert.equal(await step(), '2 / 5')
    await tap('pair-face')
    assert.ok(await page.locator('#tourPairTip').isVisible())
    await tap('closePair')
    await tap('tourBack')
    assert.equal(await step(), '1 / 5')
    for (let i=2; i<=5; i++) {
      await tap('tourNext')
      assert.equal(await step(), i + ' / 5')
      // Check hit-testing too: the sticky parts heading can cover a scrolled control.
      const target = ['pair-face','pick-wings','quadPoses','png'][i - 2]
      await page.waitForFunction(id => {
        const spot = document.getElementById('tourSpot').getBoundingClientRect()
        const box = document.getElementById(id).getBoundingClientRect()
        return spot.top <= box.top && spot.bottom >= box.bottom && spot.left <= box.left && spot.right >= box.right
      }, target)
      assert.ok(await page.locator('#'+target).evaluate(el => {
        const box = el.getBoundingClientRect()
        const card = document.getElementById('tour').getBoundingClientRect()
        const separate = card.bottom <= box.top || card.top >= box.bottom || card.right <= box.left || card.left >= box.right
        return separate && el.contains(document.elementFromPoint(box.left + 16, box.top + 16))
      }), target)
    }
    await tap('tourNext')
    assert.ok(await page.locator('#tour').isHidden())
    assert.deepEqual(await state(), before)
    const link = new URL(await page.locator('#link').inputValue())
    assert.ok(link.hash.startsWith('#m='))
    assert.ok(!link.searchParams.has('tutorial'))
    link.searchParams.set('tutorial','1')
    await page.goto(link.href)
    await idle()
    assert.ok(await page.locator('#tour').isHidden())
    assert.deepEqual(await state(), before)
    await tap('tourStart')
    await tap('t-pose')
    assert.equal(await step(), '4 / 5')
    await tap('tourEnd')
    assert.ok(await page.locator('#tour').isHidden())
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
})
