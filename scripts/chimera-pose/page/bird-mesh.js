// Original raptor. Each feather is a closed lenticular blade with a raised
// shaft. The bases follow the skeleton, leaving the flight feathers free to
// overlap as the wing folds. All distances are in the common bind frame.
import { sockets } from './quad-head.js'

const add=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z]
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const scale=(a,x)=>a.map(v=>v*x)
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const unit=a=>scale(a,1/Math.hypot(...a))
const blend=(a,b,t)=>t<=0?a:t>=1?b:{[a]:1-t,[b]:t}
const dark=[.016,.023,.038], ink=[.037,.055,.082], blue=[.076,.134,.19]
const rust=[.32,.146,.056], honey=[.72,.356,.074], gold=[.96,.566,.115]
const bone=[.81,.706,.508], cream=[.81,.8,.718], pearl=[.46,.53,.56]
const barred=[[0,0],[.13,.58],[.37,.93],[.58,1],[.67,.94],[.713,.91],[.766,.85],[.799,.815],[.9,.61],[.97,.34],[1,0]]
const lance=[[0,0],[.22,.84],[.54,1],[.8,.66],[1,0]]
export function feather(mesh,a,b,w,bind,col,normal=[0,1,0],bar=null,bow=.02,sweep=0){
  const d=unit(b.map((v,i)=>v-a[i])),u=unit(cross(normal,d)),v=cross(d,u)
  const rows=bar?barred:lance
  let prev
  for(let i=0;i<rows.length;i++){
    const [t,k]=rows[i], arch=4*t*(1-t), c=mix(a,b,t),ring=[]
    const shade=bar&&i>=5&&i<=6?bar:col
    for(let j=0;j<(k?8:1);j++){
      const q=j*Math.PI/4, x=Math.cos(q),y=Math.sin(q)
      const width=sweep*arch+w*k*x*(1+.11*x)
      const depth=bow*arch+w*k*(.106*y-.095*x*x+(j===2?.055:0))
      const point=c.map((z,r)=>z+u[r]*width+v[r]*depth)
      const light=(.53+.47*Math.min(1,t*2.6))*(1-.27*Math.abs(x))
      const dye=scale(shade,light)
      const colour=j===2?mix(dye,bone,bar ? .18 : .085):dye
      ring.push(mesh.vertex(point,typeof bind==='function'?bind(t):bind,colour))
    }
    if(prev)for(let j=0;j<8;j++){
      const p=prev[j%prev.length],q=prev[(j+1)%prev.length]
      const r=ring[j%ring.length],s=ring[(j+1)%ring.length]
      if(p!==q)mesh.tri(p,q,r)
      if(r!==s)mesh.tri(q,s,r)
    }
    prev=ring
  }
}

function skeleton(l,{bones}){
  const p=l.points
  const rod=(a,b,r,k,off=[0,0,0])=>bones.tube([[...a,r*1.32],[...add(mix(a,b,.2),...off),r],[...add(mix(a,b,.66),...off),r*.8],[...b,r*1.17]],k,null,8)
  const spine=(a,b,n,r)=>{
    for(let i=0;i<n;i++){
      const c=mix(p[a],p[b],i/n)
      rod(c,mix(p[a],p[b],(i+1)/n),r,a)
      bones.ball(c,[1.42*r,1.3*r,r],a,null,8,5)
    }
  }
  spine('tail0','tail1',4,.013)
  rod(p.tail1,add(p.tail1,0,-.032*l.tailScale,-.076*l.tailScale),.012,'tail1')
  rod(p.body,p.tail0,.029,'body')
  spine('body','chest',5,.025)
  spine('chest','neck',4,.02)
  spine('neck','head',6,.016)
  const keel=add(p.chest,0,-.16,.112)
  bones.tube([[...p.body,.015],[...add(p.body,0,-.125,.116),.072,.035],[...keel,.068,.063],[...add(keel,0,.09,.017),.019]],'chest')
  for(const s of [1,-1]){
    const f=s===1?'L':'R',hip=p['hip'+f],wing=p['wing'+f]
    rod(p.body,hip,.031,'body')
    rod(p.chest,wing,.019,'chest')
    rod(keel,wing,.017,'chest',[.014*s,0,.035])
    rod(wing,add(p.chest,.102*s,.025,-.182),.015,'chest')
    for(let i=0;i<6;i++){
      const c=mix(p.body,p.chest,.24+i*.15),r=l.girth*s*(.109+.011*i)
      bones.tube([[...c,.008],[...add(c,.6*r,.016,-.028),.009],
        [...add(c,r,-.04,-.016),.008],[...add(c,r*.89,-.111,.072),.006],
        [...mix(keel,add(p.body,0,-.125,.116),1-i*.16),.007]],'chest',null,7)
    }
    for(const [a,b,r] of [['hip','knee',.025],['knee','ankle',.018],['ankle','toes',.013],
      ['wing','wingElbow',.024],['wingElbow','wingWrist',.014],['wingWrist','wingTip',.012]]){
      const from=p[a+f],end=p[b+f]
      rod(from,end,r,a+f)
      bones.ball(from,[r*1.53,r*1.53,r*1.53],a+f,null,9,6)
      if(a==='wingElbow'||a==='wingWrist')rod(from,end,.01,a+f,[0,0,-.044*l.span])
      if(a==='knee')rod(add(from,.016*s,0,0),mix(from,end,.76),.006,a+f,[.015*s,0,0])
    }
    const outer=p['wingTip'+f]
    rod(outer,add(outer,.115*s*l.span,.01,0),.008,'wingTip'+f)
    rod(p['wingWrist'+f],add(p['wingWrist'+f],.094*s,0,.055),.009,'wingWrist'+f)
  }
}

export function wing(l,{skin,paint},s){
  const p=l.points,f=s===1?'L':'R',w=l.span
  const ids=['wing','wingElbow','wingWrist','wingTip'].map(k=>k+f)
  const [A,B,C,D]=ids,[a,b,c,d]=ids.map(k=>p[k])
  const k=.098*Math.sqrt(w*l.girth)
  const near=add(a,-s*.102*l.girth,-.052,-.024)
  // Continuous leading edge with a heavier deltoid and the carpal point.
  const at=[near,a,mix(a,b,.37),mix(a,b,.78),b,mix(b,c,.24),mix(b,c,.75),c,mix(c,d,.24),mix(c,d,.8),d,add(d,s*.045*w,0,-.01)]
  const weights=['chest',blend('chest',A,.74),A,blend(A,B,.09),blend(A,B,.5),B,blend(B,C,.12),blend(B,C,.5),C,C,blend(C,D,.6),D]
  skin.tube(at.map((x,i)=>{
    const r=k*[.72,1.08,1,.82,.83,.76,.61,.61,.48,.36,.29,.11][i]
    return [...x,r,r*.91]
  }),i=>weights[i],i=>[.45,0,.21-i*.03],13)
  // Primary vanes form a fan. Increasing separation of the outer tips
  // gives the characteristic fingered silhouette even at thumbnail size.
  for(let i=0;i<10;i++){
    const t=i/9, angle=(-.095+1.37*t),len=w*(.57+.148*Math.sin(t*Math.PI*1.5))
    const root=mix(d,c,t*.89)
    const end=add(root,s*len*Math.cos(angle),w*(.069-.508*t+.016*Math.cos(i*2)), -len*Math.sin(angle))
    const bind=blend(C,D,Math.max(0,Math.min(1,1.6-2.18*t)))
    const color=mix(ink,blue,.12+.47*t)
    feather(paint,add(root,0,-.011*i*.19,0),end,.061*w,bind,color,[0,1,0],mix(rust,bone,.36+.11*(i%3)),.022*w,.03*s*w)
  }
  // Secondary fan, anchored to the ulna; its bases inherit elbow flexion.
  for(let i=0;i<13;i++){
    const t=i/12, ab=t<.49, u=ab?t/.49:(t-.49)/.51
    const root=ab?mix(a,b,u):mix(b,c,u)
    const bind=ab?blend(A,B,Math.max(0,u*1.7-.85)):blend(B,C,Math.max(0,u*1.94-1.16))
    const end=[s*(Math.abs(a[0])+.862*w*t),root[1]-(.28+.178*t)*w-.075*Math.sin(t*3.14),-.376-.145*w*Math.sin(t*2.53)]
    feather(paint,add(root,0,-.011,0),end,(.092-.004*t)*w,bind,mix(blue,ink,t*.72),[0,1,0],mix(pearl,bone,.46),.037*w,.014*w*s)
  }
  // Pale underwing coverts read from the front and overlap the secondary bases.
  for(let i=0;i<19;i++){
    const t=i/18,j=Math.min(2,Math.floor(t*3)),u=t*3-j
    const root=mix([a,b,c][j],[b,c,d][j],u)
    const from=add(root,0,-.49*k*(1-.65*t),k*(.87-.63*t))
    const end=add(root,s*w*(.069+.205*t*t),-(.221-.074*t+.017*Math.sin(4*i))*w,-.177*w)
    const weight=blend(ids[j],ids[j+1],Math.max(0,u*1.6-.72))
    const tint=mix(i%2?bone:cream,blue,.25+.61*t)
    feather(paint,from,end,.061*w,weight,tint,[0,-.7,.7],null,.039*w)
  }
  // Two overlapping ranks of coverts hide the roots on the dorsal surface.
  for(let tier=0;tier<2;tier++)for(let i=0;i<17;i++){
    const t=i/16,j=Math.min(2,Math.floor(3*t)),u=t*3-j
    const orig=mix([a,b,c][j],[b,c,d][j],u)
    const point=add(orig,0,k*(1-.7*t)*(.44+tier*.39),0)
    const end=add(point,s*w*(.045+t*t*.3)*(.99-.4*tier),-(.21+.046*t-.083*tier)*w,-(.385-.145*tier)*(1-.5*t*t)*w)
    const bind=blend(ids[j],ids[j+1],Math.max(0,u*1.6-.72))
    const color=tier?mix(rust,pearl,.12+.42*t):mix(ink,blue,.53+.37*Math.cos(i))
    feather(paint,point,end,(.077-.014*tier)*w,bind,color,[0,1,0],null,.03*w)
  }
}

function foot(l,{paint,skin,bones},s){
  const f=s>0?'L':'R',p=l.points
  const [A,B,C,D,E]=['hip','knee','ankle','toes','talon'].map(k=>k+f)
  const [a,b,c,d]=[A,B,C,D].map(k=>p[k]),g=Math.sqrt(l.girth)
  skin.tube([[...a,.091*g],[...mix(a,b,.45),.109*g],[...b,.084*g],[...mix(b,c,.46),.067*g],[...c,.035]],
    i=>[blend('body',A,.43),A,blend(A,B,.48),B,B][i],[.31,0,.2],13)
  for(let i=0;i<9;i++){
    const a=i*.61-1.62,x=s*Math.sin(a),z=Math.cos(a)
    const root=add(b,.064*x,.051,.067*z)
    const end=add(mix(b,c,.78),.073*x,-.028,.087*z)
    feather(paint,root,end,.044,blend(A,B,.84),mix(ink,pearl,i%2 ? .19 : .29),[x,0,z],null,.04)
  }
  for(let i=-2;i<=2;i++){
    const r=add(mix(b,c,.35),.05*s,-.013,i*.019)
    feather(paint,r,add(r,.016*s,-.135,-.062+i*.02),.036,B,ink,[s,0,0],null,.02)
  }
  paint.tube([[...c,.033],[...mix(c,d,.38),.026],[...mix(c,d,.83),.022],[...d,.033]],i=>i===3?blend(C,D,.4):C,honey)
  for(let i=1;i<7;i++){
    const t=i/8,r=.034-.01*t
    paint.ball(mix(c,d,t),[r,.021,r],C,i%2?mix(honey,rust,.29):honey,8,5)
  }
  paint.ball(d,[.052,.034,.046],D,honey)
  for(let i=-1;i<=2;i++){
    const back=i===2,dx=back?-.025*s:s*i*.07, z=back?-.121:.182-.03*Math.abs(i)
    const mid=add(d,dx*.5,.001,z*.48),end=add(d,dx,.002,z*.86)
    const k=back?D:E
    const digit=[[...d,.022],[...mid,.019],[...end,.014]]
    const weight=j=>j===0?D:j===1?blend(D,k,.54):k
    paint.tube(digit,weight,i=>i===2?rust:honey,9)
    bones.tube(digit.map(([x,y,z,r])=>[x,y,z,.54*r]),weight,null,7)
    const claw=[[...end,.016],[...add(end,dx*.12,.004,z*.16),.014],
      [...add(end,dx*.2,-.012,z*.29),.01],[...add(end,dx*.24,-.036,z*.315),.006],
      [...add(end,dx*.22,-.058,z*.233),0]]
    paint.tube(claw,k,dark,9)
    bones.tube(claw,k,null,7)
  }
}

export function face(l,kit){
  const {skin,paint,bones}=kit,p=l.points,S=l.headScale, beak=l.beak
  const pt=(x,y,z)=>add(p.head,x*S,y*S,z*S)
  const bill=([y,z,r,h])=>[...pt(0,y,.111+(z-.111)*beak),r*S,(h??r)*S]
  const upper=[[.01,.097,.066,.058],[.008,.145,.071,.063],[.009,.19,.054,.055],
    [.006,.232,.036,.045],[-.011,.261,.026,.033],[-.041,.276,.018,.024],
    [-.069,.278,.011,.013],[-.098,.264,.001]].map(bill)
  const lower=[[-.048,.098,.055,.031],[-.055,.151,.057,.028],[-.054,.208,.042,.019],
    [-.049,.24,.022,.012],[-.044,.259,0]].map(bill)
  paint.tube(upper,'head',i=>[rust,honey,gold,honey,mix(honey,ink,.54),ink,dark,dark][i],16)
  paint.tube(lower,'jaw',i=>i<3?rust:ink,14)
  paint.tube([[-.044,.114,.051,.015],[-.04,.165,.047,.009],[-.042,.226,.028,.006],[-.046,.245,0]].map(bill),'jaw',[.158,.039,.029],10)
  for(const [path,id] of [[upper,'head'],[lower,'jaw']])bones.tube(path.map(([x,y,z,r,h])=>[x,y,z,.83*r,.82*h]),id,null,11)
  bones.ball(pt(0,.004,.016),scale([.102,.095,.121],S),'head')
  skin.ball(pt(0,.009,.014),scale([.132,.122,.153],S),'head',[.15,0,.9],23,15)
  sockets(kit,pt(.094,.017,.108),.033*S,.84,.86)
  for(const s of [1,-1]){
    const near=(x,y,z)=>pt(x*s,y,z)
    const brow=[[.029,.04,.157,.016],[.072,.046,.133,.022],[.115,.059,.084,.023],[.124,.068,.015,.019],[.143,.064,-.091,.002]]
    const ridge=brow.map(([x,y,z,r])=>[...near(x,y,z),S*r])
    paint.tube(ridge,'head',i=>i<2?bone:cream,10)
    bones.tube(ridge.slice(0,4),'head',null,8)
    paint.ball(near(.06,.021,.111+.066*beak),scale([.006,.008,.017],S),'head',dark,9,6)
    // Back-swept ivory eyebrows and a charcoal stripe below the eye.
    for(let j=0;j<7;j++){
      const t=j/6
      feather(paint,near(.094+.018*t,.08-.139*t,.079), near(.128+.027*Math.sin(3*t),.1-.24*t,-.154+.097*t),
        .034*S,'head',j===3||j===4?ink:mix(cream,bone,t),[s,0,0],null,.017*S)
    }
  }
  for(let i=-4;i<=4;i++){
    const x=i*.019,dy=.037*(i/4)**2
    feather(paint,pt(x,.048,.161-dy),pt(x*1.32,.15-dy,-.057),.027*S,'head',mix(cream,bone,.12+.14*(i%2)),[0,1,0],null,.047*S)
  }
  for(let i=-4;i<=4;i++){
    const x=i*.024, y=.124-.039*(i/4)**2
    feather(paint,pt(x,y-.061,.131),pt(x*1.38,y+.034,-.233+.021*Math.abs(i)),.03*S,'head',i%2?bone:cream,[0,1,0],null,.047*S)
  }
}

export function sculpt(l,kit){
  const {points:p,girth:g,headScale:S,tailScale:t}=l
  const {skin,paint}=kit
  skeleton(l,kit)
  const trunk=[add(p.tail0,0,0,-.063),p.tail0,p.body,mix(p.body,p.chest,.48),p.chest,p.neck,mix(p.neck,p.head,.56),p.head]
  const radii=[.018,.12*g,.18*g,.214*g,.237*g,.175*g,.139*S,.11*S]
  const bind=['tail0',blend('tail0','body',.59),'body',blend('body','chest',.38),'chest',blend('chest','neck',.4),'neck',blend('neck','head',.76)]
  skin.tube(trunk.map((at,i)=>[...at,radii[i],radii[i]*[1,1.14,1.1,1.16,1.12,1.08,1.04,1][i]]),
    i=>bind[i],i=>[.12,0,i>=5?.79:.14],24)
  // Paired pectorals and layered gorget taper into the breast.
  for(const s of [1,-1]){
    skin.ball(add(p.chest,.082*s*g,-.062,.046),[.129*g,.202*g,.184*g],'chest',[.26,0,.38],16,10)
    for(let i=0;i<8;i++){
      const a=i*.36, x=Math.sin(a)*s,z=Math.cos(a)
      const from=add(p.neck,x*.105*S,.069,z*.12*S)
      const to=add(p.neck,x*.183*g,-.18-.038*(i%2),z*.13*g-.018)
      feather(paint,from,to,.05*g,blend('neck','chest',.41),i%2?pearl:bone,[x,0,z],null,.058)
    }
    for(let row=0;row<2;row++)for(let i=0;i<6;i++){
      const a=.26*i+.13*row,x=s*Math.sin(a),z=Math.cos(a)
      const root=add(p.chest,.17*g*x,-.018-row*.059,.019+.166*g*z)
      const end=add(p.chest,.21*g*x,-.175-row*.052-.014*Math.cos(i*2),.156*g*z-.005-row*.048)
      feather(paint,root,end,.043*g,'chest',mix(blue,bone,.17+.12*Math.cos(i*3+row)),[x,0,z],null,.066*g)
    }
    wing(l,kit,s)
    foot(l,kit,s)
  }
  for(let i=-6;i<=6;i++){
    const a=i*.073,k=Math.cos(a)
    const start=add(p.tail0,.012*i,.012,0)
    const end=add(p.tail0,.65*t*Math.sin(a),-.288*t*k-.004*Math.abs(i),-.689*t*k)
    feather(paint,start,end,.066*t,u=>blend('tail0','tail1',Math.max(0,Math.min(1,(u-.22)*3))),mix(blue,ink,Math.abs(i)/6),[0,1,0],bone,.022)
  }
  face(l,kit)
}
