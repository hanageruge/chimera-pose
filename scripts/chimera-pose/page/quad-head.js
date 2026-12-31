// Local coordinates point forward down the snout (+Z). The condyle, not the
// tip of the jaw, is pinned to the mandible joint. All ornaments ride the skull.
import { animalHead } from './animal.js'
import { animalLids, headSurface, unpackHide } from './animal-hide.js'
import { eyeballs } from './eyes.js'

const ease = (a,b,x) => { const t = Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t) }
const bell = v => Math.exp(-v*v)
const triple = (p,i) => [p[3*i],p[3*i+1],p[3*i+2]]

export function insert(target, mesh, bind, extra, map = p => p, mask) {
  const ids = new Map()
  function at(i) {
    if (!ids.has(i)) ids.set(i, target.vertex(map(triple(mesh.P,i)), typeof bind === 'function' ? bind(i) : bind, extra?.(i)))
    return ids.get(i)
  }
  for(let i=0;i<mesh.F.length;i+=3) {
    const f = i/3
    if (mask && !(mask[f >> 3] & 1 << (f & 7))) continue
    target.tri(at(mesh.F[i]),at(mesh.F[i+1]),at(mesh.F[i+2]))
  }
}

export function sockets(kit,at,r,yaw,slant) {
  const pair = [1,-1].map(k => {
    const look = [k*Math.sin(yaw),0,Math.cos(yaw)]
    const c = [k*at[0]-.55*r*look[0],at[1],at[2]-.55*r*look[2]]
    kit.eyeList.push({at:c.map((v,i)=>v+r*look[i]), look, r})
    return {k, yaw:k*yaw, C:c, a:r, b:r*slant, c:r, pupil:.8, base:r}
  })
  const eyes = eyeballs(pair,0), lids = animalLids(pair,0,true)
  // Drop the collapsed triangles at the two poles of the eye grid.
  const same=(a,b)=>eyes.P[3*a]===eyes.P[3*b]&&eyes.P[3*a+1]===eyes.P[3*b+1]&&eyes.P[3*a+2]===eyes.P[3*b+2]
  const faces=[]
  for(let i=0;i<eyes.F.length;i+=3){
    const a=eyes.F[i],b=eyes.F[i+1],c=eyes.F[i+2]
    if(!same(a,b)&&!same(a,c)&&!same(b,c))faces.push(a,b,c)
  }
  eyes.F=faces
  insert(kit.eyes,eyes,'head',i=>eyes.extra.subarray(4*i,4*i+4))
  insert(kit.skin,lids,'head',i=>triple(lids.extra,i))
  return pair
}

// Reuse the project's CC0 Triceratops skull, mandible, sockets and weighted
// hide. Grow only the exposed brow horns beyond the orbit, using the same
// map for bone and keratin. Never edit the shared decoded source arrays.
function trike(layout,kit,animals) {
  const {headScale:s, hornScale:h, points:p} = layout
  const part = animals.triceratops, {skin,bones,shown} = kit
  const scale = [2.58*s,2.55*s,2.96*s]
  const anchor = p.jaw.map((v,i) => v-scale[i]*part.hinge[i])
  const animal = animalHead({animals},{head:{kind:'triceratops',size:s,wide:2.58,tall:2.55,deep:2.96},
    jaw:{size:1,wide:1,long:1,open:0}},anchor)
  const map = animal.map
  const grow = ([x,y,z]) => {
    const d = (h-1)*Math.max(0,z-.10)*ease(.082,.106,y)*ease(.021,.04,Math.abs(x))
    return map([x-Math.sign(x)*Math.min(0,d)*.19, y+d*.23, z+d])
  }
  const eyes = sockets(kit,animal.eyes.at,animal.eyes.r,animal.eyes.yaw,.91)
  const surface = headSurface(part.hide,animal,eyes)
  const weight = i => {
    const w = surface.jawShare(i)
    return w<=0 ? 'head' : w>=1 ? 'jaw' : {head:1-w,jaw:w}
  }
  insert(bones,animal.skull,'head',null,grow)
  insert(bones,animal.jaw,'jaw',null,animal.jawMap)
  insert(shown,animal.skull,'head',i=>[.57-.32*ease(.10,.25,animal.skull.P[3*i+2])],grow,unpackHide(part.hide).show.skull)
  insert(skin,surface,weight,i=>triple(surface.extra,i))
  // Flesh under the frill meets the nape even when the skull turns.
  skin.ball(map([0,.015,-.037]),[.24*s,.199*s,.223*s],'head',[.27,0,-.23],18,12)
  const horn = path => {
    shown.tube(path,'head',i=>[.7-.54*i/(path.length-1)],12)
    bones.tube(path.map(([x,y,z,r])=>[x,y,z,r*.91]),'head',null,9)
  }
  const nasal = [[.009,.181,.059],[.032,.184,.052],[.054,.188,.038],[.074,.195,.023],[.092,.204,.011],[.11,.214,.001]]
  horn(nasal.map(([y,z,r])=>[...map([0,.023+(y-.023)*h,.182+(z-.182)*h]),r*s]))
  // Pick the actual outer rim of the skull in radial sectors. Keep the roots attached
  // when head and neck are independently scaled.
  const points = animal.skull.P
  for (let j=-6;j<=6;j++) {
    const a = .193*j, u=Math.sin(a), v=Math.cos(a)
    let best=-Infinity, edge
    for (let i=0;i<points.length;i+=3) {
      const x=points[i],y=points[i+1]-.043
      if (points[i+2]>-.081 || Math.abs(u*y-v*x)>.015) continue
      const d=x*u+y*v
      if(d>best){best=d;edge=[x,points[i+1],points[i+2]]}
    }
    if (!edge) continue
    const len = .012+(.027+.011*Math.cos(1.57*j))*h
    horn([[-.012,.037],[0,.034],[len*.42,.022],[len,.001]].map(([d,r])=>
      [...map([edge[0]+u*d,edge[1]+v*d,edge[2]-d*.72]),s*r]))
    skin.ball(map([edge[0]-u*.012,edge[1]-v*.012,edge[2]]),[.049*s,.04*s,.041*s],'head',[.54,0,.14],10,7)
  }
}

// Closed ring strips. The first and last rows collapse to one pole each.
function loft(mesh,bind,rows,cols,vertex) {
  let prev
  for(let i=0;i<=rows;i++) {
    const ring=[]
    for(let j=0;j<(i===0||i===rows?1:cols);j++){
      const [p,tone]=vertex(i/rows,2*Math.PI*j/cols)
      ring.push(mesh.vertex(p,bind,tone))
    }
    if(prev) for(let j=0;j<cols;j++) {
      const a=prev[j%prev.length], b=prev[(j+1)%prev.length]
      const c=ring[j%ring.length], d=ring[(j+1)%ring.length]
      if(a!==b)mesh.tri(a,b,c)
      if(c!==d)mesh.tri(b,d,c)
    }
    prev=ring
  }
}

function wolf(layout,kit) {
  const {headScale, hornScale, layer, points} = layout
  const s=headScale*.001
  const {skin,bones,teeth,shown} = kit
  // Sculpting coordinates in millimetres relative to the back of the skull.
  const at = (x,y,z) => [s*x+points.head[0],s*y+points.head[1],s*z+points.head[2]]
  const ball = (m,[x,y,z],[a,b,c],bind,extra) => m.ball(at(x,y,z),[s*a,s*b,s*c],bind,extra)
  const tube = (m,rows,bind,extra,n) => m.tube(rows.map(([x,y,z,r,q=r])=>[...at(x,y,z),s*r,s*q]),bind,extra,n)
  // Section control points [forward, half width, top, bottom]. Flatten the
  // inside of both lips and shade their undersides as the mouth lining.
  function muzzle(bind,profile) {
    const lower=bind==='jaw'
    loft(skin,bind,(profile.length-1)*4,36,(t,a)=>{
      const f=t*(profile.length-1),i=Math.min(profile.length-2,Math.floor(f)),u=f-i
      const [z,w,top,bottom]=profile[i].map((a,k)=>{
        const b=profile[i+1][k],c=profile[Math.max(0,i-1)][k],d=profile[Math.min(profile.length-1,i+2)][k]
        return a+(b-a)*u*u*(3-2*u)+.5*u*(1-u)*((b-c)*(1-u)-(d-a)*u)
      })
      const v=Math.sin(a),x=Math.cos(a)
      const lip=(lower?v:-v)*ease(155,234,z)
      const y=(top+bottom)/2+(top-bottom)/2*v*(1+.43*Math.max(0,lip)*(1-v*v))
      const socket=lower?0:bell((z-199)/34)*bell((y-30)/27)
      const cheek=lower?0:bell((z-137)/45)*bell((y+32)/43)
      const shade = -.66*socket+.6*cheek+.58*ease(225,283,z)*ease(3,-30,y)
      return [at(x*w*(1-.18*socket+.08*cheek),y,z),[0,1.42*ease(.19,.48,lip),shade-.8*ease(.13,.47,lip)]]
    })
  }
  muzzle('head',[[-94,0,6,6],[-69,97,95,-92],[-6,141,138,-112],[65,151,147,-123],
    [124,140,137,-111],[164,121,117,-93],[200,99,83,-78],[222,83,61,-70],
    [255,74,38,-62],[315,68,29,-69],[361,64,18,-77],[389,48,9,-72],[402,0,-27,-27]])
  muzzle('jaw',[[17,0,-77,-77],[53,86,-45,-118],[103,103,-63,-144],[158,85,-77,-146],
    [218,58,-87,-136],[267,47,-92,-137],[325,43,-99,-144],[353,32,-100,-134],[366,0,-117,-117]])
  // A narrow, dark palate and tongue recessed between the tooth rows.
  tube(skin,[[0,-77,140,28,16],[0,-68,211,49,8],[0,-63,287,39,8],[0,-75,356,32,6]],'head',[0,1.6,0],14)
  tube(skin,[[0,-102,115,36,15],[0,-91,207,47,9],[0,-91,266,30,12],[0,-100,319,19,8]],'jaw',[0,1.47,0],14)
  // A sloping nasal pad with two inset nostrils.
  loft(skin,'head',20,36,(t,a)=>{
    const b=Math.PI*(.5-t), r=Math.cos(b)
    const x=55*r*Math.cos(a), y=32*r*Math.sin(a)
    const d=Math.hypot((Math.abs(x)-27)/11,(y-4)/9)
    const hole=bell(d)*ease(.4,.9,t)
    return [at(x*(1+.01*y),y-13,387-34*Math.sin(b)-13*hole),[0,.61+.43*hole,-.7]]
  })
  // The skull vault, nasal bridge, paired cheek arches and separate mandible.
  tube(bones,[[0,16,-51,59,63],[0,17,13,104,91],[0,9,80,114,109],[0,18,139,99,86],
    [0,15,199,56,57],[0,-11,247,53,41],[0,-21,320,48,43],[0,-31,374,39,36]],'head',null,18)
  tube(bones,[[0,-113,307,36,8],[0,-113,338,36,17],[0,-112,357,21,13]],'jaw')
  sockets(kit,at(94,25,206),s*30,.68,.83)
  for (const k of [-1,1]) {
    const side=rows=>rows.map(([x,...rest])=>[x*k,...rest])
    tube(bones,side([[57,-49,54,18],[104,-34,96,17],[116,-12,155,13],[104,-13,184,10],[61,-14,237,17]]),'head')
    tube(bones,side([[100,-13,174,9],[110,38,158,11],[88,68,174,12],[43,70,197,9],[36,30,218,12],[31,20,205,10]]),'head')
    tube(bones,side([[86,-48,55,16],[79,-98,102,28],[67,-115,158,25],[46,-111,227,16],[32,-116,304,16],[15,-115,348,11]]),'jaw')
    ball(bones,[k*85,-48,55],[16,15,16],'jaw')
    tube(bones,side([[60,66,107,23],[53,99,132,27],[54,136,120,18]]),'head')
    tube(bones,side([[43,-33,177,21],[57,-44,211,19],[49,-46,265,16],[41,-55,325,16],[21,-64,372,15]]),'head')
    tube(skin,side([[50,-49,172,15],[56,-51,222,16],[47,-55,279,14],[44,-64,325,17],[26,-67,368,13]]),'head',[0,1.4,0])
    tube(skin,side([[47,-109,137,6],[56,-111,177,13],[43,-106,217,14],[36,-109,274,13],[28,-114,325,13],[11,-111,355,12]]),'jaw',[0,1.46,0])
    // Swept brow and a dark line running back from the corner of the eye.
    tube(skin,side([[31,48,226,12],[65,50,212,16],[98,65,177,22],[118,71,129,18],[132,69,82,4]]),'head',[.13,0,.36])
    tube(skin,side([[99,11,196,5],[115,5,176,8],[133,3,140,3]]),'head',[0,.24,-1],8)

    // Pinnae: one curved sheet per ear, convex behind and cupped in front.
    loft(skin,'head',17,22,(u,a)=>{
      const l=Math.sin(a), r=Math.cos(a), edge=Math.sin(Math.PI*Math.pow(u,.58))**.74
      const x=k*(88+86*u-18*u*u)+r*68*edge
      const z=54-101*u-21*k*r*edge-21*l*edge
      const cup=ease(-.4,-.93,l)*ease(.08,.29,u)*ease(.96,.78,u)
      return [at(x,67+217*u,z-38*cup),[0,cup*.52,-.87*cup+.32*u]]
    })
    // Curve the paired horns between the ears, back over the nape.
    const horn=side(Array.from({length:17},(_,i)=>{
      const t=i/16, q=t*hornScale
      return [53+36*q+14*Math.sin(Math.PI*t),110+q*(209-71*t),135-q*(95+134*t),35*(1-t)**.83*(1-.061*Math.cos(i*2.65))]
    }))
    tube(shown,horn,'head',i=>[.85-i*.032],12)
    tube(bones,horn.map(([x,y,z,r])=>[x,y,z,.86*r]),'head',null,10)
    ball(skin,[k*53,112,135],[48,37,43],'head',[.54,0,-.6])

    // The canine tips lie outside the opposing lips when the jaw closes.
    for(const lower of [false,true]) {
      const bind=lower?'jaw':'head',direction=lower?1:-1
      // Incisors follow the curved front of the jaw.
      for (const [x,z,y,length] of lower ? [[5,349,-112,24]] : [[6,369,-68,24],[16,368,-68,22]]) {
        const incisor = side([[x,y-8*direction,z,5],[x,y+direction*length*.48,z,5],
          [x,y+direction*length,z-2,2]])
        for (const m of [bones,teeth]) tube(m,incisor,bind,null,7)
      }
      for(let i=0;i<9;i++){
        const fang=i===6, z=lower?211+17*i:205+20*i
        const x=lower?44-.145*(z-209):60-.17*(z-209)
        const y=lower?-101-(z-237)*.066:-55-(z-252)*.063
        const size=fang?(lower?39:70):26+(i%3)*2
        const root=fang?10:6
        const row=side([-.15,.05,.46,.76,1].map(t=>[
          Math.min(x+(fang?(lower?-3:10):0),i===8?(lower?10:23):90)+3*t,y+direction*size*t,z-.18*size*t*t,root*Math.max(0,1-t)**.73]))
        for (const m of [bones,teeth]) tube(m,row,bind,null,8)
      }
    }
    // Tapered cheek guard hairs, layered in the direction of the coat.
    if(layer==='mane')for(let j=0;j<45;j++){
      const t=(j%15)/14, q=Math.floor(j/15), x=116+22*Math.sin(Math.PI*t)-q*7
      const y=80-157*t+4*Math.cos(j*9), z=125-38*q+12*Math.sin(j), reach=39+22*Math.sin(j*2.4)
      tube(skin,side([[x-23,y,z,12,24],[x+9,y-6,z-29,9,18],[x+reach,y-23-54*t+17*Math.sin(j*2),z-112-21*q+14*Math.cos(j*2),0]]),
        'head',i=>[0,0,.08+.55*t-.35*(i===0)],5)
    }
  }
}

export function quadHead(layout,kit,animals) {
  if (layout.dino) trike(layout,kit,animals)
  else wolf(layout,kit)
}
