// The same family of transverse rings drives the hide, skeleton, and
// inlaid markings. The ventral axis starts facing the camera at the
// waist and rolls under the animal as the spine turns towards the tail.
import { Vector3 as V } from 'three'

const circle=2*Math.PI
const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const joint=(a,b,t)=>a===b||t<=0?a:t>=1?b:{[a]:1-t,[b]:t}
const color=(a,b,t)=>blend(a,b,Math.max(0,Math.min(1,t)))
const ochre=[.42,.184,.054],gold=[.82,.52,.18],ebony=[.017,.025,.023]
const blue=[.021,.13,.207],sea=[.055,.44,.52],ice=[.43,.85,.88]

// Shape-preserving cubic interpolation between successive axial samples.
function profile(rows){
  const slopes=rows.map((row,i)=>row.map((x,j)=>{
    if(!i||i===rows.length-1)return 0
    const a=rows[i-1],b=rows[i+1]
    const u=(x-a[j])/(row[0]-a[0]),v=(b[j]-x)/(b[0]-row[0])
    return u*v>0?2*u*v/(u+v):0
  }))
  return x=>{
    let i=0
    while(i<rows.length-2 && rows[i+1][0]<x)i++
    const a=rows[i],b=rows[i+1],d=b[0]-a[0],t=Math.min(1,Math.max(0,(x-a[0])/d))
    return a.map((v,j)=>v+(b[j]-v)*t*t*(3-2*t)+d*t*(1-t)*((1-t)*slopes[i][j]-t*slopes[i+1][j]))
  }
}

function rings(m,n,sides,sample){
  let prev
  for(let i=0;i<=n;i++){
    const strip=[]
    for(let j=0;j<sides;j++){
      strip.push(m.vertex(...sample(i/n,j*circle/sides)))
    }
    if(prev)for(let j=0;j<sides;j++){
      const k=(j+1)%sides
      m.tri(prev[j],prev[k],strip[j])
      m.tri(prev[k],strip[k],strip[j])
    }
    if(!i||i===n){
      // Join opposite sides of the scalloped trailing lip. A triangle
      // fan would span the notches and cover the open silhouette.
      for(let j=0;j<sides/2;j++){
        const a=strip[j],b=strip[j+1],c=strip[sides-j-1],d=strip[(sides-j)%sides]
        if(c!==b)i?m.tri(a,b,c):m.tri(a,c,b)
        if(d!==a)i?m.tri(a,c,d):m.tri(a,d,c)
      }
    }
    prev=strip
  }
}

function makeFrames(l) {
  const {points,w:{girth:g,base},lower:{line,tip}}=l
  const snake=base==='snake'
  const spine=line.map(k=>new V(...points[k]))
  spine.push(new V(...tip))
  const count=spine.length-1
  const hips=profile(snake?[
    [0,.146,.109],[.78,.173,.134],[1.57,.189,.16],[2.81,.177,.161],[4.57,.172,.153],[6,.164,.144]
  ]:[
    [0,.146,.109],[.72,.162,.119],[1.59,.188,.157],[2.24,.185,.153],[3,.166,.138],
    [4.14,.131,.117],[5.16,.12,.1],[6,.107,.091],[6.9,.085,.084],[7.68,.071,.071],[8.28,.079,.062],[9,.012,.009]
  ])
  const cache=new Map()
  return u=>{
    if(cache.has(u))return cache.get(u)
    const i=Math.min(count-1,Math.floor(u)),t=u-i,a=spine[i],b=spine[i+1]
    const d=b.clone().sub(a)
    const left=i?b.clone().sub(spine[i-1]).multiplyScalar(.5):new V(0,d.y,0)
    const right=i===count-1?d.clone():spine[i+2].clone().sub(a).multiplyScalar(.5)
    const center=a.clone().addScaledVector(d,t*t*(3-2*t))
      .addScaledVector(left,t*(1-t)*(1-t)).addScaledVector(right,t*t*(t-1))
    const axis=d.multiplyScalar(6*t*(1-t)).addScaledVector(left,1-4*t+3*t*t)
      .addScaledVector(right,3*t*t-2*t).normalize()
    const widthDir=snake&&u>5?new V(-axis.z,0,axis.x).normalize():new V(1,0,0)
    widthDir.addScaledVector(axis,-widthDir.dot(axis)).normalize()
    const ventral=new V().crossVectors(axis,widthDir).normalize()
    const at=(x,y,z=0)=>center.clone().addScaledVector(widthDir,x).addScaledVector(ventral,y).addScaledVector(axis,z).toArray()
    const [,rx,ry]=hips(u),coil=snake?Math.max(0,(u-6)/17):0
    const taper=(1-.951*coil**3.8)
    const w=rx*g*taper,h=ry*g*taper
    const k=Math.max(1,Math.min(count-1,Math.floor(u+.5)))
    const bind=joint(line[k-1],line[k],smooth(k-.49,k+.49,u))
    function surface(theta,lift=0){
      const front=Math.sin(theta),side=Math.cos(theta)
      const variance=1+smooth(0,2,u)*.012*Math.cos(6*circle*u+1.3*side)
      const belly=front>0&&snake?front*(1+.145*(1-front*front)):front
      return at((w*variance+lift)*side,(h+lift)*belly)
    }
    const frame={at,surface,bind,w,h}
    cache.set(u,frame)
    return frame
  }
}

// Open at the top. The belt covers an actual shared index loop so a
// strong waist bend cannot reveal a split between the two components.
function hide(l,{skin},frame,count,snake){
  const rows=count*(snake?7:10),sides=32
  let prev=l.waist
  for(let i=1;i<=rows;i++){
    const u=i*count/rows,f=frame(u),row=[]
    for(let j=0;j<sides;j++){
      const a=circle*j/sides,front=Math.sin(a),side=Math.cos(a)
      const belly=smooth(.42,.91,front)
      const stripe=Math.cos((snake?2.17:2.8)*Math.PI*u+1.7*side*side)
      const blot=smooth(.16,.92,stripe)*smooth(.8,-.29,front)
      const tone=belly*.82-blot*(snake?.78:.31)+.054*stripe
      row.push(skin.vertex(f.surface(a),f.bind,[.23+.45*blot,0,tone]))
    }
    for(let j=0;j<sides;j++){
      const k=(j+1)%sides
      skin.tri(prev[j],prev[k],row[j]);skin.tri(prev[k],row[k],row[j])
    }
    prev=row
  }
  const f=frame(count),tip=skin.vertex(f.at(0,0,.021),f.bind,[.84,0,-.33])
  for(let j=0;j<sides;j++)skin.tri(prev[j],prev[(j+1)%sides],tip)
}

function skeleton({bones},frame,count,snake){
  const pieces=snake?count*3:count*4
  for(let i=0;i<pieces;i++){
    const u=i*count/pieces,v=(i+1)*count/pieces
    const a=frame(u),b=frame(v),r=a.w*.253
    const path=[0,.15,.55,.89,1].map((t,j)=>[...frame(u+(v-u)*t).at(0,0),r*[.94,1,.73,1,.91][j]])
    bones.tube(path,j=>j<3?a.bind:b.bind,null,8)
    const c=frame((u+v)*.5)
    bones.tube([[...c.at(0,0),r*.52],[...c.at(0,-c.h*.55,.014),r*.25],[...b.at(0,-b.h*.7),r*.12]],c.bind,null,5)
    if(i>=pieces-2)continue
    for(const side of [-1,1]){
      const path=[]
      for(let j=0;j<7;j++){
        const t=j/6
        path.push([...c.at(side*c.w*.79*Math.sin(t*2.32),c.h*(-.07+.72*t*t),r*(t-.5)),r*(.27-.14*t)])
      }
      bones.tube(path,c.bind,null,5)
    }
  }
}

// Set a narrow band onto the actual ring surface. Every sample inherits
// the axial skin weights under it, including at the inside of a coil.
function band(paint,frame,start,end,rows,cols,style){
  let prev
  for(let i=0;i<=rows;i++){
    const t=i/rows,f=frame(start+(end-start)*t),r=[]
    for(let j=0;j<=cols;j++){
      const [a,c]=style(t,j/cols*2-1)
      r.push(paint.vertex(f.surface(a,f.w*.021),f.bind,c))
    }
    if(prev)for(let j=0;j<cols;j++){
      paint.tri(prev[j],prev[j+1],r[j])
      paint.tri(prev[j+1],r[j+1],r[j])
    }
    prev=r
  }
}

function serpent(kit,frame,count){
  const {skin,paint}=kit
  // Gold-rimmed lozenges, in staggered rows along the two flanks.
  for(const sign of [-1,1]){
    const center=sign>0?-.37:Math.PI+.37
    for(let j=0;j<23;j++){
      const base=.51+j*.94
      band(paint,frame,base,base+.718,10,6,(t,x)=>{
        const h=Math.max(.014,1-Math.abs(2*t-1)**1.43)
        const d=1-h+h*Math.abs(x)
        const rim=smooth(.52,.67,d)*smooth(1,.8,d)
        return [center+x*h*.43,color(ebony,color(ochre,gold,.5+.4*x),rim)]
      })
    }
    // Scalloped border between the patterned flanks and ventral plates.
    band(paint,frame,.38,count-.65,196,3,(t,x)=>{
      const scallop=.046*Math.cos(27*t*circle)
      return [(sign>0?.566:Math.PI-.566)+scallop+x*.038,Math.abs(x)>.75?ebony:ochre]
    })
  }
  // Subtle dorsal scutes give relief to the silhouette of the coil.
  for(let j=0;j<47;j++){
    const u=1.33+.448*j,f=frame(u)
    const r=f.w*.147
    skin.tube([[...f.at(0,-f.h*.84),r],[...f.at(0,-f.h*1.022),r*.93,r*.84],
      [...f.at(0,-f.h*1.09,r*.88),r*.49],[...f.at(0,-f.h*1.106,1.47*r),0]],
      f.bind,[.74,0,-.21],7)
  }
}

// Two curled flukes and two hip vanes. The membrane is a closed surface,
// with rays gathered into the narrow base and progressively longer
// streamers along the outer margin. Both faces are coloured and shaded.
function vane(kit,at,bind,scale,fluke){
  const {paint,bones}=kit
  const rays=fluke?12:9, rows=fluke?26:20
  const edge=(t,v)=>{
    const notch=(.5-.5*Math.cos(v*circle*rays))*(.042+.017*v)*t**3
    return at(t*(1-notch),v)
  }
  rings(paint,rows,rays*8,(t,a)=>{
    const v=1-Math.abs(a/Math.PI-1)
    const p=edge(t,v),side=at(t,v+.001).sub(at(t,v-.001))
    const tangent=at(t+.001,v).sub(at(t-.001,v))
    const n=side.cross(tangent).normalize()
    const ray=Math.pow(.5+.5*Math.cos(v*circle*rays),4)
    const margin=Math.pow(Math.abs(1-2*v),12)
    const rib=(.86*ray+.14*margin)*Math.sin(Math.PI*t)
    p.addScaledVector(n,scale*Math.sin(a)*(.026*(1-t)**2+.012*rib+.0014))
    const band=.5+.5*Math.cos(2.2*circle*t-3.1*v)
    const shimmer=.28+.58*band
    const fill=color(blue,sea,shimmer*smooth(.01,.61,t))
    const dye=color(fill,ice,rib*.79+.13*v)
    return [p.toArray(),bind(t),color(dye,ochre,smooth(.79,.98,v)*.73)]
  })
  // The fan rays form the same split outline in skeletal view.
  for(let i=0;i<=rays;i++){
    const v=i/rays,path=[]
    for(let j=0;j<=10;j++){
      const t=j/10
      const r=(fluke?.011:.0065)*(.86+.38*v)*scale
      path.push([...edge(t,v).toArray(),r*(1-.91*t)])
    }
    bones.tube(path,i=>bind(i/10),null,5)
  }
}

function ocean(l,kit,frame){
  const {girth:g,tailScale:t}=l.w
  for(const k of [-1,1]){
    const center=k>0?.39:Math.PI-.39
    // A pair of tapering inset lines follows the sides of the tail.
    for(const offset of [0,.21]){
      band(kit.paint,frame,.35,8.15,96,4,(u,x)=>{
        const width=.036*(.37+Math.sin(Math.PI*u))
        const a=center+k*(offset+.106*Math.sin(8*u)) + width*x
        return [a,offset?color(blue,sea,1-x*x):color(ochre,gold,1-x*x)]
      })
    }
    const key=k>0?'L':'R',base='pecFin'+key,tip='pecTip'+key
    const size=Math.sqrt(g)
    const hip=new V(...l.points[base])
    vane(kit,(u,v)=>{
      const arc=Math.sin(Math.PI*u),curl=.042*Math.sin(2*Math.PI*u)
      const x=-.067+.071*v+.18*arc+u*(.103+.103*v)
      const y=.086*v-.042-u*(.454-.093*v)
      const z=.078*v-.062-u*(.239+.239*v)+curl
      return hip.clone().add(new V(x*k,y,z).multiplyScalar(size))
    },u=>joint(base,tip,smooth(.23,.64,u)),size,false)
    const foot=new V(...l.points.caudal)
    if(!l.w.fin||l.w.fin==='plain')vane(kit,(u,v)=>{
      const arch=Math.sin(Math.PI*u)
      const x=.002+.033*v+u*(.048+.585*v)+arch*(.213*v-.014)
      const y=.023*v-.003+u*(.047+.306*v*v)+u*u*.036-.039*arch+.008*Math.sin(v*18)*u
      const z=.023-.021*v-u*(.374+.464*v)-.053*arch
      return foot.clone().add(new V(k*x,y,z).multiplyScalar(t))
    },()=>'caudal',t,true)
    // Short stout rays at the waist anchor and long split fluke.
    const anchor=l.points[base]
    kit.bones.tube([[...l.points.spine1,.022*g],[...anchor,.02*g]],'spine1',null,8)
  }
}

export function sculpt(l,kit){
  const snake=l.w.base==='snake',frame=makeFrames(l),count=l.lower.line.length
  hide(l,kit,frame,count,snake)
  skeleton(kit,frame,count,snake)
  if(snake)serpent(kit,frame,count)
  else ocean(l,kit,frame)
}
