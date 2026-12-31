import test from 'node:test'
import assert from 'node:assert/strict'
import { presetFusion, exchange, signature, options, stations, coreCount } from '../out/page/fusion.js'
import { mirrorEdit } from '../out/page/pose-format.js'
import { run } from './lineage-engine.mjs'

const render = ({r,w,t}, e={}, have='') =>
  run(r, 'hide', 'man', 'pose/stand', e, w, {have, layer:t==='fur'?'mane':t==='smooth'?'pebble':'plate'})

function checkGeometry({geo,report:{parts},eyes,matrices}, w) {
  assert.equal(eyes.length, w.heads==='three'?6:2)
  assert.equal(matrices.length,16*parts.length)
  assert.ok(geo.bones && geo.skin && geo.eyes)
  const missing=new Set(parts)
  for(const [name,g] of Object.entries(geo)){
    if(!g?.P)continue
    const {P,N,F,J,W}=g, n=P.length/3
    assert.ok(Number.isInteger(n) && n>0 && F.length>0 && F.length%3===0,name)
    assert.equal(N.length,P.length)
    assert.equal(J.length,n*4)
    assert.equal(W.length,n*4)
    for(const a of [P,N,g.extra??[]])assert.ok(a.every(Number.isFinite),name)
    const used=new Uint8Array(n)
    for(const i of F){
      if(!Number.isInteger(i)||i<0||i>=n)assert.fail(name+' invalid triangle index '+i)
      used[i]=1
    }
    for(let i=0;i<W.length;i+=4){
      if(W[i]+W[i+1]+W[i+2]+W[i+3]!==255)assert.fail(name+' total skin weight at vertex '+i/4)
      for(let j=i;j<i+4;j++)if(W[j]){
        if(J[j]>=parts.length)assert.fail(name+' invalid joint at vertex '+i/4)
        // A bone drawn in skeleton mode is not proof of a moving surface.
        if(name!=='bones' && used[i/4])missing.delete(parts[J[j]])
      }
    }
  }
  assert.deepEqual([...missing],[], 'joints with no visible weighted faces')
}

// Find the waist by its actual rest coordinates. A duplicate ring might
// look continuous at rest but would leave an open border in the index mesh.
function checkWaist({geo:{skin:{P,F,J,W}},report:{parts}},girth) {
  const seam=new Map(),body=parts.indexOf('body')
  for(let i=0;i<P.length;i+=3){
    if(Math.abs(P[i+1])>1e-7)continue
    const x=P[i]/(.146*girth),z=P[i+2]/(.109*girth)
    if(Math.abs(x*x+z*z-1)>1e-5)continue
    const k=(32+Math.round(Math.atan2(z,x)*16/Math.PI))%32
    assert.ok(!seam.has(k),'duplicate waist index at slot '+k)
    seam.set(k,i/3)
    for(let j=4*i/3;j<4*i/3+4;j++)if(W[j])assert.equal(J[j],body)
  }
  assert.equal(seam.size,32)
  const slot=new Map([...seam].map(([i,v])=>[v,i]))
  const above=new Uint16Array(32),below=new Uint16Array(32),firstRow=new Set()
  for(let i=0;i<F.length;i+=3)for(let j=0;j<3;j++){
    const a=slot.get(F[i+j]), b=slot.get(F[i+(j+1)%3])
    if(a===undefined||b===undefined)continue
    const third=F[i+(j+2)%3],y=P[3*third+1]
    assert.notEqual(y,0,'unexpected waist cap')
    if(y<0){assert.equal(b,(a+1)%32);below[a]++;firstRow.add(third)}
    else {assert.equal(a,(b+1)%32);above[b]++}
  }
  for(const n of [...above,...below])assert.equal(n,1,'each seam edge must have two opposing faces')
  // The lower mesh appends one full ring immediately after the torso.
  // Use its actual seam neighbours: hands can extend below waist height.
  assert.equal(firstRow.size,32)
  const start=Math.min(...firstRow)
  assert.equal(Math.max(...firstRow)-start,31)
  return start
}

// Same column-major four-weight deformation used to draw the actual vertex.
function deform({P,J,W},i,M) {
  const x=P[3*i],y=P[3*i+1],z=P[3*i+2],out=[0,0,0]
  for(let j=i*4;j<i*4+4;j++)if(W[j]){
    const k=16*J[j]
    for(let d=0;d<3;d++)out[d]+=W[j]/255*(x*M[k+d]+y*M[k+d+4]+z*M[k+d+8]+M[k+d+12])
  }
  return out
}

function checkMotion(rest,moved,id) {
  const joint=rest.report.parts.indexOf(id)
  assert.ok(joint>=0,id)
  if(/[LR]$/.test(id)){
    const other=id.slice(0,-1)+(id.endsWith('L')?'R':'L')
    const offset=16*rest.report.parts.indexOf(other)
    assert.ok(offset>=0,other)
    assert.deepEqual(moved.matrices.subarray(offset,offset+16),rest.matrices.subarray(offset,offset+16),other+' must stay put')
  }
  let travel=0
  for(const [name,g]of Object.entries(rest.geo)){
    if(!g?.P||name==='bones')continue
    const seen=new Uint8Array(g.P.length/3)
    for(const i of g.F){
      if(seen[i])continue
      seen[i]=1
      let bound=false
      for(let j=4*i;j<4*i+4;j++)if(g.W[j]&&g.J[j]===joint)bound=true
      if(!bound)continue
      const a=deform(g,i,rest.matrices), b=deform(g,i,moved.matrices)
      const delta=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
      if(delta>.001)travel++
      if(travel>=12)return
    }
  }
  assert.fail(id+' did not move its visible surface')
}

const edits={
  griffin:'wingL',lamia:'spine18',mermaid:'pecFinL',
  drake:'wingL',cerberus:'skullL',hydra:'skullL'
}
for(const [id,joint] of Object.entries(edits))test('fusion geometry · '+id,async()=>{
  const s=presetFusion(id)
  const rest=await render(s)
  checkGeometry(rest,s.w)
  const lowerStart=s.w.frame==='human'?checkWaist(rest,s.w.girth):null
  const edit={[joint]:[11,6]}
  const current=await render(s,edit,rest.key)
  assert.equal(current.key,rest.key)
  assert.equal(current.geo,undefined,'pose changes should reuse the uploaded buffers')
  assert.ok(current.matrices.every(Number.isFinite) && current.samples.every(Number.isFinite))
  checkMotion(rest,current,joint)

  const reflected=await render(s,mirrorEdit(edit),current.key)
  if(id==='lamia'){
    assert.notEqual(reflected.key,rest.key)
    checkGeometry(reflected,s.w)
    assert.equal(checkWaist(reflected,s.w.girth),lowerStart)
    // The coil is asymmetric. It must change handedness at the waist
    // without reflecting the untouched armature or the human torso.
    const a=rest.geo.skin,b=reflected.geo.skin
    assert.equal(a.P.length,b.P.length)
    assert.deepEqual(a.W,b.W)
    assert.deepEqual(a.J,b.J)
    let compared=0
    for(let i=0;i<a.P.length/3;i++){
      if(i<lowerStart){
        for(let j=3*i;j<3*i+3;j++)assert.equal(a.P[j],b.P[j])
        continue
      }
      assert.ok(a.P[3*i]===-b.P[3*i] && a.P[3*i+1]===b.P[3*i+1] && a.P[3*i+2]===b.P[3*i+2],
        'reflected bind vertex '+i)
      const p=deform(a,i,current.matrices),q=deform(b,i,reflected.matrices)
      assert.ok(Math.hypot(p[0]+q[0],p[1]-q[1],p[2]-q[2])<1e-5,'reflected coil vertex '+i)
      compared++
    }
    assert.ok(compared>100)
    const rebuilt=await render(s,edit,reflected.key)
    assert.equal(rebuilt.key,rest.key)
    assert.deepEqual(rebuilt.geo.skin,rest.geo.skin)
  }else{
    assert.equal(reflected.key,rest.key)
    assert.equal(reflected.geo,undefined)
    if(id==='mermaid'){
      const actual=await render(s,mirrorEdit(edit))
      checkWaist(actual,s.w.girth)
      assert.deepEqual(actual.geo.skin,rest.geo.skin)
    }
    checkMotion(rest,reflected,joint.replace(/L$/,'R'))
  }
})

test('fusion geometry · change the lower body under a winged torso',async()=>{
  const s=presetFusion('mermaid')
  const w=exchange(s.w,'wings','bird')
  const first=await render({...s,w})
  const snake=exchange(w,'base','snake')
  const second=await render({...s,w:snake},{},first.key)
  assert.notEqual(second.key,first.key)
  for(const m of [first,second]){
    checkWaist(m,w.girth)
    assert.ok(m.report.ports.wingL && m.report.ports.wingR)
  }
  assert.ok(first.report.ports.caudal && !second.report.ports.caudal)
  assert.ok(second.report.parts.includes('spine21'))
})

// Build every compatible mesh on demand. Keep the short suite suitable for quick edits.
if(process.env.CHIMERA_ALL_MESHES==='1')test('fusion geometry · every compatible structure',async()=>{
  const all=new Set()
  async function visit(w,keys=Object.keys(stations)) {
    if(keys.length){
      const [key,...rest]=keys
      for(const value of options(w,key))await visit(exchange(w,key,value),rest)
      return
    }
    const id=signature(w)
    try{
      const model=await render({r:{},w,t:['fur','smooth','scales'][all.size%3]})
      checkGeometry(model,w)
      if(w.frame==='human')checkWaist(model,w.girth)
      all.add(id)
    }catch(error){throw new Error(id,{cause:error})}
  }
  await visit(presetFusion('griffin').w)
  assert.equal(all.size,coreCount)
})
