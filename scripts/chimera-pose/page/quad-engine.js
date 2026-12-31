import { quadLayout } from './quad-layout.js'
import { quadKit } from './quad-kit.js'
import { quadBody } from './quad-body.js'
import { quadHead } from './quad-head.js'
import { quadNature } from './quad-nature.js'
import { quadSolve } from './quad-rig.js'

// One rest mesh per animal, shape and surface. Pose changes only send matrices.
export function quadEngine(normals,posed) {
  let last, start
  function makeQuad(layout,animals,key) {
    const kit=quadKit(layout)
    quadBody(layout,kit)
    quadHead(layout,kit,animals)
    if(layout.nature) quadNature(layout,kit)
    const geo={socket:true,natureKind:layout.nature}
    for(const name of ['bones','skin','eyes','teeth','shown','nature']) {
      if(kit[name].P.length)geo[name]=kit[name].finish(normals)
    }
    const b=geo.bones, n=b.P.length/3
    b.part=new Uint8Array(n);b.side=new Uint8Array(n);b.loadId=new Int16Array(n).fill(-1)
    for(let i=0;i<n;i++){
      const id=b.J[4*i]
      b.part[i]=id; b.side[i]=layout.ids[id].endsWith('R')?1:0
    }
    const report={quad:true,parts:layout.ids,loads:[],over:[]}
    return {key,geo,report,eyes:kit.eyeList}
  }
  return (job,animals)=>{
    const layout=quadLayout(job.w,job.layer)
    const shape=JSON.stringify([layout.dino,layout.span,layout.leg,layout.girth,layout.neckScale,
      layout.tailScale,layout.headScale,layout.hornScale,layout.ridge,layout.seed,layout.layer,layout.nature,layout.density,layout.growth])
    const key='quad'+shape+job.look+(job.look!=='bones'?'+':'')
    const m=last?.key===shape?last:makeQuad(layout,animals,shape)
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
      for(const g of [m.geo.skin,m.geo.shown,m.geo.teeth,job.look==='hide' && m.geo.nature]) if(g)all.push(sample(g,1,10))
      samples=new Float32Array(all.reduce((s,x)=>s+x.length,0))
      let at=0
      for(const a of all){samples.set(a,at);at+=a.length}
    }
    const part=new Uint8Array(proxyCount), side=new Uint8Array(proxyCount), load=new Int16Array(proxyCount).fill(-1)
    for(let i=0;i<proxyCount;i++){part[i]=B.part[i*5];side[i]=B.side[i*5]}
    const h=layout.ids.indexOf('head')*16
    const transform=([x,y,z],t)=>[0,1,2].map(i=>matrices[h+i]*x+matrices[h+i+4]*y+matrices[h+i+8]*z+t*matrices[h+i+12])
    const eyes=m.eyes.map(eye=>({at:transform(eye.at,1),look:transform(eye.look,0),r:eye.r}))
    const out={type:'result',id:job.id,key,matrices,report:m.report,box:job.live?null:box,air:0,samples,part,side,load,proxyCount,eyes}
    // Project the forefoot, not the hinge, onto the stage for a contact shadow.
    out.pads=['fingersL','fingersR','toesL','toesR'].map(id=>{
      const i=layout.ids.indexOf(id)
      return dots[i].at.map((x,k)=>x+matrices[16*i+8+k]*(layout.dino?.065:.05)-matrices[16*i+4+k]*layout.footY)
    })
    if(job.have!==key)out.geo={...m.geo,hide:job.look==='hide'}
    if(job.drag)out.edit=edit
    if(job.joints)Object.assign(out,{dots,sel,follow:{},pairs:1})
    return out
  }
}
