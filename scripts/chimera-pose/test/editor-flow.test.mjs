import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const file = new URL('../out/chimera-pose.html', import.meta.url).href

test('mobile editor · compare a batch, pin a part, change material and return to the pose', { timeout: 120000 }, async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']})
  try {
    const page = await browser.newPage({viewport:{width:390,height:659},hasTouch:true,isMobile:true})
    const errors = []
    page.on('pageerror', e=>errors.push(e.message))
    const idle = () => page.waitForFunction(()=>window.monster?.result && monster.idle())
    const tap = async selector => { await page.locator(selector).tap(); await idle() }
    const state = () => page.evaluate(()=>monster.state)
    await page.goto(file)
    await idle()
    assert.deepEqual(await page.locator('.mixTools button').evaluateAll(bs=>bs.map(b=>b.id)),['mixAll'])
    assert.equal(await page.getByRole('tab').count(),5)
    const initial = await state()
    const bounds = await page.locator('#view').boundingBox()
    await tap('#expand')
    assert.ok((await page.locator('#view').boundingBox()).height>bounds.height)
    await tap('#expand')
    assert.deepEqual(await state(),initial)

    await tap('#mixAll')
    await page.waitForSelector('#shuffle:enabled')
    const tiles = page.locator('#offspring button:enabled')
    const names = await tiles.allTextContents()
    assert.equal(new Set(names).size,9)
    await tap('#offspring button:first-child')
    const a = await state()
    await tap('#reviewMix')
    assert.deepEqual(await tiles.allTextContents(),names)
    assert.equal(await tiles.first().getAttribute('aria-pressed'),'true')
    await tap('#offspring button:nth-child(2)')
    const b = await state()
    assert.notDeepEqual([a.w.face,a.w.base],[b.w.face,b.w.base])
    await tap('#t-parts')
    await tap('[data-lock="face"]')
    assert.equal(await page.locator('#reviewMix').isVisible(),false)
    await tap('#mixPinned')
    await page.waitForSelector('#offspring button:enabled')
    await tap('#offspring button:first-child')
    assert.equal((await state()).w.face,b.w.face)
    await tap('#t-coat')
    await tap('[data-nature="crystal"]')
    assert.equal((await state()).w.nature,'crystal')
    await tap('#t-pose')
    await tap('[data-quad-pose="1"]')
    const posed = await state()
    await tap('#t-save')
    assert.ok(await page.locator('#pngClear').isVisible())
    await tap('#t-parts')
    assert.deepEqual(await state(),posed)
    assert.equal(await page.locator('#pick-face').isDisabled(),true)
    assert.deepEqual(errors,[])
  } finally {
    await browser.close()
  }
})
