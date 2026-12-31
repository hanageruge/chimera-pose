import test from 'node:test'
import assert from 'node:assert/strict'
import {SPECIES, readWild, offspring} from '../out/page/lineage.js'
import {movesOf} from '../out/page/joints.js'
import {parseRecipe} from '../out/page/make.js'
import {run} from './lineage-engine.mjs'

const render = (s,x='man')=>run(s.r, 'hide',x,'pose/stand',s.e,s.w)
test('valid ranges, parent immutability and repeatability across generations',()=>{
  assert.equal(readWild({seed:0,ridge:11}),undefined)
  for (const s of Object.values(SPECIES)){
    const before=JSON.stringify(s)
    assert.deepEqual(readWild(s.w),s.w)
    const q=parseRecipe(s.r)
    for(const [k,v] of Object.entries(s.e)) if(!k.includes('free')) movesOf(k,q).forEach((m,j)=>{ assert(v[j]>=m.lo&&v[j]<=m.hi,k+' '+v[j]) })
    for(let i=0;i<9;i++) {
      const child=offspring(s,i,768)
      assert.deepEqual(child,offspring(s,i,768))
      assert.deepEqual(child.e,s.e)
      let cur=child
      for(let j=0;j<36;j++){cur=offspring(cur,i,j+1);parseRecipe(cur.r)}
      assert.equal(cur.w.generation,37)
    }
    assert.equal(JSON.stringify(s),before)
  }
})
for (const [id,s] of Object.entries(SPECIES)) test(id+' - both templates and all nine children',async()=>{
 const group=[await render(s),await render(s,'woman')]
 for(let i=0;i<9;i++) {
   const kid=offspring(s,i,2357)
   group.push(await render(kid))
 }
 assert.equal(new Set(group.map(m=>m.key)).size,11)
 for(const m of group){
  assert(m.box.every(Number.isFinite));assert(m.matrices.every(Number.isFinite))
  for (const k of ['plate','mane','pebble','skin']) {
   const g=m.geo[k];assert(g.P.length>0)
   assert(g.P.every(Number.isFinite)&&g.N.every(Number.isFinite))
   assert(g.F.every(i=>i*3<g.P.length))
   if(k==='skin')continue
   for(let i=0;i<g.W.length;i+=4) {
    assert.equal(g.W[i]+g.W[i+1]+g.W[i+2]+g.W[i+3],255)
    for(let j=0;j<4;j++) if(g.W[i+j]) assert(g.J[i+j]<m.matrices.length/16)
   }
  }
 }
})

// Compare the same anatomy with and without the species-specific rest-space map.
import {make,source} from '../load.mjs'
import {eyeLayout} from '../out/page/eyes.js'
function pair(sex,id,open) {
 const {data,bones,rig}=source(sex),r=SPECIES[id].r
 const recipe={...r,jaw:{...r.jaw,open}}
 return [undefined,id].map(species=>make(data,bones,rig,recipe,{skin:false,species}))
}
test('alien dome leaves eye placement and jaw hinge intact',()=>{
 for(const sex of ['man','woman']){
  const [base,alien]=pair(sex,'alien',sex==='man'?0:16)
  const eyes=source(sex).data.parts.find(p=>p.name==='eyes')
  assert.deepEqual(eyeLayout(alien,eyes),eyeLayout(base,eyes))
  assert.deepEqual(alien.info.jaw.axis,base.info.jaw.axis)
  const crown=[0,eyes.lo[1]+eyes.size[1]+.072,eyes.lo[2]-.082]
  const a=alien.info.jaw.head(crown),b=base.info.jaw.head(crown)
  assert(a[1]>b[1] && a[2]<b[2])
 }
})
test('burrow changes only the eight hand claws, keeping toe claws and bindings',()=>{
 for(const sex of ['man','woman']){
  const [base,burrow]=pair(sex,'burrow',0)
  assert.deepEqual(base.bones.J,burrow.bones.J)
  assert.deepEqual(base.bones.W,burrow.bones.W)
  const pieces=burrow.info.pieces
  assert.equal(pieces.filter(p=>p.kind==='toeclaw').length,10)
  assert.equal(pieces.filter(p=>p.kind==='fingerclaw').length,8)
  for(const p of pieces){
   const start=p.start*3,end=(p.start+p.count)*3
   const changed=burrow.bones.P.slice(start,end).some((v,i)=>v!==base.bones.P[start+i])
   assert.equal(changed,p.kind==='fingerclaw',p.kind)
  }
 }
})

test('one finish at a time matches the complete coat, including after switching',async()=>{
 const s=SPECIES.centaur
 const full=await render(s)
 let have=full.key
 for(const layer of ['mane','plate','pebble','mane']){
   const m=await run(s.r,'hide','man','pose/stand',s.e,s.w,{layer,have})
   assert.notEqual(m.key,have)
   have=m.key
   assert.deepEqual(m.geo[layer],full.geo[layer])
   assert.deepEqual(m.box,full.box)
   for(const other of ['mane','plate','pebble'])if(layer!==other)assert.equal(m.geo[other],undefined)
   const follow=await run(s.r,'hide','man','pose/stand',s.e,s.w,{layer,have,live:true})
   assert.equal(follow.geo,undefined)
   assert.deepEqual(follow.matrices,m.matrices)
 }
 const child=await run(s.r,'hide','man','pose/stand',s.e,s.w,{layer:'mane',thumbnail:true})
 assert.equal(child.geo.bones,undefined)
 assert.deepEqual(child.geo.mane,full.geo.mane)
 assert.deepEqual(child.samples,full.samples)
})
