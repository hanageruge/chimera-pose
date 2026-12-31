import test from 'node:test'
import assert from 'node:assert/strict'
import { createEngine } from '../out/page/engine.js'
import { presetFusion } from '../out/page/fusion.js'
import { quadEngine } from '../out/page/quad-engine.js'
import { quadKit } from '../out/page/quad-kit.js'

// Exercise transfer semantics as in a worker. A node-only direct callback
// would leave posted buffers intact and could hide a detached-array bug.
function bridge(){
  let pending,id=0
  const engine=createEngine((message,transfer)=>{
    const {resolve,reject}=pending
    if(message.type==='error')return reject(Error(message.message))
    resolve(structuredClone(message,{transfer}))
  })
  return (w,have,options={})=>new Promise((resolve,reject)=>{
    pending={resolve,reject}
    engine({type:'job',id:++id,w,have,layer:'pebble',look:'hide',...options})
  })
}

test('changing animal display or locks reuses geometry and fresh transferable samples',async()=>{
  const run=bridge(),{w}=presetFusion('mermaid')
  const initial=await run(w,'')
  assert.ok(initial.geo?.skin && initial.geo?.bones)
  assert.ok(initial.key.endsWith('+'))
  const reordered=Object.fromEntries(Object.entries(w).reverse())
  for(const look of ['bones','both','hide']){
    const result=await run({...reordered,mode:'size',generation:2,locks:['face']},initial.key,{look})
    assert.equal(result.key,initial.key)
    assert.equal(result.hide,look==='hide')
    assert.equal(result.geo,undefined)
    for(const field of ['samples','matrices','part','load','side','box'])assert.deepEqual(result[field],initial[field])
    assert.notEqual(result.samples.buffer,initial.samples.buffer)
  }
  const e={caudal:[-23,17]}
  const live=await run(w,initial.key,{e,live:true})
  assert.equal(live.samples.length,0)
  assert.equal(live.box,null)
  assert.notDeepEqual(live.matrices,initial.matrices)
  const settled=await run(w,initial.key,{e})
  assert.deepEqual(settled.matrices,live.matrices)
  assert.notDeepEqual(settled.samples,initial.samples)
  assert.deepEqual((await run(w,initial.key)).samples,initial.samples)
})

test('surface changes invalidate geometry while display-only changes update framing',async()=>{
  const run=bridge(),{w}=presetFusion('griffin')
  const initial=await run(w,'')
  const w2={...w,nature:'crystal',density:.4,growth:.92}
  const rich=await run(w2,initial.key)
  assert.ok(rich.geo?.nature)
  assert.notEqual(rich.key,initial.key)
  const bare=await run(w2,rich.key,{look:'bones'})
  assert.equal(bare.geo,undefined)
  assert.ok(bare.samples.length<rich.samples.length)
  const again=await run(w2,bare.key)
  assert.equal(again.geo,undefined)
  assert.deepEqual(again.samples,rich.samples)
  assert.deepEqual(again.box,rich.box)
  const resized=await run({...w2,growth:.71},again.key)
  assert.notEqual(resized.key,rich.key)
  assert.ok(resized.geo?.nature)
  assert.notDeepEqual(resized.geo.nature.P,rich.geo.nature.P)
})

test('undo can reuse the previous small mesh and previews do not evict it',()=>{
  let builds=0
  const run=quadEngine(p=>{builds++;return new Float32Array(p.length)},()=>assert.fail('live sampling'))
  const frame=(w,have='',extra={})=>run({w,have,look:'hide',live:true,...extra})
  const a=presetFusion('mermaid').w, b=presetFusion('lamia').w
  const first=frame(a)
  const draft=frame(a,first.key,{preview:true})
  assert.notEqual(draft.key,first.key)
  assert.ok(draft.geo.skin)
  const next=frame({...a,girth:.91},draft.key,{preview:true})
  const second=frame(b,next.key)
  assert.ok(builds>0)
  frame({...b,headScale:.9},'',{thumbnail:true,preview:true})
  const after=builds
  assert.equal(frame(b,second.key).geo,undefined)
  const back=frame(a,second.key)
  assert.equal(builds,after)
  assert.equal(back.key,first.key)
  assert.equal(back.geo.skin,first.geo.skin)
})

test('compact bone and triangle indices preserve boundary values, weights and tie order',()=>{
  const make=(n,count)=>{
    const ids=Array.from({length:n},(_,i)=>'b'+i)
    const g=quadKit({ids}).skin
    g.vertex([0,0,0],ids[n-1])
    g.vertex([0,1,0],{b6:1,b2:3,b5:1,b7:1,b4:1,b0:0})
    g.P.length=count*3
    g.P.fill(0,6)
    g.tri(0,1,count-1)
    return g.finish(p=>new Float32Array(p.length))
  }
  for(const [n,count] of [[256,65535],[257,65536]]){
    const g=make(n,count)
    assert.equal(g.J.BYTES_PER_ELEMENT,n===256?1:2)
    assert.equal(g.F.BYTES_PER_ELEMENT,count===65535?2:4)
    assert.equal(g.F[2],count-1)
    assert.equal(g.J[0],n-1)
    assert.deepEqual([...g.J.slice(4)],[2,6,5,7])
    assert.deepEqual([...g.W.slice(4)],[128,43,43,41])
  }
})
