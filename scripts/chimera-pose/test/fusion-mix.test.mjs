import test from 'node:test'
import assert from 'node:assert/strict'
import { breeds, children, coreCount, exchange, familyKey, mixSource, presetFusion, readFusion, retainPose, sharkWalker, signature, stations, valueAt } from '../out/page/fusion.js'
import { SPECIES, readWild } from '../out/page/lineage.js'
import { animals } from '../out/page/fauna.js'
import { QUADS } from '../out/page/quad-layout.js'
import { run } from './lineage-engine.mjs'

const choices=key=>Object.keys(stations[key].choices)
test('complete mixes deal nine distinct heads and cycle through all bases and torsos before repeating',()=>{
  const core=['frame','face','base','wings','limbs','heads']
  assert.equal(coreCount,core.reduce((n,key)=>n*choices(key).length,1))
  assert.ok(choices('base').length>=7 && choices('frame').length>=3)
  for(const s of [...Object.values(SPECIES),...Object.values(animals),...Object.values(QUADS),...Object.keys(breeds).map(presetFusion)]){
    const before=structuredClone(s)
    for(const seed of [5,89,15043,97386]){
      const parent=mixSource(s), pool=children(parent,seed)
      assert.equal(pool.length,9)
      assert.equal(new Set(pool.map(k=>signature(k.w))).size,9)
      assert.equal(new Set(pool.map(k=>k.w.face+'/'+k.w.base)).size,9)
      for(const slot of core){
        const n=choices(slot).length
        assert.equal(new Set(pool.map(k=>k.w[slot])).size,Math.min(n,9),slot)
        if(slot==='frame'||slot==='base')for(let i=0;i<pool.length;i+=n){
          const cycle=pool.slice(i,i+n).map(k=>k.w[slot])
          assert.equal(new Set(cycle).size,cycle.length,slot)
        }
      }
      for(const {w} of pool){
        assert.deepEqual(w,readWild(JSON.parse(JSON.stringify(w))))
        if(w.heads==='three')assert.equal(new Set([w.face,valueAt(w,'leftFace'),valueAt(w,'rightFace')]).size,3)
      }
    }
    assert.deepEqual(s,before)
  }
})

test('all heads rotate through complete mixes, even with a fixed torso and legs',()=>{
  const parent=presetFusion('mermaid')
  const faces=choices('face')
  for(const pins of [[],['frame','base']]){
    parent.w.locks=pins
    const first=new Set(),count=Object.fromEntries(faces.map(face=>[face,0]))
    const batches=480
    for(let nonce=0;nonce<batches;nonce++){
      const pool=children(parent,nonce)
      assert.equal(pool.length,9)
      assert.equal(new Set(pool.map(k=>k.w.face)).size,9)
      first.add(pool[0].w.face)
      for(const {w} of pool){
        for(const key of pins)assert.equal(w[key],parent.w[key])
        count[w.face]++
      }
    }
    assert.deepEqual(first,new Set(faces))
    const average=batches*9/faces.length
    for(const [key,n] of Object.entries(count))assert.ok(Math.abs(n-average)<average*.1,key+' '+n)
  }
})

test('a pinned lateral skull survives central species swaps and all-body shuffles',()=>{
  const s=presetFusion('hydra')
  assert.equal(familyKey(s.w),'fusion/trike.snake.saur.none.none.three')
  s.w.locks=['leftFace']
  s.w=exchange(s.w,'face','human')
  s.w=exchange(s.w,'rightFace','fish')
  assert.equal(valueAt(s.w,'leftFace'),'snake')
  assert.equal(exchange(s.w,'heads','one'),undefined)
  for(const {w} of children(s,9835)){
    assert.equal(w.heads,'three')
    assert.equal(valueAt(w,'leftFace'),'snake')
  }
  s.e={biteL:[18],biteR:[21],tail0:[16]}
  assert.deepEqual(retainPose(s,exchange(s.w,'rightFace','bird')).e,{biteL:[18],tail0:[16]})
})

test('shark head and human legs have a working ankle, knee, hip and toe hinge on each side',async()=>{
  const example=sharkWalker()
  assert.equal(example.w.base,'human')
  assert.equal(example.w.face,'fish')
  for(const frame of ['human','trike','wolf']){
    const w=readFusion({...example.w,frame})
    const render=(e,have='')=>run({},'hide','man','pose/stand',e,w,{have,layer:'smooth'})
    const rest=await render({})
    for(const side of ['L','R'])for(const key of ['hip','knee','ankle','toes']){
      const id=key+side, index=rest.report.parts.indexOf(id)
      assert.ok(index>=0)
      const moved=await render({[id]:[17]},rest.key)
      assert.equal(moved.geo,undefined)
      assert.ok(moved.samples.every(Number.isFinite))
      const mat=(m,j)=>m.matrices.slice(j*16,j*16+16)
      assert.notDeepEqual(mat(moved,index),mat(rest,index))
      for(const spare of ['head','jaw','toes'+(side==='L'?'R':'L')]){
        const j=rest.report.parts.indexOf(spare)
        assert.deepEqual(mat(moved,j),mat(rest,j))
      }
    }
  }
})

test('mixed heads, wing and fin variants keep the whole-body finish at both size extremes',async()=>{
  for(const [i,base] of choices('base').entries()){
    for(const [j,frame] of choices('frame').entries()){
      for(const [k,nature] of ['rock','crystal','roots'].entries()){
        const g=(i+j+k)%2?.75:1.25
        const w=readFusion({...sharkWalker().w,frame,base,heads:'three',face:'fish',leftFace:'bird',rightFace:'human',
          wings:i%2?'bird':'bat',limbs:['arms','claws','legs'][(i+j+k)%3],fin:['sting','fish','bird'][k],
          nature,headScale:2-g,reach:g,span:g,girth:2-g,tailScale:2-g})
        const m=await run({},'hide','man','pose/stand',{jaw:[8],skullR:[6],wingL:[15],mirror:[1]},w,{layer:'pebble'})
        assert.equal(m.eyes.length,6)
        assert.equal(m.geo.natureKind,nature)
        assert.ok(m.geo.nature.P.length)
        for(const name of ['paint','teeth','shown'])assert.equal(m.geo[name],undefined)
        for(const arr of [m.matrices,m.samples,m.geo.skin.P,m.geo.skin.N,m.geo.nature.P])assert.ok(arr.every(Number.isFinite))
      }
    }
  }
})
