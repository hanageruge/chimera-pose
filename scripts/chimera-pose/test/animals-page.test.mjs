// Animal parts in the built page: a link brings the same body back, a tap on a horn or the tail selects it, おまかせ
// uses the new seed range. Needs node build-page.mjs first.
import test from 'node:test'
import { parseRecipe, randomRecipe } from '../out/page/make.js'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')

const file = new URL('../out/chimera-pose.html', import.meta.url).href
const recipe = { head: { kind: 'gorilla' }, horns: { kind: 'curled', size: 1.2 }, tail: { length: 1.6 }, hands: { kind: 'claws' }, feet: { kind: 'hoof' } }

test('link round trip, tapping and おまかせ', { timeout: 180000 }, async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } }), errors = []
    page.on('pageerror', e => errors.push(e.message))
    const idle = () => page.waitForFunction('window.monster?.result && window.monster.idle()', null, { timeout: 90000 })
    const state = () => page.evaluate(() => window.monster.state)
    const code = Buffer.from(JSON.stringify({ r: recipe, x: 'man', p: 'pose/stand', o: 1, s: 2, k: 'bones', c: 'stone' })).toString('base64url')
    await page.goto(file + '#m=' + code); await idle()
    assert.equal(await page.title(), 'Chimera Pose')
    assert.equal(await page.textContent('h1'), 'Chimera Pose')
    assert.equal(await page.locator('#species button').count(), 14)
    assert.deepEqual((await state()).r, recipe)
    const link = await page.evaluate(() => { document.querySelector('#look button:nth-child(3)').click(); return 0 }).then(async () => { await idle(); return page.inputValue('#link') })
    const again = await browser.newPage({ viewport: { width: 390, height: 844 } })
    again.on('pageerror', e => errors.push(e.message))
    await again.goto(link); await again.waitForFunction('window.monster?.result && window.monster.idle()', null, { timeout: 90000 })
    assert.deepEqual(await again.evaluate(() => window.monster.state.r), recipe)
    await again.locator('#t-parts').click()
    const label = id => again.locator('[data-part=' + id + '] small').textContent()
    assert.equal(await label('head'), 'ゴリラ')
    assert.equal(await label('hand'), 'かぎ爪')
    assert.equal(await label('foot'), 'ひづめ')
    assert.equal(await label('arms'), '標準')
    assert.doesNotMatch(await again.locator('#parts').innerText(), /•|undefined|object Object/)
    await again.locator('#changesOnly').check()
    const visible = () => again.locator('#parts button:visible').count()
    assert.equal(await visible(), 5)
    await again.locator('[data-part=horns]').click()
    assert.match(await again.locator('#partSummary').textContent(), /巻き角.*大きさ1.2倍/)
    await again.locator('#resetPart').click()
    await again.locator('#back').click()
    assert.equal(await visible(), 4)
    assert.equal(await label('horns'), '標準')
    await again.locator('#undo').click()
    assert.equal(await visible(), 5)
    assert.equal(await label('horns'), '巻き角')
    await again.locator('#t-body').click()
    await again.locator('[data-species=mutant]').click()
    await again.locator('#t-parts').click()
    assert.equal(await label('arms'), '4本')
    assert.equal(await label('forearm'), '左右差あり')
    await again.locator('[data-part=forearm]').click()
    assert.equal(await again.locator('#linked').isChecked(), false)
    assert.match(await again.locator('#partSummary').textContent(), /左の長さ1.49倍.*右の長さ0.89倍/)
    await again.locator('#back').click()
    await again.locator('#t-body').click()
    await again.locator('[data-species=centaur]').click()
    await again.locator('#t-parts').click()
    await again.locator('#changesOnly').uncheck()
    assert.equal(await visible(), 14)
    assert.equal(await again.locator('[data-part=tail]').isVisible(), false)
    await again.locator('#restore').click()
    assert.equal(await visible(), 18)
    assert.equal(await again.locator('#changesOnly').isDisabled(), true)
    await again.close()
    // every animal piece can be picked in 3D
    const parts = await page.evaluate(() => {
      const found = new Set(), stage = document.getElementById('stage')
      for (let x = 0; x < stage.clientWidth; x += 6) for (let y = 0; y < stage.clientHeight; y += 6) { const hit = window.monster.pick(x, y, 8); if (hit) found.add(hit.part) }
      return [...found]
    })
    for (const p of ['head', 'horns', 'tail']) assert.ok(parts.includes(p), p + ' cannot be picked: ' + parts)
    await page.locator('#t-parts').click()
    // the choices at the top are big enough for a finger
    const small = await page.evaluate(() => [...document.querySelectorAll('#animalTabs button, #animalPick button')].filter(b => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44 }).length)
    assert.equal(small, 0)
    // Both ends of the animal-enabled range must keep their recipe, without a visible seed.
    for (const [draw, seed] of [[0,100000],[.9999999,999999]]) {
      await page.evaluate(n => {
        const old = Math.random
        try { Math.random = () => n; document.getElementById('surprise').click() }
        finally { Math.random = old }
      }, draw)
      assert.doesNotMatch(await page.locator('body').innerText(), /番号\s*\d+/)
      await idle()
      assert.deepEqual(parseRecipe((await state()).r), parseRecipe(randomRecipe(seed)))
      assert.equal(await page.locator('#seed').count(), 0)
    }
    for (const selector of ['#stage', '#view', '#disclaimer', '#grip']) {
      const locked = await page.locator(selector).evaluate(el => getComputedStyle(el).userSelect)
      assert.equal(locked, 'none', selector)
    }
    assert.equal(await page.locator('#disclaimer').evaluate(el => el.dispatchEvent(new Event('selectstart',{cancelable:true,bubbles:true}))),false)
    assert.notEqual(await page.locator('#link').evaluate(el => getComputedStyle(el).userSelect),'none')
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
})
