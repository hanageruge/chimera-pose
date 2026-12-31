// Shared rest frame for modular creatures. A cut at the waist is a true
// indexed seam. Necks, shoulder girdles and additional limbs use blended
// collars with one bone inside the host and one inside the moving branch.
import { quadKit } from './quad-kit.js'
import { quadBody } from './quad-body.js'
import { quadHead } from './quad-head.js'
import { face as eagle, feather } from './bird-mesh.js'
import { crown as cobra } from './snake-mesh.js'
import { jaws } from './fish-mesh.js'
import { sculpt as wings } from './fusion-wing.js'
import { sculpt as human } from './fusion-human.js'
import { sculpt as lower } from './fusion-tail.js'

const add=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z]
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const bind=(a,b,t)=>({[a]:1-t,[b]:t})
const horn=[.246,.139,.076],ink=[.026,.017,.019],tip=[.76,.59,.39]
function shark(kit,at,h){
  const section=[
    [-.23,.055,.066,-.082],[-.165,.232,.245,-.24],[-.06,.33,.337,-.31],
    [0,.354,.371,-.368],[.095,.358,.363,-.339],[.173,.354,.355,-.228],
    [.261,.342,.344,-.132],[.41,.313,.302,-.086],[.552,.275,.246,-.081],
    [.703,.218,.18,-.094],[.782,.186,.141,-.097],[.879,.111,.099,-.054],[.938,.066,.048,-.024],[.964,0,.013,.013]]
  kit.skin.tube(section.map(([z,r,t,b])=>[...at(0,(t+b)/2,z),r*h,(t-b)*h/2]),'head',[.53,0,.09],32)
  for(const s of [-1,1])for(let j=0;j<3;j++){
    const z=-.09+j*.054
    kit.paint.tube([[-.187,.284,.003],[.03,.345,.011],[.17,.296,.002]].map(([y,x,r])=>[...at(s*(x+j*.005),y,z),r*h]),'head',ink,7)
  }
  jaws(kit,null,at,h)
}

function dragon(kit,at,h){
  const {bones,paint,skin}=kit
  for(const s of [-1,1]){
    const spire=(x,y,z,k,flip)=>{
      const path=[]
      for(let i=0;i<=14;i++){
        const t=i/14
        path.push([...at(s*(x+k*(.17*t+.052*Math.sin(t*3.7))),y+k*(.13*t+.173*t*t+flip*.063*Math.sin(t*5)),z-.52*t*k),
          h*k*(.076*(1-t)**.8*(1+.076*(i%2)))])
      }
      paint.tube(path,'head',i=>mix(horn,tip,(i/14)**1.8),13)
      bones.tube(path.map(([x,y,z,r])=>[x,y,z,.78*r]),'head',null,8)
      skin.ball(path[0].slice(0,3),[.098,.081,.089].map(v=>v*k*h),'head',[.86,0,-.29])
    }
    spire(.118,.115,.039,1,1);spire(.165,.044,.014,.64,-1)
    for(let j=0;j<4;j++)spire(.155,.018-.021*j,.057+j*.016,.29+.053*j,-1)
    const brow=[[.047,.124,.28,.025],[.112,.141,.207,.038],[.175,.136,.108,.038],[.231,.163,-.089,0]]
    skin.tube(brow.map(([x,y,z,r])=>[...at(x*s,y,z),r*h]),'head',[.7,0,-.05],12)
  }
  for(let i=0;i<4;i++){
    const z=.319-i*.079,y=.079+i*.022
    paint.tube([[...at(0,y,z),.029*h],[...at(0,y+.058,z-.015),.02*h],[...at(0,y+.107,z-.062),0]],'head',i=>mix(horn,tip,.38*i))
  }
}

// Transform the part and remap its two bone indices. Only the source pivot
// changes. Its mouth, teeth and eyes retain their precise original binds.
function fitHead(l,kit,{s,face,size:h,h:head,j:jaw}){
  const q=quadKit({ids:['head','jaw']})
  const origin=l.points[head],angle=s?(s==='L'?1:-1)*.37:0,cos=Math.cos(angle),sin=Math.sin(angle)
  const rotate=([x,y,z])=>[x*cos+z*sin,y,z*cos-x*sin],at=(x,y,z)=>[x*h,y*h,z*h]
  const ref={points:{head:[0,0,0]},headScale:h,hornScale:1,beak:1.09,layer:l.layer,w:{headScale:h,fang:1}}
  if(face==='bird')eagle(ref,q)
  if(face==='wolf')quadHead(ref,q)
  if(face==='snake'||face==='wyrm')cobra(ref,q)
  if(face==='wyrm')dragon(q,at,h)
  if(face==='fish')shark(q,at,h)
  for(const k of ['skin','paint','shown','bones','teeth','eyes']){
    const m=q[k],dest=kit[k],start=dest.P.length/3,n=m.P.length/3
    const size=m.extra.length/n
    for(let i=0;i<n;i++){
      const names={}
      for(let j=i*4;j<i*4+4;j++)if(m.W[j])names[m.J[j]?jaw:head]=m.W[j]
      dest.vertex(add(origin,...rotate(m.P.slice(i*3,i*3+3))),names,m.extra.slice(size*i,size*i+size))
    }
    for(const i of m.F)dest.F.push(start+i)
  }
  for(const eye of q.eyeList)kit.eyeList.push({at:add(origin,...rotate(eye.at)),look:rotate(eye.look),r:eye.r,joint:head})
  const n=s?'nape'+s:'neck', neck=l.points[n],human=l.w.frame==='human'
  const R=({bird:.115,fish:.299,wolf:.129,wyrm:.118,snake:.117})[face]*h
  if(s){
    // The outer heads branch from the upper chest. A curved cervical
    // column fills the whole distance, including under the jaw.
    const path=[l.points.chest,neck,...[.2,.4,.6,.8,1].map(t=>add(mix(neck,origin,t),0,.05*Math.sin(Math.PI*t),0))]
    const weight=i=>i===0?'chest':i===1?bind('chest',n,.51):i<5?n:bind(n,head,i===5?.28:.85)
    kit.skin.tube(path.map((p,i)=>[...p,R*[.63,1.11,1,.85,.78,.81,.89][i]]),weight,[.62,0,-.08],18)
    kit.bones.tube(path.map(p=>[...p,R*.23]),weight,null,8)
    for(let i=1;i<6;i++)kit.bones.ball(path[i],[.38,.29,.28].map(v=>v*R),weight(i))
  } else if(human){
    const path=[.28,.59,.84,1].map((f,i)=>[...mix(neck,origin,f),[.052*l.w.girth,.047*l.w.girth,.73*R,.95*R][i]])
    kit.skin.tube(path,i=>bind(n,head,[0,.16,.53,1][i]),[.29,0,-.19],18)
  }
  if(face==='bird'&&!human){
    // A layered ruff follows the neck into the breast, not the wing roots.
    for(let j=0;j<4;j++)for(let i=0;i<19;i++){
      const t=(i+.47*(j%2))*Math.PI*2/19,x=Math.cos(t),y=Math.sin(t)
      const v=.97-.17*j, radius=R*(1+.103*j),p=mix(neck,origin,v)
      const a=add(p,radius*.72*x,radius*.75*y,0)
      const b=add(p,radius*1.22*x,radius*1.23*y-.053*h,-(.103+.014*j+.02*Math.sin(7*t))*h)
      feather(kit.paint,a,b,.038*h,bind(n,head,Math.max(0,.71-.264*j)),
        mix([.85,.77,.61],[.24,.138,.084],.112*j+.12*(i%3)),[x,y,0],null,.023*h)
    }
  }
}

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
export function sculpt(l,kit){
  if(l.beast)quadBody({...l.beast,preview:l.preview,layer:l.layer,seed:l.seed},kit)
  else { human(l,kit);joinTail(l,kit) }
  for(const face of l.faces)fitHead(l,kit,face)
  if(l.w.wings!=='none')wings(l,kit)
  if(l.w.limbs!=='none')branches(l,kit)
}
