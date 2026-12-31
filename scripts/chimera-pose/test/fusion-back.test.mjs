import test from 'node:test'
import assert from 'node:assert/strict'
import { children, exchange, familyKey, presetFusion, readFusion, retainPose, stations } from '../out/page/fusion.js'
import { animalLayout } from '../out/page/quad-engine.js'
import { quadSolve } from '../out/page/quad-rig.js'
import { describeRig } from '../out/page/rig-ports.js'
import { parseEdit, mirrorEdit } from '../out/page/pose-format.js'
import { run } from './lineage-engine.mjs'

const frames=Object.keys(stations.frame.choices)
const bases=Object.keys(stations.base.choices)
const recipe=(frame,base,edits={})=>readFusion({...presetFusion('mermaid').w,frame,base,...edits})
const layout=w=>animalLayout(w,'pebble')
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const at=(pose,key)=>pose.dots.find(d=>d.id===key).at
const extra=Array.from({length:6},(_,i)=>'spine'+(30+i))

test('axial skeleton · sanitize counts and preserve pinned proportions and independent tail channels',()=>{
  const s=presetFusion('lamia')
  for(const invalid of [0,-1,2.5,Infinity,'4',null]){
    assert.deepEqual(readFusion({...s.w,back:invalid,ribs:invalid}),s.w)
  }
  const w=readFusion({...s.w,back:99,ribs:8,clavicle:2,locks:['frame']})
  assert.deepEqual([w.back,w.ribs,w.clavicle],[6,6,1.25])
  assert.notEqual(familyKey(w),familyKey(s.w))
  s.w=w
  s.e={spine1:[8],spine30:[2,3,4],spine35:[-4,2,0]}
  const swapped=retainPose(s,exchange(w,'base','fish'))
  assert.deepEqual(swapped.e,{spine30:[2,3,4],spine35:[-4,2,0]})
  assert.deepEqual(mirrorEdit(mirrorEdit(s.e)),s.e)
  const reduced=readFusion({...w,back:1,locks:[]})
  assert.deepEqual(retainPose(s,reduced).e,{spine1:[8],spine30:[2,3,4]})
  const pool=children(s,530)
  assert.equal(pool.length,9)
  for(const child of pool){
    for(const key of ['frame','clavicle','back','ribs'])assert.equal(child.w[key],w[key])
    for(const id of ['spine30','spine35'])assert.deepEqual(child.e[id],s.e[id])
  }
})

test('axial skeleton · clavicles move both shoulders, preserving upper arm lengths and the hip line',()=>{
  for(const frame of frames)for(const base of bases){
    const origin=layout(recipe(frame,base)).points
    for(const clavicle of [.75,1.25]){
      const p=layout(recipe(frame,base,{clavicle})).points
      for(const side of ['L','R']){
        const a='shoulder'+side,b='elbow'+side
        assert.ok(Math.abs(p[a][0]-origin[a][0]*clavicle)<1e-8)
        assert.ok(Math.abs(distance(p[a],p[b])-distance(origin[a],origin[b]))<1e-8)
        assert.deepEqual(p['hip'+side],origin['hip'+side])
      }
      assert.deepEqual(p.body,origin.body)
      assert.deepEqual(p.chest,origin.chest)
    }
  }
})

test('axial skeleton · all six new joints carry the entire upper half while the pelvis, legs and tail stay still',()=>{
  for(const frame of frames)for(const base of bases){
    const w=recipe(frame,base,{back:6,ribs:6,heads:'three',limbs:'arms4',wings:'bat'})
    const l=layout(w),rest=quadSolve(l)
    describeRig(l)
    const upper=['head','skullL','skullR','fingersL','wingTipR','auxTipL','auxTip2R']
    for(const id of extra){
      const e={[id]:[5,-3,2]},moved=quadSolve(l,{e,sel:id})
      assert.equal(moved.sel.moves.length,3)
      assert.deepEqual(moved.sel.raw,e)
      for(const key of upper)assert.ok(distance(at(rest,key),at(moved,key))>.001,frame+'/'+base+'/'+id+'/'+key)
      for(const d of rest.dots)if(/^(body|hip|knee|ankle|toes|tail|caudal|spine[012])/.test(d.id)){
        assert.deepEqual(at(moved,d.id),d.at)
      }
      const saved=JSON.parse(JSON.stringify({w,e}))
      assert.deepEqual(quadSolve(layout(readFusion(saved.w)),{e:parseEdit(saved.e)}).matrices,moved.matrices)
    }
  }
})

test('axial skeleton · each additional vertebra and rib pair adds geometry, and both skin and bones follow the hinges',async()=>{
  for(const frame of frames){
    const render=async(back,ribs)=>{
      const w=recipe(frame,'fish',{back,ribs,face:'triceratops',clavicle:1.25})
      return run({},'hide','man','pose/stand',{},w,{layer:'pebble'})
    }
    const plain=await render(0,0),vertebra=await render(1,0),pair=await render(0,1),full=await render(6,6)
    const count=m=>m.geo.bones.P.length/3
    const dv=count(vertebra)-count(plain),dr=count(pair)-count(plain)
    assert.ok(dv>0 && dr>0)
    assert.equal(count(full)-count(plain),6*(dv+dr))
    for(const mesh of [full.geo.bones,full.geo.skin]){
      const seen=new Set()
      for(let i=0;i<mesh.W.length;i+=4){
        assert.equal(mesh.W[i]+mesh.W[i+1]+mesh.W[i+2]+mesh.W[i+3],255)
        for(let j=i;j<i+4;j++)if(mesh.W[j])seen.add(full.report.parts[mesh.J[j]])
      }
      for(const id of extra)assert.ok(seen.has(id),frame+'/'+id)
    }
  }
})
