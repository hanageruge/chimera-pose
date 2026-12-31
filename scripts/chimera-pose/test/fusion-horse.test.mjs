import test from 'node:test'
import assert from 'node:assert/strict'
import { presetFusion, readFusion, exchange, retainPose } from '../out/page/fusion.js'
import { animalLayout } from '../out/page/quad-engine.js'
import { quadSolve } from '../out/page/quad-rig.js'
import { mirrorEdit, parseEdit } from '../out/page/pose-format.js'
import { run } from './lineage-engine.mjs'

for(const [frame,face] of [['human','human'],['wolf','wolf'],['trike','triceratops']]){
  test('four articulated horse legs beneath '+frame,async()=>{
    const w=readFusion({...presetFusion('mermaid').w,frame,face,base:'horse',wings:'bird',fin:'sting',limbs:'arms4'})
    const l=animalLayout(w,'plate')
    const rest=await run({},'hide','man','pose/stand',{},w,{layer:'plate'})
    assert.ok(rest.samples.every(Number.isFinite))
    assert.equal(rest.pads.length,frame==='human'?4:6)
    assert.ok(rest.pads.every(p=>Math.abs(p[1]-l.horse.floor)<1e-6))
    assert.equal(rest.report.ports.horseForeL.side,'L')
    assert.equal(rest.report.ports.horseForeR.side,'R')
    const {skin}=rest.geo, active=new Set()
    for(let i=0;i<skin.J.length;i++)if(skin.W[i])active.add(l.ids[skin.J[i]])
    for(const id of ['toesL~1','toesR~1','toesL','toesR']){
      const base=l.handles[id]
      const chain=l.chains.find(path=>path.includes(id))
      for(const key of chain)assert.ok(active.has(key),key)
      const to=l.points[id].map((v,i)=>v+[0,.07,.09][i])
      const {dots,edit,matrices}=quadSolve(l,{drag:{id,to}})
      const at=dots.find(dot=>dot.id===id).at
      assert.ok(Math.hypot(...at.map((x,i)=>x-to[i]))<.04,id)
      assert.ok(Object.hasOwn(edit,base))
      assert.deepEqual(quadSolve(l,{e:parseEdit(edit)}).matrices,matrices)
      assert.deepEqual(mirrorEdit(mirrorEdit(edit)),edit)
      const next=retainPose({w,e:edit},exchange(w,'base','fish'))
      assert.equal(next.e,undefined)
    }
    // Distal poses must never tug the underside of the barrel between
    // the leg pairs. These template coordinates straddle its lowest rib.
    let count=0
    for(let i=0;i<skin.P.length;i+=3){
      const y=(skin.P[i+1]-l.horse.floor)/l.horse.height,z=(skin.P[i+2]-l.horse.z)/l.horse.length
      if(y<.47||y>.55||z<-.68||z>-.34)continue
      count++
      const j=i/3*4
      for(let k=j;k<j+4;k++)if(skin.W[k])assert.equal(l.ids[skin.J[k]],'body')
    }
    assert.ok(count>0)
  })
}
