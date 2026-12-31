import test from 'node:test'
import assert from 'node:assert/strict'
import { exchange, presetFusion } from '../out/page/fusion.js'
import { animalLayout } from '../out/page/quad-engine.js'
import { quadSolve } from '../out/page/quad-rig.js'
import { parseEdit } from '../out/page/pose-format.js'
import { run } from './lineage-engine.mjs'

for(const key of ['griffin','lamia','drake']){
  test('raptor leg on '+key+' · toes, grasp and independent foot controls',async()=>{
    const w=exchange(presetFusion(key).w,'base','talons')
    const l=animalLayout(w)
    const render=(e,have='')=>run({},'hide','man','pose/stand',e,w,{have,layer:'plate'})
    const m=await render({})
    const {parts}=m.report
    assert.deepEqual(parts,l.ids)
    assert.ok(m.pads.length===(key==='lamia'?2:4))
    for(const [i,side] of ['L','R'].entries()){
      const id='talon'+side,joint=parts.indexOf(id)
      assert.ok(joint>=0&&m.report.ports['leg'+side].members.includes(id))
      const target=m.pads.at(-2+i)
      assert.ok(Math.abs(target[1]-l.raptor.ground)<1e-6)
      const e=parseEdit({[id]:[53]})
      const grasp=await render(e,m.key)
      assert.equal(grasp.geo,undefined)
      assert.deepEqual(grasp.matrices,quadSolve(l,{e}).matrices)
      for(let j=0;j<parts.length;j++){
        const slice=M=>M.subarray(j*16,j*16+16)
        if(j===joint)assert.notDeepEqual(slice(grasp.matrices),slice(m.matrices))
        else assert.deepEqual(slice(grasp.matrices),slice(m.matrices))
      }
      // The toes close while the rear digit remains fixed to the pad.
      const paint=m.geo.paint, pad=parts.indexOf('toes'+side)
      let distal=0,rear=0
      for(let k=0;k<paint.J.length;k+=4)if(paint.W[k]===255){
        if(paint.J[k]===joint)distal++
        if(paint.J[k]===pad&&paint.P[k/4*3+2]<l.points['toes'+side][2]-.09)rear++
      }
      assert.ok(distal>90&&rear>30)
    }
  })
}
