// Hybrid lower bodies. Reuse the bind-space waist ring and existing shoulders.
// The pelvis forks into two open thigh loops with a shared perineal saddle.
import { quadBody, strut } from './quad-body.js'
import { sail } from './fish-mesh.js'
import { sculpt as human } from './fusion-human.js'

const mix=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f)
const offset=([x,y,z],a,b,c)=>[x+a,y+b,z+c]
const whole=(a,b,t)=>t<=0?a:t>=1?b:{[a]:1-t,[b]:t}
const tau=Math.PI*2
const join=(m,prev,row)=>{
  for(let i=0;i<row.length;i++){
    const k=(i+1)%row.length
    m.tri(prev[i],prev[k],row[i]);m.tri(prev[k],row[k],row[i])
  }
}
export function pelvis(l,{skin}){
  const g=l.w.girth
  let prev=l.waist
  for(const [y,rx,rz,back,drop,blend] of [
    [-.028,.155,.114,.002,0,0],[-.053,.174,.122,.009,.003,.05],
    [-.086,.193,.121,.014,.013,.17],[-.117,.196,.101,.012,.049,.39]
  ]){
    const row=prev.map((_,i)=>{
      const a=tau*i/32,x=Math.cos(a),z=Math.sin(a)
      const v=[rx*x*g,(y-drop*z*z)*g,(rz*z-back)*g]
      return skin.vertex(v,whole('body',x>0?'hipL':'hipR',Math.abs(x)*blend),[.51,0,-.09])
    })
    join(skin,prev,row)
    prev=row
  }
  const saddle=[]
  for(let j=1;j<8;j++){
    const t=j/8
    saddle.push(skin.vertex([0,-(.166+.029*Math.sin(t*Math.PI))*g,(.089-.202*t)*g],'body',[.35,0,-.48]))
  }
  return {L:[...prev.slice(24),...prev.slice(0,9),...saddle],R:[...prev.slice(8,25),...saddle.reverse()]}
}

// A long metatarsus, folded hock and load-bearing toes distinguish these legs
// from scaled human feet. All transverse rings are part of the same skin.
function digitigrade(l,{skin,bones,paint},s,prev){
  const d=l.w.base==='saur', g=l.w.girth, k=s==='L'?1:-1
  const keys=['hip'+s,'knee'+s,'ankle'+s,'toes'+s]
  const [H,K,A,T]=keys.map(id=>l.points[id])
  const scale=Math.sqrt(g), bulk=d?1.18:1
  const foot=scale*(d?1.34:1),y=l.crossFloor
  const rows=[
    [0,.21,.085,.111,-.016,0], [0,.34,.086,.115,-.01,0],
    [0,.51,.082,.108,.002,.02], [0,.71,.064,.083,.011,.04],
    [0,.89,.053,.067,.008,.26], [0,1,.052,.065,0,.5],
    [1,.10,.056,.071,-.006,.77],[1,.26,.057,.084,-.021,1],
    [1,.46,.054,.076,-.024,1.02],[1,.67,.039,.054,-.023,1.05],
    [1,.84,.034,.046,-.014,1.26],[1,1,.037,.045,-.012,1.5],
    [2,.16,.035,.042,-.009,1.82],[2,.34,.032,.037,0,2],
    [2,.6,.033,.042,.003,2.06],[2,.82,.044,.059,.011,2.42],
    [2,1,.066,.095,.019,2.9],[2,1,.074,.106,.024,3,.036],
    [2,1,.07,.1,.024,3,.007],[2,1,.057,.086,.024,3,0]
  ]
  for(const [seg,u,rx,rz,dz,at,height] of rows){
    const a=seg===0?H:seg===1?K:A,b=seg===0?K:seg===1?A:T
    const p=mix(a,b,u)
    if(height!==undefined)p[1]=y+height
    const i=Math.floor(at),id=whole(keys[i],keys[i+1],at-i)
    const w=scale*bulk*(seg===2&&d?1+.135*u:1)
    const row=prev.map((_,n)=>{
      const angle=tau*(n/24+(k>0?-1/3:1/6))
      const x=Math.cos(angle),z=Math.sin(angle)
      const radius=1+.046*Math.cos(4*angle)*Math.sin(Math.PI*u)
      const point=offset(p,x*rx*w*radius,0,(z*rz*radius+dz)*w)
      return skin.vertex(point,id,[.46+.25*z,0,.12-.46*seg/2])
    })
    join(skin,prev,row)
    prev=row
  }
  const sole=skin.vertex([T[0],y,T[2]],keys[3],[.22,0,-.54])
  for(let i=0;i<prev.length;i++)skin.tri(prev[i],prev[(i+1)%prev.length],sole)

  const boneWidth=d?.027:.022
  const pelvisBase=[0,-.09*g,-.02*g]
  const iliac=[k*.132*g,-.064*g,-.062*g]
  if(k>0)strut(bones,[0,0,0],pelvisBase,.027,'body')
  strut(bones,pelvisBase,iliac,.036,'body',1.47)
  strut(bones,iliac,H,.03,'body')
  strut(bones,H,K,boneWidth*1.34,keys[0])
  strut(bones,K,A,boneWidth,keys[1])
  strut(bones,offset(K,k*.022,0,-.024),offset(A,k*.022,0,-.014),boneWidth*.49,keys[1])
  strut(bones,A,T,boneWidth*.84,keys[2])
  bones.ball(offset(K,0,0,.04),[.02,.023,.015],keys[1])
  if(d){
    for(const [pt,sx,sy,sz,bone] of [[K,.057,.061,.054,1],[A,.039,.038,-.046,2]]){
      skin.ball(offset(pt,0,0,sz*scale),[sx*scale,sy*scale,.04*scale],keys[bone],[.77,.18,-.23])
    }
    for(let j=0;j<4;j++){
      const at=mix(K,A,.21+.155*j)
      const rim=x=>offset(at,k*x*scale,0,-.055*scale)
      skin.tube([[...rim(.022),.028],[...rim(.056),.029],[...offset(rim(.093),0,.04,-.036),0]],keys[1],[.7,.18,-.28],8)
    }
  }
  // Four spreading digits for a paw, three heavy recurved talons for a saurian.
  const count=d?3:4
  for(let n=0;n<count;n++){
    const j=n*2/(count-1)-1, tip=(1-.18*j*j)*foot
    const at=(x,h,z)=>[T[0]+j*x*foot,y+h,T[2]+z*tip]
    const m=at(.059,.036,.111),t=at(.077,.031,.164)
    const width=(d?.029:.023)*foot
    skin.tube([[...at(.026,.046,.04),width,.028],[...at(.047,.045,.082),width*1.19,.041],
      [...m,width*1.15,.036],[...at(.07,.031,.14),width,.031],[...t,width*.71,.019]],keys[3],[.43,0,-.28],12)
    const claw=[[...at(.067,.043,.129),width*.61],[...at(.074,.048,.156),width*.64],
      [...at(.082,.044,.183),width*.44],[...at(.086,.029,.199),width*.27],[...at(.088,.006,.204),0]]
    paint.tube(claw,keys[3],i=>mix([.165,.071,.036],[.73,.541,.299],i/4),10)
    strut(bones,T,m,.011*foot,keys[3])
    strut(bones,m,t,.009*foot,keys[3])
    bones.tube(claw.map(([x,y,z,r])=>[x,y,z,r*.58]),keys[3],null,7)
  }
}

// Fit a trailing, flexible column rather than extruding a rigid tail ornament.
function trailing(l,kit){
  const {skin,bones}=kit
  const {points:p,w}=l, human=w.frame==='human',snake=w.base==='snake'
  const fish=w.base==='fish', d=w.frame==='trike', cat=w.base==='paws'
  const scale=Math.sqrt(w.girth), body=human?(cat?.063:.085):d?.293:.173
  const line=l.tailLine??['tail0','tail1','tail2']
  if(snake&&l.mirrorCoil){
    for(const id of line)p[id][0]*=-1
    l.tailTip[0]*=-1
  }
  const knots=[mix(p.body,p.tail0,human?.46:.29),...line.map(id=>p[id]),l.tailTip]
  const count=knots.length-1
  const units=['body',...line]
  const path=[],binds=[],centers=[],radii=[]
  const stride=l.preview?4:7
  for(let j=0;j<=count*stride;j++){
    const i=Math.min(count-1,Math.floor(j/stride)),f=j/stride-i
    const a=knots[i],b=knots[i+1],prev=knots[i-1]??a,next=knots[i+2]??b
    const center=a.map((v,k)=>v+f*f*(3-2*f)*(b[k]-v)+.5*f*(1-f)*((1-f)*(b[k]-prev[k])-f*(next[k]-v)))
    const u=Math.max(0,(j/stride-1)/(count-1))
    const attached=w.fin&&w.fin!=='plain'
    const base=cat?(.84+.46*Math.sin(Math.PI*u))*(1-(attached?.81:.94)*u**5):
      human?1-(attached?.76:.96)*u**.94:snake?1-.947*u**1.55:1-.87*u**1.38
    const size=body*scale*base
    const radius=size*(i===0?.68+f*.32:1)
    const ratio=fish?1+.26*Math.sin(Math.PI*u):1
    const t=Math.min(count-1,Math.max(0,j/stride-.5)),m=Math.floor(t)
    const id=whole(units[m],units[m+1],t-m)
    path.push([...center,radius/ratio,radius*ratio])
    binds.push(id);centers.push(center);radii.push(radius)
  }
  // Shade in the transported section itself so the dark back and lighter
  // underside follow every bend. The material changes, not the joint map.
  const first=skin.P.length/3
  skin.tube(path,i=>binds[i],[.42,0,-.03],l.preview?14:24)
  const sides=(skin.P.length/3-first-2)/path.length
  for(let i=0;i<path.length;i++)for(let j=0;j<sides;j++){
    // Each nonzero tube starts and ends with a single fan centre.
    const h=3*(first+i*sides+(i?1:0)+j)
    const height=(skin.P[h+1]-path[i][1])/path[i][4]
    const belly=Math.max(0,-height)
    const axis=(i/stride)*Math.PI
    const chevron=Math.max(0,Math.cos(2.31*axis+2.67*height))**2
    const band=chevron*(.29+.71*Math.max(0,height))*(snake?1:.43)
    skin.extra[h]=.43+.31*height+.37*band
    skin.extra[h+2]=.86*belly-.27*Math.max(0,height)-.53*band
  }
  for(let j=0;j<path.length-1;j+=2){
    const end=Math.min(j+2,path.length-1),r=radii[j]
    strut(bones,centers[j],centers[end],r*.217,binds[j])
    if(!human&&j>stride*.5){
      const x=centers[j]
      bones.tube([[...x,.11*r],[...offset(x,0,r*.52,0),.082*r],[...offset(x,0,r*.76,-.03),0]],binds[j],null,6)
    }
  }
  if(cat&&l.layer==='mane'){
    for(let j=0;j<68;j++){
      const f=.12+j*.78/68,idx=Math.floor(f*(path.length-1)),a=j*2.4
      const strand=(i,t)=>offset(centers[idx+i],Math.sin(a)*radii[idx+i]*t,Math.cos(a)*radii[idx+i]*t,0)
      skin.tube([[...strand(0,.81),.014],[...strand(1,1.08),.011],[...strand(2,1.19),0]],binds[idx],[.11,0,-.17],5)
    }
  }
  if(fish)fins(l,kit,body*scale)
  if(snake){
    for(let j=stride;j<path.length-5;j+=2){
      const c=centers[j],r=radii[j]
      const a=offset(c,0,.877*r,0),b=offset(c,0,1.043*r,0)
      const tip=offset(mix(c,centers[j+1],.72),0,1.128*r,0)
      skin.tube([[...a,.164*r],[...b,.113*r],[...tip,0]],binds[j],[.64,.08,-.21],6)
    }
  }
}

// Curved dorsal sail and caudal lobes with a thin leading edge and bony rays.
function fins(l,kit,r) {
  const p=l.points, caudal=p.caudal
  const t=Math.sqrt(l.w.tailScale)*Math.sqrt(r/.173)
  const fin=(base,y,direction,segments,id)=>sail(kit,segments,
    (v,z,x)=>offset(base,x*t,y+direction*v*t,z*t),()=>id,direction>0)
  fin(p.tail1,.62*r,1,[
    [-.038,.158,-.196,.021],[.064,.161,-.187,.038],[.136,.109,-.142,.033],
    [.213,.04,-.119,.024],[.289,-.034,-.132,.017],[.345,-.127,-.162,.009],[.387,-.188,-.188,0]
  ],'tail1')
  for(const k of [1,-1])fin(p.tail2,k*.361*r,k,[
    [-.022,.043,-.091,.008],[.033,.058,-.091,.014],[.075,.012,-.072,.01],[.111,-.067,-.067,0]
  ],'tail2')
  if(!l.w.fin||l.w.fin==='plain'){
    sail(kit,[
      [-.332,-.24,-.24,0],[-.286,-.16,-.219,.009],[-.204,-.076,-.178,.015],
      [-.139,-.015,-.15,.018],[-.061,.03,-.138,.026],[0,.066,-.14,.039],
      [.076,.033,-.153,.032],[.157,-.012,-.191,.026],[.25,-.075,-.231,.019],
      [.356,-.153,-.286,.014],[.442,-.243,-.331,.009],[.526,-.363,-.363,0]
    ],(y,z,x)=>offset(caudal,x*t,y*t,z*t),()=>'caudal',true,true)
  }
}
export function crossMesh(l,kit){
  if(l.beast)quadBody({...l.beast,preview:l.preview,layer:l.layer,seed:l.seed},kit)
  else{
    human(l,kit)
    const hips=pelvis(l,kit)
    for(const side of ['L','R'])digitigrade(l,kit,side,hips[side])
  }
  trailing(l,kit)
}
