import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { animals } from '../out/page/fauna.js'
import { breeds, presetFusion, signature, options, exchange, stations, coreCount, children } from '../out/page/fusion.js'
import { readWild } from '../out/page/lineage.js'
import { natureTypes, natural, hasRelief } from '../out/page/quad-layout.js'
import { createEngine } from '../out/page/engine.js'

function render(){
  let resolve,reject,id=0
  const engine=createEngine(m=>m.type==='error'?reject(Error(m.message)):resolve(m))
  const ready=new Promise((ok,fail)=>{
    resolve=ok;reject=fail
    engine({type:'load',sex:'animals',animals:new Uint8Array(readFileSync(new URL('../out/site/data/animals.bin',import.meta.url)))})
  })
  return async(w,options={})=>{await ready;return new Promise((ok,no)=>{
    resolve=ok;reject=no
    engine({type:'job',id:++id,w,look:'hide',layer:'pebble',...options})
  })}
}
const samples={...animals,...Object.fromEntries(Object.keys(breeds).map(id=>[id,presetFusion(id)]))}
const surfaces=['rock','crystal','roots']
function verifyAllFaces(base,m,w){
  const {geo:g}=m
  assert.equal(g.natureKind,w.nature)
  assert.ok(g.skin && g.eyes)
  for(const key of ['paint','teeth','shown'])assert.equal(g[key],undefined)
  assert.deepEqual(m.report.parts,base.report.parts)
  assert.deepEqual(g.eyes.P,base.geo.eyes.P)
  assert.deepEqual(g.bones.P,base.geo.bones.P)
  let vertex=0,index=0
  for(const key of ['skin','paint','teeth','shown']){
    const a=base.geo[key]
    if(!a)continue
    for(const name of ['P','J','W']){
      const to=g.skin[name],from=a[name],offset=vertex*(name==='P'?3:4)
      for(let i=0;i<from.length;i++)if(to[offset+i]!==from[i])assert.fail(key+' '+name+' offset '+i)
    }
    for(const n of a.F)if(g.skin.F[index++]!==n+vertex)assert.fail(key+' missing face at '+index)
    vertex+=a.P.length/3
  }
  assert.equal(g.skin.P.length,vertex*3)
  assert.equal(g.skin.F.length,index)
  for(let i=1;i<g.skin.extra.length;i+=3)if(g.skin.extra[i]!==0)assert.fail('old finish mask at '+i)
  assert.ok(g.nature.P.length>0)
  for(const a of [g.skin.P,g.skin.N,g.skin.extra,g.nature.P,g.nature.N,m.samples])assert.ok(a.every(Number.isFinite))
  for(let i=0;i<g.nature.J.length;i+=4){
    let sum=0
    for(let j=i;j<i+4;j++){
      if(g.nature.J[j]>=m.report.parts.length)assert.fail('growth joint')
      sum+=g.nature.W[j]
    }
    if(sum!==255)assert.fail('growth weights')
  }
}
for(const [id,s] of Object.entries(samples))test('whole body · '+id+' reuses every face, including painted parts and claws',async()=>{
  const run=render()
  const base=await run(s.w)
  for(const nature of surfaces){
    const w={...s.w,nature,density:.8,growth:1}
    assert.deepEqual(readWild(JSON.parse(JSON.stringify(w))),w)
    const m=await run(w)
    verifyAllFaces(base,m,w)
    const posed=await run(w,{have:m.key,e:{head:[8]}})
    assert.equal(posed.geo,undefined)
    assert.notDeepEqual(posed.matrices,m.matrices)
    assert.ok(posed.samples.every(Number.isFinite))
    const preview=await run(w,{preview:true})
    assert.notEqual(preview.key,m.key)
    const full=await run(w,{have:preview.key})
    assert.deepEqual(full.geo.skin.P,m.geo.skin.P)
    assert.deepEqual(full.geo.nature.P,m.geo.nature.P)
  }
  assert.deepEqual((await run(s.w)).geo.skin.P,base.geo.skin.P)
})
test('material lock keeps the entire finish and dimensions through mutation and link replay',()=>{
  for(const nature of Object.keys(natureTypes).slice(1)){
    const s=presetFusion('lamia')
    s.w.locks=['skin'];Object.assign(s.w,natural({...s.w,nature,density:.67,growth:1.15}))
    assert.equal('growth' in s.w,hasRelief(nature))
    for(const child of children(s,871)){
      assert.deepEqual(natural(readWild(child.w)),natural(s.w))
      assert.equal(child.c,s.c)
    }
    s.w.locks=[];s.w.mode='skin'
    const kids=children(s,1503)
    assert.equal(new Set(kids.map(x=>x.w.nature??x.t??'scales')).size,9)
    for(const child of kids)assert.deepEqual(readWild(child.w),child.w)
  }
})
if(process.env.CHIMERA_ALL_COATS==='1')test('all layouts, every surface face under all three natural finishes',async()=>{
  const run=render(),seen=new Set()
  async function visit(w,keys=Object.keys(stations)){
    if(keys.length){
      const [k,...rest]=keys
      for(const v of options(w,k))await visit(exchange(w,k,v),rest)
      return
    }
    const base=await run(w)
    const key=signature(w)
    for(const nature of surfaces){
      const next={...w,nature,density:.8,growth:1}
      try{verifyAllFaces(base,await run(next),next)}catch(error){throw Error(key+' '+nature,{cause:error})}
    }
    seen.add(key)
    if(seen.size%100===0)console.log('verified layouts',seen.size)
  }
  await visit(presetFusion('griffin').w)
  assert.equal(seen.size,coreCount)
})
