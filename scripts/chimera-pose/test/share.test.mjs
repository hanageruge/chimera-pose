import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const editor = new URL('../out/chimera-pose.html?lang=en&private=ignore#shark', import.meta.url).href

test('PNG captions stay editable in both languages and never copy the editor URL', {timeout: 120000}, async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']})
  try {
    const page = await browser.newPage({viewport:{width:390,height:700},hasTouch:true,isMobile:true})
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.addInitScript(() => {
      window.calls = []
      window.open = (href, target, features) => calls.push({href, target, features})
      Object.defineProperties(navigator, {
        clipboard: {value:{writeText: async value => { calls.push({copy:value}) }}},
        canShare: {value: p => p.files?.length === 1 && (!window.fileOnly || !p.text)},
        share: {value: async ({files:[f],text}) => { calls.push({name:f.name, type:f.type, bytes:f.size, text}) }}
      })
    })
    await page.goto(editor)
    await page.waitForFunction(() => window.monster?.result && monster.idle())
    const tap = id => page.locator('#' + id).tap()
    const last = () => page.evaluate(() => window.calls.at(-1))
    const caption = page.locator('#shotText')
    await tap('t-save')
    for (const mode of ['png','pngClear','depth','edge']) {
      await tap(mode)
      await page.locator('#shot').waitFor()
      const message = await caption.inputValue()
      assert.match(message, /#KaradaPose #ChimeraPose\nhttps:\/\/hanageruge.com\/en\/works\/chimera-pose$/)
      assert.doesNotMatch(message, /private|#m=|file:/)
      if (mode === 'png') {
        assert.deepEqual(await page.evaluate(() => window.calls), [])
        const custom = 'My dragon & my cat?\n#game + 猫'
        await caption.fill(custom)
        await tap('shotJa')
        assert.equal(await caption.inputValue(), 'Chimera Poseで怪物を作りました。\n#KaradaPose #ChimeraPose\nhttps://hanageruge.com/works/chimera-pose')
        await tap('shotEn')
        assert.equal(await caption.inputValue(), custom)
        await tap('shotCopy')
        assert.deepEqual(await last(), {copy:custom})
        await tap('shotX')
        const {href, target, features} = await last()
        const url = new URL(href)
        assert.equal(url.origin + url.pathname, 'https://x.com/intent/tweet')
        assert.deepEqual([...url.searchParams], [['text',custom]])
        assert.equal(target,'_blank')
        assert.equal(features,'noopener,noreferrer')
      }
      assert.equal(await page.locator('#shotDown').evaluate(a => a.href.startsWith('blob:')),true)
      await tap('shotShare')
      const shared = await last()
      assert.equal(shared.type,'image/png')
      assert.ok(shared.bytes > 1000)
      assert.equal(shared.name, await page.getAttribute('#shotDown', 'download'))
      assert.equal(shared.text, await caption.inputValue())
      if (mode === 'edge') {
        await page.evaluate(() => { window.fileOnly = true })
        await tap('shotShare')
        assert.equal((await last()).text,undefined)
        await caption.fill('')
        assert.ok(await page.locator('#shotX').isDisabled())
        assert.ok(await page.locator('#shotCopy').isDisabled())
      }
      await tap('shotClose')
      await page.locator('#shot').waitFor({state:'hidden'})
    }
    await tap('copy')
    assert.match((await last()).copy, /#m=[\w-]+$/)
    assert.deepEqual(errors,[])
  } finally { await browser.close() }
})
