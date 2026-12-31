import test from 'node:test'
import assert from 'node:assert/strict'
import { presetFusion, readFusion } from '../out/page/fusion.js'
import { animalLayout } from '../out/page/quad-engine.js'
import { quadSolve } from '../out/page/quad-rig.js'
import { mirrorEdit } from '../out/page/pose-format.js'
import { run } from './lineage-engine.mjs'

const model=(frame,base)=>readFusion({...presetFusion('griffin').w,frame,base,face:'fish',wings:'none'})
const render=(w,e={},have='')=>run({},'hide','man','pose/stand',e,w,{have,layer:'plate'})
function deformed(m,i,M){
  const v=[0,0,0]
  for(let j=i*4;j<i*4+4;j++)if(m.W[j]){
    const h=16*m.J[j]
    for(let k=0;k<3;k++){
      let x=M[h+12+k]
      for(let n=0;n<3;n++)x+=m.P[i*3+n]*M[h+n*4+k]
      v[k]+=x*m.W[j]/255
    }
  }
  return v
}
for(const [frame,base] of [['human','paws'],['human','saur'],['wolf','fish'],['wolf','snake'],['trike','fish'],['trike','snake']]){
  test('crossed lower body keeps a working tail and only its actual feet · '+frame+' '+base,async()=>{
    const w=model(frame,base),l=animalLayout(w,'plate'),human=frame==='human'
    assert.equal(w.base,base)
    const rest=await render(w)
    const tip=human?'tail2':base==='fish'?'caudal':'spine8'
    assert.ok(rest.report.parts.includes(tip))
    assert.equal(rest.report.parts.includes('hipL'),human)
    assert.equal(rest.pads.length,2)
    const m=rest.geo.skin
    for(const x of [m.P,m.N,...rest.pads])assert.ok(x.every(Number.isFinite))
    const edit={[tip]:[9,-12]}
    const posed=await render(w,edit,rest.key)
    assert.equal(posed.geo,undefined)
    const index=rest.report.parts.indexOf(tip)
    let count=0
    for(let i=0;i<m.W.length;i++)if(m.J[i]===index&&m.W[i]>80){
      const v=deformed(m,i>>2,rest.matrices),u=deformed(m,i>>2,posed.matrices)
      if(Math.hypot(...u.map((x,j)=>x-v[j]))>.001)count++
    }
    assert.ok(count>10,'the end of the tail deforms')
    if(human){
      for(const pose of l.poses){
        const {dots}=quadSolve(l,{e:pose.e})
        const low=Math.min(...dots.filter(d=>/^toes/.test(d.id)).map(d=>d.at[1]-l.footY))
        assert.ok(Math.abs(low-l.crossFloor)<.0017,'a planted sole in '+pose.name)
      }
    }
    if(base==='snake'){
      const reflected=await render(w,mirrorEdit(edit),rest.key)
      assert.notEqual(reflected.key,rest.key)
      const i=16*index,M=posed.matrices,N=reflected.matrices
      for(let j=i;j<i+16;j++){
        const sign=((j%4===0)!==(j-i<4))?-1:1
        assert.ok(Math.abs(M[j]-sign*N[j])<1e-5,'mirrored tail transforms')
      }
    }
  })
}
