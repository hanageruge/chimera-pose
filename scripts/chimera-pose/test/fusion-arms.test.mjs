import test from 'node:test'
import assert from 'node:assert/strict'
import { exchange, children, presetFusion, readFusion, retainPose, stations } from '../page/fusion.js'
import { plan } from '../page/fusion-plan.js'
import { appendArms } from '../page/fusion-arms.js'
import { quadKit } from '../page/quad-kit.js'
import { quadSolve } from '../page/quad-rig.js'
import { describeRig } from '../page/rig-ports.js'
import { parseEdit, mirrorEdit, otherSide } from '../pose-format.js'

test('extra arms · toggling a second pair preserves the first pair, locks protect both',()=>{
  const s=presetFusion('mermaid')
  s.w=exchange(s.w,'limbs','arms')
  s.e={auxRootL:[7,12],auxBendR:[23],auxTipL:[10],elbowR:[45]}
  const four=retainPose(s,exchange(s.w,'limbs','arms4'))
  assert.deepEqual(four.e,s.e)
  four.e.auxTip2L=[18]
  assert.deepEqual(retainPose(four,exchange(four.w,'limbs','arms')).e,s.e)
  assert.deepEqual(retainPose(four,exchange(four.w,'limbs','legs')).e,{elbowR:[45]})
  four.w.locks=['limbs','frame']
  assert.equal(exchange(four.w,'limbs','arms'),undefined)
  const pool=children(four,617)
  assert.equal(pool.length,9)
  for(const child of pool){
    assert.equal(child.w.limbs,'arms4')
    assert.deepEqual(child.e,four.e)
  }
})

const at=(pose,id)=>pose.dots.find(dot=>dot.id===id).at
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const matrix=(l,pose,id)=>{
  const start=l.ids.indexOf(id)*16
  return pose.matrices.slice(start,start+16)
}

test('extra arms · every torso and base carries two or four independently skinned, draggable arms',()=>{
  for(const frame of Object.keys(stations.frame.choices))for(const base of Object.keys(stations.base.choices)){
    for(const limbs of ['arms','arms4']){
      const w=readFusion({frame,base,face:'bird',limbs,wings:'bat',heads:'three',back:3})
      const l=plan(w)
      l.ids=Object.keys(l.points)
      const ports=describeRig(l),kit=quadKit(l),rest=quadSolve(l)
      appendArms(l,kit)
      const aux=l.ids.filter(id=>id.startsWith('aux'))
      assert.equal(aux.length,limbs==='arms4'?12:6)
      const pairIDs=limbs==='arms4'?['L','R','2L','2R']:['L','R']
      for(const name of ['skin','paint','bones']){
        const {F,J,W,P}=kit[name], visible=new Set()
        assert.ok(F.length>0 && P.every(Number.isFinite))
        for(const i of F)for(let j=4*i;j<4*i+4;j++)if(W[j])visible.add(l.ids[J[j]])
        for(const id of aux)assert.ok(visible.has(id),name+' '+id)
      }
      for(const suffix of pairIDs){
        const root='auxRoot'+suffix,bend='auxBend'+suffix,tip='auxTip'+suffix
        const branch=[root,bend,tip]
        assert.deepEqual(ports[root].members,branch)
        assert.equal(ports[root].owner,'chest')
        assert.equal(ports[root].side,suffix.at(-1))
        assert.equal(l.handles[tip],root)
        const e={[root]:[14,8],[bend]:[32],[tip]:[-14]}
        assert.deepEqual(parseEdit(e),e)
        assert.deepEqual(mirrorEdit(mirrorEdit(e)),e)
        assert.equal(otherSide(tip),'auxTip'+suffix.replace(/[LR]$/,s=>s==='L'?'R':'L'))
        const moved=quadSolve(l,{e})
        for(const id of l.ids){
          const check=branch.includes(id)?assert.notDeepEqual:assert.deepEqual
          check(matrix(l,moved,id),matrix(l,rest,id),id)
        }
        const start=at(rest,tip)
        const to=start.map((v,i)=>v+[suffix.endsWith('R')?-.034:.034,.027,-.019][i])
        const pulled=quadSolve(l,{drag:{id:tip,to,limits:true}})
        assert.ok(distance(at(pulled,tip),to)<distance(start,to),frame+'/'+base+'/'+tip)
        assert.deepEqual(quadSolve(l,{e:parseEdit(pulled.edit)}).matrices,pulled.matrices)
        if(suffix.startsWith('2')){
          assert.ok(distance(at(rest,root),at(rest,'auxRoot'+suffix[1]))>.13)
          assert.ok(distance(at(rest,tip),at(rest,'auxTip'+suffix[1]))>.25)
        }
      }
    }
  }
})
