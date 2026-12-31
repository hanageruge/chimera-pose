import test from 'node:test'
import assert from 'node:assert/strict'
import { adaptable, pairChange, inheritPart } from '../out/page/pairing.js'
import { SPECIES, readWild } from '../out/page/lineage.js'
import { QUADS } from '../out/page/quad-layout.js'
import { animals } from '../out/page/fauna.js'
import { breeds, exchange, presetFusion, readFusion, slots } from '../out/page/fusion.js'
import { animalLayout } from '../out/page/quad-engine.js'
import { quadSolve } from '../out/page/quad-rig.js'
import { describeRig } from '../out/page/rig-ports.js'
import { run } from './lineage-engine.mjs'

const all={...SPECIES,...QUADS,...animals,...Object.fromEntries(Object.keys(breeds).map(k=>[k,presetFusion(k)]))}
const pairs=Object.keys(slots.face.choices).flatMap(a=>Object.keys(slots.base.choices).map(b=>[a,b]))
const modes=['head','upper']
const pair=(mode,face,base)=>pairChange(pairChange(presetFusion('mermaid'),mode,'face',face),mode,'base',base)
const check=w=>{
  assert.deepEqual(readWild(JSON.parse(JSON.stringify(w))),w)
  const l=animalLayout(w,'plate')
  describeRig(l)
  assert.equal(l.poses.length,6)
  for(const {e} of l.poses)assert.ok(quadSolve(l,{e}).matrices.every(Number.isFinite))
}
test('both cuts work from every original, in either order, with all 25 donors',()=>{
  assert.equal(Object.keys(all).length,25)
  const seen=new Set()
  for(const mode of modes)for(const a of Object.values(all))for(const b of Object.values(all)){
    const s=adaptable(a),d=adaptable(b)
    const original=structuredClone(s)
    const left=inheritPart(s,mode,'base',b)
    const right=inheritPart(d,mode,'face',a)
    assert.deepEqual([left.w.face,left.w.frame,left.w.base],[s.w.face,mode==='upper'?s.w.frame:d.w.frame,d.w.base])
    for(const k of ['face','frame','base','fore','heads','limbs','wings','span','clavicle','ribs','back','fin','headScale','tailScale','reach'])
      assert.equal(left.w[k],right.w[k],mode+' '+a.w.id+' '+b.w.id+' '+k)
    const seed=presetFusion('griffin')
    const fromLeft=inheritPart(inheritPart(seed,mode,'face',a),mode,'base',b)
    const fromRight=inheritPart(inheritPart(seed,mode,'base',b),mode,'face',a)
    assert.deepEqual(fromLeft,fromRight)
    assert.deepEqual(s,original)
    const key=JSON.stringify(left.w)
    if(!seen.has(key)){check(left.w);seen.add(key)}
  }
})
test('the cut changes the torso assignment and never undoes a pin',()=>{
  const shark=pair('head','fish','human').w
  assert.deepEqual([shark.face,shark.frame,shark.base],['fish','human','human'])
  const dinosaur=pair('upper','triceratops','fish')
  assert.equal(dinosaur.w.frame,'trike')
  const pinned={...dinosaur,w:readFusion({...dinosaur.w,locks:['frame','wings','limbs','skin']})}
  assert.equal(pairChange(pinned,'upper','face','human'),undefined)
  assert.equal(pairChange(pinned,'head','face','human').w.frame,'trike')
  const child=inheritPart(pinned,'upper','face',all.griffin)
  for(const k of ['frame','span','clavicle','limbs','wings','wingScale','nature','ribs','back'])assert.equal(child.w[k],pinned.w[k])
  assert.equal(child.c,pinned.c)
  assert.equal(child.t,pinned.t)
  const bird=pair('upper','bird','talons')
  bird.w.locks=['fore']
  assert.equal(exchange(bird.w,'frame','human'),undefined)
  assert.equal(pairChange(bird,'upper','face','triceratops'),undefined)
  assert.equal(pairChange(bird,'upper','base','horse').w.fore,'feathers')
})
test('all upper and lower pairs and head and body pairs render and replay',async()=>{
  assert.equal(pairs.length,91)
  for(const mode of modes)for(const [face,base] of pairs){
    const {w}=pair(mode,face,base)
    assert.equal(w.face,face)
    assert.equal(w.base,base)
    check(w)
    const m=await run({},'hide','man','pose/stand',{},w,{layer:'plate',thumbnail:true})
    assert.equal(m.eyes.length,2)
    for(const mesh of Object.values(m.geo))if(mesh?.P)assert.ok(mesh.P.every(Number.isFinite)&&mesh.N.every(Number.isFinite))
    assert.ok(m.samples.every(Number.isFinite))
    if(w.fore==='feathers'||w.fore==='fins')assert.equal(m.report.ports.foreL.type,w.fore==='fins'?'fin':'wing')
    if(w.fore==='none')assert.equal(m.report.ports.foreL,undefined)
  }
})

test('front wings and pectorals move independently from the dorsal wings and added arms',()=>{
  for(const frame of ['wolf','trike'])for(const fore of ['none','fins','feathers'])for(const [face,base] of pairs){
    const w=readFusion({...presetFusion('griffin').w,frame,fore,face,base,back:6,ribs:6,headScale:1.25,
      wings:'bat',limbs:'arms4',heads:'three',leftFace:'triceratops',rightFace:'mammoth'})
    const l=animalLayout(w,'plate'),ports=describeRig(l)
    assert.equal(ports.foreL?.type,({fins:'fin',feathers:'wing'})[fore])
    assert.equal(ports.wingL.type,'wing')
    for(const {e} of l.poses)assert.ok(quadSolve(l,{e}).matrices.every(Number.isFinite))
    if(fore==='none')continue
    const moved=quadSolve(l,{e:{[ports.foreL.root]:[23]}}),rest=quadSolve(l)
    const at=(model,id)=>model.dots.find(d=>d.id===id).at
    assert.notDeepEqual(at(moved,ports.foreL.members.at(-1)),at(rest,ports.foreL.members.at(-1)))
    for(const id of ['wingTipL','wingTipR','head','auxTipL','auxTipR'])assert.deepEqual(at(moved,id),at(rest,id))
  }
})
