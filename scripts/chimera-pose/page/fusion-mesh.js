import { horseMesh } from './fusion-horse.js'
import { sculptFore } from './fusion-fore.js'
import { bindSpine } from './fusion-spine.js'
// Shared rest frame for modular creatures. A cut at the waist is a true
// indexed seam. Necks, shoulder girdles and additional limbs use blended
// collars with one bone inside the host and one inside the moving branch.
import { quadBody } from './quad-body.js'
import { fitHead } from './fusion-head.js'
import { talonMesh } from './fusion-talons.js'
import { humanLegMesh } from './fusion-legs.js'
import { crossMesh } from './fusion-cross.js'
import { addFin } from './fusion-fin.js'
import { appendArms } from './fusion-arms.js'
import { sculpt as wings } from './fusion-wing.js'
import { sculpt as human } from './fusion-human.js'
import { sculpt as lower } from './fusion-tail.js'

const add=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z]
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const bind=(a,b,t)=>({[a]:1-t,[b]:t})
const horn=[.246,.139,.076],tip=[.76,.59,.39]
function branches(l,{bones,skin,paint}) {
  const leg=l.w.limbs==='legs',g=(leg?1.25:1)*(l.w.frame==='trike'?1.2:1)*Math.sqrt(l.w.girth)
  for(const side of ['L','R']){
    const s=side==='L'?1:-1,p=l.points,a='auxRoot'+side,b='auxBend'+side,c='auxTip'+side
    const chain=[mix(p.chest,p[a],.41),p[a],mix(p[a],p[b],.36),mix(p[a],p[b],.79),p[b],mix(p[b],p[c],.27),mix(p[b],p[c],.71),p[c]]
    const weights=['chest',bind('chest',a,.59),a,a,bind(a,b,.52),b,b,bind(b,c,.57)]
    for(const mesh of [skin,bones]){
      mesh.tube(chain.map((v,i)=>[...v,[.06,.089,.082,.051,.048,.066,.043,.032][i]*g*(mesh===bones?.35:1)]),i=>weights[i],[.62,0,.03],mesh===bones?8:15)
      for(const key of [a,b,c]){
        const r=(mesh===bones?.023:.045)*g
        mesh.ball(p[key],[r,r,r],key,[.47,0,.09])
      }
    }
    for(let i=-1;i<=1;i++){
      const x=.036*i*g*s,t=p[c],z=i===0?.023:0
      const finger=leg?[[...t,.027],[...add(t,x,-.017,.051),.037],[...add(t,x*1.39,-.029,.087+z),.029]]:
        [[...t,.028],[...add(t,x,.01,.053),.026],[...add(t,x*1.91,.043,.109+z),.022]]
      const u=finger.at(-1).slice(0,3)
      const claw=[...finger,[...add(u,x*.3,.004,.034),.015],[...add(u,x*.41,leg?-.035:-.071,.079),0]]
      skin.tube(finger,c,[.47,0,-.08],9)
      bones.tube(claw.map(([x,y,z,r])=>[x,y,z,r*.58]),c,null,7)
      paint.tube(claw.slice(2),c,i=>mix(horn,tip,i/2),9)
    }
  }
}
function joinTail(l,kit){
  if(!l.mirrorCoil){ lower(l,kit);return }
  // Only the asymmetric snake branch is mirrored. Remap the shared ellipse
  // so that reversing the tail never rewinds the human torso or the wings.
  const seam=l.waist
  l.waist=seam.map((_,i)=>seam[(48-i)%32])
  const ranges=Object.values(kit).filter(m=>m.P).map(m=>[m,m.P.length,m.F.length])
  lower(l,kit)
  l.waist=seam
  for(const [m,start,first] of ranges){
    for(let i=start;i<m.P.length;i+=3)m.P[i]*=-1
    for(let i=first;i<m.F.length;i+=3){const x=m.F[i+1];m.F[i+1]=m.F[i+2];m.F[i+2]=x}
  }
  for(const id of l.lower.line.slice(1)){
    l.points[id][0]*=-1
    const [pitch,turn]=l.moves[id]
    if(Array.isArray(pitch[1]))pitch[1][2]*=-1
    if(turn[0]==='uncoil')[turn[2],turn[3]]=[-turn[3],-turn[2]]
  }
}
export function sculpt(l,kit,animals){
  if(l.w.base==='horse'){
    if(l.beast)quadBody({...l.beast,preview:l.preview,layer:l.layer,seed:l.seed},kit)
    else human(l,kit)
    horseMesh(l,kit)
  }else if(l.cross)crossMesh(l,kit)
  else if(l.w.base==='human'||l.w.base==='talons'){
    if(l.beast)quadBody({...l.beast,preview:l.preview,layer:l.layer,seed:l.seed},kit)
    else human(l,kit)
    if(l.w.base==='talons')talonMesh(l,kit)
    else humanLegMesh(l,kit)
  }else if(l.beast)quadBody({...l.beast,preview:l.preview,layer:l.layer,seed:l.seed},kit)
  else { human(l,kit);joinTail(l,kit) }
  for(const face of l.faces)fitHead(l,kit,face,animals)
  if(l.w.wings!=='none')wings(l,kit)
  if(l.w.limbs==='arms'||l.w.limbs==='arms4')appendArms(l,kit)
  else if(l.w.limbs!=='none')branches(l,kit)
  addFin(l,kit)
  sculptFore(l,kit)
  bindSpine(l,kit)
}
