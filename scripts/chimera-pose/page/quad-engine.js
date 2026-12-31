import { quadLayout } from './quad-layout.js'
import { quadKit } from './quad-kit.js'
import { quadBody } from './quad-body.js'
import { quadHead } from './quad-head.js'
import { quadNature } from './quad-nature.js'
import { types, isSpecies, dimensions } from './fauna.js'
import { describeRig } from './rig-ports.js'
import { sculpt as bird } from './bird-mesh.js'
import { sculpt as fish } from './fish-mesh.js'
import { sculpt as snake } from './snake-mesh.js'
import { quadChains, quadSolve } from './quad-rig.js'

import { sculpt as fusion } from './fusion-mesh.js'
const sculptors={bird,fish,snake,fusion}
const quadMounts={
  head:['neck','head','head'],tail:['body','tail0','tail'],
  foreL:['chest','shoulderL','leg'],foreR:['chest','shoulderR','leg'],
  legL:['body','hipL','leg'],legR:['body','hipR','leg']
}
export function animalLayout(w,layer){
  if(!isSpecies(w))return {...quadLayout(w,layer),chains:quadChains,mounts:quadMounts}
  const model=types[w.id].plan({...w,...dimensions(w)})
  return {...model,kind:w.id,ids:Object.keys(model.points),seed:w.seed,layer}
}
// The coil is already handed in the bind pose. Reflect its surface, winding
// and tangent-dependent pitch axes as well as the angles in mirrorEdit.
function reflectCoil(layout,kit) {
  for(const p of Object.values(layout.points))p[0]*=-1
  for(const moves of Object.values(layout.moves))for(const m of moves){
    if(Array.isArray(m[1]))m[1][2]*=-1
    if(m[0]==='coil') [m[2],m[3]]=[-m[3],-m[2]]
  }
  for(const eye of kit.eyeList){eye.at[0]*=-1;eye.look[0]*=-1}
  for(const {P,F} of Object.values(kit)){
    if(!P)continue
    for(let i=0;i<P.length;i+=3)P[i]*=-1
    for(let i=0;i<F.length;i+=3){const t=F[i+1];F[i+1]=F[i+2];F[i+2]=t}
  }
}
// One rest mesh per animal, shape and surface. Pose changes only send matrices.
export function quadEngine(normals,posed) {
  let last, start
  function makeQuad(layout,animals,key,reflect) {
    const kit=quadKit(layout)
    if(layout.kind==='fusion')layout.mirrorCoil=reflect
    if(layout.kind) sculptors[layout.kind](layout,kit)
    else {
      quadBody(layout,kit)
      quadHead(layout,kit,animals)
      if(layout.nature) quadNature(layout,kit)
    }
    if(reflect&&layout.kind==='snake') reflectCoil(layout,kit)
    const geo={socket:true,natureKind:layout.nature}
    for(const name of ['bones','skin','eyes','teeth','shown','nature','paint']) {
      if(kit[name].P.length)geo[name]=kit[name].finish(normals)
    }
    const b=geo.bones, n=b.P.length/3
    b.part=new Uint8Array(n);b.side=new Uint8Array(n);b.loadId=new Int16Array(n).fill(-1)
    for(let i=0;i<n;i++){
      const id=b.J[4*i]
      b.part[i]=id; b.side[i]=layout.ids[id].endsWith('R')?1:0
    }
    const report={animal:true,quad:!layout.kind,ports:describeRig(layout),parts:layout.ids,loads:[],over:[]}
    return {key,geo,report,eyes:kit.eyeList}
  }
  return (job,animals)=>{
    const reflect=(job.w.id==='snake'||job.w.base==='snake') && !!job.e?.mirror?.[0]
    // Link decoding normalizes the same fields in a different insertion order.
    const shape=JSON.stringify([Object.keys(job.w).filter(k=>!['locks','mode','generation'].includes(k)).sort().map(k=>[k,job.w[k]]),job.layer,reflect])
    const key='animal'+shape+job.look+(job.look!=='bones'?'+':'')
    const layout=last?.key===shape?last.layout:animalLayout(job.w,job.layer)
    const m=last?.key===shape?last:{...makeQuad(layout,animals,shape,reflect),layout}
    if(!job.thumbnail)last=m
    // Always solve from pointer-down, so rounding can't accumulate while dragging.
    if(job.drag) {
      if(start?.serial!==job.drag.serial || start?.key!==shape) start={key:shape,serial:job.drag.serial,e:job.e}
      job={...job,e:start.e}
    } else start=null
    const {matrices,dots,sel,edit}=quadSolve(layout,job)
    const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
    const sample=(g,step,stride)=>posed(matrices,g.P,g.J,g.W,step,box,stride)
    const B=m.geo.bones
    let samples=job.live?new Float32Array(0):sample(B,5,5)
    const proxyCount=samples.length/3
    if(!job.live) {
      const all=[samples]
      for(const g of [m.geo.skin,m.geo.shown,m.geo.teeth,m.geo.paint,job.look==='hide' && m.geo.nature]) if(g)all.push(sample(g,1,10))
      samples=new Float32Array(all.reduce((s,x)=>s+x.length,0))
      let at=0
      for(const a of all){samples.set(a,at);at+=a.length}
    }
    const part=new Uint8Array(proxyCount), side=new Uint8Array(proxyCount), load=new Int16Array(proxyCount).fill(-1)
    for(let i=0;i<proxyCount;i++){part[i]=B.part[i*5];side[i]=B.side[i*5]}
    const transform=([x,y,z],t,joint='head')=>{
      const h=layout.ids.indexOf(joint)*16
      return [0,1,2].map(i=>matrices[h+i]*x+matrices[h+i+4]*y+matrices[h+i+8]*z+t*matrices[h+i+12])
    }
    const eyes=m.eyes.map(eye=>({at:transform(eye.at,1,eye.joint),look:transform(eye.look,0,eye.joint),r:eye.r}))
    const out={type:'result',id:job.id,key,matrices,report:m.report,box:job.live?null:box,air:0,samples,part,side,load,proxyCount,eyes}
    // Project the forefoot, not the hinge, onto the stage for a contact shadow.
    if(layout.kind==='fish'||job.w.base==='fish')out.air=.24
    if(layout.kind==='bird' && (Math.abs(edit.body?.[0]??0)>5 || (edit.wingL?.[0]??0)>22))out.air=.28
    if(!layout.kind||layout.beast)out.pads=['fingersL','fingersR','toesL','toesR'].map(id=>{
      const i=layout.ids.indexOf(id)
      return dots[i].at.map((x,k)=>x+matrices[16*i+8+k]*(layout.dino?.065:.05)-matrices[16*i+4+k]*(layout.beast??layout).footY)
    })
    if(job.have!==key)out.geo={...m.geo,hide:job.look==='hide'}
    if(job.drag)out.edit=edit
    if(job.joints)Object.assign(out,{dots,sel,follow:{},pairs:1})
    return out
  }
}
