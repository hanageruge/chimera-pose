import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { SPECIES } from '../out/page/lineage.js'
import { animals } from '../out/page/fauna.js'
import { QUADS } from '../out/page/quad-layout.js'
import { W } from '../page/words.js'

for (const file of ['index.html', 'en.html']) test('LP links to editable presets and ships no film by default — '+file, () => {
  const base = new URL('../out/site/lp/',import.meta.url)
  const html = readFileSync(new URL(file,base),'utf8')
  assert.doesNotMatch(html,/「•」|dot after a body part/)
  assert.match(html,/標準と違う部位だけ表示.*標準に戻す/)
  const links = [...html.matchAll(/data-id="([a-z]+)" href="\.\.\/#m=([\w-]+)"/g)]
  const quads = [...html.matchAll(/data-quad="([a-z]+)" href="\.\.\/#m=([\w-]+)"/g)]
  assert.deepEqual(quads.map(m=>m[1]).sort(),Object.keys(QUADS).sort())
  for (const [,id,value] of quads) assert.deepEqual(JSON.parse(Buffer.from(value,'base64url')), QUADS[id])
  const fauna = [...html.matchAll(/data-fauna="([a-z]+)" href="\.\.\/#m=([\w-]+)"/g)]
  assert.deepEqual(fauna.map(m=>m[1]).sort(),Object.keys(animals).sort())
  for (const [,id,value] of fauna) assert.deepEqual(JSON.parse(Buffer.from(value,'base64url')),animals[id])
  assert.equal(links.length,14)
  assert.deepEqual(links.map(m=>m[1]).sort(), Object.keys(SPECIES).sort())
  for (const [,id,value] of links) {
    assert.ok(value.length <= 6000)
    assert.deepEqual(JSON.parse(Buffer.from(value,'base64url')), {...SPECIES[id],k:'hide'})
    if (file === 'index.html') assert.ok(html.includes(W.races[id]))
  }
  for(const [,file] of html.matchAll(/src="([^"]+)"/g)){
    assert.ok(!file.includes('://'))
    assert.ok(existsSync(new URL(file,base)),file)
  }
  assert.equal(html.includes('trailer.mp4'),existsSync(new URL('trailer.mp4',base)))
  assert.doesNotMatch(html,/\/Users\/|\/Volumes\/|localhost|127\.0\.0\.1/)
})
