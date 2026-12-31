import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { presetFusion, slots, valueAt } from '../out/page/fusion.js'
import { animalLayout } from '../out/page/quad-engine.js'
import { readWild } from '../out/page/lineage.js'
import { createEngine } from '../out/page/engine.js'

function renderer() {
  let accept,reject,id=0
  const engine=createEngine(m=>m.type==='error'?reject(Error(m.message)):accept(m))
  const ready=new Promise((ok,fail)=>{
    accept=ok;reject=fail
    engine({type:'load',sex:'animals',animals:new Uint8Array(readFileSync(new URL('../out/site/data/animals.bin',import.meta.url)))})
  })
  return async(w,options={})=>{await ready;return new Promise((ok,fail)=>{
    accept=ok;reject=fail
    engine({type:'job',id:++id,w,look:'hide',layer:'pebble',...options})
  })}
}
const delta=(p,q)=>p.map((x,i)=>x-q[i])
const dot=(p,q)=>p.reduce((n,x,i)=>n+x*q[i],0)
const species=Object.keys(slots.face.choices)

test('all donor profiles have independent eye pairs and correctly oriented jaw pivots',()=>{
  for(const id of ['lamia','griffin','drake'])for(const face of species)for(const leftFace of species){
    const rightFace=species[(species.indexOf(leftFace)+3)%species.length]
    const w={...presetFusion(id).w,face,heads:'three',leftFace,rightFace}
    const l=animalLayout(w,'pebble')
    for(const [side,donor] of [['L',leftFace],['R',rightFace]]){
      const part=l.faces.find(f=>f.s===side)
      assert.equal(part.face,donor)
      const [,axis,,limit]=l.moves['bite'+side][0]
      assert.equal(limit,({human:18,bird:33,wolf:40,fish:38,wyrm:43,snake:44,deer:30,bull:30,mandrill:60,baboon:60,gorilla:50,mammoth:25,triceratops:35})[donor])
      assert.ok(Math.abs(dot(axis,delta(l.points[part.j],part.origin)))<1e-8)
      assert.ok((side==='L'?1:-1)*l.points[part.h][0]>0)
      for(const pose of l.poses)assert.ok((pose.e[part.j]?.[0]??0)<=limit)
    }
  }
})

test('human centre defaults to serpent side heads on pre-mix links',()=>{
  const w={...presetFusion('mermaid').w,heads:'three'}
  delete w.leftFace
  delete w.rightFace
  assert.deepEqual(animalLayout(w,'plate').faces.map(f=>f.face),['snake','snake'])
})

test('mixed heads retain their own eyes and jaw movement through replay and surface changes',async()=>{
  const run=renderer()
  for(const [id,face,leftFace,rightFace,nature] of [
    ['griffin','bull','gorilla','deer'],
    ['mermaid','triceratops','mammoth','mandrill','rock'],
    ['drake','baboon','bull','human'],
    ['lamia','fish','human','bird'],
    ['cerberus','human','wyrm','snake','roots'],
    ['hydra','wolf','human','fish','crystal'],
    ['mermaid','human','bird','wolf','rock']
  ]){
    const w=readWild(JSON.parse(JSON.stringify({...presetFusion(id).w,face,leftFace,rightFace,heads:'three',nature})))
    assert.equal(w.face,face)
    assert.equal(valueAt(w,'leftFace'),leftFace)
    assert.equal(valueAt(w,'rightFace'),rightFace)
    const m=await run(w),{parts}=m.report
    assert.equal(m.eyes.length,6)
    assert.ok(m.samples.every(Number.isFinite))
    const eyes=m.geo.eyes, primary=parts.indexOf('head')
    const counts=Object.fromEntries(['head','skullL','skullR'].map(k=>[parts.indexOf(k),0]))
    for(let i=0;i<eyes.J.length;i+=4)counts[eyes.J[i]]++
    assert.equal(eyes.primaryCount,counts[primary])
    assert.ok(Object.values(counts).every(n=>Number.isInteger(n)&&n>0))
    const moving=await run(w,{have:m.key,e:{biteL:[13]}})
    assert.equal(moving.geo,undefined)
    parts.forEach((key,i)=>{
      const matrix=v=>v.matrices.subarray(i*16,i*16+16)
      const equal=matrix(m).every((x,j)=>matrix(moving)[j]===x)
      assert.equal(equal,key!=='biteL',key)
    })
  }
})
