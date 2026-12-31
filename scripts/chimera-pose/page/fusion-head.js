import { quadKit } from './quad-kit.js'
import { insert, quadHead, sockets } from './quad-head.js'
import { animalHead, placedHorns } from './animal.js'
import { headSurface, unpackHide } from './animal-hide.js'
import { face as eagle, feather } from './bird-mesh.js'
import { crown as cobra } from './snake-mesh.js'
import { jaws } from './fish-mesh.js'
import { portraitHead } from './fusion-human.js'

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

// Use the same CC0 bones, socket coordinates, cheek weights and exposed
// teeth as the humanoid editor. The bull is its broad-muzzled deer morph.
function mammalHead(kit,animals,face,size,hinge,seed){
  const bull=face==='bull',stag=face==='deer',kind=bull?'deer':face
  const id=bull?'minotaur':undefined
  const recipe={
    head:{kind,size,...(bull?{wide:1.38,deep:.78,tall:1.12}:{wide:1,deep:1,tall:1})},
    jaw:{size:1,wide:1,long:1,open:0},
    horns:bull?{kind:'straight',size:1.05,spread:1.08}:{kind:'antlers',size:.78,spread:.97}
  }
  const animal=animalHead({animals},recipe,[0,0,0],id)
  const {eyes,skull,jaw,map,jawMap}=animal,hide=animals[kind].hide
  const pair=sockets(kit,eyes.at,eyes.r,eyes.yaw,bull?.82:.93)
  const surface=headSurface(hide,animal,pair,stag?(seed||1):0,id)
  insert(kit.bones,skull,'head',null,map)
  insert(kit.bones,jaw,'jaw',null,jawMap)
  insert(kit.skin,surface,i=>{
    const w=surface.jawShare(i)
    return w<=0?'head':w>=1?'jaw':bind('head','jaw',w)
  },i=>surface.extra.subarray(3*i,3*i+3))
  if(surface.crowns){
    for(const tooth of surface.crowns)insert(kit.teeth,tooth,tooth.jaw?'jaw':'head')
  }else{
    const {show}=unpackHide(hide)
    // The tusks and trunk belong to the upper skull even at full gape.
    insert(kit.teeth,skull,'head',null,map,show.skull)
    insert(kit.teeth,jaw,'jaw',null,jawMap,show.jaw)
  }
  if(bull||stag)for(const beam of placedHorns(recipe,animal.horn,0,id)){
    insert(kit.bones,beam,'head')
    insert(kit.shown,beam,'head',i=>{
      const y=(beam.P[3*i+1]-animal.horn[1])/size
      return [.79-.62*Math.max(0,Math.min(1,y/(bull?.165:.27)))]
    })
  }
  // Use the actual condyle (distinct from the deer's shape pivot).
  return hinge.map((v,i)=>v-animal.axis[i])
}

// Transform the part and remap its two bone indices. Only the source pivot
// changes. Its mouth, teeth and eyes retain their precise original binds.
export function fitHead(l,kit,{s,face,size:h,h:head,j:jaw,origin,yaw,mammal,hinge,radius:R},animals){
  const q=quadKit({ids:['head','jaw'],preview:l.preview})
  const cos=Math.cos(yaw),sin=Math.sin(yaw)
  const rotate=([x,y,z])=>[x*cos+z*sin,y,z*cos-x*sin],at=(x,y,z)=>[x*h,y*h,z*h]
  const ref={points:{head:[0,0,0],jaw:hinge},headScale:h,hornScale:1,beak:1.09,layer:l.layer,w:{headScale:h,fang:1}}
  if(face==='human'){
    ref.w.enamel=l.w.enamel
    portraitHead(ref,q)
  }
  if(face==='bird')eagle(ref,q)
  if(face==='wolf')quadHead(ref,q)
  if(face==='triceratops')quadHead({...ref,dino:true},q,animals)
  if(face==='snake'||face==='wyrm')cobra(ref,q)
  if(face==='wyrm')dragon(q,at,h)
  if(face==='fish')shark(q,at,h)
  const offset=mammal?mammalHead(q,animals,face,h,hinge,l.seed):null
  const anchor=offset?add(origin,...rotate(offset)):origin
  for(const k of ['skin','paint','shown','bones','teeth','eyes']){
    const m=q[k],dest=kit[k],start=dest.P.length/3,n=m.P.length/3
    const size=m.extra.length/n
    for(let i=0;i<n;i++){
      const names={}
      for(let j=i*4;j<i*4+4;j++)if(m.W[j])names[m.J[j]?jaw:head]=m.W[j]
      dest.vertex(add(anchor,...rotate(m.P.slice(i*3,i*3+3))),names,m.extra.slice(size*i,size*i+size))
    }
    for(const i of m.F)dest.F.push(start+i)
  }
  for(const eye of q.eyeList)kit.eyeList.push({at:add(anchor,...rotate(eye.at)),look:rotate(eye.look),r:eye.r,joint:head})
  if(!s)kit.primaryEyeVertices=kit.eyes.P.length/3
  const n=s?'nape'+s:'neck', neck=l.points[n],human=l.w.frame==='human'
  if(mammal){
    // Bridge the rounded occiput to both the branching and upright
    // collars. The yaw transform keeps this overlap on the skull.
    const cap=add(origin,...rotate([0,.09*R,.26*R]))
    kit.skin.ball(cap,[.92*R,.85*R,.87*R],head,[.28,0,-.18],15,10)
    kit.bones.ball(cap,[.34*R,.38*R,.39*R],head)
  }
  if(s){
    // The outer heads branch from the upper chest. A curved cervical
    // column fills the whole distance, including under the jaw.
    const path=[l.points.chest,neck,...[.2,.4,.6,.8,1].map(t=>{
      const arch=Math.sin(Math.PI*t)
      return add(mix(neck,origin,t),Math.sign(neck[0])*.17*R*arch,(human?.023:.057)*arch,-.25*R*arch)
    })]
    const weight=i=>i===0?'chest':i===1?bind('chest',n,.51):i<5?n:bind(n,head,i===5?.28:.85)
    const width=mammal?[.79,1.28,1.05,.84,.78,.89,.64]:[.73,1.25,1.06,.9,.82,.85,.88]
    kit.skin.tube(path.map((p,i)=>[...p,R*width[i]]),weight,[.62,0,-.08],18)
    kit.bones.tube(path.map(p=>[...p,R*.23]),weight,null,8)
    for(let i=1;i<6;i++)kit.bones.ball(path[i],[.38,.29,.28].map(v=>v*R),weight(i))
  } else if(face==='human'){
    const base=l.points[head]
    kit.skin.tube([[...mix(neck,base,.83),R*1.15],[...base,R*1.19],[...origin,R*.93],[...add(origin,0,.043*h,0),R*.72]],
      i=>i===0?bind(n,head,.52):head,[.47,0,-.15],18)
    kit.bones.tube([[...base,.021*h],[...origin,.022*h],[...add(origin,0,.056*h,0),.029*h]],head,null,8)
  } else if(human){
    // Follow the taller skull right up from the gorget. The continuous
    // nape overlaps both the collar and the cranium during extension.
    const root=.066*l.w.girth
    const path=[0,.22,.45,.67,.86,1].map((f,i)=>{
      // A concave throat and round nape continue under the skull. Keep
      // the end ring well inside the occiput even for a small primate.
      if(mammal){
        const v=[root,.99*root,.57*root+.25*R,.19*root+.61*R,.84*R,.58*R][i]
        const z=R*(.18*f**5-.27*Math.sin(Math.PI*f))
        return [...add(mix(neck,origin,f),0,0,z),v,v*1.11]
      }
      const v=[root,.93*root,.68*root+.23*R,.29*root+.61*R,.92*R,.96*R][i]
      return [...add(mix(neck,origin,f),0,0,-.13*R*Math.sin(Math.PI*f)),v,v*1.09]
    })
    const weight=i=>i===0?bind('chest',n,.32):bind(n,head,[0,0,.06,.33,.75,1][i])
    kit.skin.tube(path,weight,[.29,0,-.19],20)
    kit.bones.tube(path.slice(2).map(([x,y,z,r])=>[x,y,z,.25*r]),i=>weight(i+2),null,9)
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
