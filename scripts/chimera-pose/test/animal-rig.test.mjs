import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { animals, types, variant } from '../out/page/fauna.js'
import { animalLayout } from '../out/page/quad-engine.js'
import { QUADS } from '../out/page/quad-layout.js'
import { quadSolve } from '../out/page/quad-rig.js'
import { describeRig, fitAttachment, partitionPart } from '../out/page/rig-ports.js'
import { readWild } from '../out/page/lineage.js'
import { W } from '../page/words.js'
import { parseEdit, mirrorEdit } from '../pose-format.js'
import { run } from './lineage-engine.mjs'

const vec=p=>new Vector3(...p)
const dist=(a,b)=>vec(a).distanceTo(vec(b))
const rig=w=>animalLayout(w,'plate')
const draw=(w,e,have)=>run({},'hide','man','pose/stand',e,w,{layer:'plate',have})
for(const [id,animal] of Object.entries(animals)) {
  const {w}=animal, l=rig(w)
  test(id+' · every joint has controls, 6 poses survive links, variants have a valid graph',()=>{
    assert.equal(l.poses.length,6)
    assert.equal(l.ids.length,({bird:25,snake:41,fish:17})[id])
    for (const sel of l.ids) {
      const g=quadSolve(l,{sel}).sel
      assert.ok(l.names[sel]&&g.moves.length,sel)
      assert.ok(parseEdit({[sel]:[1]})?.[sel])
      for (const m of g.moves) assert.equal((l.words[m.key]??W.moves[m.key])?.length,3,m.key)
    }
    const all=new Set()
    for(const {e,name} of l.poses) {
      assert.ok(name)
      assert.deepEqual(parseEdit(e)??{},e)
      assert.deepEqual(mirrorEdit(mirrorEdit(e))??{},e)
      for(const [j,angles] of Object.entries(e)){
        angles.forEach((v,i)=>{
          const [,,lo,hi]=l.moves[j][i]
          assert.ok(v>=lo&&v<=hi, name+' '+j+' '+v)
        })
      }
      const mats=quadSolve(l,{e}).matrices
      assert.ok(mats.every(Number.isFinite))
      all.add(mats.join())
    }
    assert.equal(all.size,6)
    for(let i=0;i<9;i++){
      const x=variant(animal,i,10539)
      assert.equal(x.w.generation,1)
      assert.deepEqual(readWild(x.w),x.w)
    }
    const keys=Object.keys(types[id].knobs)
    assert.equal(keys.length,6)
    for(let mask=0;mask<64;mask++){
      const body={...w}
      keys.forEach((k,i)=>body[k]=mask&(1<<i)?1.25:.75)
      const v=rig(body)
      assert.deepEqual(Object.keys(describeRig(v)),Object.keys(l.mounts))
      for(const {e} of v.poses)assert.ok(quadSolve(v,{e}).matrices.every(Number.isFinite))
    }
  })
  test(id+' · every drag gets closer to its target and replays',()=>{
    const at=(q,id)=>q.dots.find(d=>d.id===id).at
    const initial=quadSolve(l)
    for(const key of Object.keys(l.handles)){
      const start=at(initial,key), to=start.map((x,i)=>x+[.034,.027,-.019][i])
      const q=quadSolve(l,{drag:{id:key,to}})
      assert.ok(dist(at(q,key),to)<dist(start,to),key)
      assert.deepEqual(quadSolve(l,{e:parseEdit(q.edit)}).matrices,q.matrices)
      if(key==='wingTipL'||key==='pecTipL')assert.deepEqual(at(q,key.slice(0,-1)+'R'),at(initial,key.slice(0,-1)+'R'))
    }
  })
  test(id+' · pose-only updates reuse the bind mesh, all influences are valid',async()=>{
    const m=await draw(w)
    assert.deepEqual(m.report.ports,describeRig(l))
    assert.equal(m.eyes.length,2)
    const decoded=readWild(Object.fromEntries(Object.entries(w).reverse()))
    assert.equal((await draw(decoded,{},m.key)).geo,undefined)
    for(const g of Object.values(m.geo).filter(g=>g?.P)){
      assert.ok(g.P.every(Number.isFinite)&&g.N.every(Number.isFinite))
      assert.ok(g.F.every(i=>i<g.P.length/3))
      assert.ok(g.J.every(i=>i<l.ids.length))
      for(let i=0;i<g.W.length;i+=4)assert.equal(g.W[i]+g.W[i+1]+g.W[i+2]+g.W[i+3],255)
    }
    for(const port of Object.values(m.report.ports)){
      let n=0
      for(const g of [m.geo.skin,m.geo.paint,m.geo.teeth].filter(Boolean)){
        const {inside,seam,outside}=partitionPart(g,l.ids,port)
        assert.equal(inside+seam+outside,g.F.length/3)
        n+=inside+seam
      }
      assert.ok(n>0,port.root)
    }
    for(const {e} of l.poses){
      const q=await draw(w,e,m.key)
      assert.equal(q.geo,undefined)
      assert.ok(q.box.every(Number.isFinite))
      assert.deepEqual(q.matrices,quadSolve(l,{e}).matrices)
    }
  })
}
test('mirrored coil follows the reflected spine under a pose and after URL round trip',async()=>{
  const w=animals.snake.w
  for(const {e} of rig(w).poses) {
    const a=await draw(w,e), b=await draw(w,parseEdit(mirrorEdit(e)),a.key)
    assert.notEqual(a.key,b.key)
    for(let i=0;i<a.samples.length;i++)assert.ok(Math.abs(a.samples[i]*(i%3===0?-1:1)-b.samples[i])<1e-5)
  }
})
test('fitted head tracks neck through tilt and yaw, wrong type and opposite side fail',()=>{
  const guest=describeRig(rig(animals.bird.w))
  for(const {w} of Object.values(QUADS)){
    const host=rig(w),ports=describeRig(host)
    const point=vec(guest.head.at)
    for(const e of [{},{neck:[15,-7,8]},{chest:[5,3,0],body:[3,31,0],neck:[-11,27,-14]}]){
      const {matrices,dots}=quadSolve(host,{e})
      const matrix=new Matrix4().fromArray(matrices,16*host.ids.indexOf(ports.head.owner))
      const t=fitAttachment(ports.head,guest.head,{matrix,scale:1.27,rotation:[.2,.1,0,.9]})
      assert.ok(point.clone().applyMatrix4(t).distanceTo(vec(dots.find(d=>d.id==='head').at))<1e-6)
    }
    assert.throws(()=>fitAttachment(ports.foreL,guest.wingL),/type/)
    assert.throws(()=>fitAttachment(ports.foreR,guest.wingL,{types:['wing']}),/side/)
    assert.ok(fitAttachment(ports.foreL,guest.wingL,{types:['wing']}).elements.every(Number.isFinite))
    assert.throws(()=>fitAttachment(ports.head,guest.head,{scale:0}),/scale/)
  }
})
