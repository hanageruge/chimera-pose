import test from 'node:test'
import assert from 'node:assert/strict'
import { breeds, children, exchange, locks, mutationModes, presetFusion, readFusion, retainPose, signature, stations, unlocked, usableKnobs, valueAt } from '../out/page/fusion.js'
import { readWild, offspring } from '../out/page/lineage.js'
const slots=Object.keys(stations)
const pins=Object.keys(locks)
const looks=s=>JSON.stringify([signature(s.w),...usableKnobs(s.w).map(k=>s.w[k]),s.c,s.w.nature??s.t])

test('animal heads can be exchanged, saved and pinned on all three necks',()=>{
  const faces={human:'人',deer:'シカ',mandrill:'マンドリル',baboon:'ヒヒ',gorilla:'ゴリラ',mammoth:'マンモス',triceratops:'トリケラトプス',bull:'牛'}
  for(const [face,label] of Object.entries(faces)){
    assert.equal(stations.face.choices[face],label)
    const s=presetFusion('hydra')
    for(const key of ['face','leftFace','rightFace']){
      s.w=exchange(s.w,key,face)
      s.w.locks.push(key)
      assert.equal(valueAt(s.w,key),face)
      assert.equal(exchange(s.w,key,'bird'),undefined)
      assert.deepEqual(readWild(JSON.parse(JSON.stringify(s.w))),s.w)
    }
    const pool=children(s,541)
    assert.equal(pool.length,9)
    for(const {w} of pool){
      assert.equal(w.heads,'three')
      for(const key of s.w.locks)assert.equal(valueAt(w,key),face)
    }
  }
})

test('the four horse legs fit every head and torso, including pinned recipes',()=>{
  assert.equal(stations.base.choices.horse,'馬の四脚')
  for(const frame of Object.keys(stations.frame.choices))for(const face of Object.keys(stations.face.choices)){
    const s=presetFusion('griffin')
    const parent=readFusion({...s.w,frame,face,locks:['face','frame']})
    s.w=exchange(parent,'base','horse')
    assert.deepEqual([s.w.face,s.w.frame,s.w.base],[face,frame,'horse'])
    s.w.locks.push('base')
    assert.deepEqual(readWild(JSON.parse(JSON.stringify(s.w))),s.w)
    assert.equal(exchange(s.w,'base','human'),undefined)
    for(const {w} of children(s,145))assert.deepEqual([w.face,w.frame,w.base],[face,frame,'horse'])
  }
})

test('exchange through all three reference hybrids and keep heads and legs on exchanged torsos',()=>{
  let g=presetFusion('griffin').w
  for(const [k,v] of [['frame','human'],['face','human'],['base','snake'],['wings','none']])g=exchange(g,k,v)
  assert.equal(signature(g),signature(presetFusion('lamia').w))
  const m=exchange(g,'base','fish')
  assert.equal(signature(m),signature(presetFusion('mermaid').w))
  assert.equal(m.enamel,g.enamel)
  assert.equal(exchange(m,'base','saur').base,'saur')
  const pinned=exchange({...m,locks:['face','base']},'frame','trike')
  assert.equal(pinned.face,'human')
  assert.equal(pinned.base,'fish')
  assert.equal(exchange({...m,locks:['frame']},'frame','trike'),undefined)
  const cooked=readFusion({...g,locks:['other','wings','wings','base'],base:'unknown',mode:'none',reach:NaN,headScale:83})
  assert.deepEqual(cooked.locks,['base','wings'])
  assert.equal(cooked.base,'snake')
  assert.equal(cooked.mode,'all')
  assert.equal(cooked.reach,1)
  assert.equal(cooked.headScale,1.25)
})

for(const mode of Object.keys(mutationModes))test('deterministic, unique and replayable '+mode+' mutations across all six presets',()=>{
  for(const id of Object.keys(breeds)){
    const s=presetFusion(id)
    s.w.mode=mode
    const initial=structuredClone(s)
    const kids=children(s,17691)
    assert.equal(kids.length,9)
    assert.deepEqual(kids,children(s,17691))
    assert.deepEqual(kids[0],offspring(s,0,17691))
    assert.deepEqual(s,initial)
    assert.equal(new Set([s,...kids].map(looks)).size,10)
    for(const child of kids){
      assert.equal(child.w.generation,1)
      assert.deepEqual(child.w,readWild(JSON.parse(JSON.stringify(child.w))))
      if(mode==='skin'||mode==='size')assert.equal(signature(child.w),signature(s.w))
      if(mode==='parts'||mode==='bones')assert.notEqual(signature(child.w),signature(s.w))
      if(mode==='bones')for(const k of ['frame','face','base'])assert.equal(child.w[k],s.w[k])
      if(!['all','skin'].includes(mode))assert.deepEqual([child.c,child.t],[s.c,s.t])
      if(!['all','size'].includes(mode))for(const k of slots)for(const x of stations[k].knobs)assert.equal(child.w[x],s.w[x])
    }
  }
})

test('locks also protect dimensions, appearance, ancestors and a finite pool of choices',()=>{
  const s=presetFusion('griffin')
  s.e={wingL:[21],wingWristR:[5],jaw:[10],tail0:[-3]}
  s.w.locks=['face','wings','skin']
  for(const child of children(s,109)){
    for(const k of ['face','wings','wingScale','headScale','enamel'])assert.equal(child.w[k],s.w[k])
    assert.deepEqual(child.w.locks,s.w.locks)
    assert.deepEqual(child.e.wingL,s.e.wingL)
    assert.deepEqual([child.c,child.t],[s.c,s.t])
  }
  s.w.locks=pins.filter(k=>k!=='heads')
  s.w.mode='bones'
  const single=children(s,132)
  assert.equal(single.length,1)
  assert.equal(single[0].w.heads,'three')
  s.w.locks=pins
  for(const mode of Object.keys(mutationModes)){
    s.w.mode=mode
    assert.equal(unlocked(s.w).ready,false)
    assert.deepEqual(children(s,109),[])
    assert.deepEqual(offspring(s,0,109),s)
  }
})

test('drop only incompatible joints on changes of face, wings and lower body',()=>{
  const g=presetFusion('griffin')
  g.e={jaw:[5],wingTipR:[3],head:[12],wingL:[15]}
  assert.deepEqual(retainPose(g,exchange(g.w,'face','snake')).e,{wingTipR:[3],head:[12],wingL:[15]})
  assert.deepEqual(retainPose(g,exchange(g.w,'wings','none')).e,{jaw:[5],head:[12]})
  const m=presetFusion('mermaid')
  m.e={tail0:[5],spine2:[15],caudal:[24],pecFinL:[14],shoulderL:[24],head:[5]}
  assert.deepEqual(retainPose(m,exchange(m.w,'base','snake')).e,{shoulderL:[24],head:[5]})
})
