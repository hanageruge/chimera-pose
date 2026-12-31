import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { SPECIES, readWild } from '../out/page/lineage.js'
import { breeds, presetFusion, signature, coreCount } from '../out/page/fusion.js'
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

// Decode the URLs from the actual generated markup, including the hidden
// alternatives, and send the recipe through the same normalizer as the editor.
for (const file of ['index.html','en.html']) test('LP keeps six chimeras, six part swaps and four whole-body finishes editable — '+file,()=>{
  const html=readFileSync(new URL('../out/site/lp/'+file,import.meta.url),'utf8')
  assert.ok(html.includes(coreCount.toLocaleString('en-US')))
  const recipe=value=>{
    assert.ok(value.length<=6000)
    const state=JSON.parse(Buffer.from(value,'base64url'))
    assert.equal(state.k,'hide')
    assert.deepEqual(readWild(state.w),state.w)
    return state
  }
  const materials=[...html.matchAll(/data-material="([a-z]+)" href="\.\.\/#m=([\w-]+)"[^>]*><img src="media\/([a-z-]+)\.webp"/g)]
  assert.deepEqual(materials.map(m=>m[1]),['none','rock','crystal','roots'])
  for(const [,id,value,image] of materials){
    const expected=presetFusion('griffin')
    if(id!=='none')Object.assign(expected.w,{nature:id,density:.8,growth:1})
    assert.equal(image,id==='none'?'griffin':'griffin-'+id)
    assert.deepEqual(recipe(value),expected)
  }
  const grids=[...html.matchAll(/data-fusion="([a-z]+)" href="\.\.\/#m=([\w-]+)"><img src="media\/([a-z-]+)\.webp"/g)]
  const names=Object.keys(breeds)
  assert.deepEqual(grids.map(m=>m[1]),names.concat(names))
  const signatures=new Set()
  grids.forEach(([,id,value,image],i)=>{
    const state=recipe(value),base=presetFusion(id)
    assert.equal(image,id+(i<names.length?'':'-custom'))
    if(i<names.length)assert.deepEqual(state,base)
    assert.equal(state.w.seed,base.w.seed)
    signatures.add(signature(state.w))
  })
  assert.equal(signatures.size,names.length*2)
  assert.doesNotMatch(html,/src="[^"]*(?:app\.js|worker\.js|three\.js|trailer\.mp4)"/)
})

// The film itself is optional. Its characters and the nine silhouette examples
// must be usable in the CC0-only build too.
for (const file of ['index.html','en.html']) test('LP restores every portrait and upper/lower body combination — '+file,()=>{
  const base=new URL('../out/site/lp/',import.meta.url)
  const html=readFileSync(new URL(file,base),'utf8')
  const {cast,crosses}=JSON.parse(readFileSync(new URL('../landing/specimens.json',import.meta.url)))
  const get=(type,states)=>{
    const links=[...html.matchAll(new RegExp('data-'+type+'="([a-z-]+)" href="\\.\\./#m=([a-zA-Z0-9_-]+)"','g'))]
    assert.deepEqual(links.map(m=>m[1]).sort(),Object.keys(states).sort())
    for(const [,id,encoded] of links){
      const state=JSON.parse(Buffer.from(encoded,'base64url'))
      assert.ok(encoded.length<=6000)
      assert.deepEqual(state,states[id])
      assert.deepEqual(readWild(state.w),state.w)
      assert.equal(state.k,'hide')
      assert.ok(Object.keys(state.e).length>0)
    }
  }
  get('cast',cast)
  get('pair',crosses)
  assert.deepEqual(Object.keys(cast).sort(),['hydra','minotaur','raptor','trike'])
  for(const id of Object.keys(cast)) for(const prefix of ['eclipse','mobile','still']){
    const src='media/'+prefix+'-'+id+'.webp'
    assert.ok(html.includes('"'+src+'"')&&existsSync(new URL(src,base)),src)
  }
  assert.equal(Object.keys(crosses).length,9)
  for(const upper of ['trike','hydra','raptor']) for(const lower of ['fish','snake','paws']){
    const id=upper+'-'+lower
    const {w}=crosses[id]
    for(const key of ['frame','face','fore','heads','leftFace','rightFace','wings']){
      assert.equal(w[key],cast[upper].w[key],id+' '+key)
    }
    assert.equal(w.base,lower)
    assert.ok(html.includes('"media/cross-'+id+'.webp"'))
  }
  assert.equal((html.match(/fetchpriority="high"/g)||[]).length,1)
  assert.doesNotMatch(html,/cast-menu|<video|class="watch"/)
})

for(const [locale,file] of [['ja','index.html'],['en','en.html']]) test('Reusable image, editable prompt and part settings match each pair — '+locale,async()=>{
  const {portfolioHtml}=await import('../landing/portfolio.mjs')
  const html=readFileSync(new URL('../out/site/lp/'+file,import.meta.url),'utf8')
  const settings=[...html.matchAll(/<span data-id="([a-z-]+)" data-parts='([^']+)'>([^<]+)<\/span>/g)]
  const links=new Map([...html.matchAll(/data-pair="([a-z-]+)" href="\.\.\/#m=([\w-]+)"/g)].map(([,id,encoded])=>[id,JSON.parse(Buffer.from(encoded,'base64url')).w]))
  assert.equal(settings.length,9)
  assert.equal(new Set(settings.map(x=>x[3])).size,9)
  for(const [,id,data] of settings){
    const target=links.get(id)
    for(const [key,value] of Object.entries(JSON.parse(data)))assert.equal(value,target[key]??{fore:'legs',fin:'plain'}[key])
  }
  const web=portfolioHtml(html,locale)
  assert.equal((web.match(/href="https:\/\/hanageruge.github.io\/chimera-pose\/#m=/g)||[]).length,(html.match(/href="\.\.\/#m=/g)||[]).length)
  assert.doesNotMatch(web,/(?:href|src|srcset)="(?:\.\.\/|media\/|index\.html|en\.html)/)
  assert.ok(web.includes('href="'+(locale==='ja'?'/en':'')+'/works/chimera-pose"'))
  assert.ok(web.includes('github.com/hanageruge/chimera-pose/blob/main/scripts/chimera-pose/page/fusion.js'))
})
