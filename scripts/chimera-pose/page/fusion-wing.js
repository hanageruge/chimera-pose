// The feathered wing uses our own raptor. The dragon is built between
// articulated, tapering finger rays. No external mesh or texture.
import { plan as bird } from './bird-plan.js'
import { placeVane } from './fusion-wing-plan.js'
import { wing, feather } from './bird-mesh.js'

const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const add=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z]
const mix=(a,b,t)=>t<=0?a:t>=1?b:{[a]:1-t,[b]:t}
const clamp=t=>Math.max(0,Math.min(1,t))
const ink=[.024,.018,.032],umber=[.19,.063,.031],ochre=[.54,.256,.092],ivory=[.78,.684,.494]
const segments=['wing','wingElbow','wingWrist','wingTip']

function weights(a,b,t){
  const both={}
  for(const [w,k] of [[a,1-t],[b,t]]){
    if(!k)continue
    if(typeof w==='string')both[w]=(both[w]||0)+k
    else for(const [id,x] of Object.entries(w))both[id]=(both[id]||0)+k*x
  }
  return both
}

// A bridge remains on the torso as the wing flaps. Both heads of the
// scapular strut sink into the torso so they cannot float off on a roll.
function girdle(l,{bones,skin},s,ids,points){
  const [a,b,c,d]=points,[A,B,C,D]=ids
  const {girth=1,span=1,frame,wings}=l.w
  const k=l.wingFit.size, human=frame==='human',bat=wings==='bat'
  const anchor=add(a,-a[0]*.56,human ? -.062*span : -.073*girth,human ? .066*girth : -.093*span)
  const radius=Math.min(.098*k,.122*girth)
  const rod=(from,to,r,bind,bow=0)=>{
    bones.tube([[...from,r*1.42],[...add(lerp(from,to,.2),0,0,bow*.64),r],
      [...add(lerp(from,to,.77),0,0,bow),r*.81],[...to,r*1.25]],bind,null,9)
  }
  rod(anchor,a,.022*k,'chest')
  rod(add(anchor,0,human?-.061*span:-.024,human ? .014 : -.09*span),a,.012*k,'chest',-.02*k)
  skin.tube([[...anchor,radius*.61],[...lerp(anchor,a,.48),radius*.84],[...a,radius],
    [...lerp(a,b,.19),radius*.87]],i=>i<2?'chest':i===2?mix('chest',A,.54):A,[.32,0,-.06],14)
  for(const [i,r] of [.025,.018,.012].entries()){
    rod(points[i],points[i+1],r*k,ids[i])
    bones.ball(points[i],[r*k*1.53,r*k*1.53,r*k*1.53],ids[i],null,10,6)
  }
  rod(b,c,.009*k,B,-.043*k)
  if(!bat){
    rod(c,d,.009*k,C,-.03*k)
    rod(d,add(d,s*.091*k,.047*k,-.021*k),.009*k,D)
    rod(c,add(c,s*.067*k,.05*k,.047*k),.01*k,C)
  }
}

function plume(l,kit,s,[A], [a,b]){
  const base=bird({})
  const {paint,skin}=kit,starts=[skin.P.length,paint.P.length]
  wing(base,kit,s)
  for(const [j,m] of [skin,paint].entries()){
    for(let i=starts[j];i<m.P.length;i+=3){
      const pos=placeVane(l.wingFit,s,a,base.points[A],m.P.slice(i,i+3))
      m.P[i]=pos[0];m.P[i+1]=pos[1];m.P[i+2]=pos[2]
    }
  }
  const k=l.wingFit.size
  // Mantle feathers overlap the root and conceal the harness at the back.
  for(let i=0;i<10;i++){
    const t=i/9,root=lerp(a,b,t*.83)
    const end=add(root,s*(.06+.042*t)*k,-.14*k,-(.25+.055*t)*k)
    feather(paint,add(root,0,.04*k,-.023*k),end,.054*k,
      mix('chest',A,Math.min(1,.48+t)),lerp(ochre,ivory,.34+.22*Math.cos(i*2.7)),[0,1,0],null,.065*k)
  }
}

// The edge curves use the same bind weights as the fingers. There are
// no rigid quads between joints. The shader renders both membrane faces.
function membrane(paint,u,v,bite,k,s,accent){
  const n=11,m=n
  function sample(t,h){
    const wave=Math.sin(h*Math.PI)
    const f=t*(1-bite*wave*t*t)
    const a=u(f),b=v(f)
    const p=lerp(a.p,b.p,h),w=weights(a.w,b.w,h)
    const bow=k*4*f*(1-f)*wave*(.04+.009*Math.cos(6*h*Math.PI))
    return {p:add(p,s*bow*.12,-bow*.59,-bow),w}
  }
  let prev=[]
  const edge=[]
  for(let i=0;i<=n;i++){
    const t=i/n,ring=[]
    for(let j=0;j<=(i?m:0);j++){
      const h=j/m,{p,w}=sample(t,h)
      const glow=Math.sin(Math.PI*h)**.63*Math.sin(Math.PI*t*.89)**.82
      const veins=.061*Math.cos(h*19+t*3)+.032*Math.cos(h*43-t*4)
      const pigment=lerp([.066,.021,.042],accent,clamp(glow+veins-.12))
      const color=i===n?lerp(ink,umber,.23):pigment
      ring.push(paint.vertex(p,w,color))
      if(i===n)edge.push({p,w})
    }
    if(i)for(let j=0;j<m;j++){
      const a=prev[j%prev.length],b=prev[(j+1)%prev.length],c=ring[j],d=ring[j+1]
      if(a!==b)paint.tri(a,b,c)
      paint.tri(c,b,d)
    }
    prev=ring
  }
  if(bite)paint.tube(edge.map(({p})=>[...p,.0056*k]),i=>edge[i].w,umber,6)
}

function dragon(l,kit,s,ids,points){
  const {paint,bones,skin}=kit
  const [a,b,c,d]=points,[A,B,C,D]=ids,k=l.wingFit.size
  const at=(x,y,z)=>add(a,s*x*k,y*k,z*k)
  const sections=[a,lerp(a,b,.25),lerp(a,b,.75),b,lerp(b,c,.28),lerp(b,c,.74),c]
  const binds=[mix('chest',A,.62),A,A,mix(A,B,.5),B,B,mix(B,C,.5)]
  skin.tube(sections.map((v,i)=>[...v,[.09,.097,.064,.056,.052,.04,.049][i]*k]),i=>binds[i],[.65,0,-.13],13)
  // Shoulders have swept spurs, and a re-curved thumb crowns the carpus.
  function horn(origin,delta,r,bind,claw=false){
    const path=[0,.25,.52,.8,1].map(t=>{
      const [x,y,z]=delta
      return [...add(origin,k*s*x*t,k*(y*t+.29*r*Math.sin(t*Math.PI)),k*(z*t+(claw?-.055:.024)*Math.sin(t*Math.PI))),
        r*k*(1-t)**.78]
    })
    paint.tube(path,bind,i=>[ink,umber,ochre,ivory,ivory][i],9)
    bones.tube(path,bind,null,7)
  }
  for(let j=0;j<4;j++){
    const u=.24+.196*j,r=.037-.004*j
    horn(lerp(a,b,u),[-.049,.103-.012*j,-.105],r,A)
  }
  horn(b,[-.045,.061,-.159],.033,B)
  horn(c,[-.063,.173,.04],.044,C,true)
  bones.ball(d,[.021*k,.021*k,.021*k],D,null,8,5)
  // The long leading digit hinges at D. The remaining three digits splay
  // from the wrist and follow the terminal fan in decreasing proportions.
  const tips=[at(1.98,.408,-.355),at(1.823,.012,-.659),
    at(1.446,-.209,-.901),at(.968,-.241,-1.014),at(.53,-.162,-.812)]
  const rays=tips.map((tip,j)=>t=>{
    if(j===0){
      const h=.536
      const p=t<=h?lerp(c,d,t/h):lerp(d,tip,(t-h)/(1-h))
      const arc=Math.sin(Math.PI*(t<=h?t/h:(t-h)/(1-h)))
      return {p:add(p,s*.017*k*arc,k*.044*arc,0),w:mix(C,D,clamp((t-h+.089)/.178))}
    }
    const v=lerp(c,tip,t),arc=4*t*(1-t)
    return {p:add(v,k*s*(.082-.017*j)*arc,k*(.046-.013*j)*arc,k*.06*arc),
      w:mix(C,D,[0,.51,.28,.108,0][j]*t)}
  })
  for(const [j,ray] of rays.entries()){
    const at=Array.from({length:12},(_,i)=>ray(i/11))
    const radius=i=>k*(j ? .023 : .041)*(1-.78*i/11)
    const ring=at.map(({p},i)=>[...p,radius(i)])
    paint.tube(ring,i=>at[i].w,i=>lerp(ink,umber,(i%4===0 ? .76 : .24)),9)
    bones.tube(at.map(({p},i)=>[...p,radius(i)*.63]),i=>at[i].w,null,7)
    for(const i of [3,6,9]){
      const r=radius(i)*1.25
      skin.ball(at[i].p,[r,r,r],at[i].w,[.69,0,-.16],8,5)
    }
    horn(tips[j],[.057-.015*j,-.072,-.038],radius(11)*1.22/k,at[11].w)
  }
  const line=(p,q,P,Q)=>t=>({p:lerp(p,q,t),w:weights(P,Q,t)})
  for(let i=0;i<4;i++)membrane(paint,rays[i],rays[i+1],.135+.015*i,k,s,
    lerp([.49,.095,.053],[.242,.047,.074],i/4))
  // Close the trailing edge against a chest-bound fold behind the girdle.
  // The two panels on either side of the elbow share their straight edge.
  const {frame,span=1,girth=1}=l.w
  const h=frame==='human'?add(a,-a[0]*.52,-.237*span,.02*girth):
    add(a,-a[0]*.46,-.058*girth,-.267*span)
  membrane(paint,rays[4],line(c,b,C,B),0,k,s,[.36,.068,.055])
  membrane(paint,line(b,tips[4],B,C),line(b,h,B,'chest'),.18,k,s,[.29,.044,.039])
  membrane(paint,line(b,h,B,'chest'),line(b,a,B,A),0,k,s,[.17,.038,.047])
}

export function sculpt(l,kit){
  if(l.w.wings==='none')return
  for(const s of [1,-1]){
    const ids=segments.map(id=>id+(s>0?'L':'R')),points=ids.map(id=>l.points[id])
    girdle(l,kit,s,ids,points)
    if(l.w.wings==='bat')dragon(l,kit,s,ids,points)
    else plume(l,kit,s,ids,points)
  }
}
