if (typeof importScripts === 'function') importScripts('vendor/three.js')
;(() => {
const __m = {}, __c = {}
const __req = n => { if (n === 'three') return THREE; let e = __c[n]; if (!e) { e = __c[n] = {}; __m[n](e) } return e }
__m['spine.js'] = exports => {
const TRUNK_BONES = ['L5', 'L4', 'L3', 'L2', 'L1', 'T12', 'T11', 'T10', 'T9', 'T8', 'T7', 'T6', 'T5', 'T4', 'T3', 'T2', 'T1'], NECK_BONES = ['C7', 'C6', 'C5', 'C4', 'C3', 'C2', 'C1', 'skull']
const to = (sum, ...a) => { const s = a.reduce((x, y) => x + y); return a.map(x => x * sum / s) }
const TRUNK = {
  fore: { known: 'total', by: [...to(60, 1.12, 1.08, 1, .93, .87), ...to(8, 1.3, 1.3, 1, .8, .6, .5, .5, .5, .5, .4, .3, .3)] },
  back: { known: 'drawn', by: [...to(35, 1.6, 1, .9, .8, .7), ...to(15, 1.6, 1.6, 1.3, 1, .8, .6, .6, .6, .6, .5, .4, .4)] },
  turn: { known: 'measured', by: [...to(8.1, 1, 1, 1, 1, 1), ...to(24.9, .5, 1.3, 2.6, 2.7, 2.5, 2.3, 1.9, 1.8, 1.6, 1.4, 1.6, 1.2)] },
  side: { known: 'measured', by: [...to(19.9, .5, .9, 1.2, 1.2, 1.2), ...to(15.6, 2.2, 2.3, 1.8, 1.6, 1.3, 1.7, 1.1, .8, .9, 1.4, 1.3, 1.4)] } // lumbar part drawn
}
const NECK = {
  fore: { known: 'drawn', by: to(100, 7, 12, 14, 13, 11, 8, 15, 20) }, back: { known: 'drawn', by: to(100, 7, 12, 14, 13, 11, 8, 15, 20) },
  turn: { known: 'measured', by: [1.5, 1.6, 4, 4.6, 4.5, 2.2, 36.2, 1.7] }, side: { known: 'drawn', by: to(100, 9, 14, 16, 16, 12, 8, 13, 12) }
}
const upTo = row => { const all = row.by.reduce((a, b) => a + b); let s = 0; return row.by.map(x => (s += x) / all) }
const measured = (n, i) => i === 1 || i === 2 && n[0] === 'T'

Object.assign(exports, { NECK, NECK_BONES, TRUNK, TRUNK_BONES, measured, upTo })
}
__m['touch.js'] = exports => {
const { Vector3: V } = __req('three')

const SIDES = 'LR', LONG = ['upperArm', 'ulna', 'radius', 'hand'], LEG = ['thigh', 'cap', 'shin', 'foot']
const PAIRS = (() => {
  const out = [], trunk = ['skull', 'neck', 'ribs', 'loin', 'pelvis']
  for (const s of SIDES) {
    const o = s === 'L' ? 'R' : 'L'
    for (const a of LONG) { for (const b of trunk) out.push([a + s, b]); for (const b of LEG) for (const t of SIDES) out.push([a + s, b + t]); out.push([a + s, 'blade' + o], [a + s, 'collar' + o]); if (a !== 'upperArm') out.push([a + s, 'blade' + s], [a + s, 'collar' + s]) }
    out.push(['hand' + s, 'upperArm' + s])
    for (const a of LEG) for (const b of ['ribs', 'skull']) out.push([a + s, b])
    out.push(['shin' + s, 'pelvis'], ['foot' + s, 'pelvis'], ['foot' + s, 'thigh' + s], ['skull', 'collar' + s])
  }
  for (const a of LONG) for (const b of LONG) out.push([a + 'L', b + 'R']); for (const a of LEG) for (const b of LEG) out.push([a + 'L', b + 'R'])
  out.push(['skull', 'ribs']); return out
})()

function balls(body, paired=false) {
  const parts = {}, from = body.rig.balls; if (!from) return parts
  for (const [name, rows] of Object.entries(from)) {
    const both = !['skull', 'neck', 'ribs', 'loin', 'pelvis'].includes(name), to = name.startsWith('finger') ? 'hand' : name === 'toes' ? 'foot' : name
    for (const s of both ? SIDES : ['L', 'R']) for (const [x, y, z, r, ...w] of rows) {
      if (!both && s === 'R' && x < 1 && !paired) continue // on the middle line there is no second one
      const k = s === 'L' ? 1 : -1, p = parts[both ? to + s : to] ??= { rest: [], r: [], by: [], at: null, seen: -1 }, by = []
      for (let i = 0; i < w.length; i += 2) by.push([body.ix[both && s === 'R' ? w[i].replace(/\.L$/, '.R') : w[i]], w[i + 1] ?? 1])
      p.rest.push(new V(k * x / 1000, y / 1000, z / 1000)); p.r.push(r / 1000); p.by.push(by)
    }
  }
  for (const p of Object.values(parts)) { p.at = new Float64Array(p.rest.length * 3); p.mid = new V(); p.big = 0 }
  return parts
}
const v = new V(), u = new V()
function lay(body, p) {
  if (p.seen === body.count) return p
  p.seen = body.count; p.mid.set(0, 0, 0)
  p.rest.forEach((c, i) => { u.set(0, 0, 0); for (const [b, w] of p.by[i]) u.addScaledVector(v.copy(c).applyMatrix4(body.m[b]), w); p.at[i * 3] = u.x; p.at[i * 3 + 1] = u.y; p.at[i * 3 + 2] = u.z; p.mid.add(u) })
  p.mid.divideScalar(p.r.length); p.big = 0; for (let i = 0; i < p.r.length; i++) p.big = Math.max(p.big, Math.hypot(p.at[i * 3] - p.mid.x, p.at[i * 3 + 1] - p.mid.y, p.at[i * 3 + 2] - p.mid.z) + p.r[i])
  return p
}
function closest(body, a, b, limit = Infinity, parts=body.balls) {
  const A = lay(body, parts[a]), B = lay(body, parts[b]); if (A.mid.distanceTo(B.mid) - A.big - B.big > limit) return null
  let gap = limit, I = -1, J = -1; const P = A.at, Q = B.at
  for (let i = 0; i < A.r.length; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], r = A.r[i], f = B.big + r + gap, mx = x - B.mid.x, my = y - B.mid.y, mz = z - B.mid.z; if (mx * mx + my * my + mz * mz > f * f) continue
    for (let j = 0; j < B.r.length; j++) { const dx = x - Q[j * 3], dy = y - Q[j * 3 + 1], dz = z - Q[j * 3 + 2], s = r + B.r[j] + gap; if (s <= 0) continue; const d = dx * dx + dy * dy + dz * dz; if (d < s * s) { gap = Math.sqrt(d) - r - B.r[j]; I = i; J = j } }
  }
  if (I < 0) return null
  const way = new V(P[I * 3] - Q[J * 3], P[I * 3 + 1] - Q[J * 3 + 1], P[I * 3 + 2] - Q[J * 3 + 2]); if (way.lengthSq() < 1e-12) way.set(0, 0, 1); way.normalize()
  return { a, b, gap, way, at: new V(Q[J * 3], Q[J * 3 + 1], Q[J * 3 + 2]).addScaledVector(way, B.r[J] + gap / 2), i: I, j: J }
}
const near = (body, limit = 0, pairs = PAIRS, parts=body.balls) => parts ? pairs.map(([a, b]) => closest(body, a, b, limit,parts)).filter(Boolean).sort((x, y) => x.gap - y.gap) : []

const fleshPairs = []
for (const s of SIDES) {
  const other = s === 'L' ? 'R' : 'L'
  for (const n of ['upper','fore','palm']) {
    for (const t of ['chest','belly','hip','face','legL','legR','shoulder'+other]) fleshPairs.push([n+s,t])
    if (s==='L') for (const t of ['upper','fore','palm']) fleshPairs.push([n+s,t+other])
  }
  fleshPairs.push(['palm'+s,'upper'+s],['palm'+s,'shoulder'+s])
}

const lower=['leg','calf','sole']
const legPairs=lower.flatMap(a=>lower.map(b=>[a+'L',b+'R']))
fleshPairs.push(...legPairs)

function restLegs(body){
  for(const [a,b] of legPairs){
    const A=place(body,body.soft[a]),B=place(body,body.soft[b]),rest={left:new Float64Array(A.at.length),right:new Float64Array(B.at.length)}
    const P=A.at,Q=B.at
    for(let i=0;i<P.length;i+=4)for(let j=0;j<Q.length;j+=4){
      const d2=(P[i]-Q[j])**2+(P[i+1]-Q[j+1])**2+(P[i+2]-Q[j+2])**2
      const r=P[i+3]+Q[j+3]
      if(d2<r*r){
        const half=(r-Math.sqrt(d2))*.5
        rest.left[i]=Math.max(rest.left[i],half)
        rest.right[j]=Math.max(rest.right[j],half)
      }
    }
    body.allow[a+b]=rest
  }
}

function boxes(rows) {
  if(rows.length<=16)return [rows]
  const span=[0,1,2].map(i=>Math.max(...rows.map(r=>r[i]))-Math.min(...rows.map(r=>r[i])))
  const k=span.indexOf(Math.max(...span)), mid=rows.length>>1
  rows.sort((a,b)=>a[k]-b[k])
  return [...boxes(rows.slice(0,mid)),...boxes(rows.slice(mid))]
}
const box = () => ({x:Infinity,y:Infinity,z:Infinity,X:-Infinity,Y:-Infinity,Z:-Infinity})
const opposite = n=>n.replace(/[LR]$/,s=>s==='L'?'R':'L')
function tissue(body, mirror=false) {
  const parts={}
  for (const [name,rows] of Object.entries(body.rig.flesh)) {
    const groups=boxes(rows.slice()), data=groups.flat().map(([x,y,z,r,...w])=>{
      const by=[]
      for(let i=0;i<w.length;i+=2)by.push([body.m[body.ix[mirror?opposite(w[i]):w[i]]].elements,w[i+1]/255])
      const knee=name.startsWith('leg') && w.some((v,i)=>i%2===0 && v.startsWith('lowerleg'))
      return {x:(mirror?-x:x)/1000,y:y/1000,z:z/1000,r:r/1000,by,knee}
    })
    let end=0
    parts[mirror?opposite(name):name]={...box(),data,at:new Float64Array(4*data.length),seen:-1,groups:groups.map(g=>({...box(),start:end,end:end+=g.length*4}))}
  }
  return parts
}
function place(body,p) {
  if(p.seen===body.count)return p
  p.seen=body.count
  p.x=p.y=p.z=Infinity; p.X=p.Y=p.Z=-Infinity
  const at=p.at
  for(const g of p.groups){
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
    for(let i=g.start;i<g.end;i+=4){
      const {x,y,z,r:radius,by,knee}=p.data[i>>2]
      let a=0,b=0,c=0
      for(let j=0;j<by.length;j++){
        const m=by[j][0],w=by[j][1]
        a+=(x*m[0]+y*m[4]+z*m[8]+m[12])*w
        b+=(x*m[1]+y*m[5]+z*m[9]+m[13])*w
        c+=(x*m[2]+y*m[6]+z*m[10]+m[14])*w
      }
      let r=radius
      if(knee && by.length>1){
        let u=0,v=0,w=0
        for(const [m,k] of by){u+=m[4]*k; v+=m[5]*k; w+=m[6]*k}
        r-=Math.min(.0025,.5*r*(1-Math.min(1,Math.sqrt(u*u+v*v+w*w))))
      }
      at[i]=a; at[i+1]=b; at[i+2]=c; at[i+3]=r
      x0=Math.min(x0,a-r); y0=Math.min(y0,b-r); z0=Math.min(z0,c-r)
      x1=Math.max(x1,a+r); y1=Math.max(y1,b+r); z1=Math.max(z1,c+r)
    }
    p.x=Math.min(p.x,g.x=x0); p.y=Math.min(p.y,g.y=y0); p.z=Math.min(p.z,g.z=z0)
    p.X=Math.max(p.X,g.X=x1); p.Y=Math.max(p.Y,g.Y=y1); p.Z=Math.max(p.Z,g.Z=z1)
  }
  return p
}
const apart=(p,q,d)=>p.x>q.X+d||q.x>p.X+d||p.y>q.Y+d||q.y>p.Y+d||p.z>q.Z+d||q.z>p.Z+d
function skinGap(body,a,b,limit=Infinity,parts=body.soft,rest,reverse=false) {
  const A=place(body,parts[a]), B=place(body,parts[b])
  if(apart(A,B,limit))return null
  let gap=limit,I=-1,J=-1
  const P=A.at,Q=B.at
  for(const g of A.groups){
    if(apart(g,B,gap))continue
    for(const h of B.groups){
      if(apart(g,h,gap))continue
      for(let i=g.start;i<g.end;i+=4){
        const x=P[i], y=P[i+1], z=P[i+2], r=P[i+3]
        if(x+r+gap<h.x||x-r-gap>h.X||y+r+gap<h.y||y-r-gap>h.Y||z+r+gap<h.z||z-r-gap>h.Z)continue
        for(let j=h.start;j<h.end;j+=4){
          const offset=rest?(reverse?rest.left[j]+rest.right[i]:rest.left[i]+rest.right[j]):0,s=r+Q[j+3]+gap-offset
          if(s<=0)continue
          const dx=x-Q[j],dy=y-Q[j+1],dz=z-Q[j+2],d=dx*dx+dy*dy+dz*dz
          if(d<s*s){gap=Math.sqrt(d)-r-Q[j+3]+offset;I=i;J=j}
        }
      }
    }
  }
  if(I<0)return null
  const way=new V(P[I]-Q[J],P[I+1]-Q[J+1],P[I+2]-Q[J+2]).normalize()
  if(!way.lengthSq())way.z=1
  return {a,b,gap,skin:true,way,at:new V().fromArray(Q,J).addScaledVector(way,Q[J+3]+gap/2)}
}
function skinNear(body,limit=0,both=false){
  if(!body.soft)return []
  const out=[]
  if(both)body.reflected??=tissue(body,true)
  for(const [a,b] of fleshPairs){
    const allowance=body.allow?.[a+b]
    if(allowance?.left){
      const slack=a==='legL' && b==='legR' ? .007 : .001
      let c=skinGap(body,a,b,limit-slack,body.soft,allowance)
      if(both)c=skinGap(body,a,b,c?.gap??limit-slack,body.reflected,body.allow[opposite(b)+opposite(a)],true)??c
      if(c){c.gap+=slack;c.legs=true;out.push(c)}
      continue
    }
    const rest=allowance??0
    let c=skinGap(body,a,b,limit-rest)
    if(both)c=skinGap(body,a,b,c?.gap??limit-rest,body.reflected)??c
    if(c){c.gap+=rest;out.push(c)}
  }
  return out.sort((x,y)=>x.gap-y.gap)
}

function patchNormal(body,c){
  const {a,b,skin}=c
  let weight=0
  const way=new V(),at=new V()
  function add(P,Q,i,j,r,s){
    const x=P[i]-Q[j],y=P[i+1]-Q[j+1],z=P[i+2]-Q[j+2],d2=x*x+y*y+z*z
    if(d2>=(r+s)**2||d2<1e-16)return
    const d=Math.sqrt(d2),w=(r+s-d)**3,k=w/d,h=(s-r+d)*.5
    weight+=w
    way.x+=k*x;way.y+=k*y;way.z+=k*z
    at.x+=w*Q[j]+k*x*h;at.y+=w*Q[j+1]+k*y*h;at.z+=w*Q[j+2]+k*z*h
  }
  if(skin)for(const parts of [body.soft,body.reflected]){
    const A=parts[a],B=parts[b],P=A.at,Q=B.at
    for(const g of A.groups)for(const h of B.groups)if(!apart(g,h,0))
      for(let i=g.start;i<g.end;i+=4)for(let j=h.start;j<h.end;j+=4)add(P,Q,i,j,P[i+3],Q[j+3])
  }else{
    const A=body.paired[a],B=body.paired[b]
    for(let i=0;i<A.r.length;i++)for(let j=0;j<B.r.length;j++)add(A.at,B.at,3*i,3*j,A.r[i],B.r[j])
  }
  if(weight && way.length()>weight*.01){c.at=at.divideScalar(weight);c.way=way.normalize()}
}

function blocked(body, from, goal, side) {
  const d=goal.clone().sub(from), length=d.lengthSq()
  if (!body.soft || length<.08*.08) return null
  const other=side==='L'?'R':'L'
  let first=Infinity, part
  for(const name of ['chest','belly','hip','face','legL','legR','fore'+other,'upper'+other,'palm'+other,'shoulder'+other]){
    const P=place(body,body.soft[name]).at
    for(let i=0;i<P.length;i+=4){
      const x=P[i]-from.x, y=P[i+1]-from.y, z=P[i+2]-from.z
      const t=Math.min(1,(d.x*x+d.y*y+d.z*z)/length)
      if(t<=0 || t>=first)continue
      if((x-d.x*t)**2+(y-d.y*t)**2+(z-d.z*t)**2<P[i+3]**2){first=t;part=name}
    }
  }
  return part
}

Object.assign(exports, { PAIRS, balls, blocked, closest, fleshPairs, legPairs, near, patchNormal, restLegs, skinGap, skinNear, tissue })
}
__m['muscle.js'] = exports => {
const { Quaternion: Q, Vector3: V, Euler } = __req('three')
const { ROM } = __req('limits.js')

const D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const turn = (x = 0, y = 0, z = 0) => new Q().setFromEuler(new Euler(x * D, y * D, z * D, 'YXZ')), flip = q => new Q(q.x, -q.y, -q.z, q.w)
const MUSCLES = {
  rf: { limb: 'leg', line: ['aiis', 'patella'], round: [['hip', 'knee']], loose: { hip: 120 }, end: { hip: 0, knee: 125 }, sure: 'guess', from: ['dillen'] },
  ham: { limb: 'leg', line: ['ischium', 'fibula'], round: [['ham']], loose: { hip: -ROM.hipBack, knee: ROM.knee }, end: { hip: 75 }, sure: 'guess', from: ['murray', 'yildirim', 'youdas'] },
  gas: { limb: 'leg', line: ['condyle', 'heel'], round: [['ham', 'heel']], loose: { knee: ROM.knee, ankle: -ROM.plantar }, end: { ankle: 13 }, loaded: { ankle: 34 }, sure: 'guess', from: ['digiovanni', 'hall', 'chan'] },
  fhl: { limb: 'leg', line: ['fhl0', 'talus', 'shelf', 'ball', 'hallux'], round: [['heel']], pulley: { toe: .0126 }, loose: { ankle: -ROM.plantar, toe: -35 }, end: { ankle: 20, toe: 45 }, loaded: { ankle: 40, toe: 60 }, sure: 'guess', from: ['michelson', 'goldmann'] },
  bic: { limb: 'arm', line: ['glenoidTop', 'groove', 'tuber'], round: [['head'], ['front']], loose: { shoulder: 120, elbow: 145 }, end: { shoulder: -ROM.shoulderBack, palm: -90 }, only: 'show', sure: 'guess', from: ['nasa'] },
  tri: { limb: 'arm', line: ['glenoidLow', 'olecranon'], round: [['below', 'olecranon']], loose: {}, end: { shoulder: 180, elbow: 135 }, sure: 'guess', from: ['nasa'] },
  lat: { limb: 'trunk', line: ['crest', 'side', 'lat'], round: [], loose: { side: -50 }, end: { shoulder: 180, side: 50 }, only: 'show', sure: 'guess', from: ['nasa'] },
  fdp: { limb: 'arm', line: ['epicondyle', 'palm', 'knuckle', 'joint2', 'joint3', 'tip'], round: [['wrist']], pulley: { mp: .0131, pip: .0118, dip: .0078 }, loose: { elbow: 145, wrist: -90, grip: 1 }, end: { wrist: 60 }, sure: 'guess', from: ['franko', 'knutson'] }
}
const FINGER = { mp: 68, pip: 92, dip: 75 } // bend at a full grip, see Body.solve

function wrap(a, b, c, lean, r) {
  const L = b.clone().sub(a), h = lean.clone().cross(L); if (h.lengthSq() < 1e-12) return { long: L.length(), on: null }
  h.normalize(); const u = a.clone().sub(c), side = h.clone().multiplyScalar(u.dot(h)), mid = c.clone().add(side); u.sub(side); const v = b.clone().sub(mid), da = Math.max(u.length(), r * 1.0001), db = Math.max(v.length(), r * 1.0001)
  let full = Math.atan2(u.clone().cross(v).dot(h), u.dot(v)); if (full < -Math.PI / 2) full += 2 * Math.PI // the straight line lies on the wrong side of the joint
  const p = Math.acos(r / da), arc = full - p - Math.acos(r / db), on = t => u.clone().normalize().applyAxisAngle(h, p + arc * t).multiplyScalar(r).add(mid)
  return arc <= 0 ? { long: L.length(), on: null } : { long: Math.sqrt(da * da - r * r) + Math.sqrt(db * db - r * r) + r * arc, meet: on(0), leave: on(1), on }
}
function string(a, b, balls) {
  const arc = w => w.on ? Array.from({ length: 9 }, (_, i) => w.on(i / 8)) : []
  if (!balls?.length) return { long: a.distanceTo(b), line: () => [a, b] }
  if (balls.length === 1) { const w = wrap(a, b, ...balls[0]); return { long: w.long, line: () => [a, ...arc(w), b] } }
  let x, y = { on: null, meet: b }
  for (let n = 0; n < 6; n++) { x = wrap(a, y.on ? y.meet : b, ...balls[0]); y = wrap(x.on ? x.leave : a, b, ...balls[1]) }
  const last = x.on ? x.leave : a, target = y.on ? y.meet : b; return { long: x.long - last.distanceTo(target) + y.long, line: () => [a, ...arc(x), ...arc(y), b] }
}

class Muscles {
  constructor(body, Pose) {
    const m = body.rig.muscles, P = ([bone, x, y, z]) => ({ bone: bone.replace(/\.L$/, ''), at: new V(x, y, z) })
    this.body = body; this.Pose = Pose; this.size = m.size; this.points = Object.fromEntries(Object.entries(m.points).map(([k, p]) => [k, P(p)])); this.balls = Object.fromEntries(Object.entries(m.round).map(([k, [c, side, r]]) => [k, { c: P(c), side: P(side), r }]))
    const H = n => body.H[body.ix[n + '.L']]; this.H = { hip: H('upperleg01'), knee: H('lowerleg01'), ankle: H('foot'), toe: H('toe1-1'), elbow: H('lowerarm01'), wrist: H('wrist'), head: new V(...body.rig.socket), skin: H('upperarm01'), collar: H('clavicle') }
    this.back = Object.fromEntries(['thigh', 'shin', 'foot', 'toes', 'upperArm', 'foreArm', 'hand'].map(j => [j, body.A[j + 'L'].clone().invert()])); this.memo = {}
    this.long = {}; for (const k in MUSCLES) { const { loose, end, loaded } = MUSCLES[k]; this.long[k] = { rest: this.length(k, {}), least: this.length(k, loose), most: this.length(k, end), loaded: loaded && this.length(k, loaded) } }
  }
  leg(a) {
    const { H, back } = this, chain = (o, q, from) => p => p.clone().sub(from).applyQuaternion(q).add(o), t = a.thigh, s = t.clone().multiply(a.shin), f = s.clone().multiply(a.foot), e = f.clone().multiply(a.toes), of = (q, j) => q.clone().multiply(back[j])
    const on = { root: p => p.clone().sub(H.hip), thighbone: chain(new V(), of(t, 'thigh'), H.hip) }, k = on.thighbone(H.knee); on.lowerleg01 = chain(k, of(s, 'shin'), H.knee); const n = on.lowerleg01(H.ankle); on.foot = chain(n, of(f, 'foot'), H.ankle); on['toe1-1'] = chain(on.foot(H.toe), of(e, 'toes'), H.toe)
    const c = new V(...this.body.rig.cap).sub(H.knee), q = of(t, 'thigh').slerp(of(s, 'shin'), .8), bend = clamp(2 * Math.atan2(a.shin.x, a.shin.w) / D / 120, 0, 1), in_ = c.clone().applyQuaternion(q).multiplyScalar(-.3 * bend * bend * (3 - 2 * bend)); on.kneecap = chain(k.clone().add(in_), q, H.knee)
    return on
  }
  arm(a) {
    const { H, back, body } = this, chain = (o, q, from) => p => p.clone().sub(from).applyQuaternion(q).add(o), dir = a.dir ?? new V(0, -1, 0).applyQuaternion(a.upperArm), b = body.bladeTurned('L', body.bladeWish('L', dir, a.girdle, a.more)), u = a.upperArm.clone().multiply(back.upperArm), fw = a.upperArm.clone().multiply(a.foreArm), f = fw.clone().multiply(back.foreArm), h = fw.clone().multiply(a.hand).multiply(back.hand)
    const o = new V(); if (a.trunk) { const [collar] = body.shoulder('L', dir, a.girdle, a.more); o.copy(H.head).sub(H.collar).applyQuaternion(collar).add(H.collar) } // for the latissimus the place of the shoulder on the ribcage counts too
    const on = { bladebone: chain(o, b, H.head), armbone: chain(o, u, H.head) }, e = on.armbone(H.elbow); on.ulnabone = chain(e, f, H.elbow)
    const fr = H.wrist.clone().sub(H.elbow).normalize(), rel = f.clone().invert().multiply(h), al = fr.clone().multiplyScalar(rel.x * fr.x + rel.y * fr.y + rel.z * fr.z), tw = new Q(al.x, al.y, al.z, rel.w).normalize(), r0 = new V(...body.rig.radius[0])
    on.radiusbone = chain(on.ulnabone(r0), f.clone().multiply(tw), r0); on.wrist = chain(on.ulnabone(H.wrist), h, H.wrist)
    if (a.trunk) { const { rig, root0 } = body, inv = a.trunk.clone().invert(), hub = new V(...rig.spine.T4), o4 = a.hub; on.spine01 = p => p.clone(); on.root = p => p.clone().sub(root0).sub(o4).applyQuaternion(inv).add(hub) }
    return on
  }
  turns(k, o) {
    if (MUSCLES[k].limb === 'leg') return { thigh: turn(-(o.hip ?? 0)), shin: turn(o.knee ?? 0), foot: turn(-(o.ankle ?? 0)), toes: turn(-(o.toe ?? 0)), toe: o.toe ?? 0 }
    const e = o.shoulder ?? 0, a = { upperArm: turn(-e), foreArm: turn(-(o.elbow ?? 0)), hand: turn(0, o.palm ?? 0, o.wrist ?? 0), grip: o.grip ?? 0, girdle: [0, 0] }
    return MUSCLES[k].limb === 'trunk' ? { ...a, ...this.trunk(turn(0, 0, o.side ?? 0)) } : a
  }
  trunk(q, pose) {
    const p = pose?.clone() ?? new this.Pose(); p.q.chest.copy(q); p.q.pelvis.identity(); p.root.set(0, 0, 0); const c = this.body.column(p, p.world()); return { trunk: p.q.chest, hub: c['v.T4'][1].clone().sub(this.body.root0) }
  }
  of(k, pose, s, upper = pose.q['upperArm' + s]) {
    const m = s === 'L' ? q => q : flip, q = j => m(pose.q[j + s]); if (MUSCLES[k].limb === 'leg') return { thigh: q('thigh'), shin: q('shin').clone().multiply(m(pose.spin(s))), foot: q('foot'), toes: q('toes'), toe: -2 * Math.atan2(pose.q['toes' + s].x, pose.q['toes' + s].w) / D }
    const [dir, girdle, more] = this.body.drive(pose, s, upper); if (s === 'R') dir.x *= -1
    const a = { upperArm: m(upper), foreArm: q('foreArm'), hand: q('hand'), grip: pose.grip[s], girdle, more, dir }
    if (MUSCLES[k].limb !== 'trunk') return a
    if (s === 'L') return { ...a, ...this.trunk(pose.q.chest, pose) }
    const t = this.trunk(pose.q.chest, pose); return { ...a, trunk: flip(t.trunk), hub: new V(-t.hub.x, t.hub.y, t.hub.z) }
  }
  length(k, a, on) {
    const M = MUSCLES[k]; if (!a.thigh && !a.upperArm) a = this.turns(k, a); on ??= M.limb === 'leg' ? this.leg(a) : this.arm(a)
    const put = p => on[p.bone](p.at), whole = M.line.map(n => this.points[n]), cut = k === 'fdp' ? 3 : k === 'fhl' ? 4 : whole.length, pts = whole.slice(0, cut).map(put); let sum = 0
    for (let i = 1; i < pts.length; i++) sum += string(pts[i - 1], pts[i], this.around(M.round[i - 1], put)).long
    if (k === 'fhl') sum += M.pulley.toe * this.size.leg * a.toe * D
    if (k === 'fdp') for (const j in FINGER) sum -= M.pulley[j] * this.size.hand * FINGER[j] * a.grip * D
    return sum
  }
  line(k, s) {
    const M = MUSCLES[k], { body } = this, side = body['side' + s], put = p => body.carry(body.ix[p.bone] === undefined ? p.bone + '.' + s : p.bone, new V(side * p.at.x, p.at.y, p.at.z)), pts = M.line.map(n => put(this.points[n]))
    return pts.flatMap((p, i) => i ? string(pts[i - 1], p, this.around(M.round[i - 1], put)).line().slice(1) : [p])
  }
  stretch(k, pose, s) {
    const L = this.long[k], now = this.length(k, this.of(k, pose, s)), most = pose.pin[s] && L.loaded || L.most; return { now, most, more: now - L.rest, share: (now - L.least) / (most - L.least) }
  }
  table(name, lo, hi, make) { return this.memo[name] ??= { lo, row: Array.from({ length: Math.round((hi - lo) / 5) + 1 }, (_, i) => make(lo + 5 * i)) } }
  read({ lo, row }, x) { const t = clamp((x - lo) / 5, 0, row.length - 1), i = Math.min(row.length - 2, Math.floor(t)); return row[i] + (row[i + 1] - row[i]) * (t - i) }
  find({ lo, row }, y) { const up = row.at(-1) > row[0]; let i = 0; while (i < row.length - 2 && (row[i + 1] < y) === up && row[i + 1] !== y) i++; const d = row[i + 1] - row[i]; return lo + 5 * (i + clamp(d ? (y - row[i]) / d : 0, 0, 1)) }
  ham() { return this.table('ham', 0, 150, knee => this.far('ham', hip => ({ hip, knee }), 0, 160)) }
  rf() { return this.table('rf', 0, 150, knee => this.far('rf', x => ({ hip: -x, knee }), -120, 40)) }
  hipTop(knee) { return this.read(this.ham(), knee) }
  hipBack(knee) { return this.read(this.rf(), knee) }
  kneeLeast(hip) { return hip <= this.ham().row[0] ? -ROM.kneeExtension : this.find(this.ham(), hip) }
  kneeMost(hip) { return -hip <= this.rf().row.at(-1) ? 150 : this.find(this.rf(), -hip) }
  ankleUp(knee, loaded) { return this.read(this.table(loaded ? 'gas1' : 'gas0', 0, 150, knee => this.far('gas', ankle => ({ ankle, knee }), -ROM.plantar, 60, loaded ? this.long.gas.loaded : this.long.gas.most)), knee) }
  toeUp(ankle, loaded) { return this.read(this.table(loaded ? 'fhl1' : 'fhl0', -ROM.plantar, 45, ankle => this.far('fhl', toe => ({ ankle, toe }), -35, 90, loaded ? this.long.fhl.loaded : this.long.fhl.most)), ankle) }
  elbowMost(pose, s, upper) { const a = this.of('tri', pose, s, upper); return this.far('tri', x => ({ ...a, foreArm: turn(-x) }), 0, 150) }
  gripLeast(pose, s) { const a = this.of('fdp', pose, s); return 1 - this.far('fdp', x => ({ ...a, grip: 1 - x }), 0, 1) }
  around(names, put) { return names?.map(n => { const { c, side, r } = this.balls[n], m = put(c); return [m, put(side).sub(m), r] }) }
  far(k, at, lo, hi, most = this.long[k].most) {
    if (this.length(k, at(hi)) <= most) return hi; if (this.length(k, at(lo)) > most) return lo
    for (let n = 0; n < 12; n++) { const m = (lo + hi) / 2; this.length(k, at(m)) <= most ? lo = m : hi = m } return lo
  }
}

Object.assign(exports, { MUSCLES, Muscles })
}
__m['foot.js'] = exports => {
const { Quaternion: Q, Vector3: V } = __req('three')

const D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const ROLL = 10
const SHARE = { shin: .75, thigh: .55, tip: .17, lean: .16 }
function pelvisGoal(l, r) { const both = (a, b) => .9 * Math.max(a, b) + .1 * Math.min(a, b), p = x => Math.max(0, x); return [SHARE.tip * (both(p(l), p(r)) - both(p(-l), p(-r))), SHARE.lean * (r - l)] }
const windlass = (up, loaded) => { up = Math.max(0, up); return (loaded ? .21 : .19) * (Math.min(up, 30) + .5 * Math.max(0, up - 30)) }
const sunk = roll => .35 * roll

const PARTS = ['heel', 'nav', 'cub', 'ray1', 'ray2', 'ray3', 'ray4', 'ray5', 'tip1', 'tip2', 'tip3', 'tip4', 'tip5'], RISE = { nav: 1, cub: .4, ray1: .9, ray2: .8, ray3: .65, ray4: .4, ray5: .3 }
const footBones = rig => rig?.foot ? [...'LR'].flatMap(s => PARTS.map(n => { const [x, y, z] = (rig.sides?.[s] ?? rig).foot[n].at; return { name: `${n}.${s}`, foot: s, head: [s === 'L' ? x : -x, y, z] } })) : []

function footShape(body, s, roll, rise) {
  const k = body['side' + s], f = (body.rig.sides?.[s] ?? body.rig).foot, yaw = body.A['foot' + s], fx = new V(1, 0, 0).applyQuaternion(yaw), fz = new V(0, 0, 1).applyQuaternion(yaw), up = y => new V(0, y, 0), at = n => new V(k * f[n].at[0], f[n].at[1], f[n].at[2])
  const tilt = new Q().setFromAxisAngle(fz, k * roll * D), arm = body.H[body.ix['foot.' + s]].clone().sub(at('heel')), over = arm.clone().applyQuaternion(tilt).sub(arm), out = { ankle: over.clone().add(up(rise / 2)) }
  out.heel = [new Q().setFromAxisAngle(fx, -Math.asin(clamp(RISE.cub * rise / f.heel.long, -.5, .5))).multiply(tilt), up(0)]
  out.nav = [new Q(), up(rise).addScaledVector(fx, over.dot(fx) / 2)]; out.cub = [new Q(), up(RISE.cub * rise)]
  for (let i = 1; i < 6; i++) out['ray' + i] = [new Q().setFromAxisAngle(fx, Math.asin(clamp(RISE['ray' + i] * rise / f['ray' + i].long, -.5, .5))), up(0)]
  return out
}
function footSkin(body, J, W, P, shoe) {
  const f = body.rig?.foot; if (!f) return
  const b = body.ix, of = new Map([...'LR'].flatMap(s => [b['foot.' + s], ...(shoe ? [...PARTS.map(n => b[n + '.' + s]), ...[1, 2, 3, 4, 5].map(n => b[`toe${n}-1.${s}`])] : [])].map(i => [i, s]))), hub = Object.fromEntries([...'LR'].map(s => [s, body.H[b['foot.' + s]]])), H = hub.L.y - body.floor0
  for (let i = 0; i < W.length; i += 4) {
    let c = 0; while (c < 4 && !(W[i + c] && of.has(J[i + c]))) c++; if (c > 3) continue
    const s = of.get(J[i + c]), k = body['side' + s], w = shoe ? [0, 1, 2, 3].reduce((a, n) => a + (of.has(J[i + n]) ? W[i + n] : 0), 0) : W[i + c], p = new V(P[i / 4 * 3], P[i / 4 * 3 + 1], P[i / 4 * 3 + 2]), z = p.z - hub[s].z, stay = smooth(p.y - body.floor0, .55 * H, 1.15 * H) * (1 - smooth(z, .02, .05))
    const heel = 1 - smooth(z, -.01, .03), ray = smooth(z, .02, .05), out = clamp((k * p.x - f.ray1.at[0]) / (f.ray5.at[0] - f.ray1.at[0]), 0, 1), list = [], bend = body.H[b['toe2-1.' + s]].z - hub[s].z, tip = shoe ? smooth(z, bend - .02, bend + .015) : 0, add = (n, x) => { x *= n === 'toe2-1' ? 1 : 1 - tip; if (x > .01) list.push([b[n + '.' + s], x * w]) }
    add('toe2-1', tip)
    add('foot', stay); add('heel', (1 - stay) * heel); const mid = (1 - stay) * (1 - heel) * (1 - ray), fore = (1 - stay) * ray * (1 - heel); add('nav', mid * (1 - out)); add('cub', mid * out)
    add('ray1', fore * clamp(1 - 2 * out, 0, 1)); add('ray3', fore * (1 - Math.abs(2 * out - 1))); add('ray5', fore * clamp(2 * out - 1, 0, 1))
    for (let n = 0; n < 4; n++) if (shoe ? !of.has(J[i + n]) && W[i + n] : n !== c && W[i + n]) list.push([J[i + n], W[i + n]])
    list.sort((x, y) => y[1] - x[1]); const top = list.slice(0, 4), sum = top.reduce((a, x) => a + x[1], 0); let left = 255
    for (let n = 3; n >= 0; n--) { const x = top[n]; J[i + n] = x ? x[0] : 0; W[i + n] = n ? x ? Math.round(x[1] / sum * 255) : 0 : left; left -= W[i + n] }
  }
}

Object.assign(exports, { ROLL, SHARE, footBones, footShape, footSkin, pelvisGoal, sunk, windlass })
}
__m['limits.js'] = exports => {
const { Quaternion: Q, Vector3: V, Euler } = __req('three')

const D = Math.PI / 180, DOWN = new V(0, -1, 0), clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const SOURCES = {
  nasa: { url: 'https://standards.nasa.gov/system/files/tmp/MSIS%20NASA-STD-3000-V1_0.pdf' },
  cdc: { url: 'https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html' },
  cdcStudy: { url: 'https://pubmed.ncbi.nlm.nih.gov/21070485/' },
  cfr: { url: 'https://www.ecfr.gov/current/title-38/chapter-I/part-4/subpart-B/subject-group-ECFRd3005f7d828ea7b/section-4.71a' },
  youdas: { url: 'https://doi.org/10.1519/JSC.0b013e31815f5b7d' },
  hall: { url: 'https://doi.org/10.1016/j.jsams.2016.11.001' },
  cervUp: { url: 'https://doi.org/10.1097/01.brs.0000116998.55056.3c' },
  cervLow: { url: 'https://doi.org/10.1097/01.brs.0000147806.31675.6b' },
  thorTurn: { url: 'https://doi.org/10.1097/BRS.0b013e318267254b' },
  thorSide: { url: 'https://doi.org/10.1016/j.spinee.2013.11.054' },
  lumTurn: { url: 'https://doi.org/10.1007/s00586-007-0373-3' },
  bend: { url: 'https://doi.org/10.1016/j.clinbiomech.2013.10.021' },
  esola: { url: 'https://doi.org/10.1097/00007632-199601010-00017' },
  burnett: { url: 'https://doi.org/10.1016/j.math.2007.01.016' },
  murray: { url: 'https://doi.org/10.1016/s0268-0033(01)00115-2' },
  ludewig: { url: 'https://doi.org/10.2106/JBJS.G.01483' },
  ludewig04: { url: 'https://doi.org/10.2519/jospt.2004.34.3.140' },
  shirai: { url: 'https://doi.org/10.1016/j.jbiomech.2024.112019' },
  roren: { url: 'https://doi.org/10.1186/s12891-024-08093-7' },
  kebaetse: { url: 'https://doi.org/10.1016/s0003-9993(99)90088-6' },
  narimani: { url: 'https://doi.org/10.1016/j.jbiomech.2018.01.017' },
  yildirim: { url: 'https://doi.org/10.4274/balkanmedj.2017.1517' },
  dillen: { url: 'https://pubmed.ncbi.nlm.nih.gov/10871142/' },
  digiovanni: { url: 'https://doi.org/10.2106/00004623-200206000-00010' },
  chan: { url: 'https://doi.org/10.1016/j.fas.2018.04.002' },
  michelson: { url: 'https://doi.org/10.1016/j.fas.2020.07.007' },
  goldmann: { url: 'https://doi.org/10.1111/j.1469-7580.2012.01524.x' },
  franko: { url: 'https://doi.org/10.1016/j.jbiomech.2011.04.025' },
  knutson: { url: 'https://doi.org/10.1016/s0021-9290(00)00159-7' },
  han: { url: 'https://doi.org/10.1589/jpts.27.441' },
  arkel: { url: 'https://doi.org/10.1016/j.jbiomech.2015.09.002' },
  khamis: { url: 'https://doi.org/10.1515/hukin-2015-0037' },
  pinto: { url: 'https://doi.org/10.1016/j.math.2007.06.004' },
  sichting: { url: 'https://doi.org/10.1371/journal.pone.0249965' },
  wang: { url: 'https://doi.org/10.1016/s0021-9290(98)00098-0' },
  browne: { url: 'https://doi.org/10.1302/0301-620X.72B5.2211768' },
  mccully: { url: 'https://doi.org/10.1016/j.jse.2005.05.003' },
  edmondston: { url: 'https://doi.org/10.1016/j.jmpt.2007.01.010' },
  neckTurn: { url: 'https://doi.org/10.1080/10669817.2018.1527565' },
  nawoczenski: { url: 'https://doi.org/10.2106/00004623-199903000-00009' },
  hemmerich: { url: 'https://doi.org/10.1002/jor.20114' }
}
const ROM = { neckBack: 65, neckTurn: 80, shoulderBack: 60, ulna: 43, hipBack: 17, knee: 135, kneeExtension: 1, plantar: 55 }
const FINGER_ENDS = { mp: [0, 90], pip: [0, 100], dip: [0, 80], thumb: { mp: [-20, 40], ip: [-10, 50] } }
const loadReferences = () => import('./rom-sources.js')
const guess = { sure: 'guess', from: [] }
const reference = (...from) => ({ sure: 'ref', from })
const nasa = reference('nasa'), cdc = reference('cdc')
const fingerRows = Object.entries({
  mp: FINGER_ENDS.mp, pip: FINGER_ENDS.pip, dip: FINGER_ENDS.dip,
  thumbMp: FINGER_ENDS.thumb.mp, thumbIp: FINGER_ENDS.thumb.ip
}).flatMap(([joint, [lo, hi]]) => [['finger.' + joint + '.extension', Math.abs(lo)], ['finger.' + joint + '.flexion', hi]])
const LIMITS = {
  neck: { name: 'neck', rows: [['bend', 60], ['extend', ROM.neckBack], ['lateral', 50], ['rotate', ROM.neckTurn, reference('nasa', 'cfr')]], sure: 'ref', from: ['nasa', 'cfr', 'cervUp', 'cervLow', 'neckTurn'] },
  trunk: { name: 'trunk', rows: [['bend', 45], ['extend', 30, reference('cfr')], ['lateral', 50], ['rotate', 40]], sure: 'guess', from: ['cfr', 'narimani', 'thorTurn', 'thorSide', 'lumTurn', 'bend', 'esola', 'burnett', 'edmondston'] },
  shoulder: { name: 'shoulder', rows: [['forwardRaise', 180], ['sideRaise', 180], ['back', ROM.shoulderBack], ['horizontalIn', 135, guess], ['horizontalBack', 30, guess], ['external', 60, guess], ['internal', 80, guess]], sure: 'ref', from: ['nasa', 'shirai', 'roren', 'kebaetse', 'mccully', 'wang', 'browne'] },
  girdle: { name: 'girdle', rows: [['shrug', 20], ['lower', 10], ['protract', 20], ['girdleBack', 20]], sure: 'guess', from: ['ludewig04', 'ludewig'] },
  elbow: { name: 'elbow', rows: [['flexion', 145], ['extension', 5, cdc]], sure: 'ref', from: ['nasa', 'cdc'] },
  wrist: { name: 'forearmWrist', rows: [['pronation', 90], ['supination', 90], ['wristFlex', 90], ['wristExt', 70], ['ulnar', ROM.ulna], ['radial', 25]], sure: 'ref', from: ['nasa'] },
  hip: { name: 'hip', rows: [['bentKnee', 125], ['straightKnee', 90, guess], ['back', ROM.hipBack, cdc], ['abduct', 45], ['adduct', 20, guess], ['externalStraight', 51, reference('han')], ['internalStraight', 47, reference('han')], ['hipRotation', 43, reference('han')]], sure: 'ref', from: ['nasa', 'cdc', 'youdas', 'murray', 'han', 'arkel'] },
  knee: { name: 'knee', rows: [['flexion', ROM.knee], ['deepKnee', 150, guess], ['extension', ROM.kneeExtension, cdc]], sure: 'ref', from: ['nasa', 'hemmerich', 'cdc'] },
  ankle: { name: 'ankle', rows: [['dorsiStraight', 13, reference('digiovanni')], ['dorsiBent', 20, reference('digiovanni')], ['loadedStraight', 34], ['loadedBent', 40, reference('hall')], ['plantar', ROM.plantar, nasa], ['inversion', 30], ['eversion', 20], ['inward', 20], ['outward', 10]], sure: 'guess', from: ['nasa', 'hall', 'digiovanni', 'chan'] },
  fingers: { name: 'fingers', rows: fingerRows, sure: 'guess', from: ['franko', 'knutson'] },
  tread: { name: 'tread', rows: [['eversionHeel', 10], ['inversionHeel', 10]], sure: 'guess', from: ['khamis', 'pinto'] },
  toes: { name: 'toes', rows: [['toeUp', 60], ['flexion', 35]], sure: 'guess', from: ['nawoczenski', 'michelson', 'sichting'] }
}

const along = (t, x) => { let i = 1; while (i < t.length - 1 && x > t[i][0]) i++; const [a, b] = [t[i - 1], t[i]]; return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0]), 0, 1) }
const BACK = [[0, -180], [12, -180], [20, -100], [ROM.shoulderBack, -90], [90, -30], [164, -30], [168, -42], [170, -53], [172, -88], [173, -180]], ACROSS = [[0, 180], [12, 180], [20, 135], [150, 135], [172, 180]]
const OVERHEAD_TURN = 35
const OVERHEAD_ZERO = 100, outer = OVERHEAD_TURN + 50, inner = 50 - OVERHEAD_TURN
const OUT_FRONT = [[0, 60], [90, 0], [150, outer]], IN_FRONT = [[0, 80], [90, 140], [150, 25], [180, inner]]
const OUT = [[0, 60], [90, 90], [150, outer]], IN = [[0, 80], [90, 70], [150, 25], [180, inner]]
const UP = new V(0, 1, 0), OVER = new Q(0, 0, 1, 0) // sideways raise through 180

const HIP_OPEN = [[-ROM.hipBack, 35], [0, 45], [60, 60], [90, 60], [125, 45]], HIP_CLOSE = [[-ROM.hipBack, 12], [0, 20], [60, 25], [90, 25], [125, 15]]
const HIP_OUT = [[-ROM.hipBack, 30], [0, 51], [90, 43], [125, 40]], HIP_IN = [[-ROM.hipBack, 38], [0, 47], [90, 43], [125, 20]]
const hipSide = bend => [along(HIP_CLOSE, bend), along(HIP_OPEN, bend)]
const hipTurn = (bend, side) => {
  const [close, open] = hipSide(bend), x = Math.min(1, side > 0 ? side / open : -side / close) ** 2, [a, b] = side > 0 ? [.5, .25] : [.45, .45]
  return [along(HIP_IN, bend) * (1 - a * x), along(HIP_OUT, bend) * (1 - b * x)]
}
const NOD = 'XZY'
const hipOf = (q, k) => { const e = new Euler().setFromQuaternion(q, 'XZY'); return [-e.x / D, k * e.z / D, k * e.y / D] }
const hipAt = (bend, side, turned, k) => new Q().setFromEuler(new Euler(-bend * D, k * turned * D, k * side * D, 'XZY'))
const armTurn = (up, head) => { const w = clamp(head / 90, 0, 1), mix = (a, b) => along(a, up) * (1 - w) + along(b, up) * w; return [mix(IN, IN_FRONT), mix(OUT, OUT_FRONT)] }

const bendOf = q => { const a = 2 * Math.atan2(q.x, q.w) / D; return a > 180 ? a - 360 : a < -180 ? a + 360 : a }
const turn = (x, y, z, order = 'YXZ') => new Q().setFromEuler(new Euler(x * D, y * D, z * D, order))
function split(q) {
  const dir = DOWN.clone().applyQuaternion(q), swing = new Q().setFromUnitVectors(DOWN, dir), t = swing.invert().multiply(q)
  let a = 2 * Math.atan2(t.y, t.w) / D; if (a > 180) a -= 360; if (a < -180) a += 360
  return { dir, turned: a }
}
const join = (dir, turned) => new Q().setFromUnitVectors(DOWN, dir).multiply(new Q().setFromAxisAngle(new V(0, 1, 0), turned * D))

function armZero(dir, up, head, k) {
  if (up >= 150) return new Q().setFromUnitVectors(UP, dir).multiply(OVER).multiply(turn(0, k * OVERHEAD_ZERO, 0))
  return join(dir, k * (OVERHEAD_ZERO - 2 * head) * Math.max(0, (up - 90) / 60))
}
const height = dir => Math.atan2(Math.hypot(dir.x, dir.z), -dir.y) / D
const heading = (dir, k) => Math.atan2(dir.z, k * dir.x) / D
function armOf(q, k) {
  const dir = DOWN.clone().applyQuaternion(q), up = height(dir), head = heading(dir, k)
  const t = armZero(dir, up, head, k).invert().multiply(q)
  const sign = t.w < 0 ? -1 : 1
  const turned = 2 * Math.atan2(k * sign * t.y, sign * t.w) / D
  return { dir, up, head, turned: Math.abs(turned) < 1e-10 ? 0 : turned }
}
const armAt = (dir, turned, k) => armZero(dir, height(dir), heading(dir, k), k).multiply(turn(0, k * turned, 0))

const armHeading = (up, plane) => along(plane === 'back' ? BACK : ACROSS, up)

function armTop(head, up, high) {
  const ease = head > -45 && head < 135 ? 25 : 0, fits = e => head + ease >= along(BACK, e) && head - ease <= along(ACROSS, e); let e = Math.min(up, high)
  while (e < high && fits(e + 1)) e++
  return Math.min(e, high)
}
const NAMES = { head: 'neck', chest: 'trunk', upperArm: 'shoulder', foreArm: 'elbow', hand: 'wrist', thigh: 'hip', shin: 'knee', foot: 'ankle', toes: 'toes' }
const hipTop = (by, knee, tilt, cap = Infinity) => Math.max(0, Math.min(125 - tilt, by.hipTop(knee), cap - tilt))
const hipBack = (by, knee) => Math.min(ROM.hipBack, by.hipBack(knee))
const kneeEnds = (by, { hip, loaded, cap = Infinity }) => { const most = Math.min(loaded ? 150 : ROM.knee, cap, hip === undefined ? 150 : by.kneeMost(hip)); return [Math.min(most, hip === undefined ? -ROM.kneeExtension : by.kneeLeast(hip)), most] }
function within(joint, q, { knee = 0, loaded = false, tilt = 0, high = 180, by, hip, ankle = 0, give = 0, most, lock, cap = Infinity, part } = {}) {
  const k = /R$/.test(joint) ? -1 : 1, j = joint.replace(/[LR]$/, ''), hits = []
  if (lock) return { q: lock.clone(), hits: q.angleTo(lock) > .3 * D ? [[NAMES[j] ?? '', 'locked', null]] : [] }
  const cut = (v, lo, hi, name, less, more) => { const c = clamp(v, lo, hi); if (Math.abs(c - v) > .3) hits.push([name, v > hi ? more : less, Math.round(Math.abs(v > hi ? hi : lo))]); return c }
  const box = (name, x, y, z) => { const e = new Euler().setFromQuaternion(q, 'YXZ'); return turn(cut(e.x / D, ...x.slice(0, 2), name, ...x.slice(2)), k * cut(k * e.y / D, ...y.slice(0, 2), name, ...y.slice(2)), k * cut(k * e.z / D, ...z.slice(0, 2), name, ...z.slice(2))) }
  const spine = (name, fore, back, twist, side, loss, lossBack, leans) => {
    const order = j === 'head' ? NOD : 'YXZ', e = new Euler().setFromQuaternion(q, order), [hx, hy, hz] = part?.held ?? [0, 0, 0], g = part?.share ?? [1, 1, 1, 1]; fore *= g[0]; back *= g[1]; twist *= g[2]; side *= g[3]
    const x = cut(e.x / D - hx, -back, fore, name, 'extend', 'bend'), f = (x / (x > 0 ? fore : back)) ** 2
    const most = twist * (1 - (x > 0 ? loss : lossBack) * f), y = cut(e.y / D - hy, -most, most, f > .1 ? name + 'Bent' : name, 'rotate', 'rotate'), t = (y / most) ** 2, lean = side * (1 - .3 * f) * leans(Math.sqrt(t))
    return turn(x + hx, y + hy, cut(e.z / D - hz, -lean, lean, f + t > .1 ? name + 'Combined' : name, 'lateral', 'lateral') + hz, order)
  }
  let out
  if (j === 'pelvis') return { q, hits }
  if (j === 'head') out = spine('neck', 60, ROM.neckBack, ROM.neckTurn, 50, 1 - 45 / ROM.neckTurn, .25, t => 1 - .45 * clamp((t * ROM.neckTurn - 38) / (ROM.neckTurn - 38), 0, 1))
  else if (j === 'chest') out = spine('trunk', 45, 30, 40, 50, .35, .1, t => Math.sqrt(1 - .5 * t * t))
  else if (j === 'foreArm') out = turn(cut(bendOf(q), -Math.min(145, cap, bendOf(q) < -100 && most ? most() : 145), 5, 'elbow', 'flexion', 'extension'), 0, 0)
  else if (j === 'shin') out = turn(cut(bendOf(q), ...kneeEnds(by, { hip, loaded, cap }), 'knee', 'extension', 'flexion'), 0, 0)
  else if (j === 'hand') out = box('wrist', [-25, ROM.ulna, 'radial', 'ulnar'], [-90, 90, 'palm', 'palm'], [-90, 70, 'wristFlex', 'wristExt'])
  else if (j === 'toes') out = box('toes', [-Math.max(-35, Math.min(60, by.toeUp(ankle, loaded))), 35, 'toeUp', 'flexion'], [0, 0, 'twist', 'twist'], [0, 0, 'lateral', 'lateral'])
  else if (j === 'foot') {
    const bent = clamp(knee / 30, 0, 1)
    out = box('ankle', [-Math.min(loaded ? 40 : 20, by.ankleUp(knee, loaded), cap), ROM.plantar, 'dorsi', 'plantar'], [-20 - 20 * bent + Math.min(0, give), 10 + 20 * bent + Math.max(0, give), 'inward', 'outward'], [-30, 20, 'inversion', 'eversion'])
  } else if (j === 'thigh') {
    const [flex, side, turned] = hipOf(q, k), f = cut(flex, -hipBack(by, knee), hipTop(by, knee, tilt, cap), 'hip', 'back', 'flexion')
    for (const h of hits) if (h[1] === 'flexion') h[2] += Math.round(tilt) // said as it is measured, from the trunk
    const [close, open] = hipSide(f + tilt), a = cut(side, -close, open, 'hip', 'adduct', 'abduct'), [inwards, outwards] = hipTurn(f + tilt, a)
    out = hipAt(f, a, cut(turned, -inwards, outwards, 'hipHere', 'internal', 'external'), k)
  } else {
    high = Math.min(high, cap)
    const { dir, turned, up, head } = armOf(q, k)
    let u = up, h = head
    const nearest = e => { // the closest allowed heading at height e, and how far from the wanted direction it is
      const lo = along(BACK, e), hi = along(ACROSS, e); let g = head
      if (g < lo || g > hi) { const far = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d) }; g = far(g, lo) < far(g, hi) ? lo : hi }
      return [Math.cos(up * D) * Math.cos(e * D) + Math.sin(up * D) * Math.sin(e * D) * Math.cos((g - head) * D), g]
    }
    if (up > high + 1e-8 || Math.abs(nearest(up)[1] - head) > 1e-8) {
      let best = -2; const look = e => { if (e < 0 || e > high) return; const [c, g] = nearest(e); if (c > best) { best = c; u = e; h = g } }
      for (let e = 0; e <= high; e += 6) look(e); look(high)
      for (let w = 3; w > .02; w /= 2) { const c = u; look(c - w); look(c + w) }
      if (Math.acos(clamp(best, -1, 1)) / D > .3) hits.push(up > high && u > high - 1 ? ['shoulder', high < 175 && cap > high ? 'raiseHere' : 'raise', Math.round(high)] : ['shoulder', head < 0 && head > -180 && Math.abs(h) < 101 ? 'back' : 'across', null])
    }
    let at = q, angle = turned
    if (u !== up || h !== head) {
      const to = new V(k * Math.sin(u * D) * Math.cos(h * D), -Math.cos(u * D), Math.sin(u * D) * Math.sin(h * D))
      at = new Q().setFromUnitVectors(dir, to).multiply(q); angle = armOf(at, k).turned
    }
    const [inwards, outwards] = armTurn(u, h), t = cut(angle, -inwards, outwards, u > 30 ? 'shoulderHere' : 'shoulder', 'internal', 'external')
    out = t === angle ? at.clone() : at.clone().multiply(turn(0, k * (t - angle), 0))
  }
  return { q: out, hits }
}
const COLLAR = { up: 25, back: 29 }
function easeEnd(x, end, width = 2) {
  if (x <= end - width) return x
  if (x >= end + width) return end
  return end - (end + width - x) ** 2 / (4 * width)
}
function girdleWithin([up, fore], blade, more = 0, share = 0) {
  up = clamp(up, -10, 20); fore = clamp(fore, -20, 20)
  if (blade) {
    const room = (COLLAR.up - blade.lift - more * .6) / (1 + .3 * share)
    if (up > 0) up = room <= 0 ? 0 : easeEnd(up, room, Math.min(2, room))
    if (fore < 0) fore = -easeEnd(-fore, COLLAR.back - blade.back)
  }
  return [up, fore]
}
const excess = (joint, q, state) => q.angleTo(within(joint, q, state).q) / D

Object.assign(exports, { COLLAR, FINGER_ENDS, LIMITS, NOD, OVERHEAD_TURN, ROM, SOURCES, armAt, armHeading, armOf, armTop, armTurn, bendOf, easeEnd, excess, girdleWithin, hipAt, hipBack, hipOf, hipSide, hipTop, hipTurn, join, kneeEnds, loadReferences, split, within })
}
__m['hold.js'] = exports => {
const { Matrix4, Quaternion: Q, Vector3: V } = __req('three')
const { GIVE, ball, grasp, lay, rest, rod, bones, oppose, close, padContact } = __req('grip.js')
const T = __req('three')
const { near, skinNear } = __req('touch.js')
const { excess, FINGER_ENDS } = __req('limits.js')

const D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const ENDS = FINGER_ENDS
const bat = u => { const s = (a, b) => { const t = clamp((u - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }; return u < .002 ? .0215 : u < .011 ? .0235 : .0122 + .0113 * (1 - s(.011, .021)) + .0010 * s(.2, .34) + .0188 * s(.34, .62) }
const TOOLS = {
  ball: { kind: 'ball', r: .0366, ways: ['palm', 'seam'] },
  bat: { kind: 'rod', long: .84, r: bat, way: { from: .060 } },
  bar: { kind: 'rod', long: .5, size: [15, 70, 30] }
}

function frame(b, s) {
  const A = b.A['hand' + s], c = [new V(0, -1, 0), new V(0, 0, 1), new V(-b['side' + s], 0, 0)].map(v => v.applyQuaternion(A)); return { o: b.H[b.ix['wrist.' + s]], c, flip: b['side' + s] }
}
const into = (F, p) => { const v = p.clone().sub(F.o); return F.c.map(c => v.dot(c)) }, line = (F, a) => F.c[0].clone().multiplyScalar(a[0]).addScaledVector(F.c[1], a[1]).addScaledVector(F.c[2], a[2])
const out = (F, p) => line(F, p).add(F.o)
const unit = a => { const l = Math.hypot(...a); return a.map(x => x / l) }, minus = (a, b) => a.map((x, i) => x - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
function digits(b, s) {
  const F = frame(b, s); return [1, 2, 3, 4, 5].map(f => {
    const joints = [1, 2, 3].map(k => into(F, b.H[b.ix[`finger${f}-${k}.${s}`]])), t = unit(minus(joints[2], joints[0]))
    if (f === 1) { const u = [0, -1, .15], k = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; return { joints, axes: [[1, 0, 0], [0, 0, 1], unit(cross(t, unit(u.map((x, i) => x - k * t[i]))))] } }
    const h = unit([t[1], -t[0], 0]); return { joints, axes: [[0, 0, 1], h, h] }
  })
}
function turns(b, s, angles) {
  const all = (b.digitsOf ??= {})[s] ??= digits(b, s), F = frame(b, s), q = (a, deg) => new Q().setFromAxisAngle(line(F, a), deg * D * F.flip)
  return all.map((d, i) => { const x = angles[i], one = q(d.axes[0], x[0]).multiply(q(d.axes[1], x[1])), two = one.clone().multiply(q(d.axes[2], x[2])); return [one, two, two.clone().multiply(q(d.axes[2], x[3]))] })
}
const fistFit = {
  81: [[20,-25,11,45],[-8,56.51043678741736,80.08092942931451,73.32373860439306],[0,63.00574940177879,93.634745745076,76.71156905799727],[1,63.95524484040109,92.9934294070888,79],[3,63.45560203193733,87.71879353217994,79]],
  106: [[25,-17,19,34],[-8,57.6096943050849,80.52007017909403,73.7801786101386],[0,65.26972622916104,92.53964570519612,77.14060678319026],[1,67.85315360489608,90.21257769720168,78.25261255908777],[3,62.79668317293086,87.89356171238639,79]]
}
const resting = {
  81: [[16.49,12.92,5.68],[20.99,5.37,2.29],[20.04,6.01,0],[21.54,11.28,0]],
  106: [[15.39,12.48,5.22],[18.73,6.46,1.86],[16.15,8.79,.75],[22.2,11.11,0]]
}
const straight = [[-17,1,1,1],[2,1,1,1],[13,1,1,1],[20,1,1,1]]
const fan = [[14,2,2,1],[12,1,1,1],[6,2,2,1],[-8,4,2,2]]
function shapeFit(span) {
  const small = span === 81
  const folded = (index,middle,ring,little) => [
    [2,72,index,70],[4,77,middle,74],[7,76,ring,74],[4,74,little,76]
  ]
  const curl = small ? folded(79.5,91.5,85,84) : folded(80.5,92,86,84.5)
  const point = small ? folded(0,93,85.5,84) : folded(0,93.5,86.5,84.5)
  const peace = small ? folded(0,0,84.5,82.5) : folded(0,0,85,83)
  const pinkie = small ? folded(81.5,92,81,0) : folded(83.5,93,81.5,0)
  return {
    flat: [[-10,-30,12,3], ...straight],
    spread: [[-10,0,-10,-8],[8,2,2,1],[5,1,1,1],[0,2,2,1],fan[3]],
    point: [[35,-9,17,36],[-8,2,2,1], ...point.slice(1)],
    peace: [[51,small?-8:-9,15,37],[2,1,1,1],[-10,5,2,1], ...peace.slice(2)],
    thumb: [[-7,-4,-12,-5], ...curl],
    pinkie: [[17,-11,10,31], ...pinkie.slice(0,3),[0,4,3,2]],
    fingerHeart: [[10,-20,-8,1],[-6,75,32,12], ...curl.slice(1)],
    ok: [[8,-20,3,16],[-2,31,57,38], ...fan.slice(1)],
    flick: [[12,-21,13,22],[-3,small?25:20,88,62], ...curl.slice(1)],
    claw: [[5,14,27,44], ...fan.map(([x])=>[x,12,64,45])],
    gun: [[-10,3,-18,-7],[-10,2,2,1], ...curl.slice(1)],
    clasp: [[16,-8,6,10],[-9,2,2,1],[14,38,57,32],[3,42,68,37],[-9,42,70,39]],
    heart: [[15,-9,-10,-7], ...straight.map(([x])=>[x,8,51,55])]
  }
}
const shapes = {81:shapeFit(81), 106:shapeFit(106)}
const handShapes = ['fist', ...Object.keys(shapes[81])]
const paired = name => name === 'clasp' || name === 'heart'
function handAngles(b,s,name) {
  const span = 1000*b.H[b.ix['wrist.'+s]].distanceTo(b.H[b.ix['finger3-1.'+s]]) < 93.5 ? 81 : 106
  if (name === 'fist') return fistFit[span]
  return shapes[span][name].map((x,i) => i ? x.map((a,k) => k ? a-resting[span][i-1][k-1] : a) : x)
}
function fistTurns(b, s, amount, g, name = 'fist') {
  const cache = (b.fists ??= {})[s] ??= {}
  const full = cache[name] ??= turns(b, s, handAngles(b,s,name))
  if (amount === 1) return full
  const A = b.A['hand'+s], hinge = new V(0,0,-b['side'+s]).applyQuaternion(A)
  const th = new V(0,-1,0).applyQuaternion(A)
  const blend = amount * (.75 + .25 * amount)
  const base = name === 'fist' ? amount ** 3 : blend
  const tip = name === 'fist' ? amount ** 2 * (3 - 2 * amount) : blend
  return full.map((digit, i) => {
    const knuckle = !i && name === 'pinkie' ? amount ** 2.5 : base
    const q = new Q()
    return digit.map((target, k) => {
      const local = k ? digit[k-1].clone().invert().multiply(target) : target
      const normal = new Q()
      if (!i && !k) normal.setFromAxisAngle(th, D * g * 38 * b['side'+s])
      normal.multiply(new Q().setFromAxisAngle(hinge, D * g * (i ? [68,92,75] : [10,35,40])[k]))
      return q.multiply(normal.slerp(local, i && k ? tip : knuckle)).clone()
    })
  })
}

function handOf(b, s) {
  const kept = (b.handsOf ??= {}); if (kept[s]) return kept[s]
  const F = frame(b, s), all = digits(b, s), { J, W, P } = b.flesh, palm = [], palmId = [], own = all.map(() => ({ skin: [], weights: [], part: [], id: [] }))
  const at = new Map(); [1, 2, 3, 4, 5].forEach((f, i) => [1, 2, 3].forEach(k => at.set(b.ix[`finger${f}-${k}.${s}`], [i, k])))
  for (let i = 0; i < P.length / 3; i++) {
    let c = 0; for (let k = 1; k < 4; k++) if (W[i * 4 + k] > W[i * 4 + c]) c = k
    const j = J[i * 4 + c], where = at.get(j); if (!where && j !== b.ix['wrist.' + s]) continue
    const p = into(F, new V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); if (!where) { palm.push(...p); palmId.push(i); continue }
    const o = own[where[0]], w = [0, 0, 0, 0]; for (let k = 0; k < 4; k++) { const n = at.get(J[i * 4 + k]); w[n && n[0] === where[0] ? n[1] : 0] += W[i * 4 + k] / 255 }
    o.skin.push(...p); o.weights.push(...w); o.part.push(where[1] - 1); o.id.push(i)
  }
  const ends = all.map((d, i) => {
    const o = own[i], [p, q, r] = d.joints, t = unit(minus(r, q)); let far = 0, tip = r
    for (let k = 0; k < o.part.length; k++) if (o.part[k] === 2) { const v = [0, 1, 2].map(n => o.skin[k * 3 + n] - r[n]), u = v[0] * t[0] + v[1] * t[1] + v[2] * t[2]; if (u > far) { far = u; tip = [0, 1, 2].map(n => o.skin[k * 3 + n]) } }
    const thick = [0, 1, 2].map(n => {
      const a = [p,q,r][n], v = new V(...minus([q,r,tip][n],a))
      const axis = new V(...d.axes[1]).cross(v).cross(v).normalize(), w = []
      for (let k = 0; k < o.part.length; k++) {
        const point = new V().fromArray(o.skin,3*k).sub(new V(...a)), u = point.dot(v)/v.lengthSq()
        if (u > .32 && u < .68) w.push(point.dot(axis))
      }
      return w.length ? (Math.max(...w)-Math.min(...w))/2 : .007
    })
    const steep = v => Math.atan2(v[2], Math.hypot(v[0], v[1])) / D, e = r.map((x, n) => r[n] + (tip[n] - r[n]) * .86), dirs = [minus(q, p), minus(r, q), minus(e, r)].map(steep), bent = i ? [dirs[0], dirs[1] - dirs[0], Math.max(0, dirs[2] - dirs[1])] : [0, 0, 0]
    const E = ENDS, low = i ? [-20, E.mp[0] - bent[0], E.pip[0] - bent[1], E.dip[0] - bent[2]] : [-10, -30, E.thumb.mp[0], E.thumb.ip[0]], high = i ? [20, E.mp[1] - bent[0], E.pip[1] - bent[1], E.dip[1] - bent[2]] : [90, 25, E.thumb.mp[1], E.thumb.ip[1]]
    return { ...d, tip: r.map((x, n) => x + (tip[n] - x) * (1 - thick[2] / Math.max(far, 1e-6))), thick, bent, low, high, skin: new Float64Array(o.skin), weights: new Float64Array(o.weights), part: o.part, id: o.id }
  })
  return kept[s] = { digits: ends, palm: new Float64Array(palm), palmId, size: Math.hypot(...ends[2].joints[0]) }
}

function plan(b, o) {
  const key = JSON.stringify(o), kept = b.plans ??= new Map(); if (kept.has(key)) return kept.get(key)
  const H = handOf(b, 'L'), T = TOOLS[o.tool], k = H.size
  let thing, c, a, r, angles
  if (T.kind === 'ball') {
    r = T.r
    const seam = o.way === 'seam'
    c = rest(H.palm, r, { at: [k*(o.x ?? (seam ? 1.07 : .98)), k*(o.y ?? (seam ? .1 : .05))], off: o.off ?? (seam ? .010 : .0015) })
    a = [0, 1, 0]; thing = ball(c, r)
    const thumb = { ease: seam ? [40,20,5,10] : [20,15,5,10], from: [[20,20,5,10],[40,25,5,10],[55,20,10,15]],
      over: p => p[2]-c[2]+r*(seam ? .1 : .35) }
    const wants = H.digits.slice(1).map((d,i) => {
      if (i === 3) return {want:[0,0,0],ease:[6,22,24,14],free:[.3,.15,.12,.12]}
      return {want: seam ? [0,.1,2] : [.2,.6,1], free:[.45,.005,.004,.004]}
    })
    angles = grasp(H,thing,{spread:seam ? [-2,2,1,6] : [-5,4,6,6],wants,thumb}).angles
  } else {
    const size = clamp(o.size ?? 30,15,70)
    r = T.r ?? (() => size/2000)
    const from = o.from ?? T.way?.from ?? T.long/2
    const anchors = Array.from({length:12},(_,i) => 15+i*5)
    if (o.tool === 'bar' && !anchors.includes(size)) {
      const hi = anchors.findIndex(n => n > size), lo = hi-1
      const t = (size-anchors[lo])/(anchors[hi]-anchors[lo])
      const [l,u] = [lo,hi].map(i => plan(b,{...o,size:anchors[i]}))
      const mix = (v,w) => v.map((x,i) => x+(w[i]-x)*t)
      a = unit(mix(l.a,u.a)); c = mix(l.thing.c,u.thing.c)
      angles = l.angles.map((x,i) => mix(x,u.angles[i]))
    } else {
      const scaled = r(from)*2/k
      const long = o.tool === 'bat' ? clamp((k-.082)/.024,0,1) : 0
      const x = o.x ?? .9-.15*long+.05*clamp((scaled-.5)/.38,0,1)
      ;({c,a} = lay(H.palm,r,{at:[k*x,0],slant:o.slant ?? 12-3*long,along:from}))
      c[2] += .00025 - Math.max(0,.065-.18*scaled)*Math.max(0,k-.076)*2
      if (o.tool === 'bat' && from > T.way.from) c[2] -= .00045
    }
    thing = rod(c,a,u => r(u+from))
    thing.over = p => p[2]-thing.c[2]-a[2]*p[1]/a[1]
    const width = r(from)*2/k, spread = o.spread ?? [-5,4,9,12]
    const four = angles?.slice(1) ?? H.digits.slice(1).map((d,i) => {
      const s = spread[i], bend = 100/(1+width*3), x = [s,[18,30,32,20][i],bend,.6*bend]
      return close(d,thing,{from:[x,[s,10,30,15]],ease:x,free:[.4,.012,.01,.01]}).x
    })
    const thumb = oppose(H,thing,four,angles ? [angles[0]] : [[42,0,15,20],[60,5,0,15],[50,25,0,10],[32,18,10,25]],[52,10,10,18])
    angles = [padContact(H,thing,four,thumb),...four]; c = c.map((x,i) => x-a[i]*from)
  }
  const made = { ...o, thing, c, a, r, angles }
  made.gaps = touching(b,'L',made).gaps
  made.onFinger = T.kind === 'rod' && made.gaps[0][2] > GIVE
  kept.set(key,made); return made
}
function bends(b, angles) { return handOf(b, 'L').digits.map((d, i) => d.bent.map((x, n) => Math.round(x + angles[i][n + 1]))) }

const holders = h => !h ? [] : h.two ? [h.s, h.s === 'L' ? 'R' : 'L'] : [h.s]
function held(b, h, s) {
  if (!h || !b.flesh || !holders(h).includes(s)) return null; const o = { tool: h.tool }; if (h.way) o.way = h.way; if (TOOLS[h.tool].size) o.size = h.size
  if (h.two && s === h.s) o.from = Math.round((TOOLS[h.tool].way.from + breadth(b)) * 1000) / 1000; return plan(b, o)
}
function breadth(b) { const [, i, , , l] = handOf(b, 'L').digits; return i.joints[0][1] - l.joints[0][1] + i.thick[1] + l.thick[1] + .015 }
function seat(b, s, p) {
  const F = frame(b, s), y = line(F, p.a).normalize(), z = F.c[2].clone().addScaledVector(y, -F.c[2].dot(y)).normalize(); return new Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(out(F, p.c))
}
function toolAt(b, h) { const s = h.by ?? h.s, p = held(b, h, s); return p && b.m[b.ix['wrist.' + s]].clone().multiply(seat(b, s, p)) }

function bring(b, pose, s, T, p, roll, elbow) {
  const j = 'hand' + s, wr = b.ix['wrist.' + s], M = T.clone().multiply(new Matrix4().makeRotationY(roll * D)).multiply(seat(b, s, p).invert()), goal = b.H[wr].clone().applyMatrix4(M), q = new Q().setFromRotationMatrix(M).multiply(b.A[j])
  b.reach(pose, 'arm', s, goal, elbow ?? null); const w = pose.world(); pose.q[j].copy(w['foreArm' + s].invert().multiply(q)); const past = b.limits ? excess(j, pose.q[j], b.state(pose, j)) : 0; b.solve(pose)
  return { miss: b.at('wrist.' + s).distanceTo(goal), past, bent: 2 * Math.acos(clamp(Math.abs(pose.q[j].w), 0, 1)) / D }
}
const bad = r => r.miss * 3000 + r.past * 6 + r.bent * .15
const arms = [...'LR'].flatMap(s => ['upperArm','foreArm','hand'].map(j => j+s))
const other = s => s === 'L' ? 'R' : 'L'
const copyArm = (to,from,s) => {
  for (const j of arms) if (j.endsWith(s)) to.q[j].copy(from.q[j])
}
function legal(b,pose) {
  return b.excess(pose,arms)<.01 && !skinNear(b,-.0005).length &&
    !near(b,.0003).some(c => /upperArm|ulna|radius|hand/.test(c.a+c.b)) && !bumps(b,pose.tool).length
}
function attempt(b,pose,solve) {
  const limits = b.limits, hits = b.hits
  b.limits = true; b.hits = []
  try { return solve() }
  finally { b.limits = limits; b.hits = hits; b.solve(pose) }
}
function follow(b, pose, { fresh = false, by } = {}) {
  const h = pose.tool
  if (!h?.two) return true
  return attempt(b,pose,() => {
    const lead = by ?? h.by ?? h.s, s = other(lead), p = held(b,h,s)
    const roll = ((h.roll ?? 0)%360)*(lead === (h.by ?? h.s) ? 1 : -1)
    b.solve(pose)
    const T = toolAt(b,{...h,by:lead})
    if (b.excess(pose,arms.filter(j=>j.endsWith(lead)))>.009) return false
    const tries = fresh || h.roll === undefined ?
      Array.from({length:12},(_,i)=>roll+30*i) : [roll,roll-4,roll+4]
    for (const r of tries) {
      const t = pose.clone()
      t.tool.by = lead; t.tool.roll = r
      const x = bring(b,t,s,T,p,r)
      if (x.miss>.00025 || x.past>.009 || !legal(b,t)) continue
      copyArm(pose,t,s); h.by = lead; h.roll = r
      return true
    }
    return false
  })
}
const stance = { at:[.12,-.06,.24], along:[.35,.85,-.35] }
function offer(b,pose,{at,along}=stance) {
  const h = pose.tool, k = b['side'+h.s], start = pose.clone()
  const rest = b.preset('stand')
  for (const j of arms) if (!pose.rules.lock[j]) start.q[j].copy(rest.q[j])
  const w = b.solve(start)
  const way = v => new V(k*v[0],v[1],v[2]).applyQuaternion(w.chest)
  const y = way(along).normalize(), z = way([0,0,1])
  z.addScaledVector(y,-z.dot(y)).normalize()
  const o = b.at('upperarm01.L').lerp(b.at('upperarm01.R'),.5).add(way(at))
  const T = new Matrix4().makeBasis(y.clone().cross(z),y,z).setPosition(o.addScaledVector(y,-held(b,h,h.s).from))
  return attempt(b,pose,() => {
    const choices = s => {
      b.solve(start)
      const pole = b.at('upperarm01.'+s).add(way([s === h.s ? .35 : -.35,-.35,-.05]))
      const p = held(b,h,s), list = []
      function sample(roll) {
        const t = start.clone(), r = bring(b,t,s,T,p,roll,pole)
        list.push({t,roll,...r,cost:bad(r)})
      }
      for (let r=-180; r<180; r+=45) sample(r)
      for (const step of [22.5,11.25,5.625]) {
        const center = list.sort((a,b)=>a.cost-b.cost)[0].roll
        sample(center-step); sample(center+step)
      }
      return list.filter(r=>r.past<.009 && r.miss<.0002).sort((a,b)=>a.cost-b.cost)
    }
    const top = choices(h.s), low = choices(other(h.s))
    for (const a of top) for (const c of low) {
      const t = a.t.clone()
      copyArm(t,c.t,other(h.s))
      t.tool.by = h.s; t.tool.roll = c.roll-a.roll
      b.solve(t)
      if (!legal(b,t)) continue
      for (const s of 'LR') copyArm(pose,t,s)
      Object.assign(h,t.tool)
      return a.cost+c.cost
    }
    return Infinity
  })
}
function touching(b, s, p) {
  const H = handOf(b,s), cache = H.contacts ??= new WeakMap()
  if (cache.has(p)) return cache.get(p)
  const {J,W} = b.flesh, maps = [], on = new Set()
  H.digits.forEach((d,i) => {
    const {turns,at} = bones(d,p.angles[i])
    turns.forEach((R,k) => {
      const m = new Matrix4().set(...R.slice(0,3),0,...R.slice(3,6),0,...R.slice(6),0,0,0,0,1)
      maps[b.ix['finger'+(i+1)+'-'+(k+1)+'.'+s]] = m.setPosition(new V(...at[k]).sub(new V(...d.joints[k]).applyMatrix4(m)))
    })
  })
  const u = new V(), v = new V(), w = new V()
  function measure(S, ids, parts) {
    const min = parts ? [1,1,1] : [1]
    ids.forEach((id,i) => {
      u.fromArray(S,3*i); v.set(0,0,0)
      for (let k = id*4; k < id*4+4; k++) if (W[k]) {
        const m = maps[J[k]]
        v.addScaledVector(m ? w.copy(u).applyMatrix4(m) : u,W[k]/255)
      }
      const gap = p.thing.depth(v.x,v.y,v.z), part = parts?.[i] ?? 0
      if (gap < GIVE) on.add(id)
      min[part] = Math.min(min[part],gap)
    })
    return min
  }
  const [palm] = measure(H.palm,H.palmId), gaps = H.digits.map(d => measure(d.skin,d.id,d.part))
  const result = { on, gaps, palm, deep: -Math.min(0,palm,...gaps.flat()) }
  cache.set(p,result)
  return result
}
const asGrip = p => { const m = p.angles[2]; return clamp((m[1] + m[2] + m[3]) / 235, 0, 1) }
function bumps(b, h) {
  const T = toolAt(b, h); if (!T) return []; const I = T.clone().invert(), t = TOOLS[h.tool], out = new Set(), { J, W, P, id } = b.flesh, v = new V(), x = new V(), own = holders(h).map(s => 'hand' + s), r = t.kind === 'ball' ? null : t.r ?? (() => (h.size ?? 30) / 2000)
  const deep = p => r ? p.y < 0 || p.y > t.long ? 1 : Math.hypot(p.x, p.z) - r(p.y) : p.length() - t.r
  for (let i = 0; i < id.length; i++) { if (own.includes(id[i])) continue; x.set(0, 0, 0); for (let k = 0; k < 4; k++) { const w = W[i * 4 + k] / 255; if (w) x.addScaledVector(v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(b.m[J[i * 4 + k]]), w) } if (deep(x.applyMatrix4(I)) < 0) out.add(id[i]) }
  if (b.soft) {
    skinNear(b)
    for (const part of trunkHits(b,h,I)) out.add(part)
  }
  const slope = Math.hypot(I.elements[4],I.elements[6])
  const low = r ? Math.min(...[0,.005,.011,t.long].map(y=>v.set(0,y,0).applyMatrix4(T).y-r(y)*slope)) : v.setFromMatrixPosition(T).y-t.r
  if (low < 0) out.add('floor')
  return [...out]
}
function trunkHits(b,h,I = toolAt(b,h).invert()) {
  const t = TOOLS[h.tool], r = t.kind === 'ball' ? null : t.r ?? (() => (h.size ?? 30)/2000)
  const out = new Set(), v = new V()
  if (b.soft) {
    for (const name of ['belly','hip','chest','face']) {
      const a = b.soft[name].at
      for (let i=0;i<a.length;i+=4) {
        v.fromArray(a,i).applyMatrix4(I)
        const u = r ? clamp(v.y,0,t.long) : 0
        const gap = r ? Math.hypot(Math.max(0,Math.hypot(v.x,v.z)-r(u)),v.y-u) : v.length()-t.r
        if (gap<a[i+3]) { out.add(name); break }
      }
    }
  }
  return out
}
function shape(T, h) {
  const t = TOOLS[h.tool], g = new T.Group(), add = (geo, color, rough) => { const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color, roughness: rough })); m.castShadow = m.receiveShadow = true; m.userData = { asset: 'tool/' + h.tool }; m.frustumCulled = false; g.add(m) }
  if (t.kind === 'ball') {
    add(new T.SphereGeometry(t.r, 48, 32), 0xf3f0e6, .55)
    const A = .44, at = u => { const a = Math.PI / 2 - (Math.PI / 2 - A) * Math.cos(u), b = u / 2 + A * Math.sin(2 * u); const v = new V(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a))
      if (h.way === 'seam') {
        v.applyAxisAngle(new V(0,1,0),1.72).applyAxisAngle(new V(1,0,0),-.115)
        if (h.s === 'R') v.x *= -1
      }
      return v }, pts = Array.from({ length: 200 }, (_, i) => at(i / 200 * 4 * Math.PI).multiplyScalar(t.r-.0003))
    add(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 400, .0007, 5, true), 0xb3202a, .7)
    const s = []; for (let i = 0; i < 108; i++) { const u = i / 108 * 4 * Math.PI, o = at(u), d = at(u + .01).sub(o).normalize(), n = d.clone().cross(o).normalize(); for (const k of [1, -1]) { const e = o.clone().multiplyScalar(1.004).addScaledVector(n, k * .075).addScaledVector(d, .04).normalize().multiplyScalar(t.r-.00015); s.push(new T.TubeGeometry(new T.LineCurve3(o.clone().multiplyScalar(t.r-.00015), e), 1, .00045, 4)) } }
    const n = s.reduce((a, x) => a + x.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), F = []; let c = 0; for (const x of s) { P.set(x.attributes.position.array, c * 3); N.set(x.attributes.normal.array, c * 3); F.push(...[...x.index.array].map(i => i + c)); c += x.attributes.position.count }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(P, 3)); q.setAttribute('normal', new T.BufferAttribute(N, 3)); q.setIndex(F); add(q, 0xb3202a, .7); return g
  }
  const r = t.r ?? (() => (h.size ?? 30) / 2000), pts = [new T.Vector2(0, 0)]; for (let u = 0; u < t.long - .012; u += u < .03 ? .001 : .008) pts.push(new T.Vector2(r(u) - (u === 0 ? .003 : 0), u)); const e = t.long, R = r(e); for (let i = 0; i <= 6; i++) pts.push(new T.Vector2(R * Math.cos(i * Math.PI / 12), e - .012 + .012 * Math.sin(i * Math.PI / 12)))
  add(new T.LatheGeometry(pts, 48), h.tool === 'bat' ? 0xc59a63 : 0x8f989c, h.tool === 'bat' ? .5 : .4); return g
}
function ends(b, h) {
  if (!h) return []
  const T = toolAt(b,h), t = TOOLS[h.tool], box = []
  if (!T) return box
  const radius = t.kind === 'ball' ? t.r : t.r ? .032 : (h.size ?? 30)/2000
  for (const x of [-radius,radius]) for (const z of [-radius,radius])
    for (const y of t.long ? [0,t.long] : [-radius,radius]) box.push(new V(x,y,z).applyMatrix4(T))
  return box
}

function fingerSkin(b, J, W, P, F) {
  const wrist = b.bones.map(x=>x.name.startsWith('wrist'))
  const fore = b.bones.map(x=>x.name.startsWith('lowerarm02'))
  for (let i=0;i<W.length;i+=4) {
    let a, c
    for (let j=i;j<i+4;j++) if (W[j]) {
      if (wrist[J[j]]) a=j
      if (fore[J[j]]) c=j
    }
    if (a===undefined || c===undefined) continue
    const sum=W[a]+W[c], x=W[a]/sum
    const shift=Math.trunc(4*sum*x*(1-x)*(.5-x))
    W[a]+=shift; W[c]-=shift
  }
  const hand = b.bones.map(x => /^(wrist|finger)/.test(x.name))
  const used = new Set(), unique = new Map(), vertices = [], at = []
  for (let i = 0; i < P.length / 3; i++) {
    let j = 4*i
    for (let k = j+1; k < 4*i+4; k++) if (W[k] > W[j]) j = k
    if (!hand[J[j]]) continue
    const key = P[3*i] + '/' + P[3*i+1] + '/' + P[3*i+2]
    if (!unique.has(key)) {
      const v = { i, ids: [], edges: new Map() }
      vertices.push(v); unique.set(key, v)
      for (let k = 4*i; k < 4*i+4; k++) if (W[k]) used.add(J[k])
    }
    at[i] = unique.get(key)
    at[i].ids.push(i)
  }
  if (!vertices.length) return
  const bones = [...used], n = bones.length
  for (let f = 0; f < F.length; f += 3) for (let k = 0; k < 3; k++) {
    const a = at[F[f+k]], c = at[F[f+(k+1)%3]]
    if (!a || !c || a === c) continue
    const i = 3*a.i, j = 3*c.i, w = 1/Math.hypot(P[i]-P[j], P[i+1]-P[j+1], P[i+2]-P[j+2])
    a.edges.set(c,w); c.edges.set(a,w)
  }
  for (const v of vertices) {
    v.a = new Float32Array(n); v.b = new Float32Array(n)
    for (let k = 4*v.i; k < 4*v.i+4; k++) if (W[k]) v.a[bones.indexOf(J[k])] += W[k]
    v.near = [...v.edges]
    v.share = .65 / (v.near.reduce((sum,[,w]) => sum+w,0) || 1)
  }
  const thumb = bones.map(j => b.bones[j].name.startsWith('finger1'))
  for (let t = 0; t < 22; t++) {
    for (const v of vertices) {
      if (!v.near.length) continue
      if (t === 5) v.fixed = v.a.slice()
      for (let j = 0; j < n; j++) v.b[j] = .35*v.a[j]
      for (const [u,w] of v.near) for (let j = 0; j < n; j++) v.b[j] += u.a[j]*w*v.share
    }
    for (const v of vertices) if (v.near.length) { const a = v.a; v.a = v.b; v.b = a }
  }
  for (const v of vertices) {
    const {ids, a, fixed} = v
    if (!fixed || ids.some(i=>[0,1,2,3].some(k=>W[4*i+k] && !hand[J[4*i+k]]))) continue
    for (let j=0;j<n;j++) if (!hand[bones[j]]) fixed[j] = a[j] = 0
    const mix = Math.min(1, fixed.reduce((s,x,k) => s+(thumb[k]?x:0),0)/128)
    for (let k = 0; k < n; k++) a[k] += mix*(fixed[k]-a[k])
    const keys = Array.from(a.keys()).sort((i,j) => a[j]-a[i]).slice(0,4)
    const sum = keys.reduce((s,k) => s+a[k],0)
    if (!keys.some(k => a[k] >= .5 && b.bones[bones[k]].name.startsWith('finger'))) continue
    for (const i of ids) {
      let left = 255
      for (let k = 3; k >= 0; k--) {
        J[4*i+k] = bones[keys[k]]
        W[4*i+k] = k ? Math.round(255*a[keys[k]]/sum) : left
        left -= W[4*i+k]
      }
    }
  }
}

const occupied = (pose,s) => holders(pose.tool).includes(s)
function syncGrip(body,pose) {
  for (const s of holders(pose.tool)) pose.grip[s] = asGrip(held(body,pose.tool,s))
}

function fitHands(b,pose) {
  const h = pose.tool
  if (!h) return true
  syncGrip(b,pose)
  if (!h.two) return true
  b.solve(pose)
  if (Number.isFinite(h.roll)) {
    const s = holders(h).find(a => a !== (h.by ?? h.s))
    const target = toolAt(b,h).multiply(new T.Matrix4().makeRotationY(h.roll*Math.PI/180))
    const actual = b.m[b.ix['wrist.'+s]].clone().multiply(seat(b,s,held(b,h,s)))
    const close = actual.elements.every((v,i) => Math.abs(v-target.elements[i]) < (i<12 ? 1e-6 : .0003))
    if (close && legal(b,pose)) return true
    if (follow(b,pose)) return true
  }
  return [stance, {at:[.15,.05,.18],along:stance.along},
    {at:[.14,.14,.22],along:[.3,.8,-.65]}, {at:[.13,-.06,.18],along:[.3,.8,-.65]},
    {at:[.16,.04,.12],along:stance.along}, {at:[.12,.18,.23],along:[.7,.35,-.4]}]
    .some(place=>Number.isFinite(offer(b,pose,place)))
}

function takeTool(b,pose,h) {
  const p = pose.clone()
  p.tool = h && {...h}
  for (const s of holders(pose.tool)) if (!occupied(p,s)) p.grip[s] = p.fist[s] ? p.gripPercent(s) / 260 : .1
  if (!fitHands(b,p)) { b.solve(pose); return null }
  if (h && !h.two) {
    const s = h.s, rest = b.preset('stand'), arm = ['upperArm','foreArm','hand'].map(j=>j+s)
    if (arm.every(j=>p.q[j].angleTo(rest.q[j])<.001) && !p.girdle[s].some(Boolean)) {
      const j = 'foreArm'+s
      p.q[j].setFromAxisAngle(new T.Vector3(1,0,0),-100*Math.PI/180)
      b.enforce(p,[j]); b.solve(p)
      if (skinNear(b,-.0005).some(c=>c.a.endsWith(s)) || near(b).some(c=>c.a.endsWith(s))) p.q[j].copy(pose.q[j])
    }
  }
  b.solve(p)
  return p
}

function readout(b,h,s) {
  const plan = held(b,h,s), contact = touching(b,s,plan), rows = bends(b,plan.angles)
  const parts = contact.gaps.map((g,i) => {
    const labels = i ? ['proximal','middle','distal'] : ['metacarpal','proximal','distal']
    const touch = labels.filter((_,k)=>g[k]<GIVE)
    return !touch.length && !i && plan.onFinger ? ['finger'] : touch
  })
  return { palm:contact.palm<GIVE, rows:rows.map((angles,i)=>[i,parts[i],
    ...(i ? angles : [angles[1],null,angles[2]])]) }
}
function notice(b,h) {
  const hits = bumps(b,h)
  return hits.length ? [...new Set(hits)] : null
}

function patch(skin) {
  const g = new T.BufferGeometry()
  for (const name of ['position','skinIndex','skinWeight']) g.setAttribute(name,skin.geometry.attributes[name])
  g.setIndex(new T.BufferAttribute(new Uint16Array(skin.geometry.index.count),1))
  const m = new T.SkinnedMesh(g,new T.MeshBasicMaterial({ color:0x44ffe2, transparent:true, opacity:.58,
    side:T.DoubleSide, depthTest:false, depthWrite:false }))
  m.bind(skin.skeleton,new T.Matrix4())
  m.renderOrder = 8; m.frustumCulled = false; m.userData.contact = true
  return m
}
function handView(scene) {
  const patches = new WeakMap()
  let model, key, highlight, active, previous
  function hide() {
    if (model) model.visible = false
    if (highlight) highlight.visible = false
  }
  function update(me,h,lit) {
    hide()
    if (!h) return
    const b = me.body, next = [h.tool,h.size,h.way,h.s].join('/')
    if (next !== key) {
      if (model) {
        scene.remove(model)
        for (const m of model.children) { m.geometry.dispose(); m.material.dispose() }
      }
      key = next; model = shape(T,h); model.matrixAutoUpdate = false; scene.add(model)
    }
    model.visible = true; model.matrix.copy(toolAt(b,h)); model.matrixWorldNeedsUpdate = true
    if (!lit) return
    const skin = me.parts[0]
    if (!patches.has(skin)) {
      const m = patch(skin)
      patches.set(skin,m); scene.add(m)
    }
    highlight = patches.get(skin)
    const g = highlight.geometry, signature = next+'/'+!!h.two
    g.setAttribute('position',skin.geometry.attributes.position)
    if (active !== skin || previous !== signature) {
      const on = new Set()
      for (const s of holders(h)) for (const i of touching(b,s,held(b,h,s)).on) on.add(i)
      const f = skin.geometry.index.array
      let n = 0
      for (let k=0;k<f.length;k+=3) if (on.has(f[k]) && on.has(f[k+1]) && on.has(f[k+2])) {
        g.index.array[n++] = f[k]; g.index.array[n++] = f[k+1]; g.index.array[n++] = f[k+2]
      }
      g.index.needsUpdate = true; g.setDrawRange(0,n)
      active = skin; previous = signature
    }
    highlight.visible = true
  }
  return { update, hide, get highlight() { return highlight } }
}

Object.assign(exports, { ENDS, TOOLS, asGrip, bends, breadth, bumps, digits, ends, fingerSkin, fistTurns, fitHands, follow, frame, handAngles, handOf, handShapes, handView, held, holders, notice, occupied, offer, out, paired, plan, readout, seat, shape, stance, syncGrip, takeTool, toolAt, touching, trunkHits, turns })
}
__m['grip.js'] = exports => {

const D = Math.PI / 180
const GIVE = .0015 // metres of flesh that give way at a finger pad or in the palm (ours)
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l) }
function turn(a, deg) {
  const c = Math.cos(deg * D), s = Math.sin(deg * D), t = 1 - c, [x, y, z] = a
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]
}
const mul = (A, B) => { const o = Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[c + 3] + A[r * 3 + 2] * B[c + 6]; return o }
const put = (R, p, o) => [R[0] * p[0] + R[1] * p[1] + R[2] * p[2] + o[0], R[3] * p[0] + R[4] * p[1] + R[5] * p[2] + o[1], R[6] * p[0] + R[7] * p[1] + R[8] * p[2] + o[2]]
const less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
function bones(d, x) {
  const [a, b, c] = d.axes, [p, q, r] = d.joints, R1 = mul(turn(a, x[0]), turn(b, x[1])), R2 = mul(R1, turn(c, x[2])), R3 = mul(R2, turn(c, x[3])), o2 = put(R1, less(q, p), p), o3 = put(R2, less(r, q), o2)
  return { turns: [R1, R2, R3], at: [p, o2, o3], tip: d.tip && put(R3, less(d.tip, r), o3) }
}
function skin(d, x, out = new Float64Array(d.skin.length)) {
  const { turns: [A, B, C], at: [p, q, r] } = bones(d, x), [jp, jq, jr] = d.joints, S = d.skin, W = d.weights
  const sa = put(A, jp.map(v => -v), p), sb = put(B, jq.map(v => -v), q), sc = put(C, jr.map(v => -v), r)
  for (let i = 0, k = 0; i < S.length; i += 3, k += 4) {
    const x = S[i], y = S[i + 1], z = S[i + 2], w = W[k], a = W[k + 1], b = W[k + 2], c = W[k + 3]
    for (let n = 0, m = 0; n < 3; n++, m += 3) out[i + n] = w * S[i + n] + a * (A[m] * x + A[m + 1] * y + A[m + 2] * z + sa[n]) + b * (B[m] * x + B[m + 1] * y + B[m + 2] * z + sb[n]) + c * (C[m] * x + C[m + 1] * y + C[m + 2] * z + sc[n])
  }
  return out
}
function gaps(d, x, thing, buf) { const P = skin(d, x, buf), g = [1, 1, 1]; for (let i = 0, k = 0; k < d.part.length; i += 3, k++) { const h = thing.depth(P[i], P[i + 1], P[i + 2]); if (h < g[d.part[k]]) g[d.part[k]] = h } return g }

const ball = (c, r) => ({ c, r, depth: (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r })
const rod = (c, a, r) => ({ c, a, r, depth: (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; const u = x * a[0] + y * a[1] + z * a[2]; return Math.sqrt(Math.max(0, x * x + y * y + z * z - u * u)) - r(u) } })
const both = (...t) => ({ depth: (x, y, z) => { let m = 1; for (const s of t) { const h = s.depth(x, y, z); if (h < m) m = h } return m } })
function finger(d, x) {
  const { at, tip } = bones(d, x), P = [...at, tip ?? at[2]], R = d.thick
  return { depth: (x, y, z) => { let m = 1; for (let i = 0; i < 3; i++) { const a = P[i], b = P[i + 1], u = less(b, a), v = [x - a[0], y - a[1], z - a[2]], t = Math.max(0, Math.min(1, dot(u, v) / (dot(u, u) || 1))), h = Math.hypot(v[0] - t * u[0], v[1] - t * u[1], v[2] - t * u[2]) - R[i]; if (h < m) m = h } return m } }
}

function search(cost, x, low, high, first = 16) {
  x = x.map((v, i) => Math.min(high[i], Math.max(low[i], v))); let best = cost(x)
  for (let step = first; step > .2; step /= 2) for (let n = 0; n < 12; n++) {
    let moved = false
    for (let i = 0; i < x.length; i++) for (const s of [step, -step]) { const v = Math.min(high[i], Math.max(low[i], x[i] + s)); if (v === x[i]) continue; const y = x.slice(); y[i] = v; const c = cost(y); if (c < best - 1e-9) { best = c; x = y; moved = true; break } }
    if (!moved) break
  }
  return { x, cost: best }
}
function close(d, thing, { want = [1, 1, 1], from = [[0, 20, 40, 25]], ease = null, free = [.02, 0, 0, 0], low = d.low, high = d.high, over = null } = {}) {
  const buf = new Float64Array(d.skin.length), rest = ease ?? [0, 0, 0, 0]
  const cost = x => {
    const g = gaps(d, x, thing, buf); let c = 0
    for (let i = 0; i < 3; i++) { const mm = g[i] * 1000; c += mm > 0 ? want[i] * Math.min(mm, 12 + mm * .2) ** 2 : 0; const deep = -mm - GIVE * 700; if (deep > 0) c += 60 * deep * deep + 20 * deep }
    for (let i = 0; i < 4; i++) c += free[i] * (x[i] - rest[i]) ** 2
    if (over) { const e = over(bones(d, x).tip) * 1000; if (e < 0) c += 4 * e * e } // the thumb belongs on the far side of the thing
    const odd = x[3] - .6 * x[2]; return c + .004 * odd * odd
  }
  let best = null; for (const f of from) { const r = search(cost, f, low, high); if (!best || r.cost < best.cost) best = r }
  const x = best.x; for (let n = 0; n < 60; n++) { const g = gaps(d, x, thing, buf), k = g.findIndex(v => v < -GIVE); if (k < 0) break; const i = [1, 2, 3][k]; x[i] = Math.max(low[i], x[i] - .5) ; if (x[i] === low[i]) { if (k && x[1] > low[1]) x[1] -= .5; else break } }
  return { x, gaps: gaps(d, x, thing, buf) }
}
function lay(palm, r, { at: [x, y], slant = 0, along = 0 }) {
  const flat = [Math.sin(slant * D), Math.cos(slant * D), 0]; let best = null
  for (let tilt = -30; tilt <= 30; tilt++) {
    const a = [flat[0] * Math.cos(tilt * D), flat[1] * Math.cos(tilt * D), Math.sin(tilt * D)], side = unit(cross(a, [0, 0, 1])), up = cross(side, a); let z = -1
    for (let i = 0; i < palm.length; i += 3) { // height of the axis over (x, y) at which this point of the palm is GIVE deep
      const p = [palm[i] - x, palm[i + 1] - y, palm[i + 2]], v = dot(p, side), u = dot(p, a), R = r(u + along) - GIVE; if (Math.abs(v) >= R || Math.abs(u) > .06) continue
      z = Math.max(z, (dot(p, up) + Math.sqrt(R * R - v * v)) / up[2])
    }
    if (z > -1 && (!best || z < best.z)) best = { z, a, tilt }
  }
  return { c: [x, y, best.z], a: best.a, tilt: best.tilt }
}
function rest(palm, r, { at: [x, y], off = 0 }) { let z = -1; const R = r - GIVE; for (let i = 0; i < palm.length; i += 3) { const d2 = (palm[i] - x) ** 2 + (palm[i + 1] - y) ** 2; if (d2 < R * R) z = Math.max(z, palm[i + 2] + Math.sqrt(R * R - d2)) } return [x, y, z + off] }

function grasp(hand, thing, { spread = [0, 0, 0, 0], wants = [], thumb = {}, firm = .05, starts } = {}) {
  let last = null // a finger would rather bend like its neighbour
  const four = hand.digits.slice(1).map((d, i) => { const s = spread[i]; return last = close(d, thing, { from: [...(starts ?? [[30, 40, 25], [60, 70, 40], [5, 20, 10]]).map(x => [s, ...x]), ...(last ? [[s, ...last.x.slice(1)]] : [])], ease: [s, ...(last ? last.x.slice(1) : [0, 0, 0])], free: last ? [firm, .01, .006, .006] : [firm, 0, 0, 0], ...wants[i] }) })
  const wall = both(thing, ...hand.digits.slice(1).map((d, i) => finger(d, four[i].x))), t = hand.digits[0]
  const first = close(t, wall, { want: [0, .3, 1], from: [[20, 0, 10, 10], [50, 0, 20, 30], [80, -10, 20, 30], [50, 20, 0, 0], [70, -20, 40, 50]], ease: [45, 0, 15, 20], free: [.01, .01, .004, .004], over: thing.over, ...thumb })
  const own = gaps(t, first.x, thing)
  return { angles: [first.x, ...four.map(f => f.x)], gaps: [own, ...four.map(f => f.gaps)], onFinger: Math.max(...own.map((g, i) => Math.min(1, g) - first.gaps[i])) > .002 }
}

function boneGap(p, q, a, b) {
  const u = less(q,p), v = less(b,a), w = less(p,a)
  const A = dot(u,u), B = dot(u,v), C = dot(v,v), D = dot(u,w), E = dot(v,w)
  const clamp = t => Math.max(0,Math.min(1,t)), det = A*C-B*B
  let s = det > 1e-18 ? clamp((B*E-C*D)/det) : 0
  const t = clamp((B*s+E)/(C||1))
  s = clamp((B*t-D)/(A||1))
  const x = w[0]+s*u[0]-t*v[0], y = w[1]+s*u[1]-t*v[1], z = w[2]+s*u[2]-t*v[2]
  return Math.sqrt(x*x+y*y+z*z)
}
function segments(d, x) {
  const {at,tip} = bones(d,x)
  return {p:[...at,tip], r:d.thick}
}
function betweenDigits(a, b, first = 0) {
  let gap = Infinity
  for (let i = first; i < 3; i++) for (let j = 0; j < 3; j++)
    gap = Math.min(gap, boneGap(a.p[i],a.p[i+1],b.p[j],b.p[j+1])-a.r[i]-b.r[j])
  return gap
}

function oppose(hand, thing, four, starts, ease) {
  const d = hand.digits[0], buf = new Float64Array(d.skin.length)
  const fingers = four.map((x,i) => segments(hand.digits[i+1],x))
  const cost = x => {
    const thumb = segments(d,x), g = gaps(d,x,thing,buf)
    const outside = thing.over(thumb.p[3])*1000
    const across = Math.min(betweenDigits(thumb,fingers[0],2),betweenDigits(thumb,fingers[1],2))*1000
    const touch = Math.min(across,g[2]*1000)
    const clash = Math.min(...fingers.map(f => betweenDigits(thumb,f)))*1000
    const deep = Math.min(...g)*1000
    return 100*Math.min(0,deep+1)**2 + 100*Math.min(0,clash+1)**2 +
      8*Math.min(0,outside-3)**2 + 4*(touch+.45)**2 +
      .012*(x[0]-ease[0])**2 + .01*(x[1]-ease[1])**2 +
      .004*((x[2]-ease[2])**2+(x[3]-ease[3])**2) + .06*Math.max(0,g[1]*1000)**2
  }
  let best
  for (const x of starts) {
    const result = search(cost,x,d.low,d.high,8)
    if (!best || result.cost < best.cost) best = result
  }
  return best.x
}

function padContact(hand, thing, four, thumb) {
  const d = hand.digits[0], buf = skin(d,thumb)
  if (gaps(d,thumb,thing,buf)[2] <= GIVE) return thumb
  const fingers = four.map((x,i) => segments(hand.digits[i+1],x))
  let nearest = Infinity, k, target
  for (let n = 1; n <= 2; n++) {
    const p = skin(hand.digits[n],four[n-1])
    for (let i = 0; i < buf.length; i += 3) if (d.part[i/3] === 2)
      for (let j = 0; j < p.length; j += 3) {
        const r = (buf[i]-p[j])**2+(buf[i+1]-p[j+1])**2+(buf[i+2]-p[j+2])**2
        if (r < nearest) { nearest = r; k = i; target = p.slice(j,j+3) }
      }
  }
  if (nearest < .001**2) return thumb
  return search(x => {
    const a = segments(d,x), g = gaps(d,x,thing,buf)
    const clash = Math.min(...fingers.map(f => betweenDigits(a,f)))
    const gap = (buf[k]-target[0])**2+(buf[k+1]-target[1])**2+(buf[k+2]-target[2])**2
    return 1e6*(gap+100*Math.min(0,clash+.00185,...g.map(v => v+.001),thing.over(a.p[3])-.003)**2)
      + .001*x.reduce((s,v,i) => s+(v-thumb[i])**2,0)
  },thumb,d.low,d.high,2).x
}

Object.assign(exports, { GIVE, ball, betweenDigits, bones, both, close, finger, gaps, grasp, lay, oppose, padContact, rest, rod, segments, skin, turn })
}
__m['pose.js'] = exports => {
const { balls, near, tissue, restLegs, patchNormal, skinNear, skinGap, blocked } = __req('touch.js')
const { Quaternion: Q, Vector3: V, Matrix4, Euler } = __req('three')
const spine = __req('spine.js')
const { Muscles } = __req('muscle.js')
const { ROLL, SHARE, footBones, footShape, footSkin, pelvisGoal, sunk, windlass } = __req('foot.js')
const { ROM, armAt, armOf, hipAt, hipOf, within, excess, girdleWithin, COLLAR, easeEnd, bendOf, NOD } = __req('limits.js')
const { held: grips, turns, fistTurns, handShapes, paired, occupied, follow, trunkHits, fingerSkin } = __req('hold.js')

const PARENT = { pelvis: null, chest: 'pelvis', head: 'chest' }
for (const s of 'LR') Object.assign(PARENT, {
  ['upperArm' + s]: 'chest', ['foreArm' + s]: 'upperArm' + s, ['hand' + s]: 'foreArm' + s,
  ['thigh' + s]: 'pelvis', ['shin' + s]: 'thigh' + s, ['foot' + s]: 'shin' + s, ['toes' + s]: 'foot' + s
})
const JOINTS = Object.keys(PARENT)
const D = Math.PI / 180, X = new V(1, 0, 0), Y = new V(0, 1, 0), DOWN = new V(0, -1, 0)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const euler = (x = 0, y = 0, z = 0, order = 'YXZ') => new Q().setFromEuler(new Euler(x * D, y * D, z * D, order))
const angles = (q, order = 'YXZ') => { const e = new Euler().setFromQuaternion(q, order); return [e.x / D, e.y / D, e.z / D] }

function align(a0, b0, a1, b1) {
  const f = (a, b) => { a = a.clone().normalize(); b = b.clone().addScaledVector(a, -b.dot(a)).normalize(); return new Matrix4().makeBasis(a, b, a.clone().cross(b)) }
  return new Q().setFromRotationMatrix(f(a1, b1).multiply(f(a0, b0).transpose()))
}

const REST = { arms: 0, tilt: 0, neck: 0, nod: 0, L: 0, R: 0, tip: 0, lean: 0 }
class Pose {
  constructor() { this.root = new V(); this.q = Object.fromEntries(JOINTS.map(j => [j, new Q()])); this.pin = { L: true, R: true }; this.grip = { L: .1, R: .1 }; this.fist = { L: 0, R: 0 }; this.handShape = {}; this.girdle = { L: [0, 0], R: [0, 0] }; this.tread = { L: [0, 0], R: [0, 0] } /* heel tilted with the sole outwards, shank turned inwards by it (degrees) */; this.auto = { ...REST }; this.rules = { lock: {}, cap: {} }; this.tool = null; this.source = ['pose/stand'] }
  clone() { return Pose.from(this.toJSON()) }
  toJSON() { // PoseFrame v1
    return { format: 'pose-frame/1', t: 0, root: this.root.toArray(), q: Object.fromEntries(JOINTS.map(j => [j, this.q[j].toArray()])), contacts: { footL: this.pin.L, footR: this.pin.R }, grip: { ...this.grip }, ...(this.fist.L || this.fist.R ? { fist: { ...this.fist } } : {}), ...(this.handShape.L || this.handShape.R ? { handShape: { ...this.handShape } } : {}), girdle: { L: [...this.girdle.L], R: [...this.girdle.R] }, tread: { L: [...this.tread.L], R: [...this.tread.R] }, auto: { ...this.auto }, ...(Object.keys({ ...this.rules.lock, ...this.rules.cap }).length ? { rules: structuredClone(this.rules) } : {}), ...(this.tool ? { tool: { ...this.tool } } : {}), source: [...this.source] }
  }
  static from(o) {
    if (o?.format !== 'pose-frame/1') throw Error('not a pose-frame/1')
    const p = new Pose(); p.root.fromArray(o.root)
    for (const j of JOINTS) { p.q[j].fromArray(o.q[j]).normalize(); if (!Number.isFinite(p.q[j].x + p.q[j].w)) throw Error('bad rotation ' + j) }
    p.pin = { L: !!o.contacts.footL, R: !!o.contacts.footR }; p.grip = { ...o.grip }; if (o.girdle) p.girdle = { L: [...o.girdle.L], R: [...o.girdle.R] }; if (o.tread) p.tread = { L: [...o.tread.L], R: [...o.tread.R] }; p.auto = { ...REST, ...o.auto }; if (o.rules) p.rules = structuredClone(o.rules); if (o.tool) p.tool = { ...o.tool }; p.source = [...o.source]
    for (const s of 'LR') if (o.fist?.[s] || o.handShape?.[s])
      p.setHand(s, o.handShape?.[s] ?? 'fist', o.fist?.[s])
    return p
  }
  setHand(s, name, amount = 1) {
    this.fist[s] = handShapes.includes(name) ? amount : 0
    if (this.fist[s] && name !== 'fist') this.handShape[s] = name
    else delete this.handShape[s]
  }
  handName(s) { return this.fist[s] ? this.handShape[s] || 'fist' : '' }
  selectHand(s, name) {
    const sides = paired(name) ? 'LR' : s
    if ([...sides].some(side => occupied(this,side))) return
    for (const side of sides) this.setHand(side, name)
  }
  handKey() {
    const fields = [this.fist.L, this.fist.R, this.grip.L, this.grip.R]
    if (this.handShape.L || this.handShape.R) fields.push(this.handShape.L || '', this.handShape.R || '')
    return fields.join(',')
  }
  readHands(key) {
    const fields = key.split(',')
    if (![4,6].includes(fields.length) || !fields.slice(0,4).every(x => x.trim() && +x >= 0 && +x <= 1)) return
    for (const [i,s] of ['L','R'].entries()) {
      this.setHand(s, fields[4+i] || 'fist', +fields[i])
      this.grip[s] = +fields[2+i]
    }
  }
  gripPercent(s) {
    if (occupied(this,s)) return this.grip[s] * 100
    return this.fist[s] ? 25 + 75 * this.fist[s] : this.grip[s] * 260
  }
  setGripPercent(s, v) {
    if (occupied(this,s)) return
    if (this.fist[s]) this.setHand(s, this.handName(s), clamp((v - 25) / 75, 0, 1))
    this.grip[s] = v / 260
  }
  world() { const w = {}; for (const j of JOINTS) { w[j] = PARENT[j] ? w[PARENT[j]].clone().multiply(this.q[j]) : this.q[j].clone(); if (j.startsWith('shin')) w[j].multiply(this.spin(j.at(-1))) } return w }
  spin(s) { return euler(0, (s === 'L' ? -1 : 1) * this.tread[s][1], 0) }
  hold(key, on = true) {
    const { lock } = this.rules, s = key.at(-1)
    if (!on) delete lock[key]
    else if (key.startsWith('blade')) lock[key] = { arm: DOWN.clone().applyQuaternion(this.q['upperArm' + s]).toArray(), girdle: [...this.girdle[s]] }
    else if (key === 'lumbar' || key === 'thorax') { const { low, high } = parts(this); lock[key] = key === 'lumbar' ? low : high }
    else lock[key] = this.q[key].toArray()
    return this
  }
  mirror() {
    const m = q => new Q(q.x, -q.y, -q.z, q.w), other = j => j.replace(/[LR]$/, c => c === 'L' ? 'R' : 'L'), p = this.clone()
    p.root.x *= -1; for (const j of JOINTS) p.q[j] = m(this.q[/[a-z][LR]$/.test(j) ? other(j) : j])
    p.pin = { L: this.pin.R, R: this.pin.L }; p.grip = { L: this.grip.R, R: this.grip.L }; p.girdle = { L: [...this.girdle.R], R: [...this.girdle.L] }; p.tread = { L: [...this.tread.R], R: [...this.tread.L] }; p.auto = { ...this.auto, lean: -this.auto.lean, L: this.auto.R, R: this.auto.L }
    for (const s of 'LR') p.setHand(other(s), this.handName(s), this.fist[s])
    if (this.tool) { p.tool = { ...this.tool, s: other('x' + this.tool.s).at(-1), ...(this.tool.by ? { by: other('x' + this.tool.by).at(-1) } : {}) }; if (p.tool.roll !== undefined) p.tool.roll *= -1 }
    p.rules = { lock: {}, cap: {} }; for (const j in this.rules.cap) p.rules.cap[other(j)] = this.rules.cap[j]
    for (const [j, v] of Object.entries(this.rules.lock)) p.rules.lock[other(j)] = v.arm ? { arm: [-v.arm[0], v.arm[1], v.arm[2]], girdle: [...v.girdle] } : v.length === 4 ? [v[0], -v[1], -v[2], v[3]] : [v[0], -v[1], -v[2]]
    return p
  }
}

const both = o => Object.fromEntries(Object.entries(o).flatMap(([j, a]) => [[j + 'L', a], [j + 'R', [a[0], -a[1] || 0, -a[2] || 0]]]))
const PRESETS = {
  stand: { ...both({ upperArm: [2, 0, 7], foreArm: [-10, 0, 0], thigh: [0, 5, 3], foot: [0, 4, -3] }) },
  oneleg: { steady: true, ...both({ upperArm: [0, 0, 66], foreArm: [-12, 0, 0], hand: [0, 0, 0] }), thighL: [-88, 0, 2], shinL: [88, 0, 0], footL: [8, 0, 0], thighR: [0, 0, 3], footR: [0, 0, -3] },
  armsup: { raised: true, ...both({ upperArm: [-172, 0, -6], foreArm: [-6, 0, 0], thigh: [0, 5, 4], foot: [0, 3, -4] }) },
  squat: { pelvis: [32, 0, 0], chest: [4, 0, 0], head: [-26, 0, 0], ...both({ upperArm: [-122, 0, 6], foreArm: [-8, 0, 0], hand: [0, -70, 0], thigh: [-118, 14, 10], shin: [106, 0, 0], foot: [-20, 0, -8] }) },
  lunge: { steady: true, pelvis: [4, 0, 0], ...both({ upperArm: [10, 0, 40], foreArm: [-80, 0, 0] }), waist: true, thighL: [-88, 0, 3], shinL: [86, 0, 0], footL: [-2, 0, -3], back: 'R' }
}

const shares = t => Object.fromEntries(Object.entries(t).map(([k, row]) => [k, spine.upTo(row)]))
const STD = { TRUNK_BONES: spine.TRUNK_BONES, NECK_BONES: spine.NECK_BONES, TRUNK: shares(spine.TRUNK), NECK: shares(spine.NECK), LUMBAR: 4, LOWER_NECK: 5, FOLLOW: { spine05: null, spine04: 'L4', spine03: 'L2', spine02: 'T10', neck01: 'C7', neck02: 'C5', neck03: 'C3' }, LIFT: ['T11', 'T10', 'T9', 'T8', 'T7'], BOW: ['C6', 'C5', 'C4', 'C3'] }
const tableOf = t => t ? { ...t, TRUNK: shares(t.TRUNK), NECK: shares(t.NECK) } : STD
function parts(pose, T = STD) {
  const { TRUNK, LUMBAR } = T
  if (pose.rules.lock.lumbar && pose.rules.lock.thorax) return { low: [...pose.rules.lock.lumbar], high: [...pose.rules.lock.thorax] } // both set by hand (joints.js)
  const a = angles(euler(pose.auto.arms).multiply(pose.q.chest)), set = [a[0] > 0 ? TRUNK.fore : TRUNK.back, TRUNK.turn, TRUNK.side], { lumbar, thorax } = pose.rules.lock
  const low = a.map((x, i) => lumbar ? lumbar[i] : thorax ? x - thorax[i] : x * set[i][LUMBAR]); return { low, high: a.map((x, i) => x - low[i]) }
}
const bentNeck = (bend, { NECK, LOWER_NECK }) => { const f = clamp(bend / 60, 0, 1) ** 2, low = NECK.turn[LOWER_NECK], end = low * (1 - f) + Math.min(low, .15) * f; return { ...NECK, turn: NECK.turn.map((x, i) => i <= LOWER_NECK ? x * end / low : end + (x - low) * (1 - end) / (1 - low)) } }
const level = (a, set, i, order) => euler(a[0] * (a[0] > 0 ? set.fore : set.back)[i], a[1] * set.turn[i], a[2] * set.side[i], order)
const RAISED = { arms: [1.7, 10.2], tilt: [4.8, 5.2], neck: [-.4, 15.2], nod: [2.5, 7.4] }
const smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }

function blade(dir, k) {
  const up = Math.acos(clamp(-dir.y, -1, 1)) / D, plane = up < 1 ? 0 : Math.atan2(dir.z, k * dir.x) / D
  const behind = smooth(-plane, 20, 80) * (1 - smooth(up, 110, 150)), x = (up - 15) / 124
  const lean = up > 90 ? Math.sin(up * D) : 1, ahead = 35 + (clamp(plane, 0, 90) - 35) * lean
  const s = Math.min(1.24, x < -.08 ? 0 : x < .08 ? (x + .08) ** 2 / .32 : x) * (1 - behind), rhythm = ahead < 35 ? 2.1 + ahead / 350 : 2.2 + (ahead - 35) / 275
  const side = (clamp(plane, -30, 130) - 35) * smooth(up, 0, 70) * lean
  const rearRise = clamp(up, 0, ROM.shoulderBack)
  return { roll: 31 * s, up: 124 / (1 + rhythm) * s + .1 * behind * rearRise, tilt: 21 * s ** 1.4 + behind * (3 * smooth(up, 0, 28) - 5 * smooth(up, 28, ROM.shoulderBack)), inward: -2 * s + .16 * side, back: 16 * s - .15 * side, lift: 6 * s + .06 * behind * rearRise }
}

const BLADE_END = blade(new V(0, 1, 0), 1).up
function ahead(dir, k, end) { const n = blade(dir, k).up, g = Math.max(0, Math.acos(clamp(-dir.y, -1, 1)) / D - n); return Math.min(g - g / (1 + (g / end) ** 4) ** .25, Math.max(0, BLADE_END - n)) }
function stiffTop(dir, k, end) {
  const f = Math.atan2(dir.z, dir.x), r = Math.hypot(dir.x, dir.z), need = u => { const d = r < .2 ? new V(k * Math.sin(u * D), -Math.cos(u * D), 0) : new V(Math.sin(u * D) * Math.cos(f), -Math.cos(u * D), Math.sin(u * D) * Math.sin(f)), n = blade(d, k).up, g = Math.max(0, u - n); return n + g - g / (1 + (g / end) ** 4) ** .25 }
  let lo = 0, hi = 180; if (need(hi) <= BLADE_END) return hi; for (let n = 0; n < 12; n++) { const m = (lo + hi) / 2; need(m) > BLADE_END ? hi = m : lo = m } return lo
}

const hipBend = (pose, s) => { const d = DOWN.clone().applyQuaternion(pose.q['thigh' + s]); return Math.atan2(d.z, -d.y) / D }
const LEGS = [...'LR'].flatMap(s => ['thigh' + s, 'shin' + s, 'foot' + s, 'toes' + s])
const ORDER = ['chest', 'head', ...[...'LR'].flatMap(s => ['upperArm' + s, 'foreArm' + s, 'hand' + s, 'shin' + s, 'thigh' + s, 'foot' + s, 'toes' + s])] // the hip depends on the knee

const handGoals = new WeakMap(), ARM_STEP = 14 * D, ARM_MAX = 15 * D
function shortenArm(j, start, goal, state) {
  const fit = within(j, start, state).q
  if (start.angleTo(fit) > ARM_STEP) { goal.copy(start).rotateTowards(fit, ARM_STEP); return 0 }
  for (let f = ARM_STEP / start.angleTo(goal); f > .001; f /= 2) {
    const q = within(j, start.clone().slerp(goal, f), state).q
    if (start.angleTo(q) <= ARM_MAX) { goal.copy(q); return f }
  }
  goal.copy(fit); return 0
}

function linear(A, B) {
  const n = A.length, M = A.map((r, i) => [...r, ...B[i]])
  for (let i = 0; i < n; i++) { let p = i; for (let j = i; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; for (let j = 0; j < n; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let c = i; c < M[i].length; c++) M[j][c] -= f * M[i][c] } }
  return M.map((r, i) => r.slice(n).map(v => v / r[i]))
}

class Body {
  constructor(data, rig) {
    this.rig = rig // where the skeleton has its joints (rig.json). It leads, the skin follows
    this.limits = false; this.hits = [] // joint limits on or off; what was in the way since the caller emptied the list
    this.tab = tableOf(rig?.spineTable)
    this.bones = [...data.bones]
    for (const s of 'LR') for (const [name, on] of [['midarm.', 'upperarm01.'], ['midleg.', 'upperleg01.'], ['bladebone.', 'shoulder01.'], ['collarbone.', 'clavicle.'], ['armbone.', 'upperarm01.'], ['ulnabone.', 'lowerarm01.'], ['radiusbone.', 'lowerarm01.'], ['thighbone.', 'upperleg01.'], ['kneecap.', 'lowerleg01.']]) { // helpers half way round shoulder and hip, see ease(), and the bones of the skeleton
      const b = this.bones.find(b => b.name === on + s); this.bones.push({ name: name + s, parent: b.parent, head: b.head })
    }
    for (const [n, p] of Object.entries(rig.spine)) if (n !== 'skull') this.bones.push({ name: 'v.' + n, parent: 0, head: p })
    for (const { name, foot, head } of footBones(rig)) this.bones.push({ name, parent: this.bones.findIndex(b => b.name === 'foot.' + foot), head })
    this.floor0 = data.floor
    this.ix = Object.fromEntries(this.bones.map((b, i) => [b.name, i]))
    this.H = this.bones.map(b => new V().fromArray(b.head))
    const h = n => this.H[this.ix[n]]
    this.root0 = h('root').clone(); this.hip = h('upperleg01.L').clone().add(h('upperleg01.R')).multiplyScalar(.5).sub(this.root0); this.A = {}; this.len = {}
    this.ac = {} // where the shoulder blade hangs on the clavicle: above the middle of the shoulder joint, a little towards the neck (drawn size)
    for (const s of 'LR') {
      const e = '.' + s, side = s === 'L' ? 1 : -1
      const sh = h('upperarm01' + e), el = h('lowerarm01' + e), wr = h('wrist' + e), hip = h('upperleg01' + e), kn = h('lowerleg01' + e), an = h('foot' + e)
      this.ac[s] = sh.clone().add(new V(-side * .012, .036, 0).multiplyScalar((rig?.sides?.[s]?.ac ?? el.distanceTo(sh)) / .27))
      const u = el.clone().sub(sh), f = wr.clone().sub(el), n = u.clone().cross(f)      // n: axis of elbow flexion in the rest shape
      const i = h('finger2-1' + e), m = h('finger3-1' + e), p = h('finger5-1' + e), palm = m.clone().sub(wr)
      const across = i.clone().sub(p)                                                     // little finger to index = forwards when the arm hangs
      const toe = h('toe2-1' + e).clone().sub(an).setY(0)
      this.A['upperArm' + s] = align(DOWN, X.clone().negate(), u, n)
      this.A['foreArm' + s] = align(DOWN, X.clone().negate(), f, n)
      this.A['hand' + s] = align(DOWN, new V(0, 0, 1), palm, across)
      const yaw = align(Y, new V(0, 0, 1), Y, toe), kx = X.clone().applyQuaternion(yaw)
      this.A['thigh' + s] = align(DOWN, X, kn.clone().sub(hip), kx)
      this.A['shin' + s] = align(DOWN, X, an.clone().sub(kn), kx)
      this.A['foot' + s] = yaw; this.A['toes' + s] = yaw
      this.len['arm' + s] = [u.length(), f.length()]; this.len['leg' + s] = [kn.distanceTo(hip), an.distanceTo(kn)]
      this['ankle' + s] = an.y - this.floor0; this['side' + s] = side
    }
    this.armOf = Object.fromEntries([...'LR'].map(s => [s, this.bones.map((b, i) => i).filter(i => { for (; i >= 0; i = this.bones[i].parent) if (i === this.ix['upperarm01.' + s]) return true })]))
    this.count = 0; if (rig?.balls) this.balls = balls(this)
    this.m = this.bones.map(() => new Matrix4()); this.O = this.H.map(v => v.clone()); this.R = this.H.map(() => new Q())
    if (rig) {
      this.axes = {}; for (const s of 'LR') { const at = this.bladeAxes(s); this.axes[s] = { at, back: at.clone().invert(), rest: [0, 0, 0] }; this.axes[s].rest = this.bladeAngles(s, new Q()) }
      this.collar = {}; this.solve(new Pose()); this.collarRest = { ...this.collar }
      this.hang = Object.fromEntries([...'LR'].map(s => [s, this.bladeAngles(s)])); if (rig.muscles) this.muscles = new Muscles(this, Pose)
      if (rig.flesh) {
        this.soft = tissue(this)
        this.solve(this.preset('stand'))
        this.allow = {}
        restLegs(this)
        for (const s of 'LR') for (const t of ['chest','belly']) {
          const c = skinGap(this, 'upper'+s, t, 0)
          if (c) this.allow[c.a+c.b] = -c.gap
        }
        this.solve(new Pose())
      }
    }
  }

  set flesh(value) {
    this.skinBase = value
    this.skinSheet = value?.lateral?.(this)
  }
  get flesh() { return this.skinSheet?.current() ?? this.skinBase }

  drive(pose, s, upper = pose.q['upperArm' + s], request = pose.girdle[s]) {
    const h = pose.rules.lock['blade' + s], dir = h ? new V(...h.arm) : DOWN.clone().applyQuaternion(upper)
    const more = this.more(pose, s, dir), g = h?.girdle ?? request
    const b = this.limits && (g[0] > 0 || g[1] < 0) && blade(dir, this['side' + s])
    return [dir, girdleWithin(g, b, more, b && (b.up + more) / BLADE_END), more]
  }
  more(pose, s, dir) { const end = pose.rules.cap['ball' + s]; return end === undefined ? 0 : ahead(dir ?? DOWN.clone().applyQuaternion(pose.q['upperArm' + s]), this['side' + s], end) }
  collarChange(s) {
    const c = this.collar[s], rest = this.collarRest[s]
    return { up: c.up - rest.up, back: c.back - rest.back }
  }
  moveGirdle(pose, s, v) {
    const j = 'girdle' + s
    if (this.limits && pose.rules.lock['blade' + s]) return void this.hits.push([j, 'scapula', 'locked', null])
    const was = pose.girdle[s], g = girdleWithin(v)
    pose.girdle[s] = g
    const used = this.drive(pose, s)[1], end = this.drive(pose, s, undefined, [20, -20])[1], c = this.collarChange(s)
    v.forEach((x, i) => {
      const sign = i ? -1 : 1, toward = (x - was[i]) * sign > 0, key = i ? 'back' : 'up'
      const move = i ? x < 0 ? 'retract' : 'protract' : x < 0 ? 'lower' : 'shrug'
      const full = Math.abs(g[i] - used[i]) > .01 && Math.abs(end[i] - used[i]) < .01
      if (this.limits && toward && x * sign > 0 && (full || c[key] >= COLLAR[key] - .01))
        this.hits.push([j, 'girdleHere', move, null])
      else if (Math.abs(x - g[i]) > .3) this.hits.push([j, 'girdle', move, Math.abs(g[i])])
    })
  }
  shoulder(s, dir, [up, fore], more = 0) {
    const k = this['side' + s], b = blade(dir, k)
    return [euler(0, k * (b.back - fore), k * (b.lift + up + more * .3)), this.axes ? this.bladeTurned(s, this.bladeWish(s, dir, [up, fore], more)) : euler(-b.tilt, k * (-b.inward - fore), k * (b.up + up * .5 + more))]
  }
  bladeAxes(s) {
    const k = this['side' + s], [corner, root, tip] = this.rigOf(s).marks.map(p => new V(...p)), x = corner.clone().sub(root).normalize(), z = corner.clone().sub(tip).cross(root.clone().sub(tip)).normalize()
    if (z.z < 0) z.negate(); const q = new Q().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z)); return k > 0 ? q : new Q(q.x, -q.y, -q.z, q.w)
  }
  bladeTurned(s, turn) { const k = this['side' + s], a = this.axes[s], r = a.rest; return new Q().setFromEuler(new Euler(-(r[1] + turn[1]) * D, -k * (r[2] + turn[2]) * D, k * (r[0] + turn[0]) * D, 'YZX')).multiply(a.back) }
  bladeWish(s, dir, [up, fore], more = 0) { const b = blade(dir, this['side' + s]); return [b.up + up * .5 + more, b.tilt, b.inward + fore] }
  rigOf(s) { return this.rig.sides?.[s] ?? this.rig }
  stack(pose) {
    const { TRUNK, NECK, LUMBAR, LOWER_NECK, TRUNK_BONES, NECK_BONES, LIFT, BOW } = this.tab
    const { arms, tilt, neck: low, nod } = pose.auto, net = arms - tilt, rows = (q, all, set, names, extra) => {
      const order = set === NECK ? NOD : 'YXZ', a = angles(euler(-all).multiply(q), order); let sum = 0; if (set === NECK) set = bentNeck(a[0], this.tab)
      return names.map((n, i) => euler(sum += extra[n] ?? 0).multiply(level(a, set, i, order)))
    }
    const lift = Object.fromEntries(LIFT.map(n => [n, -arms / LIFT.length])), left = (net - (BOW.length ? low : 0) + nod) / (NECK_BONES.includes('C2') ? 2 : 1), bow = { ...Object.fromEntries(BOW.map(n => [n, low / BOW.length])), C2: left, C1: left, skull: -nod }
    const { lumbar, thorax } = pose.rules.lock; let trunk
    if (lumbar || thorax) { // one part is held: each part shares its own movement out as before
      const { low, high } = parts(pose, this.tab), at = (v, i) => { const set = [v[0] > 0 ? TRUNK.fore : TRUNK.back, TRUNK.turn, TRUNK.side]; return set.map(t => i <= LUMBAR ? t[i] / t[LUMBAR] : (t[i] - t[LUMBAR]) / (1 - t[LUMBAR])) }; let sum = 0
      trunk = TRUNK_BONES.map((n, i) => { sum += lift[n] ?? 0; const l = i <= LUMBAR ? at(low, i) : [1, 1, 1], h = i <= LUMBAR ? [0, 0, 0] : at(high, i); return euler(sum).multiply(euler(...low.map((x, c) => x * l[c] + high[c] * h[c]))) })
    }
    return { trunk: trunk ?? rows(pose.q.chest, -arms, TRUNK, TRUNK_BONES, lift), neck: rows(pose.q.head, net, NECK, NECK_BONES, bow) }
  }
  column(pose, w) {
    const P = this.rig.spine, held = {}, at = new V().fromArray(P[this.tab.TRUNK_BONES[0]]).sub(this.root0).applyQuaternion(w.pelvis).add(this.root0).add(pose.root); let last = null
    const add = (n, q) => { const o = new V().fromArray(P[n]); if (last) at.add(o.clone().sub(last[1]).applyQuaternion(last[0])); last = [q, o]; held['v.' + n] = [q, at.clone(), o] }
    const { trunk, neck } = this.stack(pose)
    const { TRUNK_BONES, NECK_BONES, FOLLOW } = this.tab
    TRUNK_BONES.forEach((n, i) => add(n, w.pelvis.clone().multiply(trunk[i]))); NECK_BONES.forEach((n, i) => add(n, w.chest.clone().multiply(neck[i])))
    for (const n in FOLLOW) held[n] = FOLLOW[n] ? held['v.' + FOLLOW[n]] : [w.pelvis, this.root0.clone().add(pose.root), this.root0]
    held.spine01 = [w.chest, ...held['v.T4'].slice(1)]; held.head = held['v.skull']; delete held['v.skull']; return held // spine01 carries breast bone, collar bones and shoulder blades
  }
  between(pose) {
    const { trunk, neck } = this.stack(pose), row = (names, a) => names.map((n, i) => [n, angles(i ? a[i - 1].clone().invert().multiply(a[i]) : a[i])])
    return [...row(this.tab.TRUNK_BONES, trunk), ...row(this.tab.NECK_BONES, neck)]
  }
  bladeAngles(s, q = this.R[this.ix.spine01].clone().invert().multiply(new Q().setFromRotationMatrix(this.m[this.ix['bladebone.' + s]]))) {
    const k = this['side' + s], e = new Euler().setFromQuaternion(q.clone().multiply(this.axes[s].at), 'YZX'); return [k * e.z / D, -e.x / D, -k * e.y / D]
  }
  bladeTurn(s, pose) {
    const less = (a, b) => a.map((x, i) => x - b[i]), dir = DOWN.clone().applyQuaternion(pose.q['upperArm' + s])
    return { arm: Math.acos(clamp(-dir.y, -1, 1)) / D, now: less(this.bladeAngles(s), this.hang[s]), goal: less(this.bladeWish(s, ...this.drive(pose, s)), this.bladeWish(s, DOWN, [0, 0])) }
  }

  solve(pose) {
    const w = pose.world(), I = new Q(), inv = {}
    for (const j in this.A) inv[j] = w[j].clone().multiply(this.A[j].clone().invert())
    const mix = (a, b, t) => a.clone().slerp(b, t)
    const part = (parent, full, rest, t) => {
      const r = parent.clone().invert().multiply(full), d = rest.clone().applyQuaternion(r), swing = new Q().setFromUnitVectors(rest, d)
      return parent.clone().multiply(swing.clone().multiply(mix(I, swing.clone().invert().multiply(r), t)))
    }
    const set = (n, q) => { const i = this.ix[n]; if (i !== undefined) this.R[i].copy(q) }
    set('root', w.pelvis)
    const held = this.column(pose, w); set('spine01', w.chest); set('head', w.head)
    const drives = {}
    for (const s of 'LR') {
      const e = '.' + s, dir = n => this.H[this.ix[n[1] + e]].clone().sub(this.H[this.ix[n[0] + e]]).normalize()
      drives[s] = this.drive(pose, s)
      const [collar, scapula] = this.shoulder(s, ...drives[s])
      set('clavicle' + e, w.chest.clone().multiply(collar)); set('shoulder01' + e, w.chest.clone().multiply(scapula))
      const ar = dir(['upperarm01', 'lowerarm01']), lr = dir(['upperleg01', 'lowerleg01']), fr = dir(['lowerarm01', 'wrist'])
      set('upperarm01' + e, part(w.chest, inv['upperArm' + s], ar, .35)); set('upperarm02' + e, part(w.chest, inv['upperArm' + s], ar, .85))
      const fa = inv['foreArm' + s], rel = fa.clone().invert().multiply(inv['hand' + s])
      const along = fr.clone().multiplyScalar(rel.x * fr.x + rel.y * fr.y + rel.z * fr.z), tw = new Q(along.x, along.y, along.z, rel.w).normalize()
      set('lowerarm01' + e, fa.clone().multiply(mix(I, tw, .15))); set('lowerarm02' + e, fa.clone().multiply(mix(I, tw, .7))); set('wrist' + e, inv['hand' + s])
      set('armbone' + e, inv['upperArm' + s]); set('thighbone' + e, inv['thigh' + s]); set('ulnabone' + e, fa); set('kneecap' + e, mix(inv['thigh' + s], inv['shin' + s], .8)); set('radiusbone' + e, fa.clone().multiply(tw))
      set('pelvis' + e, w.pelvis); set('upperleg01' + e, part(w.pelvis, inv['thigh' + s], lr, .4)); set('upperleg02' + e, part(w.pelvis, inv['thigh' + s], lr, .9))
      const half = (a, b) => mix(this.R[this.ix[a + e]], this.R[this.ix[b + e]], .5); set('midarm' + e, half('shoulder01', 'upperarm01')); set('midleg' + e, half('pelvis', 'upperleg01'))
      set('lowerleg01' + e, inv['shin' + s]); set('lowerleg02' + e, inv['shin' + s]); set('foot' + e, inv['foot' + s])
      for (let i = 1; i < 6; i++) set(`toe${i}-1${e}`, inv['toes' + s])
      const tool = grips(this, pose.tool, s)
      const fingers = tool ? turns(this, s, tool.angles) : pose.fist?.[s] && !occupied(pose,s) ? fistTurns(this, s, pose.fist[s], pose.grip[s], pose.handShape?.[s]) : null
      if (fingers) fingers.forEach((d, f) => d.forEach((q, k) => set(`finger${f + 1}-${k + 1}${e}`, inv['hand' + s].clone().multiply(q)))) // round a thing, see hold.js
      else {
        const g = pose.grip[s], A = this.A['hand' + s], hinge = new V(0, 0, -this['side' + s]).applyQuaternion(A) // finger flexion: towards the palm
        for (let f = 2; f < 6; f++) for (let k = 1; k < 4; k++) set(`finger${f}-${k}${e}`, inv['hand' + s].clone().multiply(new Q().setFromAxisAngle(hinge, D * g * [68, 160, 235][k - 1])))
        const th = new V(0, -1, 0).applyQuaternion(A)
        for (let k = 1; k < 4; k++) set(`finger1-${k}${e}`, inv['hand' + s].clone().multiply(new Q().setFromAxisAngle(th, D * g * 38 * this['side' + s])).multiply(new Q().setFromAxisAngle(hinge, D * g * [10, 45, 85][k - 1])))
      }
    }
    this.bones.forEach((b, i) => {
      if (b.parent < 0) this.O[i].copy(this.root0).add(pose.root)
      else this.O[i].copy(this.H[i]).sub(this.H[b.parent]).applyQuaternion(this.R[b.parent]).add(this.O[b.parent])
      if (held[b.name]) { const [q, p, o] = held[b.name]; this.R[i].copy(q); this.O[i].copy(this.H[i]).sub(o).applyQuaternion(q).add(p) }
      if (b.name.startsWith('shoulder01')) { // the blade turns about that point. Turned about the bone's own head it would lever the joint out of the body
        const a = this.ac[b.name.at(-1)], c = b.parent; this.O[i].copy(a).sub(this.H[c]).applyQuaternion(this.R[c]).add(this.O[c]).add(this.H[i].clone().sub(a).applyQuaternion(this.R[i]))
      }
      const s = b.name.at(-1), end = { lowerarm01: ['upperarm01.', 'upperArm'], wrist: ['lowerarm01.', 'foreArm'], lowerleg01: ['upperleg01.', 'thigh'] }[b.name.slice(0, -2)]
      if (end) { const o = this.ix[end[0] + s]; this.O[i].copy(this.H[i]).sub(this.H[o]).applyQuaternion(inv[end[1] + s]).add(this.O[o]) } // elbow, wrist and knee do not feel how the twist is shared out
    })
    const lay = i => this.m[i].makeRotationFromQuaternion(this.R[i]).setPosition(this.H[i].clone().applyQuaternion(this.R[i]).negate().add(this.O[i]))
    this.bones.forEach((_, i) => lay(i))
    if (this.rig?.foot) for (const s of 'LR') this.underfoot(pose, s, lay)
    if (this.rig) for (const s of 'LR') { // the knee cap goes round the end of the thigh bone and comes closer to the joint in a deep bend
      const i = this.ix['kneecap.' + s], k = this.ix['lowerleg01.' + s], c = this.rigOf(s).cap, far = new V(this['side' + s] * c[0], c[1], c[2]).sub(this.H[k]).applyQuaternion(this.R[i]); this.O[i].copy(this.O[k]).addScaledVector(far, -.3 * smooth(bendOf(pose.q['shin' + s]), 0, 120)); lay(i)
    }
    if (this.rig && !this.quick) for (const s of 'LR') { // the arm hangs on the socket of the shoulder blade, and its skin goes along
      const by = this.shoulderBlade(s, pose, drives[s]); this.armOf[s].forEach(i => { this.O[i].add(by); lay(i) }); for (const [n, on] of [['armbone.', 'upperarm01.'], ['ulnabone.', 'lowerarm01.']]) { this.O[this.ix[n + s]].copy(this.at(on + s)); lay(this.ix[n + s]) } this.O[this.ix['midarm.' + s]].addScaledVector(by, .5); lay(this.ix['midarm.' + s]); this.armBones(s)
    }
    for (const s of 'LR') this.armSkin(s, pose, w.chest)
    this.count++; return w
  }
  armSkin(s, pose, chest) {
    const joint = 'upperArm' + s, k = this['side' + s], q = pose.q[joint], bind = this.A[joint].clone().invert()
    const zero = armAt(armOf(q, k).dir, 0, k).multiply(bind), full = q.clone().multiply(bind)
    const part = t => chest.clone().multiply(zero.clone().slerp(full, t))
    const i = this.ix['upperarm01.' + s], j = this.ix['upperarm02.' + s], mid = this.ix['midarm.' + s]
    const lay = (a, r, at) => this.m[a].makeRotationFromQuaternion(r).setPosition(at.clone().sub(this.H[a].clone().applyQuaternion(r)))
    const first = part(.35)
    lay(i, first, this.O[i])
    lay(j, part(.85), this.H[j].clone().applyMatrix4(this.m[i]))
    lay(mid, this.R[this.ix['shoulder01.' + s]].clone().slerp(first, .5), this.O[mid])
  }
  arch(pose, s) { return [windlass(-bendOf(pose.q['toes' + s]), pose.pin[s]), -sunk(pose.tread[s][0])] }
  underfoot(pose, s, lay) {
    const roll = pose.tread[s][0], [a, b] = this.arch(pose, s), rise = (a + b) / 1000, f = this.ix['foot.' + s]
    const { ankle, ...parts } = footShape(this, s, roll, rise), put = (i, q, by) => { this.R[i].copy(this.R[f]).multiply(q); this.O[i].copy(this.H[i]).add(by).sub(ankle).applyMatrix4(this.m[f]); lay(i) }
    for (const [n, [q, by]] of Object.entries(parts)) put(this.ix[n + '.' + s], q, by)
    for (let n = 1; n < 6; n++) { const i = this.ix[`toe${n}-1.${s}`]; this.O[i].copy(this.H[i]).sub(ankle).applyMatrix4(this.m[f]); lay(i); const t = this.ix[`tip${n}.${s}`]; this.R[t].copy(this.R[i]); this.O[t].copy(this.H[t]).sub(ankle).applyMatrix4(this.m[f]); lay(t) }
  }
  ankleOff(pose, s, foot) { if (!this.rig?.foot) return new V(); const [a, b] = this.arch(pose, s); return footShape(this, s, pose.tread[s][0], (a + b) / 1000).ankle.applyQuaternion(foot.clone().multiply(this.A['foot' + s].clone().invert())) }
  shoulderBlade(s, pose, drive = this.drive(pose, s)) {
    const { ix, H, m } = this, rig = this.rigOf(s), k = this['side' + s], h = new V(k * rig.socket[0], rig.socket[1], rig.socket[2]), trunk = m[ix['spine01']], back = trunk.clone().invert()
    const joint = this.O[ix['upperarm01.' + s]].clone().applyMatrix4(back).add(h).sub(H[ix['upperarm01.' + s]]), wish = this.bladeWish(s, ...drive)
    const roll = blade(drive[0], k).roll
    const touch = rig.touch.map(p => new V(k * p[0], p[1], p[2]).sub(h)), [ex, ey, ez, rx, ry, rz] = rig.egg
    const gap = p => { const x = (k * p.x - ex) / rx, y = (p.y - ey) / ry, z = (p.z - ez) / rz, f = Math.hypot(x, y, z); return (f - 1) * f / Math.hypot(x / rx, y / ry, z / rz) } // how far a point is outside the ribs, taken as an egg shape
    const [c0, c1] = rig.collar.map(p => new V(k * p[0], p[1], p[2])), hang = c1.clone().sub(h), long = c1.distanceTo(c0)
    const v = [0, 0, 0, 0, 0, 0], M = v.length, loose = [4, 20, 2, .02, .015, .012], q = new Q(), at = new V(), p = new V() // tilt, inward, up (degrees), joint inwards, forwards and up (m)
    const lay = v => { q.copy(this.bladeTurned(s, [wish[0] + v[2], wish[1] - v[0], wish[2] - v[1]])); at.set(joint.x - k * v[3], joint.y + v[5], joint.z + v[4]) }
    const off = v => { lay(v); return [...touch.map(c => { const d = gap(p.copy(c).applyQuaternion(q).add(at)) - .012; return d / (d < 0 ? .004 : .009) }), (p.copy(hang).applyQuaternion(q).add(at).distanceTo(c0) - long) / .002, ...v.map((x, i) => x / loose[i])] }
    let r = off(v), cost = r.reduce((t, x) => t + x * x, 0), damp = .01
    for (let n = 0; n < 40 && damp < 1e6; n++) { // least squares (Levenberg-Marquardt), run to the end so that the blade does not twitch from one pose to the next
      const J = v.map((x, i) => { const w = [...v], e = loose[i] * 1e-3; w[i] += e; return off(w).map((y, a) => (y - r[a]) / e * loose[i]) }), grad = J.map(a => a.reduce((t, x, c) => t + x * r[c], 0)), sq = J.map(a => J.map(b => a.reduce((t, x, c) => t + x * b[c], 0)))
      let gain = 0
      while (damp < 1e6) {
        const A = sq.map((row, i) => [...row.map((x, j) => i === j ? x * (1 + damp) : x), -grad[i]])
        for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let c = i; c <= M; c++) A[j][c] -= f * A[i][c] }
        const w = v.map((x, i) => x + A[i][M] / A[i][i] * loose[i]), r2 = off(w), c2 = r2.reduce((t, x) => t + x * x, 0)
        if (c2 < cost) { gain = cost - c2; w.forEach((x, i) => { v[i] = x }); r = r2; cost = c2; damp = Math.max(damp / 5, 1e-6); break }
        damp *= 5
      }
      if (gain < 1e-7) break
    }
    lay(v); p.copy(hang).applyQuaternion(q).add(at).sub(c0)
    const up = Math.atan2(p.y, Math.hypot(p.x, p.z)) / D, rear = Math.atan2(-p.z, k * p.x) / D, rest = this.collarRest?.[s]
    const u = this.limits ? easeEnd(up, rest.up + COLLAR.up) : up, a = this.limits ? easeEnd(rear, rest.back + COLLAR.back) : rear
    this.collar[s] = { up: u, back: a }
    if (u === up && a === rear) at.addScaledVector(p, long / p.length() - 1)
    else {
      const r = long * Math.cos(u * D)
      at.sub(p).add(p.set(k * r * Math.cos(a * D), long * Math.sin(u * D), -r * Math.sin(a * D)))
    }
    const place = m[ix['bladebone.' + s]].makeRotationFromQuaternion(q).setPosition(h.clone().applyQuaternion(q).negate().add(at)).premultiply(trunk)
    this.rod('collarbone.' + s, c0, c1, c0.clone().applyMatrix4(trunk), c1.clone().applyMatrix4(place), this.R[ix['spine01']].clone().multiply(euler(-roll)))
    this.fit = { ...this.fit, [s]: v }
    const skin = H[ix['upperarm01.' + s]]; return h.clone().applyMatrix4(place).add(skin.clone().sub(h).applyQuaternion(this.R[ix['armbone.' + s]])).sub(this.O[ix['upperarm01.' + s]])
  }
  rod(name, a, b, A, B, turn) {
    const r = new Q().setFromUnitVectors(b.clone().sub(a).normalize().applyQuaternion(turn), B.clone().sub(A).normalize()).multiply(turn), i = this.ix[name]
    this.R[i].copy(r); this.m[i].makeRotationFromQuaternion(r).setPosition(a.clone().applyQuaternion(r).negate().add(A))
  }
  armBones(s) {
    const { ix, H, O, R } = this, [a, b] = this.rigOf(s).radius.map(p => new V(this['side' + s] * p[0], p[1], p[2])), el = ix['lowerarm01.' + s], wr = ix['wrist.' + s], turn = R[ix['radiusbone.' + s]].clone()
    this.rod('radiusbone.' + s, a, b, a.clone().sub(H[el]).applyQuaternion(R[ix['ulnabone.' + s]]).add(O[el]), b.clone().sub(H[wr]).applyQuaternion(turn).add(O[wr]), turn)
  }
  cling(J, W, P, skin) {
    const size = (this.rig?.sides?.L.ac ?? this.len.armL[0]) / .27, heads = [...'LR'].map(s => this.H[this.ix['upperarm01.' + s]]), far = (Q, i) => Math.min(...heads.map(h => Math.hypot(Q[i * 3] - h.x, Q[i * 3 + 1] - h.y, Q[i * 3 + 2] - h.z))) / size, B = this.bones.length
    const near = []; for (let i = 0; i < skin.P.length / 3; i++) if (far(skin.P, i) < .42) near.push(i)
    for (let i = 0; i < P.length / 3; i++) {
      const go = 1 - smooth(far(P, i), .26, .36); if (go <= 0) continue
      const best = [] // the six closest points of the skin
      for (const k of near) { const x = skin.P[k * 3] - P[i * 3], y = skin.P[k * 3 + 1] - P[i * 3 + 1], z = skin.P[k * 3 + 2] - P[i * 3 + 2], d = x * x + y * y + z * z; if (best.length < 6 || d < best[5][0]) { best.push([d, k]); best.sort((a, b) => a[0] - b[0]); if (best.length > 6) best.pop() } }
      const w = new Float32Array(B), all = best.reduce((n, [d]) => n + 1 / (d + 1e-5), 0)
      for (const [d, k] of best) for (let c = 0; c < 4; c++) w[skin.J[k * 4 + c]] += skin.W[k * 4 + c] / 255 * go / (d + 1e-5) / all
      for (let c = 0; c < 4; c++) w[J[i * 4 + c]] += W[i * 4 + c] / 255 * (1 - go)
      const top = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), sum = top.reduce((n, j) => n + w[j], 0); let rest = 255
      top.forEach((j, c) => { J[i * 4 + c] = j; W[i * 4 + c] = Math.round(w[j] / sum * 255); rest -= W[i * 4 + c] }); W[i * 4] += rest
    }
  }
  soften(J, W, P, F, rounds) {
    fingerSkin(this, J, W, P, F)
    const N = P.length / 3, same = new Map(), id = new Int32Array(N), near = new Float32Array(N), hub = [...'LR'].map(s => this.H[this.ix['upperarm01.' + s]]), size = (this.rig?.sides?.L.ac ?? this.len.armL[0]) / .27
    for (let i = 0; i < N; i++) { // corners at one place (texture seams) count as one
      const k = [0, 1, 2].map(c => Math.round(P[i * 3 + c] * 1e4)).join(); id[i] = same.get(k) ?? (same.set(k, i), i)
      near[i] = Math.max(...hub.map(h => smooth(-Math.hypot(P[i * 3] - h.x, P[i * 3 + 1] - h.y, P[i * 3 + 2] - h.z) / size, -.25, -.13)))
    }
    const link = new Map(), add = (a, b) => { if (near[a] || near[b]) (link.get(a) ?? link.set(a, new Set()).get(a)).add(b) }
    for (let f = 0; f < F.length; f += 3) for (let c = 0; c < 3; c++) { const a = id[F[f + c]], b = id[F[f + (c + 1) % 3]]; if (a !== b) { add(a, b); add(b, a) } }
    const B = this.bones.length; let now = new Map(); for (const a of link.keys()) { const w = new Float32Array(B); for (let c = 0; c < 4; c++) w[J[a * 4 + c]] += W[a * 4 + c]; now.set(a, w) }
    const arm = this.bones.map(b => /^(upperarm|lowerarm|wrist)/.test(b.name))
    for (const [a, w] of now) {
      if (!near[a]) continue; const s = P[a * 3] > 0 ? 'L' : 'R', h = this.H[this.ix['upperarm01.' + s]], u = this.H[this.ix['lowerarm01.' + s]].clone().sub(h).normalize()
      const deep = u.dot(new V(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]).sub(h)) / size, most = 255 * smooth(deep, -.03, .085); let has = 0; for (let j = 0; j < B; j++) if (arm[j]) has += w[j]
      if (has > most) { const k = 1 - near[a] * (1 - most / has); for (let j = 0; j < B; j++) if (arm[j]) w[j] *= k; w[this.ix['shoulder01.' + s]] += has * (1 - k) }
    }
    for (const [a, w] of now) {
      if (!near[a]) continue; const s = P[a * 3] > 0 ? 'L' : 'R', h = this.H[this.ix['upperarm01.' + s]], x = Math.abs(P[a * 3]) / Math.abs(h.x), y = (P[a * 3 + 1] - h.y) / size, z = (P[a * 3 + 2] - h.z) / size
      const go = .55 * smooth(x, .4, .85) * smooth(-y, 0, .06) * smooth(y, -.24, -.12) * (1 - smooth(z, .03, .08)); let torso = 0
      for (let j = 0; j < B; j++) if (/^(spine|breast|clavicle)/.test(this.bones[j].name)) { torso += w[j] * go; w[j] *= 1 - go }
      w[this.ix['shoulder01.' + s]] += torso
    }
    for (let n = 0; n < rounds; n++) {
      const next = new Map(); for (const [a, w] of now) { const t = near[a] * .6; if (!t) { next.set(a, w); continue } const o = new Float32Array(B), l = link.get(a); let k = 0; for (const b of l) { const v = now.get(b); if (v) { k++; for (let j = 0; j < B; j++) o[j] += v[j] } } for (let j = 0; j < B; j++) o[j] = w[j] * (1 - t) + o[j] / k * t; next.set(a, o) }
      now = next
    }
    for (let i = 0; i < N; i++) {
      if (!near[i]) continue; const w = now.get(id[i]); if (!w) continue
      const top = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), sum = top.reduce((a, j) => a + w[j], 0); let left = 255
      for (let c = 3; c >= 0; c--) { J[i * 4 + c] = top[c]; W[i * 4 + c] = c ? Math.round(w[top[c]] / sum * 255) : left; left -= W[i * 4 + c] }
    }
  }
  ease(J, W, P, F, rounds = 14) {
    this.soften(J, W, P, F, rounds)
    const kind = this.bones.map(b => { const m = /^(upperarm|lowerarm|wrist|finger|metacarpal|upperleg|lowerleg|foot|toe|midarm|midleg).*\.([LR])$/.exec(b.name); return m ? (/arm|wrist|finger|meta/.test(m[1]) ? 'arm.' : 'leg.') + m[2] : '' })
    for (let i = 0; i < W.length; i += 4) {
      const of = {}; let trunk = 0; for (let c = 0; c < 4; c++) { const w = W[i + c], k = kind[J[i + c]]; if (!w) continue; if (k) of[k] = (of[k] ?? 0) + w; else trunk += w }
      const limb = Object.keys(of).sort((a, b) => of[b] - of[a])[0]; if (!limb || !trunk) continue
      let m = Math.min(trunk, of[limb])
      if (limb.startsWith('arm')) { // the armpit is a hollow: there the skin may draw in, or it would stand out as a corner under the raised arm
        const s = limb.at(-1), h = this.H[this.ix['upperarm01.' + s]], u = this.H[this.ix['lowerarm01.' + s]].clone().sub(h).normalize(), n = new V(-this['side' + s], 0, 0); n.addScaledVector(u, -n.dot(u)).normalize()
        m *= 1 - .6 * smooth(n.dot(new V(P[i / 4 * 3], P[i / 4 * 3 + 1], P[i / 4 * 3 + 2]).sub(h)), 0, .05)
      }
      const list = [[this.ix['mid' + limb], 2 * m]]
      for (let c = 0; c < 4; c++) { const w = W[i + c], k = kind[J[i + c]]; if (w) list.push([J[i + c], k === limb ? w * (1 - m / of[limb]) : k ? w : w * (1 - m / trunk)]) }
      list.sort((a, b) => b[1] - a[1]); const top = list.slice(0, 4), sum = top.reduce((a, x) => a + x[1], 0); let left = 255
      for (let c = 3; c >= 0; c--) { const x = top[c]; J[i + c] = x ? x[0] : 0; W[i + c] = c ? x ? Math.round(x[1] / sum * 255) : 0 : left; left -= W[i + c] }
    }
    this.roundFold(J, W, P)
    footSkin(this, J, W, P)
  }
  roundFold(J, W, P) {
    for (let i = 0; i < P.length; i += 3) {
      if (Math.abs(P[i + 1] - .333) > .008 || Math.hypot(Math.abs(P[i]) - .152, P[i + 1] - .333, P[i + 2] - .074) >= .008) continue
      const j = i / 3 * 4, side = P[i] > 0 ? 'L' : 'R'
      if (J[j] !== this.ix['midarm.' + side] || J[j + 1] !== this.ix['shoulder01.' + side]) continue
      if (P[i + 1] > .333) {
        const t = Math.round(.025 * W[j])
        W[j] -= t; W[j + 1] += t
      } else if (J[j + 2] === this.ix.spine02 && J[j + 3] === this.ix.spine01) {
        const t = Math.round(.57 * W[j + 1]), arm = Math.round(.375 * t)
        const upper = Math.round((t - arm) * W[j + 2] / (W[j + 2] + W[j + 3]))
        W[j] += arm; W[j + 1] -= t; W[j + 2] += upper; W[j + 3] += t - arm - upper
      }
    }
  }
  at(n) { return this.O[this.ix[n]].clone() }
  carry(bone, p) { return p.clone().applyMatrix4(this.m[this.ix[bone]]) }

  state(pose, j) {
    const s = j.at(-1), { lock, cap } = pose.rules, own = {}; if (lock[j]) own.lock = new Q(...lock[j]); if (cap[j] !== undefined) own.cap = cap[j]
    const { TRUNK, LUMBAR } = this.tab
    if (j === 'chest' && (lock.lumbar || lock.thorax)) {
      if (lock.lumbar && lock.thorax) own.lock = euler(-pose.auto.arms).multiply(euler(...lock.lumbar.map((x, i) => x + lock.thorax[i])))
      else { const low = !lock.lumbar, held = [...(lock.lumbar ?? lock.thorax)]; held[0] -= pose.auto.arms; own.part = { share: ['fore', 'back', 'turn', 'side'].map(k => low ? TRUNK[k][LUMBAR] : 1 - TRUNK[k][LUMBAR]), held } }
    }
    if (j.startsWith('upperArm')) {
      const held = lock['blade' + s], give = held ? blade(new V(0, 1, 0), this['side' + s]).up - blade(new V(...held.arm), this['side' + s]).up : 0 // a blade that is held takes its share of a full raise away
      return { ...own, high: 180 - (lock.thorax && !pose.rules.still ? RAISED.arms[1] : pose.auto.arms) + pose.auto.tilt - 23.6 * smooth(lock.thorax ? lock.thorax[0] : angles(pose.q.chest)[0], 5, 30) - give, ...(cap['ball' + s] !== undefined && !held && { cap: Math.min(own.cap ?? 999, stiffTop(DOWN.clone().applyQuaternion(pose.q[j]), this['side' + s], cap['ball' + s])) }) }
    }
    const by = this.muscles, tilt = Math.max(0, pose.auto[s] ?? 0)
    if (j.startsWith('thigh') || j.startsWith('foot')) return { ...own, by, knee: bendOf(pose.q['shin' + s]), loaded: pose.pin[s], tilt, give: (SHARE.shin + SHARE.thigh) * pose.tread[s][0] }
    if (j.startsWith('shin')) return { ...own, by, hip: hipBend(pose, s), loaded: pose.pin[s] }
    if (j.startsWith('toes')) return { ...own, by, loaded: pose.pin[s], ankle: -angles(pose.q['foot' + s])[0] }
    if (j.startsWith('foreArm')) return { ...own, most: () => by.elbowMost(pose, s) }
    return own
  }
  enforce(pose, only = ORDER) {
    for (const j of only) { const c = within(j, pose.q[j], this.state(pose, j)); if (c.hits.length || j.startsWith('upperArm')) { pose.q[j].copy(c.q); this.hits.push(...c.hits.map(h => [j, ...h])) } }
    for (const s of 'LR') if (only.includes('hand' + s) && this.muscles && !grips(this, pose.tool, s)) pose.grip[s] = Math.max(pose.grip[s], this.muscles.gripLeast(pose, s)) // a wrist bent far back closes the fingers
    return pose
  }
  excess(pose, joints = JOINTS) { return Math.max(...joints.map(j => excess(j, pose.q[j], this.state(pose, j)))) }

  tidy(pose) {
    if (!this.limits) return
    this.enforce(pose)
    return this.clear(pose)
  }

  settle(pose, align, onLimited) {
    const met = []
    align()
    if (!this.limits) return { met, passes: 0 }
    for (let passes = 1; passes <= 3; passes++) {
      const support = { ...pose.pin }
      this.enforce(pose)
      if (passes === 1) onLimited?.(pose)
      const result = this.clear(pose)
      met.push(...result.met)
      align()
      if (support.L === pose.pin.L && support.R === pose.pin.R) return { ...result, met, passes }
      if (passes === 3) {
        this.solve(pose)
        if (this.excess(pose) > .5 || this.overlap() > result.left || skinNear(this, -.001, true).length) {
          pose.pin = support
          this.solve(pose)
        }
        return { ...result, met, passes, fallback: true }
      }
    }
  }

  overlap() { return Math.max(0, ...near(this).map(c => -c.gap)) }
  freeArm(pose, w, s, contacts, line, end, room) {
    const up = 'upperArm'+s, low = 'foreArm'+s, hand = 'hand'+s, lock = pose.rules.lock
    const rows = [], q = Array(7).fill(0)
    for (const c of contacts) {
      const owns = p => /^(upper|fore|palm|shoulder|ulna|radius|hand)/.test(p) && p.endsWith(s)
      const mine = owns(c.a), name = mine ? c.a : c.b, d = mine ? c.way : c.way.clone().negate()
      const r = line(c.at, d, !/^(upper|shoulder)/.test(name))
      if (lock[up] || owns(c.a) && owns(c.b)) r.fill(0,0,3)
      if (lock[low]) r[3] = 0
      const wrist = /^(palm|hand)/.test(name) && !lock[hand] ? c.at.clone().sub(end).cross(d) : new V()
      r.push(...wrist.toArray())
      rows.push({r, need: Math.min(.045,((c.skin ? -.00045 : room)-c.gap)*(c.share??1)), push:0})
    }
    const E = [X,Y,new V(0,0,1)].map(d => line(end,d,true))
    const H = [0,1,2,3].map(i => [0,1,2,3].map(j =>
      (i===j ? 1 : 0) + (lock[up] || lock[low] ? 0 : 80)*E.reduce((t,r)=>t+r[i]*r[j],0)))
    const inverse = linear(H,[0,1,2,3].map(i => rows.map(a => a.r[i])))
    const dot = (a,b) => a.reduce((t,x,i)=>t+x*b[i],0)
    rows.forEach((a,i)=>{
      a.dir = [...inverse.map(r=>r[i]), ...a.r.slice(4)]
      a.norm = dot(a.dir,a.r)+.0001
    })
    for (let i=0;i<6;i++) for (const a of rows) {
      const step = Math.max(-a.push,(a.need-dot(a.r,q))/a.norm)
      a.push += step
      for (let j=0;j<q.length;j++) q[j]+=step*a.dir[j]
    }
    const f = Math.min(1,.22/(Math.hypot(...q)||1))
    const turn = (joint, offset) => {
      const axis = new V().fromArray(q,offset), angle = axis.length()
      if (angle>1e-8) pose.q[joint].copy(w[PARENT[joint]].clone().invert().multiply(new Q().setFromAxisAngle(axis.normalize(),angle*f)).multiply(w[joint]))
    }
    turn(up,0); turn(hand,4)
    if (!lock[low]) pose.q[low].copy(euler(bendOf(pose.q[low])+q[3]*f/D))
    const had = this.hits; this.hits = []; this.enforce(pose,[up,low,hand]); this.hits = had
  }
  slideFeet(pose, w, c, movers, room) {
    const across = X.clone().applyQuaternion(w.footL).add(X.clone().applyQuaternion(w.footR)).setY(0)
    if (across.lengthSq()<.01) across.copy(X).applyQuaternion(w.pelvis).setY(0)
    const normal=c.way.clone().setY(0)
    if ((c.gap>-.01 || c.legs && !(c.a.startsWith('sole')&&c.b.startsWith('sole'))) && normal.lengthSq()>.04) across.copy(normal)
    across.normalize()
    const step = Math.min(.024,(room-c.gap)/Math.max(.5,normal.dot(across)))/movers.length
    const targets = movers.map(l=>{
      const s=l.at(-1)
      return [s,this.at('foot.'+s).addScaledVector(across,this['side'+s]*step)]
    })
    const notes=this.hits
    this.hits=[]
    for (const [s,to] of targets) {
      const foot=w['foot'+s], before=pose.clone()
      this.reach(pose,'leg',s,to,null,foot)
      this.holdFoot(pose,s,foot)
      if (Math.abs(this.at('foot.'+s).y-to.y)>.0001 || this.excess(pose,['thigh'+s,'shin'+s,'foot'+s,'toes'+s])>.5)
        pose.q=before.q
    }
    this.hits=notes
  }
  clear(pose, options = {}) {
    const { room = .0005, limbs = ['armL','armR','legL','legR'] } = options
    const first = options.first || (limbs.length === 1 ? limbs[0] : '')
    const start = this.limits && this.soft && !options.drag ? pose.clone() : null
    if (!this.limits && !options.limbs) { this.solve(pose); return {left:0,met:[]} }
    const world=options.world??this.solve(pose)
    const feet=pose.pin.L && pose.pin.R ? [this.at('foot.L'),this.at('foot.R')] : null
    const report=r=>{
      if (feet) r.slide=Object.fromEntries([...'LR'].map((s,i)=>[s,this.at('foot.'+s).sub(feet[i])]))
      return r
    }
    let result = this.separate(pose, first, room, limbs, world)
    if (!start || !result.met.some(c=>c.skin && !c.legs)) return report(result)

    const arms = [...'LR'].filter(s => limbs.includes('arm'+s) && result.met.some(c=>c.skin && [c.a,c.b].some(n=>/^(upper|palm|fore|shoulder)/.test(n) && n.endsWith(s))))
    const displacement = p => arms.reduce((sum,s)=>sum+['upperArm','foreArm','hand'].reduce((a,j)=>a+start.q[j+s].angleTo(p.q[j+s])**2,0),0)
    const buried = !first && arms.some(s=>{
      const fore = result.met.filter(c=>c.a==='fore'+s)
      return fore.some(c=>c.b.startsWith('leg') && c.gap<-.04) && fore.some(c=>c.b==='belly')
    })
    if (buried || result.left > 0 || displacement(pose) > .4**2) {
      const wrist = (p,s) => {
        const [a,b] = this.len['arm'+s]
        return DOWN.clone().multiplyScalar(b).applyQuaternion(p.q['foreArm'+s]).addScaledVector(DOWN,a).applyQuaternion(p.q['upperArm'+s])
      }
      const lap = !first && arms.length===2 && arms.every(s=>result.met.some(c=>c.a==='palm'+s && c.b.startsWith('leg')))
      const cost = p => {
        const shifts=arms.map(s=>wrist(p,s).distanceToSquared(wrist(start,s)))
        return displacement(p)+80*(lap ? 2*Math.max(...shifts) : shifts.reduce((a,b)=>a+b,0))
      }
      const notes = this.hits; this.hits = []
      let best = cost(pose)
      const directions = [[8,6],[0,14],[14,0],[24,0],[12,24],[40,0],[0,40]]
      if (lap) directions.unshift([0,0,true])
      for (const [out,front,flat] of directions) {
        if (!result.left && Math.hypot(out,front)>20) break
        const trial = start.clone()
        for (const s of arms) {
          const j = 'upperArm'+s
          trial.q[j].premultiply(euler(-front,0,this['side'+s]*out))
          if (flat) {
            trial.q['foreArm'+s].multiply(euler(-8))
            trial.q['hand'+s].premultiply(euler(-40,0,this['side'+s]*30))
          }
          this.enforce(trial,[j,'foreArm'+s,'hand'+s])
        }
        const r = this.separate(trial,first,room,limbs)
        const price = cost(trial)
        const tied = Math.abs(price-best)<.01
        if (r.left < result.left - 1e-8 || (!r.left && (tied ? displacement(trial)<displacement(pose) : price<best))) {
          best = cost(trial)
          pose.q = trial.q; pose.grip = trial.grip
          result = {left:r.left,met:result.met}
        }
        if (first && !result.left && best < .25**2) break
      }
      this.hits = notes; this.solve(pose)
    }
    if (!result.left && !result.met.some(c=>c.share)) for (const s of arms) {
      const keys = ['upperArm','foreArm','hand'].map(j=>j+s)
      const affects = c => [c.a,c.b].some(n=>n.endsWith(s) && /^(upper|palm|fore|shoulder|hand|radius|ulna)/.test(n))
      if (!keys.some(j=>start.q[j].angleTo(pose.q[j])>.01) || skinNear(this,.0005,!first).some(affects)) continue
      const goal = pose.clone(), had = this.hits
      let lo = 0, hi = 1
      for (let i=0;i<8;i++) {
        const t = (lo+hi)/2, q = goal.clone()
        for (const j of keys) q.q[j].slerp(start.q[j],t)
        this.hits = []; this.enforce(q,keys); this.solve(q)
        if (skinNear(this,-.0008,!first).some(affects) || near(this,room-.0002).some(affects)) hi=t
        else { lo=t; pose.q=q.q; pose.grip=q.grip }
      }
      this.hits = had; this.solve(pose)
    }
    return report(result)
  }
  separate(pose, first, room, limbs, world, skin = this.limits) {
    const met = new Map(); if (!this.balls) { this.solve(pose); return { left: 0, met: [] } }
    const limb = p => { const m = /^(upperArm|ulna|radius|hand|thigh|cap|shin|foot)([LR])$/.exec(p); return m ? (/upperArm|ulna|radius|hand/.test(m[1]) ? 'arm' : 'leg') + m[2] : null }
    const gives = c => {
      if (c.skin && !c.legs) {
        const arms = []
        for (const name of [c.a,c.b]) {
          if (!/^(upper|fore|palm|shoulder)/.test(name)) continue
          const s = name.at(-1), lock = pose.rules.lock
          if (!limbs.includes('arm'+s)) continue
          if (!lock['upperArm'+s] || /^(fore|palm)/.test(name) && !lock['foreArm'+s] || name.startsWith('palm') && !lock['hand'+s]) arms.push('arm'+s)
        }
        return arms.includes(first) ? [first] : [...new Set(arms)]
      }
      const x=c.legs?'legL':limb(c.a), y=c.legs?'legR':limb(c.b)
      if (x?.startsWith('leg') && y?.startsWith('leg') && x!==y) {
        const slide=pose.pin.L && pose.pin.R
        const legs=[x,y].filter(l=>limbs.includes(l) && (slide || !pose.pin[l.at(-1)]))
        return legs.includes(first) ? [first] : legs
      }
      const able = l => l && limbs.includes(l) && !(l.startsWith('leg') && pose.pin[l.at(-1)])
      const movers = [...new Set([x,y].filter(able))]
      if (movers.includes(first)) return [first]
      return movers.length<2 ? movers : movers.filter(l=>l.startsWith('arm'))
    }
    const both = skin && !first
    const parts = both ? this.paired??=balls(this,true) : this.balls
    let open, crossed, kept = null, idle = 0, score = Infinity
    for (let n = 0; n < 24; n++) {
      const w = !n && world ? world : this.solve(pose), bones = near(this, Math.max(0, room - .0002),undefined,parts)
      const soft = skin ? skinNear(this, -.001,both) : []
      const list = bones.filter(c => limb(c.a) || limb(c.b)).concat(soft)
      const deep = Math.max(0, ...bones.map(c => -c.gap)), cost = Math.max(0, -(soft[0]?.gap ?? 0)) + deep*2
      for (const c of list) if (!met.has(c.a + c.b)) met.set(c.a + c.b, c)
      if (!list.length) return { left: deep, met: [...met.values()] }
      if (cost < score - (soft.length ? 1e-5 : 1e-4) || !kept) { score = cost; kept = pose.clone(); idle = 0 } else if (++idle > 7) break
      if (!n && both && list.some(c=>(c.gap<-.01 || !c.skin) && gives(c).length===2 && gives(c).includes('armL'))) {
        const side=X.clone().applyQuaternion(w.chest),front=new V(0,0,1).applyQuaternion(w.chest)
        const fingers=this.at('finger3-1.L').sub(this.at('finger3-1.R'))
        const stride=front.dot(this.at('foot.L').sub(this.at('foot.R')))
        open=side
        if (side.dot(fingers)<0 && Math.abs(front.dot(fingers))<.01 && Math.abs(stride)>.02) {
          const wrists=side.dot(this.at('wrist.L').sub(this.at('wrist.R')))
          open=front.multiplyScalar(-Math.sign(stride)).addScaledVector(side,-.5*smooth(wrists,0,.05)).normalize()
        }
      }
      const planted = pose.pin.L && pose.pin.R && (bones.find(c=>limb(c.a)==='legL' && limb(c.b)==='legR') ?? soft.find(c=>c.legs))
      if (planted && gives(planted).length) {
        this.slideFeet(pose,w,planted,gives(planted),room)
        continue
      }
      const by = {}
      for (const c of list) {
        const movers = gives(c)
        if (both && c.gap<0 && movers.some(l=>l.startsWith('arm'))) patchNormal(this,c)
        if (both && (c.b==='skull'||c.b==='face') && c.gap<-.002) {
          const centre = this.carry('head',this.H[this.ix.head].clone().setX(0).addScaledVector(Y,.06))
          c.way.copy(c.at).sub(centre).normalize()
        }
        if (movers.length>1) {
          c.share=1/movers.length
          if (open && movers.includes('armL')) c.way.copy(open)
        }
        for (const l of movers) (by[l] ??= []).push(c)
      }
      if (!Object.keys(by).length) break
      for (const [l, cs] of Object.entries(by)) {
        const arm = l.startsWith('arm'), s = l.at(-1), up = (arm ? 'upperArm' : 'thigh') + s, low = (arm ? 'foreArm' : 'shin') + s, o = this.at((arm ? 'upperarm01.' : 'upperleg01.') + s), e = this.at((arm ? 'lowerarm01.' : 'lowerleg01.') + s), end = this.at((arm ? 'wrist.' : 'foot.') + s), h = X.clone().applyQuaternion(w[up])
        const line = (p, d, all) => { const a = p.clone().sub(o).cross(d); return [a.x, a.y, a.z, all ? h.dot(p.clone().sub(e).cross(d)) : 0] } // how a turn of the limb's root (x, y, z) and of its hinge moves the point p along d
        if (arm && (both || cs.some(c => c.skin))) {
          this.freeArm(pose, w, s, cs, line, end, room)
          continue
        }
        if (!arm && cs.some(c=>c.legs)) {
          const k=this['side'+s], opposite=s==='L'?'R':'L'
          const side=X.clone().applyQuaternion(w.pelvis).multiplyScalar(k)
          const knees=e.clone().sub(this.at('lowerleg01.'+opposite))
          const crossedFeet=side.dot(end.clone().sub(this.at('foot.'+opposite)))<-.04
          if (!n && pose.pin[opposite] && crossedFeet && side.dot(knees)<.015 && knees.y>.04 &&
              cs.some(c=>c.a==='legL'&&c.b==='legR')) crossed=s
          if (crossed===s && crossedFeet) {
            const turn=Math.min(4,Math.max(...cs.map(c=>-c.gap))/.21/D)
            const [flex,out,twist]=hipOf(pose.q[up],k)
            pose.q[up].copy(hipAt(flex+turn*.45,out+turn,twist+turn,k))
            pose.q[low].copy(euler(bendOf(pose.q[low])+turn*.2))
            this.enforce(pose,[low,up,'foot'+s,'toes'+s])
            continue
          }
        }
        const J = cs.slice(0,cs.some(c=>c.legs)?1:5).map(c => { const mine = c.legs ? s==='L' : limb(c.a) === l, d = mine ? c.way : c.way.clone().negate(); return [line(c.at, d, !(mine ? c.a : c.b).startsWith(c.legs?'leg':up.slice(0, -1))), Math.min(.02, (room - c.gap)*(c.share??1))] }), E = [X, Y, new V(0, 0, 1)].map(d => line(end, d, true))
        const H = [0, 1, 2, 3].map(i => [0, 1, 2, 3].map(j => (i === j ? 1 : 0) + 80 * E.reduce((t, r) => t + r[i] * r[j], 0))), HJ = linear(H, [0, 1, 2, 3].map(i => J.map(([r]) => r[i])))
        const x = linear(J.map(([r], i) => J.map((_, k) => r.reduce((t, v, a) => t + v * HJ[a][k], 0) + (i === k ? 1e-5 : 0))), J.map(([, d]) => [d])), q = HJ.map(r => r.reduce((t, v, k) => t + v * Math.max(0, x[k][0]), 0)), size = Math.hypot(...q), f = Math.min(1, .25 / (size || 1))
        const turn = new V(q[0], q[1], q[2]).multiplyScalar(f), a = turn.length(); if (a > 1e-7) pose.q[up].copy(w[PARENT[up]].clone().invert().multiply(new Q().setFromAxisAngle(turn.divideScalar(a), a)).multiply(w[up]))
        pose.q[low].copy(euler(bendOf(pose.q[low]) + q[3] * f / D)); if (this.limits) { const had = this.hits; this.hits = []; this.enforce(pose, arm?[up, low]:[low,up,'foot'+s,'toes'+s]); this.hits = had }
      }
    }
    pose.q = kept.q; pose.grip = kept.grip; this.solve(pose)
    const stuck = skin && skinNear(this, -.001,both)[0]
    return { left: Math.max(this.overlap(), stuck ? -stuck.gap : 0), met: [...met.values()] }
  }

  crossing(start, goal, met, leg=false) {
    if (!this.soft || !this.limits) return false
    const turn = j => start.q[j].angleTo(goal.q[j])
    const trunk = .85*turn('chest') + .24*turn('head')
    let reach = 0
    for (const s of 'LR') {
      const [a,b] = this.len['arm'+s]
      if (leg) {
        const [thigh,shin]=this.len['leg'+s]
        reach=Math.max(reach,(thigh+shin+.2)*turn('thigh'+s)+(shin+.2)*turn('shin'+s)+.2*turn('foot'+s))
      }
      const shoulder = .004*Math.hypot(...start.girdle[s].map((v,i)=>v-goal.girdle[s][i]))
      const arm = (a+b+.2)*turn('upperArm'+s)+(b+.2)*turn('foreArm'+s)+.2*turn('hand'+s)
      reach = Math.max(reach,arm+shoulder+.25*Math.abs(start.grip[s]-goal.grip[s]),.46*turn('thigh'+s))
    }
    const steps = Math.ceil((reach+trunk)/.018)
    if (steps<=1) return false
    const p = start.clone()
    if (goal.tool?.two) p.tool = { ...goal.tool }
    for (let i=1;i<steps;i++) {
      const t = i/steps
      p.root.lerpVectors(start.root,goal.root,t)
      for (const j of JOINTS) p.q[j].slerpQuaternions(start.q[j],goal.q[j],t)
      for (const key in start.auto) p.auto[key] = start.auto[key]*(1-t)+goal.auto[key]*t
      for (const s of 'LR') {
        p.fist[s] = start.fist[s]*(1-t)+goal.fist[s]*t
        p.grip[s] = start.grip[s]*(1-t)+goal.grip[s]*t
        for (const key of ['girdle','tread']) for (const k of [0,1]) p[key][s][k] = start[key][s][k]*(1-t)+goal[key][s][k]*t
      }
      this.solve(p)
      const c = skinNear(this,-.002)[0] ?? (leg && near(this)[0])
      if (p.tool?.two && trunkHits(this,p.tool).size) return true
      if (c) { met.set(c.a+c.b,c); return true }
    }
    this.solve(goal)
    return false
  }

  step(pose, move, { first = '', tip = null, goal = null, ok = null } = {}) {
    this.solve(pose); const s = first.at(-1), ends = !first ? [] : (first.startsWith('arm') ? ['lowerarm01.', 'wrist.'] : ['lowerleg01.', 'foot.']).map(n => n + s), at = () => ends.map(n => this.at(n)), from = at(), way = () => Math.max(0, ...at().map((p, i) => p.distanceTo(from[i])))
    const close = near(this, .02)
    const far = () => goal ? this.at(tip).distanceTo(goal) : 0, was = far(), deep = Math.max(0,-(close[0]?.gap ?? 0)) + .001, met = new Map(), own = new RegExp(`^(${first.startsWith('arm') ? 'upperArm|ulna|radius|hand|upper|fore|palm|shoulder' : 'thigh|cap|shin|foot|leg'})${s}$`), hop = close.some(c => own.test(c.a) || own.test(c.b)) ? .08 : 9 // bones already close to others slide on, they do not leap
    const upper = tip === 'wrist.' + s && this.limits ? 'upperArm' + s : null
    const across = upper && goal && blocked(this, this.at(tip), goal, s)
    const go = k => {
      const p = pose.clone()
      if (upper && handGoals.has(pose.q[upper])) handGoals.set(p.q[upper], handGoals.get(pose.q[upper]))
      move(p, k)
      if (upper) {
        const fore = 'foreArm' + s
        this.enforce(p, [upper])
        if (pose.q[upper].angleTo(p.q[upper]) > ARM_MAX && !pose.rules.lock[upper]) {
          const f = shortenArm(upper, pose.q[upper], p.q[upper], this.state(p, upper))
          p.q[fore].slerp(pose.q[fore], 1 - f)
        }
        this.enforce(p, [fore])
      }
      const world = this.solve(p), free = way()
      if (across && free>.08) {
        met.set('palm'+s+across,{skin:true,a:'palm'+s,b:across})
        return null
      }
      const r = this.clear(p, { first, drag:true, world }); for (const c of r.met) if (!met.has(c.a + c.b)) met.set(c.a + c.b, c)
      if (upper && p.q[upper].angleTo(pose.q[upper]) > ARM_MAX) {
        this.hits.push([upper, 'shoulderHere', 'reach', null]); return null
      }
      const touch = r.met.some(c => c.skin)
      if (r.left>deep || touch && r.left>0 || r.met.length && (way()>Math.min(hop,free*1.5+.02) || far()>was+.002)) return null
      if (upper && way()>=.089 && (across || touch || skinNear(this,.012).some(c=>own.test(c.a)||own.test(c.b)))) return null
      if (p.tool?.two && !follow(this,p,{ by:first.startsWith('arm') ? s : undefined })) return null
      const leg=this.limits && tip==='foot.'+s && first.startsWith('leg')
      if (leg && way()>.099 || this.crossing(pose,p,met,leg)) return null
      return !ok || ok(p) ? p : null
    }
    let best = null; for (const k of across ? [1, .5, .2, .14, .07] : [1, .5, .2, .07]) if (best = go(k)) break
    if (!best) { best = pose.clone(); this.solve(best) }
    if (upper && goal) handGoals.set(best.q[upper], goal.clone())
    if (ok) this.solve(best)
    return { pose: best, met: [...met.values()].filter(c => c.skin || !first || own.test(c.a) || own.test(c.b)) }
  }

  reach(pose, limb, s, target, bend, hold) {
    const arm = limb === 'arm', a = (arm ? 'upperArm' : 'thigh') + s, b = (arm ? 'foreArm' : 'shin') + s, c = (arm ? 'hand' : 'foot') + s, base = arm ? 'chest' : 'pelvis'
    const from = (arm ? 'upperarm01.' : 'upperleg01.') + s, [l1, l2] = this.len[limb + s], flex = arm ? X.clone().negate() : X.clone(), most = arm ? this.limits ? 145 : 148 : !this.limits ? 152 : pose.pin[s] ? 150 : ROM.knee
    const far = t => Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(t * D)), stiff = this.limits && this.state(pose, b).lock, bend0 = stiff ? Math.abs(bendOf(stiff)) : 0
    const minD = stiff ? far(bend0) : far(Math.min(most, this.limits ? this.state(pose, b).cap ?? most : most)), maxD = stiff ? minD : (l1 + l2) * .9995
    const hand = arm && this.limits && !bend, start = hand && pose.q[a].clone(), elbow = hand && pose.q[b].clone()
    let close = false, initialGap, valid, miss = 0, hits = []
    if (hand) {
      const old = handGoals.get(pose.q[a]); handGoals.set(pose.q[a], target.clone())
      const state = this.state(pose, a), fit = within(a, start, state), over = start.angleTo(fit.q)
      valid = over < .01 * D
      close = !valid || old?.distanceTo(target) <= .015
      if (!state.lock && over > ARM_STEP) { // a pose saved outside today's range
        pose.q[a].rotateTowards(fit.q, ARM_STEP); this.hits.push(...fit.hits.map(h => [a, ...h]))
        this.enforce(pose, [b]); this.solve(pose); return this.at('wrist.' + s).distanceTo(target)
      }
    }
    for (let pass = 0; pass < (arm ? 30 : 1); pass++) { // the shoulder itself moves with the arm: repeat until the hand is there
      const w = this.solve(pose), S = this.at(from)
      if (arm) {
        const gap = this.at('wrist.' + s).distanceTo(target)
        if (!pass && hand) { initialGap = gap; close ||= gap < .03 }
        if (pass > 1 && Math.abs(gap - miss) < 5e-4) break
      }
      const to = target.clone().sub(S), d0 = to.length() || 1e-6, d = clamp(d0, minD, maxD); miss = Math.abs(d - d0)
      const dir = arm && !to.lengthSq() ? DOWN.clone().applyQuaternion(w[a]) : to.divideScalar(d0)
      let n
      if (bend) { n = bend.clone().sub(S).cross(dir); if (n.lengthSq() < 1e-8) n = null }
      if (!n) { // keep the present plane of the bend, carried along with the limb
        const was = DOWN.clone().applyQuaternion(w[a]).multiplyScalar(l1).add(DOWN.clone().applyQuaternion(w[b]).multiplyScalar(l2)).normalize()
        n = flex.clone().applyQuaternion(w[a]).applyQuaternion(new Q().setFromUnitVectors(was, dir))
      }
      n.addScaledVector(dir, -n.dot(dir)).normalize()
      const alpha = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), home = w[base].clone().invert()
      const bent = turn => {
        const m = n.clone().applyAxisAngle(dir, turn * D), d1 = dir.clone().applyAxisAngle(m, -alpha), d2 = dir.clone().multiplyScalar(d).addScaledVector(d1, -l1).normalize(), q1 = align(DOWN, flex, d1, m)
        return [home.clone().multiply(q1), q1.clone().invert().multiply(align(DOWN, flex, d2, m))]
      }
      let [qa, qb] = bent(0)
      if (this.limits) {
        const spin = arm ? new Q() : pose.spin(s), state = this.state(pose, a), low = { ...this.state(pose, b), hip: undefined }, /* the hip moves too: it is the one that keeps the muscles' ends */ end = this.state(pose, c), fixed = state.lock, attempt = turn => {
          let [ta, tb] = bent(turn); if (fixed) tb = euler(clamp(turn, -100, 100) * (arm ? -1.5 : 1.5)) // the upper joint is held: only elbow or knee looks for the target
          const up = arm && within(a, ta, state), B = within(b, tb, arm ? { ...low, most: () => this.muscles.elbowMost(pose, s, up.q) } : low), A = up || within(a, ta, { ...state, knee: bendOf(B.q) }), g = w[base].clone().multiply(A.q), h = g.clone().multiply(B.q).multiply(spin)
          const off = S.clone().add(DOWN.clone().applyQuaternion(g).multiplyScalar(l1)).add(DOWN.clone().applyQuaternion(h).multiplyScalar(l2)).distanceTo(target)
          const twist = hold ? excess(c, h.invert().multiply(hold), { ...end, knee: bendOf(B.q) }) : 0
          const travel = close ? start.angleTo(A.q) / D : 0
          const cost = close ? off * 1000 + twist * 4 + travel * .25 + Math.max(0, travel - 12) * 4 : off < .003 && twist < .3 ? Math.abs(turn) * .15 : 100 + off * 1000 + twist * 4 + Math.abs(turn) * .5
          return { turn, off, twist, cost, qa: A.q, qb: B.q, hits: [...B.hits.map(x => [b, ...x]), ...A.hits.map(x => [a, ...x])] }
        }
        let best = attempt(0)
        if (best.hits.length || best.twist > .2 || close && start.angleTo(best.qa) > ARM_STEP) {
          const look = t => { const x = attempt(t); if (x.cost < best.cost - 1e-6) best = x }
          for (let t = 10; t <= 100; t += 10) { look(t); look(-t) }
          for (const t of [5, 2.5, 1.2]) { const c = best.turn; look(c + t); look(c - t) }
        }
        qa = best.qa; qb = best.qb; miss = best.off; hits = best.off > .004 ? best.hits : []
        if (close && start.angleTo(qa) > ARM_STEP) {
          const f = shortenArm(a, start, qa, state)
          pose.q[a].copy(qa); pose.q[b].copy(elbow).slerp(qb, f); this.enforce(pose, [b]); break
        }
      }
      pose.q[a].copy(qa); pose.q[b].copy(qb)
    }
    this.solve(pose)
    if (hand) {
      miss = this.at('wrist.' + s).distanceTo(target)
      if (close && valid && miss > initialGap && excess(b, elbow, { ...this.state(pose, b), most: () => this.muscles.elbowMost(pose, s, start) }) < .01) {
        pose.q[a].copy(start); pose.q[b].copy(elbow); this.solve(pose); miss = initialGap
      }
      if (miss <= .004) hits = []
      else if (!pose.rules.lock[a] && !stiff && !hits.some(h => h[1] === 'shoulderHere' || h[0] === b)) hits.push([a, 'shoulderHere', 'reach', null])
    }
    this.hits.push(...hits); return miss
  }

  footing(pose, feet = pose.pin) {
    const key = [...'LR'].filter(s => feet[s]).join(''), w = this.solve(pose)
    const kept = (this.anchor ??= {})[key] ??= [...key].map(s => ({ s, sole: this.at('foot.' + s).sub(this.ankleOff(pose, s, w['foot' + s])), foot: w['foot' + s].clone() }))
    return kept.map(f => ({ ...f, p: this.ankleOff(pose, f.s, f.foot).add(f.sole) }))
  }
  planted(pose, change, feet = pose.pin, give) {
    const keep = this.footing(pose, feet)
    const before = pose.clone(), legs = keep.flatMap(f => ['thigh' + f.s, 'shin' + f.s, 'foot' + f.s]), bad = p => keep.length ? Math.max(this.excess(p, legs), ...keep.map(f => this.at('foot.' + f.s).distanceTo(f.p) * 200)) : 0
    const had = this.limits ? bad(before) : 0
    change(); if (this.limits) this.enforce(pose, ['chest'])
    if (keep.length) { const hip = this.hip.clone(); pose.root.add(hip.clone().applyQuaternion(before.q.pelvis)).sub(hip.applyQuaternion(pose.q.pelvis)) } // the pelvis tips over the hip joints, not over its back
    const goal = pose.clone(), put = t => {
      pose.root.lerpVectors(before.root, goal.root, t); for (const j of ['pelvis', 'chest']) pose.q[j].copy(before.q[j]).slerp(goal.q[j], t)
      for (const j of LEGS) pose.q[j].copy(before.q[j])
      this.stand(pose, keep)
    }
    const most = Math.max(.4, had)
    put(1)
    if (this.limits && keep.length && bad(pose) > most) {
      this.hits.push(...legs.flatMap(j => within(j, pose.q[j], this.state(pose, j)).hits.map(h => [j, ...h])))
      if (give) for (let k = 1; k <= 8; k++) { give(goal, k / 8); put(1); if (bad(pose) <= most) return void this.solve(pose) }
      if (give) give(goal, 0)
      let lo = 0, hi = 1; for (let i = 0; i < 7; i++) { const t = (lo + hi) / 2; put(t); if (bad(pose) > most) hi = t; else lo = t }
      put(lo)
    }
    this.solve(pose)
  }
  sink(pose, by) {
    const w = this.solve(pose), root = pose.root.clone().add(by), q = pose.q.pelvis.clone(), back = new V(0, 0, -1).applyQuaternion(w.pelvis).setY(0).normalize()
    this.planted(pose, () => pose.root.copy(root), pose.pin, by.y < 0 ? (goal, t) => { goal.root.copy(root).addScaledVector(back, t * .06); goal.q.pelvis.copy(q).multiply(euler(t * 5.5)) } : null)
  }
  stand(pose, keep) {
    const fold = this.limits ? 149 : 151, reachOf = (s, a, b) => { const { lock, cap } = this.limits ? this.state(pose, 'shin' + s) : {}, far = t => Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(t * D)); return lock ? [far(bendOf(lock)), far(bendOf(lock))] : [far(Math.min(fold, cap ?? fold)), (a + b) * .999] }
    for (let k = 0; k < 80; k++) { // the pelvis stays within what the legs can stretch and fold
      this.solve(pose); let moved = 0
      for (const f of keep) { const to = f.p.clone().sub(this.at('upperleg01.' + f.s)), [a, b] = this.len['leg' + f.s], d = to.length(), over = d - clamp(d, ...reachOf(f.s, a, b)); if (Math.abs(over) > 1e-5) { pose.root.addScaledVector(to.normalize(), over); this.solve(pose); moved = 1 } }
      if (!moved) break
    }
    const noted = this.hits; this.hits = []
    for (const f of keep) { this.reach(pose, 'leg', f.s, f.p, null, f.foot); this.holdFoot(pose, f.s, f.foot) }
    this.hits = noted; this.solve(pose)
  }

  onFoot(pose, s, change) {
    if (!pose.pin[s]) { change(); return void this.solve(pose) }
    const at = () => this.footing(pose).find(f => f.s === s).p, was = at(), bend = this.straightest(pose); change(); if (at().distanceTo(was) > 1e-5) this.rise(pose, bend); this.tipPelvis(pose)
  }
  straightest(pose) { return Math.min(...[...'LR'].filter(s => pose.pin[s]).map(s => bendOf(pose.q['shin' + s]))) }
  rise(pose, bend) {
    const keep = this.footing(pose)
    for (let n = 0; n < 4; n++) {
      this.solve(pose); let up = .02
      for (const f of keep) { const to = this.at('upperleg01.' + f.s).sub(f.p), d = to.length(), [a, b] = this.len['leg' + f.s], goal = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(Math.max(5.3, bend) * D)); if (to.y > .4 * d) up = Math.min(up, (goal - d) * d / to.y) }
      if (up === .02 || Math.abs(up) < 1e-5) break; pose.root.y += Math.max(-.02, up)
    }
    this.stand(pose, keep)
  }
  tiltHeel(pose, s, to) {
    const { lock } = pose.rules, k = this['side' + s], t = pose.tread[s], note = (move, deg) => this.hits.push(['foot' + s, 'ankle', move, deg]); if (lock['foot' + s]) return note('locked', null)
    if (Math.abs(to) > ROLL) { note(to > 0 ? 'eversionLoaded' : 'inversionLoaded', ROLL); to = clamp(to, -ROLL, ROLL) }
    const d = to - t[0]; if (Math.abs(d) < .01) return
    this.onFoot(pose, s, () => {
      const shin = lock['shin' + s] ? 0 : SHARE.shin, thigh = lock['thigh' + s] ? 0 : SHARE.thigh + SHARE.shin - shin; t[0] = to; t[1] += shin * d
      const w = pose.world(), leg = this.at('foot.' + s).sub(this.at('upperleg01.' + s)).normalize(); pose.q['thigh' + s].copy(w.pelvis.invert().multiply(new Q().setFromAxisAngle(leg, k * thigh * d * D)).multiply(w['thigh' + s]))
    })
  }
  tipPelvis(pose) {
    const on = s => pose.pin[s] ? pose.tread[s][0] : 0, high = s => pose.pin[s] ? this.arch(pose, s)[0] / 2000 : 0, [tip, side] = pelvisGoal(on('L'), on('R')), { auto } = pose
    const lean = side + Math.asin((high('L') - high('R')) / this.at('upperleg01.L').distanceTo(this.at('upperleg01.R'))) / D, d = [tip - auto.tip, lean - auto.lean], all = Math.hypot(...d); if (all < .01) return
    const by = euler(d[0], 0, d[1]), q = pose.q.pelvis.clone(), bend = this.straightest(pose); this.planted(pose, () => { pose.q.pelvis.multiply(by); pose.q.chest.premultiply(by.clone().invert()) }); if (pose.pin.L || pose.pin.R) this.rise(pose, bend)
    const got = clamp(q.angleTo(pose.q.pelvis) / D / all, 0, 1); auto.tip += got * d[0]; auto.lean += got * d[1] // the legs may have stopped it
  }
  relax(pose, s) {
    const t = pose.tread[s]; if (!t[0] && !t[1]) return
    const a = angles(pose.q['foot' + s]); a[1] -= this['side' + s] * t[1]; pose.q['foot' + s].copy(euler(...a)); pose.tread[s] = [0, 0]; this.tipPelvis(pose); this.solve(pose)
  }

  followArms(pose) {
    const was = { ...pose.auto }, net = was.arms - was.tilt, back = euler(was.arms).multiply(pose.q.chest), head = euler(-net).multiply(pose.q.head)
    const up = s => Math.acos(clamp(-DOWN.clone().applyQuaternion(pose.q['upperArm' + s]).applyQuaternion(pose.q.chest).applyQuaternion(back.clone().invert()).y, -1, 1)) / D
    const u = Math.max(up('L'), up('R')), now = k => { const [a, b] = RAISED[k]; return u < 140 ? a * clamp((u - 30) / 110, 0, 1) : a + (b - a) * (u - 140) / 40 }
    const arms = pose.rules.lock.thorax ? was.arms : clamp(now('arms'), 0, Math.max(0, 30 + angles(back)[0])), d = now('tilt') - was.tilt; let tilt = was.tilt
    if (Math.abs(d) > .02) { const q = pose.q.pelvis.clone(); this.planted(pose, () => pose.q.pelvis.multiply(euler(d))); tilt += 2 * Math.asin(clamp(q.invert().multiply(pose.q.pelvis).x, -1, 1)) / D } // the legs may have stopped it
    pose.q.chest.copy(euler(-arms).multiply(back)); pose.q.head.copy(euler(arms - tilt).multiply(head)); Object.assign(pose.auto, { arms, tilt, neck: now('neck'), nod: now('nod') })
    return Math.max(Math.abs(arms - was.arms), Math.abs(tilt - was.tilt))
  }
  followLeg(pose, s, lifted = true) {
    const dir = DOWN.clone().applyQuaternion(pose.q['thigh' + s]), was = pose.auto[s], whole = Math.atan2(dir.z, -dir.y) / D + was
    let is = !lifted ? 0 : whole > 5 ? .181 * (whole - 5) : whole < 0 ? .3 * whole : 0
    const x = angles(pose.q.chest)[0] - was; is = clamp(is, Math.min(0, -30 - x), Math.max(0, 45 - x))
    const other = s === 'L' ? 'R' : 'L', d = is - was, tip = () => { pose.q.pelvis.multiply(euler(-d)); pose.q.chest.premultiply(euler(d)); pose.auto[s] = is }
    if (Math.abs(d) < .02) return 0
    const chest = pose.q.chest.clone(), pelvis = pose.q.pelvis.clone(); this.planted(pose, tip, { [other]: pose.pin[other] })
    const got = 2 * Math.asin(clamp(pelvis.invert().multiply(pose.q.pelvis).x, -1, 1)) / D; pose.auto[s] = was - got // the standing leg may have stopped it
    return Math.abs(got)
  }

  report(pose, id) {
    const { LUMBAR, LOWER_NECK } = this.tab
    const r = Math.round, way = (v, a, b) => r(v) === 0 ? null : [v > 0 ? a : b, Math.abs(r(v))], list = (n, ...x) => [n, ...x.filter(Boolean)]
    const say = v => [way(v[0], 'forward', 'backward'), way(v[1], 'turnLeft', 'turnRight'), way(v[2], 'rightTilt', 'leftTilt')], split = (a, i, low, high, o) => [list(low, ...say(angles(a[i], o))), list(high, ...say(angles(a[i].clone().invert().multiply(a.at(-1)), o)))]
    if (id === 'head') return split(this.stack(pose).neck, LOWER_NECK, 'lowerNeck', 'upperNeck', NOD)
    if (id === 'chest') return split(this.stack(pose).trunk, LUMBAR, 'lumbar', 'thorax')
    const s = id.at(-1), tip = angles(pose.world().pelvis)[0], pelvis = list('pelvis', way(tip, 'anterior', 'posterior'))
    if (id === 'pelvis') return [pelvis, ...split(this.stack(pose).trunk, LUMBAR, 'lumbar', 'thorax')]
    const dir = DOWN.clone().applyQuaternion(pose.q[(/^(hip|knee|foot)/.test(id) ? 'thigh' : 'upperArm') + s])
    if (/^(hip|knee|foot)/.test(id)) {
      const [roll, turned] = pose.tread[s], [toes, heel] = this.arch(pose, s), high = toes + heel, out = [list('hip', way(Math.atan2(dir.z, -dir.y) / D, 'hipBend', 'backward')), pelvis]
      if (id.startsWith('foot') && Math.abs(high) >= .5) out.unshift(['arch', high])
      if (id.startsWith('foot') && roll) out.unshift(list('shin', way(turned, 'inTurn', 'outTurn')), list('thigh', way(SHARE.thigh * roll + SHARE.shin * roll - turned, 'inTurn', 'outTurn')))
      return out
    }
    const { arm: up, now: [b, tilt] } = this.bladeTurn(s, pose)
    const out = [['armHeight', [null, r(up)]], ['scapula', ['upRotation', r(b)], ['posterior', r(tilt)]], ['ballJoint', [null, r(up - b)]]]
    if (id.startsWith('shoulder')) {
      const c = this.collarChange(s)
      out.push(list('collar', way(c.up, 'elevation', 'depression'), way(c.back, 'retraction', 'protraction')))
    }
    return out
  }
  holdFoot(pose, s, foot, toes) { const w = pose.world(); pose.q['foot' + s].copy(w['shin' + s].invert().multiply(foot)); if (toes) pose.q['toes' + s].copy(foot.clone().invert().multiply(toes)) }

  preset(key) {
    const p = new Pose(), o = PRESETS[key]; for (const j of JOINTS) if (o[j]) p.q[j].copy(euler(...o[j])); p.source = ['pose/' + key]
    if (o.back) { // rear leg of the lunge: on the ball of the foot, knee just above the floor
      const s = o.back; this.solve(p); const floor = this.at('foot.' + (s === 'L' ? 'R' : 'L')).y - this['ankle' + s], hip = this.at('upperleg01.' + s), [a, b] = this.len['leg' + s]
      const at = new V(hip.x, floor + this['ankle' + s] + .072, hip.z - b * 1.12), toe = this.ix['toe2-1.' + s]
      for (let n = 0; n < 3; n++) { this.reach(p, 'leg', s, at, new V(hip.x, floor, hip.z + a * .1)); this.holdFoot(p, s, euler(58, 0, 0), euler()); this.solve(p); at.y += this.H[toe].y - this.floor0 + floor - this.O[toe].y } // the ball on the floor, as high as the front sole
    }
    if (o.waist) for (const s of 'LR') { // hands on the hips, elbows out
      const k = this['side' + s], w = this.solve(p), put = (o, v) => o.add(new V(k * v[0], v[1], v[2]).applyQuaternion(w.chest))
      this.reach(p, 'arm', s, put(this.at('upperleg01.' + s), [.085, .15, .03]), put(this.at('upperarm01.' + s), [.5, -.2, -.35])); p.q['hand' + s].copy(euler(0, 0, -k * 25))
    }
    if (o.waist) {
      const arms = ['armL','armR']
      this.separate(p, '', .012, arms, null, false)
      if (this.limits && this.soft) this.clear(p, {room:.012, limbs:arms})
    }
    if (o.raised) { const had = this.anchor; this.anchor = null; for (let k = 0; k < 3; k++) this.followArms(p); this.anchor = had }
    return p
  }
}

Object.assign(exports, { Body, JOINTS, PARENT, PRESETS, Pose, ahead, angles, blade, euler, hipBend, parts, stiffTop, tableOf })
}
__m['codec.js'] = exports => {
const { Pose, JOINTS } = __req('pose.js')
function unpack({source,angles,fist='',handShape},who){
  if(!['woman','man'].includes(who))throw Error(who)
  const v=new DataView(Uint8Array.from(atob(angles),s=>s.charCodeAt(0)).buffer)
  let i=0
  const integer=()=>{i+=4;return v.getInt32(i-4,true)}
  const word=()=>{i+=2;return v.getInt16(i-2,true)}
  const mask=integer(),p=new Pose()
  p.source=[source]
  for(const s of 'LR'){
    if(handShape?.[s])p.setHand(s,handShape[s])
    else if(fist.includes(s))p.setHand(s,'fist')
  }
  for(const sex of ['woman','man']){
    p.root.y=integer()/1e6
    const pins=word()
    p.pin={L:!!(pins&1),R:!!(pins&2)}
    for(const s of 'LR'){
      p.grip[s]=word()/32767
      p.girdle[s]=[word()/100,word()/100]
    }
    JOINTS.forEach((j,k)=>{
      if(sex==='woman'||mask&(1<<k)){
        const q=p.q[j].set(word(),word(),word(),word())
        if(Math.abs(q.length()-32767)>1.01)throw Error('bad quaternion '+j)
        q.normalize()
      }
    })
    if(sex===who)return p
  }
}

Object.assign(exports, { unpack })
}
__m['eyes.js'] = exports => {

const side = (lo, hi, def) => ({ lo, hi, def, sides: true })
const IRIS = { amber: '#d9961e', red: '#c2301c', ice: '#7fc4e8', moss: '#8ca02c', violet: '#9560d6', black: '#241d1a' }
const PUPILS = ['slit', 'round', 'bar']
const EYE_SCHEMA = {
  show: { lo: 0, hi: 1, def: 1, int: true, toggle: true },
  size: side(.3, 3, 1),
  shape: side(-1, 1, 0), // -1 tall and thin, 0 round, 1 wide and thin
  bulge: side(0, 1, 0),
  gap: { lo: .7, hi: 1.8, def: 1 },
  pupil: side(.4, 2, 1),
  kind: { list: PUPILS, def: 'slit' },
  iris: { list: Object.keys(IRIS), def: 'amber', swatch: IRIS }
}

function randomEyes(out, rnd) {
  if (rnd() < .3) return
  const two = x => Math.round(x * 100) / 100, pick = (lo, hi) => two(lo + (hi - lo) * rnd()), one = list => list[Math.floor(rnd() * list.length)]
  const e = { size: rnd() < .7 ? pick(1.2, 2.4) : pick(.45, .8), iris: one(Object.keys(IRIS)), kind: one(PUPILS) }
  if (rnd() < .45) e.shape = pick(-.8, .8)
  if (rnd() < .3) e.bulge = pick(.2, .8)
  if (rnd() < .25) e.gap = pick(1.15, 1.5)
  out.eyes = e
}

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const R0 = .0135 // radius of the standard eyeball
const RIM = 66 * Math.PI / 180 // beyond this angle from the line of sight the skin lies on the eyeball

function eyeLayout(made, std) {
  const e = made.info.recipe.eyes, head = made.info.jaw.head
  if (made.info.animal) return socketEyes(made.info.animal.eyes, e)
  const c0 = [std.size[0] / 2 - .0145, std.lo[1] + std.size[1] / 2, std.lo[2] + std.size[2] - R0]
  const eyes = ['L', 'R'].map((s, i) => {
    const k = i ? -1 : 1, from = [k * c0[0], c0[1], c0[2]], at = head(from)
    const rate = d => { const hi = head(from.map((v, c) => c === d ? v + .008 : v)), lo = head(from.map((v, c) => c === d ? v - .008 : v)); return Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / .016 }
    const sx = rate(0), sy = rate(1), sz = rate(2), grow = Math.sqrt(sx * sy), r = R0 * grow * e.size[s], shape = e.shape[s]
    const a = r * (1 + Math.min(0, shape) * .68), b = r * (1 - Math.max(0, shape) * .68), c = Math.min(Math.max(a, b), 1.15 * Math.sqrt(a * b))
    const front = at[2] + R0 * sz - .002 * sz + (c - R0 * sz) * .3 + e.bulge[s] * c * 1.1
    return { s, k, from, at, a, b, c, base: R0 * grow, size: e.size[s], pupil: e.pupil[s], C: [at[0] * e.gap, at[1] + Math.max(0, b - R0 * sy) * .2, front - c] }
  })
  const [l, r] = eyes, need = (l.a + r.a) * 1.16 + .002, have = l.C[0] - r.C[0]
  if (have < need) for (const eye of eyes) { eye.C[0] += eye.k * (need - have) / 2; eye.C[2] -= (need - have) * .16 }
  return eyes
}

function socketEyes({ at, r, yaw }, e) {
  return ['L', 'R'].map((s, i) => {
    const k = i ? -1 : 1, size = r * e.size[s], shape = e.shape[s], way = [k * Math.sin(yaw), 0, Math.cos(yaw)]
    const a = size * (1 + Math.min(0, shape) * .68), b = size * (1 - Math.max(0, shape) * .68), c = Math.min(Math.max(a, b), 1.15 * Math.sqrt(a * b))
    const out = e.bulge[s] * c * 1.1 - c * .55
    const from = [k * at[0] * e.gap, at[1], at[2]]
    return { s, k, at: from, a, b, c, yaw: k * yaw, base: r, size: e.size[s], pupil: e.pupil[s], C: from.map((v, d) => v + way[d] * out) }
  })
}

const grid = (rows, cols, at, close) => {
  const P = [], F = []
  for (let i = 0; i <= rows; i++) for (let j = 0; j < cols; j++) P.push(...at(i, j))
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = i * cols + j, b = i * cols + (j + 1) % cols, c = a + cols, d = b + cols
    F.push(a, c, b, b, c, d)
  }
  return { P, F }
}
function join(list, head) {
  const n = list.reduce((s, m) => s + m.P.length / 3, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), extra = new Float32Array(n * list[0].size), F = []
  let at = 0
  for (const m of list) { P.set(m.P, at * 3); N.set(m.N, at * 3); extra.set(m.extra, at * m.size); for (const i of m.F) F.push(at + i); at += m.P.length / 3 }
  const J = new Uint8Array(n * 4), W = new Uint8Array(n * 4)
  for (let i = 0; i < n; i++) { J[i * 4] = head; W[i * 4] = 255 }
  return { P, N, J, W, F: Uint32Array.from(F), extra }
}

function eyeballs(eyes, head) {
  return join(eyes.map(eye => {
    const ROWS = 22, COLS = 32, N = [], extra = [], m = Math.min(eye.a, eye.b)
    const c = Math.cos(eye.yaw ?? 0), s = Math.sin(eye.yaw ?? 0), turn = v => eye.yaw ? [v[0] * c + v[2] * s, v[1], v[2] * c - v[0] * s] : v
    const mesh = grid(ROWS, COLS, (i, j) => {
      const t = i / ROWS * Math.PI, p = j / COLS * 2 * Math.PI, u = [Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)]
      const n = [u[0] / eye.a, u[1] / eye.b, u[2] / eye.c], l = Math.hypot(...n); N.push(...turn([n[0] / l, n[1] / l, n[2] / l]))
      extra.push(u[0] * eye.a / m, u[1] * eye.b / m, u[2], eye.pupil)
      const p3 = turn([u[0] * eye.a, u[1] * eye.b, u[2] * eye.c])
      return [eye.C[0] + p3[0], eye.C[1] + p3[1], eye.C[2] + p3[2]]
    })
    return { ...mesh, N, extra, size: 4 }
  }), head)
}

const on = (eye, t, p, q) => [eye.C[0] + Math.sin(t) * Math.cos(p) * eye.a * q, eye.C[1] + Math.sin(t) * Math.sin(p) * eye.b * q, eye.C[2] + Math.cos(t) * eye.c * q]

function lids(eyes, head, open) {
  const deg = Math.PI / 180
  return join(eyes.map(eye => {
    const COLS = 40
    const inner = p => {
      const x = Math.cos(p), y = Math.sin(p)
      return open ? 1 / Math.hypot(x / (57 * deg), y / ((y > 0 ? 36 : 42) * deg)) : 1.5 * deg
    }
    const rings = open ? [[0, -3, .97], [0, 0, 1.045], [.18, 1, 1.11], [.5, 0, 1.14], [.85, 0, 1.12], [1, 5, 1.09], [1, 14, 1.045], [1, 42, 1.035], [1, 75, 1.025], [1, 105, 1.01]]
      : [[0, 0, 1.05], [.04, 0, 1.075], [.12, 0, 1.07], [.5, 0, 1.11], [.85, 0, 1.11], [1, 5, 1.09], [1, 14, 1.045], [1, 42, 1.035], [1, 75, 1.025], [1, 105, 1.01]]
    const mesh = grid(rings.length - 1, COLS, (i, j) => {
      const p = j / COLS * 2 * Math.PI, [f, more, q] = rings[i], from = inner(p)
      return on(eye, from + (RIM - from) * f + more * deg, p, q + (Math.sin(p) > 0 && i > 1 && i < 5 ? .035 * Math.sin(p) : 0))
    })
    const N = new Float32Array(mesh.P.length), P = mesh.P
    for (let i = 0; i < mesh.F.length; i += 3) {
      const [a, b, c] = [mesh.F[i] * 3, mesh.F[i + 1] * 3, mesh.F[i + 2] * 3], u = [0, 1, 2].map(d => P[b + d] - P[a + d]), v = [0, 1, 2].map(d => P[c + d] - P[a + d])
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      for (const k of [a, b, c]) for (let d = 0; d < 3; d++) N[k + d] += n[d]
    }
    for (let i = 0; i < N.length; i += 3) {
      let l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1
      if ((P[i] - eye.C[0]) * N[i] + (P[i + 1] - eye.C[1]) * N[i + 1] + (P[i + 2] - eye.C[2]) * N[i + 2] < 0) l = -l
      for (let d = 0; d < 3; d++) N[i + d] /= l
    }
    const extra = []; for (let i = 0; i < rings.length; i++) for (let j = 0; j < COLS; j++) extra.push(0, 0, i < 2 ? -1 : i < 5 ? -.35 : -.1)
    return { ...mesh, N, extra, size: 3 }
  }), head)
}

function faceRoom(eyes, P, S, shut) {
  for (const eye of eyes) {
    const f = clamp(eye.a / eye.base, .3, 1.7), g = clamp(eye.b / eye.base, .3, 1.7), most = Math.max(f, g)
    const far = 2.6 + 2 * Math.max(0, most - 1), dx = eye.C[0] - eye.at[0], dy = eye.C[1] - eye.at[1], dz = eye.C[2] + eye.c - (eye.at[2] + eye.base)
    const reach = R0 * (far + 1)
    for (let i = 0; i < S.length; i += 3) {
      const ux = S[i] - eye.from[0], uy = S[i + 1] - eye.from[1], uz = S[i + 2] - eye.from[2]
      if (Math.abs(ux) > reach || Math.abs(uy) > reach || uz < -.012 || uz > .05 || S[i] * eye.k < -.004) continue
      const rho = Math.hypot(ux / R0, uy / (R0 * .8))
      if (rho > far) continue
      const w = 1 - smooth(rho, 1.25, far), near = Math.min(1, 1.25 / (rho || 1)), mid = smooth(S[i] * eye.k, -.002, .008)
      P[i] += w * mid * (dx + (f - 1) * (P[i] - eye.at[0]) * near)
      P[i + 1] += w * (dy + (g - 1) * (P[i + 1] - eye.at[1]) * near)
      P[i + 2] += w * dz * .8
      const nx = (P[i] - eye.C[0]) / eye.a, ny = (P[i + 1] - eye.C[1]) / eye.b, nz = (P[i + 2] - eye.C[2]) / eye.c
      let q = Math.hypot(nx, ny, nz), t = Math.acos(clamp(nz / (q || 1), -1, 1))
      const p = Math.atan2(ny, nx)
      if (rho < 1.2) { t = RIM + .09; q = .86 } // the lids and the pocket behind them go inside, under the new lids
      else if (t < RIM && q < 2) { t = RIM + .05; q = 1.05 }
      else if (q < 1.05 && t < 2.1) q = 1.05
      else continue
      const to = on(eye, t, p, q)
      P[i] = to[0]; P[i + 1] = to[1]; P[i + 2] = to[2]
    }
  }
}

function skullRoom(eyes, P, pieces) {
  for (const m of pieces) {
    if (m.kind !== 'skull' || m.animal) continue
    for (const eye of eyes) {
      const k = clamp(Math.max(eye.a, eye.b) / eye.base, 1, 2.2)
      if (k < 1.08) continue
      for (let i = m.start * 3; i < (m.start + m.count) * 3; i += 3) {
        const x = P[i] - eye.at[0], y = P[i + 1] - eye.at[1], z = P[i + 2] - eye.at[2], unit = eye.base
        if (z < -1.2 * unit || P[i] * eye.k < 0) continue
        const rho = Math.hypot(x, y) / unit, far = 2.2 + 1.6 * (k - 1)
        if (rho < far) {
          const w = 1 - smooth(rho, 1.3, far), near = Math.min(1, 1.3 / (rho || 1)), grow = 1 + (Math.min(k, 1.7) - 1) * near * w * smooth(z, -1.2 * unit, -.2 * unit)
          P[i] = eye.at[0] + x * grow + (eye.C[0] - eye.at[0]) * w
          P[i + 1] = eye.at[1] + y * grow
        }
      }
    }
  }
}

Object.assign(exports, { EYE_SCHEMA, IRIS, PUPILS, eyeLayout, eyeballs, faceRoom, lids, randomEyes, skullRoom })
}
__m['limbs.js'] = exports => {

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = a => Math.sqrt(dot(a, a)), unit = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, t) => add(a, mul(sub(b, a), t))
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }

const room = pairs => 1 + .28 * (pairs - 1)
const DROP = .15, IN = [1, .86, .76], BACK = .016
const ARM_BONES = ['clavicle', 'shoulder01', 'bladebone', 'collarbone', 'upperarm01', 'upperarm02', 'armbone', 'midarm', 'lowerarm01', 'lowerarm02', 'ulnabone', 'radiusbone', 'wrist',
  ...[1, 2, 3, 4, 5].flatMap(f => [1, 2, 3].map(j => `finger${f}-${j}`))]
const ARM_PIECES = ['collarbone', 'bladebone', 'armbone', 'ulnabone', 'radiusbone', 'wrist', 'finger', 'fingerclaw']
const HELPS = [.25, .5, .75] // bones between trunk and upper arm, for the root of an added arm

const R_STD = .0095
function fingerList(count) {
  const m = count - 1
  return Array.from({ length: m }, (_, k) => {
    const u = m <= 4 ? k : 3 * k / (m - 1), a = Math.floor(u + 1e-9), t = u - a < 1e-6 ? 0 : u - a
    return { k, u, a: a + 2, b: (t ? a + 1 : a) + 2, t, src: Math.min(3, Math.round(u)) + 2 }
  })
}
const GIRTH = m => m <= 4 ? 1 : [.9, .85, .8][m - 5]

function handPlan(data, count, s = 'L') {
  const B = Object.fromEntries(data.bones.map(b => [b.name, b])), H = n => B[n + '.' + s].head
  const wrist = H('wrist'), K = [2, 3, 4, 5].map(f => H(`finger${f}-1`)), mid = K.reduce((a, p) => add(a, mul(p, .25)), [0, 0, 0])
  const along = unit(sub(mid, wrist)), w0 = sub(K[0], K[3]), across = unit(sub(w0, mul(along, dot(w0, along)))), normal = unit(cross(along, across))
  const x = p => dot(sub(p, wrist), across), xs = K.map(x), centre = x(mid)
  const list = fingerList(count), m = list.length, girth = GIRTH(m)
  const spread = m > 4 ? (m - 1) * (2 * R_STD * girth + .0038) / (xs[0] - xs[3]) : 1
  const dir = f => unit(sub(B[`finger${f}-3.${s}`].tail, H(`finger${f}-1`)))
  for (const f of list) {
    const at = mix(K[f.a - 2], K[f.b - 2], f.t), xu = x(at), xn = centre + (xu - centre) * spread
    f.knuckle = add(at, mul(across, xn - xu))
    f.from = K[f.src - 2]
    const want = unit(add(unit(mix(dir(f.a), dir(f.b), f.t)), mul(across, spread > 1 ? (xn - centre) * 2.2 : 0)))
    f.turn = turnBetween(dir(f.src), want)
    f.unturn = turnBetween(want, dir(f.src))
    f.girth = girth
  }
  const shift = mul(across, (x(list[0].knuckle) - xs[0]) * .6)
  const thumb = { k: 'T', a: 1, b: 1, t: 0, src: 1, from: H('finger1-1'), knuckle: add(H('finger1-1'), shift), reach: sub(H('finger1-2'), H('finger1-1')), turn: null, girth: 1 }
  return { fingers: [thumb, ...list], wrist, along, across, normal, centre, x, B, s }
}
function turnBetween(a, b) {
  const axis = cross(a, b), s = len(axis), c = dot(a, b)
  if (s < 1e-6) return null
  const k = mul(axis, 1 / s)
  return v => add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)))
}
const turned = (f, v) => f.turn ? f.turn(v) : v
const thumbPoint = (f, p) => add(p, mul(sub(f.knuckle, f.from), smooth(dot(sub(p, f.from), f.reach) / dot(f.reach, f.reach), 0, .9)))
const onSource = (f, p) => add(f.from, f.unturn ? f.unturn(sub(p, f.knuckle)) : sub(p, f.knuckle))
const fingerBone = (f, j, s) => `fx${f.k}-${j}.${s}`
const fingerBones = (count, s) => ['T', ...fingerList(count).map(f => f.k)].flatMap(k => [1, 2, 3].map(j => `fx${k}-${j}.${s}`))

function palmPoint(plan, f, p) {
  const t = dot(sub(p, plan.wrist), plan.along) / dot(sub(f.from, plan.wrist), plan.along)
  return add(p, mul(sub(f.knuckle, f.from), smooth(t, .15, .95)))
}

function cone(n, a, b, ra, rb, flat = 1) {
  const squash = p => add(p, mul(n, dot(p, n) * (flat - 1))), A = squash(a), d = sub(squash(b), A), L = dot(d, d) || 1e-12
  return p => {
    const x = p[0] + n[0] * (p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) * (flat - 1), y = p[1] + n[1] * (p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) * (flat - 1), z = p[2] + n[2] * (p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) * (flat - 1)
    const t = clamp(((x - A[0]) * d[0] + (y - A[1]) * d[1] + (z - A[2]) * d[2]) / L, 0, 1)
    return Math.hypot(x - A[0] - d[0] * t, y - A[1] - d[1] * t, z - A[2] - d[2] * t) - (ra + (rb - ra) * t)
  }
}
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h) }

function measureHand(plan, data, K) {
  const names = data.bones.map(b => b.name), B = plan.B, s = plan.s, per = {}, ring = { w: [9, -9], n: [9, -9] }
  const fore = unit(sub(plan.wrist, B['lowerarm01.' + s].head))
  for (let i = 0; i < K.P.length / 3; i++) {
    let top = 0; for (let k = 1; k < 4; k++) if (K.W[i * 4 + k] > K.W[i * 4 + top]) top = k
    const name = names[K.J[i * 4 + top]], p = [K.P[i * 3], K.P[i * 3 + 1], K.P[i * 3 + 2]]
    if (!name.endsWith('.' + s)) continue
    const m = /^finger(\d)-(\d)/.exec(name)
    if (m) {
      const a = B[name].head, b = B[name].tail, u = unit(sub(b, a)), r = sub(p, a), t = dot(r, u)
      if (t > 0 && t < len(sub(b, a)) * .8) (per[m[1] + m[2]] ??= []).push(len(sub(r, mul(u, t))))
    } else if (/^(wrist|lowerarm)/.test(name) && Math.abs(dot(sub(p, plan.wrist), fore)) < .009) {
      for (const [key, axis] of [['w', plan.across], ['n', plan.normal]]) { const v = dot(sub(p, plan.wrist), axis); ring[key] = [Math.min(ring[key][0], v), Math.max(ring[key][1], v)] }
    }
  }
  const radius = {}; for (const [k, list] of Object.entries(per)) radius[k] = list.sort((a, b) => a - b)[list.length >> 1]
  return { radius, ring }
}

function surface(f, lo, hi, h) {
  const n = [0, 1, 2].map(c => Math.ceil((hi[c] - lo[c]) / h) + 2), at = (i, j, k) => i + n[0] * (j + n[1] * k), val = new Float32Array(n[0] * n[1] * n[2])
  const B = 5, far = h * B * 1.1 // a block whose middle is further than this from the surface has no crossing
  for (let K = 0; K < n[2]; K += B) for (let J = 0; J < n[1]; J += B) for (let I = 0; I < n[0]; I += B) {
    const m = (B - 1) / 2, mid = f([lo[0] + (I + m) * h, lo[1] + (J + m) * h, lo[2] + (K + m) * h]), skip = Math.abs(mid) > far
    for (let k = K; k < Math.min(n[2], K + B); k++) for (let j = J; j < Math.min(n[1], J + B); j++) for (let i = I; i < Math.min(n[0], I + B); i++) val[at(i, j, k)] = skip ? mid : f([lo[0] + i * h, lo[1] + j * h, lo[2] + k * h])
  }
  const id = new Int32Array(val.length).fill(-1), P = [], F = []
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let inside = 0; for (let c = 0; c < 8; c++) if (val[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))] < 0) inside++
    if (!inside || inside === 8) continue
    const sum = [0, 0, 0]; let count = 0
    for (let c = 0; c < 8; c++) for (let d = 0; d < 3; d++) {
      if (c >> d & 1) continue
      const e = c | 1 << d, a = val[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))], b = val[at(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2))]
      if (a < 0 === b < 0) continue
      const t = a / (a - b); count++
      sum[0] += i + (c & 1) + (d === 0 ? t : 0); sum[1] += j + (c >> 1 & 1) + (d === 1 ? t : 0); sum[2] += k + (c >> 2) + (d === 2 ? t : 0)
    }
    id[at(i, j, k)] = P.length / 3; P.push(lo[0] + sum[0] / count * h, lo[1] + sum[1] / count * h, lo[2] + sum[2] / count * h)
  }
  const step = [1, n[0], n[0] * n[1]]
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) for (let d = 0; d < 3; d++) {
    const v = at(i, j, k), a = val[v] < 0, b = val[v + step[d]] < 0
    if (a === b) continue
    const u = step[(d + 1) % 3], w = step[(d + 2) % 3], q = [id[v - u - w], id[v - w], id[v], id[v - u]]
    if (!a) q.reverse()
    F.push(q[0], q[1], q[2], q[0], q[2], q[3])
  }
  return { P, F }
}
function relax(P, F, rounds) {
  const link = Array.from({ length: P.length / 3 }, () => new Set())
  for (let i = 0; i < F.length; i += 3) for (let c = 0; c < 3; c++) { link[F[i + c]].add(F[i + (c + 1) % 3]); link[F[i + (c + 1) % 3]].add(F[i + c]) }
  for (let r = 0; r < rounds; r++) {
    const was = P.slice()
    link.forEach((l, a) => { for (let d = 0; d < 3; d++) { let s = 0; for (const b of l) s += was[b * 3 + d]; P[a * 3 + d] = (was[a * 3 + d] + s / l.size) / 2 } })
  }
}

const handCache = new WeakMap()
function handSkin(data, K, count, s) {
  let per = handCache.get(data); if (!per) handCache.set(data, per = {})
  const key = count + s; if (per[key]) return per[key]
  const plan = handPlan(data, count, s), { radius, ring } = measureHand(plan, data, K), { wrist, along, across, normal, B } = plan
  const off = add(mul(across, (ring.w[0] + ring.w[1]) / 2), mul(normal, (ring.n[0] + ring.n[1]) / 2))
  const rw = (ring.w[1] - ring.w[0]) / 2, rn = (ring.n[1] - ring.n[0]) / 2, base = add(wrist, off)
  const palm = [], fingers = [] // primitives: { d, bone }
  palm.push({ bone: { f: null }, d: cone(normal, add(base, mul(along, -.022)), add(base, mul(along, .014)), rw * .97, rw * .93, Math.max(1, rw / rn)) })
  for (const f of plan.fingers) {
    const g = f.girth, at = j => { const p = B[`finger${f.src}-${j}.${s}`]; return [add(f.knuckle, turned(f, sub(p.head, f.from))), add(f.knuckle, turned(f, sub(p.tail, f.from)))] }
    const rad = j => (radius[`${f.src}${j}`] ?? R_STD) * g
    const list = []
    if (f.k === 'T') {
      const [a, b] = at(1)
      palm.push({ bone: { f, j: 1 }, d: cone(normal, mix(base, a, .5), b, .017, .0115) })
      palm.push({ bone: { f: null }, d: cone(normal, mix(a, b, .8), add(plan.fingers[1].knuckle, mul(along, -.022)), .0062, .0062) })
    } else {
      const start = add(add(base, mul(across, (plan.x(f.knuckle) - plan.x(base)) * .42)), mul(along, .012))
      palm.push({ bone: { f: null }, d: cone(normal, start, add(f.knuckle, mul(along, -.006)), .0118, Math.min(.0112, rad(1) * 1.12), 1.22) })
    }
    for (const j of f.k === 'T' ? [2, 3] : [1, 2, 3]) {
      const [a, b] = at(j), r0 = rad(j) * (j === 1 ? 1 : 1.04), r1 = j === 3 ? rad(3) * .82 : Math.min(rad(j), rad(j + 1))
      const end = j === 3 ? add(b, mul(unit(sub(a, b)), r1 * .7)) : b
      list.push({ bone: { f, j }, a, b: end, d: cone(normal, a, end, r0, r1) })
    }
    fingers.push(list)
  }
  if (count < 5) palm.push({ bone: { f: null }, d: cone(normal, add(base, mul(across, -rw * .45)), add(plan.fingers.at(-1).knuckle, mul(along, -.014)), rw * .52, .0095, 1.15) })
  const chain = (list, p, k) => list.reduce((a, q) => smin(a, q.d(p), k), 9)
  const field = p => {
    let tips = 9; for (const l of fingers) { const d = chain(l, p, .0025); if (d < tips) tips = d }
    return smin(chain(palm, p, .008), tips, .0035)
  }
  const lo = [9, 9, 9], hi = [-9, -9, -9]
  const reach = [add(base, mul(along, -.022)), ...plan.fingers.flatMap(f => [1, 2, 3].map(j => add(f.knuckle, turned(f, sub(B[`finger${f.src}-${j}.${s}`].tail, f.from))))), B['finger1-1.' + s].head]
  for (const p of reach) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], p[c] - rw - .008); hi[c] = Math.max(hi[c], p[c] + rw + .008) }
  const { P, F } = surface(field, lo, hi, .0022)
  relax(P, F, 2)
  const bones = [], claw = []
  for (let v = 0; v < P.length / 3; v++) {
    const p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]
    let best = null, low = 9; for (const l of fingers) for (const q of l) { const d = q.d(p); if (d < low) { low = d; best = l } }
    const all = [...palm, ...best].map(q => ({ bone: q.bone, d: q.d(p) })), min = Math.min(...all.map(x => x.d))
    const got = new Map()
    for (const x of all) { const w = Math.exp(-(x.d - min) / .0032), id = x.bone.f ? x.bone.f.k + '/' + x.bone.j : 'palm'; const o = got.get(id); if (!o) got.set(id, { bone: x.bone, w }); else o.w = Math.max(o.w, w) }
    const top = [...got.values()].sort((a, b) => b.w - a.w).slice(0, 4), sum = top.reduce((a, x) => a + x.w, 0)
    bones.push(top.map(x => [x.bone, x.w / sum]))
    const q = best.at(-1), r = sub(p, q.a), u = sub(q.b, q.a) // the outer half of the last bone
    claw.push(smooth(dot(r, u) / dot(u, u), .5, .8))
  }
  return per[key] = { plan, P, F, bones, claw }
}

function pack(list, J, W) {
  const sum = new Map(); for (const [b, w] of list) if (w > 0) sum.set(b, (sum.get(b) ?? 0) + w)
  const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((a, x) => a + x[1], 0) || 1
  let left = 255; const out = [0, 0, 0, 0], ids = [0, 0, 0, 0]
  for (let k = 3; k >= 0; k--) { const x = top[k]; ids[k] = x ? x[0] : 0; out[k] = k ? x ? Math.round(x[1] / all * 255) : 0 : left; left -= out[k] }
  J.push(...ids); W.push(...out)
}
const ARMISH = /^(upperarm0|lowerarm0|wrist|finger|midarm|armbone|ulnabone|radiusbone|fx)/

function growSkin(skin, made) {
  const L = made.info.limbs
  if (!L) return skin
  const names = L.names, ix = L.ix
  const P = Array.from(skin.P), J = Array.from(skin.J), W = Array.from(skin.W)
  let F = Array.from(skin.F)
  const point = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]
  const weightOf = (i, test) => { let a = 0, t = 0; for (let k = i * 4; k < i * 4 + 4; k++) { if (!W[k]) continue; t += W[k]; if (test(names[J[k]])) a += W[k] } return a / (t || 1) }
  const froms = Array.from({ length: P.length / 3 }, (_, i) => i), claw = [] // the corner each one was made from, for its colours
  const push = (p, list, a = -1) => { P.push(p[0], p[1], p[2]); pack(list, J, W); froms.push(a < 0 ? -1 : froms[a]); return P.length / 3 - 1 }

  if (L.fingers !== 5) for (const s of 'LR') {
    const side = L.sides[s], wrist = side.wristAt, fore = unit(sub(wrist, side.elbowAt)), n = P.length / 3
    const past = i => dot(sub(point(i), wrist), fore) + .006
    const ofHand = i => weightOf(i, b => b.endsWith('.' + s) && /^(wrist|finger|lowerarm)/.test(b)) > .6
    const cuts = new Map(), split = (a, b) => { // a is kept, b is beyond the plane
      const key = a + '-' + b
      if (!cuts.has(key)) {
        const t = past(a) / (past(a) - past(b)), list = []
        for (const [v, share] of [[a, 1 - t], [b, t]]) for (let c = v * 4; c < v * 4 + 4; c++) if (W[c]) list.push([J[c], W[c] / 255 * share])
        cuts.set(key, push(add(point(a), mul(sub(point(b), point(a)), t)), list, a))
      }
      return cuts.get(key)
    }
    const beyond = new Uint8Array(n), cutHand = new Uint8Array(n)
    for (let v = 0; v < n; v++) {
      const j = v * 3
      const dist = (P[j]-wrist[0])*fore[0] + (P[j+1]-wrist[1])*fore[1] + (P[j+2]-wrist[2])*fore[2]
      if (dist + .006 > 0) { beyond[v] = 1; cutHand[v] = +ofHand(v) }
    }
    const keep = []
    for (let i = 0; i < F.length; i += 3) {
      const u = F[i], v = F[i + 1], w = F[i + 2]
      if (!(cutHand[u] || cutHand[v] || cutHand[w])) { keep.push(u, v, w); continue }
      const tri = [u, v, w], out = [beyond[u], beyond[v], beyond[w]]
      const poly = []
      for (let c = 0; c < 3; c++) {
        const a = tri[c], b = tri[(c + 1) % 3], A = out[c], B = out[(c + 1) % 3]
        if (!A) poly.push(a)
        if (A !== B) poly.push(A ? split(b, a) : split(a, b))
      }
      for (let c = 2; c < poly.length; c++) keep.push(poly[0], poly[c - 1], poly[c])
    }
    F = keep
    const hand = handSkin(L.data, L.std, L.fingers, s), start = P.length / 3
    for (let v = 0; v < hand.P.length / 3; v++) {
      const p = [hand.P[v * 3], hand.P[v * 3 + 1], hand.P[v * 3 + 2]], o = [0, 0, 0], list = []
      for (const [bone, w] of hand.bones[v]) {
        const q = bone.f ? side.finger(bone.f, onSource(bone.f, p)) : side.palm(p)
        for (let c = 0; c < 3; c++) o[c] += w * q[c]
        list.push([ix[bone.f ? fingerBone(bone.f, bone.j, s) : 'wrist.' + s], w])
      }
      claw[push(o, list, cuts.values().next().value ?? -1)] = hand.claw[v]
    }
    fitWrist({ P, J, W, F, names }, s, wrist, fore, start)
    for (const i of hand.F) F.push(start + i)
  }

  if (L.pairs > 1) {
    const n = P.length / 3
    const chestBone = ix.spine01
    const onArm = (p, side) => {
      const S = side.socketAt, axis = sub(side.elbowAt, S), r = sub(p, S), t = dot(r, axis) / dot(axis, axis)
      return Math.abs(p[0]) > Math.abs(S[0]) + .012 || t > .15 && len(sub(r, mul(axis, t))) < .062
    }
    for (let i = 0; i < n; i++) {
      const s = P[i * 3] > 0 ? 'L' : 'R', side = L.sides[s], S = side.socketAt
      if (onArm(point(i), side) || P[i * 3 + 1] > S[1] - .04) continue
      const keep = smooth(P[i * 3 + 1], S[1] - .15, S[1] - .04), list = []
      let moved = 0
      for (let k = i * 4; k < i * 4 + 4; k++) {
        if (!W[k]) continue
        const w = W[k] / 255
        if (ARMISH.test(names[J[k]]) || /^shoulder01/.test(names[J[k]])) { list.push([J[k], w * keep]); moved += w * (1 - keep) } else list.push([J[k], w])
      }
      if (moved < .004) continue
      const j = [], w = []; pack([...list, [chestBone, moved]], j, w)
      for (let k = 0; k < 4; k++) { J[i * 4 + k] = j[k]; W[i * 4 + k] = w[k] }
    }
    const trunk = []; {
      const out = new Uint8Array(n)
      for (let i = 0; i < n; i++) {
        const side = L.sides[P[i * 3] > 0 ? 'L' : 'R'], a = weightOf(i, b => ARMISH.test(b))
        out[i] = a > .8 || a > .2 && onArm(point(i), side) ? 1 : 0
      }
      for (let i = 0; i < F.length; i += 3) if (!out[F[i]] && !out[F[i + 1]] && !out[F[i + 2]]) trunk.push(F[i], F[i + 1], F[i + 2])
    }
    const baseF = F.length
    for (const s of 'LR') {
      const side = L.sides[s], k = s === 'L' ? 1 : -1, S = side.socketAt, axis = unit(sub(side.elbowAt, S)), long = len(sub(side.elbowAt, S))
      const cut = .36 * long, far = i => dot(sub(point(i), S), axis) - cut
      const limb = new Uint8Array(n); for (let i = 0; i < n; i++) {
        if (k * P[i * 3] <= 0) continue
        const a = weightOf(i, b => b.endsWith('.' + s) && ARMISH.test(b)), t = far(i), r = sub(point(i), S)
        if (a > .6 || a > .15 && Math.abs(t) < .06 && len(sub(r, mul(axis, dot(r, axis)))) < .075) limb[i] = 1
      }
      const made = new Map(), onCut = new Set()
      const split = (a, b) => { // where the edge a-b meets the plane, with the weights in between
        if (far(a) < 0 !== true) [a, b] = [b, a]
        const key = a + '-' + b
        if (!made.has(key)) {
          const t = far(a) / (far(a) - far(b)), list = []
          for (const [v, share] of [[a, 1 - t], [b, t]]) for (let c = v * 4; c < v * 4 + 4; c++) if (W[c]) list.push([J[c], W[c] / 255 * share])
          const at = push(mix(point(a), point(b), t), list, a); made.set(key, at); onCut.add(at)
        }
        return made.get(key)
      }
      const tris = []
      for (let i = 0; i < baseF; i += 3) {
        const t = [F[i], F[i + 1], F[i + 2]]
        if (!t.every(v => limb[v]) || t.every(v => far(v) < 0)) continue
        const poly = []
        for (let c = 0; c < 3; c++) { const a = t[c], b = t[(c + 1) % 3]; if (far(a) >= 0) poly.push(a); if (far(a) >= 0 !== far(b) >= 0) poly.push(split(a, b)) }
        for (let c = 1; c + 1 < poly.length; c++) tris.push(poly[0], poly[c], poly[c + 1])
      }
      const front = [0, 0, 1], e2 = unit(sub(front, mul(axis, dot(front, axis)))), e1 = unit(cross(e2, axis)), out = e1[0] * k < 0 ? mul(e1, -1) : e1
      const at = new Map(); for (const i of onCut) at.set(point(i).map(x => Math.round(x * 2e4)).join(), i)
      const mid = [...at.values()].reduce((a, i) => add(a, mul(point(i), 1 / at.size)), [0, 0, 0])
      const angle = i => Math.atan2(dot(sub(point(i), mid), e2), dot(sub(point(i), mid), out))
      const loop = [...at.values()].sort((a, b) => angle(a) - angle(b))
      const round = loop.map(i => { const r = sub(point(i), mid); return { i, a: dot(r, out), b: dot(r, e2), t: dot(r, axis) } })
      const radius = round.reduce((a, r) => a + Math.hypot(r.a, r.b) / round.length, 0)
      for (let pair = 1; pair < L.pairs; pair++) {
        const d = L.shift[s][pair], start = P.length / 3, to = new Map()
        const bone = b => L.copy[pair][b] ?? b
        for (const i of tris) if (!to.has(i)) { to.set(i, P.length / 3); P.push(P[i * 3] + d[0], P[i * 3 + 1] + d[1], P[i * 3 + 2] + d[2]); froms.push(froms[i]); claw[P.length / 3 - 1] = claw[i]; for (let c = 0; c < 4; c++) { J.push(W[i * 4 + c] ? bone(J[i * 4 + c]) : 0); W.push(W[i * 4 + c]) } }
        for (const i of tris) F.push(to.get(i))
        const S2 = add(S, d), wide = radius / .045
        const centre = [S2[0], S2[1] - .012, S2[2]]
        const foot = round.map(r => {
          const angle = Math.atan2(r.b, r.a)
          return onTrunk({ P, J, W, F: trunk, names, chestBone }, k, centre[1] + .058 * wide * Math.cos(angle), centre[2] + .052 * wide * Math.sin(angle), centre[1])
        })
        const helper = HELPS.map((_, h) => ix[`help${pair}-${h}.${s}`])
        const RINGS = 9, rings = []
        const own = (i, share) => [0, 1, 2, 3].map(c => [J[i * 4 + c], W[i * 4 + c] / 255 * share])
        for (let q = -1; q <= RINGS; q++) {
          const t = Math.max(0, q) / RINGS
          if (q === RINGS) { rings.push(loop.map(i => to.get(i))); continue }
          rings.push(round.map((r, n) => { // one corner of this ring
            const hit = foot[n], a = hit.p, b = add(point(r.i), d)
            let p
            if (q < 0) p = add(a, [-k * .05, (centre[1] - a[1]) * .4, -a[2] * .4]) // the open edge hides deep inside the trunk
            else {
              const root = add(a, [-k * .022, 0, 0]), c1 = add(root, [k * .06, (centre[1] - a[1]) * .12, (centre[2] - a[2]) * .12]), c2 = sub(b, mul(axis, .055 * Math.max(1, wide * .8))), u = 1 - t
              p = [0, 1, 2].map(c => u * u * u * root[c] + 3 * u * u * t * c1[c] + 3 * u * t * t * c2[c] + t * t * t * b[c])
              const swell = Math.sin(Math.PI * t) * .016 * wide * Math.max(0, r.a / (radius || 1))
              p = add(p, mul(out, swell))
            }
            const trunkW = share => hit.weights.map(([b, w]) => [b, w * share])
            const level = i => i === 0 ? trunkW : i <= HELPS.length ? share => [[helper[i - 1], share]] : share => own(to.get(r.i), share)
            const x = smooth(t, .04, .96) * (HELPS.length + 1), lo = Math.min(HELPS.length, Math.floor(x)), f = x - lo
            return push(p, [...level(lo)(1 - f), ...level(lo + 1)(f)], r.i)
          }))
        }
        const flip = !faceOut(P, rings, loop.length, mid, d)
        for (let q = 0; q + 1 < rings.length; q++) for (let n = 0; n < loop.length; n++) {
          const a = rings[q][n], b = rings[q][(n + 1) % loop.length], c = rings[q + 1][(n + 1) % loop.length], e = rings[q + 1][n]
          if (flip) F.push(a, c, b, a, e, c); else F.push(a, b, c, a, c, e)
        }
      }
    }
  }
  return { P: Float32Array.from(P), J: Uint16Array.from(J), W: Uint8Array.from(W), F: Uint32Array.from(F), from: froms, claw }
}

function fitWrist({ P, J, W, F, names }, s, wrist, fore, start) {
  const point = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]
  const e1 = unit(cross(fore, [0, 0, 1])), e2 = cross(fore, e1)
  const polar = i => { const r = sub(point(i), wrist), t = dot(r, fore), side = sub(r, mul(fore, t)); return { i, t, r: len(side), a: Math.atan2(dot(side, e2), dot(side, e1)), side } }
  const near = new Uint8Array(start), keys = new Array(start), edges = new Map()
  for (let i = 0; i < start; i++) {
    const j = i * 3
    if (Math.abs(P[j]-wrist[0]) < .121 && Math.abs(P[j+1]-wrist[1]) < .121 && Math.abs(P[j+2]-wrist[2]) < .121) near[i] = 1
  }
  const key = i => keys[i] ??= point(i).map(x => Math.round(x * 2e4)).join()
  for (let f = 0; f < F.length; f += 3) for (let c = 0; c < 3; c++) {
    const a = F[f + c], b = F[f + (c + 1) % 3]
    if (!near[a] && !near[b]) continue
    const A = key(a), B = key(b); if (A === B) continue
    const k = A < B ? A + B : B + A, e = edges.get(k); if (e) e.n++; else edges.set(k, { a, b, n: 1 })
  }
  const ring = []
  for (const e of edges.values()) if (e.n === 1) for (const i of [e.a, e.b]) {
    if (Math.hypot(...sub(point(i), wrist)) < .12 && [0, 1, 2, 3].some(c => W[i * 4 + c] && names[J[i * 4 + c]].endsWith('.' + s) && /^(wrist|lowerarm)/.test(names[J[i * 4 + c]]))) ring.push(polar(i))
  }
  if (ring.length < 6) return
  ring.sort((a, b) => a.a - b.a)
  const endAt = angle => {
    let k = ring.findIndex(r => r.a >= angle); if (k < 0) k = 0
    const b = ring[k], a = ring[(k + ring.length - 1) % ring.length], turn = x => (x + 4 * Math.PI) % (2 * Math.PI)
    const u = turn(angle - a.a) / (turn(b.a - a.a) || 1)
    return { r: a.r + (b.r - a.r) * u, t: a.t + (b.t - a.t) * u, i: u < .5 ? a.i : b.i }
  }
  const BINS = 20, level = ring.reduce((a, r) => a + r.t / ring.length, 0), wide = new Array(BINS).fill(0)
  const bin = a => Math.min(BINS - 1, Math.floor((a + Math.PI) / (2 * Math.PI) * BINS))
  const hand = []; for (let i = start; i < P.length / 3; i++) hand.push(polar(i))
  const reach = .045
  for (const h of hand) if (Math.abs(h.t - level) < .004 && h.r < .08) wide[bin(h.a)] = Math.max(wide[bin(h.a)], h.r)
  const even = wide.map((r, i) => (wide[(i + BINS - 1) % BINS] + 2 * r + wide[(i + 1) % BINS]) / 4)
  const ownAt = a => { const u = (a + Math.PI) / (2 * Math.PI) * BINS - .5 + BINS, i = Math.floor(u); return even[i % BINS] + (even[(i + 1) % BINS] - even[i % BINS]) * (u - i) }
  for (const h of hand) {
    if (h.t > level + reach || h.r > .09) continue
    const end = endAt(h.a), own = ownAt(h.a) || h.r, k = 1 - smooth(h.t, end.t + .004, end.t + reach)
    if (!k) continue
    const f = end.r / own * (.92 + .08 * smooth(h.t, end.t - .005, end.t)), i = h.i
    const p = add(add(wrist, mul(fore, h.t)), mul(h.side, 1 + (f - 1) * k))
    for (let c = 0; c < 3; c++) P[i * 3 + c] = p[c]
    const share = 1 - smooth(h.t, end.t, end.t + .02), list = []
    for (let c = 0; c < 4; c++) { if (W[i * 4 + c]) list.push([J[i * 4 + c], W[i * 4 + c] / 255 * (1 - share)]); if (W[end.i * 4 + c]) list.push([J[end.i * 4 + c], W[end.i * 4 + c] / 255 * share]) }
    const j = [], w = []; pack(list, j, w)
    for (let c = 0; c < 4; c++) { J[i * 4 + c] = j[c]; W[i * 4 + c] = w[c] }
  }
}

function faceOut(P, rings, count, mid, d) {
  const q = rings.length - 3, at = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]
  const centre = rings[q].reduce((a, i) => add(a, mul(at(i), 1 / count)), [0, 0, 0])
  let sum = 0
  for (let n = 0; n < count; n++) {
    const a = at(rings[q][n]), b = at(rings[q][(n + 1) % count]), c = at(rings[q + 1][n])
    sum += dot(cross(sub(b, a), sub(c, a)), sub(a, centre))
  }
  return sum > 0
}

function onTrunk({ P, J, W, F, names, chestBone }, k, y, z, towards) {
  const hit = (y, z) => {
    let best = null
    for (let i = 0; i < F.length; i += 3) {
      const a = F[i] * 3, b = F[i + 1] * 3, c = F[i + 2] * 3
      const y0 = P[a + 1], y1 = P[b + 1], y2 = P[c + 1], z0 = P[a + 2], z1 = P[b + 2], z2 = P[c + 2]
      const den = (y1 - y0) * (z2 - z0) - (y2 - y0) * (z1 - z0); if (Math.abs(den) < 1e-12) continue
      const u = ((y - y0) * (z2 - z0) - (y2 - y0) * (z - z0)) / den, v = ((y1 - y0) * (z - z0) - (y - y0) * (z1 - z0)) / den
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue
      const x = P[a] + u * (P[b] - P[a]) + v * (P[c] - P[a])
      if (k * x > 0 && (!best || k * x > k * best.p[0])) best = { p: [x, y, z], corners: [[F[i], 1 - u - v], [F[i + 1], u], [F[i + 2], v]] }
    }
    return best
  }
  let got = null
  for (let t = 0; t <= 1 && !got; t += .1) got = hit(y + (towards - y) * t, z * (1 - .8 * t))
  if (!got) { // nothing that way: the nearest corner of the trunk
    let best = 9
    for (const i of F) { const d = Math.hypot(P[i * 3 + 1] - y, P[i * 3 + 2] - z); if (k * P[i * 3] > .03 && d < best) { best = d; got = { p: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], corners: [[i, 1]] } } }
  }
  const weights = []
  for (const [i, share] of got.corners) for (let c = 0; c < 4; c++) if (W[i * 4 + c] && !ARMISH.test(names[J[i * 4 + c]])) weights.push([J[i * 4 + c], W[i * 4 + c] / 255 * share])
  const all = weights.reduce((a, x) => a + x[1], 0)
  return { p: got.p, weights: all > .02 ? weights.map(([b, w]) => [b, w / all]) : [[chestBone, 1]] }
}

Object.assign(exports, { ARM_BONES, ARM_PIECES, BACK, DROP, HELPS, IN, fingerBone, fingerBones, fingerList, growSkin, handPlan, palmPoint, room, thumbPoint, turned })
}
__m['made-parts.js'] = exports => {

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = a => Math.sqrt(dot(a, a)), unit = a => mul(a, 1 / (len(a) || 1))

const HORNS = ['none', 'straight', 'curled', 'antlers']

function smoothed(points, steps) {
  const at = i => points[Math.max(0, Math.min(points.length - 1, i))], out = []
  for (let i = 0; i + 1 < points.length; i++) for (let s = 0; s < steps; s++) {
    const t = s / steps, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    out.push([0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)))
  }
  out.push(points.at(-1))
  return out
}

function tube(path, radius, sides = 10, { flat = 1, ridges = 0 } = {}) {
  const P = [], F = [], n = path.length
  let side = null
  for (let i = 0; i < n; i++) {
    const t = unit(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)]))
    side = unit(side ? sub(side, mul(t, dot(side, t))) : cross(t, Math.abs(t[2]) < .9 ? [0, 0, 1] : [1, 0, 0]))
    const other = cross(t, side), r = radius(i / (n - 1)) * (ridges && i % 2 ? 1 - ridges : 1)
    for (let j = 0; j < sides; j++) {
      const a = j / sides * 2 * Math.PI
      P.push(...add(path[i], add(mul(side, Math.cos(a) * r), mul(other, Math.sin(a) * r * flat))))
    }
  }
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides
    F.push(a, b, a + sides, b, b + sides, a + sides)
  }
  const first = P.length / 3; P.push(...path[0]); P.push(...path[n - 1])
  for (let j = 0; j < sides; j++) F.push(first, (j + 1) % sides, j, first + 1, (n - 1) * sides + j, (n - 1) * sides + (j + 1) % sides)
  return { P, F }
}

function joined(list) {
  const P = [], F = []
  for (const m of list) { const k = P.length / 3; for (const x of m.P) P.push(x); for (const i of m.F) F.push(i + k) }
  return { P, F }
}
const mirrored = m => ({ P: m.P.map((x, i) => i % 3 ? x : -x), F: m.F.map((v, i) => i % 3 === 1 ? m.F[i + 1] : i % 3 === 2 ? m.F[i - 1] : v) })

function leftHorn(kind, spread) {
  const s = spread, out = p => [p[0] * s + Math.max(0, p[1]) * (s - 1) * .35, p[1], p[2]]
  if (kind === 'straight') {
    const path = smoothed([[-.004, -.022, 0], [.008, .03, -.004], [.036, .11, -.026], [.062, .2, -.072], [.076, .27, -.128]].map(out), 6)
    return tube(path, t => .021 * (1 - t) ** .8 + .0012, 12)
  }
  if (kind === 'curled') { // a ram's spiral: up and back, down behind the ear, forward beside the jaw
    const pts = [[-.006, -.022, 0]]
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, a = t * 1.62 * Math.PI, r = .092 * (1 - .38 * t)
      pts.push([.012 + (.03 + .085 * t) * s, -.066 + r * Math.cos(a) + .072 - .012 * t, -r * Math.sin(a) * 1.05 - .004])
    }
    return tube(smoothed(pts, 4), t => .031 * (1 - t) ** .65 + .003, 12, { flat: .82, ridges: .1 })
  }
  const beam = smoothed([[-.003, -.02, 0], [.014, .05, -.012], [.07, .13, -.055], [.14, .21, -.045], [.17, .3, .005], [.15, .37, .05]].map(out), 6)
  const along = t => beam[Math.round(t * (beam.length - 1))]
  const tine = (t, d, long, r) => {
    const a = along(t), b = add(a, mul(unit(d), long)), mid = add(add(a, mul(sub(b, a), .5)), [0, long * .08, 0])
    return tube(smoothed([a, mid, b], 5), u => r * (1 - u) ** .85 + .001, 8)
  }
  return joined([tube(beam, t => .016 * (1 - t) ** .6 + .0018, 10),
    tine(.14, [.1, .35, 1], .11, .0095), tine(.42, [.2 * s, .9, .55], .12, .0095), tine(.64, [.3 * s, 1, -.15], .13, .0085), tine(.82, [-.35, .8, .45], .09, .007),
    tube([[-.003, -.012, 0], [.002, .006, -.001]], () => .024, 12)])
}

function horns(kind, size = 1, spread = 1) {
  if (kind === 'none') return []
  const L = leftHorn(kind, spread), grown = m => ({ P: m.P.map(x => x * size), F: m.F })
  const left = grown(L)
  return [left, mirrored(left)]
}

function claw(tip, dir, down, long, radius) {
  const d = unit(dir), side = unit(sub(down, mul(d, dot(down, d))))
  const path = [-.25, 0, .25, .5, .75, 1].map(t => add(tip, add(mul(d, long * (t < 0 ? t * .5 : t)), mul(side, long * .55 * Math.max(0, t) ** 2))))
  return tube(path, t => radius * Math.max(0, 1 - Math.max(0, t - .2) / .8) ** .8 + .0004, 8, { flat: .7 })
}

function hoof(box, { lo, hi } = box) {
  const cx = (lo[0] + hi[0]) / 2, w = (hi[0] - lo[0]) / 2 + .006, floor = lo[1], tall = Math.max(.07, (hi[1] - lo[1]) * 1.35), back = lo[2] - .012, front = hi[2] + .012
  const half = k => {
    const sides = 22, rows = [[0, 1], [.16, 1], [.36, .95], [.58, .86], [.77, .74], [.91, .6], [1, .4]], P = [], F = [] // height share, size share
    for (const [h, s] of rows) for (let j = 0; j < sides; j++) {
      const a = j / sides * 2 * Math.PI, c = Math.cos(a), sn = Math.sin(a)
      const zc = (back + front) / 2 - h * (front - back) * .2, depth = (front - back) / 2 * s
      const x = c * k > 0 ? Math.abs(c) ** .7 * w * .5 * s * k : Math.abs(c) ** .35 * w * .42 * s * -k
      const z = zc + sn * depth * (sn > 0 ? 1 - .28 * Math.abs(c) : 1)
      P.push(cx + k * w * .5 + x, floor + h * tall * (sn > 0 ? 1 - .35 * sn : 1), z)
    }
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < sides; j++) {
      const a = i * sides + j, b = i * sides + (j + 1) % sides
      F.push(a, a + sides, b, b, a + sides, b + sides)
    }
    for (let j = 1; j + 1 < sides; j++) { F.push(0, j, j + 1); const t = (rows.length - 1) * sides; F.push(t, t + j + 1, t + j) }
    return { P, F }
  }
  return joined([half(1), half(-1)])
}

function volume(m) {
  let v = 0
  for (let i = 0; i < m.F.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => m.P.slice(m.F[i + k] * 3, m.F[i + k] * 3 + 3))
    v += dot(a, cross(b, c)) / 6
  }
  return Math.abs(v)
}

Object.assign(exports, { HORNS, claw, hoof, horns, joined, tube, volume })
}
__m['animal.js'] = exports => {
const { horns, claw, hoof, volume, tube } = __req('made-parts.js')
const { handPlan } = __req('limbs.js')

const HEADS = ['human', 'deer', 'mandrill', 'baboon', 'gorilla', 'mammoth', 'triceratops']

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], len = a => Math.hypot(a[0], a[1], a[2])
const tip = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c] }

const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer }
const cache = new WeakMap()
function unpacked(o) {
  let got = cache.get(o); if (got) return got
  const q = new Uint16Array(bytes(o.p)), P = new Array(q.length)
  for (let i = 0; i < q.length; i++) P[i] = o.lo[i % 3] + q[i] / 65535 * o.size[i % 3]
  got = { P, F: Array.from(new Uint16Array(bytes(o.f))) }
  cache.set(o, got); return got
}

const CONDYLE = { deer: [0, -.01, .067] }

const ease = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
function bullHead(p) {
  const [x, y, z] = mul(p, 1000), a = Math.abs(x)
  const snout = ease(151 + 25 * ease(-78, -123, y), 237, z), front = ease(201, 278, z)
  const nose = ease(-156, -138, y), chin = 1 - nose
  const width = 1 + .71 * snout + .34 * front + .24 * ease(240, 268, z) * nose
  const bridge = 11 * snout + 6 * front
  const ear = 5.5 * Math.log1p(Math.exp((a - 68) / 5.5)) * ease(92, 60, z)
  return [.001 * (x * width + Math.sign(x) * .25 * ear),
    .001 * (y + bridge - 1.5 * ear), .001 * (z + front * (14 * nose - 13 * chin))]
}

function animalHead(data, q, at, id) {
  const kind = q.head.kind
  if (kind === 'human') return null
  const part = data.animals?.[kind]
  if (!part) throw Error('no animal part ' + kind)
  const h = q.head, j = q.jaw, k = [h.size * h.wide, h.size * h.tall, h.size * h.deep]
  const bull = kind === 'deer' && id === 'minotaur'
  const scale = p => [at[0] + p[0] * k[0], at[1] + p[1] * k[1], at[2] + p[2] * k[2]]
  const map = bull ? p => scale(bullHead(p)) : scale
  const hinge = part.hinge, axis = map(hinge), open = j.open * Math.PI / 180, g = [j.size * j.wide, j.size, j.size * j.long]
  const jawMap = p => { const x = scale((bull ? bullHead(p) : p).map((v, c) => hinge[c] + (v - hinge[c]) * g[c])); return open ? add(axis, tip(sub(x, axis), open)) : x }
  const e = part.eyes
  return { kind, map, jawMap, axis: CONDYLE[kind] ? jawMap(CONDYLE[kind]) : axis, skull: unpacked(part.skull), jaw: unpacked(part.jaw),
    eyes: { at: map(e.at), r: e.r * h.size * Math.sqrt(h.wide * h.tall), yaw: e.yaw * Math.PI / 180 }, horn: map(bull ? [.034, .043, .085] : part.horn) }
}

function bullHorns(size, spread) {
  return [1, -1].map(side => {
    const path = Array.from({ length: 37 }, (_, i) => {
      const t = i / 36, u = 1 - t, a = 3 * t * u * u, b = 3 * t * t * u, c = t * t * t
      return mul([side * spread * (.19 * a + .28 * b + .183 * c),
        .021 * a + .008 * b + .164 * c, -.032 * a + .006 * b + .072 * c], size)
    })
    return tube(path, t => size * (.001 + .036 * (1 - t) ** .91) *
      (1 - .042 * (1 - t) * Math.sin(t * 89)), 12, { flat: .94 })
  })
}

function placedHorns(q, root, seed = 0, id) {
  const bull = id === 'minotaur' && q.head.kind === 'deer' && q.horns.kind === 'straight'
  const size = q.horns.size * q.head.size
  const grown = bull ? bullHorns(size, q.horns.spread) : horns(q.horns.kind, size, q.horns.spread)
  if (seed && !bull) for (const m of grown) {
    const rnd = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296)
    const tilt = (rnd()-.5)*.55, sweep = .26+rnd()*.5, wave = rnd()*6.28
    for (let i=0;i<m.P.length;i+=3) {
      const h = Math.max(0,m.P[i+1]-.016)
      m.P[i] += h*(tilt+.065*Math.sin(h*27+wave))
      m.P[i+2] -= h*(sweep+.072*Math.sin(h*31+wave))
    }
  }
  return grown.map((m, i) => ({ P: m.P.map((x, k) => x + (k % 3 === 0 && i ? -root[0] : root[k % 3])), F: m.F }))
}

const clawOn = t => claw(t.tip, sub(t.tip, t.from), t.down, t.long, t.radius)
function palm(data, s) { const n = handPlan(data, 5, s).normal; return s === 'L' ? n : mul(n, -1) }


function tailPlan(q, root) {
  const { length, thick } = q.tail, n = Math.round(5 + length * 8), step = length * .38 / n
  const width = Array.from({ length: n }, (_, i) => (.62 - .46 * i / Math.max(1, n - 1)) * thick)
  return { root, step, radius: width.map(w => w * .033), width, at: width.map((w, i) => [root[0], root[1] - (i + .5) * step, root[2]]) }
}

Object.assign(exports, { HEADS, animalHead, clawOn, hoof, palm, placedHorns, tailPlan, volume })
}
__m['hoof-foot.js'] = exports => {
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }

function hoofFoot(ankle, floor) {
  const f = p => {
    if (Math.abs(p[0] - ankle[0]) > .12 || p[1] > ankle[1] + .035) return p
    const m = smooth(ankle[1] + .035 - p[1], 0, .05), dz = p[2] - ankle[2]
    const lift = .045 * smooth(.05 - dz, 0, .085) * clamp((ankle[1] - p[1]) / (ankle[1] - floor), 0, 1)
    return [p[0] + m * (ankle[0] + (p[0] - ankle[0]) * .62 - p[0]), p[1] + lift, p[2] + m * (dz * (dz > 0 ? .5 : .6) - dz)]
  }
  f.box = { lo: [ankle[0] - .025, floor, ankle[2] + .012], hi: [ankle[0] + .025, floor + .05, ankle[2] + .098] }
  return f
}

Object.assign(exports, { hoofFoot })
}
__m['make.js'] = exports => {
const spineStd = __req('spine.js')
const { EYE_SCHEMA, randomEyes } = __req('eyes.js')
const { hoofFoot } = __req('hoof-foot.js')
const { HEADS, animalHead, placedHorns, clawOn, palm, hoof, tailPlan } = __req('animal.js')
const { HORNS } = __req('made-parts.js')
const { room, DROP, IN, BACK, ARM_BONES, ARM_PIECES, HELPS, handPlan, turned, fingerBones, fingerBone, palmPoint, thumbPoint } = __req('limbs.js')

const FORMAT = 'karada-monster/1'

const R = (lo, hi, def = 1) => ({ lo, hi, def })
const N = (lo, hi, def) => ({ lo, hi, def, int: true })
const LR = (lo, hi) => ({ lo, hi, def: 1, sides: true })
const LIMB = { length: LR(.3, 3), thick: LR(.3, 3) }
const SCHEMA = {
  eyes: EYE_SCHEMA,
  head: { kind: { list: HEADS, def: 'human' }, size: R(.3, 4), tall: R(.5, 2.5), wide: R(.5, 2.5), deep: R(.5, 2.5) },
  horns: { kind: { list: HORNS, def: 'none' }, size: R(.4, 2.5), spread: R(.5, 2) },
  tail: { length: R(0, 3, 0), thick: R(.5, 2.5) },
  hands: { kind: { list: ['human', 'claws'], def: 'human' } },
  feet: { kind: { list: ['human', 'claws', 'hoof'], def: 'human' } },
  jaw: { size: R(.4, 3), long: R(.4, 3), wide: R(.4, 3), open: R(0, 60, 0) },
  cervical: { count: N(1, 30, 7), length: R(.5, 3) },
  clavicle: { length: LR(.3, 3) },
  ribs: { pairs: N(0, 24, 12), mode: { list: ['long', 'pack'], def: 'long' }, width: R(.5, 2), depth: R(.5, 2) },
  lumbar: { count: N(1, 15, 5), length: R(.5, 3) },
  upperArm: LIMB, forearm: LIMB, thigh: LIMB, shank: LIMB,
  hand: { size: R(.3, 4) }, foot: { size: R(.3, 4) }, fingers: { length: R(.3, 4), count: N(2, 8, 5) },
  pelvis: { width: R(.5, 2) },
  arms: { pairs: N(1, 3, 1) },
  thick: { skullBase: R(1, 6), cervical: R(1, 6), thoracic: R(1, 6), lumbar: R(1, 6), ribs: R(1, 6), pelvis: R(1, 6),
    clavicle: LR(1, 6), scapula: LR(1, 6), humerus: LR(1, 6), forearm: LR(1, 6), femur: LR(1, 6), shank: LR(1, 6), hand: LR(1, 6), foot: LR(1, 6) },
  skin: { trunk: R(1, 6), neck: R(1, 6), upperArm: LR(1, 6), forearm: LR(1, 6), thigh: LR(1, 6), shank: LR(1, 6) }
}

function withSupport(recipe, sizes) {
  const q = parseRecipe(recipe), c = x => Math.min(6, Math.max(1, x))
  const pair = v => typeof v === 'number' ? { L: c(v), R: c(v) } : { L: c(v.L), R: c(v.R) }
  const thick = {}; for (const [k, s] of Object.entries(SCHEMA.thick)) { const v = k === 'pelvis' ? sizes.pelvis?.size : sizes[k]; if (v !== undefined) thick[k] = s.sides ? pair(v) : c(typeof v === 'number' ? v : Math.max(v.L, v.R)) }
  const skin = {}; for (const [k, s] of Object.entries(SCHEMA.skin)) if (sizes.skin?.[k] !== undefined) skin[k] = s.sides ? pair(sizes.skin[k]) : c(sizes.skin[k])
  const out = { ...recipe, format: FORMAT, thick, skin }
  if (sizes.pelvis?.width > 1) out.pelvis = { width: Math.min(2, q.pelvis.width * sizes.pelvis.width) }
  if (sizes.footLength > 1) out.foot = { size: Math.min(4, q.foot.size * sizes.footLength) }
  return out
}

function parseRecipe(o = {}) {
  if (o === null || typeof o !== 'object' || Array.isArray(o)) throw Error('recipe must be an object')
  if (o.format !== undefined && o.format !== FORMAT) throw Error('unknown recipe format ' + o.format)
  for (const k in o) if (k !== 'format' && !(k in SCHEMA)) throw Error('unknown part ' + k)
  const num = (x, s, at) => {
    if (typeof x !== 'number' || !Number.isFinite(x) || x < s.lo || x > s.hi || s.int && !Number.isInteger(x)) throw Error(`bad value ${at}: ${x} (${s.lo}..${s.hi})`)
    return x
  }
  const out = {}
  for (const [part, knobs] of Object.entries(SCHEMA)) {
    const got = o[part] ?? {}
    if (typeof got !== 'object') throw Error('bad part ' + part)
    for (const k in got) if (!(k in knobs)) throw Error(`unknown knob ${part}.${k}`)
    out[part] = {}
    for (const [k, s] of Object.entries(knobs)) {
      const x = got[k], at = `${part}.${k}`
      if (s.list) { if (x !== undefined && !s.list.includes(x)) throw Error('bad value ' + at); out[part][k] = x ?? s.def }
      else if (s.sides) {
        if (x !== null && typeof x === 'object') for (const c in x) if (c !== 'L' && c !== 'R') throw Error('unknown side ' + at + '.' + c)
        const side = c => x === undefined ? s.def : typeof x === 'object' ? x[c] === undefined ? s.def : num(x[c], s, at) : num(x, s, at)
        out[part][k] = { L: side('L'), R: side('R') }
      } else out[part][k] = x === undefined ? s.def : num(x, s, at)
    }
  }
  return out
}

const SAMPLES = [
  { id: 'big-head', name: '大頭', recipe: { format: FORMAT, head: { size: 2.6, tall: 1.35 } } },
  { id: 'long-neck', name: '長首', recipe: { format: FORMAT, cervical: { count: 18, length: 1.15 } } },
  { id: 'wide-shoulder', name: '広い肩', recipe: { format: FORMAT, clavicle: { length: 2.1 }, ribs: { width: 1.35 }, upperArm: { thick: 1.5 }, forearm: { thick: 1.4 } } },
  { id: 'long-trunk', name: '長い胴', recipe: { format: FORMAT, ribs: { pairs: 19 }, lumbar: { count: 8 } } },
  { id: 'big-jaw', name: '大あご', recipe: { format: FORMAT, jaw: { size: 1.7, long: 1.25, wide: 1.1, open: 8 } } },
  { id: 'six-arms', name: '六本腕', recipe: { format: FORMAT, arms: { pairs: 3 } } },
  { id: 'long-limbs', name: '長い手足', recipe: { format: FORMAT, upperArm: { length: 1.6 }, forearm: { length: 1.7 }, thigh: { length: 1.4 }, shank: { length: 1.5 }, hand: { size: 1.3 }, fingers: { length: 1.6 } } },
  { id: 'deer-neck', name: 'シカの頭と長い首', recipe: { format: FORMAT, head: { kind: 'deer' }, horns: { kind: 'antlers' }, cervical: { count: 12 }, feet: { kind: 'hoof' } } },
  { id: 'gorilla-horns', name: 'ゴリラの頭と巻き角', recipe: { format: FORMAT, head: { kind: 'gorilla' }, horns: { kind: 'curled' }, hands: { kind: 'claws' }, clavicle: { length: 1.4 }, upperArm: { length: 1.2, thick: 1.4 }, forearm: { length: 1.3, thick: 1.4 } } },
  { id: 'mammoth-tail', name: 'マンモスの頭としっぽ', recipe: { format: FORMAT, head: { kind: 'mammoth' }, tail: { length: 1.6, thick: 1.4 }, ribs: { width: 1.2 } } }
]

function randomRecipe(seed) {
  let a = (seed >>> 0) + 0x6d2b79f5
  const rnd = () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const two = x => Math.round(x * 100) / 100, pick = (lo, hi) => two(lo + (hi - lo) * rnd()), int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1))
  const either = (a, b) => rnd() < .5 ? a() : b()
  const pool = [
    r => { r.head = { size: either(() => pick(1.6, 3), () => pick(.55, .75)) } },
    r => { r.head = { ...r.head, tall: pick(1.3, 2), wide: pick(.8, 1.4), deep: pick(.8, 1.4) } },
    r => { r.jaw = { size: pick(1.3, 2), long: pick(.8, 1.6), wide: pick(.8, 1.3), open: int(0, 25) } },
    r => { r.cervical = { count: either(() => int(11, 24), () => int(2, 4)), length: pick(.9, 1.4) } },
    r => { r.clavicle = { length: either(() => pick(1.5, 2.5), () => pick(.5, .7)) } },
    r => { r.ribs = { ...r.ribs, pairs: either(() => int(16, 24), () => int(3, 7)), mode: rnd() < .7 ? 'long' : 'pack' } },
    r => { r.ribs = { ...r.ribs, width: pick(1.2, 1.7), depth: pick(1.1, 1.5) } },
    r => { r.lumbar = { count: either(() => int(8, 12), () => int(2, 3)), length: pick(.8, 1.3) } },
    r => { const k = { length: either(() => pick(1.4, 2.2), () => pick(.6, .75)) }; r.upperArm = { ...r.upperArm, ...k }; r.forearm = { ...r.forearm, ...k } },
    r => { const k = { length: either(() => pick(1.3, 1.8), () => pick(.6, .75)) }; r.thigh = { ...r.thigh, ...k }; r.shank = { ...r.shank, ...k } },
    r => { const g = pick(1.4, 2); for (const p of ['upperArm', 'forearm']) r[p] = { ...r[p], thick: g } },
    r => { r.hand = { size: pick(1.5, 2.5) }; r.fingers = { length: pick(.8, 2) } },
    r => { r.foot = { size: pick(1.5, 2.3) } },
    r => { r.pelvis = { width: either(() => pick(1.3, 1.7), () => pick(.65, .8)) } }
  ]
  const out = { format: FORMAT }, n = int(2, 4), left = [...pool]
  for (let i = 0; i < n; i++) left.splice(int(0, left.length - 1), 1)[0](out)
  randomEyes(out, rnd)
  if (seed >= 10000) {
    if (rnd() < .3) out.arms = { pairs: int(2, 3) }
    if (rnd() < .3) out.fingers = { ...out.fingers, count: either(() => int(6, 8), () => int(2, 4)) }
  }
  if (seed >= 100000) {
    if (rnd() < .6) {
      out.head = { ...out.head, kind: HEADS[int(1, HEADS.length - 1)] }
      if (out.head.size > 1.4) out.head.size = pick(1, 1.4)
    }
    if (rnd() < .35) out.horns = { kind: HORNS[int(1, 3)], size: pick(.8, 1.6), spread: pick(.8, 1.4) }
    if (rnd() < .4) out.tail = { length: pick(.6, 2.6), thick: pick(.8, 1.6) }
    if (rnd() < .25) out.hands = { kind: 'claws' }
    if (rnd() < .25) out.feet = { kind: rnd() < .5 ? 'claws' : 'hoof' }
  }
  return out
}

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])
const unit = a => mul(a, 1 / (len(a) || 1)), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const ramp = (x, a, b) => { if (x <= a) return 0; if (x >= b) return (b - a) / 2 + (x - b); const t = (x - a) / (b - a); return (b - a) * (t * t * t - t * t * t * t / 2) }
const tip = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c] }
const mirrorX = p => [-p[0], p[1], p[2]]
function along(nodes, x) {
  if (x <= nodes[0][0]) return nodes[0]
  for (let i = 1; i < nodes.length; i++) if (x <= nodes[i][0]) { const a = nodes[i - 1], b = nodes[i], t = (x - a[0]) / (b[0] - a[0] || 1), o = new Array(a.length); for (let k = 0; k < a.length; k++) o[k] = a[k] + (b[k] - a[k]) * t; return o }
  return nodes.at(-1)
}

const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer }
function unpack(o) {
  const q = new Uint16Array(bytes(o.p)), P = new Float64Array(q.length)
  for (let i = 0; i < q.length; i++) P[i] = o.lo[i % 3] + q[i] / 65535 * o.size[i % 3]
  const F = o.count < 65536 ? new Uint16Array(bytes(o.f)) : new Uint32Array(bytes(o.f))
  return { n: q.length / 3, P, J: new Uint8Array(bytes(o.j)), W: new Uint8Array(bytes(o.w)), F }
}
const HELPERS = ['midarm.', 'midleg.', 'bladebone.', 'collarbone.', 'armbone.', 'ulnabone.', 'radiusbone.', 'thighbone.', 'kneecap.']
const FOOT = ['heel', 'nav', 'cub', 'ray1', 'ray2', 'ray3', 'ray4', 'ray5', 'tip1', 'tip2', 'tip3', 'tip4', 'tip5']
function boneNames(data, spineNames, rig) {
  const out = data.bones.map(b => b.name)
  for (const s of 'LR') for (const n of HELPERS) out.push(n + s)
  for (const n of spineNames) if (n !== 'skull') out.push('v.' + n)
  if (rig.foot) for (const s of 'LR') for (const n of FOOT) out.push(n + '.' + s)
  return out
}
function welded(P) {
  const seen = new Map(), id = new Int32Array(P.length / 3)
  for (let i = 0; i < id.length; i++) { const k = Math.round(P[i * 3] * 2e4) + ',' + Math.round(P[i * 3 + 1] * 2e4) + ',' + Math.round(P[i * 3 + 2] * 2e4); if (!seen.has(k)) seen.set(k, seen.size); id[i] = seen.get(k) }
  return { id, n: seen.size }
}
function normals(P, F) {
  const { id, n } = welded(P), sum = new Float64Array(n * 3), out = new Float64Array(P.length)
  for (let i = 0; i < F.length; i += 3) {
    const [a, b, c] = [F[i], F[i + 1], F[i + 2]].map(k => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]), u = sub(b, a), v = sub(c, a)
    const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    for (const k of [F[i], F[i + 1], F[i + 2]]) for (let d = 0; d < 3; d++) sum[id[k] * 3 + d] += m[d]
  }
  for (let i = 0; i < id.length; i++) { const v = unit([sum[id[i] * 3], sum[id[i] * 3 + 1], sum[id[i] * 3 + 2]]); out.set(v, i * 3) }
  return out
}

const LUMBARS = ['L5', 'L4', 'L3', 'L2', 'L1'], THORAX = ['T12', 'T11', 'T10', 'T9', 'T8', 'T7', 'T6', 'T5', 'T4', 'T3', 'T2', 'T1'], CERV = ['C7', 'C6', 'C5', 'C4', 'C3'] // all from below
const OLD = [...LUMBARS, ...THORAX, ...CERV, 'C2', 'C1', 'skull']

const cache = new WeakMap()
function study(data, bones, rig) {
  let got = cache.get(bones); if (got) return got
  const B = unpack(bones), names = boneNames(data, Object.keys(rig.spine), rig), { id, n } = welded(B.P)
  const up = new Int32Array(n).map((_, i) => i), find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a }
  for (let i = 0; i < B.F.length; i += 3) { const a = find(id[B.F[i]]); up[find(id[B.F[i + 1]])] = a; up[find(id[B.F[i + 2]])] = find(a) }
  const groups = new Map()
  for (let i = 0; i < B.n; i++) { const k = find(id[i]); (groups.get(k) ?? groups.set(k, { v: [], f: [] }).get(k)).v.push(i) }
  for (let i = 0; i < B.F.length; i += 3) groups.get(find(id[B.F[i]])).f.push(B.F[i], B.F[i + 1], B.F[i + 2])
  const pieces = [...groups.values()]
  const P = i => [B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]]
  for (const p of pieces) {
    const w = {}, lo = [9, 9, 9], hi = [-9, -9, -9], mid = [0, 0, 0]
    for (const i of p.v) { for (let k = 0; k < 4; k++) if (B.W[i * 4 + k]) w[names[B.J[i * 4 + k]]] = (w[names[B.J[i * 4 + k]]] ?? 0) + B.W[i * 4 + k]; for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], B.P[i * 3 + c]); hi[c] = Math.max(hi[c], B.P[i * 3 + c]); mid[c] += B.P[i * 3 + c] / p.v.length } }
    Object.assign(p, { lo, hi, mid, has: Object.keys(w), own: Object.entries(w).sort((a, b) => b[1] - a[1])[0][0] })
    p.side = /\.[LR]$/.test(p.own) ? p.own.at(-1) : p.mid[0] < 0 ? 'R' : 'L'
  }
  const ribs = pieces.filter(p => /^(v\.T|spine01)/.test(p.own) && p.v.length > 250 && Math.abs(p.mid[0]) > .02 && p.hi[0] - p.lo[0] > .04)
  if (ribs.length !== 24) throw Error('expected 24 ribs, found ' + ribs.length)
  for (const s of 'LR') ribs.filter(p => p.side === s).sort((a, b) => b.hi[1] - a.hi[1]).forEach((p, i) => { p.kind = 'rib'; p.rib = i + 1; p.level = 'T' + (i + 1) })
  const head = pieces.filter(p => p.own === 'head').sort((a, b) => b.v.length - a.v.length)
  const skull = head[0], jaw = head[1]; skull.kind = 'skull'; jaw.kind = 'jaw'
  const teeth = head.slice(2), bite = teeth.reduce((a, p) => a + p.mid[1], 0) / teeth.length
  for (const p of teeth) p.kind = p.mid[1] < bite ? 'lowtooth' : 'uptooth'
  for (const p of pieces) if (!p.kind) {
    const v = /^v\.(.*)$/.exec(p.own)
    if (v) {
      const levels = p.has.filter(x => x.startsWith('v.')).map(x => x.slice(2))
      p.level = levels.sort((a, b) => OLD.indexOf(b) - OLD.indexOf(a))[0]; p.kind = p.v.length < 200 ? 'facet' : 'vertebra'
    } else if (p.own === 'spine01') p.kind = 'sternum'
    else if (p.own === 'root') p.kind = 'pelvis'
    else p.kind = p.own.replace(/\.[LR]$/, '').replace(/^(finger)(\d)-(\d)$/, 'finger')
  }
  for (const s of 'LR') pieces.filter(p => p.kind === 'lowerleg01' && p.side === s).sort((a, b) => b.v.length - a.v.length).forEach((p, i) => { p.kind = i ? 'fibula' : 'tibia' })
  got = { B, names, pieces, bite, nrm: normals(B.P, B.F), ribs }
  got.contact = {}
  for (const s of 'LR') for (const [name, a, b] of [['wrist', ['radiusbone'], ['wrist']], ['ankle', ['tibia'], ['foot']]]) {
    const pts = kinds => pieces.filter(p => kinds.includes(p.kind) && p.side === s).flatMap(p => p.v)
    let best = 9; for (const i of pts(a)) for (const j of pts(b)) { const x = P(i), y = P(j), d = len(sub(x, y)); if (d < best) { best = d; got.contact[name + s] = mul(add(x, y), .5) } }
  }
  for (const r of ribs) {
    const body = pieces.filter(p => p.kind === 'vertebra' && p.level === r.level).flatMap(p => p.v), d = r.v.map(i => Math.min(...body.map(j => len(sub(P(i), P(j))))))
    const low = Math.min(...d), touching = r.v.filter((i, k) => d[k] <= low + .0002), mid = touching.reduce((a, i) => add(a, mul(P(i), 1 / touching.length)), [0, 0, 0])
    r.headIndex = touching.reduce((a, i) => len(sub(P(i), mid)) < len(sub(P(a), mid)) ? i : a, touching[0]); r.headAt = P(r.headIndex)
  }
  const zs = jaw.v.map(i => B.P[i * 3 + 2]), zmid = (Math.min(...zs) + Math.max(...zs)) / 2
  got.condyle = Object.fromEntries([...'LR'].map(s => {
    const side = jaw.v.filter(i => B.P[i * 3] * (s === 'L' ? 1 : -1) > .02 && B.P[i * 3 + 2] < zmid), top = Math.max(...side.map(i => B.P[i * 3 + 1])), v = side.filter(i => B.P[i * 3 + 1] > top - .006)
    return [s, { v, at: v.reduce((a, i) => add(a, mul(P(i), 1 / v.length)), [0, 0, 0]) }]
  }))
  got.width = {}; for (const p of pieces) if (p.kind === 'vertebra') got.width[p.level] = p.hi[0] - p.lo[0]
  got.ribWidth = {}; for (const p of ribs) got.ribWidth[p.rib] = Math.max(got.ribWidth[p.rib] ?? 0, Math.max(Math.abs(p.lo[0]), Math.abs(p.hi[0])))
  cache.set(bones, got); return got
}

function region(old, count) {
  const K = old.length, out = []
  if (count <= K) for (let j = 0; j < count; j++) out.push({ src: old[K - count + j], s: K - count + j })
  else for (let j = 0; j < count; j++) { const s = j * (K - 1) / (count - 1); out.push({ src: old[Math.round(s)], s }) }
  const n = {}; for (const v of out) { n[v.src] = (n[v.src] ?? -1) + 1; v.name = n[v.src] ? v.src + '.' + n[v.src] : v.src }
  return out
}
function blend(old, s, src, size) {
  const i = old.indexOf(src), f = s - i, other = old[i + Math.sign(f)]
  return other && size[other] ? lerp(1, size[other] / size[src], Math.abs(f)) : 1
}

function column(P, q, st, stretch = 1) {
  const lum = region(LUMBARS, q.lumbar.count), pairs = Math.max(12, q.ribs.pairs), tho = region(THORAX, pairs)
  const low = region(CERV, Math.max(0, q.cervical.count - 2)), top = ['C2', 'C1'].slice(2 - Math.min(2, q.cervical.count)).map(n => ({ src: n, name: n }))
  const rise = n => sub(P[OLD[OLD.indexOf(n) + 1]], P[n]), pack = q.ribs.mode === 'pack' && pairs > 12
  const height = list => list.reduce((a, v) => a + len(rise(v)), 0)
  const squeeze = pack ? height(THORAX) / height(tho.map(v => v.src)) : 1
  const curve = (old, list, factor) => {
    const all = height(old); let at = 0
    const nodes = old.map(n => { const r = rise(n), l = len(r), node = [(at + l / 2) / all, Math.atan2(r[2], r[1])]; at += l; return node })
    const total = list.reduce((a, v) => a + len(rise(v.src)), 0); at = 0
    const plain = list.length === old.length && list.every((v, i) => v.src === old[i])
    for (const v of list) {
      const r = rise(v.src), l = len(r); v.h = factor; v.angle = plain ? 0 : along(nodes, (at + l / 2) / total)[1] - Math.atan2(r[2], r[1]); at += l
      v.up = tip(mul(r, factor), v.angle)
    }
  }
  curve(LUMBARS, lum, q.lumbar.length); curve(THORAX, tho, squeeze * room(q.arms.pairs))
  if (low.length) curve(CERV, low, q.cervical.length * stretch)
  for (const v of top) { v.h = low.length ? 1 : stretch; v.angle = 0; v.up = mul(rise(v.src), v.h) }
  const all = [...lum, ...tho, ...low, ...top], thickOf = v => v.src[0] === 'L' ? q.thick.lumbar : v.src[0] === 'T' ? q.thick.thoracic : v.src === 'C1' || v.src === 'C2' ? q.thick.cervical * q.thick.skullBase : q.thick.cervical
  let base = P.L5
  for (const v of all) {
    v.base = base; base = add(base, v.up)
    const old = v.src[0] === 'L' ? LUMBARS : v.src[0] === 'T' ? THORAX : CERV
    v.size = v.s === undefined ? 1 : blend(old, v.s, v.src, st.width); v.thick = thickOf(v)
  }
  const spine = {}; for (const v of all) spine[v.name] = v.base; spine.skull = base
  const nodes = [], regionOf = n => n[0] === 'L' ? 'trunk' : n[0] === 'T' ? 'trunk' : 'neck'
  for (let i = 0; i < OLD.length - 1; i++) {
    const n = OLD[i], mine = all.filter(v => v.src === n), r = rise(n)
    if (!mine.length) { const next = all.find(v => OLD.indexOf(v.src) > i); nodes.push({ old: P[n], now: next ? next.base : base, angle: 0, region: regionOf(n), n }) }
    else mine.forEach((v, k) => nodes.push({ old: add(P[n], mul(r, k / mine.length)), now: v.base, angle: v.angle, region: regionOf(n), n }))
  }
  nodes.push({ old: P.skull, now: base, angle: 0, region: 'neck', n: 'skull' })
  return { all, spine, nodes, lum, tho, low, top, pairs, rise }
}

function tables(col) {
  const std = { TRUNK_BONES: spineStd.TRUNK_BONES, NECK_BONES: spineStd.NECK_BONES, TRUNK: spineStd.TRUNK, NECK: spineStd.NECK }
  const trunk = [...col.lum, ...col.tho], neck = [...col.low, ...col.top]
  const share = (row, oldNames, list, regions) => {
    const out = new Array(list.length).fill(0)
    for (const reg of regions) {
      const mine = list.map((v, i) => [v, i]).filter(([v]) => reg.includes(v.src))
      let kept = 0, all = 0
      for (const n of reg) { const x = row[oldNames.indexOf(n)]; all += x; if (mine.some(([v]) => v.src === n)) kept += x }
      for (const [v, i] of mine) out[i] = row[oldNames.indexOf(v.src)] / mine.filter(([w]) => w.src === v.src).length * all / kept
    }
    return out
  }
  const table = (old, oldNames, list, regions) => Object.fromEntries(Object.entries(old).map(([k, row]) => [k, { known: row.known, by: share(row.by, oldNames, list, regions) }]))
  const skull = { src: 'skull', name: 'skull' }
  const neckRegions = col.low.length ? [[...CERV], ['C2'], ['C1'], ['skull']] : col.top.length > 1 ? [[...CERV, 'C2'], ['C1'], ['skull']] : [[...CERV, 'C2', 'C1'], ['skull']]
  const t = {
    TRUNK_BONES: trunk.map(v => v.name), NECK_BONES: [...neck.map(v => v.name), 'skull'],
    TRUNK: table(std.TRUNK, std.TRUNK_BONES, trunk, [LUMBARS, THORAX]),
    NECK: table(std.NECK, std.NECK_BONES, [...neck, skull], neckRegions)
  }
  t.LUMBAR = col.lum.length - 1
  t.LOWER_NECK = Math.max(0, t.NECK_BONES.indexOf('C2'))
  const have = n => trunk.some(v => v.name === n) || neck.some(v => v.name === n)
  const lowNeck = col.low.map(v => v.name), pickLow = f => lowNeck.length ? lowNeck[Math.round(f * (lowNeck.length - 1))] : neck[0].name
  const lumbarAt = n => col.lum.find(v => v.src === n)?.name ?? col.lum[0].name
  t.FOLLOW = { spine05: null, spine04: lumbarAt('L4'), spine03: lumbarAt('L2'), spine02: 'T10', neck01: pickLow(0), neck02: pickLow(.5), neck03: pickLow(1) }
  t.LIFT = ['T11', 'T10', 'T9', 'T8', 'T7'].filter(have)
  t.BOW = lowNeck.slice(1).reverse()
  return t
}

function make(data, bones, rig, recipe, { skin = true, seed = 0, species } = {}) { // skin false: bones only, for a quick picture
  const q = parseRecipe(recipe)
  let neck = { stretch: 1, lift: 0, short: 0, levels: [] }
  if (headChanged(q)) {
    const probe = build(data, bones, rig, q, { skin: false, probe: true, species })
    if (probe.need > 0) {
      const most = Math.max(1, 4 / (probe.low ? q.cervical.length : 1)), want = 1 + probe.need / probe.rise, stretch = Math.min(most, want)
      neck = { stretch, lift: (stretch - 1) * probe.rise, short: (want - stretch) * probe.rise, levels: probe.levels }
    }
  }
  return build(data, bones, rig, q, { skin, neck, seed, species })
}
const headChanged = q => q.head.kind !== 'human' || Object.entries(q.head).some(([, v]) => v > 1) || q.jaw.size > 1 || q.jaw.long > 1 || q.jaw.wide > 1 || q.jaw.open > 0 || q.thick.skullBase > 1

function clearance(made, P) {
  let chest = -Infinity, chin = Infinity, front = -Infinity
  for (const m of made) if (m.kind === 'collarbone' || m.kind === 'sternum') for (let i = m.start; i < m.start + m.count; i++) {
    if (m.kind === 'collarbone') chest = Math.max(chest, P[i * 3 + 1])
    front = Math.max(front, P[i * 3 + 2])
  }
  for (const m of made) if (/^(skull|jaw|lowtooth|uptooth)$/.test(m.kind)) for (let i = m.start; i < m.start + m.count; i++) {
    const past = m.animal && (P[i * 3 + 2] > front + .03 || Math.abs(P[i * 3]) > .2)
    chin = Math.min(chin, P[i * 3 + 1] + (past ? .09 : 0))
  }
  return chest + .012 - chin
}

function build(data, bones, rig, q, { skin = true, probe = false, neck, seed = 0, species }) {
  const st = study(data, bones, rig), { B, pieces, condyle } = st, P = rig.spine
  const col = column(P, q, st, neck?.stretch)
  const boneHead = {}; for (const b of data.bones) boneHead[b.name] = b.head

  const oldLine = OLD.map(n => [P[n][1], P[n][2]])
  const lineZ = y => along(oldLine, y)[1]
  const vertebra = (p, src, w, h) => { const at = P[src], z = lineZ(p[1]); return [p[0] * w, (p[1] - at[1]) * h, (p[2] - z) * w + (z - at[2]) * h] }

  const eyes = data.parts.find(p => p.name === 'eyes')
  const eyeLo = eyes ? eyes.lo : [0, P.skull[1] + .034, P.skull[2] + .1], eyeH = eyes ? eyes.size[1] : .028
  const yf = eyeLo[1] + eyeH * .4, yc = eyeLo[1] + eyeH + .025, zb = eyeLo[2] - .055, zf = eyeLo[2] - .012
  const po = P.skull, pn = col.spine.skull, h = q.head, ky = 1 + (h.tall - 1) * .25, kz = 1 + (h.deep - 1) * .25, kx = 1 + (h.wide - 1) * .5
  const skullBase = p => { if (q.thick.skullBase === 1) return p; const w = 1 - smooth(len(sub(p, po)), .022, .045), k = 1 + (q.thick.skullBase - 1) * w; return [po[0] + (p[0] - po[0]) * k, p[1], po[2] + (p[2] - po[2]) * k] }
  const alien = species === 'alien' && h.kind === 'human'
  const eyeY = eyeLo[1] + eyeH / 2, eyeZ = eyeLo[2] + (eyes?.size[2] ?? .027) - .0135
  const hinge = mul(add(condyle.L.at, condyle.R.at), .5)
  const headMap = p => {
    const r = sub(p, po), w = smooth(len(r), .012, .05), d = [
      h.size * r[0] * lerp(kx, h.wide, smooth(p[1], yf, yc)),
      h.size * (ky * r[1] + (h.tall - ky) * (ramp(p[1], yf, yc) - ramp(po[1], yf, yc))),
      h.size * (h.deep * r[2] + (kz - h.deep) * (ramp(p[2], zb, zf) - ramp(po[2], zb, zf)))]
    if (alien) {
      const x = Math.abs(p[0]), y = p[1] - eyeY, z = p[2] - eyeZ
      const dome = smooth(y, .009, .076), back = smooth(z, -.025, -.105)
      const free = smooth(Math.hypot(p[1] - hinge[1], p[2] - hinge[2]), .006, .040)
      const rear = back * smooth(y, -.037, .047) * free
      const chin = smooth(y, -.010, -.096) * smooth(z, -.112, -.033) * free
      const temple = smooth(x, .047, .096) * smooth(y, .04, -.005) * smooth(y, -.086, -.046) * free
      d[0] *= 1 + .235 * dome + .073 * rear - .26 * chin - .17 * temple
      d[1] += h.size * (.042 * smooth(y, .009, .093) + .011 * rear)
      d[2] -= h.size * (.042 * rear + .015 * dome)
      const nose = smooth(x, .023, .009) * smooth(y, .006, -.024) * smooth(y, -.064, -.041)
      d[2] -= h.size * .77 * nose * ramp(z, .001, .017)
    }
    return add(pn, d.map((x, c) => Math.abs(x) > Math.abs(r[c]) ? lerp(r[c], x, w) : x))
  }
  const animal = animalHead(data, q, pn, species)
  const skinHead = animal ? p => add(pn, sub(p, po)) : headMap
  const j = q.jaw, c = hinge, yb = st.bite, jawPlain = j.size === 1 && j.long === 1 && j.wide === 1
  const teethW = j.size ** .2 * j.wide, lowW = j.size ** .55 * j.wide, teethZ = j.size ** .25 * j.long, lowZ = j.size ** .6 * j.long
  const jawLocal = p => {
    if (jawPlain) return p
    const t = smooth(Math.hypot(p[1] - c[1], p[2] - c[2]), .022, .075), a = yb - .012, b = yb, low = smooth(yb - p[1], .008, .034)
    const under = y => (b - y) - (ramp(b, a, b) - ramp(y, a, b))
    return [p[0] * (1 + (lerp(teethW, lowW, low) - 1) * t), p[1] - (j.size - 1) * Math.max(0, under(Math.min(p[1], b))), c[2] + (p[2] - c[2]) * (1 + (lerp(teethZ, lowZ, low) - 1) * t)]
  }
  const axis = headMap(c), open = j.open * Math.PI / 180
  const jawMap = p => { const x = headMap(jawLocal(p)); return open ? add(axis, tip(sub(x, axis), open)) : x }

  const chestW = y => lerp(1, q.ribs.width, smooth(y, P.L2[1], P.T9[1]) * (1 - .65 * smooth(y, P.T5[1], P.C7[1])) * (1 - smooth(y, P.C7[1], P.C5[1])))
  const chestD = y => lerp(1, q.ribs.depth, smooth(y, P.L2[1], P.T9[1]) * (1 - smooth(y, P.T2[1], P.C6[1])))
  const hipW = y => lerp(q.pelvis.width, 1, smooth(y, P.L5[1], P.L2[1]))
  const nodes = col.nodes.map(n => [n.old[1], n.now[0] - n.old[0], n.now[1] - n.old[1], n.now[2] - n.old[2], n.angle, n.old[2]])
  const below = [P.L5[1] - .02, 0, 0, 0, 0, P.L5[2]]
  nodes.unshift(below)
  const trunkMap = (p, soft) => {
    const y = p[1], lean = .5 * Math.max(0, p[2] - along(nodes, y)[5]) * smooth(y, P.T12[1] - .03, P.T9[1]) * (1 - smooth(y, P.C7[1] - .02, P.C5[1]))
    const n = along(nodes, y + lean), at = [0, clamp(y, nodes[0][0], po[1]), along(nodes, y)[5] - .025] // depth grows from the line of the rib heads
    const neckness = smooth(y, P.T2[1], P.C6[1]) * (1 - smooth(y, po[1], po[1] + .03))
    const girth = soft ? lerp(y > P.L5[1] - .08 ? q.skin.trunk : 1, q.skin.neck, neckness) : 1
    const d = sub(p, at), r = tip([d[0] * hipW(y) * chestW(y) * girth, d[1], d[2] * chestD(y) * girth], n[4])
    return [at[0] + r[0] + n[1], at[1] + r[1] + n[2], at[2] + r[2] + n[3]]
  }

  const ribPlan = []
  for (const v of col.tho) { const k = +v.src.slice(1); if (k <= q.ribs.pairs) ribPlan.push({ v, k }) }
  const widths = new Map(), widthOf = v => widths.get(v) ?? widths.set(v, wideAt(v)).get(v), wideAt = v => blend(THORAX, v.s ?? THORAX.indexOf(v.src), v.src, Object.fromEntries(THORAX.map(n => [n, st.ribWidth[+n.slice(1)]])))
  const taper = k => [.35, .6, .85][k - 1] ?? 1
  const ribMap = (p, piece, v) => {
    const at = piece.headAt, w = lerp(1, q.ribs.width, taper(piece.rib)) * widthOf(v), d = q.ribs.depth
    const out = Math.abs(p[0]) - Math.abs(at[0]), x = Math.sign(p[0]) * (Math.abs(at[0]) + (out > 0 ? out * w : out))
    const free = smooth(len(sub(p, at)), .016, .05)
    const end = sub(at, P[v.src]), carried = sub(vertebra(at, v.src, q.thick.thoracic, v.h), end)
    const x0 = [p[0] + (x - p[0]) * free, p[1], p[2] + (p[2] - at[2]) * (d - 1) * free]
    return add(v.base, tip(add(sub(x0, P[v.src]), carried), v.angle))
  }
  const fronts = []
  for (let k = 7; k >= 1; k--) {
    const mine = ribPlan.filter(r => r.k === k), piece = st.ribs.find(r => r.rib === k && r.side === 'L')
    if (!mine.length) continue
    let front = null; for (const i of piece.v) { const x = [B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]]; if (!front || x[2] > front[2]) front = x }
    const now = mine.reduce((a, r) => add(a, mul(sub(ribMap(front, piece, r.v), front), 1 / mine.length)), [0, 0, 0])
    fronts.push([front[1], now[0], now[1], now[2]])
  }
  fronts.sort((a, b) => a[0] - b[0])
  const sternumMap = p => {
    if (!fronts.length) return trunkMap(p)
    const n = along(fronts, p[1]) // the shift of a front end already holds the change of depth
    return [p[0] * lerp(1, q.ribs.width, .5), p[1] + n[2], p[2] + n[3]]
  }

  const ends = (t, g) => g > 1 ? .3 + .7 * smooth(t, .02, .22) * smooth(1 - t, .02, .22) : smooth(t, .14, .34) * smooth(1 - t, .14, .34)
  const segment = (a, b, a2, f) => {
    const d = sub(b, a), L = len(d), u = unit(d), e = .12 * L, k = Math.max(1, Math.sqrt(f)), mid = (f * L - 2 * e * k) / (L - 2 * e)
    const stretch = s => f === 1 ? s : s < e ? s * k : s < L - e ? e * k + (s - e) * mid : f * L - (L - s) * k
    return (p, g = 1) => { const r = sub(p, a), s = dot(r, u), side = sub(r, mul(u, s)); return add(a2, add(mul(u, stretch(s)), mul(side, g))) }
  }
  const scaled = (a, a2, f) => p => add(a2, mul(sub(p, a), f))
  const sides = {}
  for (const s of 'LR') {
    const k = s === 'L' ? 1 : -1, H = n => boneHead[n + '.' + s], own = p => k > 0 ? p : mirrorX(p)
    const S = H('upperarm01'), E = H('lowerarm01'), W = H('wrist'), socket = own(rig.socket)
    const [c0, c1] = rig.collar.map(own), c0n = sternumMap(c0), cl = q.clavicle.length[s], d = sub(c1, c0)
    const shift = add(sub(c0n, c0), mul(d, cl - 1))
    const clav = p => { const t = clamp(dot(sub(p, c0), d) / dot(d, d), 0, 1); return add(p, add(sub(c0n, c0), mul(d, t * (cl - 1)))) }
    const gU = q.upperArm.thick[s], gF = q.forearm.thick[s], lu = q.upperArm.length[s], lf = q.forearm.length[s]
    const headOff = segment(S, E, [0, 0, 0], lu)(socket), S2 = sub(add(socket, shift), headOff)
    const upper = segment(S, E, S2, lu), E2 = upper(E), fore = segment(E, W, E2, lf), wristAt = st.contact['wrist' + s], W2 = fore(W), hand = scaled(wristAt, fore(wristAt), q.hand.size)
    const chain = f => {
      const root = H(`finger${f}-1`), u = unit(sub(H(`finger${f}-3`), root)), fl = q.fingers.length
      const extent = k => { const t = pieces.filter(p => p.own === `finger${f}-${k}.${s}`).flatMap(p => p.v).map(i => dot(sub([B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]], root), u)); return [Math.min(...t), Math.max(...t)] }
      const bones = [1, 2, 3].map(extent), end = bones[2][1], keep = [1, 2].map(k => { const c = (bones[k - 1][1] + bones[k][0]) / 2, w = Math.max(.0022, Math.abs(bones[k][0] - bones[k - 1][1]) / 2 + .0008); return [c - w, c + w] })
      keep.unshift([0, Math.max(0, bones[0][0] + .0075)]) // the knuckle joint itself (the base of a finger bone)
      const held = keep.reduce((n, [a, b]) => n + b - a, 0), rate = fl > 1 ? (fl * end - held) / (end - held) : fl
      const stretch = t => { let out = 0, at = 0; for (const [a, b] of fl > 1 ? keep : []) { if (t <= a) break; out += (a - at) * rate + Math.min(t, b) - a; at = Math.min(t, b); if (t <= b) return out } return out + (t - at) * rate }
      return p => { const t = dot(sub(p, root), u); return hand(add(p, mul(u, t > 0 ? stretch(t) - t : 0))) }
    }
    const fingers = [1, 2, 3, 4, 5].map(chain)
    const plan = q.fingers.count === 5 ? null : handPlan(data, q.fingers.count, s), size = q.hand.size
    const finger = (f, p) => f.reach ? thumbPoint({ from: hand(f.from), knuckle: hand(f.knuckle), reach: sub(hand(add(f.from, f.reach)), hand(f.from)) }, fingers[0](p))
      : add(hand(f.knuckle), turned(f, sub(fingers[f.src - 1](p), hand(f.from))))
    const palm = p => hand(p)
    const hip = H('upperleg01'), knee = H('lowerleg01'), ankle = H('foot'), hip2 = [hip[0] * q.pelvis.width, hip[1], hip[2]]
    const thigh = segment(hip, knee, hip2, q.thigh.length[s]), knee2 = thigh(knee)
    const shin = segment(knee, ankle, knee2, q.shank.length[s]), ankleAt = st.contact['ankle' + s], foot = scaled(ankleAt, shin(ankleAt), q.foot.size)
    sides[s] = { k, own, shift, clav, upper, fore, hand, fingers, thigh, shin, foot, gU, gF, gT: q.thigh.thick[s], gS: q.shank.thick[s], sU: q.skin.upperArm[s], sF: q.skin.forearm[s], sT: q.skin.thigh[s], sS: q.skin.shank[s], cl, c0, c0n, c1, socket, plan, finger, palm, socketAt: S2, elbowAt: E2, wristAt: hand(wristAt) }
  }

  const hoofs = q.feet.kind === 'hoof' && Object.fromEntries([...'LR'].map(s => {
    let floor = 9; for (const p of pieces) if (p.side === s && /^(tip|ray|heel|cub|nav)/.test(p.own)) for (const i of p.v) floor = Math.min(floor, B.P[i * 3 + 1])
    return [s, hoofFoot(st.contact['ankle' + s], floor)]
  }))

  const boneMap = (name, p, soft) => {
    const side = /\.([LR])$/.exec(name)?.[1], n = side ? name.slice(0, -2) : name, a = side && sides[side]
    if (n === 'head') return soft ? skinHead(skullBase(p)) : headMap(skullBase(p))
    if (!side) return n === 'spine01' && !soft ? sternumMap(p) : trunkMap(p, soft)
    switch (n) {
      case 'upperarm01': case 'upperarm02': case 'armbone': case 'midarm': return a.upper(p, soft ? a.gU * a.sU : 1)
      case 'lowerarm01': case 'lowerarm02': case 'ulnabone': case 'radiusbone': return a.fore(p, soft ? a.gF * a.sF : 1)
      case 'wrist': return a.hand(p)
      case 'shoulder01': case 'bladebone': return add(p, a.shift)
      case 'clavicle': case 'collarbone': return a.clav(p)
      case 'upperleg01': case 'upperleg02': case 'thighbone': case 'midleg': case 'kneecap': return a.thigh(p, soft ? a.gT * a.sT : 1)
      case 'lowerleg01': case 'lowerleg02': return a.shin(p, soft ? a.gS * a.sS : 1)
      case 'pelvis': return trunkMap(p, soft)
    }
    if (n.startsWith('finger')) return a.fingers[+n[6] - 1](p)
    return a.foot(p) // foot, toes and the parts of the foot
  }

  const spineNames = Object.keys(col.spine), names = boneNames(data, spineNames, rig)
  const fingerCount = q.fingers.count, pairs = q.arms.pairs, copy = [null]
  if (!probe && fingerCount !== 5) for (const s of 'LR') names.push(...fingerBones(fingerCount, s))
  if (!probe && pairs > 1) {
    const shared = ['L', 'R'].flatMap(s => [...ARM_BONES.map(n => n + '.' + s), ...(fingerCount === 5 ? [] : fingerBones(fingerCount, s))]).map(n => [names.indexOf(n), n])
    for (let pair = 1; pair < pairs; pair++) {
      copy[pair] = {}
      for (const [i, n] of shared) { copy[pair][i] = names.length; names.push(`${n}~${pair}`) }
      for (const s of 'LR') HELPS.forEach((_, h) => names.push(`help${pair}-${h}.${s}`))
    }
  }
  let tail = null
  if (!probe && q.tail.length > 0) {
    let root = null // the end of the tail bone
    const end = pieces.filter(p => p.kind === 'pelvis' && Math.abs(p.mid[0]) < .01).sort((a, b) => a.v.length - b.v.length)[0]
    root = trunkMap([0, end.lo[1] + .008, end.lo[2] + .008])
    tail = { ...tailPlan(q, root), first: names.length }
    tail.radius.forEach((_, i) => names.push('tail' + i))
  }
  const ix = Object.fromEntries(names.map((n, i) => [n, i]))
  const OP = [], OJ = [], OW = [], OF = [], source = [], made = []
  const emit = (piece, map, rename, info) => {
    const start = OP.length / 3, v = piece.v, f = piece.f, to = [] // new bone index per old one
    piece.local ??= (() => { const at = new Map(v.map((i, n) => [i, n])); return Int32Array.from(f, i => at.get(i)) })()
    for (let m = 0; m < v.length; m++) {
      const i = v[m]; source.push(i)
      const x = map([B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]], i)
      OP.push(x[0], x[1], x[2])
      for (let k = i * 4; k < i * 4 + 4; k++) {
        const w = B.W[k]; let j = 0
        if (w) { j = to[B.J[k]]; if (j === undefined) { let n = st.names[B.J[k]]; if (rename) n = rename(n); j = to[B.J[k]] = ix[n]; if (j === undefined) throw Error('no bone ' + n) } }
        OJ.push(j); OW.push(w)
      }
    }
    const local = piece.local
    for (let n = 0; n < local.length; n++) OF.push(start + local[n])
    made.push({ kind: piece.kind, own: piece.own, side: piece.side, piece: pieces.indexOf(piece), start, count: v.length, tri: OF.length - f.length, tris: f.length / 3, ...info })
  }
  const thicker = (p, i, t, r) => t === 1 ? p : add(p, mul([st.nrm[i * 3], st.nrm[i * 3 + 1], st.nrm[i * 3 + 2]], (t - 1) * r))
  const lineOf = piece => {
    if (piece.line) return piece.line
    const e = [0, 1, 2].map(c => piece.hi[c] - piece.lo[c]), main = e.indexOf(Math.max(...e))
    let u = [0, 0, 0]
    const end = up => { const v = piece.v.filter(i => up ? B.P[i * 3 + main] > piece.hi[main] - .1 * e[main] : B.P[i * 3 + main] < piece.lo[main] + .1 * e[main]); return v.reduce((a, i) => add(a, mul([B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]], 1 / v.length)), [0, 0, 0]) }
    const a = end(false), b = end(true); u = unit(sub(b, a))
    return piece.line = { a, u, long: len(sub(b, a)) }
  }
  const stout = (piece, p, t) => { if (t === 1) return p; const { a, u, long } = lineOf(piece), r = sub(p, a), x = dot(r, u), side = sub(r, mul(u, x)); return add(p, mul(side, (t - 1) * ends(x / long, t))) }
  const aside = (piece, partner, p, t, radius) => {
    if (t <= 1 || !partner) return p
    const a = lineOf(piece), b = lineOf(partner), s = clamp(dot(sub(p, a.a), a.u) / a.long, 0, 1)
    const from = add(b.a, mul(b.u, b.long / 2)), to = add(a.a, mul(a.u, a.long / 2)), away = unit(sub(to, from))
    return add(p, mul(away, (t - 1) * radius * smooth(s, .1, .35) * smooth(1 - s, .1, .35)))
  }
  const partner = (kind, side) => pieces.find(x => x.kind === kind && x.side === side)
  const vertOf = name => col.all.findIndex(v => v.name === name)
  if (fingerCount !== 5 && !probe) for (const s of 'LR') {
    const bases = [2, 3, 4, 5].map(f => boneHead[`finger${f}-1.${s}`])
    const long = pieces.filter(p => p.kind === 'wrist' && p.side === s).sort((a, b) => len(sub(b.hi, b.lo)) - len(sub(a.hi, a.lo))).slice(0, 4)
    const of = new Map(long.map(p => [p, 2 + bases.reduce((best, b, i) => { const d = Math.min(...p.v.map(v => len(sub([B.P[v * 3], B.P[v * 3 + 1], B.P[v * 3 + 2]], b)))); return d < best[0] ? [d, i] : best }, [9, 0])[1]]))
    sides[s].palmOf = p => of.get(p)
  }
  const emitMesh = (mesh, bone, info, map = p => p) => {
    const start = OP.length / 3, n = mesh.P.length / 3, b = ix[bone]
    for (let i = 0; i < n; i++) {
      const x = map(mesh.P.slice(i * 3, i * 3 + 3))
      OP.push(x[0], x[1], x[2]); OJ.push(b, 0, 0, 0); OW.push(255, 0, 0, 0); source.push(-1)
    }
    const tri = OF.length
    for (const i of mesh.F) OF.push(start + i)
    made.push({ own: bone, side: 'L', piece: -1, start, count: n, tri, tris: mesh.F.length / 3, ...info })
  }
  const hoofed = q.feet.kind === 'hoof', toe = p => /^tip\d/.test(p.own)
  for (const piece of pieces) {
    const s = piece.side, a = sides[s]
    if (probe && !(animal ? /^(collarbone|sternum)$/ : /^(collarbone|skull|jaw|lowtooth|uptooth)$/).test(piece.kind)) continue
    if (animal && /^(skull|jaw|lowtooth|uptooth)$/.test(piece.kind) || hoofed && toe(piece)) continue
    switch (piece.kind) {
      case 'vertebra': case 'facet':
        for (const v of col.all.filter(v => v.src === piece.level)) {
          const below = col.all[vertOf(v.name) - 1]
          emit(piece, p => add(v.base, tip(vertebra(p, v.src, v.size * v.thick, v.h), v.angle))
, n => n === 'v.' + piece.level ? 'v.' + v.name : n.startsWith('v.') ? 'v.' + (below?.name ?? v.name) : n, { level: v.name, src: v.src, scale: [v.size * v.thick, v.h] })
        }
        break
      case 'rib':
        for (const { v } of ribPlan.filter(r => r.k === piece.rib)) {
          emit(piece, (p, i) => thicker(ribMap(p, piece, v), i, 1 + (q.thick.ribs - 1) * smooth(len(sub(p, piece.headAt)), .004, .02), .0035), n => n === 'v.T' + piece.rib ? 'v.' + v.name : n.startsWith('v.') ? 'v.' + v.name : n, { level: v.name, src: v.src, rib: piece.rib, head: source.length + piece.v.indexOf(piece.headIndex) })
        }
        break
      case 'skull': emit(piece, p => headMap(skullBase(p)), null, {}); break
      case 'uptooth': emit(piece, headMap, null, {}); break
      case 'jaw': case 'lowtooth': emit(piece, jawMap, null, {}); break
      case 'sternum': emit(piece, sternumMap, null, {}); break
      case 'pelvis': emit(piece, (p, i) => thicker([p[0] * q.pelvis.width, p[1], p[2]], i, q.thick.pelvis, .005), null, {}); break
      case 'bladebone': emit(piece, (p, i) => add(thicker(p, i, q.thick.scapula[s], .0025), a.shift), null, {}); break
      case 'collarbone': emit(piece, (p, i) => a.clav(thicker(p, i, q.thick.clavicle[s], .006)), null, {}); break
      case 'armbone': emit(piece, p => a.upper(stout(piece, p, a.gU * q.thick.humerus[s])), null, {}); break
      case 'ulnabone': emit(piece, p => a.fore(stout(piece, p, a.gF * q.thick.forearm[s])), null, {}); break
      case 'radiusbone': emit(piece, p => a.fore(aside(piece, partner('ulnabone', s), stout(piece, p, a.gF * q.thick.forearm[s]), a.gF * q.thick.forearm[s], .008)), null, {}); break
      case 'thighbone': emit(piece, p => a.thigh(stout(piece, p, a.gT * q.thick.femur[s])), null, {}); break
      case 'kneecap': emit(piece, p => a.thigh(p), null, {}); break
      case 'tibia': emit(piece, p => a.shin(stout(piece, p, a.gS * q.thick.shank[s])), null, {}); break
      case 'fibula': emit(piece, p => a.shin(aside(piece, partner('tibia', s), stout(piece, p, a.gS * q.thick.shank[s]), a.gS * q.thick.shank[s], .011)), null, {}); break
      case 'wrist': case 'finger': {
        const thick = (p, i) => thicker(p, i, q.thick.hand[s], .003)
        if (!a.plan) { emit(piece, (p, i) => boneMap(piece.own, thick(p, i)), null, {}); break }
        const digit = /^finger(\d)-(\d)/.exec(piece.own), palmOf = piece.kind === 'wrist' && a.palmOf(piece)
        if (digit) for (const f of a.plan.fingers.filter(f => f.src === +digit[1]))
          emit(piece, (p, i) => a.finger(f, thick(p, i)), n => n.startsWith('finger') ? fingerBone(f, +digit[2], s) : n, { finger: f.k })
        else if (palmOf) for (const f of a.plan.fingers.filter(f => f.src === palmOf)) emit(piece, (p, i) => a.palm(palmPoint(a.plan, f, thick(p, i))), null, {})
        else emit(piece, (p, i) => a.palm(thick(p, i)), null, {})
        break
      }
      default: emit(piece, (p, i) => a.foot(hoofed ? hoofs[s](thicker(p, i, q.thick.foot[s], .004)) : thicker(p, i, q.thick.foot[s], .004)), null, {})
    }
  }

  if (animal) {
    emitMesh(animal.skull, 'head', { kind: 'skull', animal: true }, animal.map)
    emitMesh(animal.jaw, 'head', { kind: 'jaw', animal: true }, animal.jawMap)
  }
  if (!probe && q.horns.kind !== 'none') {
    let root = animal?.horn
    if (!root) { // the top of the forehead of the human skull
      const skull = pieces.find(p => p.kind === 'skull'), z = eyeLo[2] - .05
      let top = null
      for (const i of skull.v) { const x = [B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]]; if (Math.abs(x[0] - .04) < .012 && Math.abs(x[2] - z) < .014 && (!top || x[1] > top[1])) top = x }
      root = headMap(skullBase(top))
    }
    placedHorns(q, root, seed, species).forEach((m, i) => emitMesh(m, 'head', { kind: 'horn', side: i ? 'R' : 'L' }))
  }
  if (!probe) {
    const clawed = (m, from, down, long, radius) => {
      let far = -1, at = 0
      for (let i = m.start; i < m.start + m.count; i++) { const d = len(sub(OP.slice(i * 3, i * 3 + 3), from)); if (d > far) { far = d; at = i } }
      let near = 1e9, base = 0
      for (let i = m.start; i < m.start + m.count; i++) { const d = len(sub(OP.slice(i * 3, i * 3 + 3), from)); if (d < near) { near = d; base = i } }
      const end = OP.slice(at * 3, at * 3 + 3), start = OP.slice(base * 3, base * 3 + 3)
      const baseTip = add(end, mul(unit(sub(start, end)), .004))
      const dig = species === 'burrow' && m.kind === 'finger'
      const mesh = clawOn({ tip: baseTip, from: start, down, long: dig ? long * 1.84 : long, radius: dig ? radius * 1.36 : radius })
      if (dig) {
        const u = unit(sub(baseTip, start)), v = down
        const across = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]])
        for (let i = 0; i < mesh.P.length; i += 3) {
          const offset = sub(mesh.P.slice(i, i + 3), baseTip)
          const spread = .18 + .64 * smooth(dot(offset, u) / long, .04, 1.28)
          const extra = dot(offset, across) * spread
          for (let k = 0; k < 3; k++) mesh.P[i + k] += extra * across[k]
        }
      }
      emitMesh(mesh, names[OJ[at * 4]], { kind: m.kind === 'finger' ? 'fingerclaw' : 'toeclaw', side: m.side })
    }
    if (q.hands.kind === 'claws') for (const m of made.filter(m => m.kind === 'finger' && /-3\./.test(m.own)))
      clawed(m, sides[m.side].wristAt, palm(data, m.side), .034 * q.hand.size * (m.own.startsWith('finger1') ? 1 : .92), .0068 * q.hand.size)
    if (q.feet.kind === 'claws') {
      const last = new Map()
      for (const m of made) if (/^tip\d/.test(m.own)) { let z = -9; for (let i = m.start; i < m.start + m.count; i++) z = Math.max(z, OP[i * 3 + 2]); const k = m.own; if (!last.has(k) || z > last.get(k).z) last.set(k, { m, z }) }
      for (const { m } of last.values()) clawed(m, sides[m.side].foot(rig.foot.heel.at.map((v, c) => c || m.side === 'L' ? v : -v)), [0, -1, 0], (m.own.startsWith('tip1') ? .036 : .028) * q.foot.size, (m.own.startsWith('tip1') ? .0085 : .006) * q.foot.size)
    }
    if (hoofed) for (const s of 'LR') emitMesh(hoof(hoofs[s].box), 'foot.' + s, { kind: 'hoof', side: s }, sides[s].foot)
  }
  if (tail) {
    const piece = pieces.filter(p => p.kind === 'vertebra' && p.level === 'L1').sort((a, b) => b.v.length - a.v.length)[0]
    const at = new Map(piece.v.map((i, n) => [i, n])), mesh = { P: [], F: Array.from(piece.f, i => at.get(i)) }
    const zc = lineZ(piece.mid[1]), rise = len(sub(P.T12, P.L1))
    for (const i of piece.v) mesh.P.push(B.P[i * 3], B.P[i * 3 + 1] - piece.mid[1], B.P[i * 3 + 2] - zc)
    tail.at.forEach((c, i) => { const w = tail.width[i], h = tail.step / rise; emitMesh(mesh, 'tail' + i, { kind: 'tail' }, p => [c[0] + p[0] * w, c[1] + p[1] * h, c[2] + p[2] * w]) })
  }

  const shift = { L: [], R: [] }, trunkBone = []
  let limbs = null
  if (!probe && (pairs > 1 || fingerCount !== 5)) {
    const front = y => { let z = -9; for (const m of made) if (m.kind === 'sternum') for (let i = m.start; i < m.start + m.count; i++) if (Math.abs(OP[i * 3 + 1] - y) < .03) z = Math.max(z, OP[i * 3 + 2]); return z }
    const own = made.slice(), levels = col.tho.map(v => ({ name: v.name, y: v.base[1] + v.up[1] / 2 }))
    for (let pair = 1; pair < pairs; pair++) {
      const drop = pair * DROP, inside = IN[pair], back = pair * BACK
      for (const s of 'LR') {
        const a = sides[s], k = a.k, S = a.socketAt
        const d = shift[s][pair] = [-S[0] * (1 - inside), -drop, -back]
        const c0 = a.own(a.c0n), from = front(c0[1]), to = front(c0[1] - drop), medial = from > -9 && to > -9 ? clamp(to - from, -.02, .08) : 0
        const warp = {
          collarbone: p => { const t = clamp((k * p[0] - k * c0[0]) / (k * S[0] - k * c0[0]), 0, 1); return [p[0] * inside, p[1] - drop, p[2] + lerp(medial, -back, t)] },
          bladebone: p => add(p, d)
        }
        for (const m of own) {
          if (m.side !== s || !ARM_PIECES.includes(m.kind)) continue
          const start = OP.length / 3, move = warp[m.kind] ?? (p => add(p, d))
          for (let i = m.start; i < m.start + m.count; i++) {
            const x = move([OP[i * 3], OP[i * 3 + 1], OP[i * 3 + 2]]); OP.push(x[0], x[1], x[2]); source.push(source[i])
            for (let c = i * 4; c < i * 4 + 4; c++) { OJ.push(OW[c] ? copy[pair][OJ[c]] ?? OJ[c] : 0); OW.push(OW[c]) }
          }
          const tri = OF.length
          for (let f = m.tri; f < m.tri + m.tris * 3; f++) OF.push(OF[f] - m.start + start)
          made.push({ ...m, start, tri, pair })
        }
      }
      const y = sides.L.socketAt[1] - drop
      trunkBone[pair] = 'v.' + levels.reduce((a, b) => Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a).name
    }
    const fingersAt = {}
    if (fingerCount !== 5) for (const s of 'LR') fingersAt[s] = sides[s].plan.fingers.map(f => ({ k: f.k, a: f.a, b: f.b, t: f.t, joints: [1, 2, 3].map(j => sides[s].finger(f, boneHead[`finger${f.src}-${j}.${s}`])) }))
    const tips = { L: [], R: [] }
    for (const m of own) if (m.kind === 'finger') {
      let far = -1, got = null
      for (let i = m.start; i < m.start + m.count; i++) { const p = [OP[i * 3], OP[i * 3 + 1], OP[i * 3 + 2]], d = len(sub(p, sides[m.side].wristAt)); if (d > far) { far = d; got = { bone: names[OJ[i * 4]], p } } }
      tips[m.side].push(got)
    }
    limbs = { tips, pairs, fingers: fingerCount, names, ix, copy, shift, trunkBone, fingersAt, sides, data, std: skin ? unpack(data.parts.find(p => p.name === 'skin' && p.face)) : null }
  }

  if (probe) {
    const low = col.low.length > 0, mine = low ? col.low : col.top
    return { need: clearance(made, OP), rise: mine.reduce((a, v) => a + v.up[1], 0), low, levels: mine.map(v => v.name) }
  }

  const changedSpine = q.cervical.count !== 7 || q.ribs.pairs > 12 || q.lumbar.count !== 5
  const jawWeight = jawNear(data, st)
  const levels = changedSpine ? col.all.map(v => ({ i: ix['v.' + v.name], y: v.base[1] + v.up[1] / 2 })).sort((a, b) => a.y - b.y) : null
  let jawSkin = null // how much of each corner of the skin goes with the lower jaw, for opening it in a pose (joints.js)
  const parts = !skin ? [] : data.parts.map(part => {
    const K = unpack(part), out = new Float64Array(K.n * 3), moved = new Float64Array(K.n * 3), J = Uint8Array.from(K.J), W = Uint8Array.from(K.W)
    const jw = part.name === 'skin' || part.name === 'hair' ? jawWeight(part, K) : null
    if (part.name === 'skin' && part.face && !animal) jawSkin = jw
    for (let i = 0; i < K.n; i++) {
      const p = [K.P[i * 3], K.P[i * 3 + 1], K.P[i * 3 + 2]], o = [0, 0, 0]; let all = 0
      const from = hoofs && part.name === 'skin' ? hoofs[p[0] > 0 ? 'L' : 'R'](p) : p
      for (let k = 0; k < 4; k++) {
        const w = K.W[i * 4 + k]; if (!w) continue
        const n = data.bones[K.J[i * 4 + k]].name
        let x = boneMap(n, from, true)
        if (n === 'head' && jw && jw[i] && !animal) { const a = jawMap(p), b = headMap(p); x = add(x, mul(sub(a, b), jw[i])) }
        for (let d = 0; d < 3; d++) o[d] += w * x[d]; all += w
      }
      for (let d = 0; d < 3; d++) moved[i * 3 + d] = o[d] / all - p[d]
    }
    soften(part, K, moved)
    for (let i = 0; i < K.n * 3; i++) out[i] = K.P[i] + moved[i]
    if (changedSpine) reweight(data, levels, J, W, out)
    const rest = { ...part }; delete rest.p; delete rest.j; delete rest.w; delete rest.f; delete rest.lo; delete rest.size
    return { ...rest, P: Float32Array.from(out), J, W, F: K.F.slice() }
  })

  const joints = data.bones.map(b => {
    const n = b.name, p = b.head
    const v = /^neck0(\d)$|^spine0(\d)$/.exec(n)
    const end = /^(wrist|foot)\.([LR])$/.exec(n) // hand and foot grow from the bone that carries them; their joint stays on the forearm and the shin
    if (end) { const a = sides[end[2]]; return { ...b, head: end[1] === 'foot' ? a.shin(p) : q.hand.size < 1 ? a.hand(p) : a.fore(p) } }
    return { ...b, head: n === 'head' ? headMap(p) : v ? trunkMap(p) : n === 'root' ? trunkMap(p) : boneMap(n, p) }
  })

  const lowest = (P3, J, W) => { let lo = Infinity; for (let i = 0; i < P3.length / 3; i++) { let k = 0; while (k < 3 && !W[i * 4 + k]) k++; if (/^(foot|toe)/.test(data.bones[J[i * 4 + k]]?.name ?? '')) lo = Math.min(lo, P3[i * 3 + 1]) } return lo }
  const skinStd = data.parts.find(p => p.name === 'skin' && p.face), skinNow = parts[data.parts.indexOf(skinStd)], stdK = skin && unpack(skinStd)
  const floor = !skin ? data.floor : data.floor + lowest(skinNow.P, stdK.J, stdK.W) - lowest(Float32Array.from(stdK.P), stdK.J, stdK.W)

  const out = { ...rig, spine: col.spine }
  delete out.flesh; delete out.balls; delete out.muscles // baked for the standard body only
  out.sides = {}
  for (const s of 'LR') {
    const a = sides[s], own = a.own, left = f => p => own(f(own(p)))
    const moveBlade = left(p => add(p, a.shift))
    const [ex, ey, ez, ...radii] = rig.egg, egg = left(p => add(p, a.shift))([ex, ey, ez])
    out.sides[s] = {
      socket: moveBlade(rig.socket), marks: rig.marks.map(moveBlade), touch: rig.touch.map(moveBlade),
      collar: [own(a.c0n), own(a.clav(a.c1))], radius: rig.radius.map(left(p => a.fore(p))), egg: [...egg, ...radii],
      cap: left(p => a.thigh(p))(rig.cap), ac: len(sub(boneHead['lowerarm01.' + s], boneHead['upperarm01.' + s])),
      foot: Object.fromEntries(Object.entries(rig.foot).map(([n, v]) => [n, { ...v, at: left(a.foot)(v.at), ...(v.long ? { long: v.long * q.foot.size } : {}) }]))
    }
  }
  for (const k of ['socket', 'marks', 'touch', 'collar', 'radius', 'egg', 'cap', 'foot']) out[k] = out.sides.L[k]
  const spine = tables(col)
  out.spineTable = spine

  const OPa = Float32Array.from(OP)
  return {
    data: { format: data.format, bones: joints, floor, parts },
    bones: { name: bones.name, asset: bones.asset, P: OPa, J: limbs || tail ? Uint16Array.from(OJ) : Uint8Array.from(OJ), W: Uint8Array.from(OW), F: Uint32Array.from(OF) },
    rig: out, spine,
    info: { recipe: q, neck, limbs, tail, animal: animal && { kind: animal.kind, eyes: animal.eyes, map: animal.map, jawMap: animal.jawMap }, levels, pieces: made, source: Uint32Array.from(source), column: col.all.map(v => ({ name: v.name, src: v.src, h: v.h, size: v.size })), names, jaw: { map: jawMap, head: headMap, condyle, axis: animal ? animal.axis : axis }, jawSkin }
  }
}

const jawCache = new WeakMap()
function jawNear(data, st) {
  return (part, K) => {
    let got = jawCache.get(part); if (got) return got
    const { B, pieces, bite } = st, pts = pieces.filter(p => p.kind === 'jaw' || p.kind === 'lowtooth').flatMap(p => p.v)
    const head = data.bones.findIndex(b => b.name === 'head'), lo = [9, 9, 9], hi = [-9, -9, -9], far = .026
    for (const i of pts) for (let d = 0; d < 3; d++) { lo[d] = Math.min(lo[d], B.P[i * 3 + d]); hi[d] = Math.max(hi[d], B.P[i * 3 + d]) }
    got = new Float32Array(K.n)
    for (let i = 0; i < K.n; i++) {
      let has = false; for (let k = 0; k < 4; k++) if (K.W[i * 4 + k] && K.J[i * 4 + k] === head) has = true
      const x = K.P[i * 3], y = K.P[i * 3 + 1], z = K.P[i * 3 + 2]
      if (!has || x < lo[0] - far || x > hi[0] + far || y < lo[1] - far || y > bite + .012 || z < lo[2] - far || z > hi[2] + far) continue
      let near = 9; for (const v of pts) near = Math.min(near, (B.P[v * 3] - x) ** 2 + (B.P[v * 3 + 1] - y) ** 2 + (B.P[v * 3 + 2] - z) ** 2)
      got[i] = smooth(-Math.sqrt(near), -far, -.011) * (1 - smooth(y, bite - .004, bite + .01))
    }
    jawCache.set(part, got); return got
  }
}
const linkCache = new WeakMap()
function soften(part, K, moved, rounds = 6) {
  if (!moved.some(x => Math.abs(x) > 1e-9)) return
  let got = linkCache.get(part)
  if (!got) {
    const { id, n } = welded(K.P), link = Array.from({ length: n }, () => new Set()), mixed = new Uint8Array(n)
    for (let i = 0; i < K.F.length; i += 3) for (let c = 0; c < 3; c++) { const a = id[K.F[i + c]], b = id[K.F[i + (c + 1) % 3]]; if (a !== b) { link[a].add(b); link[b].add(a) } }
    for (let i = 0; i < K.n; i++) { let top = 0; for (let k = 0; k < 4; k++) top = Math.max(top, K.W[i * 4 + k]); if (top < 230) mixed[id[i]] = 1 }
    for (let r = 0; r < 2; r++) { const was = mixed.slice(); for (let a = 0; a < n; a++) if (was[a]) for (const b of link[a]) mixed[b] = 1 }
    got = { id, n, link: link.map(s => [...s]), mixed }; linkCache.set(part, got)
  }
  const { id, n, link, mixed } = got
  let now = new Float64Array(n * 3); for (let i = 0; i < K.n; i++) for (let d = 0; d < 3; d++) now[id[i] * 3 + d] = moved[i * 3 + d]
  for (let r = 0; r < rounds; r++) {
    const next = now.slice()
    for (let a = 0; a < n; a++) { const l = link[a]; if (!mixed[a] || !l.length) continue; for (let d = 0; d < 3; d++) { let s = 0; for (const b of l) s += now[b * 3 + d]; next[a * 3 + d] = now[a * 3 + d] * .5 + s / l.length * .5 } }
    now = next
  }
  for (let i = 0; i < K.n; i++) for (let d = 0; d < 3; d++) moved[i * 3 + d] = now[id[i] * 3 + d]
}
function reweight(data, levels, J, W, P) {
  const soft = new Set(data.bones.map((b, i) => /^(spine0[234]|neck0)/.test(b.name) ? i : -1).filter(i => i >= 0))
  for (let i = 0; i < J.length / 4; i++) {
    const w = new Map(); let loose = 0
    for (let k = 0; k < 4; k++) { const x = W[i * 4 + k]; if (!x) continue; const b = J[i * 4 + k]; if (soft.has(b)) loose += x; else w.set(b, (w.get(b) ?? 0) + x) }
    if (!loose) continue
    const y = P[i * 3 + 1]; let a = 0; while (a < levels.length - 1 && levels[a + 1].y < y) a++
    const lo = levels[a], hi = levels[Math.min(a + 1, levels.length - 1)], t = hi === lo ? 0 : clamp((y - lo.y) / (hi.y - lo.y), 0, 1)
    w.set(lo.i, (w.get(lo.i) ?? 0) + loose * (1 - t)); w.set(hi.i, (w.get(hi.i) ?? 0) + loose * t)
    const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, x) => s + x[1], 0); let left = 255
    for (let k = 3; k >= 0; k--) { const x = top[k]; J[i * 4 + k] = x ? x[0] : 0; W[i * 4 + k] = k ? x ? Math.round(x[1] / sum * 255) : 0 : left; left -= W[i * 4 + k] }
  }
}

Object.assign(exports, { FORMAT, SAMPLES, SCHEMA, boneNames, make, parseRecipe, randomRecipe, reweight, withSupport })
}
__m['limbs-pose.js'] = exports => {
const { Matrix4, Quaternion, Vector3 } = __req('three')
const { ARM_BONES, HELPS, fingerBones, fingerBone } = __req('limbs.js')

const D = Math.PI / 180, V = (a = [0, 0, 0]) => new Vector3(...a), I = new Quaternion()
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const rotation = m => new Quaternion().setFromRotationMatrix(m)
const move = v => new Matrix4().makeTranslation(v.x, v.y, v.z)
const about = (at, q) => move(at).multiply(new Matrix4().makeRotationFromQuaternion(q)).multiply(move(at.clone().negate()))

const SWING = { 2: [[1, 32], [.6, 6]], 3: [[1, 44], [.68, 24], [.36, 5]] }
const GIRDLE = /^(clavicle|shoulder01|bladebone|collarbone)/

function poseArms(body, made, own = {}) {
  const L = made.info.limbs, base = body.m.length, out = new Float32Array((L ? L.names.length : base) * 16)
  const m = body.m.map(x => x.clone())
  if (!L) { m.forEach((x, i) => out.set(x.elements, i * 16)); return out }
  const ix = L.ix

  if (L.fingers !== 5) for (const s of 'LR') {
    const wrist = body.m[ix['wrist.' + s]]
    const bend = (f, j) => rotation(j === 1 ? wrist : body.m[ix[`finger${f}-${j - 1}.${s}`]]).invert().multiply(rotation(body.m[ix[`finger${f}-${j}.${s}`]]))
    for (const f of L.fingersAt[s]) {
      let at = wrist.clone()
      for (let j = 1; j <= 3; j++) {
        at = at.multiply(about(V(f.joints[j - 1]), bend(f.a, j).slerp(bend(f.b, j), f.t)))
        m[ix[fingerBone(f, j, s)]] = at.clone()
      }
    }
  }

  if (L.pairs > 1) {
    const chest = body.m[ix.spine01], back = chest.clone().invert()
    body.turns = {} // per pair and side, how its upper arm is turned from where the pose has it
    let ground = Infinity; for (let i = 0; i < base; i++) if (/^(foot|toe|wrist|lowerleg01|root)/.test(body.bones[i].name)) ground = Math.min(ground, body.H[i].clone().applyMatrix4(body.m[i]).y - .03)
    for (const s of 'LR') {
      const k = s === 'L' ? 1 : -1, side = L.sides[s], S = V(side.socketAt), E = V(side.elbowAt), W = V(side.wristAt)
      const names = [...ARM_BONES.map(n => n + '.' + s), ...(L.fingers === 5 ? [] : fingerBones(L.fingers, s))]
      const rel = Object.fromEntries(names.map(n => [n, back.clone().multiply(m[ix[n]])]))
      const upper = rel['upperarm01.' + s], socket = S.clone().applyMatrix4(upper)
      const dir = E.clone().applyMatrix4(rel['lowerarm01.' + s]).sub(socket).normalize()
      const up = Math.acos(clamp(-dir.y, -1, 1))
      const flat = V([dir.x, 0, dir.z]).normalize().multiplyScalar(1 - smooth(up, 120 * D, 175 * D)).add(V([k * (smooth(up, 120 * D, 175 * D) + 1e-3), 0, 0])).normalize()
      const swing = ([share, apart], lift = 0) => {
        const e = up * share + lift, to = flat.clone().multiplyScalar(Math.sin(e)).add(V([0, -Math.cos(e), 0]))
        to.applyAxisAngle(V([0, 0, 1]), k * apart * D * (1 - smooth(up, 40 * D, 115 * D)))
        return new Quaternion().setFromUnitVectors(dir, to.normalize())
      }
      const armMatrix = (n, turn) => {
        const q = n.startsWith('midarm') ? I.clone().slerp(turn, .5) : turn
        return move(socket).multiply(new Matrix4().makeRotationFromQuaternion(q)).multiply(move(socket.clone().negate())).multiply(rel[n])
      }
      for (let pair = 1; pair < L.pairs; pair++) if (own[pair]) {
        const d = V(L.shift[s][pair]), trunk = body.m[ix[L.trunkBone[pair]]], away = move(d.clone().negate())
        const place = x => trunk.clone().multiply(move(d)).multiply(x).multiply(away)
        const theirs = own[pair].m, undo = theirs[ix.spine01].clone().invert(), wrist = ix['wrist.' + s]
        const raw = n => undo.clone().multiply(theirs[ix[n]] ?? theirs[wrist].clone().multiply(m[wrist].clone().invert()).multiply(m[ix[n]]))
        const stay = move(socket.clone().sub(S.clone().applyMatrix4(raw('upperarm01.' + s))))
        const arm = n => GIRDLE.test(n) ? rel[n] : stay.clone().multiply(raw(n))
        for (const n of names) m[L.copy[pair][ix[n]]] = place(arm(n))
        const whole = rotation(arm('upperarm01.' + s))
        HELPS.forEach((t, h) => {
          m[ix[`help${pair}-${h}.${s}`]] = trunk.clone().multiply(move(socket.clone().add(d))).multiply(new Matrix4().makeRotationFromQuaternion(I.clone().slerp(whole, t))).multiply(move(S.clone().add(d).negate()))
        })
      } else {
        const d = V(L.shift[s][pair]), trunk = body.m[ix[L.trunkBone[pair]]], away = move(d.clone().negate())
        const place = x => trunk.clone().multiply(move(d)).multiply(x).multiply(away)
        const lowest = turn => Math.min(...L.tips[s].map(t => V(t.p).add(d).applyMatrix4(place(armMatrix(t.bone, turn))).y), W.clone().add(d).applyMatrix4(place(armMatrix('wrist.' + s, turn))).y, E.clone().add(d).applyMatrix4(place(armMatrix('lowerarm01.' + s, turn))).y)
        let turn, best = -Infinity
        for (let lift = 0; up * SWING[L.pairs][pair][0] + lift <= Math.max(150 * D, up * SWING[L.pairs][pair][0]); lift += 9 * D) {
          const next = swing(SWING[L.pairs][pair], lift), y = lowest(next)
          if (y > best) { best = y; turn = next }
          if (y > ground) break
        }
        for (const n of names) m[L.copy[pair][ix[n]]] = place(GIRDLE.test(n) ? rel[n] : armMatrix(n, turn))
        ;(body.turns[pair] ??= {})[s] = turn
        const whole = turn.clone().multiply(rotation(upper))
        HELPS.forEach((t, h) => {
          m[ix[`help${pair}-${h}.${s}`]] = trunk.clone().multiply(move(socket.clone().add(d))).multiply(new Matrix4().makeRotationFromQuaternion(I.clone().slerp(whole, t))).multiply(move(S.clone().add(d).negate()))
        })
      }
      const first = swing(SWING[L.pairs][0])
      ;(body.turns[0] ??= {})[s] = first
      for (const n of names) if (!GIRDLE.test(n)) m[ix[n]] = chest.clone().multiply(armMatrix(n, first))
    }
  }
  m.forEach((x, i) => x && out.set(x.elements, i * 16))
  return out
}

Object.assign(exports, { poseArms })
}
__m['tail-pose.js'] = exports => {
const { Matrix4, Quaternion, Vector3 } = __req('three')

const V = a => new Vector3(...a), DOWN = new Vector3(0, -1, 0), X = new Vector3(1, 0, 0)
const LOWEST = [['root', .11], ['lowerleg01', .045], ['foot', .068], ['toe1-3', .014], ['toe3-3', .014], ['wrist', .022], ['lowerarm01', .03], ['head', .03], ['spine01', .1]]
const LEGS = [['upperleg01', 'lowerleg01', .085], ['lowerleg01', 'foot', .06], ['foot', 'toe3-1', .05]]

function off(p, a, b) {
  const d = b.clone().sub(a), t = Math.min(1, Math.max(0, p.clone().sub(a).dot(d) / (d.lengthSq() || 1)))
  return p.clone().sub(a.clone().addScaledVector(d, t))
}

function poseTail(body, made, out, bends = []) {
  const tail = made.info.tail
  if (!tail) return out
  const ix = body.ix, root = body.m[ix.root], at = V(tail.root).applyMatrix4(root)
  const joint = n => body.H[ix[n]].clone().applyMatrix4(body.m[ix[n]])
  const legs = [...'LR'].flatMap(s => LEGS.map(([a, b, r]) => [joint(`${a}.${s}`), joint(`${b}.${s}`), r]))
  const back = new Vector3(0, 0, -1).transformDirection(root), flat = V([back.x, 0, back.z])
  if (flat.length() < .35) flat.copy(new Vector3(0, -1, 0).transformDirection(root)).setY(0)
  flat.normalize()
  let floor = Infinity
  for (const [n, under] of LOWEST) for (const name of ix[n] === undefined ? [n + '.L', n + '.R'] : [n]) if (ix[name] !== undefined) floor = Math.min(floor, joint(name).y - under)
  const points = [at.clone()], n = tail.radius.length
  const dir = flat.clone().multiplyScalar(.8).addScaledVector(DOWN, .6).normalize()
  for (let i = 0; i < n; i++) {
    const h = tail.step, r = tail.fat?.[i] ?? tail.radius[i], along = (i + .5) / n
    const want = along < .62 ? DOWN : flat.clone().multiplyScalar(.9).add(new Vector3(0, .35, 0)).normalize()
    dir.lerp(want, Math.min(.5, h * (along < .62 ? 2.6 : 5))).normalize()
    const prev = points[i], p = prev.clone().addScaledVector(dir, h)
    for (let round = 0; round < 3; round++) {
      let moved = false
      if (p.y < floor + r) { p.y = floor + r; moved = true }
      if (i > 0) for (const [a, b, lr] of legs) {
        const d = off(p, a, b), gap = lr + r - d.length()
        if (gap > 0) { p.addScaledVector(flat, gap + .004); moved = true }
      }
      if (!moved) break
      p.sub(prev).setLength(h).add(prev)
    }
    if (p.y < floor + r) { // turn along the floor
      const y = floor + r - prev.y, run = Math.sqrt(Math.max(0, h * h - y * y))
      p.copy(prev).addScaledVector(flat, run); p.y = floor + r
    }
    dir.copy(p).sub(prev).normalize()
    points.push(p)
  }
  const side = X.clone().transformDirection(root), M = new Matrix4(), B = new Matrix4()
  bends.forEach((bend, g) => {
    if (!bend?.some(x => x)) return
    const from = Math.floor(n * g / 3), top = new Vector3(0, 1, 0).transformDirection(root)
    const q = new Quaternion().setFromAxisAngle(top, -bend[1] * Math.PI / 180).multiply(new Quaternion().setFromAxisAngle(side, bend[0] * Math.PI / 180))
    for (let i = from + 1; i <= n; i++) points[i].sub(points[from]).applyQuaternion(q).add(points[from])
    for (let i = from + 1; i <= n; i++) points[i].y = Math.max(points[i].y, floor + tail.radius[i - 1])
  })
  body.tailPoints = points
  for (let i = 0; i < n; i++) {
    const a = points[i], b = points[i + 1], up = a.clone().sub(b).normalize(), mid = a.clone().add(b).multiplyScalar(.5)
    const x = side.clone().addScaledVector(up, -side.dot(up)).normalize(), z = x.clone().cross(up)
    B.makeBasis(x, up, z).setPosition(mid)
    M.copy(B).multiply(new Matrix4().makeTranslation(-tail.root[0], -(tail.root[1] - (i + .5) * tail.step), -tail.root[2]))
    out.set(M.elements, (tail.first + i) * 16)
  }
  return out
}

Object.assign(exports, { poseTail })
}
__m['pose-format.js'] = exports => {

const SIDED = /^(girdle|shoulder|elbow|forearm|wrist|grip|fingers|hip|knee|ankle|toes|wing|wingElbow|wingWrist|wingTip|talon|pecFin|pecTip|ventFin|nape|skull|bite|aux(?:Root|Bend|Tip)2?)([LR])(~[12])?$/
const MID = /^(head|neck|chest|loin|body|height|root|jaw|eyes|tail[0-2]|dorsal|dorsalTip|caudal|spine(?:[0-9]|[12][0-9]|3[0-6])|free[12]|mirror)$/
const FLIP = { head: [1, 2], neck: [1, 2], chest: [1, 2], loin: [1, 2], body: [1, 2], root: [0], eyes: [1], tail0: [1], tail1: [1], tail2: [1] }

const round = (x, id) => id === 'root' ? Math.round(x * 1000) / 1000 : Math.round(x * 10) / 10

function parseEdit(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return
  const out = {}
  for (const [id, v] of Object.entries(o)) {
    if (!(SIDED.test(id) || MID.test(id)) || !Array.isArray(v) || !v.length || v.length > 9) continue
    if (!v.every(x => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= 360)) continue
    out[id] = v.map(x => round(x, id))
  }
  return Object.keys(out).length ? out : undefined
}
const otherSide = id => id.replace(SIDED, (_, j, s, p) => j + (s === 'L' ? 'R' : 'L') + (p ?? ''))
const flipped = (id, v) => v.map((x, i) => (/^(spine|dorsal|caudal)/.test(id) ? i>0 : FLIP[id]?.includes(i)) && x ? -x : x)

function mirrorEdit(edit = {}) {
  const out = {}
  for (const [id, v] of Object.entries(edit)) if (id !== 'mirror') out[otherSide(id)] = flipped(id, v)
  if (!edit.mirror?.[0]) out.mirror = [1]
  return Object.keys(out).length ? out : undefined
}

Object.assign(exports, { flipped, mirrorEdit, otherSide, parseEdit })
}
__m['joints.js'] = exports => {
const { Matrix4, Quaternion: Q, Vector3: V, Euler } = __req('three')
const { Pose, euler, angles, parts } = __req('pose.js')
const { hipOf, hipAt, bendOf, NOD } = __req('limits.js')
const spine = __req('spine.js')
const { poseArms } = __req('limbs-pose.js')
const { poseTail } = __req('tail-pose.js')
const { palm } = __req('animal.js')
const { fingerBone } = __req('limbs.js')

const D = Math.PI / 180, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = x => x > 180 ? x - 360 : x < -180 ? x + 360 : x
const side = id => /([LR])(~\d)?$/.exec(id)?.[1]
const pairOf = id => +(/~(\d)$/.exec(id)?.[1] ?? 0)
const bare = id => id.replace(/~\d$/, '').replace(/[LR]$/, '')
const k = s => s === 'L' ? 1 : -1
const ARM = ['shoulder', 'elbow', 'forearm', 'wrist']

function ball(q, s) {
  const a = hipOf(q, k(s)), b = [wrap(a[0] - 180), wrap(180 - a[1]), wrap(a[2] + 180)]
  return Math.abs(b[2]) < Math.abs(a[2]) - .01 ? b : a
}
const hand = q => angles(q) // [to the little finger, forearm turn, wrist bend], in the hand's order YXZ
const setHand = (q, x, y, z) => q.copy(euler(x, y, z))

const JOINT = {
  body: { read: p => angles(p.q.pelvis), write: (p, v) => p.q.pelvis.copy(euler(...v)) },
  root: { read: p => p.root.toArray(), write: (p, v) => p.root.fromArray(v) },
  loin: { read: (p, s, tab) => parts(p, tab).low, write: (p, v, s, tab) => trunk(p, v, parts(p, tab).high) },
  chest: { read: (p, s, tab) => parts(p, tab).high, write: (p, v, s, tab) => trunk(p, parts(p, tab).low, v) },
  neck: { read: p => angles(p.q.head, NOD), write: (p, v) => p.q.head.copy(euler(...v, NOD)) },
  girdle: { read: (p, s) => [...p.girdle[s]], write: (p, v, s) => { p.girdle[s] = [v[0], v[1]] } },
  shoulder: { read: (p, s) => ball(p.q['upperArm' + s], s), write: (p, v, s) => p.q['upperArm' + s].copy(hipAt(...v, k(s))) },
  elbow: { read: (p, s) => [-bendOf(p.q['foreArm' + s])], write: (p, v, s) => p.q['foreArm' + s].copy(euler(-v[0])) },
  forearm: { read: (p, s) => [k(s) * hand(p.q['hand' + s])[1]], write: (p, v, s) => { const a = hand(p.q['hand' + s]); setHand(p.q['hand' + s], a[0], k(s) * v[0], a[2]) } },
  wrist: { read: (p, s) => { const a = hand(p.q['hand' + s]); return [-k(s) * a[2], a[0]] }, write: (p, v, s) => { const a = hand(p.q['hand' + s]); setHand(p.q['hand' + s], v[1], a[1], -k(s) * v[0]) } },
  grip: { read: (p, s) => [p.gripPercent(s)], write: (p, v, s) => p.setGripPercent(s, clamp(v[0], 0, 100)) },
  hip: { read: (p, s) => ball(p.q['thigh' + s], s), write: (p, v, s) => p.q['thigh' + s].copy(hipAt(...v, k(s))) },
  knee: { read: (p, s) => [bendOf(p.q['shin' + s])], write: (p, v, s) => p.q['shin' + s].copy(euler(v[0])) },
  ankle: { read: (p, s) => { const a = angles(p.q['foot' + s]); return [a[0], k(s) * a[2]] }, write: (p, v, s) => { const a = angles(p.q['foot' + s]); p.q['foot' + s].copy(euler(v[0], a[1], k(s) * v[1])) } },
  toes: { read: (p, s) => [-angles(p.q['toes' + s])[0]], write: (p, v, s) => { const a = angles(p.q['toes' + s]); p.q['toes' + s].copy(euler(-v[0], a[1], a[2])) } }
}
function trunk(p, low, high) {
  p.rules.lock.lumbar = [...low]; p.rules.lock.thorax = [...high]
  p.q.chest.copy(euler(-p.auto.arms).multiply(euler(...low.map((x, i) => x + high[i]))))
}
const ORDER = ['root', 'body', 'loin', 'chest', 'neck', 'girdle', 'shoulder', 'elbow', 'forearm', 'wrist', 'grip', 'hip', 'knee', 'ankle', 'toes']

function writeAll(body, pose, edit, pair) {
  for (const j of ORDER) for (const s of /^(root|body|loin|chest|neck)$/.test(j) ? [''] : 'LR') {
    const v = edit[j + s + (pair ? '~' + pair : '')]
    if (v && (!pair || ARM.includes(j))) JOINT[j].write(pose, v, s, body.tab)
  }
  return pose
}
const poseOf = (body, base, edit = {}) => writeAll(body, edit.mirror?.[0] ? base.mirror() : base.clone(), edit, 0)
const pairPose = (body, base, edit, pair) => writeAll(body, poseOf(body, base, edit), edit, pair)

const JAW = { human: 40, deer: 30, mandrill: 60, baboon: 60, gorilla: 50, mammoth: 25, triceratops: 35 }
const share = row => spine.upTo(row)[4] // the part of a trunk bend that the lumbar spine does
const LUMBAR = { fore: share(spine.TRUNK.fore), back: share(spine.TRUNK.back), turn: share(spine.TRUNK.turn), side: share(spine.TRUNK.side) }
const M = (key, lo, hi) => ({ key, lo: Math.round(lo), hi: Math.round(hi) })
function movesOf(id, q) {
  const j = bare(id)
  if (j === 'neck') { const n = q.cervical.count / 7, c = (x, most) => clamp(x * n, -most, most); return [M('neckBend', c(-65, 150), c(60, 150)), M('neckTurn', c(-80, 150), c(80, 150)), M('neckLean', c(-50, 90), c(50, 90))] } // shared by the vertebrae; past these the three angles can no longer be told apart
  if (j === 'loin' || j === 'chest') {
    const low = j === 'loin', n = low ? q.lumbar.count / 5 : Math.max(12, q.ribs.pairs) / 12, at = p => (low ? LUMBAR[p] : 1 - LUMBAR[p]) * n
    return [M(j + 'Bend', -30 * at('back'), 45 * at('fore')), M(j + 'Turn', -40 * at('turn'), 40 * at('turn')), M(j + 'Lean', -50 * at('side'), 50 * at('side'))]
  }
  if (j === 'body') return [M('bodyPitch', -180, 180), M('bodyYaw', -180, 180), M('bodyRoll', -180, 180)]
  if (j === 'height') return [{ ...M('height', 0, 100), unit: 'cm' }]
  if (j === 'girdle') return [M('shrug', -10, 20), M('protract', -20, 20)]
  if (j === 'shoulder') return [M('armFlex', -60, 180), M('armSide', -30, 180), M('armTwist', -80, 90)]
  if (j === 'elbow') return [M('elbow', -5, 145)]
  if (j === 'forearm') return [M('forearm', -90, 90)]
  if (j === 'wrist') return [M('wristFlex', -70, 90), M('ulnar', -25, 43)]
  if (j === 'grip') return [{ ...M('grip', 0, 100), unit: '%' }]
  if (j === 'fingers') return Array.from({ length: q.fingers.count }, (_, i) => M(i ? 'finger' : 'thumb', -20, 90))
  if (j === 'hip') return [M('legFlex', -17, 125), M('legSide', -20, 45), M('legTwist', -47, 51)]
  if (j === 'knee') return [M('knee', -1, 150)]
  if (j === 'ankle') return [M('ankle', -40, 55), M('eversion', -30, 20)]
  if (j === 'toes') return [M('toes', -35, 60)]
  if (j === 'jaw') return [M('jaw', 0, JAW[q.head.kind])]
  if (j === 'eyes') return [M('lookUp', -30, 25), M('lookSide', -35, 35)]
  if (j.startsWith('tail')) { const up = j === 'tail0' ? [-30, 110] : [-60, 60]; return [M('tailUp', ...up), M('tailSide', -60, 60)] }
  return []
}
const storesOf = id => {
  const s = side(id), p = pairOf(id) ? '~' + pairOf(id) : ''
  if (id === 'body') return ['body', 'height']
  if (bare(id) === 'fingers') return ['grip' + s + p, 'fingers' + s + p]
  return [id]
}
function jointsOf(made) {
  const q = made.info.recipe, pairs = q.arms.pairs, out = ['body', 'loin', 'chest', 'neck', 'jaw', 'eyes']
  if (made.info.tail) out.push('tail0', 'tail1', 'tail2')
  for (const s of 'LR') out.push(...['girdle', ...ARM, 'fingers', 'hip', 'knee', 'ankle', 'toes'].map(j => j + s))
  for (let p = 1; p < pairs; p++) for (const s of 'LR') out.push(...ARM.map(j => j + s + '~' + p))
  return out
}

function jawBone(made) {
  const B = made.bones, row = made.info.names.length, J = Uint16Array.from(B.J)
  for (const m of made.info.pieces) if (m.kind === 'jaw' || m.kind === 'lowtooth')
    for (let i = m.start * 4; i < (m.start + m.count) * 4; i++) if (B.W[i]) J[i] = row
  made.bones = { ...B, J }
}

function jawSkin(made, J, W) {
  const share = made.info.jawSkin, row = made.info.names.length, head = made.info.limbs?.ix.head ?? made.info.names.indexOf('head')
  if (!share) return { J, W }
  const j2 = Uint16Array.from(J), w2 = Uint8Array.from(W)
  for (let i = 0; i < share.length; i++) {
    if (!share[i]) continue
    let at = -1, least = -1
    for (let c = i * 4; c < i * 4 + 4; c++) { if (w2[c] && j2[c] === head) at = c; else if (least < 0 || w2[c] < w2[least]) least = c }
    if (at < 0) continue
    const moved = Math.round(w2[at] * share[i])
    if (!moved) continue
    w2[at] -= moved; w2[at] += w2[least]; j2[least] = row; w2[least] = moved
  }
  return { J: j2, W: w2 }
}

const rotationOf = m => new Q().setFromRotationMatrix(m)
const about = (at, q) => new Matrix4().makeTranslation(at.x, at.y, at.z).multiply(new Matrix4().makeRotationFromQuaternion(q)).multiply(new Matrix4().makeTranslation(-at.x, -at.y, -at.z))
const turnDeg = (axis, deg) => new Q().setFromAxisAngle(axis, deg * D)

function fingerChains(body, made, s) {
  const count = made.info.recipe.fingers.count, n = new V(...palm(made.data, s)).normalize(), H = name => body.H[body.ix[name]]
  const list = count === 5
    ? [1, 2, 3, 4, 5].map(f => ({ names: [1, 2, 3].map(j => `finger${f}-${j}.${s}`), at: [1, 2, 3].map(j => H(`finger${f}-${j}.${s}`)), thumb: f === 1 }))
    : made.info.limbs.fingersAt[s].map(f => ({ names: [1, 2, 3].map(j => fingerBone(f, j, s)), at: f.joints.map(p => new V(...p)), thumb: f.k === 'T' }))
  for (const f of list) f.axis = f.at[2].clone().sub(f.at[0]).cross(n).normalize()
  return list
}
const SPREAD = { finger: [1, 1.2, .8], thumb: [.4, .8, 1] } // how a bend is shared by the three joints of a finger (ours)

function solvePose(body, made, base, edit = {}, eyes = []) {
  const L = made.info.limbs, names = made.info.names, pairs = made.info.recipe.arms.pairs, own = {}
  body.anchor = null
  for (let p = 1; p < pairs; p++) if (edit['free' + p]?.[0]) {
    const pose = pairPose(body, base, edit, p)
    body.anchor = null; body.solve(pose); own[p] = { pose, m: body.m.map(x => x.clone()) }
  }
  const pose = poseOf(body, base, edit)
  body.anchor = null; body.solve(pose)
  const M3 = poseArms(body, made, own)
  let M4 = new Float32Array((names.length + 3) * 16)
  M4.set(M3.subarray(0, Math.min(M3.length, names.length * 16)))
  if (made.info.tail) poseTail(body, made, M4, [0, 1, 2].map(g => edit['tail' + g]))
  const get = i => new Matrix4().fromArray(M4, i * 16), put = (i, m) => M4.set(m.elements, i * 16)
  for (const s of 'LR') for (let p = 0; p < pairs; p++) {
    const bend = edit['fingers' + s] // added hands bend their fingers as the first pair does, unless on their own
    const v = own[p] ? edit['fingers' + s + '~' + p] ?? bend : bend
    if (!v?.some(x => x)) continue
    const ix = n => p ? L.copy[p][L.ix[n]] : body.ix[n] ?? L.ix[n], d = new V(...(p ? L.shift[s][p] : [0, 0, 0]))
    fingerChains(body, made, s).forEach((f, i) => {
      if (!v[i]) return
      const rows = f.names.map(ix)
      let was = get(ix('wrist.' + s)), now = was.clone()
      rows.forEach((row, j) => {
        const mine = get(row), local = was.clone().invert().multiply(mine)
        now = now.multiply(local).multiply(about(f.at[j].clone().add(d), turnDeg(f.axis, v[i] * SPREAD[f.thumb ? 'thumb' : 'finger'][j])))
        was = mine; put(row, now)
      })
    })
  }
  const head = get(L ? L.ix.head : body.ix.head), N = names.length
  put(N, head.clone().multiply(about(new V(...made.info.jaw.axis), turnDeg(X, edit.jaw?.[0] ?? 0))))
  const [up = 0, to = 0] = edit.eyes ?? []
  for (let i = 0; i < 2; i++) {
    const eye = eyes[i], C = eye ? new V(...eye.C) : new V()
    const right = X.clone().applyAxisAngle(Y, eye?.yaw ?? 0)
    put(N + 1 + i, head.clone().multiply(about(C, turnDeg(Y, to).multiply(turnDeg(right, -up)))))
  }
  return { M: M4, pose, own }
}

function placed(body, made, solved, id) {
  const p = pairOf(id), s = side(id), L = made.info.limbs
  if (!L || !s || !ARM.includes(bare(id)) && bare(id) !== 'fingers') return new Matrix4()
  const name = (bare(id) === 'shoulder' ? 'upperarm01.' : bare(id) === 'elbow' ? 'lowerarm01.' : 'wrist.') + s
  const i = body.ix[name], at = p ? L.copy[p][L.ix[name]] : i, m = solved.own[p]?.m[i] ?? body.m[i], d = p ? L.shift[s][p] : [0, 0, 0]
  return new Matrix4().fromArray(solved.M, at * 16).multiply(new Matrix4().makeTranslation(...d)).multiply(m.clone().invert())
}

function followValues(body, made, solved, p) {
  const out = {}
  for (const s of 'LR') {
    const pose = solved.pose.clone(), turn = body.turns?.[p]?.[s]
    if (turn) pose.q['upperArm' + s].premultiply(turn)
    for (const j of ARM) out[j + s + '~' + p] = JOINT[j].read(pose, s).map(x => Math.round(x * 10) / 10)
  }
  return out
}

const CHILD = { girdle: 'collarbone', shoulder: 'upperarm01', elbow: 'lowerarm01', forearm: 'lowerarm01', wrist: 'wrist', fingers: 'wrist', hip: 'upperleg01', knee: 'lowerleg01', ankle: 'foot', toes: 'toe2-1' }
const END = { shoulder: 'lowerarm01', elbow: 'wrist', forearm: 'finger3-1', wrist: 'finger3-1', hip: 'lowerleg01', knee: 'foot', ankle: 'toe3-1' }

function headOf(made) {
  if (made.headRest) return made.headRest
  const mid = new V(), chin = new V(); let n = 0, far = -1e9
  for (const piece of made.info.pieces) {
    if (piece.kind === 'skull') for (let i = piece.start; i < piece.start + piece.count; i++, n++) mid.add(new V().fromArray(made.bones.P, i * 3))
    if (piece.kind === 'jaw') for (let i = piece.start; i < piece.start + piece.count; i++) { const p = new V().fromArray(made.bones.P, i * 3); if (p.z - p.y > far) { far = p.z - p.y; chin.copy(p) } }
  }
  made.chin = chin
  return made.headRest = mid.divideScalar(n || 1)
}

function points(body, made, solved, eyes) {
  const L = made.info.limbs, N = made.info.names.length
  const m = i => new Matrix4().fromArray(solved.M, i * 16)
  const bone = (name, p = 0) => {
    const i = body.ix[name] ?? L?.ix[name], s = name.at(-1)
    return p ? { row: L.copy[p][L.ix[name]], rest: body.H[i].clone().add(new V(...L.shift[s][p])) } : { row: i, rest: body.H[i].clone() }
  }
  const at = (name, p) => { const b = bone(name, p); return b.rest.applyMatrix4(m(b.row)) }
  const carried = (name, rest) => rest.clone().applyMatrix4(m(body.ix[name]))
  const T = body.tab, first = n => 'v.' + n, neckBase = first(T.NECK_BONES[0]), loinBase = first(T.TRUNK_BONES[0]), chestBase = first(T.TRUNK_BONES[T.LUMBAR + 1])
  headOf(made)
  const collar = s => { const [a, b] = made.rig.sides[s].collar.map(p => new V(k(s) * p[0], p[1], p[2])); return [a, b] }
  const eyeMid = eyes.length ? new V(...eyes[0].C).add(new V(...(eyes[1] ?? eyes[0]).C)).multiplyScalar(.5) : made.headRest.clone()
  const tail = body.tailPoints, cut = g => tail ? Math.floor((tail.length - 1) * g / 3) : 0
  const ends = id => {
    const j = bare(id), s = side(id), p = pairOf(id)
    if (j === 'body') return [at('root'), at(neckBase)]
    if (j === 'loin') return [at(loinBase), at(chestBase)]
    if (j === 'chest') return [at(chestBase), at(neckBase)]
    if (j === 'neck') return [at(neckBase), carried('head', made.headRest)]
    if (j === 'head') return [carried('head', made.headRest), carried('head', made.headRest)]
    if (j === 'jaw') return [carried('head', new V(...made.info.jaw.axis)), made.chin.clone().applyMatrix4(m(N))]
    if (j === 'eyes') { const c = carried('head', eyeMid.clone().add(new V(0, 0, .02))); return [c, c.clone().add(new V(0, 0, .14).applyQuaternion(rotationOf(m(N + 1))))] }
    if (j.startsWith('tail')) { const g = +j[4]; return [tail[cut(g)].clone(), tail[cut(g + 1)].clone()] }
    if (j === 'girdle') { const [a, b] = collar(s), c = m(body.ix['collarbone.' + s]); return [a.clone().add(b).multiplyScalar(.5).applyMatrix4(c), at('upperarm01.' + s)] }
    if (j === 'toes') { const b = bone('toe2-1.' + s); return [at('toe2-1.' + s), b.rest.add(new V(0, 0, .08)).applyMatrix4(m(b.row))] }
    if (j === 'fingers') return [at('finger3-1.' + s, p), at('finger3-3.' + s, p)] // the standard middle finger's place, also with another count
    if (j === 'forearm') return [at('lowerarm01.' + s, p).lerp(at('wrist.' + s, p), .55), at('finger3-1.' + s, p)]
    return [at(CHILD[j] + '.' + s, p), at(END[j] + '.' + s, p)]
  }
  return { m, at, bone, ends, carried, chestBase, loinBase }
}

function dots(body, made, solved, eyes) {
  const P = points(body, made, solved, eyes)
  return [...jointsOf(made), 'head'].map(id => ({ id, at: P.ends(id)[0].toArray() }))
}

function gizmo(body, made, solved, base, edit, eyes, id) {
  if (!jointsOf(made).includes(id)) return null
  const P = points(body, made, solved, eyes), q = made.info.recipe, s = side(id), p = pairOf(id), j = bare(id)
  const free = p ? !!edit.free1?.[0] && p === 1 || !!edit['free' + p]?.[0] : true
  const pose = p && free ? solved.own[p].pose : solved.pose
  const before = poseOf(body, base, edit.mirror ? { mirror: edit.mirror } : {})
  const follow = p && !free ? followValues(body, made, solved, p) : null
  const raw = {}, moves = []
  const X_ = placed(body, made, solved, id), turn = rotationOf(X_)
  const W = pose.world(), [pivot, end] = P.ends(id), along = end.clone().sub(pivot)
  const add = (store, i, move, v, offset, start, axis, at = pivot, to = along, ref2) => {
    const long = to.length()
    let ref = to.clone().addScaledVector(axis, -to.dot(axis))
    if (ref.length() < .35 * long) { ref = (ref2 ?? Z).clone().addScaledVector(axis, -(ref2 ?? Z).dot(axis)); if (ref.length() < .3) ref = X.clone().addScaledVector(axis, -X.dot(axis)) }
    moves.push({ id: store, i, ...move, v: v + offset, offset, from: start + offset, at: at.toArray(), axis: axis.toArray(), ref: ref.normalize().toArray(), len: clamp(long * .62, .06, .24) })
  }
  const E = (a, order) => new Q().setFromEuler(new Euler(a[0] * D, a[1] * D, a[2] * D, order))
  const world = (parent, local) => local.clone().applyQuaternion(parent ? W[parent] : new Q()).applyQuaternion(turn).normalize()
  for (const store of storesOf(id)) {
    const name = bare(store), moves_ = movesOf(store, q)
    if (store === 'height') { raw.height = edit.height ?? [0]; moves_.forEach((mv, i) => moves.push({ id: store, i, ...mv, v: raw.height[i], offset: 0, from: 0 })); continue }
    if (name === 'jaw' || name === 'eyes' || name.startsWith('tail') || name === 'fingers') {
      const n = moves_.length, v = Array.from({ length: n }, (_, i) => edit[store]?.[i] ?? (p && !free ? edit['fingers' + s]?.[i] ?? 0 : 0))
      raw[store] = v
      const head = rotationOf(P.m(body.ix.head))
      moves_.forEach((mv, i) => {
        if (name === 'jaw') add(store, i, mv, v[i], q.jaw.open, 0, X.clone().applyQuaternion(head))
        else if (name === 'eyes') add(store, i, mv, v[i], 0, 0, (i ? Y.clone() : X.clone().negate()).applyQuaternion(head))
        else if (name === 'fingers') {
          const f = fingerChains(body, made, s)[i], L = made.info.limbs, d = new V(...(p ? L.shift[s][p] : [0, 0, 0]))
          const rowOf = n2 => { const r = body.ix[f.names[n2]] ?? L.ix[f.names[n2]]; return p ? L.copy[p][r] : r }
          const a = f.axis.clone().applyQuaternion(rotationOf(P.m(P.bone('wrist.' + s, p).row)))
          const at = f.at[0].clone().add(d).applyMatrix4(P.m(rowOf(0))), tip = f.at[2].clone().add(d).applyMatrix4(P.m(rowOf(2)))
          add(store, i, mv, v[i], 0, 0, a, at, tip.sub(at))
        } else {
          const root = rotationOf(P.m(body.ix.root))
          add(store, i, mv, v[i], 0, 0, (i ? Y.clone() : X.clone()).applyQuaternion(root))
        }
      })
      continue
    }
    const values = follow ? follow[store] ?? JOINT[name].read(pose, s, body.tab) : JOINT[name].read(pose, s, body.tab)
    const v = edit[store] && free ? edit[store] : values
    const start = JOINT[name].read(before, s, body.tab)
    raw[store] = v.map(x => Math.round(x * 10) / 10)
    moves_.forEach((mv, i) => {
      let parent = null, axis
      if (name === 'shoulder' || name === 'hip') {
        parent = name === 'hip' ? 'pelvis' : 'chest'
        const e = E([-v[0], 0, 0], 'XZY'), f = e.clone().multiply(E([0, 0, k(s) * v[1]], 'XZY'))
        axis = i === 0 ? X.clone().negate() : i === 1 ? Z.clone().applyQuaternion(e).multiplyScalar(k(s)) : Y.clone().applyQuaternion(f).multiplyScalar(k(s))
      } else if (name === 'neck') {
        parent = 'chest'
        const e = E([v[0], 0, 0], 'XZY'), f = e.clone().multiply(E([0, 0, v[2]], 'XZY'))
        axis = i === 0 ? X.clone() : i === 1 ? Y.clone().applyQuaternion(f) : Z.clone().applyQuaternion(e)
      } else if (name === 'body' || name === 'loin' || name === 'chest') {
        parent = name === 'body' ? null : 'pelvis'
        const y = E([0, v[1], 0], 'YXZ'), x = y.clone().multiply(E([v[0], 0, 0], 'YXZ'))
        axis = i === 0 ? X.clone().applyQuaternion(y) : i === 1 ? Y.clone() : Z.clone().applyQuaternion(x)
        if (name === 'chest') axis.applyQuaternion(E(parts(pose, body.tab).low, 'YXZ'))
      } else if (name === 'elbow') { parent = 'upperArm' + s; axis = X.clone().negate() }
      else if (name === 'knee') { parent = 'thigh' + s; axis = X.clone() }
      else if (name === 'forearm') { parent = 'foreArm' + s; axis = Y.clone().multiplyScalar(k(s)) }
      else if (name === 'wrist') {
        parent = 'foreArm' + s
        const a = hand(pose.q['hand' + s]), y = E([0, a[1], 0], 'YXZ'), x = y.clone().multiply(E([a[0], 0, 0], 'YXZ'))
        axis = i === 0 ? Z.clone().applyQuaternion(x).multiplyScalar(-k(s)) : X.clone().applyQuaternion(y)
      } else if (name === 'ankle') {
        parent = 'shin' + s
        const a = angles(pose.q['foot' + s]), y = E([0, a[1], 0], 'YXZ'), x = y.clone().multiply(E([a[0], 0, 0], 'YXZ'))
        axis = i === 0 ? X.clone().applyQuaternion(y) : Z.clone().applyQuaternion(x).multiplyScalar(k(s))
      } else if (name === 'toes') { parent = 'foot' + s; axis = X.clone().negate().applyQuaternion(E([0, angles(pose.q['toes' + s])[1], 0], 'YXZ')) }
      else if (name === 'girdle') { parent = 'chest'; axis = i === 0 ? Z.clone().multiplyScalar(k(s)) : Y.clone().multiplyScalar(-k(s)) }
      else if (name === 'grip') { moves.push({ id: store, i, ...mv, v: v[i], offset: 0, from: start[i] }); return }
      add(store, i, mv, v[i], 0, start[i], world(parent, axis))
    })
  }
  return { id, moves, raw, pair: p, free, follow }
}

const HANDLE = /^(head|body|(wrist|elbow)[LR](~\d)?|(ankle|knee)[LR])$/
const arc = (o, a, b) => new Q().setFromUnitVectors(a.clone().sub(o).normalize(), b.clone().sub(o).normalize())

const over = (x, was, m) => m ? Math.max(0, Math.min(m.lo, was) - x, x - Math.max(m.hi, was)) : 0
const held = (v, was, moves) => v.map((x, i) => moves[i] ? clamp(x, Math.min(moves[i].lo, was[i]), Math.max(moves[i].hi, was[i])) : x)
function fitting(v, was, moves) {
  const other = [wrap(v[0] - 180), wrap(180 - v[1]), wrap(v[2] + 180)]
  const cost = x => x.reduce((s, y, i) => s + over(y, was[i], moves[i]) * 1000 + Math.abs(wrap(y - was[i])), 0)
  return cost(other) < cost(v) ? other : v
}

function pull(body, pose, id, to, floor) {
  const j = bare(id), s = side(id), w = body.solve(pose)
  if (id === 'head') {
    const o = body.at('v.' + body.tab.NECK_BONES[0]), h = body.carry('head', body.headRest), d = arc(o, h, to)
    pose.q.head.copy(w.chest.clone().invert().multiply(d).multiply(w.head))
  } else if (id === 'body') {
    const by = to.clone().sub(body.at('root'))
    by.y = Math.max(by.y, floor + .12 - body.at('root').y)
    body.planted(pose, () => { pose.root.x += by.x; pose.root.z += by.z })
    body.sink(pose, new V(0, by.y, 0))
  } else if (j === 'wrist') {
    to.y = Math.max(to.y, floor + .03)
    let last = Infinity
    for (let n = 0; n < 4; n++) { const miss = body.reach(pose, 'arm', s, to); if (miss > last - .003 || miss < .003) break; last = miss }
  } else if (j === 'ankle') {
    const low = floor + body['ankle' + s], near = to.y < low + .03, was = w['foot' + s].clone()
    if (near) to.y = low
    pose.pin[s] = near
    body.reach(pose, 'leg', s, to)
    body.holdFoot(pose, s, was)
  } else { // elbow and knee swing round the line from shoulder to hand, hip to ankle; the far end stays
    const arm = j === 'elbow', endName = (arm ? 'wrist.' : 'foot.') + s
    const end = body.at(endName), far = w[(arm ? 'hand' : 'foot') + s].clone()
    body.reach(pose, arm ? 'arm' : 'leg', s, end, to, arm ? null : far)
    if (!arm) body.holdFoot(pose, s, far) // the sole keeps the way it lay; a hand stays as the wrist had it
  }
  body.solve(pose)
}

function drag(body, made, base, edit, eyes, state, { id, to, limits = true, floor }) {
  const p = pairOf(id), j = bare(id), s = side(id), q = made.info.recipe
  if (!state) {
    let now = { ...edit }
    const solved = solvePose(body, made, base, now, eyes)
    if (p && !now['free' + p]?.[0]) now = { ...now, ...followValues(body, made, solved, p), ['free' + p]: [1] }
    const pose = p ? pairPose(body, base, now, p) : poseOf(body, base, now)
    const ids = p ? ARM.flatMap(a => 'LR'.split('').map(side => a + side))
      : ['root', 'body', 'loin', 'chest', 'neck', ...'LR'.split('').flatMap(side => ['girdle', ...ARM, 'hip', 'knee', 'ankle', 'toes'].map(a => a + side))]
    const start = Object.fromEntries(ids.map(i => [i, JOINT[bare(i)].read(pose, side(i), body.tab)]))
    state = { pose, start, edit: now, ids, anchor: null, placed: placed(body, made, solved, id) }
  }
  body.headRest = headOf(made)
  const limitsWere = body.limits
  body.limits = false
  const want = new V(...to), arm = made.info.limbs && s && /^(wrist|elbow)/.test(j)
  let aim = want.clone().applyMatrix4(state.placed.clone().invert()), out = state.edit, best = null
  for (let round = 0; round < (arm ? 8 : 1); round++) {
    body.anchor = state.anchor
    pull(body, state.pose, id.replace(/~\d$/, ''), aim.clone(), floor)
    state.anchor = body.anchor
    out = { ...state.edit }
    for (const i of state.ids) {
      const was = state.start[i], name = bare(i)
      let v = JOINT[name].read(state.pose, side(i), body.tab)
      if (name === 'shoulder' || name === 'hip') v = fitting(v, was, movesOf(i, q))
      if (!v.some((x, n) => Math.abs(i === 'root' ? x - was[n] : wrap(x - was[n])) > (i === 'root' ? .0005 : .15))) continue
      if (limits && i !== 'root' && name !== 'body') v = held(v, was, movesOf(i, q))
      out[p ? i + '~' + p : i] = v.map(x => Math.round(x * (i === 'root' ? 1000 : 10)) / (i === 'root' ? 1000 : 10))
    }
    if (!arm) break
    const solved = solvePose(body, made, base, out, eyes)
    state.placed = placed(body, made, solved, id)
    const name = (j === 'wrist' ? 'wrist.' : 'lowerarm01.') + s, i = body.ix[name], row = p ? made.info.limbs.copy[p][i] : i
    const miss = want.clone().sub(body.H[i].clone().add(new V(...(p ? made.info.limbs.shift[s][p] : [0, 0, 0]))).applyMatrix4(new Matrix4().fromArray(solved.M, row * 16)))
    if (!best || miss.length() < best.miss) best = { miss: miss.length(), out }
    if (miss.length() < .01) break
    aim.addScaledVector(miss, .6)
  }
  if (best) out = best.out
  body.limits = limitsWere
  return { state, edit: out }
}

Object.assign(exports, { HANDLE, JAW, dots, drag, followValues, gizmo, jawBone, jawSkin, jointsOf, movesOf, pairPose, poseOf, solvePose, storesOf })
}
__m['collar.js'] = exports => {

const aboveNeck = (rest, i, at) => Math.abs(rest[i * 3]) < .13 ? rest[i * 3 + 1] - (at.y - .7 * Math.max(0, rest[i * 3 + 2] - at.z)) : -1

function cutHead(mesh, base, above) {
  const size = mesh.extra ? mesh.extra.length / (mesh.P.length / 3) : 0
  const P = Array.from(mesh.P), J = Array.from(mesh.J), W = Array.from(mesh.W), extra = mesh.extra ? Array.from(mesh.extra) : null, F = []
  const made = new Map()
  const add = (p, weights, more) => {
    P.push(...p)
    const top = Object.entries(weights).sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((s, x) => s + x[1], 0) || 1
    let left = 255
    for (let k = 0; k < 4; k++) { const w = k === 0 ? 0 : top[k] ? Math.round(top[k][1] / all * 255) : 0; J.push(top[k] ? +top[k][0] : 0); W.push(w); left -= w }
    W[W.length - 4] = left
    if (extra) extra.push(...more)
    return P.length / 3 - 1
  }
  const weightsOf = (a, share, out = {}) => { for (let k = 0; k < 4; k++) if (W[a * 4 + k]) out[J[a * 4 + k]] = (out[J[a * 4 + k]] ?? 0) + W[a * 4 + k] * share; return out }
  const moreOf = a => extra ? extra.slice(a * size, a * size + size) : []
  const corner = a => [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]]
  const between = (a, b, ha, hb) => { // the point of the edge a-b on the cut; a is below, b above
    const key = a + '_' + b; let v = made.get(key)
    if (v === undefined) {
      const t = ha / (ha - hb), pa = corner(a), pb = corner(b)
      v = add(pa.map((x, c) => x + (pb[c] - x) * t), weightsOf(b, t, weightsOf(a, 1 - t)), moreOf(t < .5 ? a : b))
      made.set(key, v)
    }
    return v
  }
  for (let i = 0; i < mesh.F.length; i += 3) {
    const t = [mesh.F[i], mesh.F[i + 1], mesh.F[i + 2]]
    const h = t.map(v => v < base ? above(v) : -1), n = h.filter(x => x > 0).length
    if (!n) { F.push(...t); continue }
    if (n === 3) continue
    const k = h.findIndex(x => (x > 0) === (n === 1)), [a, b, c] = [0, 1, 2].map(j => t[(k + j) % 3]), [ha, hb, hc] = [0, 1, 2].map(j => h[(k + j) % 3])
    if (n === 1) { const ab = between(b, a, hb, ha), ca = between(c, a, hc, ha); F.push(ab, b, c, ab, c, ca) }
    else { const ab = between(a, b, ha, hb), ac = between(a, c, ha, hc); F.push(a, ab, ac) }
  }
  return { ...mesh, P: Float32Array.from(P), J: mesh.J.constructor.from(J), W: Uint8Array.from(W), F: Uint32Array.from(F), ...(extra && { extra: Float32Array.from(extra) }) }
}

Object.assign(exports, { aboveNeck, cutHead })
}
__m['hide.js'] = exports => {

const HIDES = { stone: ['#85858c', '#6c6c78', '#aaa69c'], moss: ['#6f7446', '#585f3a', '#a9a878'], deep: ['#44618a', '#364d72', '#8c9fae'],
  violet: ['#735787', '#5d4876', '#a592a8'], rust: ['#9a553c', '#7b4332', '#bd9272'], bone: ['#cfc7b2', '#a79f8c', '#e6e1d2'] } // main, cover, belly
const HIDE_IDS = Object.keys(HIDES)

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const gauss = x => Math.exp(-x * x)
const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer }
const base64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s) }

function topology(P, F) {
  const seen = new Map(), id = new Int32Array(P.length / 3)
  for (let i = 0; i < id.length; i++) { const k = Math.round(P[i * 3] * 2e4) + ',' + Math.round(P[i * 3 + 1] * 2e4) + ',' + Math.round(P[i * 3 + 2] * 2e4); if (!seen.has(k)) seen.set(k, seen.size); id[i] = seen.get(k) }
  const n = seen.size, link = Array.from({ length: n }, () => new Set()), first = new Int32Array(n)
  for (let i = id.length - 1; i >= 0; i--) first[id[i]] = i
  for (let i = 0; i < F.length; i += 3) for (let c = 0; c < 3; c++) { const a = id[F[i + c]], b = id[F[i + (c + 1) % 3]]; if (a !== b) { link[a].add(b); link[b].add(a) } }
  const tri = Int32Array.from(F, i => id[i])
  return { id, n, first, link: link.map(s => [...s]), tri }
}
function normalsOf(Q, top) {
  const N = new Float64Array(Q.length), F = top.tri
  for (let i = 0; i < F.length; i += 3) {
    const a = F[i] * 3, b = F[i + 1] * 3, c = F[i + 2] * 3
    const ux = Q[b] - Q[a], uy = Q[b + 1] - Q[a + 1], uz = Q[b + 2] - Q[a + 2], vx = Q[c] - Q[a], vy = Q[c + 1] - Q[a + 1], vz = Q[c + 2] - Q[a + 2]
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
    for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z }
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l }
  return N
}
function relax(Q, top, w, rounds, back = 0) {
  const { link } = top, move = k => {
    const was = Q.slice()
    for (let a = 0; a < top.n; a++) {
      const l = link[a]; if (!w[a] || !l.length) continue
      for (let d = 0; d < 3; d++) { let s = 0; for (const b of l) s += was[b * 3 + d]; Q[a * 3 + d] = was[a * 3 + d] + k * w[a] * (s / l.length - was[a * 3 + d]) }
    }
  }
  for (let r = 0; r < rounds; r++) { move(.6); if (back) move(-back) }
}

function envelope(Q, list, y0, y1) {
  const step = .012, n = Math.ceil((y1 - y0) / step) + 1, sigma = .03, rows = []
  for (let j = 0; j < n; j++) {
    const y = y0 + j * step
    let zlo = 9, zhi = -9
    for (const a of list) if (Math.abs(Q[a * 3 + 1] - y) < .02 && Math.abs(Q[a * 3]) < .06) { zlo = Math.min(zlo, Q[a * 3 + 2]); zhi = Math.max(zhi, Q[a * 3 + 2]) }
    rows.push({ y, z: zhi > zlo ? (zlo + zhi) / 2 : null })
  }
  for (const r of rows) if (r.z === null) r.z = rows.find(x => x.z !== null)?.z ?? 0
  const zs = rows.map((r, j) => { let s = 0, t = 0; rows.forEach((o, k) => { const g = gauss((k - j) * step / .05); s += g * o.z; t += g }); return s / t })
  rows.forEach((r, j) => {
    r.z = zs[j]
    const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0]
    for (const a of list) {
      const dy = Q[a * 3 + 1] - r.y; if (Math.abs(dy) > 2.2 * sigma) continue
      const x = Q[a * 3], z = Q[a * 3 + 2] - r.z, g = gauss(dy / sigma), t = Math.atan2(Math.abs(x), z), f = [1, Math.cos(t), Math.cos(2 * t)], rad = Math.hypot(x, z)
      for (let i = 0; i < 3; i++) { v[i] += g * f[i] * rad; for (let k = 0; k < 3; k++) M[i][k] += g * f[i] * f[k] }
    }
    for (let i = 0; i < 3; i++) M[i][i] += 1e-6
    for (let i = 0; i < 3; i++) for (let k = i + 1; k < 3; k++) { const f = M[k][i] / M[i][i]; for (let c = i; c < 3; c++) M[k][c] -= f * M[i][c]; v[k] -= f * v[i] }
    r.c = [0, 0, 0]; for (let i = 2; i >= 0; i--) { let s = v[i]; for (let k = i + 1; k < 3; k++) s -= M[i][k] * r.c[k]; r.c[i] = s / M[i][i] }
  })
  return (x, y, z) => {
    const f = clamp((y - y0) / step, 0, n - 1.001), j = Math.floor(f), u = f - j, A = rows[j], B = rows[j + 1], mix = (a, b) => a + (b - a) * u
    const at = mix(A.z, B.z), t = Math.atan2(Math.abs(x), z - at), rad = mix(A.c[0], B.c[0]) + mix(A.c[1], B.c[1]) * Math.cos(t) + mix(A.c[2], B.c[2]) * Math.cos(2 * t)
    const l = Math.hypot(x, z - at) || 1
    return [x / l * rad, at + (z - at) / l * rad]
  }
}

const cache = new WeakMap()
function prepare(data) {
  let got = cache.get(data); if (got) return got
  const at = data.parts.findIndex(p => p.name === 'skin' && p.face), part = data.parts[at]
  const q = new Uint16Array(bytes(part.p)), P = Float64Array.from(q, (v, i) => part.lo[i % 3] + v / 65535 * part.size[i % 3])
  const J = new Uint8Array(bytes(part.j)), W = new Uint8Array(bytes(part.w)), F = part.count < 65536 ? new Uint16Array(bytes(part.f)) : new Uint32Array(bytes(part.f))
  const top = topology(P, F), n = top.n, Q = new Float64Array(n * 3)
  for (let a = 0; a < n; a++) for (let d = 0; d < 3; d++) Q[a * 3 + d] = P[top.first[a] * 3 + d]
  const bone = Object.fromEntries(data.bones.map(b => [b.name, b]))
  const share = re => { const hit = data.bones.map(b => re.test(b.name)), o = new Float64Array(n); for (let a = 0; a < n; a++) { const i = top.first[a]; let s = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (hit[J[k]]) s += W[k]; o[a] = s / 255 } return o }
  const arm = share(/^(upperarm|lowerarm|wrist|finger)/), head = share(/^head$/)
  const eyes = data.parts.find(p => p.name === 'eyes')
  const eye = [eyes.size[0] / 2 - .0145, eyes.lo[1] + eyes.size[1] / 2, eyes.lo[2] + eyes.size[2] / 2 + .002] // left eye; the right one mirrors it
  const hip = bone['upperleg01.L'].head, knee = bone['lowerleg01.L'].head, neck = bone.neck01.head
  const yLow = hip[1] - .45 * (hip[1] - knee[1]), yTop = neck[1] - .035

  const cover = new Float64Array(n)
  for (let a = 0; a < n; a++) {
    const x = Math.abs(Q[a * 3]), y = Q[a * 3 + 1]
    const low = yLow - .55 * clamp(x - .09, -.06, .08)
    const height = smooth(y, low - .08, low + .06) * (1 - smooth(y, yTop - .045, yTop + .03))
    cover[a] = height * (1 - smooth(arm[a], .25, .8)) * (1 - head[a])
    if (y > neck[1] - .2) cover[a] *= 1 - smooth(x, bone['upperarm01.L'].head[0] - .045, bone['upperarm01.L'].head[0] + .005)
  }

  const trunk = []; for (let a = 0; a < n; a++) if (arm[a] < .3 && head[a] < .5 && Q[a * 3 + 1] > hip[1] - .02 && Q[a * 3 + 1] < yTop + .05 && Math.abs(Q[a * 3]) < .24) trunk.push(a)
  const shell = envelope(Q, trunk.filter(a => Q[a * 3 + 1] < neck[1] - .09 ? true : Math.abs(Q[a * 3]) < .13), hip[1] - .03, yTop + .06)
  for (const a of trunk) {
    const x = Q[a * 3], y = Q[a * 3 + 1], z = Q[a * 3 + 2], [sx, sz] = shell(x, y, z)
    const t = smooth(cover[a], .05, .9) * smooth(y, hip[1] - .02, hip[1] + .06) * (1 - smooth(y, yTop - .07, yTop + .02))
    Q[a * 3] = x + (sx - x) * t; Q[a * 3 + 2] = z + (sz - z) * t
  }
  relax(Q, top, cover.map(c => Math.min(1, c * 1.5)), 40, .62)
  const under = new Float64Array(n)
  for (let a = 0; a < n; a++) under[a] = (1 - smooth(Math.abs(Q[a * 3]), .045, .1)) * smooth(Q[a * 3 + 1], hip[1] - .17, hip[1] - .09) * (1 - smooth(Q[a * 3 + 1], hip[1] + .09, hip[1] + .15)) * (arm[a] < .3 ? 1 : 0)
  relax(Q, top, under, 90)
  relax(Q, top, under, 30, .62)

  let N = normalsOf(Q, top)
  const crest = new Float64Array(n)
  for (let a = 0; a < n; a++) {
    const x = Q[a * 3], y = Q[a * 3 + 1], behind = smooth(-N[a * 3 + 2], .25, .8)
    let out = .007 * cover[a]
    const ridge = gauss(x / .017) * behind * smooth(y, hip[1] + .02, hip[1] + .1) * (1 - arm[a]), tooth = ((y / .052) % 1 + 1) % 1
    const spike = ridge * (.004 + .02 * (tooth < .75 ? tooth / .75 : (1 - tooth) / .25))
    crest[a] = ridge
    for (let d = 0; d < 3; d++) Q[a * 3 + d] += N[a * 3 + d] * out
    Q[a * 3 + 2] -= spike; Q[a * 3 + 1] -= spike * .25
  }

  const claw = new Float64Array(n)
  for (let a = 0; a < n; a++) {
    if (head[a] < .02) continue
    const k = head[a], x = Q[a * 3], y = Q[a * 3 + 1] - eye[1], z = Q[a * 3 + 2], ax = Math.abs(x), side = Math.sign(x)
    const front = smooth(z, eye[2] - .045, eye[2] - .012)
    const brow = gauss((y - .025 - .25 * (ax - .02)) / .012) * gauss((ax - .028) / .026) * front
    Q[a * 3 + 2] += .011 * brow * k; Q[a * 3 + 1] += .002 * brow * k
    const nose = gauss(ax / .022) * smooth(y, -.058, -.044) * (1 - smooth(y, -.014, .008)) * front
    Q[a * 3 + 2] -= Math.max(0, z - (eye[2] + .004)) * .85 * nose * k
    const lips = gauss((y + .071) / .013) * (1 - smooth(ax, .026, .042)) * front
    Q[a * 3 + 2] += (eye[2] + .012 - z) * .45 * lips * k
    const slit = gauss((y + .071) / .0045) * (1 - smooth(ax, .032, .046)) * front
    Q[a * 3 + 2] -= .003 * slit * k; crest[a] = Math.max(crest[a], slit * 1.4 * k, brow * .55 * k)
    const cheek = gauss((y + .022) / .016) * gauss((ax - .052) / .018) * front
    Q[a * 3] += side * .006 * cheek * k; Q[a * 3 + 2] += .004 * cheek * k
    const out = smooth(ax, .07, .084) * (1 - smooth(z, eye[2] - .06, eye[2] - .035)) * smooth(y, -.07, -.045) * (1 - smooth(y, .045, .065))
    Q[a * 3] -= side * Math.max(0, ax - .072) * .55 * out * k
    const ear = smooth(ax, .07, .082) * (1 - smooth(z, eye[2] - .075, eye[2] - .05)) * smooth(y, -.05, -.03) * (1 - smooth(y, .035, .055))
    if (ear) { const up = smooth(y, -.005, .03) * ear; Q[a * 3 + 1] += .042 * up * up * k; Q[a * 3 + 2] -= .03 * up * up * k; Q[a * 3] += side * .008 * up * k }
    const top_ = gauss(x / .012) * smooth(y, .045, .08), wave = .5 + .5 * Math.cos((Q[a * 3 + 2] - y) / .03 * 6.283)
    Q[a * 3 + 1] += .008 * top_ * wave * k; crest[a] = Math.max(crest[a], top_ * k)
  }

  for (let a = 0; a < n; a++) {
    const i = top.first[a], y = P[i * 3 + 1] - eye[1], z = P[i * 3 + 2] - eye[2]
    if (head[a] < .5 || Math.abs(P[i * 3]) > .027 || y < -.084 || y > -.056 || z > -.002 || z < -.035) continue
    for (let b = 0; b < n; b++) { const k = top.first[b]; if (Math.abs(P[k * 3] - P[i * 3]) < .006 && Math.abs(P[k * 3 + 1] - P[i * 3 + 1]) < .004 && P[k * 3 + 2] > P[i * 3 + 2] + .008) { claw[a] = 2; break } }
  }

  for (const side of 'LR') for (const [name, long] of [...[1, 2, 3, 4, 5].map(f => [`finger${f}-3.${side}`, .016]), ...[1, 2, 3, 4, 5].map(f => [`toe${f}-1.${side}`, .013])]) {
    const b = bone[name]; if (!b?.tail) continue
    const i0 = data.bones.indexOf(b), d = b.tail.map((v, c) => v - b.head[c]), l = Math.hypot(...d), u = d.map(v => v / l), mine = []
    for (let a = 0; a < n; a++) { const i = top.first[a]; let w = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (J[k] === i0) w += W[k]; if (w > 90) { const r = [0, 1, 2].map(c => Q[a * 3 + c] - b.head[c]); mine.push([a, r, r[0] * u[0] + r[1] * u[1] + r[2] * u[2]]) } }
    if (!mine.length) continue
    const end = Math.max(...mine.map(m => m[2]))
    for (const [a, r, t] of mine) {
      const s = smooth(t, end - .015, end - .002); if (!s) continue
      claw[a] = Math.max(claw[a], smooth(s, .25, .7))
      for (let c = 0; c < 3; c++) Q[a * 3 + c] += u[c] * long * s * s - (r[c] - u[c] * t) * .55 * s * s
    }
  }

  N = normalsOf(Q, top)
  let tone = new Float64Array(n)
  for (let a = 0; a < n; a++) {
    const l = top.link[a]; let dip = 0
    for (const b of l) dip += (Q[b * 3] - Q[a * 3]) * N[a * 3] + (Q[b * 3 + 1] - Q[a * 3 + 1]) * N[a * 3 + 1] + (Q[b * 3 + 2] - Q[a * 3 + 2]) * N[a * 3 + 2]
    tone[a] = clamp(N[a * 3 + 2] * .75 - clamp(dip / (l.length || 1) / .0016, 0, 1) * 1.2 - crest[a], -1, 1)
  }
  for (let r = 0; r < 3; r++) { const was = tone.slice(); for (let a = 0; a < n; a++) { let s = was[a]; for (const b of top.link[a]) s += was[b]; tone[a] = s / (top.link[a].length + 1) } }

  const mantle = new Float64Array(n)
  for (let a = 0; a < n; a++) {
    const ax = Math.abs(Q[a * 3]), y = Q[a * 3 + 1], out = smooth(N[a * 3 + 1] - N[a * 3 + 2] * .7, -.25, .6)
    mantle[a] = .85 * out * smooth(y, neck[1] - .15, neck[1] - .05) * (1 - smooth(y, neck[1] + .01, neck[1] + .05)) * (1 - smooth(ax, .2, .3)) * (1 - head[a])
    mantle[a] = Math.max(mantle[a], .75 * smooth(Math.abs(N[a * 3]) - N[a * 3 + 2] * .5, .2, .9) * smooth(y, knee[1], yLow + .02) * (1 - smooth(y, yLow + .05, hip[1])) * (1 - arm[a]))
  }

  const lo = [9, 9, 9], hi = [-9, -9, -9]
  for (let a = 0; a < n; a++) for (let d = 0; d < 3; d++) { lo[d] = Math.min(lo[d], Q[a * 3 + d]); hi[d] = Math.max(hi[d], Q[a * 3 + d]) }
  const size = hi.map((v, d) => v - lo[d]), packed = new Uint16Array(part.count * 3), K = part.count
  const attr = new Float32Array(K * 3) // cover, claw (2: inside the mouth), tone
  for (let i = 0; i < K; i++) {
    const a = top.id[i]
    for (let d = 0; d < 3; d++) packed[i * 3 + d] = Math.round((Q[a * 3 + d] - lo[d]) / size[d] * 65535)
    attr[i * 3] = Math.max(cover[a], mantle[a]); attr[i * 3 + 1] = claw[a]; attr[i * 3 + 2] = tone[a]
  }
  const parts = data.parts.slice(); parts[at] = { ...part, p: base64(new Uint8Array(packed.buffer)), lo, size }
  got = { data: { ...data, parts }, attr, weld: top.id }
  cache.set(data, got); return got
}

Object.assign(exports, { HIDES, HIDE_IDS, prepare })
}
__m['animal-hide.js'] = exports => {
const { cutHead, aboveNeck } = __req('collar.js')
const { lids } = __req('eyes.js')
const { tube } = __req('made-parts.js')

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = a => Math.hypot(a[0], a[1], a[2]), unit = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, t) => add(a, mul(sub(b, a), t))
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const at3 = (P, i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]

const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0))
const cache = new WeakMap()
function unpackHide(h) {
  let got = cache.get(h); if (got) return got
  const q = new Uint16Array(bytes(h.p).buffer), P = new Float64Array(q.length)
  for (let i = 0; i < q.length; i++) P[i] = h.lo[i % 3] + q[i] / 65520 * h.size[i % 3]
  const w = bytes(h.w), c = bytes(h.c), t = bytes(h.t)
  got = { P, F: new Uint16Array(bytes(h.f).buffer), w: Float32Array.from(w, v => v / 255), claw: Float32Array.from(c, v => v / 100), tone: Float32Array.from(t, v => (v - 128) / 100),
    show: { skull: bytes(h.show.skull), jaw: bytes(h.show.jaw) }, hard: { skull: bytes(h.hard.skull), jaw: bytes(h.hard.jaw) }, neck: h.neck }
  cache.set(h, got); return got
}

function builder(skin) {
  const P = Array.from(skin.P), J = Array.from(skin.J), W = Array.from(skin.W), F = Array.from(skin.F), extra = skin.extra ? Array.from(skin.extra) : null
  const vert = (p, weights, more = [0, 0, 0]) => {
    P.push(p[0], p[1], p[2])
    const sum = new Map(); for (const [b, w] of weights) if (w > 0) sum.set(b, (sum.get(b) ?? 0) + w)
    const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((s, x) => s + x[1], 0) || 1
    let left = 255
    for (let k = 0; k < 4; k++) { const w = k && top[k] ? Math.round(top[k][1] / all * 255) : 0; J.push(top[k]?.[0] ?? 0); W.push(w); left -= w }
    W[W.length - 4] = left
    extra?.push(more[0], more[1], more[2])
    return P.length / 3 - 1
  }
  const weightsOf = (i, share = 1) => { const out = []; for (let k = i * 4; k < i * 4 + 4; k++) if (W[k]) out.push([J[k], W[k] / 255 * share]); return out }
  const extraOf = i => extra ? [extra[i * 3], extra[i * 3 + 1], extra[i * 3 + 2]] : [0, 0, 0]
  const done = () => ({ P: Float32Array.from(P), J: Uint16Array.from(J), W: Uint8Array.from(W), F: Uint32Array.from(F), ...(extra && { extra: Float32Array.from(extra) }) })
  return { P, J, W, F, vert, weightsOf, extraOf, done }
}

function eyeRoom(eyes, plain) {
  return p => {
    for (const eye of eyes) {
      const c0 = plain[eye.k > 0 ? 0 : 1], R = eye.base, d = sub(p, c0), rho = len(d) / R
      if (rho > 3.4) continue
      const w = 1 - smooth(rho, 1.45, 3.4), near = Math.min(1, 1.45 / (rho || 1)), c = Math.cos(eye.yaw), s = Math.sin(eye.yaw)
      const l = [d[0] * c - d[2] * s, d[1], d[2] * c + d[0] * s], k = [eye.a / R - 1, eye.b / R - 1, eye.c / R - 1]
      const g = [l[0] * k[0] * near, l[1] * k[1] * near, l[2] * k[2] * near], move = sub(eye.C, c0)
      p = add(p, mul(add(move, [g[0] * c + g[2] * s, g[1], g[2] * c - g[0] * s]), w))
      const e = sub(p, eye.C), m = [(e[0] * c - e[2] * s) / eye.a, e[1] / eye.b, (e[2] * c + e[0] * s) / eye.c], q = len(m)
      if (q < 1.08 && q > .2) p = add(eye.C, mul(e, 1.08 / q))
    }
    return p
  }
}

function poseShare(kind, [x, y, z], w) {
  const side = Math.abs(x)
  if (kind === 'deer') return Math.max(w, smooth(y, -.058, -.113) * smooth(z, .008, .055) * smooth(z, .165, .12))
  if (kind === 'mandrill' || kind === 'baboon') {
    const chin = kind === 'mandrill' ? smooth(y, -.016, -.052) * smooth(z, .016, .068) * smooth(z, .11, .086) : 0
    const cheek = smooth(side, .01, .044) * smooth(y, .021, -.022) * smooth(z, -.048, -.01) * smooth(z, .085, .035)
    return Math.max(w, chin, cheek)
  }
  if (kind === 'mammoth') return Math.max(w, .88 * smooth(y, -.042, -.093) * smooth(z, .034, .076)) * smooth(z, .149, .12)
  if (kind === 'triceratops') return Math.max(w, smooth(side, .04, .073) * smooth(y, .015, -.064) * smooth(z, -.06, -.025) * smooth(z, .121, .069))
  return w
}

const bell = x => Math.exp(-x * x)
const stagLip = z => -122 - (z - 170) * .248
function stagMuzzle(x, y, z, jaw) {
  const front = smooth(z, 175, 281), snout = smooth(z, 154, 229)
  const edge = smooth(z, 169, 193) * (1 - .28 * smooth(z, 249, 280))
  const lip = bell((y - stagLip(z)) / 31)
  const flare = .32 * snout + .12 * bell((z - 270) / 20)
  const upper = 13 * front + 4 * bell((z - 261) / 13)
  return [x * (1 + flare),
    y + 15 * front + edge * lip * (13 - 21 * jaw) + 6 * jaw * smooth(z, 268, 292),
    z + upper * (1 - jaw) - 14 * front * jaw]
}

function stagFace(p, jaw, extra, i, strength) {
  const [x, y, z] = mul(p, 1000), a = Math.abs(x), side = Math.sign(x)
  const nose = stagMuzzle(x, y, z, jaw)
  const outer = smooth(a, 41, 76), along = z - 123
  const brow = outer * bell((y - 14 + .43 * along) / 15) * bell(along / 43)
  const socket = bell((y + 10 + .15 * along) / 20) * bell((along - 3) / 31) * smooth(a, 32, 55)
  const cheek = outer * bell((y + 39 + .27 * along) / 13) * bell((along + 1) / 42)
  const temple = bell((a - 69) / 21) * bell((y - 24) / 22) * bell((z - 64) / 28)
  const crest = bell((y - 49 + .94 * (z - 118)) / 24) * bell((z - 126) / 61) * bell(a / 43)
  const ear = smooth(a, 68, 156) * smooth(y, 1, 48) * smooth(z, 91, 51)
  nose[0] += side * (strength * (16 * brow + 9 * cheek) + 6 * temple - 4 * socket - 14 * ear)
  nose[1] += -6 * brow + 6 * crest + 3 * temple + 7 * ear
  nose[2] += 7 * brow + 5 * crest - 54 * ear
  const nostril = bell((z - 274) / 12) * bell((y + 113) / 12)
  extra[i + 1] = Math.max(extra[i + 1], .57 * socket, .62 * nostril)
  extra[i + 2] = clamp(extra[i + 2] + .16 * brow + .11 * cheek - 1.5 * socket - .9 * nostril, -1, 1)
  return mul(nose, .001)
}

const STAG_TEETH = [
  [[181, 35, 8], [189, 30, 12], [198, 25, 15], [207, 20, 11], [216, 19, 15],
    [225, 20, 13], [236, 21, 29], [247, 20, 14], [256, 20, 17], [264, 15, 13], [269, 9, 12], [271, 3, 10]],
  [[185, 29, 9], [195, 23, 11], [206, 17, 13], [218, 14, 10], [230, 13, 14],
    [242, 13, 12], [254, 13, 18], [264, 8, 13], [276, 10, 12], [283, 4, 12]]
]
function stagTeeth(animal, seed) {
  const out = []
  for (const jaw of [0, 1]) for (const side of [-1, 1]) {
    const sign = jaw ? 1 : -1, map = jaw ? animal.jawMap : animal.map
    for (const [z, x, length] of STAG_TEETH[jaw]) {
      const root = stagMuzzle(side * x, stagLip(z) - sign * 2.7, z, jaw)
      const tall = length * (1 + .1 * Math.sin(seed * 3.1 + z * 2.3 + side))
      const wide = length >= 20 ? 5.7 : Math.min(4.1, x * 1.05)
      const depth = jaw ? 6 + 11 * smooth(z, 256, 281) : 6
      const path = [-depth, 0, tall * .42, tall * .77, tall].map(d => {
        const t = Math.max(0, d / tall)
        return add(root, [side * (jaw ? .8 : 1.6) * t, sign * d, -t * t * tall * .21])
      })
      const mesh = tube(path, t => wide * [1, .94, .69, .36, .065][t * 4], 9, { flat: .94 })
      for (let i = 0; i < mesh.P.length; i += 3) {
        const v = map(mul(at3(mesh.P, i / 3), .001))
        mesh.P[i] = v[0]; mesh.P[i + 1] = v[1]; mesh.P[i + 2] = v[2]
      }
      out.push({ ...mesh, jaw })
    }
  }
  return out
}

function bullFace(p, extra, i) {
  const [x, y, z] = mul(p, 1000), a = Math.abs(x), side = Math.sign(x)
  const temple = smooth(a, 39, 71), along = z - 125
  const ridge = temple * bell((y - 16 + .35 * along) / 18) * bell(along / 46)
  const socket = smooth(a, 28, 54) * bell((y + 10) / 19) * bell(along / 30)
  const jowl = temple * bell((y + 51) / 33) * bell((z - 117) / 45)
  const poll = bell(a / 48) * bell((y - 56) / 28) * bell((z - 101) / 57)
  const dx = (a - 12.5) / 6.4, dy = (y + 112) / 6.8
  const r = Math.hypot(dx, dy), facing = smooth(z, 250, 272)
  const pad = facing * smooth(y, -146, -128) * smooth(y, -86, -101)
  const hole = facing * smooth(r, 1.33, .56)
  const rim = facing * bell((r - 1.4) / .56)
  const nostril = facing * bell(r / 1.7)
  extra[i + 1] = Math.max(extra[i + 1], .47 * socket, .49 * pad + .25 * hole)
  extra[i + 2] = clamp(extra[i + 2] + .16 * ridge - socket - pad * .86 + .1 * rim, -1, 1)
  return mul([x + side * (10 * ridge + 8 * jowl - 2 * socket),
    y + 12 * poll - 5 * ridge + 3.6 * dy * nostril,
    z + 5 * poll + 6 * ridge + 3 * rim - 4.5 * hole], .001)
}

function headSurface(hide, animal, eyes, seed = 0, id) {
  const h = unpackHide(hide), n = h.w.length, P = new Float64Array(n * 3), extra = new Float32Array(n * 3)
  const e = animal.eyes, plain = [1, -1].map(k => { const yaw = k * e.yaw, v = e.at; return [k * v[0] - Math.sin(yaw) * e.r * .55, v[1], v[2] - Math.cos(yaw) * e.r * .55] })
  const room = eyeRoom(eyes, plain)
  const bull = id === 'minotaur' && animal.kind === 'deer'
  const stag = !bull && seed > 0 && animal.kind === 'deer', strength = stag ? 1 + .15 * Math.sin(seed * 51.37) : 0
  for (let i = 0; i < n; i++) {
    extra[i * 3 + 1] = h.claw[i]; extra[i * 3 + 2] = h.tone[i]
    const point = at3(h.P, i), q = bull ? bullFace(point, extra, i * 3) : stag ? stagFace(point, h.w[i], extra, i * 3, strength) : point
    const a = animal.map(q), x = h.w[i] ? mix(a, animal.jawMap(q), h.w[i]) : a
    P.set(room(x), i * 3)
  }
  const surface = { P, F: h.F, extra, jawShare: i => poseShare(animal.kind, at3(h.P, i), h.w[i]) }
  if (stag) surface.crowns = stagTeeth(animal, seed)
  return surface
}

function animalLids(eyes, head, open) {
  const list = eyes.map(eye => {
    const m = lids([eye], head, open), c = Math.cos(eye.yaw), s = Math.sin(eye.yaw)
    for (let i = 0; i < m.P.length; i += 3) {
      const x = m.P[i] - eye.C[0], z = m.P[i + 2] - eye.C[2]; m.P[i] = eye.C[0] + x * c + z * s; m.P[i + 2] = eye.C[2] + z * c - x * s
      const nx = m.N[i], nz = m.N[i + 2]; m.N[i] = nx * c + nz * s; m.N[i + 2] = nz * c - nx * s
    }
    return m
  })
  const join = (key, Type) => { const out = new Type(list.reduce((n, m) => n + m[key].length, 0)); let at = 0; for (const m of list) { out.set(m[key], at); at += m[key].length } return out }
  const F = join('F', Uint32Array); let at = list[0].F.length
  for (let k = 1; k < list.length; k++) { const shift = list.slice(0, k).reduce((n, m) => n + m.P.length / 3, 0); for (let i = 0; i < list[k].F.length; i++) F[at++] += shift }
  return { P: join('P', Float32Array), N: join('N', Float32Array), J: join('J', Uint8Array), W: join('W', Uint8Array), F, extra: join('extra', Float32Array) }
}

function rims(P, F, first) {
  const key = i => Math.round(P[i * 3] * 2e4) + ',' + Math.round(P[i * 3 + 1] * 2e4) + ',' + Math.round(P[i * 3 + 2] * 2e4)
  const edges = new Map()
  for (let i = 0; i < F.length; i += 3) for (let c = 0; c < 3; c++) {
    const a = F[i + c], b = F[i + (c + 1) % 3]
    if (a >= first && b >= first && key(a) !== key(b)) edges.set(key(a) + '>' + key(b), [key(a), key(b), a])
  }
  const next = new Map()
  for (const [k, [a, b, i]] of edges) if (!edges.has(b + '>' + a)) next.set(a, [b, i])
  const out = []
  while (next.size) {
    const [start] = next.keys(), loop = []
    for (let v = start; next.has(v);) { const [b, i] = next.get(v); next.delete(v); loop.push(i); v = b }
    if (loop.length > 5) out.push(loop)
  }
  return out.sort((a, b) => b.length - a.length)
}

const mix1 = (a, b, t) => a + (b - a) * t

function outline({ P, F }, y, cx, cz) {
  const cut = []
  for (let i = 0; i < F.length; i += 3) {
    const ends = []
    for (let c = 0; c < 3; c++) {
      const a = F[i + c] * 3, b = F[i + (c + 1) % 3] * 3, ya = P[a + 1] - y, yb = P[b + 1] - y
      if (ya > 0 !== yb > 0) { const t = ya / (ya - yb); ends.push(P[a] + (P[b] - P[a]) * t - cx, P[a + 2] + (P[b + 2] - P[a + 2]) * t - cz) }
    }
    if (ends.length === 4) cut.push(ends)
  }
  return th => {
    const x = Math.sin(th), z = Math.cos(th)
    let far = 0
    for (const [ax, az, bx, bz] of cut) {
      const sa = ax * z - az * x, sb = bx * z - bz * x
      if (sa > 0 === sb > 0) continue
      const t = sa / (sa - sb), d = (ax + (bx - ax) * t) * x + (az + (bz - az) * t) * z
      if (d > far) far = d
    }
    return far
  }
}

function neck(skin, { base, rest, at, made, head, hide, surface }) {
  const before = skin.P.length / 3
  const cut = cutHead(skin, base, i => aboveNeck(rest, i, at))
  const b = builder(cut), loop = rims(b.P, b.F, before)[0]
  if (!loop) return cut
  const h = unpackHide(hide), [ny, nz, rx, rz] = h.neck, A = made.info.animal
  const top = A.map([0, ny, nz]), wx = len(sub(A.map([rx, ny, nz]), top)), wz = len(sub(A.map([0, ny, nz + rz]), top))
  const n = loop.length, pts = loop.map(i => at3(b.P, i)), mid = pts.reduce((s, p) => add(s, mul(p, 1 / n)), [0, 0, 0])
  const bones = [], levels = new Map()
  for (const p of made.info.pieces) {
    if (!(p.kind === 'vertebra' || p.kind === 'facet') || p.level?.[0] !== 'C') continue
    const B = made.bones, e = levels.get(p.level) ?? levels.set(p.level, { y: 0, n: 0, bone: B.J[p.start * 4] }).get(p.level)
    for (let i = p.start; i < p.start + p.count; i++) { bones.push(at3(B.P, i)); e.y += B.P[i * 3 + 1]; e.n++ }
  }
  const spine = [...levels.values()].map(e => ({ y: e.y / e.n, w: [[e.bone, 1]] })).filter(e => e.y > mid[1] - .02 && e.y < top[1] - .015).sort((a, c) => a.y - c.y)
  spine.push({ y: top[1] - .012, w: [[head, 1]] })
  const along = y => {
    let k = 0; while (k < spine.length - 1 && spine[k + 1].y < y) k++
    const a = spine[k], c = spine[Math.min(k + 1, spine.length - 1)], t = c === a ? 0 : clamp((y - a.y) / (c.y - a.y), 0, 1)
    return [...a.w.map(([j, w]) => [j, w * (1 - t)]), ...c.w.map(([j, w]) => [j, w * t])]
  }
  let turn = 0
  const angle = pts.map(p => Math.atan2(p[0] - mid[0], p[2] - mid[2]))
  for (let i = 0; i < n; i++) { let d = angle[(i + 1) % n] - angle[i]; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; turn += d }
  const way = turn > 0 ? 1 : -1
  const even = angle.map((a, i) => angle[0] + way * 2 * Math.PI * i / n)
  const off = angle.map((a, i) => { let d = a - even[i]; d = Math.atan2(Math.sin(d), Math.cos(d)); return d })
  const slip = off.reduce((s, d) => s + d / n, 0)
  const length = Math.max(.02, top[1] - mid[1]), count = Math.max(7, Math.ceil(len(sub(top, mid)) / .012))
  let prev = loop
  const ring = (t, centre, radial, lift) => {
    const under = smooth(t, .6, .95), reach = under ? outline(surface, centre[1] + lift, centre[0], centre[2]) : null
    return loop.map((v, i) => {
    const p = pts[i], s = smooth(Math.pow(Math.min(1, t), .55), 0, 1), th = angle[i] * (1 - s) + (even[i] + slip) * s + (angle[i] - even[i] - slip > Math.PI ? 2 * Math.PI * s : angle[i] - even[i] - slip < -Math.PI ? -2 * Math.PI * s : 0)
    const r0 = Math.hypot(p[0] - mid[0], p[2] - mid[2]), e = radial(th), r = r0 + (e - r0) * s
    let R = r * (1 + Math.sin(Math.PI * Math.min(1, t)) * (.07 * Math.sin(th) ** 2 + .05 * Math.max(0, -Math.cos(th))))
    const y = centre[1] + (p[1] - mid[1]) * (1 - smooth(t, 0, .8)) + lift
    const D = reach?.(th)
    if (D) R = Math.min(R, mix1(R, Math.max(D - .004, R * .75), under))
    const R0 = R
    for (const q of bones) {
      const dy = Math.abs(q[1] - y)
      if (dy > .075) continue
      const dx = q[0] - centre[0], dz = q[2] - centre[2], need = Math.hypot(dx, dz) + .009
      if (need <= R) continue
      const w = smooth(Math.cos(Math.atan2(dx, dz) - th), .3, .9) * (1 - smooth(dy, .016, .075))
      if (R0 + (need - R0) * w > R) R = R0 + (need - R0) * w
    }
    const spineW = along(y), a = smooth(t, 0, .4), ex = b.extraOf(v), front = smooth(Math.cos(th), .2, .9)
    return b.vert([centre[0] + Math.sin(th) * R, y, centre[2] + Math.cos(th) * R],
      [...b.weightsOf(v, 1 - a), ...spineW.map(([j, w]) => [j, w * a])],
      [ex[0] * (1 - smooth(t, 0, .45)), ex[1] * (1 - a), ex[2] * (1 - a) + .7 * front * a])
    })
  }
  const stitch = next => {
    for (let i = 0; i < n; i++) { const a = prev[i], c = prev[(i + 1) % n], d = next[(i + 1) % n], e = next[i]; b.F.push(c, a, e, c, e, d) }
    prev = next
  }
  const ellipse = k => th => k / Math.hypot(Math.sin(th) / wx, Math.cos(th) / wz)
  for (let k = 1; k <= count; k++) { const t = k / count; stitch(ring(t, mix(mid, top, t), ellipse(1), 0)) }
  for (const [up, k] of [[.012, .76], [.024, .62], [.038, .48], [.052, .3]]) stitch(ring(1, add(top, [0, up, 0]), ellipse(k), 0))
  const lid = b.vert(add(top, [0, .058, 0]), [[head, 1]])
  for (let i = 0; i < n; i++) b.F.push(prev[(i + 1) % n], prev[i], lid)
  return b.done()
}

function withHead(skin, surface, head, jaw) {
  const b = builder(skin), first = b.P.length / 3, n = surface.P.length / 3
  for (let i = 0; i < n; i++) {
    const w = jaw == null ? 0 : surface.jawShare(i)
    b.vert(at3(surface.P, i), w ? [[head, 1 - w], [jaw, w]] : [[head, 1]], at3(surface.extra, i))
  }
  for (const v of surface.F) b.F.push(first + v)
  if (surface.crowns && skin.extra) for (const crown of surface.crowns) {
    const start = b.P.length / 3, bone = crown.jaw && jaw != null ? jaw : head
    for (let i = 0; i < crown.P.length / 3; i++) b.vert(at3(crown.P, i), [[bone, 1]], [0, 2.5, 0])
    for (const v of crown.F) b.F.push(start + v)
  }
  return b.done()
}

function hoofLegs(skin, { base, made, names }) {
  const hoofs = made.info.pieces.filter(p => p.kind === 'hoof'), B = made.bones
  const sole = p => { let y = 9; for (let i = p.start; i < p.start + p.count; i++) y = Math.min(y, B.P[i * 3 + 1]); return y }
  const leg = names.map(x => /^(foot|toe|heel|nav|cub|cune|ray|tip|lowerleg)/.test(x))
  const floor = Object.fromEntries(hoofs.map(p => [p.side, sole(p)])), before = skin.P.length / 3
  const cut = cutHead(skin, base, i => {
    const y = skin.P[i * 3 + 1], side = skin.P[i * 3] > 0 ? 'L' : 'R'
    let share = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (leg[skin.J[k]]) share += skin.W[k]
    return share > 130 ? floor[side] + .098 - y || 1e-6 : -1
  })
  const b = builder(cut)
  for (const rim of rims(b.P, b.F, before)) {
    const n = rim.length, pts = rim.map(i => at3(b.P, i)), mid = pts.reduce((s, p) => add(s, mul(p, 1 / n)), [0, 0, 0])
    const piece = hoofs.find(p => p.side === (mid[0] > 0 ? 'L' : 'R')), bone = B.J[piece.start * 4], lo = floor[piece.side]
    if (Math.abs(mid[1] - lo - .098) > .03) continue
    let z0 = 9, z1 = -9, x = 0; for (let i = piece.start; i < piece.start + piece.count; i++) { z0 = Math.min(z0, B.P[i * 3 + 2]); z1 = Math.max(z1, B.P[i * 3 + 2]); x += B.P[i * 3] / piece.count }
    const top = z0 + (z1 - z0) * .31, size = Math.max(.6, (z1 - z0) / .11)
    const angle = pts.map(p => Math.atan2(p[0] - mid[0], p[2] - mid[2]))
    let prev = rim
    const stitch = next => { for (let i = 0; i < n; i++) { const a = prev[i], c = prev[(i + 1) % n], d = next[(i + 1) % n], e = next[i]; b.F.push(c, a, e, c, e, d) } prev = next }
    for (const [up, rx, rz, t, dark, middle = top] of [[.086, .026, .03, .45, 0], [.074, .025, .031, .8, 0], [.066, .031, .039, 1, -.2], [.058, .03, .038, 1, -.45], [.048, .019, .025, 1, -.5], [.02, .021, .034, 1, -.5], [.0004, .028, .05, 1, -.5, z0 + (z1 - z0) * .5]]) {
      stitch(rim.map((v, i) => {
        const p = pts[i], th = angle[i], r0 = Math.hypot(p[0] - mid[0], p[2] - mid[2]), e = size / Math.hypot(Math.sin(th) / rx, Math.cos(th) / rz), ex = b.extraOf(v)
        const r = r0 + (e - r0) * t, cx = mid[0] + (x - mid[0]) * t, cz = mid[2] + (middle - mid[2]) * t
        return b.vert([cx + Math.sin(th) * r, lo + up * size + (p[1] - mid[1]) * (1 - t), cz + Math.cos(th) * r], t < .6 ? [...b.weightsOf(v, .5), [bone, .5]] : [[bone, 1]], [0, 0, ex[2] * (1 - t) + dark * t])
      }))
    }
    const end = b.vert([x, lo + .0004, z0 + (z1 - z0) * .5], [[bone, 1]], [0, 0, -.5])
    for (let i = 0; i < n; i++) b.F.push(prev[(i + 1) % n], prev[i], end)
  }
  return b.done()
}

const DOWN_BACK = [0, -.6, -.8] // the way the tail leaves a standing body
const UNDER = [0, -.8, .6] // what is the front of the hanging tail at rest, seen as it leaves

function girth(tail, thick, s) {
  const L = tail.step * tail.radius.length, x = clamp(s / L, 0, 1)
  return .007 * thick + .040 * (1 - x) ** 1.35 * Math.min(thick, 1.25 + .2 * thick) * (1 - .1 * Math.max(0, thick - 1.5) * (1 - x))
}

function tailHide(skin, { made, root, names }) {
  const tail = made.info.tail, thick = made.info.recipe.tail.thick, n = tail.radius.length, L = n * tail.step
  const b = builder(skin), O = tail.root, fixed = []
  const d = DOWN_BACK, e2 = UNDER, sides = 22, wide = .066 * Math.min(1.15, Math.sqrt(thick))
  const leg = names.map(x => /^(upperleg|lowerleg|foot|toe)/.test(x))
  const near = []
  for (let i = 0; i < b.F.length; i += 3) {
    const t = [b.F[i], b.F[i + 1], b.F[i + 2]]
    if (len(sub(at3(b.P, t[0]), O)) > .24) continue
    if (t.every(v => b.weightsOf(v).reduce((s, [j, w]) => s + (leg[j] ? w : 0), 0) > .65)) continue
    near.push(t)
  }
  const cast = o => {
    let best = null
    for (const t of near) {
      const [a, c, e] = t.map(v => at3(b.P, v)), u = sub(c, a), v = sub(e, a), p = cross(d, v), det = dot(u, p)
      if (Math.abs(det) < 1e-12) continue
      const s = sub(o, a), x = dot(s, p) / det, q = cross(s, u), y = dot(d, q) / det, far = dot(v, q) / det
      if (x < -1e-4 || y < -1e-4 || x + y > 1.0001 || far < 0 || far > .24) continue
      if (!best || far < best.far) if (dot(cross(u, v), d) > 0) best = { far, t, share: [1 - x - y, x, y], normal: unit(cross(u, v)) }
    }
    return best
  }
  const hits = Array.from({ length: sides }, (_, j) => {
    const th = j / sides * 2 * Math.PI, off = add([Math.cos(th) * wide, 0, 0], mul(e2, Math.sin(th) * wide * 1.15))
    const o = add(add(O, off), mul(d, -.07))
    let hit = cast(o)
    if (hit) return { ...hit, p: add(o, mul(d, hit.far)), th }
    let best = 9, v = 0
    const aim = add(add(O, off), mul(d, .045))
    for (const t of near) for (const i of t) { const x = len(sub(at3(b.P, i), aim)); if (x < best) { best = x; v = i } }
    return { p: at3(b.P, v), t: [v, v, v], share: [1, 0, 0], normal: d, th }
  })
  const exit = clamp(hits.reduce((s, h) => s + dot(sub(h.p, O), d) / sides, 0), .015, .13)
  const blend = (h, f) => [0, 1, 2].map(c => h.share[0] * f(h.t[0])[c] + h.share[1] * f(h.t[1])[c] + h.share[2] * f(h.t[2])[c])
  const skinWeights = h => h.t.flatMap((v, k) => b.weightsOf(v, h.share[k]))
  let prev = hits.map(h => { const i = b.vert(add(h.p, mul(h.normal, .0012)), skinWeights(h), blend(h, b.extraOf)); fixed.push([i, h.normal]); return i })
  const stitch = next => {
    for (let j = 0; j < sides; j++) { const a = prev[j], c = prev[(j + 1) % sides], e = next[(j + 1) % sides], f = next[j]; b.F.push(a, c, e, a, e, f) }
    prev = next
  }
  const bones = []
  for (const p of made.info.pieces) if (p.kind === 'tail') for (let i = p.start; i < p.start + p.count; i++) bones.push(at3(made.bones.P, i))
  const tailW = s => { const f = clamp(s / tail.step - .5, 0, n - 1), i = Math.min(n - 2, Math.floor(f)), t = n > 1 ? f - Math.max(0, i) : 0; return n > 1 ? [[tail.first + i, 1 - t], [tail.first + i + 1, t]] : [[tail.first, 1]] }
  const start = Math.min(exit + .022, L * .5), rings = Math.max(8, Math.ceil((L - start) / .016))
  const ringAt = (s, scale, under = 1) => Array.from({ length: sides }, (_, j) => {
    const th = hits[j].th, y = O[1] - s
    let r = Math.min(girth(tail, thick, s) * scale, Math.max(girth(tail, thick, s), wide * .98))
    const top = Math.max(0, -Math.sin(th)) ** 8, tooth = ((s / .05) % 1 + 1) % 1
    const spike = top * (1 - s / L) * .016 * thick * (tooth < .72 ? tooth / .72 : (1 - tooth) / .28)
    for (const q of bones) {
      if (Math.abs(q[1] - y) > .022) continue
      const dx = q[0] - O[0], dz = q[2] - O[2], far = Math.hypot(dx, dz)
      if (far + .006 > r && (dx * Math.cos(th) + dz * Math.sin(th)) / (far || 1) > .88) r = far + .006
    }
    r += spike
    const a = smooth(s, start, start + .1), ex = b.extraOf(prev[j]), low = smooth(Math.sin(th), 0, .8) * under
    return b.vert([O[0] + Math.cos(th) * r, y, O[2] + Math.sin(th) * r], tailW(s), [ex[0] * (1 - a), ex[1] * (1 - a), ex[2] * (1 - a) + .75 * low * a])
  })
  for (let k = 0; k <= rings; k++) {
    const s = start + (L - start) * k / rings, flare = 1 + .45 * (1 - smooth(s, start, start + .09))
    stitch(ringAt(s, flare))
  }
  stitch(ringAt(L + .012, .35))
  const end = b.vert([O[0], O[1] - L - .022, O[2]], tailW(L))
  for (let j = 0; j < sides; j++) b.F.push(prev[j], prev[(j + 1) % sides], end)
  tail.fat = tail.radius.map((r, i) => Math.max(r, girth(tail, thick, (i + .5) * tail.step) * .92))
  return { skin: b.done(), fixed }
}

function inside(p, P, F) {
  let hits = 0
  const x = p[0] + 1.3e-6, z = p[2] + 1.7e-6
  for (let i = 0; i < F.length; i += 3) {
    const a = F[i] * 3, b = F[i + 1] * 3, c = F[i + 2] * 3
    const x0 = P[a] - x, x1 = P[b] - x, x2 = P[c] - x
    if (x0 > 0 && x1 > 0 && x2 > 0 || x0 < 0 && x1 < 0 && x2 < 0) continue
    const z0 = P[a + 2] - z, z1 = P[b + 2] - z, z2 = P[c + 2] - z
    const u = x1 * z2 - x2 * z1, v = x2 * z0 - x0 * z2, w = x0 * z1 - x1 * z0
    if (!(u >= 0 && v >= 0 && w >= 0 || u <= 0 && v <= 0 && w <= 0)) continue
    const s = u + v + w; if (!s) continue
    if ((u * P[a + 1] + v * P[b + 1] + w * P[c + 1]) / s > p[1]) hits += s > 0 ? 1 : -1
  }
  return hits !== 0
}

function hornRims(skin, { made, head }) {
  const horns = made.info.pieces.filter(p => p.kind === 'horn')
  if (!horns.length) return skin
  const b = builder(skin), B = made.bones, sides = made.info.recipe.horns.kind === 'antlers' ? 10 : 12
  for (const piece of horns) {
    const centre = k => { const p = [0, 0, 0]; for (let j = 0; j < sides; j++) for (let c = 0; c < 3; c++) p[c] += B.P[(piece.start + k * sides + j) * 3 + c] / sides; return p }
    const count = Math.floor(piece.count / sides)
    let k = 0
    while (k + 2 < Math.min(count, 14) && inside(centre(k + 1), b.P, b.F)) k++
    let a = centre(k), c = centre(k + 1)
    for (let step = 0; step < 6; step++) { const m = mix(a, c, .5); if (inside(m, b.P, b.F)) a = m; else c = m }
    const at = a, axis = unit(sub(centre(k + 1), centre(k)))
    const r = len(sub(at3(B.P, piece.start + k * sides), centre(k)))
    const u = unit(cross(axis, Math.abs(axis[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), v = cross(axis, u)
    const path = Array.from({ length: 19 }, (_, i) => { const t = i / 18 * 2 * Math.PI; return add(at, add(mul(u, Math.cos(t) * (r + .002)), mul(v, Math.sin(t) * (r + .002)))) })
    const ring = tube(path, () => Math.max(.0045, r * .42), 8), first = b.P.length / 3
    for (let i = 0; i < ring.P.length / 3; i++) b.vert(at3(ring.P, i), [[head, 1]], [0, 0, -.25])
    for (const f of ring.F) b.F.push(first + f)
  }
  return b.done()
}

function bareParts(made, hide, N, seed = 0, id) {
  const B = made.bones, F = [], tone = new Float32Array(B.P.length / 3), show = hide && unpackHide(hide).show
  const bull = id === 'minotaur' && made.info.animal?.kind === 'deer'
  for (const m of made.info.pieces) {
    const own = m.animal && (m.kind === 'skull' || m.kind === 'jaw')
    if (own && !bull && seed > 0 && made.info.animal.kind === 'deer') continue // replaced by the stag crowns
    if (!(own || /^(horn|fingerclaw|toeclaw|hoof)$/.test(m.kind))) continue
    if (!own) tone.fill(m.kind === 'hoof' ? 1 : .75, m.start, m.start + m.count)
    else if (made.info.animal.kind === 'triceratops') tone.fill(.45, m.start, m.start + m.count)
    if (bull && m.kind === 'horn' && made.info.recipe.horns.kind === 'straight') {
      for (let i = 0; i < m.count; i++) {
        const t = i === m.count - 2 ? 0 : Math.floor(i / 12) / 36
        tone[m.start + i] = .72 - .47 * smooth(t, .08, .55) + .74 * smooth(t, .62, .94)
      }
    }
    for (let t = 0; t < m.tris; t++) {
      if (own && !(show?.[m.kind][t >> 3] & 1 << (t & 7))) continue
      F.push(B.F[m.tri + t * 3], B.F[m.tri + t * 3 + 1], B.F[m.tri + t * 3 + 2])
    }
  }
  return F.length ? { P: B.P.slice(), N, J: B.J, W: B.W, F: Uint32Array.from(F), extra: tone } : null
}

Object.assign(exports, { animalLids, bareParts, headSurface, hoofLegs, hornRims, inside, neck, tailHide, unpackHide, withHead })
}
__m['support.js'] = exports => {

const { room, DROP } = __req('limbs.js')
const { horns, volume } = __req('made-parts.js')
const { tailPlan } = __req('animal.js')

const SOURCES = {
  formulas: 'mechanics: compression P/A, bending M/Z, Euler buckling; cross-section scaled uniformly',
  segmentShares: 'studied (de Leva 1996, as copied from pose-studio/page/ground.js): upper arm, forearm, hand, thigh, shank, foot, chest, belly, hips, head+neck 6.8',
  neckSplit: 'estimated: head+neck 6.8 split into head 5.5 and neck 1.3',
  girdleShare: 'estimated: clavicle 0.1 and scapula 0.25 per side, taken out of the chest share',
  jawShare: 'estimated: lower jaw 0.08 of the head mass',
  structural: 'estimated: fraction of each segment (bone and the muscles that move it) that grows with thickness squared',
  muscleArms: 'estimated: neck 0.040 m, thoracic 0.050 m, lumbar 0.055 m',
  headCentre: 'estimated (ours in ground.js): head centre = head joint + 0.06 up, 0.02 forward',
  trunkOffsets: 'estimated (ours in ground.js): chest 0.056 m and belly 0.060 m in front of the spine',
  footZone: 'studied (King 1994, as used in ground.js): middle 0.6 of the foot length is usable',
  stanceWidth: 'estimated: pelvis width grows with the height of the centre of weight (same tipping angle)',
  animalHead: 'estimated: mass of each animal head against the human one, and its centre from the surface of the scanned skull (animals/parts)',
  horns: 'estimated: horn density 1500 kg/m3 on the volume we draw; centre given per kind',
  tail: 'estimated: a tail of bone and flesh 1.6 times as wide as the vertebrae drawn, 1000 kg/m3, carried by the pelvis',
  settings: 'estimated: body mass 70 kg, s = 2, thickness limit 6'
}

const SHARE = { head: 5.5, neck: 1.3, chest: 15.7, belly: 15.5, hips: 11.8, clavicle: .1, scapula: .25, upperArm: 2.63, forearm: 1.5, hand: .59, thigh: 14.47, shank: 4.57, foot: 1.33 }
const STRUCT = { neck: .6, chest: .45, belly: .45, hips: .45, upperArm: .65, forearm: .65, hand: .5, thigh: .65, shank: .65, foot: .5 }
const MUSCLE_ARM = { neck: .040, thoracic: .050, lumbar: .055 }
const JAW = .08, FWD = { chest: .056, belly: .060 }, USABLE = .6
const HORN_AT = { straight: [.1, -.04], curled: [.03, -.05], antlers: [.19, -.02] }, HUMAN_HORN = [.09, .02], HORN_DENSITY = 1500, TAIL_FLESH = 1.6, TAIL_DENSITY = 1000
const TOTAL = SHARE.head + SHARE.neck + SHARE.chest + SHARE.belly + SHARE.hips + 2 * (SHARE.upperArm + SHARE.forearm + SHARE.hand + SHARE.thigh + SHARE.shank + SHARE.foot)

function measure(data, rig) {
  const B = Object.fromEntries(data.bones.map(b => [b.name, b])), S = rig.spine
  const len = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), seg = (a, b) => len(B[a].head, B[b].head)
  const ankle = B['foot.L'].head, hj = B.head.head
  return {
    neckRise: ['C7', 'C6', 'C5', 'C4', 'C3', 'C2', 'C1'].map((n, i, a) => S[a[i + 1] ?? 'skull'][1] - S[n][1]).reverse(), // C1 first
    lumbar: S.T12[1] - S.L5[1], thoracic: S.C7[1] - S.T12[1],
    headUp: hj[1] + .06 - S.skull[1], headFwd: hj[2] + .02 - S.skull[2], neckLean: S.skull[2] - S.C7[2],
    spineT: S.T8[2], spineL: S.L2[2], c7z: S.C7[2], skullZ: S.skull[2],
    shoulderZ: B['upperarm01.L'].head[2],
    clavicle: seg('clavicle.L', 'shoulder01.L') + seg('shoulder01.L', 'upperarm01.L'),
    upperArm: seg('upperarm01.L', 'lowerarm01.L'), forearm: seg('lowerarm01.L', 'wrist.L'),
    hand: len(B['wrist.L'].head, B['finger3-3.L'].tail),
    thigh: seg('upperleg01.L', 'lowerleg01.L'), shank: seg('lowerleg01.L', 'foot.L'),
    pelvisWidth: 2 * B['upperleg01.L'].head[0], hipZ: B['upperleg01.L'].head[2], kneeZ: B['lowerleg01.L'].head[2],
    ankleZ: ankle[2], ankleH: ankle[1] - data.floor,
    ...(data.animals && { animals: Object.fromEntries(Object.entries(data.animals).map(([k, a]) => [k, { heavy: a.heavy, centre: a.centre, horn: a.horn }])) }),
    heel: rig.foot.heel.at[2] - rig.foot.heel.long / 2 - ankle[2], toe: B['toe3-1.L'].tail[2] - ankle[2]
  }
}

const side = (v, s, d = 1) => (v && typeof v === 'object' ? v[s] : v) ?? d
function shape(r = {}, d) {
  const h = r.head ?? {}, j = r.jaw ?? {}, c = r.cervical ?? {}, l = r.lumbar ?? {}, ribs = r.ribs ?? {}
  const size = h.size ?? 1, tall = h.tall ?? 1, wide = h.wide ?? 1, deep = h.deep ?? 1
  const count = c.count ?? 7, one = c.length ?? 1, rise = d.neckRise, L0 = rise.reduce((a, b) => a + b, 0), mean = rise.slice(2).reduce((a, b) => a + b, 0) / 5
  const neck = count === 7 && one === 1 ? 1 : (rise[0] + (count > 1 ? rise[1] : 0) + Math.max(0, count - 2) * mean * one) / L0
  const pairs = ribs.pairs ?? 12, width = ribs.width ?? 1, depth = ribs.depth ?? 1
  const arms = r.arms?.pairs ?? 1, fingerCount = r.fingers?.count ?? 5
  const per = s => {
    const q = k => ({ length: side(r[k]?.length, s), thick: side(r[k]?.thick ?? r[k]?.[s]?.thick, s) , ...(r[k]?.[s] ?? {}) })
    return { clavicle: side(r.clavicle?.length ?? r.clavicle, s), upperArm: q('upperArm'), forearm: q('forearm'), thigh: q('thigh'), shank: q('shank'),
      hand: side(r.hand?.size ?? r.hand, s), fingers: side(r.fingers?.length ?? r.fingers, s), foot: side(r.foot?.size ?? r.foot, s) }
  }
  const animal = h.kind && h.kind !== 'human' ? d.animals?.[h.kind] : null
  if (h.kind && h.kind !== 'human' && !animal) throw Error('no animal part ' + h.kind)
  const kgToShare = TOTAL / 70
  let horn = null, tail = null
  if (r.horns?.kind && r.horns.kind !== 'none') {
    const k = (r.horns.size ?? 1) * size, at = HORN_AT[r.horns.kind], root = animal ? animal.horn : [0, ...HUMAN_HORN]
    const vol = horns(r.horns.kind, 1, r.horns.spread ?? 1).reduce((a, x) => a + volume(x), 0)
    horn = { mass: vol * k ** 3 * HORN_DENSITY * kgToShare, up: root[1] * size * tall + at[0] * k, fwd: root[2] * size * deep + at[1] * k }
  }
  if (r.tail?.length > 0) {
    const t = tailPlan({ tail: { length: r.tail.length, thick: r.tail.thick ?? 1 } }, [0, 0, 0])
    tail = { mass: t.radius.reduce((a, x) => a + Math.PI * (x * TAIL_FLESH) ** 2 * t.step, 0) * TAIL_DENSITY * kgToShare, long: t.step * t.radius.length }
  }
  return {
    animal, horn, tail,
    head: { size, tall, wide, deep, vol: size ** 3 * tall * wide * deep, cross: size * Math.sqrt(wide * deep) },
    jaw: { size: j.size ?? 1, long: j.long ?? 1, wide: j.wide ?? 1 },
    neck, lumbar: (l.count ?? 5) * (l.length ?? 1) / 5,
    thoracic: ((ribs.mode ?? 'extend') === 'pack' ? 1 : Math.max(12, pairs) / 12) * room(arms), arms, palm: 1 + .12 * (fingerCount - 5), // more fingers, a heavier hand
    pairs, width, depth, pelvis: r.pelvis?.width ?? 1, L: per('L'), R: per('R')
  }
}

const LIMB = ['upperArm', 'forearm', 'thigh', 'shank']
const KEYS = ['skullBase', 'cervical', 'thoracic', 'lumbar', 'ribs', 'pelvis',
  ...['clavicle', 'scapula', 'humerus', 'forearm', 'femur', 'shank', 'hand', 'foot'].flatMap(n => [n + '.L', n + '.R'])]
const BONE = { upperArm: 'humerus', forearm: 'forearm', thigh: 'femur', shank: 'shank' }

function gains(p, st) {
  const g = Object.fromEntries(KEYS.map(k => [k, 1])); g.skullBase = p.head.cross
  for (const s of 'LR') { for (const n of LIMB) g[BONE[n] + '.' + s] = p[s][n].thick; g['hand.' + s] = p[s].hand; g['foot.' + s] = p[s].foot * st.foot }
  return g
}

function masses(p, k, st) {
  const soft = (name, x) => 1 + STRUCT[name] * (x * x - 1)
  const head = SHARE.head * p.head.vol * (1 - JAW), jaw = SHARE.head * p.head.vol * JAW * p.jaw.size ** 3 * p.jaw.long * p.jaw.wide
  const chestVol = p.thoracic * p.width * p.depth
  const whole = p.animal ? (head + jaw) * p.animal.heavy : 0, hornMass = p.horn?.mass ?? 0
  const m = {
    head: (p.animal ? whole : head + jaw) + hornMass, cranium: p.animal ? whole : head, jaw: p.animal ? 0 : jaw, horns: hornMass, tail: p.tail?.mass ?? 0, neck: SHARE.neck * p.neck * soft('neck', k.cervical),
    chest: (SHARE.chest - 2 * (SHARE.clavicle + SHARE.scapula)) * chestVol * (1 + STRUCT.chest * ((k.thoracic ** 2 + k.ribs ** 2) / 2 - 1)),
    belly: SHARE.belly * p.lumbar * soft('belly', k.lumbar), hips: SHARE.hips * p.pelvis * st.width * soft('hips', k.pelvis)
  }
  for (const s of 'LR') {
    const q = p[s], x = m[s] = {}
    x.clavicle = SHARE.clavicle * q.clavicle * k['clavicle.' + s] ** 2; x.scapula = SHARE.scapula * k['scapula.' + s] ** 2
    for (const n of LIMB) x[n] = SHARE[n] * q[n].length * q[n].thick ** 2 * soft(n, k[BONE[n] + '.' + s])
    x.hand = SHARE.hand * q.hand ** 3 * (.6 + .4 * q.fingers) * p.palm * soft('hand', k['hand.' + s])
    x.foot = SHARE.foot * (q.foot * st.foot) ** 3 * soft('foot', k['foot.' + s])
    x.arm = x.upperArm + x.forearm + x.hand
  }
  m.upper = m.head + m.neck + m.chest + m.belly + m.hips + m.tail + ['L', 'R'].reduce((a, s) => a + (m[s].arm + m[s].clavicle + m[s].scapula) * p.arms, 0)
  m.total = m.upper + ['L', 'R'].reduce((a, s) => a + m[s].thigh + m[s].shank + m[s].foot, 0)
  return m
}

const headed = (d, p) => p.animal ? { ...d, headUp: p.animal.centre[1], headFwd: p.animal.centre[2] } : d

function demands(d, p, m, k, g, st) {
  d = headed(d, p)
  const L0 = d.neckRise.reduce((a, b) => a + b, 0), neck = L0 * p.neck, thor = d.thoracic * p.thoracic, lum = d.lumbar * p.lumbar
  const h = p.head, up = d.headUp * h.size * h.tall
  const fwd = (m.cranium * d.headFwd * h.size * h.deep + m.jaw * h.size * h.deep * p.jaw.size * (.03 + .05 * p.jaw.long) + m.horns * (p.horn?.fwd ?? 0)) / m.head
  const headZ = d.skullZ + fwd, out = {}
  out.skullBase = [m.head * (1 + fwd / (MUSCLE_ARM.neck * k.skullBase * g.skullBase)), 0, 0]
  const dNeck = Math.max(0, d.neckLean * p.neck + fwd)
  out.cervical = [(m.head + m.neck) * (1 + dNeck / (MUSCLE_ARM.neck * k.cervical)), m.head * (neck + up) + m.neck * neck / 2, (m.head + m.neck / 2) * neck * neck]
  const L = m.L, R = m.R, arms = (L.arm + R.arm) * p.arms, girdle = (L.clavicle + L.scapula + R.clavicle + R.scapula) * p.arms, chestFwd = FWD.chest * p.depth
  const carried = (spine, rest) => Math.max(0, m.head * (headZ - spine) + m.neck * (d.c7z - spine) + m.chest * chestFwd + (arms + girdle) * (d.shoulderZ - spine) + rest)
  const Wt = m.head + m.neck + arms + girdle + m.chest
  out.thoracic = [Wt + carried(d.spineT, 0) / (MUSCLE_ARM.thoracic * k.thoracic),
    m.head * (thor + neck + up) + m.neck * (thor + neck / 2) + (arms + girdle) * thor * .8 + m.chest * thor / 2, 0]
  out.lumbar = [Wt + m.belly + carried(d.spineL, m.belly * FWD.belly) / (MUSCLE_ARM.lumbar * k.lumbar),
    m.head * (lum + thor + neck + up) + m.neck * (lum + thor + neck / 2) + (arms + girdle) * (lum + thor * .8) + m.chest * (lum + thor / 2) + m.belly * lum / 2, 0]
  const rib = p.pairs ? (arms + girdle + m.chest) / p.pairs : 0
  out.ribs = [rib, rib * Math.sqrt(p.width * p.depth), 0]
  out.pelvis = [m.upper, m.upper * d.pelvisWidth * p.pelvis * st.width, 0]
  for (const s of 'LR') {
    const q = p[s], x = m[s], cl = q.clavicle
    out['clavicle.' + s] = [x.arm, x.arm * cl, x.arm * cl * cl]
    out['scapula.' + s] = [x.arm, 0, 0]
    const lu = d.upperArm * q.upperArm.length, lf = d.forearm * q.forearm.length, lh = d.hand * q.hand
    const upper = x.upperArm / 2 + x.forearm + x.hand, low = x.forearm / 2 + x.hand
    out['humerus.' + s] = [upper, x.upperArm * .576 * lu + x.forearm * (lu + .457 * lf) + x.hand * (lu + lf + lh / 2), upper * q.upperArm.length ** 2]
    out['forearm.' + s] = [low, x.forearm * .457 * lf + x.hand * (lf + lh / 2), low * q.forearm.length ** 2]
    const thigh = m.upper / 2 + x.thigh / 2, shank = m.upper / 2 + x.thigh + x.shank / 2, foot = m.upper / 2 + x.thigh + x.shank + x.foot / 2
    out['femur.' + s] = [thigh, thigh * q.thigh.length, thigh * q.thigh.length ** 2]
    out['shank.' + s] = [shank, shank * q.shank.length, shank * q.shank.length ** 2]
    out['hand.' + s] = [x.hand, 0, 0]
    out['foot.' + s] = [foot, foot * q.foot * st.foot, 0]
  }
  return out
}

function centre(d, p, m, st) {
  d = headed(d, p)
  const L0 = d.neckRise.reduce((a, b) => a + b, 0), neck = L0 * p.neck, thor = d.thoracic * p.thoracic, lum = d.lumbar * p.lumbar, h = p.head
  let y = 0, z = 0; const add = (w, py, pz) => { y += w * py; z += w * (pz - d.ankleZ) }
  const leg = s => d.ankleH * p[s].foot * st.foot + d.shank * p[s].shank.length + d.thigh * p[s].thigh.length
  const hip = (leg('L') + leg('R')) / 2, sh = hip + lum + thor * .85 // unequal legs: mean, the tilt is left out
  add(m.cranium, hip + lum + thor + neck + d.headUp * h.size * h.tall, d.skullZ + d.headFwd * h.size * h.deep)
  add(m.jaw, hip + lum + thor + neck, d.skullZ + h.size * h.deep * p.jaw.size * (.03 + .05 * p.jaw.long))
  if (p.horn) add(m.horns, hip + lum + thor + neck + p.horn.up, d.skullZ + p.horn.fwd)
  if (p.tail) add(m.tail, Math.max(.05, hip - p.tail.long * .35), d.hipZ - .08 - p.tail.long * .4)
  add(m.neck, hip + lum + thor + neck / 2, d.c7z)
  add(m.chest, hip + lum + thor / 2, d.spineT + FWD.chest * p.depth)
  add(m.belly, hip + lum / 2, d.spineL + FWD.belly)
  add(m.hips, hip + .05, d.hipZ)
  for (const s of 'LR') {
    const q = p[s], x = m[s], lu = d.upperArm * q.upperArm.length, lf = d.forearm * q.forearm.length
    add(x.clavicle + x.scapula, sh, d.shoulderZ)
    add(x.upperArm, sh - .576 * lu, d.shoulderZ)
    add(x.forearm, sh - lu - .457 * lf, d.shoulderZ)
    add(x.hand, sh - lu - lf - d.hand * q.hand / 2, d.shoulderZ)
    for (let pair = 1; pair < p.arms; pair++) { // added arms hang lower on the trunk
      const low = sh - pair * DROP
      add(x.clavicle + x.scapula, low, d.shoulderZ)
      add(x.upperArm, low - .576 * lu, d.shoulderZ)
      add(x.forearm, low - lu - .457 * lf, d.shoulderZ)
      add(x.hand, low - lu - lf - d.hand * q.hand / 2, d.shoulderZ)
    }
    add(x.thigh, hip - .385 * d.thigh * q.thigh.length, (d.hipZ + d.kneeZ) / 2)
    add(x.shank, hip - d.thigh * q.thigh.length - .437 * d.shank * q.shank.length, (d.kneeZ + d.ankleZ) / 2)
    add(x.foot, d.ankleH / 2 * q.foot * st.foot, d.ankleZ + (d.heel + d.toe) * .4 * q.foot * st.foot)
  }
  return { height: y / m.total, front: z / m.total }
}

const nest = flat => { const o = {}; for (const [k, v] of Object.entries(flat)) { const [a, s] = k.split('.'); if (s) (o[a] ??= {})[s] = v; else o[a] = v } return o }
const ones = () => Object.fromEntries(KEYS.map(k => [k, 1]))
const base = new WeakMap()
function standard(d) {
  let b = base.get(d); if (b) return b
  const p = shape({}, d), st = { width: 1, foot: 1 }, k = ones(), m = masses(p, k, st)
  base.set(d, b = { D: demands(d, p, m, k, ones(), st), com: centre(d, p, m, st) }); return b
}
const burden = (D, D0, K) => Math.max(D[0] / D0[0] / K ** 2, D0[1] ? D[1] / D0[1] / K ** 3 : 0, D0[2] ? D[2] / D0[2] / K ** 4 : 0)

function support(recipe, body, options = {}) {
  const { s = 2, massKg = 70, cap = 6, support: on = true, fixed = {}, start } = options
  if (!(s > 0)) throw Error('s must be positive')
  const d = body, p = shape(recipe, d), ref = standard(d)
  const hand = { ...fixed }
  for (const q of 'LR') for (const n of LIMB) if (p[q][n].thick !== 1) hand[BONE[n] + '.' + q] ??= 1
  if (!p.pairs) hand.ribs ??= 1
  for (const q of 'LR') hand['hand.' + q] ??= 1
  const freeWidth = on && p.pelvis === 1, freeFoot = on && p.L.foot === 1 && p.R.foot === 1
  const st = { width: 1, foot: 1 }, k = ones()
  if (on) for (const key of KEYS) k[key] = hand[key] ?? start?.[key] ?? 1
  else Object.assign(k, hand)
  let g = gains(p, st), m, D, need = ones(), rounds = 0, settled = !on
  const step = {}
  while (on && rounds < 2000) {
    rounds++
    g = gains(p, st); m = masses(p, k, st); D = demands(d, p, m, k, g, st)
    let moved = 0
    for (const key of KEYS) {
      const now = D[key], was = ref.D[key]
      const K = Math.max(Math.sqrt(now[0] / was[0] / s), was[1] ? Math.cbrt(now[1] / was[1] / s) : 0, was[2] ? Math.sqrt(Math.sqrt(now[2] / was[2] / s)) : 0)
      need[key] = K
      if (key in hand) continue
      const next = Math.max(1, Math.min(K, cap) / g[key])
      const was1 = step[key], now1 = next - k[key], rate = now1 / was1
      moved = Math.max(moved, Math.abs(now1) / k[key]); k[key] = next; step[key] = now1
      if (rounds % 5 === 0 && rate > .3 && rate < .999) { k[key] = Math.max(1, Math.min(next + now1 * rate / (1 - rate), cap / g[key])); step[key] = 0 }
    }
    const c = centre(d, p, m, st)
    if (freeWidth) { const w = Math.min(2, Math.max(1, c.height / ref.com.height)); moved = Math.max(moved, Math.abs(w - st.width)); st.width = w }
    if (freeFoot) {
      const mid = (d.heel + d.toe) / 2, half = (d.toe - d.heel) * USABLE / 2
      const f = Math.min(4, Math.max(1, c.front / (mid + half))); moved = Math.max(moved, Math.abs(f - st.foot)); st.foot = f
    }
    if (moved < 1e-6) { settled = true; break }
  }
  g = gains(p, st); m = masses(p, k, st); D = demands(d, p, m, k, g, st)
  const bare = { width: 1, foot: 1 }, k1 = { ...ones(), ...fixed }, g1 = gains(p, bare), D1 = demands(d, p, masses(p, k1, bare), k1, g1, bare)
  const loads = {}, stress = {}, over = [], short = []
  for (const key of KEYS) {
    if (key === 'ribs' && !p.pairs) { loads[key] = stress[key] = 0; continue }
    loads[key] = burden(D1[key], ref.D[key], g1[key]); stress[key] = burden(D[key], ref.D[key], g[key] * k[key])
    if (stress[key] > s * 1.001) {
      if (key in hand) short.push(key)
      else if (on && need[key] > cap * 1.001) over.push(key)
    }
  }
  const centreNow = centre(d, p, m, st), kg = massKg / TOTAL
  let tips = false
  if (centreNow.front > ((d.heel + d.toe) / 2 + (d.toe - d.heel) * USABLE / 2) * st.foot * Math.max(p.L.foot, p.R.foot) * 1.001) tips = true
  const notes = []
  if (on && tips) notes.push('tips: the centre of weight stays in front of the usable part of the feet')
  if (!settled) notes.push('not settled')
  if (!p.pairs) notes.push('no ribs: the arms hang on the thoracic spine alone')

  const flesh = (name, x) => Math.sqrt(1 + STRUCT[name] * (x * x - 1))
  const sizes = nest(k)
  sizes.pelvis = { size: k.pelvis, width: st.width }
  sizes.footLength = st.foot
  sizes.skin = {
    trunk: Math.max(flesh('chest', Math.sqrt((k.thoracic ** 2 + k.ribs ** 2) / 2)), flesh('belly', k.lumbar), flesh('hips', k.pelvis)),
    neck: flesh('neck', k.cervical)
  }
  for (const n of LIMB) sizes.skin[n] = { L: flesh(n, k[BONE[n] + '.L']), R: flesh(n, k[BONE[n] + '.R']) }
  const sole = {}; for (const q of 'LR') sole[q] = (m.upper / 2 + m[q].thigh + m[q].shank + m[q].foot) * kg
  const parts = { ...(p.tail && { tail: m.tail * kg }), head: m.head * kg, neck: m.neck * kg, chest: m.chest * kg, belly: m.belly * kg, hips: m.hips * kg }
  for (const q of 'LR') for (const n of ['clavicle', 'scapula', 'upperArm', 'forearm', 'hand', 'thigh', 'shank', 'foot']) parts[n + '.' + q] = m[q][n] * kg * (/clavicle|scapula|Arm|arm|hand/.test(n) ? p.arms : 1) // all pairs together
  return {
    sizes, loads: nest(loads), stress: nest(stress), status: over.length || !settled ? 'cannot' : 'ok', over, short, notes, rounds,
    mass: { total: m.total * kg, parts }, sole, com: centreNow
  }
}

Object.assign(exports, { KEYS, MUSCLE_ARM, SHARE, SOURCES, STRUCT, measure, support })
}
__m['crest.js'] = exports => {
const { tube } = __req('made-parts.js')
function crest(s, body, recipe, w, normals, only) {
  const {P,N,J,W} = s
  let seed = w.seed
  const rnd = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296)
  const at = name => body.H[body.ix[name]]
  const top = at('head'), upper = at('upperarm01.L'), base = at('root')
  if (!top || !upper || !base) return {}
  const hi = top.y, lo = base.y + .05, shoulder = upper.y, chest = shoulder - .16, width = Math.max(.1,Math.abs(upper.x))
  const n = Math.max(7, Math.min(36,Math.round((recipe.cervical.count+recipe.ribs.pairs+recipe.lumbar.count)*.72)))
  const slots = Array(n), distance = new Float32Array(n).fill(Infinity), anchors = []
  const position = i => [P[3*i], P[3*i+1], P[3*i+2]]
  const dir = i => [N[3*i], N[3*i+1], N[3*i+2]]
  const ring = () => ({P:[], F:[], J:[], W:[], extra:[]})
  const plate = ring(), mane = ring(), pebble = ring()
  function join(d, shape, i, tone, fuzzy=false) {
    const start = d.P.length/3
    for (const p of shape.P) d.P.push(p)
    for (const f of shape.F) d.F.push(start+f)
    for(let k=0;k<shape.P.length/3;k++){
      for(let j=0;j<4;j++) { d.J.push(J[4*i+j]); d.W.push(W[4*i+j]) }
      d.extra.push(fuzzy ? 0 : .11,0,tone + Math.min(.32,k/(shape.P.length/3)*.32))
    }
  }
  const move = (a,d,k,dy=0,dz=0) => [a[0]+d[0]*k, a[1]+d[1]*k+dy, a[2]+d[2]*k+dz]
  for (const i of new Set(s.F)) {
    const x = P[3*i], y = P[3*i+1], z = P[3*i+2], ax = Math.abs(x)
    if (y < lo || y > hi || s.extra[3*i+1] > .15) continue
    const nx=N[3*i], ny=N[3*i+1], nz=N[3*i+2]
    if (nz<-.25 && ax < width*.35 && z < top.z+.025) {
      const f = (y-lo)/(hi-lo)*n-.5, k = Math.min(n-1, Math.max(0,Math.round(f)))
      const loss = ax + .046*Math.abs(k-f) + .52*z
      if (loss < distance[k]) { slots[k]=i; distance[k]=loss }
    }
    const dorsal = y>chest && (nz<-.12 || ny>.32) && z<upper.z+.055
    const deltoid = ax>width*.68 && ax<width+.135 && Math.abs(y-shoulder)<.138 && (ny>.24 || nx*x>0 && Math.abs(nx)>.45)
    const arm = ax>width+.085 && nx*x>0 && nz<-.18 && ny>-.3 && y<shoulder-.1
    if (dorsal || deltoid || arm) anchors.push([i, deltoid ? 1 : arm ? .54 : 1.18])
  }
  const grow = w.ridge, taken = []
  function spur(i, d, length, radius, sweep) {
    const p=position(i), root=move(p,d,-radius*.57)
    const path=[root,p,move(p,d,length*.34,sweep*.15,-length*.084),move(p,d,length*.76,sweep*.68,-length*.16),move(p,d,length,sweep,-length*.32)]
    if (!only || only === 'plate') join(plate, tube(path,t=>radius*[.83,1,.7,.32,.034][Math.round(t*4)],8,{flat:.76}),i,-.52)
    if (!only || only === 'pebble') join(pebble,tube([root,p,move(p,d,length*.21),move(p,d,length*.31)],t=>radius*[.9,1.06,.74,.12][Math.round(t*3)],9),i,-.23)
  }
  if (grow>.01) {
    for (const i of slots) if (i!==undefined) {
      const f = Math.exp(-(((P[i*3+1]-shoulder)/.22)**2))
      const size = (.026+.067*f)*grow*(.77+rnd()*.46)
      spur(i,[(rnd()-.5)*.36,.33,-.93],size,(.013+.014*f)*Math.sqrt(grow),size*.4)
    }
    for(const [i,k] of anchors) {
      if (rnd()>.24 || taken.length>110) continue
      const p=position(i)
      if (Math.abs(p[0])<.045 || taken.some(a=>(a[0]-p[0])**2+(a[1]-p[1])**2+(a[2]-p[2])**2<.0017)) continue
      taken.push(p)
      const len = (.018+.035*rnd())*grow*k
      spur(i,dir(i),len,(.014+.013*rnd())*Math.sqrt(grow*k),len*(.1+rnd()*.4))
    }
  }
  if (only && only !== 'mane') {
    const d = only === 'plate' ? plate : pebble
    return d.P.length ? { [only]: typed(d) } : {}
  }
  const density = new Float32Array(P.length / 3), fields = []
  for (const [i, k] of anchors) density[i] = k
  let area = 0
  for (let f = 0; f < s.F.length; f += 3) {
    const a = s.F[f], b = s.F[f + 1], c = s.F[f + 2]
    if (!density[a] || !density[b] || !density[c]) continue
    const u = 3*a, v = 3*b, t = 3*c
    const x = P[v]-P[u], y = P[v+1]-P[u+1], z = P[v+2]-P[u+2]
    const X = P[t]-P[u], Y = P[t+1]-P[u+1], Z = P[t+2]-P[u+2]
    const patch = .5 * Math.hypot(y*Z-z*Y, z*X-x*Z, x*Y-y*X)
    if (patch < 1e-10) continue
    area += patch
    fields.push([a, b, c, area])
  }
  const count = Math.min(3750, Math.ceil(area / .000057))
  const spacing = Math.min(.017, Math.sqrt(area / (count || 1)))
  const facets = [0,2,1, 1,2,3, 2,4,3, 3,4,5, 4,6,5, 5,6,7]
  const norm = (x,y,z) => { const q = Math.hypot(x,y,z) || 1; return [x/q,y/q,z/q] }
  let field = 0
  for (let j = 0; j < count; j++) {
    const mark = (j + rnd()) * area / count
    while (field + 1 < fields.length && fields[field][3] < mark) field++
    const [a,b,c] = fields[field]
    const u = Math.sqrt(rnd()), A = 1-u, B = rnd()*u, C = u-B
    const i = A > B ? (A > C ? a : c) : (B > C ? b : c)
    const sample = (data,t) => A*data[3*a+t] + B*data[3*b+t] + C*data[3*c+t]
    const x = sample(P,0), y = sample(P,1), z = sample(P,2)
    const [nx,ny,nz] = norm(sample(N,0),sample(N,1),sample(N,2))
    if (nx*nx + ny*ny + nz*nz < .5) continue
    const k = A*density[a] + B*density[b] + C*density[c]
    const neck = Math.min(1, Math.max(0, (y - shoulder + .06)/.16))
    const direction = Math.tanh(x / width * 2)
    const ripple = Math.sin(24*x + 16*y - 12*z)
    const dx = direction*(.31 - .17*neck) + .09*ripple + (rnd()-.5)*.19
    const dy = -.98 + .44*neck + (rnd()-.5)*.12
    const dz = -.46 - .61*neck + .12*ripple + (rnd()-.5)*.16
    const dot = dx*nx + dy*ny + dz*nz
    let tx = dx-dot*nx, ty = dy-dot*ny, tz = dz-dot*nz
    if (Math.hypot(tx,ty,tz) < .19) { tx = 0; ty = nz; tz = -ny }
    const t = norm(tx,ty,tz)
    const side = norm(ny*t[2]-nz*t[1], nz*t[0]-nx*t[2], nx*t[1]-ny*t[0])
    const fine = rnd() < .27
    const length = (.031 + rnd()*.021) * (.85 + .24*grow) * (.4 + .6*k) * (fine ? 1.14 : 1)
    const radius = spacing * (.56 + .23*rnd()) * (fine ? .4 : 1)
    const lift = length * (.115 + .096*rnd() + (fine ? .058 : 0))
    const bow = length * (.051*ripple + (rnd()-.5)*.105), twist = .32*(rnd()-.5)
    const slant = rnd() < .5 ? -1 : 1
    const points = []
    function row(along, high, half, bend, split) {
      for (const sign of [-1,1]) {
        const across = sign*radius*half + bow*bend, advance = length*(along + slant*sign*split)
        const h = high + twist*sign*radius*half
        points.push(x + t[0]*advance + nx*h + side[0]*across,
                    y + t[1]*advance + ny*h + side[1]*across,
                    z + t[2]*advance + nz*h + side[2]*across)
      }
    }
    row(0, -.003, .84, 0, 0)
    row(.28, lift*.73, 1, .19, .02)
    row(.67, lift, .68, .69, .035)
    row(1, lift*(.44 + rnd()*.37), .105, 1, .075)
    join(mane, { P:points, F:facets }, i, -.47 + rnd()*.32, true)
  }
  function typed(d){
    const P=Float32Array.from(d.P), F=Uint32Array.from(d.F)
    return {P,F,N:normals(P,F),J:Uint16Array.from(d.J),W:Uint8Array.from(d.W),extra:Float32Array.from(d.extra)}
  }
  const out = {}
  for(const [key,d] of Object.entries({plate,mane,pebble})) if(d.P.length) out[key]=typed(d)
  return out
}

Object.assign(exports, { crest })
}
__m['horse.js'] = exports => {
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const tau = 2 * Math.PI

function profile(rows, t) {
  let i = 0
  if (t < rows[0][0] || t > rows.at(-1)[0]) return null
  while (rows[i + 1][0] < t) i++
  const a = rows[i], b = rows[i + 1], span = b[0] - a[0], u = (t - a[0]) / span
  const slope = (p, q, k) => (q[k] - p[k]) / (q[0] - p[0])
  const mean = (v, w) => v * w > 0 ? 2 * v * w / (v + w) : 0
  return a.map((v, k) => {
    const d = slope(a, b, k)
    const m = i ? mean(d, slope(rows[i - 1], a, k)) : d
    const n = rows[i + 2] ? mean(d, slope(b, rows[i + 2], k)) : d
    return v + u*u*(3 - 2*u)*(b[k] - v) + span*u*(1 - u)*((1 - u)*m - u*n)
  })
}

function mesh() { return { P: [], F: [], extra: [] } }
function point(m, x, y, z, cover, horn, tone) {
  m.extra.push(cover, horn, tone)
  return m.P.push(x, y, z) / 3 - 1
}

function sweep(m, path, count, dye, upright = false) {
  const first = m.P.length / 3
  let axis = [1, 0, 0]
  function cross(a, b) {
    const u = a[1]*b[2] - a[2]*b[1], v = a[2]*b[0] - a[0]*b[2], w = a[0]*b[1] - a[1]*b[0]
    const r = Math.hypot(u, v, w) || 1
    return [u/r, v/r, w/r]
  }
  for (let i = 0; i < path.length; i++) {
    const [x, y, z, a, b = a] = path[i]
    const p = path[Math.max(i-1, 0)], q = path[Math.min(i+1, path.length-1)]
    const dir = upright ? [0, 1, 0] : [q[0]-p[0], q[1]-p[1], q[2]-p[2]]
    if (i === 0 && Math.abs(dir[0]) > Math.abs(dir[1]) + Math.abs(dir[2])) axis = [0, 0, 1]
    const v = cross(dir, axis)
    axis = cross(v, dir)
    for (let j = 0; j < count; j++) {
      const f = Math.cos(j*tau/count) * a, g = Math.sin(j*tau/count) * b
      const k = point(m, x+axis[0]*f+v[0]*g, y+axis[1]*f+v[1]*g, z+axis[2]*f+v[2]*g, ...dye)
      if (i) {
        const l = j + 1 === count ? k + 1 - count : k + 1
        m.F.push(k-count, l-count, k, l-count, l, k)
      }
    }
  }
  const last = first + (path.length-1)*count
  for (let i = 1; i < count-1; i++) m.F.push(first, first+i+1, first+i, last, last+i, last+i+1)
}

function surface(m, field, nx, ny, nz, lo, step) {
  const pitch = [1, nx, nx*ny], corners = [0, 1, nx, nx+1, nx*ny, nx*ny+1, nx*ny+nx, nx*ny+nx+1]
  let changed
  do {
    changed = false
    for (let i = 0; i < field.length - nx*ny - nx; i++) {
      if (Math.abs(field[i]) > .043) continue
      const inside = field[i] < 0
      for (let a = 0; a < 3; a++) {
        const b = pitch[a], c = pitch[(a+1)%3]
        if ((field[i+b]<0) === inside || (field[i+c]<0) === inside ||
            (field[i+b+c]<0) !== inside) continue
        const u = inside ? i+b : i, v = inside ? i+c : i+b+c
        field[field[u]<field[v] ? u : v] = -.02*step
        changed = true
      }
    }
  } while (changed)
  const ids = new Int32Array(field.length)
  for (let k = 0; k < nz-1; k++) for (let j = 0; j < ny-1; j++) {
    for (let i = 0, t = k*nx*ny + j*nx; i < nx-1; i++, t++) {
      const inside = field[t] < 0
      let n = 0, x = 0, y = 0, z = 0
      if ((field[t+1]<0) === inside && (field[t+nx]<0) === inside && (field[t+nx+1]<0) === inside &&
          (field[t+corners[4]]<0) === inside && (field[t+corners[5]]<0) === inside &&
          (field[t+corners[6]]<0) === inside && (field[t+corners[7]]<0) === inside) continue
      for (let a = 0; a < 3; a++) for (let c = 0; c < 8; c++) {
        if (c & (1 << a)) continue
        const s = t + corners[c], u = field[s], v = field[s + pitch[a]]
        if ((u < 0) === (v < 0)) continue
        const f = u/(u-v)
        x += a === 0 ? f : c & 1
        y += a === 1 ? f : (c >> 1) & 1
        z += a === 2 ? f : c >> 2
        n++
      }
      x = lo[0] + (i+x/n)*step; y = (j+y/n)*step; z = lo[2] + (k+z/n)*step
      const belly = clamp((.78-y)*3.9, 0, 1)*clamp((y-.42)*9, 0, 1)
      const ridge = clamp((y-.8)*4, 0, 1)
      ids[t] = point(m, x,y,z, .07 + .6*ridge, 0, .78*belly - .32*ridge - .6*clamp((.37-y)*4,0,1))
      for (let a = 0; a < 3; a++) {
        if ((field[t+pitch[a]] < 0) === inside) continue
        const u = pitch[(a+1)%3], v = pitch[(a+2)%3]
        const A=ids[t], B=ids[t-u], C=ids[t-u-v], D=ids[t-v]
        if (inside) m.F.push(A,B,C, A,C,D)
        else m.F.push(A,D,C, A,C,B)
      }
    }
  }
}

const barrel = [
  [-.207,.814,.797,.008],[-.187,.885,.71,.093],[-.137,.967,.634,.151],
  [-.05,1.04,.574,.177],[.068,1.076,.54,.196],[.18,1.042,.519,.202],
  [.34,.987,.498,.226],[.49,.96,.505,.233],[.65,.963,.537,.221],
  [.805,.986,.593,.202],[.926,1.016,.61,.218],[1.036,1.028,.608,.225],
  [1.148,1.008,.629,.21],[1.229,.964,.667,.177],[1.298,.891,.723,.111],[1.325,.817,.799,.009]
]
const fore = [
  [.034,.125,.018,.011,.015,1],[.072,.125,.009,.03,.032,1],
  [.103,.125,-.007,.024,.029,1],[.137,.125,-.026,.031,.04,.97],
  [.164,.125,-.023,.023,.031,.9],[.236,.125,-.012,.018,.026,.77],
  [.315,.124,-.008,.021,.029,.62],[.357,.124,-.002,.031,.041,.56],
  [.39,.124,-.006,.027,.036,.5],[.456,.125,-.018,.034,.047,.38],
  [.557,.128,-.035,.057,.079,.21],[.616,.13,-.048,.061,.094,.11],
  [.695,.139,-.009,.068,.103,.03],[.771,.142,.002,.076,.123,0],
  [.868,.145,-.053,.07,.137,0],[.946,.134,-.105,.052,.108,0],
  [1.009,.105,-.15,.005,.009,0]
]
const hind = [
  [.034,.143,.011,.012,.015,1],[.072,.143,.004,.031,.034,1],
  [.105,.144,-.017,.026,.03,1],[.143,.144,-.037,.033,.043,.96],
  [.175,.143,-.038,.024,.032,.87],[.265,.142,-.044,.02,.027,.69],
  [.335,.143,-.051,.025,.038,.57],[.377,.143,-.056,.039,.06,.51],
  [.406,.144,-.043,.037,.063,.47],[.478,.145,.018,.049,.073,.39],
  [.559,.146,.087,.069,.101,.28],[.625,.145,.127,.081,.136,.2],
  [.694,.143,.094,.094,.178,.12],[.776,.142,.023,.105,.196,.054],
  [.865,.134,.011,.108,.174,0],[.945,.123,.027,.09,.149,0],
  [1.011,.102,.079,.034,.063,0],[1.024,.087,.082,.004,.008,0]
]
function leg(side, rear, stride, length) {
  const s = stride * side * (rear ? -1 : 1), lift = .065*Math.max(s,0)
  const origin = rear ? -1.096*length : -.038
  const rows = (rear ? hind : fore).map(([y,x,z,rx,rz,t]) => {
    const bend = Math.exp(-(((y-.36)/.118)**2)) * lift * (rear ? -.64 : .89)
    const depth = rear && y>.54 ? 1 + (length-1)*clamp((y-.54)*4,0,1) : 1
    return [y + lift*t, side*x, origin + z*depth + s*t*.21 + bend, rx, rz*depth]
  })
  return {rows, lift, side, rear, toe:origin + s*.21}
}

function shape(m, length, join, rim, legs, preview) {
  const step = preview ? 1/54 : 1/84, nx = preview ? 37 : 55, ny = Math.ceil((1+rim+.12)/step) + 2
  const lo = [-((nx-1)/2)*step, 0, -1.33*length-.28], nz = Math.ceil((.41-lo[2])/step)+1
  const field = new Float32Array(nx*ny*nz).fill(.12)
  const dz = Math.min(1,length)
  const smooth = (a,b,r) => { const d = Math.max(0,r-Math.abs(a-b)); return Math.min(a,b) - d*d/(4*r) }
  const throat = [
    [.784,0,-.026,.164,.173],[.947,0,-.028,.181,.174],
    [1.046,0,-.021,join*.57,.138],[1+rim,0,-.006,join*.474,.109],
    [1+rim+.045,0,0,join*.36,.081],[1+rim+.078,0,0,.025,.02]
  ]
  const ribs = Array.from({length:nz},(_,k)=>{
    const z=lo[2]+k*step
    return profile(barrel, -z/(z<0 ? length : 1))
  })
  for(let j=0;j<ny;j++){
    const y=j*step
    if (y>.445 && y<1.13) for (let k=0;k<nz;k++) {
      const rib=ribs[k]
      if (!rib) continue
      const [,top,low,w]=rib, h=(top-low)/2, b=(y-low-h)/h
      if (Math.abs(b)>1.4) continue
      for(let i=0,t=k*nx*ny+j*nx;i<nx;i++,t++){
        const a=(lo[0]+i*step)/w
        field[t]=(Math.sqrt(a*a+b*b)-1)*Math.min(w,h)*dz
      }
    }
    for(let p=0;p<=legs.length;p++){
      const row=profile(p===legs.length ? throat : legs[p].rows,y)
      if(!row)continue
      const [,x,z,rx,rz]=row, blend=.018+.049*clamp((y-.5)*4,0,1)
      const left=Math.max(0,Math.floor((x-rx-.09-lo[0])/step))
      const right=Math.min(nx-1,Math.ceil((x+rx+.09-lo[0])/step))
      const from=Math.max(0,Math.floor((z-rz-.09-lo[2])/step))
      const to=Math.min(nz-1,Math.ceil((z+rz+.09-lo[2])/step))
      for(let k=from;k<=to;k++){
        const b=(lo[2]+k*step-z)/rz
        for(let i=left,t=k*nx*ny+j*nx+left;i<=right;i++,t++){
          const a=(lo[0]+i*step-x)/rx
          field[t]=smooth(field[t],(Math.sqrt(a*a+b*b)-1)*Math.min(rx,rz),blend)
        }
      }
    }
  }
  surface(m,field,nx,ny,nz,lo,step)
  const P = m.P, F = m.F, next = new Float32Array(P.length), weight = new Uint8Array(P.length/3)
  for(let i=0;i<F.length;i+=3)for(let k=0;k<3;k++){
    const a=F[i+k], b=F[i+(k+1)%3]
    weight[a]++
    for(let c=0;c<3;c++)next[3*a+c]+=P[3*b+c]
  }
  for(let i=0;i<P.length;i++)P[i]+=.39*(next[i]/weight[Math.floor(i/3)]-P[i])
}

function hoof(m, leg) {
  const x = leg.rows[0][1], toe = leg.toe
  const profile = [
    [0,.034,.039,.045],[.002,.034,.044,.053],[.008,.033,.045,.055],
    [.015,.031,.044,.054],[.048,.02,.038,.045],[.057,.015,.036,.042],
    [.06,.014,.035,.04],[.064,.014,.034,.038],[.067,.014,.029,.034]
  ]
  sweep(m,profile.map(([y,z,w,d])=>[x,leg.lift+y,toe+z,w,d]),22,[0,1,-1],true)
}

function bone(m, a, b, width, flat=1) {
  const path = [[0,.88],[.06,1.08],[.22,.72],[.54,.59],[.81,.7],[.95,1.06],[1,.87]]
  sweep(m,path.map(([t,r])=>[...a.map((v,i)=>v+(b[i]-v)*t),width*r,width*r*flat]),8,[0,0,0])
}
function limb(m, leg) {
  const {rows, side, rear, lift, toe}=leg
  const centre=i=>[rows[i][1],rows[i][0],rows[i][2]]
  const upper=centre(13), knee=centre(7), ankle=centre(3), heel=[rows[1][1],.064+lift,toe+.012]
  const bend=rear ? [side*.137,rows[11][0],rows[11][2]+.041] : [side*.127,rows[11][0],rows[11][2]-.042]
  if(!rear){
    upper[2]+=.062
    const blade=[side*.096,.978,-.178]
    sweep(m,[[...blade,.043,.01],[side*.146,.9,-.108,.053,.012],[...upper,.018,.016]],10,[0,0,0])
  } else {
    const hip=[side*.127,.93,upper[2]+.132]
    bone(m,upper,hip,.033,1.36)
    bone(m,hip,[0,.958,upper[2]+.088],.027,1.44)
    bone(m,upper,[side*.085,.8,upper[2]-.127],.03)
  }
  bone(m,upper,bend,.033)
  bone(m,bend,knee,.022)
  bone(m,knee,ankle,.014)
  bone(m,ankle,heel,.016)
  bone(m,heel,[heel[0],lift+.023,toe+.056],.022,.86)
}

function frame(m,length) {
  const line=[]
  for(let i=0;i<=25;i++){
    const u=i/25,z=u*1.22,top=profile(barrel,z)[1]
    line.push([0,top-.075,-z*length,.021,.02])
  }
  sweep(m,line,10,[0,0,0])
  bone(m,line[0].slice(0,3),[0,1.125,0],.026)
  for(let i=1;i<24;i++){
    const [,y,z]=line[i]
    bone(m,[0,y,z],[0,y+.051,z-.012],.012,.8)
  }
  for(let r=0;r<16;r++){
    const a=.055+.04*r, [,top,low,w]=profile(barrel,a)
    const middle=(low+top)/2, depth=(top-low)/2-.046
    for(const s of [-1,1]){
      const path=[]
      for(let k=0;k<=12;k++){
        const t=k/12, angle=.065+t*(2.86-.87*(r/15)**3)
        path.push([s*(w-.031)*Math.sin(angle),middle+depth*Math.cos(angle),
          -(a+.052*Math.sin(angle)+.092*t*r/15)*length,.0065,.008])
      }
      sweep(m,path,7,[0,0,0])
    }
  }
  bone(m,[0,.62,-.027],[0,.539,-.391*length],.019)
}

function tail(skin,bones,length,phase){
  const root=-1.21*length
  const centre=t=>[
    .113*Math.sin(3.2*t)*t + t*t*(.146*phase-.084),
    .925+.044*Math.sin(4.7*t)-.803*t**1.33,
    root - .224*(1-Math.exp(-7*t))-.221*t-.045*Math.sin(5.9*t)
  ]
  for(let i=0;i<7;i++)bone(bones,centre(i*.057),centre((i+1)*.057),.017-i*.0012)
  for(let strand=-1;strand<19;strand++){
    const path=[], angle=strand*2.39996, main=strand<0, tEnd=main?.94:.886+.11*Math.sin(3.37*strand)
    for(let i=0;i<=22;i++){
      const u=i/22,t=tEnd*u,p=centre(t)
      const spread=main?0:(.021+.051*Math.sin(t*2.7)+.019*t)*(.85+.14*Math.cos(2.1*strand))
      const a=angle+.49*Math.sin(5*t+angle*.2)+.55*t
      p[0]+=spread*Math.cos(a)
      p[2]+=spread*Math.sin(a)*Math.min(1,3*t)+.023*t*Math.sin(9*t+angle)
      p[1]+=spread*Math.sin(a)*(1-Math.min(1,3*t))
      const taper=Math.max(.021,1-u**4), r=main?.041+.029*Math.sin(3*t):.009+.011*Math.sin(3.35*t)
      path.push([...p,r*taper,r*taper*(main?.86:.66)])
    }
    sweep(skin,path,main?16:7,[.04,.49+.105*Math.sin(angle),-.98])
  }
}

function horseShape({height,width,length=1,phase=0,preview=false}) {
  const skin=mesh(),bones=mesh(),legs=[]
  const join=clamp(width/height,.24,.48), rim=clamp(.11/height,.097,.202)
  phase=clamp(phase,-1,1)
  length=clamp(length,.65,1.65)
  for (const rear of [false,true]) for(const side of [-1,1]) legs.push(leg(side,rear,phase,length))
  shape(skin,length,join,rim,legs,preview)
  frame(bones,length)
  const frameEnd=bones.P.length
  for(const item of legs) {hoof(skin,item);limb(bones,item)}
  skin.tailStart=skin.P.length
  bones.tailStart=bones.P.length
  tail(skin,bones,length,phase)
  return {skin,bones,frameEnd}
}

function horse({x,y,z,height,width,length=1,phase=0,root,normals}) {
  const {skin,bones}=horseShape({height,width,length,phase})
  function finish(m){
    const P=Float32Array.from(m.P),F=Uint32Array.from(m.F)
    const count=P.length/3,J=new Uint16Array(count*4),W=new Uint8Array(count*4)
    for(let i=0;i<count;i++){
      const j=i*3
      P[j]=x+P[j]*height;P[j+1]=y+(P[j+1]-1)*height;P[j+2]=z+P[j+2]*height
      J[4*i]=root;W[4*i]=255
    }
    const data={P,N:normals(P,F),J,W,F}
    if(m===skin)data.extra=Float32Array.from(m.extra)
    return data
  }
  return {skin:finish(skin),bones:finish(bones)}
}

Object.assign(exports, { horse, horseShape })
}
__m['myth.js'] = exports => {
const { tube } = __req('made-parts.js')
const { horse } = __req('horse.js')
const TAU=Math.PI*2, lower=id=>id==='ghost'||id==='centaur'
function keepFaces(g,keep) {
  const F=[],v=[],map=new Int32Array(g.P.length/3).fill(-1)
  for(let i=0;i<g.F.length;i+=3){
    if (!keep(g.F[i],g.F[i+1],g.F[i+2])) continue
    for(let d=0;d<3;d++){
      const k=g.F[i+d]; if(map[k]<0) map[k]=v.push(k)-1
      F.push(map[k])
    }
  }
  const out={F:Uint32Array.from(F)}
  for(const key of ['P','N','J','W','extra','part','side','loadId']){
    if(!g[key])continue
    const n=g[key].length*3/g.P.length, a=new g[key].constructor(v.length*n)
    for(let i=0;i<v.length;i++) for(let j=0;j<n;j++)a[n*i+j]=g[key][n*v[i]+j]
    out[key]=a
  }
  return out
}
function append(g,patch,part=0) {
  const base=g.P.length/3,n=patch.P.length/3
  for(const key of ['P','N','J','W','extra','part','side','loadId','F']){
    if(!g[key])continue
    const a=g[key],b=patch[key],C=key==='J'?Uint16Array:key==='F'?Uint32Array:a.constructor
    const out=new C(a.length+(b?b.length:n*a.length/base));out.set(a)
    if(key==='F') for(let i=0;i<b.length;i++)out[a.length+i]=b[i]+base
    else if (b)out.set(b,a.length)
    else out.fill(key==='loadId'?-1:key==='part'?part:0,a.length)
    g[key]=out
  }
}
function mythForm(geo,body,made,w,parts,normals) {
  const id=w.id
  if(!['ghost','centaur','titan','dwarf','zombie','minotaur','burrow'].includes(id))return
  const at=name=>body.H[body.ix[name]], root=body.ix.root, hip=at('upperleg01.L')
  const x=0,y=hip.y,z=hip.z, p=at('head'), head=body.ix.head
  const width=Math.min(.52,Math.max(.25,hip.x*2.98))
  const q=made.info.recipe
  if(lower(id)){
    const excluded=i=>['thigh','shank','foot','tail'].includes(parts[geo.bones.part[i]])
    const remove=i=>!excluded(i)
    if(geo.shown){
      geo.shown=keepFaces(geo.shown,remove)
      if(!geo.shown.F.length)delete geo.shown
    }
    geo.bones=keepFaces(geo.bones,remove)
    if(geo.skin){
      const s=geo.skin
      const retained=i=>{
        if(s.P[i*3+1]>y+(id==='centaur'?.052:-.022))return true
        for(let k=4*i;k<4*i+4;k++) if(s.W[k] && /arm|hand|finger|wrist/.test(body.bones[s.J[k]]?.name)) return true
        return false
      }
      geo.skin=keepFaces(s,(a,b,c)=>retained(a)&&retained(b)&&retained(c))
    }
    if(id==='centaur'){
      const scale=Math.min(1.23,Math.max(.89,(y-made.data.floor)/.88))
      const horseParts=horse({x,y,z,height:1.14*scale,width,length:w.barrel??1,phase:w.stride??0,root,normals})
      append(geo.bones,horseParts.bones,parts.indexOf('pelvis'))
      if(geo.skin)append(geo.skin,horseParts.skin)
    }
  }
  if(!geo.skin || (!geo.hide&&id!=='ghost'))return
  const P=[],F=[],J=[],W=[],extra=[]
  const add=(geo,bone,tone=0,kind=0,cover=0)=>{
    const a=P.length/3
    for(const v of geo.P)P.push(v)
    for(const v of geo.F)F.push(v+a)
    for(let j=0;j<geo.P.length;j+=3){J.push(bone,0,0,0); W.push(255,0,0,0); extra.push(cover,kind,tone)}
  }
  const rings=(bone,n,count,point,tone=0,kind=0,cover=0)=>{
    const m={P:[],F:[]}
    for(let k=0;k<=count;k++)for(let a=0;a<n;a++){
      m.P.push(...point(k/count,TAU*a/n))
      if(!k)continue
      const i=(k-1)*n+a,j=(k-1)*n+(a+1)%n
      m.F.push(i,i+n,j,j,i+n,j+n)
    }
    add(m,bone,tone,kind,cover)
  }
  const taper=(a,b,c,r,bone,tone=-.27,kind=0,flat=1)=>{
    add(tube([a,b,c],t=>r*(1.013-t)**.73,9,{flat}),bone,tone,kind)
  }
  if(id==='ghost'){
    const curl=t=>-.39*t*t+.11*Math.sin(6*t)*t, sway=t=>-.167*t*t+.096*t*Math.sin(8.6*t)
    rings(root,64,26,(u,a)=>{
      const t=1-u, c=.12*width+.024, r=Math.max(.001,(.47*width+c*Math.sin(4*t))*(1-t**2)*(1+.095*Math.cos(10*a+6*t)))
      return [sway(t)+r*Math.cos(a), y+.1-.84*t+.022*t*Math.cos(5*a),z+curl(t)+.9*r*Math.sin(a)+.031*(1-t)]
    },.32)
    for(let j=0;j<22;j++) {
      const a=TAU*j/22, v=.47+.53*(.5+.5*Math.sin(11.2*j))
      rings(root,7,19,(u,k)=>{
        const t=1-u, b=a+t*1.33+.25*Math.sin(6*t+a), reach=width*(.4+.32*Math.sin(t*3.1))*(1-.6*t)
        const r=.032*(1.018-t)**.69
        return [sway(t)+reach*Math.cos(b)+r*Math.cos(k), y+.056-t*(.39+.42*v), z+curl(t)*v+reach*Math.sin(b)+r*Math.sin(k)]
      },.37)
    }
    if(q.head.kind==='human'){
      const f=q.head.size,H=f*q.head.tall,D=f*q.head.deep,A=f*q.head.wide
      rings(head,60,22,(u,a)=>{
        const front=Math.max(0,Math.sin(a)), t=Math.sin(Math.PI*.5*u), radius=Math.cos(Math.PI*.499*u)
        const drape=(1-u)**2
        return [p.x+A*(.125+.087*drape)*radius*Math.cos(a),p.y+H*(.223*t-(.191+.041*Math.cos(7*a))*drape+.318*front**5*drape),p.z+D*((.14+.057*drape)*radius*Math.sin(a)-.018-.066*u*u)]
      },-.55)
    }
  }
  if((id==='titan'||id==='dwarf') && q.head.kind==='human'){
    const f=q.head.size,A=f*q.head.wide,H=f*q.head.tall,D=f*q.head.deep, little=id==='dwarf'
    const dome=(t,a)=>{
      const r=(1-t**1.44)**.68*(1+.029*Math.cos(9*a)),front=Math.sin(a)
      return [p.x+A*(.103*r*Math.cos(a)-.045*t*t),p.y+H*(.073+(little?.253:.113)*t+.018*front*(1-t)),p.z+D*(.119*r*front-(little?.14:.04)*t*t)]
    }
    rings(head,48,14,dome,-.41,0,.53)
    rings(head,48,7,(t,a)=>{
      const q=dome(.006,a),r=.014*Math.sin(t*Math.PI)
      return [q[0]+A*r*Math.cos(a),q[1]+H*(t-.6)*.039,q[2]+D*r*Math.sin(a)]
    },-.2,1)
    for(const side of [-1,1]){
      if(little) taper([p.x+side*.065*A,p.y,p.z],[p.x+side*.137*A,p.y+.021*H,p.z-.017*D],[p.x+side*.22*A,p.y+.097*H,p.z-.055*D],.055*f,head,.28,0,.47)
      else for(let j=0;j<4;j++) {
        const a=j*.55-.77, x=side*Math.cos(a)*.09
        taper([x*A,p.y+.091*H,p.z+.08*D*Math.sin(a)],[x*A*1.3,p.y+.147*H,p.z+.1*D*Math.sin(a)],[x*A*1.62,p.y+(.19+.044*Math.cos(2*j))*H,p.z+.12*D*Math.sin(a)-.036],.04*f,head,.1)
      }
      if(little) for(let j=0;j<7;j++){
        const a=j/6, X=side*(.06-.056*a)*A
        taper([X,p.y-.044*H,p.z+D*(.052+.027*a)],[X*.91,p.y-.103*H,p.z+D*(.099+.032*a)],[X*.48,p.y-H*(.136+.097*a),p.z+D*(.084+.052*a)],.032*f,head,.62)
      }
    }
  }
  if(['titan','dwarf','centaur','minotaur','burrow'].includes(id)){
    const horse=id==='centaur', h=horse?.112:.064, scale=width/.306
    const cut=level=>{
      const {P,F}=geo.skin, segments=[]
      for(let j=0;j<F.length;j+=3){
        const a=F[j]*3,b=F[j+1]*3,c=F[j+2]*3
        if(level<Math.min(P[a+1],P[b+1],P[c+1])||level>Math.max(P[a+1],P[b+1],P[c+1]))continue
        const ends=[]
        for(let l=0;l<3;l++){
          const i=F[j+l]*3,k=F[j+(l+1)%3]*3
          if((P[i+1]<level)===(P[k+1]<level))continue
          const f=(level-P[i+1])/(P[k+1]-P[i+1])
          ends.push(P[i]+f*(P[k]-P[i]),P[i+2]+f*(P[k+2]-P[i+2])-z-.024)
        }
        if(ends.length===4)segments.push(ends)
      }
      return segments
    }
    const sections=new Map()
    function trace(u,a,edge) {
      const Y=y+h+(u-.5)*.049, ca=Math.cos(a),sa=Math.sin(a)
      if(!sections.has(u))sections.set(u,cut(Y))
      let r=0
      for(const [X,Z,B,C] of sections.get(u)){
        const dx=B-X,dz=C-Z, den=ca*dz-sa*dx
        if(Math.abs(den)<1e-9)continue
        const t=(sa*X-ca*Z)/den, hit=(X*dz-Z*dx)/den
        if(t>=0&&t<=1&&hit>r&&hit<.204*scale)r=hit
      }
      if(!r)r=.136*scale
      r+=edge
      return [ca*r,Y,z+.024+sa*r]
    }
    const waist=body.ix.spine04??root
    rings(waist,64,6,(u,a)=>trace(u,a,.006+.003*Math.sin(u*Math.PI)), -.32,1)
    for (const edge of [0,1]) rings(waist,64,2,(u,a)=>trace(edge+(u-.5)*.105,a,.006+.003*Math.sin(Math.PI*u)),.18,2.5)
    const buckle=trace(.5,Math.PI*.5,.011)
    rings(waist,8,6,(u,a)=>[buckle[0]+.022*Math.sin(Math.PI*u)*Math.cos(a),buckle[1]+(u-.5)*.053,buckle[2]+.011*Math.sin(Math.PI*u)*Math.sin(a)],.3,2.5)
    if(!horse)for(let j=0;j<15;j++){
      const a=TAU*j/15, tail=.137+.047*Math.cos(2*a)**2
      rings(root,12,6,(u,b)=>{
        const ang=a+.212*Math.cos(b)*(1-.2*(1-u)**4), r=1+.22*(1-u)+.073*Math.sin(b)
        return [.174*scale*r*Math.cos(ang),y+h-.022-tail*(1-u),z+.032+.129*scale*r*Math.sin(ang)]
      },-.43,0,.9)
    }
  }
  if (P.length) append(geo.skin,{P,F,J,W,N:normals(P,F),extra})
}

Object.assign(exports, { mythForm })
}
__m['quad-layout.js'] = exports => {
const isQuad = w => w?.id === 'wolf' || w?.id === 'trike'
const quadRanges = {
  span: [.8,1.36], girth: [.79,1.27], leg: [.78,1.24], neckScale: [.75,1.5],
  headScale: [.75,1.28], tailScale: [.6,1.42], hornScale: [.45,1.7], ridge: [0,2]
}
function quadTraits(w) {
  const out = {}
  for (const [k,[lo,hi]] of Object.entries(quadRanges)) {
    const n = w[k]
    out[k] = Number.isFinite(n) ? Math.max(lo, Math.min(hi,n)) : k==='ridge' ? (w.id==='wolf' ? 1.25 : 1.4) : 1
  }
  return out
}
const natureTypes = {none:'元の外皮',rock:'岩石',crystal:'結晶',roots:'樹木',
  skin:'素肌',pelt:'長い毛',plume:'羽毛',shell:'甲殻',decay:'腐敗',specter:'霊体',ice:'氷',lava:'溶岩'}
const hasRelief=k=>['rock','crystal','roots','pelt','plume'].includes(k)
const natureRanges = {density:[.25,1], growth:[.55,1.5]}
function natural(w) {
  if (!Object.hasOwn(natureTypes,w.nature)||w.nature==='none') return {}
  if (!['fusion','bird','snake','fish'].includes(w.id)&&!['rock','crystal','roots'].includes(w.nature)) return {}
  const result={nature:w.nature}
  if(!hasRelief(w.nature))return result
  for(const [key,[lo,hi]] of Object.entries(natureRanges)) {
    result[key]=Number.isFinite(w[key]) ? Math.max(lo,Math.min(hi,w[key])) : key==='density'?.75:1
  }
  return result
}
function quadLayout(w, layer) {
  const dino = w.id==='trike', traits = quadTraits(w)
  const { girth, leg, span, neckScale, headScale, tailScale } = traits
  const front = (dino?.67:.53)*span, back = -(dino?.65:.54)*span
  const lift = (leg-1)*(dino?.8:.73), half = (dino?.32:.19)*girth
  const p = {
    body: [0,(dino?1.03:.85)+lift,back], chest: [0,(dino?1.06:.91)+lift,.02*span],
    neck: [0,(dino?1.1:.96)+lift,front+.02]
  }
  const at = (a,b,c) => a.map((v,i)=>v+b[i]*c)
  p.head = at(p.neck,dino?[0,-.01,.46]:[0,.25,.42], neckScale)
  p.jaw = at(p.head,dino?[0,-.11,.12]:[0,-.048,.055],headScale)
  p.tail0 = at(p.body, dino?[0,.04,-.27]:[0,.015,-.19],1)
  const tail = (y,z) => at(p.tail0,[0,y*Math.min(1,leg/tailScale),z],tailScale)
  p.tail1 = dino?tail(-.09,-.47):tail(-.21,-.32)
  p.tail2 = dino?tail(-.24,-.92):tail(-.44,-.54)
  const tailTip = dino?tail(-.32,-1.54):tail(-.47,-.84)
  const footY = dino?.078:.055
  for(const s of ['L','R']) {
    const x = s==='L'?half:-half
    const legPoint = (wide,y,z) => [x*wide,footY+(y-footY)*leg,z]
    p['shoulder'+s] = [x,(dino?.82:.76)+lift,front]
    p['elbow'+s] = legPoint(dino?1.2:1.045,dino?.5:.47,front-(dino?.135:.15))
    p['wrist'+s] = legPoint(1.02,dino?.135:.15,front+.05)
    p['fingers'+s] = legPoint(1.02,footY,front+.07)
    p['hip'+s] = [x*.97,(dino?.92:.8)+lift,back]
    p['knee'+s] = legPoint(1.08,dino?.56:.51,back+(dino?.18:.22))
    p['ankle'+s] = legPoint(1,dino?.26:.24,back-(dino?.1:.14))
    p['toes'+s] = legPoint(1,footY,back-.07)
  }
  return {dino, points:p, ids:Object.keys(p), tailTip, footY, layer:layer??(dino?'plate':'mane'),seed:w.seed??1, ...traits, ...natural(w)}
}

const quad = (id,seed,c,t) => ({
  r:{}, w:{id,seed,generation:0,...quadTraits({id})}, c, ...(t?{t}:{}), k:'hide'
})
const QUADS = {wolf:quad('wolf',53901,'stone','fur'),trike:quad('trike',15457,'moss')}
const quadLabels = {
  span:'胴の長さ', girth:'胴の太さ', leg:'脚の長さ', neckScale:'首の長さ',
  headScale:'頭の大きさ', tailScale:'尾の長さ', hornScale:'角の長さ', ridge:'背中の突起'
}
const quadVariants = ['長い胴','大きな胸','長い脚','長い首','大きな頭','長い尾','大きな角','背中の突起','低い姿勢']
function quadChild(parent,slot,seed) {
  const s=structuredClone(parent), w=s.w
  w.seed=1+((Math.imul(seed,1664525)+Math.imul(slot+1,1013904223))>>>0)%2147483646
  w.generation=Math.min(Number.MAX_SAFE_INTEGER,1+(w.generation||0))
  let z=w.seed
  const rnd=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296)
  const v=quadTraits(w)
  Object.keys(quadRanges).forEach((key,i)=>{
    const [lo,hi]=quadRanges[key]
    const factor=slot===i? .85+.15*rnd() : slot===8 && key==='leg' ? .04 : (v[key]-lo)/(hi-lo)+.42*(rnd()-.5)
    w[key]=Math.round((lo+(hi-lo)*Math.min(1,Math.max(0,factor)))*100)/100
  })
  return s
}

Object.assign(exports, { QUADS, hasRelief, isQuad, natural, natureRanges, natureTypes, quadChild, quadLabels, quadLayout, quadRanges, quadTraits, quadVariants })
}
__m['quad-rig.js'] = exports => {
const { Vector3: V, Quaternion: Q, Matrix4 } = __req('three')

const D = Math.PI / 180
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const joint = id => id.replace(/[LR]$/, '')
const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1)
const NX = new V(-1, 0, 0), NY = new V(0, -1, 0), NZ = new V(0, 0, -1)
const quadChains = [
  ['body', 'chest', 'neck', 'head', 'jaw'],
  ['body', 'tail0', 'tail1', 'tail2'],
  ...['L', 'R'].flatMap(s => [
    ['body', 'chest', 'shoulder' + s, 'elbow' + s, 'wrist' + s, 'fingers' + s],
    ['body', 'hip' + s, 'knee' + s, 'ankle' + s, 'toes' + s]
  ])
]

function controls(id, dino) {
  const j = joint(id), left = id.endsWith('L')
  const turn = left ? Y : NY
  const range = (key, axis, lo, hi, weight = 1) => ({ key, axis, lo, hi, weight })
  switch (j) {
    case 'body':
      return [range('bodyPitch', X, -40, 40), range('bodyYaw', Y, -180, 180), range('bodyRoll', Z, -35, 35)]
    case 'chest':
      return [range('chestBend', X, -20, 23), range('chestTurn', Y, -26, 26), range('chestLean', Z, -22, 22)]
    case 'neck': case 'head': {
      const tilt = (j === 'neck' ? 46 : 38) - (dino ? 10 : 0)
      return [range('neckBend', X, -tilt, tilt), range('neckTurn', Y, -tilt, tilt), range('neckLean', Z, -25, 25, .18)]
    }
    case 'jaw': return [range('jaw', X, 0, dino ? 24 : 40)]
    case 'tail0': case 'tail1': case 'tail2': {
      const limit = dino ? 30 : 48
      return [range('tailUp', X, -limit, limit), range('tailSide', NY, -limit, limit)]
    }
    case 'shoulder': case 'hip':
      return [range('legFlex', NX, dino ? -38 : -56, dino ? 44 : 66),
        range('legSide', left ? Z : NZ, -12, dino ? 28 : 43),
        range('legTwist', turn, -34, 34, .15)]
    case 'elbow': return [range('elbow', NX, -23, dino ? 62 : 90)]
    case 'knee': return [range('knee', X, -27, dino ? 59 : 84)]
    case 'wrist': return [range('quadCarpus', X, -17, dino ? 55 : 78, .65)]
    case 'ankle': return [range('quadHock', NX, -23, dino ? 53 : 72, .65)]
    case 'fingers': case 'toes':
      return [range('ankle', X, -55, 75), range('quadPawTurn', turn, -35, 35)]
    default: return []
  }
}

function glide(node) {
  const t = node.a[0] * D, r = node.roll
  const dir = node.moves[0].axis.x
  return new V(0, -r * (1 - Math.cos(t)), -dir * r * (Math.sin(t) - .35 * t))
}

function place(node) {
  const p = node.parent
  if (p) {
    node.at.copy(node.delta)
    if (node.roll) node.at.add(glide(node))
    node.at.applyQuaternion(p.q).add(p.at)
    node.q.copy(p.q)
  } else {
    node.at.copy(node.bind).add(node.shift)
    node.q.identity()
  }
  const spin = new Q()
  node.moves.forEach((m, i) => {
    node.axes[i].copy(m.axis).applyQuaternion(node.q)
    node.q.multiply(spin.setFromAxisAngle(m.axis, node.a[i] * D))
  })
}

const axisNames = {x:X,y:Y,z:Z,'-x':NX,'-y':NY,'-z':NZ}
function motion([key,a,lo,hi,weight=1]) {
  const axis=Array.isArray(a)?new V(...a).normalize():axisNames[a]
  if(!axis||!axis.lengthSq()) throw Error('Axis missing for '+key)
  return {key,axis,lo,hi,weight}
}
function skeleton({ points, dino, chains=quadChains, moves:defs }, e) {
  const nodes = Object.create(null)
  const shift = new V(...[0,1,2].map(i => clamp(e.root?.[i] ?? 0, -2, 2)))
  for (const path of chains) {
    let parent = null
    for (const id of path) {
      if (!nodes[id]) {
        const bind = new V(...points[id]), moves = defs ? defs[id].map(motion) : controls(id, dino)
        const delta = parent ? bind.clone().sub(parent.bind) : new V()
        const roll = /^(knee|elbow|ankle|wrist|auxBend|auxTip)/.test(id) ? Math.min(.013, delta.length() * .032) : 0
        const node = nodes[id] = {
          id, parent, bind, delta, moves, shift, roll, q: new Q(), at: new V(),
          axes: moves.map(() => new V()), a: moves.map((_, i) => e[id]?.[i] ?? 0)
        }
        if (parent && !parent.child) parent.child = node
        place(node)
      }
      parent = nodes[id]
    }
  }
  return nodes
}

function gizmo(n) {
  const along = n.child && n.id !== 'head' ? n.child.at.clone().sub(n.at) :
    new V(0, 0, n.id === 'tail2' ? -.27 : .18).applyQuaternion(n.q)
  const moves = n.moves.map(({ key, lo, hi }, i) => {
    const axis = n.axes[i]
    let ref = along.clone().projectOnPlane(axis)
    if (ref.lengthSq() < .0004) ref = (Math.abs(axis.z) < .8 ? Z : X).clone().projectOnPlane(axis)
    return { id: n.id, i, key, lo, hi, from: 0, v: n.a[i], offset: 0, at: n.at.toArray(),
      axis: axis.toArray(), ref: ref.normalize().toArray(), len: clamp(along.length() * .62, .08, .27) }
  })
  return { id: n.id, moves, raw: { [n.id]: n.a.slice() }, pair: 0, free: true }
}

function increment(cols, miss, damping) {
  let a = damping, b = 0, c = 0, d = damping, f = 0, g = damping
  for (const { j: { x, y, z }, weight } of cols) {
    a += x*x*weight; b += x*y*weight; c += x*z*weight
    d += y*y*weight; f += y*z*weight; g += z*z*weight
  }
  const A = d*g-f*f, B = c*f-b*g, C = b*f-c*d, E = a*g-c*c, F = b*c-a*f, G = a*d-b*b
  const u = new V(A*miss.x+B*miss.y+C*miss.z, B*miss.x+E*miss.y+F*miss.z, C*miss.x+F*miss.y+G*miss.z)
  u.divideScalar(a*A + b*B + c*C)
  for (const col of cols) col.step = col.j.dot(u) * col.weight / D
}

function pull(nodes, { id, to, limits = true, floor = 0 }, edit, origin) {
  const tip = nodes[id], end = joint(id), paw = !origin && (end === 'fingers' || end === 'toes')
  if (!tip || !to?.every(Number.isFinite)) return
  const stop = origin || (end === 'head' ? 'neck' : end === 'tail2' ? 'tail0' :
    ['elbow','wrist','fingers'].includes(end) ? 'shoulder' : 'hip')
  const chain = []
  for (let n = tip.parent; n; n = n.parent) {
    chain.unshift(n)
    if (origin ? n.id===origin : joint(n.id) === stop) break
  }
  if (!chain.length || (origin ? chain[0].id : joint(chain[0].id)) !== stop) return
  const target = new V(...to)
  if (paw) target.y = Math.max(target.y, Math.min(tip.at.y, floor + tip.bind.y))
  const sole = paw && tip.q.clone().multiply(new Q().setFromAxisAngle(tip.moves[1].axis, -tip.a[1] * D))
  const cols = chain.flatMap(n => n.moves.map((m, i) => ({
    n, i, j: new V(), weight: m.weight,
    lo: limits ? Math.min(m.lo, n.a[i]) : -180, hi: limits ? Math.max(m.hi, n.a[i]) : 180
  })))
  const update = () => { for (const n of chain) place(n); place(tip) }
  const length = tip.delta.length() + chain.slice(1).reduce((v, n) => v + n.delta.length(), 0)
  let best = cols.map(c => c.n.a[c.i]), error = target.distanceToSquared(tip.at)
  for (let it = 0; it < 14 && error > 1e-7; it++) {
    const miss = target.clone().sub(tip.at)
    for (const { n, i, j } of cols) j.copy(tip.at).sub(n.at).cross(n.axes[i]).negate()
    let free = cols
    const damping = (.028 * length) ** 2 + .003 * error
    while (free.length) {
      increment(free, miss, damping)
      const active = free.filter(({ n, i, lo, hi, step }) => step > 0 ? n.a[i] < hi : n.a[i] > lo)
      if (active.length === free.length) break
      free = active
    }
    if (!free.length) break
    let gain = 14 / Math.max(14, ...free.map(c => Math.abs(c.step)))
    let residual=Infinity
    for(const c of free)c.initial=c.n.a[c.i]
    for(let trial=0;trial<(origin?7:1);trial++){
      for(const {n,i,lo,hi,step,initial} of free)n.a[i]=clamp(initial+gain*step,lo,hi)
      update()
      residual=target.distanceToSquared(tip.at)
      if(residual<error)break
      gain*=.5
    }
    if (residual < error) { error = residual; best = cols.map(c => c.n.a[c.i]) }
    else break
  }
  const round = v => Math.round(v * 10) / 10
  cols.forEach(({ n, i }, k) => { n.a[i] = round(best[k]) })
  update()
  if (paw) {
    const v = Z.clone().applyQuaternion(sole).applyQuaternion(tip.parent.q.clone().invert())
    const { lo, hi } = tip.moves[0]
    tip.a[0] = round(clamp(Math.atan2(-v.y, v.z) / D, limits ? lo : -180, limits ? hi : 180))
    place(tip)
    edit[id] = tip.a.slice()
  }
  for (const n of chain) edit[n.id] = n.a.slice()
}

function movePelvis(layout, initial, drag, edit) {
  const root = initial.body
  const to = new V(...drag.to)
  const tips = ['fingersL', 'fingersR', 'toesL', 'toesR']
  const delta = to.sub(root.at).clampLength(0, .52 * layout.leg)
  let lo = 0, hi = 1
  const before = { ...edit }
  for (let it = 0; it < 7; it++) {
    const t = it === 0 ? 1 : (lo + hi) * .5
    const shift = root.shift.clone().addScaledVector(delta, t)
    const attempt = { ...before, root: shift.toArray().map(v => Math.round(v * 1000) / 1000) }
    const nodes = skeleton(layout, attempt)
    const reached = tips.every(id => {
      const goal = initial[id].at
      pull(nodes, { ...drag, id, to: goal.toArray(), floor: goal.y - layout.footY }, attempt)
      return nodes[id].at.distanceTo(goal) < .002
    })
    if (reached) {
      Object.assign(edit, attempt)
      if (t === 1) break
      lo = t
    } else hi = t
  }
}

function quadSolve(layout, job = {}) {
  const edit = { ...job.e }
  let nodes = skeleton(layout, edit)
  if (job.drag) {
    if(layout.handles){
      const base=layout.handles[job.drag.id]
      if(base)pull(nodes,job.drag,edit,base)
    }
    else if (job.drag.id === 'body') movePelvis(layout, nodes, job.drag, edit)
    else pull(nodes, job.drag, edit)
    nodes = skeleton(layout, edit)
  }
  const matrices = new Float32Array(layout.ids.length * 16)
  const matrix = new Matrix4(), offset = new V()
  const dots = layout.ids.map((id, i) => {
    const n = nodes[id]
    offset.copy(n.bind).applyQuaternion(n.q).negate().add(n.at)
    matrix.makeRotationFromQuaternion(n.q).setPosition(offset).toArray(matrices, i * 16)
    return { id, at: n.at.toArray() }
  })
  const sel = nodes[job.sel] ? gizmo(nodes[job.sel]) : null
  return { matrices, dots, sel, edit }
}

Object.assign(exports, { controls, quadChains, quadSolve })
}
__m['bird-plan.js'] = exports => {
function plan(w) {
  const { span=1, girth=1, leg=1, headScale=1, tailScale=1, beak=1 }=w
  const lift=.55*(leg-1), y=.72+lift
  const points={
    body:[0,y,-.12], chest:[0,y+.145,.105], neck:[0,y+.26,.26],
    head:[0,y+.425,.37], jaw:[0,y+.425-.049*headScale,.37+.117*headScale],
    tail0:[0,y-.018,-.292], tail1:[0,y-.018-.12*tailScale,-.292-.27*tailScale]
  }
  const chains=[['body','chest','neck','head','jaw'],['body','tail0','tail1']]
  const moves={
    body:[['bodyPitch','x',-38,68],['bodyYaw','y',-180,180],['bodyRoll','z',-72,72]],
    chest:[['chestBend','x',-22,26],['chestTurn','y',-32,32],['chestLean','z',-24,24]],
    neck:[['neckBend','x',-40,46],['neckTurn','y',-52,52],['neckLean','z',-30,30]],
    head:[['neckBend','x',-43,58],['neckTurn','y',-72,72],['neckLean','z',-30,30]],
    jaw:[['jaw','x',0,32]],
    tail0:[['tailUp','x',-28,60],['tailSide','-y',-42,42]],
    tail1:[['tailUp','x',-25,35],['tailSide','-y',-30,30]]
  }
  const words={
    flap:['翼を上下に振る','下げる','上げる'],
    sweep:['翼を前後に振る','前へ','後ろへ'],
    incidence:['翼の角度を変える','前縁を上げる','前縁を下げる'],
    foldElbow:['翼の肘を曲げる','伸ばす','曲げる'],
    foldWrist:['手首で翼を畳む','広げる','畳む'],
    quills:['風切羽を後ろに払う','前へ','後ろへ'],
    clawCurl:['鉤爪を握る','開く','握る']
  }
  const names={body:'全身',chest:'胸',neck:'首',head:'頭',jaw:'下のくちばし',tail0:'尾の付け根',tail1:'尾羽'}
  const mounts={head:['neck','head','head'],tail:['body','tail0','tail']}
  const handles={head:'neck',tail1:'tail0'}
  for(const side of ['L','R']){
    const s=side==='L'?1:-1, label=s>0?'左の':'右の'
    const yz=s>0?'y':'-y',zz=s>0?'z':'-z',ny=s>0?'-y':'y'
    const x=.179*girth
    function joint(id,title,at,opts){
      points[id+side]=at
      names[id+side]=label+title
      moves[id+side]=opts
    }
    const wing=(dx,dy,z)=>[s*(x+dx*span),y+.251+span*dy,z]
    joint('wing','翼の付け根',wing(0,0,.17),
      [['flap',zz,-62,65],['sweep',yz,-32,62],['incidence','x',-44,48]])
    joint('wingElbow','翼の肘',wing(.335,.148,-.012),
      [['foldElbow',ny,-38,105],['flap',zz,-45,35],['incidence','x',-55,36,.35]])
    joint('wingWrist','翼の手首',wing(.7,.242,.205),
      [['foldWrist',yz,-20,138],['flap',zz,-54,43],['incidence','x',-40,45]])
    joint('wingTip','翼の先',wing(.991,.277,.14),
      [['quills',yz,-26,48],['flap',zz,-38,30]])
    const foot=(dx,dy,z)=>[s*dx*girth,.057+leg*(dy-.057),z]
    joint('hip','股関節',foot(.12,.739,-.103),[['legFlex','-x',-74,80],['legSide',zz,-10,42],['legTwist',yz,-35,35]])
    joint('knee','膝',foot(.151,.51,.084),[['knee','x',-41,76]])
    joint('ankle','足首',foot(.155,.294,-.096),[['quadHock','-x',-30,75]])
    joint('toes','足先',foot(.172,.057,.044),[['ankle','x',-65,92],['quadPawTurn',yz,-32,36]])
    joint('talon','鉤爪',foot(.174,.05,.123),[['clawCurl','x',-16,61]])
    chains.push(['body','chest','wing'+side,'wingElbow'+side,'wingWrist'+side,'wingTip'+side],
      ['body','hip'+side,'knee'+side,'ankle'+side,'toes'+side,'talon'+side])
    handles['wingTip'+side]='wing'+side
    handles['toes'+side]='hip'+side
    mounts['wing'+side]=['chest','wing'+side,'wing']
    mounts['leg'+side]=['body','hip'+side,'leg']
  }
  const pair=opts=>Object.fromEntries(Object.entries(opts).flatMap(([id,a])=>[[id+'L',a],[id+'R',a.slice()]]))
  const tuck=pair({hip:[-46,5],knee:[22],ankle:[55],toes:[62],talon:[45]})
  const poses=[
    {name:'翼を広げる',e:{}},
    {name:'飛び立つ',e:{...pair({wing:[42,6,-16],wingElbow:[7,-10],wingWrist:[8,-19],hip:[-15],ankle:[13],toes:[42],talon:[17]}),body:[8],neck:[-16],head:[-6],jaw:[24],tail0:[8]}},
    {name:'滑空',e:{...tuck,...pair({wing:[-15,-4,-14],wingElbow:[-10],wingWrist:[14,-6]}),body:[26],neck:[9],head:[-24],tail0:[-6]}},
    {name:'旋回',e:{...tuck,body:[22,13,36],wingL:[-26,24,-19],wingR:[-1,-8,-16],wingElbowL:[32],wingWristL:[27,-24],neck:[4,-22],head:[-10,-24,-19],tail0:[-4,-20]}},
    {name:'獲物をつかむ',e:{...pair({wing:[27,16,-19],wingElbow:[21,-29],wingWrist:[-7,-26],hip:[58,9],knee:[-26],ankle:[-13],toes:[20],talon:[18]}),neck:[28],head:[4],jaw:[12],tail0:[-17]}},
    {name:'翼を畳む',e:{...pair({wing:[-22,55,-8],wingElbow:[97,-7,-25],wingWrist:[122,-17,21],wingTip:[8,-6]}),neck:[-16,18],head:[12,24],tail0:[-5]}}
  ]
  return {points,chains,moves,words,names,mounts,handles,poses,w,span,girth,leg,headScale,tailScale,beak}
}

Object.assign(exports, { plan })
}
__m['snake-plan.js'] = exports => {
function plan(w) {
  const {span=1,girth=1,headScale=1,tailScale=1,hood=1,fang=1}=w
  const r=.132*girth, level=.904*r+.0015, bend=.296*girth
  const points={body:[0,level,0]}, names={body:'全身',neck:'首',head:'頭',jaw:'下あご'}
  const words={
    cobraLift:['前後に曲げる','反らす','前に曲げる'],
    cobraYaw:['横を向く','右へ','左へ'], cobraLean:['横に倒す','右へ','左へ'],
    coil:['とぐろを調整する','巻く','ほどく'],
    muzzle:['頭を上下に動かす','上へ','下へ']
  }
  const moves={
    body:[['bodyPitch','x',-38,38],['bodyYaw','y',-180,180],['bodyRoll','z',-38,38]],
    head:[['muzzle','x',-49,39],['cobraYaw','y',-42,42],['cobraLean','-z',-25,25]],
    jaw:[['jaw','x',0,48]]
  }
  const fore=['body'], aft=['body'], step=.177*span
  const pitches=[13,40,73,98,111,108,99,93,88,75,44,16]
  for(const [i,angle] of pitches.entries()) {
    const id=i===11?'head':i===10?'neck':'spine'+i
    const [,y,z]=points[fore.at(-1)], a=angle*Math.PI/180
    points[id]=[0,y+step*Math.sin(a),z+step*Math.cos(a)]
    fore.push(id)
    if(id==='head')continue
    if(id!=='neck')names[id]=(i<5?'胴の前側 '+(i+1):'フード '+(i-4))
    const limit=i<5?30:18
    moves[id]=[['cobraLift','x',-limit,limit],['cobraYaw','y',-23,23],['cobraLean','-z',-18,18]]
  }
  const [,y,z]=points.head
  points.jaw=[0,y-.046*headScale,z+.071*headScale]
  const orbit=10.43*tailScale**.47, count=27
  const taper=t=>1-.94*Math.pow(t,3.6)
  const ground=t=>{
    const a=t*orbit, d=bend+a*.0585*girth*(.72+.28*span)
    return [bend-d*Math.cos(a),level*taper(t)+.0022*t*t,-d*Math.sin(a)]
  }
  for(let i=1;i<=count;i++) {
    const t=i/(count+1),id='spine'+(i+9)
    const p=ground(t),q=ground((i+1)/(count+1))
    const x=q[0]-p[0],z=q[2]-p[2],d=Math.hypot(x,z)
    points[id]=p
    names[id]=i<=20?'とぐろ '+i:'尾 '+(i-20)
    moves[id]=[['tailUp',[-z/d,0,x/d],-25,38],['coil','y',-23,56]]
    aft.push(id)
  }
  function unroll(scale,waves) {
    const e={}
    let last=0
    for(let i=1;i<aft.length;i++){
      const p=points[aft[i]],q=points[aft[i+1]]??ground(1)
      const a=Math.atan2(q[0]-p[0],q[2]-p[2])*180/Math.PI
      const change=-scale*a+waves*Math.sin(.48*i)
      if(i>1)e[aft[i]]=[0,Math.round(((change-last+540)%360-180)*10)/10]
      last=change
    }
    return e
  }
  const poses=[
    {name:'とぐろ',e:{}},
    {name:'威嚇',e:{spine0:[-11],spine1:[-7],spine3:[12],spine4:[9],neck:[-9],head:[-22],jaw:[43],spine34:[13,11],spine35:[15,14]}},
    {name:'飛びかかる',e:{spine0:[21],spine1:[24],spine2:[20],spine3:[3],spine5:[-14],spine8:[-13],neck:[-9],head:[-35],jaw:[35]}},
    {name:'Ｓ字にうねる',e:{...unroll(1,48),spine0:[21],spine1:[24],spine2:[23],spine3:[21],spine4:[6],spine5:[-11],spine7:[-13],spine8:[-11],spine9:[-16],neck:[-16],head:[-26],jaw:[5]}},
    {name:'振り向く',e:{spine1:[0,-12,-7],spine2:[0,-10],spine3:[0,-10],spine4:[0,-10],spine5:[0,-10],spine6:[0,-9],spine7:[0,-8],spine8:[0,-7],spine9:[0,-7],neck:[0,-15],head:[14,-31],jaw:[9]}},
    {name:'鎌首をもたげる',e:{...unroll(1,16),spine0:[-19],spine1:[-10],spine3:[14],spine4:[18],spine5:[11],spine8:[-4],neck:[-15,15],head:[-24,24],jaw:[27]}}
  ]
  const mounts={head:['neck','head','head'],tail:['body',aft[1],'tail'],hood:['body',fore[1],'neck']}
  const handles={head:'spine3',spine7:'spine1',spine4:'spine0',spine15:'spine10',spine21:'spine15',spine27:'spine21',spine32:'spine27',spine36:'spine32'}
  return {w:{...w,span,girth,headScale,tailScale,hood,fang},points,names,words,moves,
    chains:[[...fore,'jaw'],aft],handles,poses,mounts,fore,aft,tip:ground(1),radius:r}
}

Object.assign(exports, { plan })
}
__m['fish-plan.js'] = exports => {
function plan(w) {
  const {span:s=1,girth:g=1,headScale:h=1,tailScale:t=1,fin:f=1,crest:c=1}=w
  const y=1.16, skull=.69*s, radius=Math.sqrt(g)
  const points={
    body:[0,y,-.13*s], chest:[0,y,.146*s], neck:[0,y,.407*s],
    head:[0,y,skull], jaw:[0,y-.063*h,skull+.158*h],
    tail0:[0,y,-.4*s],tail1:[0,y,-.78*s],tail2:[0,y+.024,-1.12*s],
    caudal:[0,y+.065,-1.39*s],dorsal:[0,y+.347*g,.022*s],
    dorsalTip:[0,y+.347*g+.37*c,-.077*s]
  }
  const names={body:'全身',chest:'胸',neck:'えらの後ろ',head:'頭',jaw:'下あご',
    tail0:'尾の付け根',tail1:'尾の中ほど',tail2:'尾びれの手前',caudal:'尾びれ',
    dorsal:'背びれの付け根',dorsalTip:'背びれの先'}
  const words={
    fishPitch:['上を向く／下を向く','上へ','下へ'],fishYaw:['横に曲げる','右へ','左へ'],
    finLift:['ひれを上下に動かす','下へ','上へ'],finSweep:['ひれを前後に動かす','前へ','後ろへ'],
    finTwist:['ひれをひねる','前縁を上げる','前縁を下げる'],
    finRake:['背びれを寝かせる','後ろへ','前へ'],finLean:['背びれを倒す','右へ','左へ']
  }
  const trunk=(a,b)=>[['fishPitch','x',-a,a],['fishYaw','y',-b,b]]
  const tail=(a,b)=>[['tailUp','x',-a,a],['tailSide','-y',-b,b]]
  const crest=(a,b)=>[['finRake','x',-a,12],['finLean','-z',-b,b]]
  const moves={
    body:[['bodyPitch','x',-80,80],['bodyYaw','y',-180,180],['bodyRoll','z',-110,110]],
    chest:trunk(14,22),neck:trunk(11,16),head:trunk(14,17),jaw:[['jaw','x',0,43]],
    tail0:tail(16,33),tail1:tail(20,37),tail2:tail(22,42),caudal:tail(21,48),
    dorsal:crest(25,24),dorsalTip:crest(26,30)
  }
  const chains=[['body','chest','neck','head','jaw'],['body','tail0','tail1','tail2','caudal'],['body','dorsal','dorsalTip']]
  const handles={head:'chest',jaw:'neck',caudal:'tail0',dorsalTip:'dorsal'}
  const mounts={head:['neck','head','head'],tail:['body','tail0','tail'],dorsal:['body','dorsal','dorsal'],caudal:['tail2','caudal','caudal']}
  for(const side of ['L','R']){
    const left=side==='L',sign=left?1:-1, label=left?'左の':'右の'
    const base='pecFin'+side,tip='pecTip'+side,vent='ventFin'+side
    const low=sign*.274*radius
    points[base]=[low,y-.151*g,.287*s]
    points[tip]=[low+sign*.41*f,y-.151*g-.115*f,.287*s-.322*f]
    points[vent]=[sign*.124*radius,y-.173*g,-.61*s]
    names[base]=label+'胸びれの付け根';names[tip]=label+'胸びれの先';names[vent]=label+'腹びれ'
    const fin=(a,b)=>[['finLift',left?'z':'-z',-a,a],['finSweep',left?'y':'-y',-b,b],['finTwist','x',-22,22,.25]]
    moves[base]=fin(48,25); moves[tip]=fin(35,22);moves[vent]=fin(37,20)
    chains.push(['body','chest',base,tip],['body','tail0',vent])
    handles[tip]=base
    mounts[base]=['chest',base,'fin'];mounts[vent]=['tail0',vent,'fin']
  }
  const poses=[
    {name:'基本姿勢',e:{}},
    {name:'獲物に突進',e:{body:[-9,9,-12],head:[-11],jaw:[39],chest:[0,-8],tail0:[3,18],tail1:[-6,14],tail2:[0,-26],caudal:[0,-29],pecFinL:[-27,16],pecFinR:[-17,13],dorsal:[-15]}},
    {name:'急旋回',e:{body:[0,-22,36],chest:[-5,21],neck:[0,14],head:[-5,10],tail0:[0,32],tail1:[1,33],tail2:[-3,26],caudal:[0,-14],pecFinL:[-30,11],pecFinR:[33,-17],jaw:[12]}},
    {name:'海面へ跳ぶ',e:{body:[-51,7,10],chest:[-8],neck:[-5],jaw:[26],tail0:[-12,-17],tail1:[-18,-20],tail2:[-16,15],caudal:[0,32],pecFinL:[-22,-9],pecFinR:[-19,-16]}},
    {name:'深く潜る',e:{body:[39,-16,-17],chest:[9],head:[5],tail0:[11,13],tail1:[15,15],tail2:[11,-22],caudal:[-13,-39],dorsal:[-19],pecFinL:[18,17],pecFinR:[24,19],ventFinL:[16],ventFinR:[16]}},
    {name:'身をよじる',e:{body:[-11,13,-57],chest:[4,-17],neck:[-6,-14],head:[-7,-8],jaw:[19],tail0:[8,27],tail1:[10,30],tail2:[-6,-18],caudal:[11,-35],pecFinL:[32,-12],pecTipL:[18],pecFinR:[-24],dorsalTip:[-9,18]}}
  ]
  return {points,names,words,moves,chains,handles,poses,mounts,w:{...w,span:s,girth:g,headScale:h,tailScale:t,fin:f,crest:c}}
}

Object.assign(exports, { plan })
}
__m['quad-poses.js'] = exports => {
const { quadLayout } = __req('quad-layout.js')
const { quadSolve } = __req('quad-rig.js')

const quadPoseNames = ['立つ', '歩く', '駆ける', '身を低く', '吠える', '振り向く']
const pads = ['fingersL', 'fingersR', 'toesL', 'toesR']

function step(layout, pose, drop, contacts) {
  const { dino, leg, points } = layout
  const stride = leg * (dino ? .8 : 1)
  let e = { ...pose, root: [0, -Math.round(1000 * leg * drop) / 1000, 0] }
  for (const [i, id] of pads.entries()) {
    const [forward, up = 0, pitch = 0] = contacts[i]
    const [x,y,z] = points[id], to = [x, y + up * stride, z + forward * stride]
    e = quadSolve(layout, { e, drag: { id, to, floor: 0, limits: true } }).edit
    const a = e[id]
    const level = a[0] + pitch - (i < 2 ? pose.chest?.[0] ?? 0 : 0)
    a[0] = Math.min(75, Math.max(-55, Math.round(level * 10) / 10))
  }
  return e
}

function quadPoses(dino, w = {}) {
  const layout = quadLayout({ ...w, id: dino ? 'trike' : 'wolf' })
  const clearance = dino ? Math.max(0, Math.round(20 * (1 - layout.leg) +
    12 * (layout.headScale - 1) + 2 * (layout.neckScale - 1))) : 0
  const crouch = dino ? .115 : .16 - .18 * Math.max(0, 1 - layout.leg)
  const poses = [
    {},
    step(layout, {
      neck: [dino ? 4 : 12, 7, 0], head: [-6, -4, 0], tail0: [12, 13], tail1: [10, 8], tail2: [7, -13]
    }, .024, [[.25,.105,dino ? 4 : 12], [-.16], [-.16], [.215]]),
    step(layout, {
      chest: [3, 0, 0], neck: [dino ? 8 - clearance : 30, 0, 0], head: [dino ? -4 : -22, 0, 0],
      jaw: [dino ? 7 : 18], tail0: [dino ? 13 : 40, -8], tail1: [7, 7], tail2: [-12, 9]
    }, .068, [[.125], [.395,.165,-8], [.28,.18,dino ? 12 : 28], [-.37]]),
    step(layout, {
      chest: [dino ? 4 : 7, 0, 0], neck: [dino ? 8 - clearance : 29, 0, 0], head: [dino ? -5 : -21, 0, 0],
      jaw: [6], tail0: [dino ? 9 : 27, 18], tail1: [1, 4], tail2: [10, -17]
    }, crouch, [[.17], [.29], [-.14], [.045]]),
    {
      neck: [dino ? -17 : -26, 0, 0], head: [dino ? -14 : -30, -4, 0],
      jaw: [dino ? 22 : 38], tail0: [dino ? 15 : 31, 7], tail1: [5, 10], tail2: [8, -5]
    },
    {
      neck: [dino ? -3 : -8, dino ? -26 : -42, 0], head: [6, dino ? -23 : -32, -6],
      tail0: [16, -22], tail1: [11, -20], tail2: [2, -8]
    }
  ]
  return poses.map((e, i) => ({ name: quadPoseNames[i], e }))
}

Object.assign(exports, { quadPoseNames, quadPoses })
}
__m['fusion.js'] = exports => {
const { natural, natureTypes } = __req('quad-layout.js')
const isFusion=w=>w?.id==='fusion'
const stations={
  frame:{title:'胴体',choices:{wolf:'獣',trike:'恐竜',human:'人型'},knobs:['girth','span','clavicle']},
  face:{title:'頭',choices:{
    human:'人',bird:'ワシ',wolf:'オオカミ',snake:'コブラ',fish:'サメ',wyrm:'竜',
    deer:'シカ',mandrill:'マンドリル',baboon:'ヒヒ',gorilla:'ゴリラ',mammoth:'マンモス',triceratops:'トリケラトプス',bull:'牛'
  },knobs:['headScale']},
  base:{title:'下半身',choices:{human:'人の脚',paws:'獣脚',saur:'恐竜脚',talons:'鳥の脚',snake:'蛇の胴',fish:'魚の尾',horse:'馬の四脚'},knobs:['tailScale','reach']},
  wings:{title:'背中',choices:{none:'翼なし',bird:'羽の翼',bat:'竜の翼'},knobs:['wingScale']},
  limbs:{title:'追加の肢',choices:{none:'なし',arms:'人の腕＋2本',claws:'鉤爪の腕',legs:'獣の脚',arms4:'人の腕＋4本'},knobs:[]},
  heads:{title:'頭の数',choices:{one:'1つ',three:'3つ'},knobs:[]}
}
const faces=stations.face.choices
const slots={
  frame:stations.frame,face:stations.face,base:stations.base,wings:stations.wings,
  fore:{title:'前脚',choices:{legs:'前脚',feathers:'鳥の前翼',fins:'魚の胸びれ',none:'前脚なし'},knobs:[]},
  fin:{title:'尾の先',choices:{plain:'元の形',fish:'魚の尾びれ',bird:'鳥の尾羽',sting:'サソリの毒針'},knobs:[]},
  limbs:stations.limbs,heads:stations.heads,
  leftFace:{title:'左の頭',choices:faces,knobs:[]},rightFace:{title:'右の頭',choices:faces,knobs:[]}
}
const sideKey=k=>k==='leftFace'||k==='rightFace'
const sideDefault=w=>w.face==='human'?'snake':w.face
const valueAt=(w,key)=>w[key]??(sideKey(key)?sideDefault(w):key==='fin'?'plain':key==='fore'?'legs':undefined)
const coreCount=Object.values(stations).reduce((n,x)=>n*Object.keys(x.choices).length,1)
const mutationModes={all:'完全変異',parts:'部位変異',bones:'骨格変異',size:'小変異',skin:'素材変異'}
const locks={...Object.fromEntries(Object.entries(slots).map(([k,x])=>[k,x.title])),skin:'色と外皮'}
const knobs={girth:'胴の太さ',span:'胴の長さ',clavicle:'鎖骨・肩幅',headScale:'頭の大きさ',reach:'手足の長さ',wingScale:'翼の長さ',tailScale:'尾の長さ'}
const breeds={
  griffin:['グリフォン','wolf','bird','paws','bird','none','one','rust','fur'],
  lamia:['ラミア','human','human','snake','none','none','one','moss','scales'],
  mermaid:['人魚','human','human','fish','none','none','one','deep','smooth'],
  drake:['有翼竜','trike','wyrm','saur','bat','none','one','moss','scales'],
  cerberus:['ケルベロス','wolf','wolf','paws','none','none','three','stone','fur'],
  hydra:['ヒュドラ','trike','snake','saur','none','none','three','violet','scales']
}
function options(w,key){
  if(sideKey(key)&&w.heads!=='three'||key==='fore'&&w.frame==='human')return []
  return Object.keys(slots[key].choices)
}
const core=w=>Object.keys(stations).map(k=>w[k]).join('.')
const signature=w=>core(w)+(w.heads==='three'?'.'+valueAt(w,'leftFace')+'.'+valueAt(w,'rightFace'):'')+'.'+valueAt(w,'fin')+(w.fore?'.'+w.fore:'')
const breedId=w=>Object.keys(breeds).find(id=>breeds[id].slice(1,7).join('.')===core(w)&&!w.fin&&!w.fore&&
  (w.heads==='one'||['leftFace','rightFace'].every(k=>valueAt(w,k)===sideDefault(w))))
const title=w=>breeds[breedId(w)]?.[0]??'キメラ'
function readFusion(w){
  const out={id:'fusion',seed:w.seed,generation:Number.isSafeInteger(w.generation)&&w.generation>0?w.generation:0,ridge:1}
  for(const k of Object.keys(stations)){
    const list=options(out,k)
    out[k]=list.includes(w[k])?w[k]:k==='base'?(out.frame==='human'?'snake':'paws'):list[0]
  }
  if(w.fore!=='legs'&&options(out,'fore').includes(w.fore))out.fore=w.fore
  if(w.fin!=='plain'&&options(out,'fin').includes(w.fin))out.fin=w.fin
  if(out.heads==='three')for(const key of ['leftFace','rightFace']){
    const face=Object.hasOwn(faces,w[key])?w[key]:sideDefault(out)
    if(face!==sideDefault(out))out[key]=face
  }
  for(const k of Object.keys(knobs))out[k]=Number.isFinite(w[k])?Math.max(.75,Math.min(1.25,w[k])):1
  for(const k of ['back','ribs'])if(Number.isInteger(w[k])&&w[k]>0)out[k]=Math.min(6,w[k])
  out.enamel=['jade','ruby'].includes(w.enamel)?w.enamel:out.base==='fish'?'jade':'ruby'
  out.mode=Object.hasOwn(mutationModes,w.mode)?w.mode:'all'
  out.locks=Object.keys(locks).filter(k=>(k==='skin'||options(out,k).length)&&Array.isArray(w.locks)&&w.locks.includes(k))
  return Object.assign(out,natural(w))
}
function sharkWalker(){
  const s=presetFusion('mermaid')
  s.w=readFusion({...s.w,face:'fish',base:'human',headScale:1.17,girth:1.04})
  s.e={jaw:[12],chest:[6,-10],neck:[-5,10],shoulderL:[23,7],elbowL:[27],shoulderR:[-13,12],elbowR:[14],hipL:[10,5],kneeL:[11],ankleL:[-1,-5],hipR:[-6,5],kneeR:[0],ankleR:[-6,-5]}
  return s
}
const uppers={
  human:'human', triceratops:'trike', wolf:'wolf', bull:'wolf', bird:'wolf',
  fish:'wolf', snake:'wolf', wyrm:'trike', deer:'wolf', mammoth:'trike',
  gorilla:'human', mandrill:'human', baboon:'human'
}
const front={bird:'feathers',fish:'fins',snake:'none',talons:'feathers'}
const source={
  wolf:['wolf','paws'], trike:['triceratops','saur'], bird:['bird','talons'],
  snake:['snake','snake'], fish:['fish','fish'], centaur:['human','horse'], minotaur:['bull','human']
}
const mean=v=>typeof v==='object'&&v?((v.L??1)+(v.R??1))/2:v

function adaptable(s){
  if(isFusion(s.w))return s
  const old=s.w??{},id=old.id,r=s.r??{}
  let [face,base]=source[id]??['human','human']
  const head=r.head?.kind
  if(head&&Object.hasOwn(uppers,head)&&!(id==='minotaur'&&head==='deer'))face=head
  const animal=['trike','wolf','bird','snake','fish'].includes(id)
  const frame=animal?uppers[face]:'human'
  const nature=old.nature??({ghost:'specter',zombie:'decay',burrow:'rock',bird:'plume'})[id]
  const w=readFusion({id:'fusion',seed:old.seed||49561,generation:old.generation,face,base,frame,
    wings:'none',fore:front[id],limbs:r.arms?.pairs===3?'arms4':r.arms?.pairs===2?'arms':'none',
    heads:'one',girth:old.girth??r.ribs?.width,span:id==='bird'?1:old.span??r.lumbar?.length,
    headScale:old.headScale??r.head?.size,clavicle:mean(r.clavicle?.length),reach:old.leg??mean(r.upperArm?.length),
    wingScale:id==='bird'?old.span:1,tailScale:old.tailScale??old.barrel??r.tail?.length,
    back:(r.lumbar?.count??5)-5,ribs:(r.ribs?.pairs??10)-10,nature,density:old.density,growth:old.growth})
  return {r:{},x:s.x,s:s.s,o:1,k:s.k??'hide',p:'pose/stand',c:s.c,...(s.t?{t:s.t}:{}),w}
}
function mixSource(s){
  const parent=adaptable(s)
  return {...parent,w:{...parent.w,mode:'all'}}
}
function presetFusion(id){
  const [,frame,face,base,wings,limbs,heads,c,t]=breeds[id]
  return {r:{},w:readFusion({id:'fusion',frame,face,base,wings,limbs,heads,seed:49561+Object.keys(breeds).indexOf(id)*3571}),k:'hide',c,...(t!=='scales'?{t}:{})}
}
function exchange(w,key,value) {
  if(!Object.hasOwn(slots,key)||!options(w,key).includes(value)||w.locks.includes(key))return
  if(key==='heads'&&value==='one'&&w.locks.some(sideKey))return
  if(key==='frame'&&value==='human'&&w.locks.includes('fore'))return
  const raw={...w,[key]:value}
  if(key==='face'&&w.heads==='three')for(const side of ['leftFace','rightFace'])raw[side]=valueAt(w,side)
  const next=readFusion(raw)
  if(w.locks.some(k=>k!=='skin'&&valueAt(w,k)!==valueAt(next,k)))return
  return next
}
const usableKnobs=w=>Object.keys(knobs).filter(k=>(k!=='wingScale'||w.wings!=='none')&&(k!=='tailScale'||w.frame!=='human'||w.base!=='human'||!!w.fin))
const colours=['deep','rust','moss','violet','bone','stone']
const textures=['fur','scales','smooth',...Object.keys(natureTypes).filter(k=>k!=='none')]
function familyKey(w){return 'fusion/'+core(w)+(w.fore?'.'+w.fore:'')+(w.back?'.back'+w.back:'')+(w.fin?'.'+w.fin:'')+(w.leftFace||w.rightFace?'.'+valueAt(w,'leftFace')+'.'+valueAt(w,'rightFace'):'')}
function retainPose(s,w){
  const before=s.w
  const next={...s,w}
  if(!s.e)return next
  const e={}
  for(const [j,v] of Object.entries(s.e)){
    if(/^spine3[0-5]$/.test(j)&&+j.slice(5)>=30+(w.back||0))continue
    if(before.frame!==w.frame && !/^(wing|skull|bite|nape)/.test(j))continue
    if(before.fore!==w.fore && /^(shoulder|elbow|wrist|fingers|pecFin|pecTip)/.test(j))continue
    if(before.base!==w.base && /^(spine(?!3[0-5])|caudal|tail|dorsal|vent|mirror|root|hip|knee|ankle|toes|talon)/.test(j))continue
    if(before.base!==w.base && w.frame==='human' && /^pec/.test(j))continue
    if(w.frame==='human'&&w.base==='human'&&!w.fin&&/^tail/.test(j))continue
    if(j==='biteL'&&valueAt(before,'leftFace')!==valueAt(w,'leftFace'))continue
    if(j==='biteR'&&valueAt(before,'rightFace')!==valueAt(w,'rightFace'))continue
    if(before.wings!==w.wings && /^wing/.test(j))continue
    if(before.face!==w.face && /^(jaw|bite)/.test(j))continue
    if(before.limbs!==w.limbs && /^aux/.test(j)){
      if(![before.limbs,w.limbs].every(v=>v==='arms'||v==='arms4')||/2[LR]$/.test(j))continue
    }
    if(before.heads!==w.heads && /^(skull|bite|nape)/.test(j))continue
    e[j]=v.slice()
  }
  if(Object.keys(e).length)next.e=e
  else delete next.e
  return next
}
function unlocked(w,mode=w.mode){
  const keys=Object.keys(slots).filter(k=>!w.locks.includes(k)&&options(w,k).length)
  const dimensions=keys.flatMap(k=>slots[k].knobs).filter(k=>usableKnobs(w).includes(k))
  const swaps=keys.filter(k=>options(w,k).some(v=>v!==valueAt(w,k)&&exchange(w,k,v)))
  const parts=swaps.filter(k=>['frame','face','base','wings','fin','fore','leftFace','rightFace'].includes(k))
  const bones=swaps.filter(k=>['heads','limbs','wings'].includes(k))
  const surface=!w.locks.includes('skin')
  return {dimensions,parts,bones,surface,ready:({all:!!(dimensions.length||swaps.length||surface),size:!!dimensions.length,parts:!!parts.length,bones:!!bones.length,skin:surface})[mode]}
}
function children(s,nonce){
  const parent=s.w,mode=parent.mode,{dimensions,parts,bones,surface,ready}=unlocked(parent)
  if(!ready)return []
  let z=(nonce^parent.seed)>>>0
  if(mode==='all')z=Math.imul(z,0x9e3779b1)>>>0
  const rand=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296)
  const pick=xs=>xs[Math.floor(rand()*xs.length)]
  function shuffle(a){
    for(let j=a.length-1;j>0;j--){const i=Math.floor(rand()*(j+1));[a[j],a[i]]=[a[i],a[j]]}
    return a
  }
  const bags={}
  function deal(key,list){
    if(!bags[key]?.length)bags[key]=shuffle(list.slice())
    return bags[key].pop()
  }
  function mixed(w){
    for(const key of ['face','frame','base','wings','fin','limbs','heads']){
      if(w.locks.includes(key))continue
      const choices=options(w,key).filter(v=>exchange(w,key,v))
      if(key==='heads'&&choices.length>1)choices.push('one')
      if(key==='limbs')choices.push('none','none')
      w=exchange(w,key,deal(key,choices))
    }
    if(w.frame!=='human'&&!w.locks.includes('fore')){
      const fore=deal('fore',['legs','legs','legs','feathers','fins','none'])
      w=exchange(w,'fore',fore)
    }
    if(w.heads==='three'){
      const avoid=new Set([w.face])
      for(const key of ['leftFace','rightFace'])if(w.locks.includes(key))avoid.add(valueAt(w,key))
      for(const key of ['leftFace','rightFace'])if(!w.locks.includes(key)){
        const v=pick(options(w,key).filter(v=>!avoid.has(v)))
        w=exchange(w,key,v);avoid.add(v)
      }
    }
    return w
  }
  const out=[],seen=new Set(),structures=new Set([signature(parent)])
  for(let attempt=0;attempt<500&&out.length<9;attempt++){
    const n=out.length
    let w=structuredClone(parent),c=s.c,t=s.t??'scales'
    const keys=mode==='bones'?bones:mode==='parts'?parts:mode==='all'?[...new Set([...parts,...bones])]:[]
    if(mode==='all'&&keys.length){
      w=mixed(w)
      if(attempt<18&&structures.has(signature(w))){
        for(const k of ['fin','limbs','wings','frame']){
          if(w.locks.includes(k))continue
          const alt=options(w,k).map(v=>exchange(w,k,v)).find(x=>x&&!structures.has(signature(x)))
          if(alt){w=alt;break}
        }
        if(structures.has(signature(w)))continue
      }
    }else if(keys.length){
      const start=(n+Math.floor(attempt/9))%keys.length
      for(let i=0;i<keys.length;i++){
        if(i&&rand()>.36)continue
        const key=keys[(i+start)%keys.length]
        const valid=options(w,key).filter(v=>v!==valueAt(parent,key)&&exchange(w,key,v))
        if(valid.length)w=exchange(w,key,pick(valid))
      }
    }
    if(mode==='size'||mode==='all'){
      const active=dimensions.filter(k=>usableKnobs(w).includes(k))
      for(let i=0;i<active.length;i++){
        const k=active[i]
        if(mode==='size'&&i!==n%active.length&&rand()>.25)continue
        if(mode==='all'){
          const ideal=k==='headScale'?(w.heads==='three'?.94:1.04):k==='wingScale'?.94:1
          w[k]=Math.round((.16*w[k]+.84*ideal+(rand()-.5)*.19)*100)/100
          continue
        }
        const delta=(rand()<.5?-1:1)*(.06+.17*rand())
        w[k]=Math.max(.75,Math.min(1.25,Math.round(100*(w[k]+delta))/100))
      }
    }
    if(surface&&(mode==='skin'||mode==='all')){
      c=mode==='all'?deal('palette',colours):pick(colours)
      const finish=mode==='skin'&&attempt<textures.length?textures[(attempt*5+(nonce>>>0))%textures.length]:deal('coat',textures)
      if(Object.hasOwn(natureTypes,finish)){
        const coat=natural({...w,nature:finish})
        delete w.density;delete w.growth
        Object.assign(w,coat)
      }else{
        delete w.nature;delete w.density;delete w.growth
        t=finish
      }
    }
    const fingerprint=(x,col,texture)=>JSON.stringify([signature(x),...usableKnobs(x).map(k=>x[k]),col,x.nature??texture])
    const key=fingerprint(w,c,t)
    if(key===fingerprint(parent,s.c,s.t??'scales')||seen.has(key))continue
    seen.add(key);structures.add(signature(w))
    w.generation=Math.min(Number.MAX_SAFE_INTEGER,parent.generation+1)
    const child=retainPose(s,w)
    child.c=c
    if(t==='scales')delete child.t
    else child.t=t
    if(mode==='skin'||mode==='all')child.k='hide'
    out.push(child)
  }
  return out
}
function labelChild(parent,child,words) {
  const w=child.w,before=parent.w
  if(before.mode==='all'&&signature(before)!==signature(w)&&!before.locks.includes('face')&&!before.locks.includes('base')){
    return faces[w.face]+' × '+slots.base.choices[w.base]
  }
  const changes=Object.keys(slots).filter(k=>options(w,k).length&&valueAt(before,k)!==valueAt(w,k)).map(k=>k==='heads'?'頭'+slots[k].choices[w[k]]:slots[k].choices[valueAt(w,k)])
  if(changes.length)return changes.slice(0,2).join('・')
  if(parent.c!==child.c||parent.t!==child.t||before.nature!==w.nature)return words.hides[child.c]+'・'+(natureTypes[w.nature]??words.surfaces[child.t??'scales'])
  const k=usableKnobs(w).sort((a,b)=>Math.abs(w[b]-before[b])-Math.abs(w[a]-before[a]))[0]
  return knobs[k]+' '+Math.round(w[k]*100)+'%'
}

Object.assign(exports, { adaptable, breedId, breeds, children, coreCount, exchange, familyKey, front, isFusion, knobs, labelChild, locks, mixSource, mutationModes, options, presetFusion, readFusion, retainPose, sharkWalker, signature, slots, stations, title, unlocked, uppers, usableKnobs, valueAt })
}
__m['fusion-tail-plan.js'] = exports => {
const curve=(a,b)=>[['flukeRise','x',-a,a],['flukeBend','-y',-b,b]]
const bend=(a,b)=>[['lowerPitch','x',-a,a],['lowerSide','z',-b,b]]

function mermaid(l){
  const {w:{girth:g,tailScale:t},points,names,moves,handles,mounts}=l
  const size=Math.sqrt(g),len=.34+.66*t
  const line=['body','spine0','spine1','spine2','spine3','tail0','tail1','tail2','caudal']
  const guide=[[-.103,-.004],[-.237,.006],[-.399,.031],[-.581,.008],
    [-.773,-.079],[-.931,-.252],[-1.015,-.464],[-.995,-.705]]
  for(const [i,[y,z]] of guide.entries()) {
    const id=line[i+1]
    points[id]=[0,y*len,z*t]
    moves[id]=i<4?bend(i<2?15:24,18):curve(i===7?45:29,26)
    names[id]=['腰の下','腰びれの付け根','魚体の上部','魚体の下部','尾の付け根','尾の中ほど','尾びれの手前','尾びれ'][i]
  }
  l.chains.push(line)
  mounts.lower=['body','spine0','tail']
  mounts.caudal=['tail2','caudal','caudal']
  const base=points.spine1
  for(const side of ['L','R']){
    const sign=side==='L'?1:-1,label=sign>0?'左の':'右の'
    const a='pecFin'+side,b='pecTip'+side
    points[a]=[sign*.152*g,base[1],base[2]-.031]
    points[b]=[sign*(.152*g+.139*size),base[1]-.157*len,base[2]-.182*len]
    names[a]=label+'腰びれ';names[b]=label+'腰びれの先'
    const fin=(x,z)=>[['finStream','x',-x,x],['finFan',sign>0?'z':'-z',-z,z]]
    moves[a]=fin(28,34);moves[b]=fin(36,36)
    l.chains.push([...line.slice(0,3),a,b])
    mounts[a]=['spine1',a,'fin']
    handles[b]=a
  }
  Object.assign(handles,{spine3:'spine0',tail1:'spine2',caudal:'tail0'})
  l.lower={line,tip:[0,-.928*len,-.828*t]}
  const edits=[{},
    {spine2:[-9,4],spine3:[16,7],tail0:[12],tail1:[12,-18],tail2:[16,-21],caudal:[-13],pecFinL:[-7,30],pecFinR:[-8,26]},
    {spine1:[10],spine2:[19],spine3:[10],tail0:[-12,8],tail1:[-22,7],tail2:[-19,9],caudal:[-29],pecFinL:[8,-13],pecFinR:[10,-16]},
    {spine1:[-3,-14],spine2:[-8,-13],tail0:[0,-19],tail1:[7,-23],tail2:[14,-23],caudal:[25,-17],pecFinL:[-8,28],pecFinR:[18,-15]},
    {spine1:[-11,6],spine2:[-8,6],tail0:[12,16],tail1:[17,13],tail2:[14],caudal:[19,-14],pecFinR:[-22,18],pecFinL:[-24,17]},
    {spine0:[-12],spine1:[-11],spine2:[-11],spine3:[-10],tail0:[-24],tail1:[-18],tail2:[4],caudal:[11],pecFinL:[8,-11],pecFinR:[8,-11]}
  ]
  edits.forEach((e,i)=>Object.assign(l.poses[i].e,e))
}

function lamia(l){
  const {points,moves,names,w:{girth:g,tailScale:t}}=l
  const line=['body'],length=.9+.1*t,scale=g*(.93+.07*t)
  const rise=.949*length, floor=-rise-.144*g
  const guide=[[-.129,-.008],[-.311,.043],[-.496,.133],[-.692,.144],[-.864,.055]]
  const turns=11.46+(t-1)*3.06
  function point(i){
    if(i<5)return [0,guide[i][0]*length,guide[i][1]*scale]
    const f=(i-5)/17,a=turns*f,r=(.374+.071*a)*scale
    const up=Math.max(0,(f-.806)/.194)
    return [r*Math.cos(a)-.374*scale,floor+.144*g*(1-.951*f**3.8)+.237*up*up,
      (-.148*scale-r*Math.sin(a))]
  }
  for(let i=0;i<22;i++){
    const id='spine'+i
    line.push(id);points[id]=point(i)
    names[id]=i<5?'蛇の胴 '+(i+1):i<18?'とぐろ '+(i-4):'尾 '+(i-17)
    if(i<5)moves[id]=bend(14,14)
    else{
      const a=points[id],b=point(i+1),x=b[0]-a[0],z=b[2]-a[2],d=Math.hypot(x,z)
      moves[id]=[['tailUp',[-z/d,0,x/d],-19,34],['uncoil','-y',-16,48]]
    }
  }
  l.lower={line,tip:point(22),floor}
  l.chains.push(line)
  l.mounts.lower=['body','spine0','tail']
  Object.assign(l.handles,{spine4:'spine0',spine9:'spine5',spine13:'spine9',spine17:'spine13',spine21:'spine17'})
  const edits=[{},
    {spine17:[3,7],spine18:[8,5],spine19:[12,6],spine20:[9,-3],spine21:[7,-4]},
    {spine11:[0,4],spine12:[0,5],spine13:[0,3],spine14:[0,6],spine15:[0,7],spine17:[0,10],spine18:[0,11],spine19:[2,14],spine20:[7,17]},
    {spine8:[0,9],spine9:[0,7],spine10:[0,5],spine14:[0,7],spine15:[0,5],spine19:[8,18],spine20:[12,20]},
    {spine15:[2,6],spine16:[3,6],spine17:[5,9],spine18:[6,12],spine19:[6,8],spine20:[-4,-6]},
    {spine18:[0,3],spine19:[0,2],spine20:[-3,0],spine21:[-7,0]}
  ]
  edits.forEach((e,i)=>Object.assign(l.poses[i].e,e))
}

function extend(l){
  Object.assign(l.words,{
    lowerPitch:['下半身を曲げる','前へ','後ろへ'],lowerSide:['左右に振る','右へ','左へ'],
    flukeRise:['尾を上下に振る','下へ','上へ'],flukeBend:['尾を横に振る','右へ','左へ'],
    finStream:['ひれを流す','前へ','後ろへ'],finFan:['ひれを広げる','閉じる','広げる'],
    uncoil:['とぐろを調整する','巻く','ほどく']
  })
  if(l.w.base==='snake')lamia(l)
  else mermaid(l)
}

Object.assign(exports, { extend })
}
__m['fusion-human-plan.js'] = exports => {
function extend(l) {
  const {points:p,moves,names,chains,mounts,handles,poses}=l
  const {span:s,girth:g,headScale:h,reach:r}=l.w
  p.chest=[0,.318*s,0]
  p.neck=[0,.588*s,-.013*g]
  p.head=[0,.738*s,.018*g]
  p.jaw=[0,p.head[1]+.025*h,p.head[2]+.015*h]
  Object.assign(names,{chest:'胸と背骨',neck:'首',head:'頭',jaw:'下あご'})
  moves.chest=[['chestBend','x',-27,35],['chestTurn','y',-44,44],['chestLean','z',-28,28]]
  moves.neck=[['neckBend','x',-32,32],['neckTurn','y',-45,45],['neckLean','z',-25,25]]
  moves.head=[['neckBend','x',-26,22],['neckTurn','y',-31,31],['neckLean','z',-17,17]]
  moves.jaw=[['jaw','x',0,18]]
  chains.push(['body','chest','neck','head','jaw'])
  mounts.head=['neck','head','head']
  handles.head='neck'
  const add=(a,x,y,z)=>[a[0]+x*r,a[1]+y*r,a[2]+z*r]
  for(const side of ['L','R']){
    const left=side==='L', sign=left?1:-1, label=left?'左の':'右の'
    const shoulder='shoulder'+side, elbow='elbow'+side, wrist='wrist'+side, fingers='fingers'+side
    p[shoulder]=[sign*.207*g,.531*s,0]
    p[elbow]=add(p[shoulder],sign*.123,-.274,-.022)
    p[wrist]=add(p[elbow],sign*.087,-.224,.105)
    p[fingers]=add(p[wrist],sign*.028,-.077,.026)
    names[shoulder]=label+'肩';names[elbow]=label+'肘'
    names[wrist]=label+'手首';names[fingers]=label+'指'
    const out=left?'z':'-z', twist=left?'y':'-y'
    moves[shoulder]=[['armFlex','-x',-42,145],['armSide',out,-28,128],['armTwist',twist,-72,72,.23]]
    moves[elbow]=[['elbow','-x',-23,112],['forearm',twist,-75,75,.14]]
    moves[wrist]=[['wristFlex','-x',-58,65],['ulnar',left?'-z':'z',-24,31]]
    moves[fingers]=[['grip','-x',-12,83]]
    chains.push(['body','chest',shoulder,elbow,wrist,fingers])
    mounts['arm'+side]=['chest',shoulder,'arm']
    handles[fingers]=shoulder
  }
  const addPose=(i,e,head,jaw)=>{
    Object.assign(poses[i].e,e)
    if(l.w.face==='human')Object.assign(poses[i].e,{head,jaw:[jaw]})
  }
  addPose(1,{chest:[14,17],neck:[-7,-9],shoulderL:[49,8,-21],elbowL:[8],wristL:[-26],fingersL:[-9],
    shoulderR:[-17,28,-10],elbowR:[75],fingersR:[71]},[3,-11],10)
  addPose(2,{chest:[24,-8],neck:[-19,12],shoulderL:[-34,30,15],elbowL:[-17],
    shoulderR:[106,14,-12],elbowR:[-18],wristR:[-13],fingersR:[-9]},[-13,5],0)
  addPose(3,{chest:[0,30,14],neck:[-6,26],shoulderL:[-20,57,-12],elbowL:[7],wristL:[-20],
    shoulderR:[32,50,4],elbowR:[22],wristR:[-21]},[-8,14,-5],0)
  addPose(4,{chest:[-8],neck:[-13,6],shoulderL:[43,42,14],elbowL:[40],wristL:[-18],
    shoulderR:[40,33,13],elbowR:[46],wristR:[-22]},[-9,-7],14)
  addPose(5,{chest:[6,-7,-5],neck:[10,13],shoulderL:[8,-20,-19],elbowL:[56],fingersL:[24],
    shoulderR:[9,-15,-14],elbowR:[34],fingersR:[27]},[9,7,9],0)
}

Object.assign(exports, { extend })
}
__m['fusion-wing-plan.js'] = exports => {
const { plan: bird } = __req('bird-plan.js')

const segments=['wing','wingElbow','wingWrist','wingTip']
function extend(l){
  const {frame,wings,span=1,girth=1,wingScale=1}=l.w
  if(wings==='none')return
  const human=frame==='human',trike=frame==='trike',bat=wings==='bat'
  const size=wingScale*(human ? .84 : trike ? 1.26 : 1.04)*(bat?.93:1)
  const width=(human ? .123 : trike ? .27 : .143)*girth
  const height=human ? .164*span : (trike ? .264 : .058)*Math.sqrt(girth)
  const depth=human?-.082*girth:(trike ? .335 : .298)*span
  const [x,y,z]=l.points.chest
  const base=bird({})
  const flare=human ? .47 : .36,sweep=human ? .33 : .185
  l.wingFit={size,flare,sweep}
  const edits=[
    null,
    {wing:[21,6,-7],wingElbow:[8,-6],wingWrist:[7,-4],wingTip:[4,-8]},
    bat ? {wing:[-30,9,-5],wingElbow:[-13,7,6],wingWrist:[5,4,2],wingTip:[-6,5]}
        : {wing:[-18,-12,-2],wingElbow:[-7,3,1],wingWrist:[7,3,2],wingTip:[-5,6]},
    bat ? {wing:[-20,17,-7],wingElbow:[22,-5,4],wingWrist:[26,-2,1],wingTip:[4,-13]}
        : {wing:[-10,-6,-9],wingElbow:[19,-7,1],wingWrist:[24,-8,1],wingTip:[6,-11]},
    bat ? {wing:[15,10,-10],wingElbow:[17,-16,2],wingWrist:[18,-13],wingTip:[4,-5]}
        : {wing:[17,14,-11],wingElbow:[13,-19,-1],wingWrist:[21,-23,1],wingTip:[8,-5]},
    bat ? {wing:[-10,35,-14],wingElbow:[57,12,21],wingWrist:[100,4,-9],wingTip:[24,-16]}
        : {wing:[9,14,-29],wingElbow:[61,-35,-47],wingWrist:[117,-32,28],wingTip:[14,-16]}
  ]
  for(const side of ['L','R']){
    const s=side==='L'?1:-1,root='wing'+side
    const chain=segments.map(k=>k+side)
    const socket=[x+s*width,y+height,z+depth]
    const spar=[[0,0,0],[.34,.38,-.29],[.726,.97,-.028],[1.473,.928,-.135]]
    for(const [i,id] of chain.entries()){
      l.points[id]=bat?socket.map((a,j)=>a+size*spar[i][j]*(j===0?s:1)):
        placeVane(l.wingFit,s,socket,base.points[root],base.points[id])
      l.names[id]=base.names[id]
      l.moves[id]=base.moves[id]
      for(const [key] of base.moves[id])l.words[key]=base.words[key]
    }
    l.chains.push(['body','chest',...chain])
    l.mounts[root]=['chest',root,'wing']
    l.handles['wingTip'+side]=root
    for(let i=1;i<edits.length;i++){
      const pose=i===3&&s<0?{wing:[9,4,-5],wingElbow:[-8,4],wingWrist:[6,7],wingTip:[-2,8]}:edits[i]
      for(const [name,angles] of Object.entries(pose))l.poses[i].e[name+side]=angles.slice()
    }
  }
  if(bat)l.words.quills=['翼の先を払う','前へ','後ろへ']
}

function placeVane({size,flare,sweep},side,to,from,v){
  const x=side*(v[0]-from[0]),y=v[1]-from[1],z=v[2]-from[2]
  const a=x*Math.cos(flare)-y*Math.sin(flare)
  return [to[0]+side*size*(a*Math.cos(sweep)+z*Math.sin(sweep)),
    to[1]+size*(x*Math.sin(flare)+y*Math.cos(flare)),
    to[2]+size*(z*Math.cos(sweep)-a*Math.sin(sweep))]
}

Object.assign(exports, { extend, placeVane })
}
__m['fusion-head-plan.js'] = exports => {
const heads = {
  bird:  {scale:1.34,y:-.049,z:.117,open:33,breadth:.143,neck:.115,drop:.116},
  wolf:  {scale:1,   y:-.048,z:.055,open:40,breadth:.158,neck:.129,drop:.146},
  snake: {scale:1,   y:-.046,z:.071,open:44,breadth:.193,neck:.117,drop:.159},
  wyrm:  {scale:1.19,y:-.046,z:.071,open:43,breadth:.215,neck:.118,drop:.159},
  fish:  {scale:.50, y:-.063,z:.158,open:38,breadth:.354,neck:.281,drop:.364},
  human: {scale:1.32,y: .025,z:.015,open:18,breadth:.176,neck:.064},
  deer:  {scale:1.41,y:-.006,z:.089,open:30,breadth:.183,neck:.071,drop:.184},
  bull:  {scale:1.52,y:-.009,z:.081,open:30,breadth:.309,neck:.089,drop:.207},
  mandrill:{scale:1.36,y:.009,z:.058,open:60,breadth:.115,neck:.081,drop:.122},
  baboon:  {scale:1.38,y:.012,z:.053,open:60,breadth:.119,neck:.081,drop:.109},
  gorilla: {scale:1.46,y:.009,z:.068,open:50,breadth:.124,neck:.095,drop:.129},
  mammoth: {scale:1.18,y:-.037,z:.067,open:25,breadth:.258,neck:.108,drop:.188},
  triceratops:{scale:.54,y:-.11,z:.12,open:35,breadth:.58,neck:.238,drop:.411}
}
const plus=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z]
function donor(w,s){
  if(!s)return w.face
  const selected=s==='L'?w.leftFace:w.rightFace
  if(Object.hasOwn(heads,selected))return selected
  return w.face==='human'?'snake':w.face
}
function sizeOf(w,face,s) {
  const upright=w.frame==='human',dino=w.frame==='trike'
  if(face==='human')return w.headScale*(upright?1:dino?1.83:heads.human.scale)*(s?.79:1)
  if(face==='triceratops'&&dino)return w.headScale*(s?.81:1)
  return heads[face].scale*w.headScale*(upright?.618:dino?1.48:1)*(s?.81:1)
}

function placeHead(l,s) {
  const {w,points:p}=l, upright=w.frame==='human',dino=w.frame==='trike'
  const face=donor(w,s), {y,z,open,breadth,neck,drop}=heads[face]
  const size=sizeOf(w,face,s)
  const mammal=['deer','bull','mandrill','baboon','gorilla','mammoth'].includes(face)
  const h=s?'skull'+s:'head',j=s?'bite'+s:'jaw'
  const side=s==='L'?1:s==='R'?-1:0
  const yaw=side*(face==='human'?.31:.38)
  if(s) {
    const n='nape'+s, prefix=side>0?'左の':'右の'
    const host=dino?.568:upright?.292:.403
    const central=heads[w.face].breadth*sizeOf(w,w.face,'')
    const wide=Math.max(host*Math.sqrt(w.girth),central+breadth*size+host*.145)
    const lift=upright?.114:dino?.22:.113
    const setback=upright?.071:dino?-.205:-.128
    p[n]=plus(p.chest,side*wide*.32,upright?.21*w.span:dino?.165:.123,upright?-.019:.35*w.span)
    p[h]=plus(p.head,side*wide,lift-(face==='human'?.06*size:0),setback)
    l.chains.push(['body','chest',n,h,j])
    l.names[n]=prefix+'追加の首';l.names[h]=prefix+'頭';l.names[j]=prefix+(face==='bird'?'下のくちばし':'下あご')
    l.moves[n]=[['neckBend','x',-27,26],['neckTurn',side>0?'y':'-y',-18,44],['neckLean',side>0?'z':'-z',-17,17]]
    l.moves[h]=[['neckBend','x',-31,34],['neckTurn',side>0?'y':'-y',-22,46],['neckLean',side>0?'z':'-z',-21,21]]
    l.mounts[n]=['chest',n,'neck'];l.handles[h]=n
    for(let i=1;i<6;i++){
      const e=l.poses[i].e
      e[n]=[[-9,8,-10,3,12][i-1],6+2*side]
      e[h]=[side*(i+3),i===3?side*18:10]
      e[j]=[i===1?open-4:i===4?open-10:4]
    }
  }else{
    if(face==='human'&&upright)return
    if(face==='human'&&l.beast) {
      l.beast.headScale=.081*size/(dino?.26:.14)
      p.head[1]+=.043*size
    }
    if(mammal&&l.beast){
      l.beast.headScale=neck*size/(dino?.26:.14)
    }
    if(face==='bird')l.names.jaw='下のくちばし'
    if(upright) {
      p.head[1]=Math.max(p.head[1],p.neck[1]+drop*size+(mammal?.052:.083)*w.span)
      p.head[2]+=face==='fish'?.024:.012
    }
    for(let i=1;i<6;i++){
      const e=l.poses[i].e
      if(upright)e.head=[-6,i===3?18:-5]
      e.jaw=[i===1?open-2:i===4?Math.round(open*.56):i===5?0:8]
    }
  }
  const origin=face==='human'?plus(p[h],Math.sin(yaw)*.073*size,.012*size,Math.cos(yaw)*.073*size):p[h]
  p[j]=plus(origin,Math.sin(yaw)*z*size,y*size,Math.cos(yaw)*z*size)
  l.moves[j]=[['jaw',s?[Math.cos(yaw),0,-Math.sin(yaw)]:'x',0,open]]
  l.faces.push({s,face,size,h,j,origin,yaw,mammal,hinge:[0,y*size,z*size],radius:neck*size})
}

Object.assign(exports, { placeHead })
}
__m['fusion-cross-plan.js'] = exports => {
const { extend: torso } = __req('fusion-human-plan.js')
const { controls, quadSolve } = __req('quad-rig.js')

const append=(l,id,p,label,d)=>{
  l.points[id]=p
  l.names[id]=label
  l.moves[id]=controls(id,d).map(m=>[m.key,m.axis.toArray(),m.lo,m.hi,m.weight])
}

function upright(l){
  torso(l)
  const {girth:g,reach:r,tailScale:t,base}=l.w
  const d=base==='saur', foot=d?.084:.063
  const floor=-.128*g-.865*r
  l.footY=foot
  l.pads=['toesL','toesR']
  l.crossFloor=floor
  for(const s of ['L','R']){
    const k=s==='L'?1:-1, side=s==='L'?'左の':'右の'
    const stance=k*(d?.192:.158)*Math.sqrt(g)
    const add=(key,name,v)=>append(l,key+s,v,side+name,d)
    add('hip','股関節',[k*.104*g,-.128*g,-.022*g])
    add('knee','膝',[stance*.92,floor+.512*r,.143*r])
    add('ankle','飛節',[stance,floor+.253*r,-.119*r])
    add('toes','足先',[stance,floor+foot,.012*r])
    l.chains.push(['body','hip'+s,'knee'+s,'ankle'+s,'toes'+s])
    l.handles['toes'+s]='hip'+s
    l.mounts['leg'+s]=['body','hip'+s,'leg']
  }
  append(l,'tail0',[0,-.063*g,-.105*g],'尾の根元',d)
  append(l,'tail1',[0,-.208*g,-.105*g-(d?.37:.275)*t],'尾の中ほど',d)
  append(l,'tail2',[0,-.345*g,-.105*g-(d?.746:.503)*t],'尾の先',d)
  l.tailTip=[0,-.302*g,-.105*g-(d?1.133:.767)*t]
  l.mounts.tail=['body','tail0','tail']
  l.handles.tail2='tail0'
  l.chains.push(['body','tail0','tail1','tail2'])
  const actions=[
    null,
    [[14,25,10],[-5,13,12],[7,14,-6]],
    [[31,33,7],[-26,6,8],[16,-9,3]],
    [[8,10,2],[11,16,8],[11,-18,-22]],
    [[7,19,12],[7,19,12],[19,9,-13]],
    [[31,58,26],[31,58,26],[-9,23,9]]
  ]
  for(let i=1;i<actions.length;i++){
    const e=l.poses[i].e
    for(const [index,s] of ['L','R'].entries()){
      const [a,b,c]=actions[i][index]
      e['hip'+s]=[a,0];e['knee'+s]=[b];e['ankle'+s]=[c];e['toes'+s]=[a-b+c]
    }
    const rig={...l,ids:l.pads,chains:l.chains.filter(c=>l.pads.includes(c.at(-1)))}
    const low=Math.min(...quadSolve(rig,{e}).dots.map(d=>d.at[1]-foot))
    const [lift,t1,t2]=actions[i][2]
    e.tail0=[lift,t1];e.tail1=[-4,t2];e.tail2=[-8,5]
    e.root=[0,Math.round((floor-low)*1000)/1000,0]
  }
}

function crawling(l,beast) {
  const w=l.w, d=w.frame==='trike', snake=w.base==='snake'
  l.w={...w,base:d?'saur':'paws'}
  beast(l)
  l.w=w
  const p=l.points, b=l.beast
  b.foreOnly=true
  l.pads=['fingersL','fingersR']
  const hind=/^(hip|knee|ankle|toes)[LR]$/
  for(const key of Object.keys(p))if(hind.test(key)){
    delete p[key];delete l.moves[key];delete l.names[key];delete l.handles[key]
  }
  delete l.mounts.legL;delete l.mounts.legR
  l.chains=l.chains.filter(path=>!path.includes('tail0')&&!path.some(id=>hind.test(id)))
  const t=w.tailScale,g=w.girth
  const unit=(d?1.32:1)*t
  const r=(d?.293:.173)*Math.sqrt(g)
  const [x,y,z]=p.tail0
  const line=['tail0','tail1','tail2']
  if(snake){
    const pts=[[0,.18,-.31],[.02,.54,-.604],[.149,.84,-.863],[.353,.98,-1.124],
      [.477,1,-1.46],[.397,1,-1.802],[.092,1,-1.971],[-.268,1,-2.062],[-.562,1,-2.259],[-.6,.98,-2.509],[-.455,.88,-2.718],[-.223,.78,-2.828]]
    const point=i=>{
      const [u,v,a]=pts[i]
      const radius=r*(1-.947*((i+1)/12)**1.55)
      return [x+u*unit,y*(1-v)+radius*v,z+a*unit]
    }
    p.tail1=point(0);p.tail2=point(1)
    for(let i=0;i<9;i++){
      const id='spine'+i
      p[id]=point(i+2);l.names[id]='蛇尾 '+(i+1)
      l.moves[id]=[['tailUp','x',-18,28],['tailSide','-y',-31,31]]
      line.push(id)
    }
    l.tailTip=point(11)
    l.handles.spine3='tail2';l.handles.spine8='spine4'
    l.mounts.coil=['tail2','spine0','tail']
  }else{
    p.tail1=[0,y-.09,z-.391*unit]
    p.tail2=[0,y-.13,z-.822*unit]
    p.caudal=[0,y-.059,z-1.161*unit]
    l.tailTip=[0,y-.026,z-1.339*unit]
    l.moves.caudal=[['tailUp','x',-27,27],['tailSide','-y',-34,34]]
    l.names.caudal='尾びれ';l.handles.caudal='tail1'
    l.mounts.caudal=['tail2','caudal','caudal']
    line.push('caudal')
  }
  l.tailLine=line
  b.ids=Object.keys(p)
  l.chains.push(['body',...line])
  for(let i=1;i<6;i++){
    const e=l.poses[i].e
    for(const key of Object.keys(e))if(hind.test(key))delete e[key]
    if(snake){
      e.tail0=[0,4-i];e.tail1=[0,i];e.tail2=[1,-2*i]
      for(let j=0;j<9;j++)e['spine'+j]=[j<6?0:i,Math.round(Math.sin(i+j*.6)*(j<5?5:12))]
    }else e.caudal=[i%2?8:-6,i%2?-17:24]
  }
}

function crossPlan(l,beast) {
  if(l.w.frame==='human')upright(l)
  else crawling(l,beast)
}

Object.assign(exports, { crossPlan })
}
__m['fusion-legs-plan.js'] = exports => {
const { controls } = __req('quad-rig.js')

function humanLegPlan(l) {
  const {w,points:p,poses}=l, upright=w.frame==='human', d=w.frame==='trike'
  const g=w.girth, r=w.reach, unit=Math.sqrt(r*g)*(d?1.37:upright?1:1.12)
  const ground=upright?-.106*g-.884*r:0
  l.humanLeg={unit,ground}
  if(upright) {
    l.pads=['toesL','toesR']
    l.footY=.032*unit
    if(w.fin&&w.fin!=='plain'){
      const len=w.tailScale
      p.tail0=[0,-.065*g,-.075*g]
      p.tail1=[0,-.29*r,-.32*len]
      p.tail2=[0,-.31*r,-.68*len]
      l.tailTip=[0,-.17*r,-.89*len]
      l.chains.push(['body','tail0','tail1','tail2'])
      for(const [i,key] of ['tail0','tail1','tail2'].entries()){
        l.names[key]=['尾の付け根','尾の中ほど','尾の先'][i]
        l.moves[key]=controls(key,false).map(m=>[m.key,m.axis.toArray(),m.lo,m.hi,m.weight])
      }
      l.handles.tail2='tail0';l.mounts.tail=['body','tail0','tail']
    }
  }else{
    l.beast.hindless=true
    l.pads=['fingersL','fingersR','toesL','toesR']
    l.hindFootY=.032*unit
  }
  for(const s of ['L','R']){
    const side=s==='L'?1:-1, prefix=side>0?'左の':'右の'
    const a='hip'+s,b='knee'+s,c='ankle'+s,f='toes'+s
    const x=side*(upright?.095:d?.27:.167)*g, z=p.body[2]
    p[a]=[x,upright?-.104*g:p.body[1]-.041*unit,z]
    p[c]=[x*1.26,ground+.077*unit,z-(upright?.025:.089)*unit]
    p[b]=[x*1.14,.48*p[a][1]+.52*p[c][1],z+(upright?.04:.109)*unit]
    p[f]=[x*1.26+side*.013*unit,ground+.032*unit,p[c][2]+.135*unit]
    l.names[a]=prefix+'股関節';l.names[b]=prefix+'膝';l.names[c]=prefix+'足首';l.names[f]=prefix+'足の指'
    const turn=side>0?'y':'-y', out=side>0?'z':'-z'
    l.moves[a]=[['legFlex','-x',-32,114],['legSide',out,-19,64],['legTwist',turn,-44,45,.21]]
    l.moves[b]=[['knee','x',-8,128]]
    l.moves[c]=[['ankle','x',-31,47],['eversion',out,-19,21,.29]]
    l.moves[f]=[['toes','-x',-26,58]]
    if(upright)l.chains.push(['body',a,b,c,f])
    l.handles[f]=a
    l.mounts['leg'+s]=['body',a,'leg']
    const swings=side>0?[[18,22,10],[57,53,5],[7,9,7],[25,27,3],[35,61,9]]:
                         [[9,19,12],[-21,35,14],[12,15,3],[-11,11,3],[35,61,9]]
    for(let i=1;i<6;i++){
      const e=poses[i].e, [hip,knee,abduct]=swings[i-1]
      e[a]=[hip,abduct];e[b]=[knee];e[c]=[Math.max(-29,hip-knee)]
      delete e[f]
    }
  }
}

Object.assign(exports, { humanLegPlan })
}
__m['fusion-talons-plan.js'] = exports => {
const { controls, quadSolve } = __req('quad-rig.js')

function talonPlan(l) {
  const {points:p,w,poses}=l,up=w.frame==='human',d=w.frame==='trike'
  const g=w.girth,r=w.reach,u=Math.sqrt(g)*(up?1:d?1.39:1.12)
  const ground=up?-.139*g-.895*r:0,sole=.059*u
  l.raptor={u,ground}
  l.words.clawCurl=['鉤爪を握る','開く','握る']
  if(up){
    l.pads=['toesL','toesR']
    l.footY=sole
    const t=w.tailScale
    p.tail0=[0,-.063*g,-.09*g]
    p.tail1=[0,-.142*g,-.09*g-.175*t]
    p.tail2=[0,-.165*g,-.09*g-.389*t]
    l.tailTip=[0,-.073*g,-.09*g-.626*t]
    l.chains.push(['body','tail0','tail1','tail2'])
    for(const [i,k] of ['tail0','tail1','tail2'].entries()){
      l.moves[k]=controls(k,false).map(m=>[m.key,m.axis.toArray(),m.lo,m.hi,m.weight])
      l.names[k]=['尾の付け根','尾の中ほど','尾羽の先'][i]
    }
    l.handles.tail2='tail0'
    l.mounts.tail=['body','tail0','tail']
  }else{
    l.beast.hindless=true
    l.pads=['fingersL','fingersR','toesL','toesR']
    l.hindFootY=sole
    l.chains=l.chains.filter(path=>!path.some(k=>/^hip[LR]$/.test(k)))
  }
  for(const s of ['L','R']){
    const k=s==='L'?1:-1,label=k>0?'左の':'右の'
    const [a,b,c,f,n]=['hip','knee','ankle','toes','talon'].map(j=>j+s)
    const z=p.body[2],x=k*(up?.104:d?.246:.15)*g,y=up?-.139*g:p.body[1]-.048*u
    const spread=k*(up?.177:d?.233:.181)*u,span=(y-ground)
    p[a]=[x,y,z]
    p[b]=[spread*.91,ground+.63*span,z+.159*span]
    p[c]=[spread,ground+.345*span,z-.126*span]
    p[f]=[spread,ground+sole,z+(up?.024:-.01)*span]
    p[n]=[spread+k*.006*u,ground+.044*u,p[f][2]+.093*u]
    l.names[a]=label+'股関節';l.names[b]=label+'膝';l.names[c]=label+'飛節'
    l.names[f]=label+'足先';l.names[n]=label+'鉤爪'
    for(const id of [a,b,c,f])l.moves[id]=controls(id,false).map(m=>[m.key,m.axis.toArray(),m.lo,m.hi,m.weight])
    l.moves[n]=[['clawCurl','x',-21,65]]
    l.chains.push(['body',a,b,c,f,n])
    l.mounts['leg'+s]=['body',a,'leg'];l.handles[f]=a
    const steps=k===1?[[15,26,12,0],[56,32,3,18],[7,13,4,0],[26,27,6,5],[28,55,22,0]]:
                       [[-5,13,8,0],[-24,12,23,27],[12,15,5,0],[-14,9,6,0],[28,55,22,0]]
    for(let i=1;i<6;i++){
      const e=poses[i].e
      const [hip,knee,hock,curl]=steps[i-1]
      e[a]=[hip,3];e[b]=[knee];e[c]=[hock];e[f]=[Math.round(hip-knee+hock-curl*.24)]
      e[n]=[curl]
    }
  }
  if(up)for(let i=1;i<6;i++){
    const {e}=poses[i]
    const rig={...l,ids:l.pads,chains:l.chains.filter(path=>path.some(id=>l.pads.includes(id)))}
    const low=Math.min(...quadSolve(rig,{e}).dots.map(dot=>dot.at[1]-sole))
    e.root=[0,Math.round((ground-low)*1000)/1000,0]
    e.tail0=[[9,18,8,11,-7][i-1],i===3?-20:0]
    e.tail1=[-5];e.tail2=[8]
  }
}

Object.assign(exports, { talonPlan })
}
__m['fusion-horse-plan.js'] = exports => {
const { controls, quadSolve } = __req('quad-rig.js')

const jointKeys=['hip','knee','ankle','toes']
const legKeys=(rear,s)=>jointKeys.map(k=>k+s+(rear?'':'~1'))
const rest={
  front:[[.142,.771,.026],[.127,.616,-.128],[.124,.357,-.040],[.125,.137,-.064]],
  hind:[[.142,.776,-1.073],[.137,.625,-.928],[.143,.377,-1.152],[.144,.143,-1.133]]
}
function horsePoint(h,x,y,z){
  return [h.width*x,h.floor+h.height*y,h.z+z*h.length]
}
function register(l,id,pt,name,model){
  l.points[id]=pt
  l.names[id]=name
  l.moves[id]=controls(model,false).map(m=>[m.key,m.axis.toArray(),m.lo,m.hi,m.weight])
}

function stride(l,h) {
  const steps=[null,[.08,-.04,-.07,.04],[.28,-.14,-.21,.19],[.04,-.05,.03,-.03],
    [-.14,.19,.12,-.16],[.12,.12,-.09,-.09]]
  const rig={...l,ids:l.pads.filter(k=>k.startsWith('toes')),chains:l.chains.filter(c=>c.at(-1).startsWith('toes'))}
  for(let i=1;i<6;i++){
    let e=l.poses[i].e
    for(const k of Object.keys(e))if(/^(hip|knee|ankle|toes)/.test(k))delete e[k]
    let index=0
    for(const rear of [false,true])for(const side of ['L','R']){
      const [a,b,c,id]=legKeys(rear,side), [x,y,z]=l.points[id]
      const f=steps[i][index++],lift=f>.15?.067:0
      e=quadSolve(rig,{e,drag:{id,to:[x,y+lift*h.height,z+f*h.length],limits:true}}).edit
      const pitch=e[a][0]+(rear?-1:1)*(e[b][0]-e[c][0])
      e[id]=[Math.max(-55,Math.min(75,Math.round(10*pitch)/10))]
    }
    Object.assign(e,{tail0:[i===2?24:6,6],tail1:[10,i===3?-23:6],tail2:[6,8]})
    l.poses[i].e=e
  }
}

function horsePlan(l) {
  const {w,points:p,beast:b}=l, human=!b, d=w.frame==='trike'
  if(b){
    b.foreOnly=true
    b.points={...p}
    l.chains=l.chains.filter(path=>!path.includes('tail0')&&!path[1].startsWith('hip'))
  }
  const height=human?1.16*w.reach:p.body[1]/.827
  const h=l.horse={
    height, width:(human?1.15:d?1.82:1.03)*w.girth,
    length:(human?1.15:d?1.36:1.025)*w.tailScale,
    floor:human?-height-.078*w.girth:0, z:p.body[2]-(human?0:d?.156:.117)
  }
  l.pads=human?[]:['fingersL','fingersR']
  l.hindFootY=.143*height
  l.foreHoofY=.137*height
  l.footY=l.hindFootY
  for(const rear of [false,true])for(const s of ['L','R']){
    const ids=legKeys(rear,s),sign=s==='L'?1:-1
    const label=(sign>0?'左':'右')+(rear?'後脚':'前脚')
    const names=rear?['股関節','膝','飛節','球節']:['肩','肘','手根','球節']
    const models=rear?jointKeys:['shoulder','elbow','wrist','fingers']
    for(const [i,id] of ids.entries()){
      const [x,y,z]=rest[rear?'hind':'front'][i]
      register(l,id,horsePoint(h,x*sign,y,z),'馬の'+label+'・'+names[i],models[i]+s)
    }
    l.chains.push(['body',...ids])
    l.mounts[(rear?'leg':'horseFore')+s]=['body',ids[0],'leg']
    l.handles[ids[3]]=ids[0]
    l.pads.push(ids[3])
  }
  const tail=[[0,.925,-1.21],[.024,.869,-1.462],[.031,.569,-1.56]]
  for(const [i,pt] of tail.entries()){
    const id='tail'+i
    register(l,id,horsePoint(h,...pt),['馬の尾の付け根','馬の尾の中ほど','馬の尾先'][i],id)
  }
  l.chains.push(['body','tail0','tail1','tail2'])
  l.handles.tail2='tail0'
  l.mounts.tail=['body','tail0','tail']
  l.tailTip=horsePoint(h,-.047,.216,-1.601)
  stride(l,h)
}

Object.assign(exports, { horsePlan, horsePoint })
}
__m['fusion-plan.js'] = exports => {
const { horsePlan } = __req('fusion-horse-plan.js')
const { planFore } = __req('fusion-fore-plan.js')
const { adjustFrame } = __req('fusion-spine.js')
const { quadLayout } = __req('quad-layout.js')
const { quadChains, controls } = __req('quad-rig.js')
const { quadPoses } = __req('quad-poses.js')
const { extend: torso } = __req('fusion-human-plan.js')
const { extend: lower } = __req('fusion-tail-plan.js')
const { extend: wing } = __req('fusion-wing-plan.js')
const { readFusion } = __req('fusion.js')

const { placeHead: head } = __req('fusion-head-plan.js')
const { crossPlan } = __req('fusion-cross-plan.js')
const { talonPlan } = __req('fusion-talons-plan.js')
const { humanLegPlan } = __req('fusion-legs-plan.js')

const plus=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z]
const label={body:'骨盤と全身',chest:'背骨と胸',neck:'首の付け根',head:'頭',jaw:'下あご',shoulder:'前脚の肩',elbow:'前脚の肘',wrist:'手根',fingers:'前足先',hip:'後脚の股関節',knee:'後脚の膝',ankle:'後脚の飛節',toes:'後ろ足先',tail0:'尾の根元',tail1:'尾の中ほど',tail2:'尾の先'}
function beast(l) {
  const {w}=l,d=w.frame==='trike',heavy=w.base==='saur'||(d&&['human','talons','horse'].includes(w.base))
  const cfg={...w,id:w.frame,leg:w.reach,neckScale:w.face==='bird'?1.13:1,ridge:w.wings==='none'?.86:.31}
  const b=quadLayout(cfg)
  b.heavy=heavy
  if(heavy!==d) {
    const alt=quadLayout({...cfg,id:heavy?'trike':'wolf'})
    b.footY=alt.footY
    for(const s of ['L','R'])for(const [key,parent] of [['wrist','shoulder'],['fingers','shoulder'],['ankle','hip'],['toes','hip'],['elbow','shoulder'],['knee','hip']]){
      const a=b.points[key+s],f=alt.points[key+s]
      a[0]=(s==='L'?1:-1)*Math.max(Math.abs(a[0]),(heavy?.258:.145)*Math.sqrt(w.girth))
      a[1]=f[1]; a[2]=b.points[parent+s][2]+f[2]-alt.points[parent+s][2]
    }
  }
  const p=b.points
  l.beast=b;l.points=p
  l.chains=quadChains.slice()
  for(const id of b.ids){
    l.names[id]=(id.endsWith('L')?'左の':id.endsWith('R')?'右の':'')+label[id.replace(/[LR]$/,'')]
    l.moves[id]=controls(id,d).map(m=>[m.key,m.axis.toArray(),m.lo,m.hi,m.weight])
  }
  l.handles={head:'neck',tail2:'tail0'}
  l.mounts={head:['neck','head','head'],tail:['body','tail0','tail']}
  for(const s of ['L','R']){
    l.handles['fingers'+s]='shoulder'+s;l.handles['toes'+s]='hip'+s
    l.mounts['fore'+s]=['chest','shoulder'+s,'leg']
    l.mounts['leg'+s]=['body','hip'+s,'leg']
  }
  const stock=quadPoses(d,cfg)
  l.poses=[0,4,2,5,1,3].map(i=>stock[i])
  l.poses[2].name='飛びかかる'
  l.poses[4].name='歩く'
  if(w.face==='bird') {
    p.head[1]+=.085
    if(w.wings!=='none')l.poses[1].name='翼を掲げる'
  }
}
function auxiliary(l,pair='') {
  const {w,points:p}=l,leg=w.limbs==='legs',human=w.frame==='human',d=w.frame==='trike'
  const four=w.limbs==='arms4',arms=w.limbs==='arms'||four
  const scale=human?.81:d?1.16:1
  if(arms)l.armSize=Math.sqrt(w.girth)*(d?1.32:human?.9:1.12)*(four?.89:1)
  for(const side of ['L','R']){
    const suffix=pair+side
    const k=side==='L'?1:-1,h='auxRoot'+suffix,b='auxBend'+suffix,t='auxTip'+suffix
    const root=leg?[k*(d?.33:.21)*w.girth,p.chest[1]-.11,-.045]:
      plus(p.chest,k*(human?.124:d?.282:.163)*w.girth,human?.008:.024,human?.008:.185*w.span)
    p[h]=root
    p[b]=leg?[root[0]*1.38,root[1]*.55,-.182]:plus(root,k*.321*scale,-.147*scale,.14*scale)
    p[t]=leg?[root[0]*1.46,.067,.045]:plus(p[b],k*.118*scale,.119*scale,.299*scale)
    if(leg&&human){
      const r=.88*w.reach
      p[h]=[k*.121*w.girth,.055*w.span,-.062]
      p[b]=plus(p[h],k*.216*r,-.228*r,-.121*r)
      p[t]=plus(p[b],k*.084*r,-.292*r,.131*r)
    }else if(four){
      const f=l.armSize
      if(human){
        p[h]=plus(p.chest,k*(pair?.121:.144)*w.girth,(pair?-.135:.051)*w.span,(pair?.022:.062)*w.girth)
      }else{
        p[h]=plus(p.chest,k*(d?.306:.171)*w.girth,pair?-.019:.025,(pair?-.109:.19)*w.span)
      }
      p[b]=pair?plus(p[h],k*.213*f,-.228*f,(human?.119:-.077)*f):plus(p[h],k*.293*f,-.076*f,.151*f)
      p[t]=pair?plus(p[b],k*.099*f,-.211*f,.172*f):plus(p[b],k*.185*f,-.031*f,.235*f)
    }else if(arms){
      const f=(d?1.36:human?.94:1.13)*Math.sqrt(w.girth)
      p[h]=plus(p.chest,k*(human?.135:d?.306:.171)*w.girth,human?.035:.059,human?-.031:.245*w.span)
      p[b]=plus(p[h],k*.255*f,-.165*f,.112*f)
      p[t]=plus(p[b],k*.147*f,-.136*f,.208*f)
    }
    const tier=human?(pair?'下':'上'):(pair?'後':'前')
    const prefix=(k>0?'左':'右')+(leg?'の中脚':'の追加腕')+(four?'（'+tier+'）':'')
    l.names[h]=prefix+'の付け根';l.names[b]=prefix+(leg?'の膝':'の肘');l.names[t]=prefix+(leg?'の足先':arms?'の手首':'の爪')
    l.moves[h]=[[leg?'legFlex':'armFlex','-x',-39,62],['armSide',k>0?'z':'-z',-19,44]]
    l.moves[b]=[[leg?'knee':'elbow',leg?'x':'-x',-26,64]]
    l.moves[t]=[['auxBend','x',-41,52]]
    l.words.auxBend=['先を曲げる','上へ','下へ']
    l.chains.push(['body','chest',h,b,t])
    l.handles[t]=h;l.mounts[h]=['chest',h,leg?'leg':'arm']
    for(let i=1;i<6;i++){
      const e=l.poses[i].e
      e[h]=leg?[(i===2?22:i===4?13:0)*k]:[i===1?34:i===5?-22:i*k*4,6]
      e[b]=[leg?i===2?14:0:i*6]
      e[t]=[leg?0:25-i*6]
      if(pair){
        e[h]=[[0,18,-12,7*k,21,-8][i],-3]
        e[b]=[8+4*i]
        e[t]=[i*4-16]
      }
    }
  }
}
function plan(raw){
  const w=readFusion(raw), human=w.frame==='human'
  const l={w,points:{body:[0,0,0]},chains:[],names:{body:'全身'},words:{},handles:{},mounts:{},faces:[],
    moves:{body:[['bodyPitch','x',-45,45],['bodyYaw','y',-180,180],['bodyRoll','z',-48,48]]},
    poses:['基本姿勢','身構える','突進','振り向く','呼び寄せる','休む'].map(name=>({name,e:{}}))}
  if(w.base==='horse'){
    if(human)torso(l)
    else beast(l)
    horsePlan(l)
  }else if(w.base==='human'||w.base==='talons'){
    if(human)torso(l)
    else beast(l)
    if(w.base==='talons')talonPlan(l)
    else humanLegPlan(l)
  }else if(human!==['snake','fish'].includes(w.base)){
    l.cross=true
    crossPlan(l,beast)
  }else if(human){torso(l);lower(l)}
  else beast(l)
  head(l,'')
  if(w.heads==='three'){head(l,'L');head(l,'R')}
  if(w.limbs!=='none')auxiliary(l)
  if(w.limbs==='arms4')auxiliary(l,'2')
  if(w.wings!=='none')wing(l)
  adjustFrame(l)
  planFore(l)
  return l
}

Object.assign(exports, { plan })
}
__m['fusion-spine.js'] = exports => {
function adjustFrame(l){
  const {w,points:p,beast}=l
  if(beast)Object.assign(beast,{clavicle:w.clavicle,back:w.back,ribs:w.ribs})
  if(w.clavicle!==1)for(const s of ['L','R']){
    const dx=p['shoulder'+s][0]*(w.clavicle-1)
    for(const key of ['shoulder','elbow','wrist','fingers']){
      const v=p[key+s]
      v[0]+=dx
      if(beast&&['wrist','fingers'].includes(key)){
        const min=(beast.heavy?.225:.115)*Math.sqrt(w.girth)
        v[0]=(s==='L'?1:-1)*Math.max(min,Math.abs(v[0]))
      }
    }
  }
  if(!w.back)return
  const joints=[]
  const limit=Math.min(10,Math.floor(36/w.back))
  for(let i=0;i<w.back;i++){
    const id='spine'+(30+i),f=(i+1)/(w.back+1)
    p[id]=p.body.map((v,k)=>v+(p.chest[k]-v)*f)
    l.names[id]='追加の背骨 '+(i+1)
    l.moves[id]=[['chestBend','x',-limit,limit],['chestTurn','y',-limit,limit],['chestLean','z',-limit,limit]]
    joints.push(id)
  }
  l.chains=l.chains.map(path=>path[1]==='chest'?['body',...joints,...path.slice(1)]:path)
  l.axial=['body',...joints,'chest']
}

function bindSpine(l,kit){
  if(!l.axial)return
  const ids=l.axial.map(id=>l.ids.indexOf(id)),last=ids.length-1
  const axis=l.beast?2:1,from=l.points.body[axis],length=l.points.chest[axis]-from
  for(const name of ['bones','skin','paint']){
    const {P,J,W}=kit[name]
    for(let i=0,j=0;i<P.length;i+=3,j+=4){
      const t=(P[i+axis]-from)/length
      if(t<=0||t>=1)continue
      let ok=true
      for(let k=j;k<j+4;k++)if(W[k]&&J[k]!==ids[0]&&J[k]!==ids[last]){ok=false;break}
      if(!ok)continue
      const q=t*last,b=Math.floor(q),weight=Math.round((q-b)*255)
      J[j]=ids[b];J[j+1]=ids[b+1]
      W[j]=255-weight;W[j+1]=weight;W[j+2]=W[j+3]=0
    }
  }
}

Object.assign(exports, { adjustFrame, bindSpine })
}
__m['fusion-fore-plan.js'] = exports => {
const { plan: fish } = __req('fish-plan.js')
const { plan: eagle } = __req('bird-plan.js')
const { placeVane } = __req('fusion-wing-plan.js')

const leg=['shoulder','elbow','wrist','fingers']
const wing=['wing','wingElbow','wingWrist','wingTip']

function planFore(l){
  const {w,beast:b,points:p}=l
  if(!b||!['fins','feathers','none'].includes(w.fore))return
  b.omitFront=w.fore
  b.points={...b.points}
  l.pads=(l.pads??['toesL','toesR']).filter(id=>!id.startsWith('fingers'))
  const fins=w.fore==='fins', d=b.dino, twin=w.wings!=='none'
  if(fins&&!d&&w.face==='fish'){
    const dy=p.chest[1]-.033-p.head[1]
    p.head[1]+=dy
    p.jaw[1]+=dy
    p.neck[1]=p.chest[1]-.023
    b.headScale*=1.13
  }
  const size=w.reach*(d?1.33:1)*(fins?.86:twin?.78:1)
  const donor=fins?fish({}):w.fore==='feathers'?eagle({}):null
  if(donor){
    l.foreFit={size,flare:twin?-.16:.15,sweep:twin?.12:.23}
    for(const [key,value] of Object.entries(donor.words))l.words[key]??=value
    if(!fins)l.words.foreQuills=donor.words.quills
  }
  for(const side of ['L','R']){
    const root='shoulder'+side
    const path=l.chains.find(chain=>chain.includes(root))
    const trunk=path.slice(0,path.indexOf(root))
    l.chains=l.chains.filter(chain=>chain!==path)
    delete l.mounts['fore'+side]
    delete l.handles['fingers'+side]
    const a=p[root],s=side==='L'?1:-1
    for(const part of leg){
      const id=part+side
      delete p[id];delete l.names[id];delete l.moves[id]
      for(const pose of l.poses)delete pose.e[id]
    }
    if(!donor)continue
    const socket=[a[0]*.92,a[1]+(fins?.015:.055),a[2]-.076*w.span]
    const chain=(fins?['pecFin','pecTip']:leg).map(k=>k+side)
    l.chains.push([...trunk,...chain])
    l.handles[chain.at(-1)]=chain[0]
    l.mounts['fore'+side]=['chest',chain[0],fins?'fin':'wing']
    for(const [i,id] of chain.entries()){
      const src=fins?id:wing[i]+side
      if(fins){
        p[id]=i?[socket[0]+s*.41*size,socket[1]-.115*size,socket[2]-.322*size]:socket
      }else p[id]=placeVane(l.foreFit,s,socket,donor.points['wing'+side],donor.points[src])
      l.names[id]=donor.names[src].replace('の翼','の前翼')
      l.moves[id]=donor.moves[src].map(([key,...axes])=>[key==='quills'?'foreQuills':key,...axes])
      for(let n=1;n<6;n++){
        const angles=donor.poses[n].e[src]
        if(angles)l.poses[n].e[id]=angles.slice()
      }
    }
  }
}

Object.assign(exports, { planFore })
}
__m['fauna.js'] = exports => {
const { isFusion, knobs, readFusion } = __req('fusion.js')
const { plan: fusion } = __req('fusion-plan.js')
const { isQuad } = __req('quad-layout.js')
const { plan: bird } = __req('bird-plan.js')
const { plan: snake } = __req('snake-plan.js')
const { plan: fish } = __req('fish-plan.js')

const types = {
  bird:{plan:bird, title:'鳥型',name:'ワシ',seed:74291,c:'stone',t:'fur',
    knobs:{span:'翼の長さ',girth:'胸の厚み',headScale:'頭の大きさ',tailScale:'尾羽の長さ',leg:'脚の長さ',beak:'くちばし'},
    hint:'翼の左右を別々に動かせます。大きな点を引くと、付け根から連動します。', action:'翼をつかんで動かす'},
  snake:{plan:snake,title:'蛇型',name:'コブラ',seed:37452,c:'moss',
    knobs:{span:'胴の長さ',girth:'胴の太さ',headScale:'頭の大きさ',tailScale:'尾の長さ',hood:'首の広がり',fang:'牙の長さ'},
    hint:'頭や胴の大きな点を引くと、背骨が連動して曲がります。上からも見てみましょう。',action:'胴をつかんで曲げる'},
  fish:{plan:fish,title:'魚型',name:'サメ',seed:86991,c:'deep',t:'smooth',
    knobs:{span:'胴の長さ',girth:'体の厚み',headScale:'頭の大きさ',tailScale:'尾びれ',fin:'胸びれ',crest:'背びれ'},
    hint:'大きな点を引いて尾や胸びれを動かせます。下あごや背びれも個別に調整できます。',action:'ひれと尾を動かす'}
}
const isSpecies = w=>Object.hasOwn(types,w?.id)
const isAnimal = w=>isQuad(w)||isSpecies(w)
function dimensions(w) {
  if(isFusion(w))return readFusion(w)
  const out={}
  for (const k of Object.keys(types[w.id].knobs))
    out[k]=Number.isFinite(w[k])?Math.max(.75,Math.min(1.25,w[k])):1
  return out
}
const animals=Object.fromEntries(Object.entries(types).map(([id,{seed,c,t}])=>
  [id,{r:{},w:{id,seed,generation:0,ridge:1,...dimensions({id})},c,...(t?{t}:{}),k:'hide'}]))
types.fusion={plan:fusion,title:'キメラ',knobs,hint:'大きな点を引くと、付け根から連動します。重なる点は関節の一覧からも選べます。',action:'合体した体を動かす'}
let recent, latest
const defaults=new Map()
function reference(id,w){
  if(id==='fusion'){
    if(w!==recent){recent=w;latest=fusion(w)}
    return latest
  }
  if(!defaults.has(id))defaults.set(id,types[id].plan(animals[id].w))
  return defaults.get(id)
}
function variations(w){
  return [...Object.values(types[w.id].knobs), '細身','重厚','混合']
}
function variant(parent,slot,nonce){
  const s=structuredClone(parent),w=s.w
  w.seed=1+((Math.imul(nonce,1664525)+Math.imul(slot+1,1013904223))>>>0)%2147483646
  w.generation=Math.min(Number.MAX_SAFE_INTEGER,1+(w.generation||0))
  let seed=w.seed
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  Object.keys(types[w.id].knobs).forEach((k,i)=>{
    const z=slot===i ? 1.21+.04*rand() : i===1 && slot===6 ? .75 : i===1 && slot===7 ? 1.25 :
      slot===8 ? .75+.5*rand() : w[k]+.32*(rand()-.5)
    w[k]=Math.max(.75,Math.min(1.25,Math.round(z*100)/100))
  })
  return s
}

Object.assign(exports, { animals, dimensions, isAnimal, isSpecies, reference, types, variant, variations })
}
__m['quad-kit.js'] = exports => {
const T = __req('three')
const V = T.Vector3
function quadKit(layout) {
  const index = new Map(layout.ids.map((k,i)=>[k,i]))
  function target(size) {
    const P=[], J=[], W=[], F=[], extra=[]
    const keys=[],weights=[]
    function vertex(at,bind,meta) {
      const n = P.length/3
      P.push(at[0], at[1], at[2])
      for(let j=0;j<size;j++) extra.push(meta?.[j] ?? (j===0 && typeof meta==='number'?meta:0))
      if (typeof bind==='string') {
        const b=index.get(bind)
        if (b===undefined) throw Error('Unknown bone '+bind)
        J.push(b,0,0,0); W.push(255,0,0,0)
      } else {
        let count=0,total=0
        for(const key in bind)if(Object.hasOwn(bind,key)&&bind[key]>0){
          const w=bind[key]
          keys[count]=key;weights[count]=w;count++;total+=w
        }
        if(count>4){
          const list=Object.entries(bind).filter(([,w])=>w>0).sort((a,b)=>b[1]-a[1])
          count=4;total=0
          for(let j=0;j<4;j++){
            keys[j]=list[j][0];weights[j]=list[j][1];total+=weights[j]
          }
        }
        if(!count) throw Error('Missing weight')
        let used=0
        for(let j=0;j<count;j++) {
          const id=index.get(keys[j])
          if(id===undefined) throw Error('Unknown bone '+keys[j])
          const q=j===count-1?255-used:Math.min(255-used,Math.round(255*weights[j]/total))
          J.push(id); W.push(q); used+=q
        }
        for(let j=count;j<4;j++){J.push(0);W.push(0)}
      }
      return n
    }
    const tri=(a,b,c)=>{F.push(a,b,c)}
    function tube(path,bind,meta,sides=12) {
      if(layout.preview && sides>6)sides=Math.max(6,Math.round(sides*.64))
      let prev, u=new V(1,0,0)
      const point=new V(), v=new V(), t=new V(), start=new V(), c=new V()
      const data=(a,i)=>typeof a==='function'?a(i):a
      for(let i=0;i<path.length;i++){
        const row=path[i], rx=row[3], ry=row[4]??rx
        c.fromArray(row)
        t.fromArray(path[Math.min(path.length-1,i+1)]).sub(start.fromArray(path[Math.max(0,i-1)])).normalize()
        if(Math.abs(u.dot(t))>.999) u.set(0,Math.abs(t.y)<.9?1:0,Math.abs(t.y)<.9?0:1)
        u.addScaledVector(t,-u.dot(t)).normalize(); v.crossVectors(t,u)
        const at=data(bind,i), values=data(meta,i), ring=[]
        const pole = !(rx>1e-7&&ry>1e-7)
        if(pole) ring.push(vertex(row,at,values))
        else for(let j=0;j<sides;j++){
          const a=2*Math.PI*j/sides
          point.copy(c).addScaledVector(u,rx*Math.cos(a)).addScaledVector(v,ry*Math.sin(a))
          ring.push(vertex([point.x,point.y,point.z],at,values))
        }
        if(prev)for(let j=0;j<sides;j++){
          const a=prev[j%prev.length], b=prev[(j+1)%prev.length], d=ring[j%ring.length], e=ring[(j+1)%ring.length]
          if(a!==b)tri(a,b,d)
          if(d!==e)tri(b,e,d)
        }
        if(!pole&&(i===0||i===path.length-1)){
          const tip=vertex(row,at,values)
          for(let j=0;j<sides;j++) {
            const a=ring[j],b=ring[(j+1)%sides]
            if(i===0)tri(b,a,tip);else tri(a,b,tip)
          }
        }
        prev=ring
      }
    }
    function ball([x,y,z],[rx,ry,rz],bind,meta,sides=12,rows=8) {
      if(layout.preview&&rows>5)rows=Math.max(5,Math.round(rows*.68))
      const path=[]
      for(let i=0;i<=rows;i++){
        const a=Math.PI*(i/rows-.5)
        path.push([x,y+ry*Math.sin(a),z,rx*Math.cos(a),rz*Math.cos(a)])
      }
      tube(path,bind,meta,sides)
    }
    const finish=normals=>{
      const p=new Float32Array(P), f=P.length/3<=65535?new Uint16Array(F):new Uint32Array(F)
      const joints=index.size<=256?new Uint8Array(J):new Uint16Array(J)
      return {P:p,F:f,J:joints,W:new Uint8Array(W),N:normals(p,f),...(size?{extra:new Float32Array(extra)}:{})}
    }
    return {vertex, tri, tube, ball, finish, P,F,J,W,extra}
  }
  return {skin:target(3),paint:target(3),nature:target(1),bones:target(0),teeth:target(0),shown:target(1),eyes:target(4),eyeList:[]}
}

Object.assign(exports, { quadKit })
}
__m['quad-body.js'] = exports => {
const sat = a => Math.max(0, Math.min(1, a))
const ease = (a, b, x) => { const t = sat((x-a)/(b-a)); return t*t*(3-2*t) }
const mix = (a,b,t) => a+(b-a)*t
const lerp = (a,b,t) => a.map((v,i)=>mix(v,b[i],t))
const plus = ([x,y,z], u,v,w) => [x+u,y+v,z+w]
const between = (a,b,t) => t<=0?a:t>=1?b:{[a]:1-t,[b]:t}

function sections(rows) {
  const slopes = rows.map((r,i)=> r.map((v,k)=>{
    if (!i || i===rows.length-1) return 0
    const p=rows[i-1], n=rows[i+1]
    const a=(v-p[k])/(r[0]-p[0]), b=(n[k]-v)/(n[0]-r[0])
    return a*b>0 ? 2*a*b/(a+b) : 0
  }))
  return t=>{
    if (t<rows[0][0] || t>rows.at(-1)[0]) return null
    let i=0
    while (rows[i+1][0]<t) i++
    const a=rows[i], b=rows[i+1], d=b[0]-a[0], u=(t-a[0])/d
    return a.map((v,k)=>v+u*u*(3-2*u)*(b[k]-v)+d*u*(1-u)*((1-u)*slopes[i][k]-u*slopes[i+1][k]))
  }
}

function contour(skin,field,nx,ny,nz,step,x0,z0,coat) {
  const pitch=[1,nx,nx*ny], c=[0,1,nx,nx+1,nx*ny,nx*ny+1,nx*ny+nx,nx*ny+nx+1]
  let touched
  do {
    touched=false
    for(let t=0;t<field.length-c[7];t++) {
      if(Math.abs(field[t])>step*3) continue
      const here=field[t]<0
      for(let n=0;n<3;n++) {
        const a=t+pitch[n], b=t+pitch[(n+1)%3], q=b+pitch[n]
        if((field[a]<0)===here || (field[b]<0)===here || (field[q]<0)!==here) continue
        const u=here?a:t,v=here?b:q
        field[field[u]<field[v]?u:v]=-.065*step
        touched=true
      }
    }
  } while(touched)
  const ids=new Int32Array(field.length).fill(-1)
  for (let k=0;k<nz-1;k++) for (let j=0;j<ny-1;j++) {
    for (let i=0,t=k*pitch[2]+j*nx; i<nx-1; i++,t++) {
      const inside=field[t]<0
      let different=false
      for(let n=1;n<8;n++) if ((field[t+c[n]]<0)!==inside) { different=true; break }
      if (!different) continue
      let dx=0,dy=0,dz=0,count=0
      for(let a=0;a<3;a++) for(let n=0;n<8;n++) {
        if(n&(1<<a)) continue
        const u=field[t+c[n]],v=field[t+c[n]+pitch[a]]
        if ((u<0)===(v<0)) continue
        const f=u/(u-v)
        dx+=a===0?f:n&1; dy+=a===1?f:(n>>1)&1; dz+=a===2?f:n>>2
        count++
      }
      const p=[x0+step*(i+dx/count),j===0?0:step*(j+dy/count),z0+step*(k+dz/count)]
      const [w,extra]=coat(p,t,pitch,field)
      const id=ids[t]=skin.vertex(p,w,extra)
      for (let a=0;a<3;a++) {
        if ((field[t+pitch[a]]<0)===inside) continue
        const u=pitch[(a+1)%3],v=pitch[(a+2)%3]
        const b=ids[t-u],o=ids[t-u-v],d=ids[t-v]
        if(!(b>=0&&o>=0&&d>=0))throw Error("Body surface exceeds sampling grid")
        if (inside) { skin.tri(id,b,o);skin.tri(id,o,d) }
        else { skin.tri(id,d,o);skin.tri(id,o,b) }
      }
    }
  }
}

function trunk(l) {
  const {points:p,dino:d,girth:g,headScale,clavicle=1,ribs=0} = l
  const z=p.body[2], span=p.shoulderL[2]-z, a=p.body[1], b=p.chest[1]
  const h=Math.sqrt(g), r=(d?.26:.14)*headScale, neck=p.head[2]-p.neck[2]
  const rows=[]
  const row=(z,y,w,up,down)=>rows.push([z,y+(up-down)*.5,w,(up+down)*.5])
  row(p.tail0[2]-.042,a,.012,.015,.015)
  row(p.tail0[2]+.02,a,(d?.23:.118)*g,(d?.233:.14)*h,(d?.228:.17)*h)
  row(z-.09,a,(d?.34:.176)*g,(d?.282:.173)*h,(d?.32:.21)*h)
  const section=(t,y,w,u,v)=>{
    const shoulder=(clavicle-1)*(clavicle<1?.38:.84)*ease(.56,.95,t)
    const cage=.014*ribs*ease(.22,.5,t)*ease(1.06,.76,t)
    row(z+span*t,y,w*g*(1+shoulder+cage),u*h,v*h)
  }
  if(d) {
    section(.04,a,.396,.335,.408)
    section(.29,b,.456,.37,.552)
    section(.52,b,.486,.364,.613)
    section(.75,b,.447,.331,.598)
    section(.92,b,.376,.278,.56)
    section(1,b,.353,.271,.495)
  } else if(l.omitFront==='fins'||l.omitFront==='none'){
    const fins=l.omitFront==='fins'
    section(.015,a,.193,.166,.202)
    section(.23,a,.191,.174,.217)
    section(.41,b,.205,.157,.264)
    section(.66,b,fins?.232:.201,.169,.281)
    section(.84,b,fins?.234:.231,.172,.275)
    section(.96,b,fins?.216:.247,.178,.255)
    section(1,b,fins?.205:.239,.183,.239)
  } else {
    section(.015,a,.193,.166,.202)
    section(.23,a,.173,.151,.187)
    section(.41,b,.199,.084,.323)
    section(.66,b,.225,.092,.421)
    section(.84,b,.213,.146,.442)
    section(.96,b,.193,.187,.387)
    section(1,b,.187,.211,.335)
  }
  row(p.neck[2]+neck*.3,p.neck[1]+(d?-.06:.06),(d?.306:.181)*g,(d?.265:.185)*h,(d?.31:.278)*h)
  row(p.head[2]-neck*.22,p.head[1]-(d?.05:.059),r*1.05,r*1.04,r*1.28)
  row(p.head[2],p.head[1],r,r,r*1.12)
  row(p.head[2]+r*.47,p.head[1],r*.78,r*.75,r*.89)
  row(p.head[2]+r*.72,p.head[1],.01,.012,.012)
  const at=sections(rows)
  function bind(v) {
    const n=ease(p.neck[2]-.12,p.neck[2]+neck*.34,v)
    if(n<1 && n>0) return between('chest','neck',n)
    if(n===1) return between('neck','head',ease(p.head[2]-.12,p.head[2]+.09,v))
    return between('body','chest',ease(z+.27*span,z+.72*span,v))
  }
  return {z,span,at,bind,lo:rows[0][0],hi:rows.at(-1)[0]}
}

function limb(l,rear) {
  const {points:p,dino:d,girth:g,leg} = l
  const ids=rear?['hip','knee','ankle','toes']:['shoulder','elbow','wrist','fingers']
  const [a,b,c,f]=ids.map(id=>p[id+'L'])
  const r=Math.sqrt(g),rows=[]
  const ring=(pt,w,h,z=0)=>rows.push([pt[1],pt[0],pt[2]+z,w*r,h*r])
  if (d) {
    const heel=rear?.99:1.045
    ring([f[0],.002,f[2]],.189*heel,.202,.047*r)
    ring([f[0],.033,f[2]],.203*heel,.221,.052*r)
    ring(f,.196*heel,.209,.049*r)
    ring(lerp(f,c,.43),.174*heel,.186,.029*r)
    ring(c,.151,.169,rear?-.013:.003)
    ring(lerp(c,b,.26),rear?.169:.145,rear?.215:.185,rear?-.016:.032)
    ring(lerp(c,b,.6),rear?.19:.169,rear?.255:.22,rear?-.017:.04)
    ring(lerp(c,b,.86),rear?.193:.177,rear?.255:.22,rear?-.027:.036)
    ring(b,rear?.197:.176,rear?.245:.224,rear?-.033:.03)
    ring(lerp(b,a,.32),rear?.225:.196,rear?.297:.251,rear?-.051:.005)
    ring(lerp(b,a,.69),rear?.235:.205,rear?.317:.247,rear?-.031:-.018)
    ring(a,rear?.235:.19,rear?.303:.233,-.021)
  } else {
    const paw=rear?1:1.13
    ring([f[0],.002,f[2]],.07*paw,.086,.022)
    ring([f[0],.028,f[2]],.079*paw,.099,.023)
    ring(f,.071*paw,.09,.02)
    ring(lerp(f,c,.37),.056*paw,.07,.011)
    ring(lerp(f,c,.71),.046,.055)
    ring(c,.049,rear?.081:.059,rear?-.01:0)
    ring(lerp(c,b,.2),.047,rear?.068:.053)
    ring(lerp(c,b,.55),.057,rear?.103:.067,rear?-.019:0)
    ring(lerp(c,b,.86),.066,rear?.118:.089)
    ring(b,.073,rear?.135:.101,rear?-.022:-.007)
    ring(lerp(b,a,.32),rear?.104:.083,rear?.172:.114,rear?-.047:-.024)
    ring(lerp(b,a,.69),rear?.119:.093,rear?.181:.134,rear?-.031:-.028)
    ring(a,rear?.116:.094,rear?.161:.138,-.021)
  }
  const h=(d?.377:.212)*Math.sqrt(g)
  ring([a[0]*.93,a[1]+h*.42,a[2]-.055],d?.177:.086,d?(rear?.238:.21):.123)
  ring([a[0]*.73,a[1]+h*.81,a[2]-.085],d?.104:.053,d?.155:.086)
  ring([a[0]*.65,a[1]+h,a[2]-.091],.006,.008)
  const at=sections(rows)
  function bind(side,y) {
    const wa=(d?.145:.097)*leg, wb=(d?.114:.059)*leg
    const h=ease(b[1]-wa,b[1]+wa,y), k=ease(c[1]-wb,c[1]+wb,y)
    const m=ease(f[1]*.93,mix(f[1],c[1],.92),y)
    if(h>=1) return ids[0]+side
    if(h>0) return between(ids[1]+side,ids[0]+side,h)
    if(m<=0) return ids[3]+side
    if(m>=1) return between(ids[2]+side,ids[1]+side,k)
    return {[ids[1]+side]:m*k,[ids[2]+side]:m*(1-k),[ids[3]+side]:1-m}
  }
  return {at,bind,a,top:rows.at(-1)[0]}
}

function coatMesh(l,skin,rib,front,hind) {
  const {dino:d,girth:g,points:p,layer,ridge} = l
  const step=(d?.022:.017)*(l.preview?1.48:1)
  const ny=Math.ceil(Math.max(front?.top??0,hind?.top??0,p.head[1]+.5,p.chest[1]+.51)/step)+3
  let left=((d||l.heavy)?.708:.39)*Math.max(1,g),lo=rib.lo,hi=rib.hi
  const legs=[front,hind].filter(Boolean)
  for(const leg of legs)for(let j=1;j<ny-1;j++){
    const row=leg.at(j*step)
    if(!row)continue
    const [,x,z,w,h]=row
    left=Math.max(left,x+w)
    lo=Math.min(lo,z-h)
    hi=Math.max(hi,z+h)
  }
  const half=Math.ceil(left/step)+3
  const x0=-half*step,z0=rib.lo-(3+Math.ceil((rib.lo-lo)/step))*step
  const nx=2*half+1,nz=Math.ceil((hi-z0)/step)+4
  const field=new Float32Array(nx*ny*nz).fill(.2)
  const offset=(j,k)=>nx*(j+k*ny)
  for(let k=0;k<nz;k++) {
    const row=rib.at(z0+k*step)
    if(!row)continue
    const [,y,w,h]=row
    for(let j=1;j<ny-1;j++){
      const q=(j*step-y)/h
      if(Math.abs(q)>1.9) continue
      const t=offset(j,k)
      for(let i=0;i<nx;i++){
        const v=(x0+i*step)/w
        field[t+i]=(Math.sqrt(v*v+q*q)-1)*Math.min(w,h)
      }
    }
  }
  for(const leg of legs)for(let j=1;j<ny-1;j++){
    const y=j*step,row=leg.at(y)
    if(!row)continue
    const [,x,z,w,h]=row
    const blend=.017+(d?.1:.064)*ease(leg.a[1]-.32,leg.a[1],y)
    const n=Math.ceil((w+blend*1.6)/step)
    const start=Math.max(0,Math.floor(x/step)-n), end=Math.min(half,Math.ceil(x/step)+n)
    const k0=Math.max(0,Math.floor((z-h-blend*1.6-z0)/step))
    const k1=Math.min(nz-1,Math.ceil((z+h+blend*1.6-z0)/step))
    for (let k=k0;k<=k1;k++){
      const t=offset(j,k)+half,v=(z0+k*step-z)/h
      for(let i=start;i<=end;i++){
        const u=(i*step-x)/w
        let radius=Math.sqrt(u*u+v*v)
        if(d && y<.18) radius=mix(radius,Math.sqrt(Math.sqrt(u**4+v**4)),.73*ease(.18,.03,y))
        const a=field[t+i],b=(radius-1)*Math.min(w,h)
        const q=Math.max(0,blend-Math.abs(a-b))
        field[t-i]=field[t+i]=Math.min(a,b)-q*q/(4*blend)
      }
    }
  }
  const points=[]
  function coat(pt,t,stride,F) {
    const [x,y,z]=pt, upper=rib.at(z)
    const leg=z<rib.z+rib.span*.5?hind:front
    const side=x>0?'L':'R'
    const h=upper?(y-upper[1])/upper[3]:-1
    const row=leg?.at(Math.max(y,.003))
    let bind=rib.bind(z)
    if(row) {
      const [,cx,cz,w,v]=row
      const radial=Math.hypot((Math.abs(x)-cx)/w,(z-cz)/v)
      const blend=d?.145:.105
      const area=ease(blend,.018,(radial-1)*Math.min(w,v))
      const medial=ease(0,.77,Math.abs(x)/cx)
      const dorsal=ease(leg.top-.016,leg.a[1]-.15,y)
      const flank=ease(0,.15,Math.abs(z-rib.z-rib.span*.5))
      const upperShare=area*dorsal*mix(medial,1,ease(leg.a[1]-.05,leg.a[1]-.315,y))
      const offCentre=ease(0,.29,Math.abs(x)/cx)
      const legShare=flank*offCentre*mix(upperShare,1,ease(.175,.112,y))
      if(legShare>.99) bind=leg.bind(side,y)
      else if(legShare>.001) {
        const split=(k,f)=>typeof k==='string'?{[k]:f}:Object.fromEntries(Object.entries(k).map(([name,b])=>[name,b*f]))
        bind={...split(bind,1-legShare),...split(leg.bind(side,y),legShare)}
      }
    }
    const back=ease(-.25,1,h)
    const tone=.87*ease(-.09,-1,h)*ease(.33,.62,y)-.65*ease(.38,.06,y)-.32*back
    if(layer!=='pebble' && y>.23 && z<p.head[2]-.04 && ridge>0) {
      const dx=F[t+1]-F[t],dy=F[t+stride[1]]-F[t],dz=F[t+stride[2]]-F[t]
      const n=Math.hypot(dx,dy,dz)||1
      points.push([pt,[dx/n,dy/n,dz/n],bind,back,tone])
    }
    return [bind,[.08+back*.65,0,tone]]
  }
  contour(skin,field,nx,ny,nz,step,x0,z0,coat)
  return points
}

function strut(bones,a,b,width,bind,flat=1) {
  const rings=[[0,0],[.042,.9],[.109,1],[.26,.64],[.58,.54],[.78,.64],[.912,.99],[.966,.86],[1,0]]
  bones.tube(rings.map(([u,r])=>[...lerp(a,b,u),width*r,width*r*flat]),bind,null,8)
}
function spine(l,bones,rib) {
  const {dino:d,points:p,span,back:extra=0,ribs=0}=l
  const rad=d?.033:.023
  const back=z=>{
    const [,y,,h]=rib.at(z)
    return [0,y+h-(d?.14:.077),z]
  }
  const start=p.body[2]-.06, stop=p.neck[2]-.025
  const line=[], count=19+extra, lower=Math.floor(19*(p.chest[2]-start)/(stop-start))
  for(let i=0;i<=count;i++){
    const j=i<=lower+extra?i*lower/(lower+extra):i-extra
    line.push(back(mix(start,stop,j/19)))
  }
  for(let i=1;i<=6;i++)line.push(lerp(line[count],p.head,i/6))
  strut(bones,p.body,line[1],rad*1.4,'body')
  strut(bones,p.body,p.tail0,rad*1.17,'body')
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],bind=rib.bind((a[2]+b[2])*.5)
    strut(bones,a,b,rad,bind)
    if(i<=count){
      const c=lerp(a,b,.57)
      bones.tube([[...c,.42*rad],[...plus(c,0,rad*1.07,-.009),.37*rad],[...plus(c,0,rad*(d?3.05:2.36),-.02),.2*rad]],bind,null,6)
    }
  }
  const pairs=12+ribs, scale=11/(pairs-1)
  for(const sign of [-1,1])for(let i=0;i<pairs;i++) {
    const t=i/(pairs-1), z=rib.z+rib.span*(.93-.515*t)
    const [,y,w,h]=rib.at(z), start=back(z)
    const path=[[...start,.009*scale]]
    for(let j=1;j<=12;j++) {
      const f=j/12, theta=f*(2.98-.71*t**3)
      path.push([sign*w*.84*Math.sin(theta),y+(h-(d?.131:.066))*Math.cos(theta),z-span*(.088*Math.sin(theta)+.092*f*t),(d?.012:.008)*scale,(d?.019:.012)*scale])
    }
    bones.tube(path,i=>rib.bind(path[i][2]),null,7)
  }
  const keel=[]
  for(let i=0;i<=9;i++){
    const z=rib.z+rib.span*(.49+.48*i/9), [,y,,h]=rib.at(z)
    keel.push([0,y-h+(d?.126:.069),z,d?.029:.015])
  }
  bones.tube(keel,i=>rib.bind(keel[i][2]),null,8)
  for(const s of ['L','R']) {
    const k=s==='L'?1:-1, a=p['hip'+s], b=p['shoulder'+s]
    if(!l.foreOnly){
      const wing=plus(a,-a[0]*.45,d?.24:.127,d?.145:.111)
      strut(bones,p.body,wing,rad*1.24,'body',1.65)
      strut(bones,wing,a,rad*1.35,'body',1.8)
      const bridge=plus(a,-a[0]*.43,-.04,-.114)
      strut(bones,bridge,a,rad*1.04,'body')
      strut(bones,bridge,p.body,rad*.85,'body')
    }
    if(l.clavicle!=null){
      const base=keel.at(-1).slice(0,3)
      const arch=plus(lerp(base,b,.56),0,rad*1.54,rad*1.2)
      bones.tube([[...base,.62*rad],[...arch,.44*rad],[...b,.78*rad]],'chest',null,8)
    }
    const blade=plus(b,-b[0]*.35,d?.389:.231,d?-.142:-.109)
    bones.tube([[...b,rad*.74,rad*.89],[...lerp(b,blade,.32),rad*.5,rad*1.6],[...lerp(b,blade,.86),rad*.36,rad*3.69],[...blade,rad*.2,rad*2.34]],'chest',null,10)
    for(const ids of [['hip','knee','ankle','toes'],['shoulder','elbow','wrist','fingers']]){
      if(ids[0]==='hip'?l.foreOnly||l.hindless:l.omitFront)continue
      const [a,b,c,f]=ids.map(id=>p[id+s])
      strut(bones,a,b,rad*1.42,ids[0]+s)
      strut(bones,b,c,rad*.88,ids[1]+s,1.06)
      strut(bones,plus(b,k*rad*.78,0,-rad*.43),plus(c,k*rad*.75,0,-rad*.59),rad*.46,ids[1]+s)
      strut(bones,c,f,rad*.78,ids[2]+s)
      if(ids[0]==='hip')bones.ball(plus(b,0,0,rad*1.6),[rad*.97,rad*1.19,rad*.67],ids[1]+s,null,8,5)
    }
  }
}

function nail(skin,id,at,side,r) {
  const rows=[]
  const cut=[[-.6,0],[.6,0],[.86,.055],[.99,.18],[1,.4],[.89,.68],[.62,.91],[.19,1],[-.21,.985],[-.64,.87],[-.91,.64],[-1,.39],[-.98,.16],[-.84,.053]]
  const outer=side*(id.endsWith('L')?1:-1)
  const wear=Math.sin(at[0]*82+at[2]*37+side*13)
  const length=1-.033*outer+.018*wear
  const where=(dx,y,z)=>{
    const taper=ease(.11,.36,z)
    return [at[0]+r*(dx+side*(.101+.045*taper)+.006*taper*wear),y,at[2]+r*(z*length-.049*Math.abs(side))]
  }
  for(const [z,w,base,h] of [
    [.108,.045,.017,.079],[.183,.063,.006,.112],[.226,.067,.004,.117],
    [.26,.065,.003,.105],[.295,.061,.003,.085],[.321,.054,.0035,.065],
    [.339,.045,.005,.048],[.349,.036,.008,.032],[.357,.023,.012,.019],
    [.361,.011,.016,.009]
  ]) {
    const scale=.99-.065*Math.abs(side)+.024*wear
    const row=cut.map(([x,y])=>{
      const tip=ease(.26,.355,z), dx=(x+side*.11*y)*w*scale
      const height=base+y*h*scale*(1-.07*outer)
      const end=z-tip*dx*side*.22
      return skin.vertex(where(dx,height,end),id,[.12,.53+.064*tip,-.43+.44*y])
    })
    const prev=rows.at(-1)
    if(prev)for(let j=0;j<row.length;j++){
      const k=(j+1)%row.length
      skin.tri(prev[j],prev[k],row[j]);skin.tri(prev[k],row[k],row[j])
    }
    rows.push(row)
  }
  const first=rows[0],end=rows.at(-1)
  const back=skin.vertex(where(0,.051,.101),id,[.12,.52,-.4])
  const point=skin.vertex(where(0,.02,.363),id,[.12,.6,-.19])
  for(let i=0;i<first.length;i++){
    const j=(i+1)%first.length
    skin.tri(back,first[j],first[i]);skin.tri(point,end[i],end[j])
  }
  return where(0,.033,.316)
}

function paws(l,{skin,bones}) {
  const {dino,points:p,footY:y}=l,d=l.heavy??dino
  for(const id of ['fingersL','fingersR','toesL','toesR']){
    const at=p[id],front=id.startsWith('fingers')
    if(front?l.omitFront:l.foreOnly||l.hindless)continue
    const count=d?3:4, scale=Math.sqrt(l.girth)*(front?(d?1.045:1.13):1)
    for(let n=0;n<count;n++) {
      const side=n*2/(count-1)-1
      if(d){
        const tip=nail(skin,id,at,side,scale)
        const knuckle=plus(lerp(at,tip,.58),side*.025,.014,0)
        strut(bones,at,knuckle,.025,id)
        strut(bones,knuckle,tip,.021,id)
      } else {
        const x=.068*scale*side, z=(.113-.028*side*side)*scale
        const h=y*(front?.71:.63), toe=plus(at,x,h-y,z), r=.027*scale
        const middle=plus(toe,0,0,r*.55)
        skin.ball(toe,[r,h,1.56*r],id,[.05,0,-.49],10,7)
        const tip=plus(toe,.18*x,-h*.76,r*2.52)
        skin.tube([[...middle,r*.72,r*.64],[...plus(toe,.052*x,h*.03,r*1.31),r*.52,r*.56],
          [...lerp(middle,tip,.77),r*.33,r*.44],[...tip,0]],id,[.02,.71,-.28],8)
        strut(bones,at,middle,r*.4,id)
        strut(bones,middle,lerp(middle,tip,.88),r*.34,id)
      }
    }
  }
}

function plume(l,{skin,bones}) {
  const {points:p,dino:d,tailTip:tip,layer}=l
  const knots=[p.tail0,p.tail1,p.tail2,tip]
  const id=t=>t<.5?between('body','tail0',ease(-.35,.2,t)):t<1.5?between('tail0','tail1',ease(.64,1.36,t)):between('tail1','tail2',ease(1.64,2.36,t))
  const radius=t=>{
    const u=sat(t/3)
    const base = d?.194*(1-u)**1.27+.012*(1-u**13):(.082+.048*Math.sin(Math.PI*u**1.58))*(1-u**6)
    const cap = d?.55+.45*ease(-.34,.247,t):.58+.42*ease(-.34,.02,t)
    return base*Math.sqrt(l.girth)*cap
  }
  const along=t=>{
    const i=Math.max(0,Math.min(2,Math.floor(t))), u=t-i
    const a=knots[i],b=knots[i+1],prev=knots[i-1]??lerp(a,b,-1),next=knots[i+2]??lerp(a,b,2)
    return a.map((v,k)=>mix(v,b[k],u*u*(3-2*u))+.5*u*(1-u)*((1-u)*(b[k]-prev[k])-u*(next[k]-v)))
  }
  const path=[],bind=[]
  for(let i=-4;i<=36;i++){
    const t=i/12, r=radius(t)
    path.push([...along(t),r,r*(d?1.04:1.14)])
    bind.push(id(t))
    if(i>=0&&i%2===0&&i<36)strut(bones,along(t),along(t+1/6),.026*(1-t/3*.93),id(t+.08))
  }
  skin.tube(path,i=>bind[i],i=>[.41,0,-.19-.43*(i/40)**3],16)
  if(layer==='mane'&&l.ridge>0)for(let i=0;i<130;i++){
    const t=.06+2.63*i/130, a=i*2.39996, r=radius(t)
    const end=Math.min(3,t+.28*l.ridge)
    const root=along(t),tangent=along(t+.1).map((v,j)=>v-root[j])
    const span=Math.hypot(...tangent)
    const offset=(u,k)=>plus(along(u),r*k*Math.sin(a),-r*k*Math.cos(a)*tangent[2]/span,r*k*Math.cos(a)*tangent[1]/span)
    skin.tube([[...offset(t,.81),.012],[...offset(t+.07,1.03),.01],[...offset(end,1.14),0]],id(t),[.11,0,-.24],5)
  }
}

function quadBody(layout,kit) {
  const legs=layout.heavy===undefined?layout:{...layout,dino:layout.heavy}
  const rib=trunk(layout),front=layout.omitFront?null:limb(legs,false),hind=layout.foreOnly||layout.hindless?null:limb(legs,true)
  const roots=coatMesh(layout,kit.skin,rib,front,hind)
  spine(layout,kit.bones,rib)
  paws(layout,kit)
  if(!layout.foreOnly)plume(layout,kit)
  coatDetail(layout,kit.skin,roots,rib)
}

function coatDetail(l,skin,roots,rib) {
  const {points:p,dino:d,ridge:g,layer}=l
  if(!g || layer==='pebble') return
  let seed=l.seed
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  if(layer==='mane'){
    for(const [pt,n,w,back,tone] of roots) {
      const [x,y,z]=pt, shoulder=ease(.45,.96,(z-rib.z)/rib.span)
      const brush=ease(.38,.77,y)*(.36+.46*shoulder+.17*back)
      if(random()>.003+.112*brush) continue
      const a=1.8*(random()-.5), len=g*(.019+brush*.091)*(.46+random()*.68)
      const width=(.0038+.0077*brush)*(.53+.77*random())
      const dx=n[0]*.55+a*.19,dy=n[1]*.51-.4-.28*(1-back)+a*.14,dz=n[2]*.43-.86+a*.31
      const tip=plus(pt,len*dx,len*dy,len*dz)
      const heel=plus(pt,-width*.73*n[0],-width*.73*n[1],-width*.73*n[2])
      const crest=plus(lerp(pt,tip,.41),n[0]*len*.126,n[1]*len*.18,n[2]*len*.133)
      skin.tube([[...heel,.88*width],[...pt,width,.87*width],[...crest,width*.71,width*.48],[...tip,0]],w,
        i=>[back*.36,0,tone*.65-.16+i*.13],4)
    }
  } else {
    const count=d?18:13
    for(let i=0;i<count;i++) {
      const t=(i+.3)/count,z=rib.z+rib.span*(t*1.22-.084)
      const [,y,w,h]=rib.at(z)
      const high=.46+.54*Math.sin(t*Math.PI)
      for(const r of [-1,0,1]){
        const a=r*.63
        const pt=[Math.sin(a)*w,y+Math.cos(a)*h,z]
        const base=(d?.047:.031)*(r?.78:1)*Math.sqrt(g)*Math.min(1,l.span)
        const size=g*(d?.122:.078)*high*(r?.56:1)*(.76+.4*random())
        const tip=plus(pt,r*size*.68,size*.92,-size*.65)
        skin.tube([[...plus(pt,0,-base,0),base*.78],[...pt,base,base*.88],
          [...lerp(pt,tip,.47),base*.67,base*.61],[...tip,0]],rib.bind(z),j=>[.81,.12,-.3+.14*j],7)
      }
    }
    const slots=[],space=d?.164:.103
    for(let i=0;i<roots.length;i++) {
      const j=i+Math.floor((roots.length-i)*random())
      const [pt,n,w]=roots[j]
      roots[j]=roots[i]
      const shoulder = ease(.41,.86,(pt[2]-rib.z)/rib.span)
      if(Math.abs(n[0])<.58 || n[1]<-.08 || pt[1]<p.chest[1]-(d?.21:.15)*shoulder ||
          Math.abs(pt[0])<(d?.255:.146)*l.girth || random()>.19)continue
      if(slots.some(a=>(a[0]-pt[0])**2+(a[1]-pt[1])**2+(a[2]-pt[2])**2<space*space))continue
      slots.push(pt)
      const r=space*(.55+.18*random())
      scalePlate(skin,pt,n,w,r,g)
      if(slots.length>=52)break
    }
  }
}

function scalePlate(skin,p,n,bind,r,grow) {
  const [nx,ny,nz]=n
  const h=Math.hypot(nx,ny)
  const u=[-ny/h,nx/h,0],v=[-nx*nz/h,-ny*nz/h,h]
  const crown=.19*grow
  const ring=(radius,height,caudal)=>{
    const list=[]
    for(let i=0;i<8;i++) {
      const a=2*Math.PI*i/8
      const x=radius*Math.cos(a)*.78
      const y=radius*Math.sin(a)*(i===6?1.31:1)-caudal
      const z=height-.09*y
      const q=p.map((val,k)=>val+r*(u[k]*x+v[k]*y+n[k]*z))
      list.push(skin.vertex(q,bind,[.77,0,-.21+height]))
    }
    return list
  }
  const base=ring(.84,-.35,0), rim=ring(1,crown*.15,0), edge=ring(.92,crown*.44,.02),top=ring(.46,crown,.22)
  for(const [a,b] of [[base,rim],[rim,edge],[edge,top]])for(let j=0;j<8;j++) {
    const k=(j+1)%8
    skin.tri(a[j],a[k],b[j]);skin.tri(a[k],b[k],b[j])
  }
  for(let j=1;j<7;j++) {
    skin.tri(base[0],base[j+1],base[j]);skin.tri(top[0],top[j],top[j+1])
  }
}

Object.assign(exports, { quadBody, strut, trunk })
}
__m['quad-head.js'] = exports => {
const { animalHead } = __req('animal.js')
const { animalLids, headSurface, unpackHide } = __req('animal-hide.js')
const { eyeballs } = __req('eyes.js')

const ease = (a,b,x) => { const t = Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t) }
const bell = v => Math.exp(-v*v)
const triple = (p,i) => [p[3*i],p[3*i+1],p[3*i+2]]

function insert(target, mesh, bind, extra, map = p => p, mask) {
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

function sockets(kit,at,r,yaw,slant) {
  const pair = [1,-1].map(k => {
    const look = [k*Math.sin(yaw),0,Math.cos(yaw)]
    const c = [k*at[0]-.55*r*look[0],at[1],at[2]-.55*r*look[2]]
    kit.eyeList.push({at:c.map((v,i)=>v+r*look[i]), look, r})
    return {k, yaw:k*yaw, C:c, a:r, b:r*slant, c:r, pupil:.8, base:r}
  })
  const eyes = eyeballs(pair,0), lids = animalLids(pair,0,true)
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
  skin.ball(map([0,.015,-.037]),[.24*s,.199*s,.223*s],'head',[.27,0,-.23],18,12)
  const horn = path => {
    shown.tube(path,'head',i=>[.7-.54*i/(path.length-1)],12)
    bones.tube(path.map(([x,y,z,r])=>[x,y,z,r*.91]),'head',null,9)
  }
  const nasal = [[.009,.181,.059],[.032,.184,.052],[.054,.188,.038],[.074,.195,.023],[.092,.204,.011],[.11,.214,.001]]
  horn(nasal.map(([y,z,r])=>[...map([0,.023+(y-.023)*h,.182+(z-.182)*h]),r*s]))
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
  const at = (x,y,z) => [s*x+points.head[0],s*y+points.head[1],s*z+points.head[2]]
  const ball = (m,[x,y,z],[a,b,c],bind,extra) => m.ball(at(x,y,z),[s*a,s*b,s*c],bind,extra)
  const tube = (m,rows,bind,extra,n) => m.tube(rows.map(([x,y,z,r,q=r])=>[...at(x,y,z),s*r,s*q]),bind,extra,n)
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
  tube(skin,[[0,-77,140,28,16],[0,-68,211,49,8],[0,-63,287,39,8],[0,-75,356,32,6]],'head',[0,1.6,0],14)
  tube(skin,[[0,-102,115,36,15],[0,-91,207,47,9],[0,-91,266,30,12],[0,-100,319,19,8]],'jaw',[0,1.47,0],14)
  loft(skin,'head',20,36,(t,a)=>{
    const b=Math.PI*(.5-t), r=Math.cos(b)
    const x=55*r*Math.cos(a), y=32*r*Math.sin(a)
    const d=Math.hypot((Math.abs(x)-27)/11,(y-4)/9)
    const hole=bell(d)*ease(.4,.9,t)
    return [at(x*(1+.01*y),y-13,387-34*Math.sin(b)-13*hole),[0,.61+.43*hole,-.7]]
  })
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
    tube(skin,side([[31,48,226,12],[65,50,212,16],[98,65,177,22],[118,71,129,18],[132,69,82,4]]),'head',[.13,0,.36])
    tube(skin,side([[99,11,196,5],[115,5,176,8],[133,3,140,3]]),'head',[0,.24,-1],8)

    loft(skin,'head',17,22,(u,a)=>{
      const l=Math.sin(a), r=Math.cos(a), edge=Math.sin(Math.PI*Math.pow(u,.58))**.74
      const x=k*(88+86*u-18*u*u)+r*68*edge
      const z=54-101*u-21*k*r*edge-21*l*edge
      const cup=ease(-.4,-.93,l)*ease(.08,.29,u)*ease(.96,.78,u)
      return [at(x,67+217*u,z-38*cup),[0,cup*.52,-.87*cup+.32*u]]
    })
    const horn=side(Array.from({length:17},(_,i)=>{
      const t=i/16, q=t*hornScale
      return [53+36*q+14*Math.sin(Math.PI*t),110+q*(209-71*t),135-q*(95+134*t),35*(1-t)**.83*(1-.061*Math.cos(i*2.65))]
    }))
    tube(shown,horn,'head',i=>[.85-i*.032],12)
    tube(bones,horn.map(([x,y,z,r])=>[x,y,z,.86*r]),'head',null,10)
    ball(skin,[k*53,112,135],[48,37,43],'head',[.54,0,-.6])

    for(const lower of [false,true]) {
      const bind=lower?'jaw':'head',direction=lower?1:-1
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
    if(layer==='mane')for(let j=0;j<45;j++){
      const t=(j%15)/14, q=Math.floor(j/15), x=116+22*Math.sin(Math.PI*t)-q*7
      const y=80-157*t+4*Math.cos(j*9), z=125-38*q+12*Math.sin(j), reach=39+22*Math.sin(j*2.4)
      tube(skin,side([[x-23,y,z,12,24],[x+9,y-6,z-29,9,18],[x+reach,y-23-54*t+17*Math.sin(j*2),z-112-21*q+14*Math.cos(j*2),0]]),
        'head',i=>[0,0,.08+.55*t-.35*(i===0)],5)
    }
  }
}

function quadHead(layout,kit,animals) {
  if (layout.dino) trike(layout,kit,animals)
  else wolf(layout,kit)
}

Object.assign(exports, { insert, quadHead, sockets })
}
__m['quad-nature.js'] = exports => {
const add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i])
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const h=Math.hypot(...a)||1;return a.map(x=>x/h)}
const point=(a,i)=>[a[3*i],a[3*i+1],a[3*i+2]]
const TAU=2*Math.PI

function surface({P,F},roots) {
  const N=new Float32Array(P.length)
  const first=roots?new Int32Array(P.length/3).fill(-1):null
  const next=roots?new Int32Array(F.length):null
  for(let i=0;i<F.length;i+=3) {
    const a=3*F[i],b=3*F[i+1],c=3*F[i+2]
    const x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2]
    const u=P[c]-P[a],v=P[c+1]-P[a+1],w=P[c+2]-P[a+2]
    for(let j=i;j<i+3;j++) {
      const k=F[j]
      N[3*k]+=y*w-z*v; N[3*k+1]+=z*u-x*w; N[3*k+2]+=x*v-y*u
      if(roots){next[j]=first[k];first[k]=j}
    }
  }
  for(let i=0;i<N.length;i+=3) {
    const d=Math.sqrt(N[i]**2+N[i+1]**2+N[i+2]**2)||1
    N[i]/=d;N[i+1]/=d;N[i+2]/=d
  }
  return {N,first,next}
}

function mineral(m,p,n,bind,flow,r,h,crystal,rnd) {
  const u=unit(cross(n,Math.abs(n[2])>.95?[1,0,0]:[0,0,1])),v=cross(n,u)
  const phase=rnd()*TAU
  const sides=crystal?5:6
  const tip=add(add(p,n,h),flow,h*.49)
  const mid=add(add(p,n,h*(crystal?.61:.27)),flow,h*.22)
  const start=add(p,n,-.63*r)
  const rim=[],base=[],top=[]
  for(let j=0;j<sides;j++){
    const a=phase+j*TAU/sides, d=crystal?r:r*(.77+.4*rnd())
    const off=add(u.map(x=>x*Math.cos(a)*d),v,Math.sin(a)*d)
    base.push(add(start,off,.87))
    rim.push(add(mid,off))
    if(!crystal)top.push(add(tip,off,.58))
  }
  function face(a,b,c,d,lo,hi) {
    const i=m.vertex(a,bind,lo),j=m.vertex(b,bind,lo),k=m.vertex(c,bind,hi)
    m.tri(i,j,k)
    if(d)m.tri(i,k,m.vertex(d,bind,hi))
  }
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides
    face(base[i],base[j],rim[j],rim[i],0,.46)
    if(crystal)face(rim[i],rim[j],tip,null,.46,1)
    else face(rim[i],rim[j],top[j],top[i],.46,1)
  }
  for(const row of [base,top]){
    if(!row.length)continue
    const ids=row.map(q=>m.vertex(q,bind,row===top?1:0))
    if(row===base)ids.reverse()
    for(let i=2;i<sides;i++)m.tri(ids[0],ids[i-1],ids[i])
  }
}

function quadNature(l,kit) {
  const {nature,dino:d,growth=1,density=.75,ids,points}=l
  const fibers=nature==='plume'||nature==='pelt'
  if(!fibers&&!['rock','crystal','roots'].includes(nature))return
  const {skin,nature:m,eyeList}=kit, {J,W,P,F,extra}=skin
  const roots=nature==='roots',crystal=nature==='crystal'
  const {N,first,next}=surface(skin,roots)
  const whole=l.whole
  const valid=new Uint8Array(P.length/3)
  const groups=ids.map(()=>[])
  let seed=l.seed
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  function bind(i){
    const b={}
    for(let j=4*i;j<4*i+4;j++)if(W[j])b[ids[J[j]]]=W[j]
    return b
  }

  for(let i=0;i<valid.length;i++){
    const x=P[3*i],y=P[3*i+1],z=P[3*i+2]
    if(whole){
      if(l.beast&&y<l.beast.footY+.012||l.kind==='bird'&&y<.012)continue
      if(Math.abs(N[i*3])+Math.abs(N[i*3+1])+Math.abs(N[i*3+2])<.1)continue
    }else if(y<l.footY+.006||extra[3*i+1]>.4)continue
    let b=i*4
    for(let j=b+1;j<4*i+4;j++)if(W[j]>W[b])b=j
    const key=ids[J[b]]
    if(whole){
      if(/^(head|jaw|nape|skull|bite|neck)/.test(key)){
        const radius=l.frame==='human'?.04:.062
        if(eyeList.some(({at,r})=>(x-at[0])**2+(y-at[1])**2+(z-at[2])**2<(r*1.75+radius*l.headScale)**2))continue
        if(l.frame==='human'&&l.face==='human'&&(key==='head'||key==='jaw')&&z>points.head[2]+.027)continue
      }
    }else if(key==='jaw')continue
    else if(key==='head'){
      const above=(y-points.head[1])/l.headScale
      if(above<-.05 || above>(d?.203:.135))continue
      if(eyeList.some(({at,r})=>(x-at[0])**2+(y-at[1])**2+(z-at[2])**2<(r*1.75+.054*l.headScale)**2))continue
    }
    valid[i]=1
    groups[J[b]].push(i)
  }

  function tendril(i,flow,width,steps) {
    const walk=(dir)=>{
      const run=[]
      let k=i
      for(let step=0;step<steps;step++){
        const p=point(P,k),n=point(N,k)
        const tangent=unit(add(dir,n,-dot(dir,n)))
        let best=.35,choice=-1,delta
        for(let e=first[k];e!==-1;e=next[e]){
          const j=F[e%3===2?e-2:e+1]
          if(!valid[j]||dot(n,point(N,j))<.34)continue
          const a=unit(add(point(P,j),p,-1)),score=dot(tangent,a)+rnd()*.18
          if(score>best){best=score;choice=j;delta=a}
        }
        if(choice===-1||run.includes(choice)||choice===i)break
        run.push(choice);k=choice;dir=unit(add(tangent,delta,.37))
      }
      return run
    }
    const run=[...walk(flow.map(x=>-x)).reverse(),i,...walk(flow)]
    if(run.length<3)return
    const path=run.map((id,j)=>{
      const q=Math.sin(Math.PI*j/(run.length-1))
      const p=point(P,id),n=point(N,id)
      const r=width*(.34+.66*q)*(.87+.24*rnd())
      const s=add(p,n,width*(.7*q-.45))
      return [...s,r,r*.82]
    })
    m.tube(path,j=>bind(run[j]),j=>.12+.88*Math.sin(Math.PI*j/(run.length-1)),5)
  }

  for(let b=0;b<ids.length;b++){
    const group=groups[b],key=ids[b]
    if(!group.length)continue
    const torso=key==='body'||key==='chest',leg=/[LR]$/.test(key),tail=key.startsWith('tail')
    const upper=/^(hip|shoulder)/.test(key),lower=/^(knee|elbow)/.test(key)
    const wing=key.startsWith('wing'),coil=key.startsWith('spine'),face=/^(head|skull|bite|jaw)/.test(key)
    const fine=/^(wrist|fingers|toes|talon|auxTip|pec|vent|dorsal|caudal)/.test(key)
    const tiny=key.startsWith('bite')||key==='jaw'||fine
    const count=whole?(tiny?3:wing?12:coil?6:torso?38:face?12:tail?7:9):torso?51:tail?10:key==='head'?26:leg?(upper?11:lower?9:4):18
    const budget=Math.ceil(count*(.3+.7*density)*(roots?.59:fibers?3:1))
    const scale=Math.sqrt(l.girth)*(d?1.39:1)*(whole&&(l.frame==='human'||l.kind==='bird')?.79:1)
    const size=whole?(tiny?.012:wing?.023:coil?.039:face?.022*l.headScale:torso?.051:tail?.031:upper?.042:.031):torso?.081:tail?.041:key==='head'?.027*l.headScale:leg?(upper?.055:lower?.044:.031):.063
    const dist=new Float32Array(group.length).fill(Infinity)
    let id=group[Math.floor(rnd()*group.length)]
    for(let j=0;j<budget;j++){
      const p=point(P,id),n=point(N,id)
      const flow=unit([rnd()-.5,leg?1:tail?.25:.08,-.52-rnd()])
      const along=tail&&!whole?Math.min(1,Math.abs((p[2]-points.tail0[2])/(l.tailTip[2]-points.tail0[2]))):0
      const taper=whole?(key==="tail2"?.59:coil&&l.base==="snake"&&+key.slice(5)>17?.52:1):tail?(d?1-.72*along:1-.88*along**2):1
      const radius=size*scale*taper*(.73+.49*rnd())*(d&&leg?1.16:1)
      if(fibers){
        const plume=nature==='plume'
        const lay=unit([.08*(rnd()-.5),leg?-.91:-.57,leg?-.38:-1.])
        const along=unit(add(lay,n,-dot(lay,n)))
        const across=cross(n,along)
        const len=radius*growth*(plume?2.45:2.9)
        for(let r=0;r<(plume?1:3);r++){
          const slope=(rnd()-.5)*(plume?.36:.92)
          const v=unit(add(along,across,slope))
          const acrossV=unit(cross(n,v)),at=bind(id)
          let prior
          for(const t of [0,.37,.69,1]){
            const w=radius*(plume?.44:.15)*(t===1?.01:.6+.4*Math.sin(t*Math.PI))
            const center=add(add(p,v,len*t*.84),n,len*(.49*t+.1*Math.sin(3.14*t)-.048))
            const row=[-1,0,1].map(side=>skin.vertex(add(add(center,acrossV,w*side),n,side?0:w*.29),at,[.4,0,side?t*.63-.28:t*.8]))
            if(prior)for(let z=0;z<2;z++){
              skin.tri(prior[z],row[z],row[z+1]);skin.tri(prior[z],row[z+1],prior[z+1])
            }
            prior=row
          }
        }
      }
      else if(roots)tendril(id,flow,radius*.34*Math.sqrt(growth),torso||leg?7:5)
      else{
        const prominence=Math.max(0,n[1])*(leg?.24:1)
        const height=radius*growth*(crystal?1.18+1.41*prominence:.49+.21*prominence)*(.77+.44*rnd())
        const r=radius*(crystal?.53:1)*(.79+.21*growth)
        mineral(m,p,n,bind(id),flow,r,height,crystal,rnd)
      }
      let best=0
      for(let k=0;k<group.length;k++){
        const a=group[k]*3
        dist[k]=Math.min(dist[k],(P[a]-p[0])**2+(P[a+1]-p[1])**2+(P[a+2]-p[2])**2)
        if(dist[k]>best){best=dist[k];id=group[k]}
      }
      if(best<radius*radius*.64)break
    }
  }
}

function wholeSurface(l,kit) {
  const {skin}=kit
  const w=l.w
  if(!w.nature)return
  for(let i=1;i<skin.extra.length;i+=3)skin.extra[i]=0
  for(const name of ['paint','teeth','shown']){
    const source=kit[name],off=skin.P.length/3
    if(!source.P.length)continue
    for(const key of ['P','J','W']){
      const to=skin[key],from=source[key]
      for(let i=0;i<from.length;i++)to.push(from[i])
    }
    for(let i=0;i<source.F.length;i++)skin.F.push(off+source.F[i])
    for(let i=0;i<source.P.length;i+=3){
      const e=source.extra
      const light=name==='paint'?.24*e[i]+.64*e[i+1]+.12*e[i+2]:name==='teeth'?.83:.22
      skin.extra.push(.7-.5*light,0,Math.min(1,light*1.8)-.44)
    }
    for(const key of ['P','J','W','F','extra'])source[key].length=0
  }
  const params={...l,...w,ids:l.ids,points:l.points,dino:w.frame==='trike',whole:true}
  quadNature(params,kit)
}

Object.assign(exports, { quadNature, wholeSurface })
}
__m['rig-ports.js'] = exports => {
const { Vector3, Matrix4, Quaternion } = __req('three')
const vec=p=>new Vector3(...p)
const side=id=>/([LR])(?:~[12])?$/.exec(id)?.[1]??''
function ensure(ok,id){if(!ok)throw Error('Invalid attachment graph: '+id)}
function describeRig(plan) {
  const {points,chains,mounts}=plan, parent=new Map(), ports={}
  for(const path of chains) {
    ensure(path[0]==='body','root')
    path.forEach((id,i)=>{
      const p=i?path[i-1]:null, at=points[id]
      ensure(at?.length===3 && at.every(Number.isFinite),id)
      ensure(!parent.has(id)||parent.get(id)===p,id)
      if(p)ensure(vec(at).distanceTo(vec(points[p]))>1e-6,id)
      parent.set(id,p)
    })
  }
  ensure(parent.size===Object.keys(points).length,'unreachable joint')
  const branch=root=>[root,...Array.from(parent).flatMap(([k,v])=>v===root?branch(k):[])]
  for(const [key,[owner,root,type]] of Object.entries(mounts)) {
    ensure(parent.get(root)===owner && type,key)
    const offset=vec(points[root]).sub(vec(points[owner]))
    ports[key]={owner,root,type,side:side(root),at:points[root].slice(),offset:offset.toArray(),members:branch(root)}
  }
  for(const [handle,base] of Object.entries(plan.handles??{})){
    ensure(parent.has(base)&&handle!==base&&branch(base).includes(handle),handle)
  }
  return ports
}
function fitAttachment(host,source,{types,scale=1,rotation=[0,0,0,1],matrix=new Matrix4()}={}) {
  ensure(host && source && (types??[host.type]).includes(source.type),'type')
  ensure(host.side===source.side,'side')
  ensure(Number.isFinite(scale)&&scale>0 && rotation.length===4 && rotation.every(Number.isFinite),'scale or rotation')
  const q=new Quaternion(...rotation)
  ensure(q.length()>1e-6,'orientation')
  const target=new Matrix4().compose(vec(host.at),q.normalize(),new Vector3(scale,scale,scale))
  return matrix.clone().multiply(target).multiply(new Matrix4().makeTranslation(...source.at.map(x=>-x)))
}
function partitionPart(mesh,ids,port) {
  const members=new Set(port.members), mask=ids.map(k=>members.has(k)?1:2)
  const counts={inside:0,seam:0,outside:0}
  for(let j=0;j<mesh.F.length;j+=3){
    let bits=0
    for(let k=j;k<j+3;k++)for(let i=4*mesh.F[k];i<4*mesh.F[k]+4;i++)
      if(mesh.W[i])bits|=mask[mesh.J[i]]
    counts[bits===1?'inside':bits===3?'seam':'outside']++
  }
  return counts
}

Object.assign(exports, { describeRig, fitAttachment, partitionPart })
}
__m['bird-mesh.js'] = exports => {
const { sockets } = __req('quad-head.js')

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
function feather(mesh,a,b,w,bind,col,normal=[0,1,0],bar=null,bow=.02,sweep=0){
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

function wing(l,{skin,paint},s){
  const p=l.points,f=s===1?'L':'R',w=l.span
  const ids=['wing','wingElbow','wingWrist','wingTip'].map(k=>k+f)
  const [A,B,C,D]=ids,[a,b,c,d]=ids.map(k=>p[k])
  const k=.098*Math.sqrt(w*l.girth)
  const near=add(a,-s*.102*l.girth,-.052,-.024)
  const at=[near,a,mix(a,b,.37),mix(a,b,.78),b,mix(b,c,.24),mix(b,c,.75),c,mix(c,d,.24),mix(c,d,.8),d,add(d,s*.045*w,0,-.01)]
  const weights=['chest',blend('chest',A,.74),A,blend(A,B,.09),blend(A,B,.5),B,blend(B,C,.12),blend(B,C,.5),C,C,blend(C,D,.6),D]
  skin.tube(at.map((x,i)=>{
    const r=k*[.72,1.08,1,.82,.83,.76,.61,.61,.48,.36,.29,.11][i]
    return [...x,r,r*.91]
  }),i=>weights[i],i=>[.45,0,.21-i*.03],13)
  for(let i=0;i<10;i++){
    const t=i/9, angle=(-.095+1.37*t),len=w*(.57+.148*Math.sin(t*Math.PI*1.5))
    const root=mix(d,c,t*.89)
    const end=add(root,s*len*Math.cos(angle),w*(.069-.508*t+.016*Math.cos(i*2)), -len*Math.sin(angle))
    const bind=blend(C,D,Math.max(0,Math.min(1,1.6-2.18*t)))
    const color=mix(ink,blue,.12+.47*t)
    feather(paint,add(root,0,-.011*i*.19,0),end,.061*w,bind,color,[0,1,0],mix(rust,bone,.36+.11*(i%3)),.022*w,.03*s*w)
  }
  for(let i=0;i<13;i++){
    const t=i/12, ab=t<.49, u=ab?t/.49:(t-.49)/.51
    const root=ab?mix(a,b,u):mix(b,c,u)
    const bind=ab?blend(A,B,Math.max(0,u*1.7-.85)):blend(B,C,Math.max(0,u*1.94-1.16))
    const end=[s*(Math.abs(a[0])+.862*w*t),root[1]-(.28+.178*t)*w-.075*Math.sin(t*3.14),-.376-.145*w*Math.sin(t*2.53)]
    feather(paint,add(root,0,-.011,0),end,(.092-.004*t)*w,bind,mix(blue,ink,t*.72),[0,1,0],mix(pearl,bone,.46),.037*w,.014*w*s)
  }
  for(let i=0;i<19;i++){
    const t=i/18,j=Math.min(2,Math.floor(t*3)),u=t*3-j
    const root=mix([a,b,c][j],[b,c,d][j],u)
    const from=add(root,0,-.49*k*(1-.65*t),k*(.87-.63*t))
    const end=add(root,s*w*(.069+.205*t*t),-(.221-.074*t+.017*Math.sin(4*i))*w,-.177*w)
    const weight=blend(ids[j],ids[j+1],Math.max(0,u*1.6-.72))
    const tint=mix(i%2?bone:cream,blue,.25+.61*t)
    feather(paint,from,end,.061*w,weight,tint,[0,-.7,.7],null,.039*w)
  }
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

function face(l,kit){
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

function sculpt(l,kit){
  const {points:p,girth:g,headScale:S,tailScale:t}=l
  const {skin,paint}=kit
  skeleton(l,kit)
  const trunk=[add(p.tail0,0,0,-.063),p.tail0,p.body,mix(p.body,p.chest,.48),p.chest,p.neck,mix(p.neck,p.head,.56),p.head]
  const radii=[.018,.12*g,.18*g,.214*g,.237*g,.175*g,.139*S,.11*S]
  const bind=['tail0',blend('tail0','body',.59),'body',blend('body','chest',.38),'chest',blend('chest','neck',.4),'neck',blend('neck','head',.76)]
  skin.tube(trunk.map((at,i)=>[...at,radii[i],radii[i]*[1,1.14,1.1,1.16,1.12,1.08,1.04,1][i]]),
    i=>bind[i],i=>[.12,0,i>=5?.79:.14],24)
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

Object.assign(exports, { face, feather, sculpt, wing })
}
__m['snake-mesh.js'] = exports => {
const { Vector3: V } = __req('three')
const { sockets } = __req('quad-head.js')

const tau=Math.PI*2
const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const dark=[.018,.012,.009], bronze=[.48,.204,.041], straw=[.79,.49,.155]
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)

function serpent(l,{skin,paint,bones}) {
  const {aft,fore,points,w,radius}=l
  const ids=[aft.at(-1),...aft.slice(1).reverse(),...fore]
  const centers=ids.map(id=>new V(...points[id]))
  centers[0].fromArray(l.tip)
  const count=ids.length-1, start=aft.length
  const get=i=>centers[Math.max(0,Math.min(count,i))]
  const cache=new Map()
  function frame(u) {
    if(cache.has(u))return cache.get(u)
    const i=Math.min(count-1,Math.floor(u)), t=u-i
    const p=get(i), q=get(i+1), d=q.clone().sub(p)
    const m=q.clone().sub(get(i-1)).multiplyScalar(.5)
    const n=get(i+2).clone().sub(p).multiplyScalar(.5)
    const c=p.clone().addScaledVector(d,t*t*(3-2*t))
      .addScaledVector(m,t*(1-t)*(1-t)).addScaledVector(n,t*t*(t-1))
    const axis=d.multiplyScalar(6*t*(1-t)).addScaledVector(m,1-4*t+3*t*t)
      .addScaledVector(n,3*t*t-2*t).normalize()
    const x=u<start?new V(axis.z,0,-axis.x).normalize():new V(1,0,0)
    x.addScaledVector(axis,-axis.dot(x)).normalize()
    const up=new V().crossVectors(axis,x).normalize()
    const at=(a,b,h=0)=>c.clone().addScaledVector(x,a).addScaledVector(up,b).addScaledVector(axis,h).toArray()
    const j=Math.floor(u+.5), f=ramp(-.42,.42,u-j)
    const before=ids[j<=start?j:j-1],after=ids[j<start?j+1:j]
    let bind=before===after?before:{[before]:1-f,[after]:f}
    if(u>start+2&&u<count-1) {
      const fade=ramp(start+2,start+4,u)*ramp(count-1,count-2,u)
      const q=u-j+.5, b=1-q
      bind={
        [ids[j-2]]:fade*b*b*b/6,
        [before]:(1-fade)*(1-f)+fade*(4-6*q*q+3*q*q*q)/6,
        [after]:(1-fade)*f+fade*(4-6*b*b+3*b*b*b)/6,
        [ids[j+1]]:fade*q*q*q/6
      }
    }
    const a=u-start
    const hood=ramp(3,8.45,a)*ramp(11.8,9,a)
    const tail=Math.max(0,-a/start)
    const girth=(1-.94*tail**3.6)*(1-.125*ramp(1,6,a))
    const r=radius*girth*(1-ramp(11,12,a))+.115*w.headScale*ramp(11,12,a)
    const fan=hood*.408*w.hood*Math.sqrt(w.span)
    const width=r+fan*(1+.014*Math.cos(11*a))
    const rib=Math.cos(2*tau*u)
    function surface(theta,offset=0) {
      const h=Math.cos(theta),v=Math.sin(theta),edge=Math.abs(h)
      const breadth=width+offset
      const back=r*(v<0?.858:1.03)*(1+.026*rib)
      const depth=back*(1-hood*.47*ramp(.16,.88,edge))
      return at(breadth*h,v*(depth+offset)+fan*(.225*edge**2+.019*rib))
    }
    const ret={a,r,at,bind,width,hood,surface}
    cache.set(u,ret)
    return ret
  }

  const sides=40,rows=count*6
  let prev
  for(let i=0;i<=rows;i++){
    const u=i/6,F=frame(u), row=[]
    for(let j=0;j<sides;j++){
      const angle=tau*j/sides, front=-Math.sin(angle), side=Math.cos(angle)
      const band=Math.cos((u+.43*side**2)*Math.PI*1.25)
      const ink=ramp(.39,.92,band)*ramp(.83,-.5,front)*(1-.7*F.hood)
      const belly=ramp(.6,.94,front)
      const tone=.88*belly-.9*ink-.7*F.hood*ramp(.67,.94,Math.abs(side))
      row.push(skin.vertex(F.surface(angle),F.bind,[.22+.61*ink+.38*F.hood,0,tone]))
    }
    if(prev)for(let j=0;j<sides;j++){
      const k=(j+1)%sides
      skin.tri(prev[j],prev[k],row[j]);skin.tri(prev[k],row[k],row[j])
    }
    if(i===0||i===rows){
      const tip=skin.vertex(F.at(0,0,i===0?-.02:0),F.bind,[.38,0,-.32])
      for(let j=0;j<sides;j++){
        const k=(j+1)%sides
        if(i===0)skin.tri(row[k],row[j],tip);else skin.tri(row[j],row[k],tip)
      }
    }
    prev=row
  }

  for(const s of [-1,1])for(const face of [-1,1]){
    const draw=(from,to,rows,cols,band)=>{
      let prev
      for(let i=0;i<=rows;i++){
        const t=i/rows, F=frame(start+from+t*(to-from)), row=[]
        for(let j=0;j<=cols;j++){
          const [x,color]=band(t,2*j/cols-1)
          const a=face*Math.PI*.5-s*face*Math.asin(x)
          row.push(paint.vertex(F.surface(a,.0047),F.bind,color))
        }
        if(prev)for(let j=0;j<cols;j++){
          const a=s*face>0?j+1:j,b=j+j+1-a
          paint.tri(prev[a],prev[b],row[a]);paint.tri(prev[b],row[b],row[a])
        }
        prev=row
      }
    }
    draw(4.3,10.92,48,7,(t,v)=>{
      const width=.059*Math.max(.003,Math.sin(Math.PI*t))**.52
      return [.893+v*width,Math.abs(v)<.6?bronze:dark]
    })
    draw(6.58,9.93,30,20,(t,v)=>{
      const q=2*t-1, f=Math.sqrt(Math.max(.001,1-q*q))
      const x=.56+.06*q+.194*v*f
      const d=Math.hypot(q,f*v)
      const gold=ramp(.4,.52,d)*ramp(.8,.68,d)
      return [x,mix(dark,mix(bronze,straw,.6+.4*q),gold)]
    })
    if(face<0)for(let i=0;i<10;i++){
      const u=4.25+.5*i
      draw(u,u+.29,6,4,(t,v)=>{
        const x=.034+t*.238+v*.052*Math.max(.1,Math.sin(Math.PI*t))
        return [x,Math.abs(v)>.92?dark:mix(bronze,straw,.6*(1-t))]
      })
    }
    for(let stripe=0;stripe<3;stripe++){
      draw(3.91+stripe*.68,5.39+stripe*.68,12,4,(t,v)=>{
        const x=.25+t*.5+v*.056*Math.max(.04,Math.sin(Math.PI*t))
        return [x,Math.abs(v)>.8?dark:straw]
      })
    }
  }

  for(let i=0;i<2*count;i++){
    const u=i*.5, f=frame(u), q=frame(u+.5), a=f.at(0,.27*f.r), b=q.at(0,.27*q.r)
    const r=.246*f.r
    bones.tube([[...a,r*1.21],[...mix(a,b,.34),r*.8],[...mix(a,b,.82),r],[...b,r*1.13]],
      j=>j<2?f.bind:q.bind,null,7)
    bones.tube([[...a,.76*r],[...f.at(0,f.r*.69,-r),r*.5],[...f.at(0,f.r*.86,-r*1.7),0]],f.bind,null,6)
    if(i<6||u>=count-1)continue
    for(const s of [-1,1]){
      const rib=(x,y,h,k)=>[...f.at(s*x*f.width,y*f.r,h*f.r),k*r]
      bones.tube([rib(.11,.32,0,.48),rib(.47,.5,-.04,.37),rib(.77,.28,-.11,.31),
        rib(.85+.12*f.hood,-.13+.54*f.hood,-.23,.23),
        rib(.57+.38*f.hood,-.57+.82*f.hood,-.36,.085)],f.bind,null,6)
    }
  }
}

function crown(l,kit){
  const {bones,skin,paint,teeth}=kit, s=l.w.headScale
  const at=(x,y,z)=>l.points.head.map((v,i)=>v+s*[x,y,z][i])
  const row=([x,y,z,r,b=r])=>[...at(x,y,z),s*r,s*b]
  const tube=(m,path,id,extra,n=12)=>m.tube(path.map(row),id,extra,n)
  const ball=(m,p,r,id,extra)=>m.ball(at(...p),r.map(x=>s*x),id,extra)
  const skull=[
    [0,0,-.119,.021],[0,.002,-.066,.095,.092],[0,.007,0,.156,.133],
    [0,.028,.065,.192,.127],[0,.035,.116,.197,.119],[0,.035,.165,.183,.114],
    [0,.039,.228,.155,.091],[0,.024,.306,.137,.067],[0,.021,.354,.123,.062],
    [0,.015,.395,.092,.054],[0,.009,.414,.043,.039],[0,.004,.417,0]]
  tube(skin,skull,'head',i=>[.63,0,i<5?-.18:.04],28)
  tube(bones,skull.map(([x,y,z,r,b])=>[x,y,z,.72*r,.77*(b??r)]),'head',null,14)
  const lower=[
    [0,-.04,.022,.076,.045],[0,-.057,.079,.146,.06],
    [0,-.09,.144,.141,.053],[0,-.121,.24,.088,.041],
    [0,-.14,.319,.075,.033],[0,-.146,.38,.066,.028],[0,-.147,.405,.031,.02],[0,-.145,.411,0]]
  tube(skin,lower,'jaw',[.32,0,.75],22)
  tube(skin,[[0,-.004,-.051,.086,.055],[0,-.053,.031,.145,.071],[0,-.067,.106,.143,.059],
    [0,-.081,.145,.128,.042]],j=>({head:1-.28*j,jaw:.28*j}),[.31,0,.25],18)
  const flesh=[.136,.013,.019]
  tube(paint,[[0,-.036,.108,.146,.043],[0,-.035,.235,.121,.033],[0,-.035,.342,.098,.022],
    [0,-.031,.385,.066,.013],[0,-.029,.401,0]],'head',flesh,20)
  tube(paint,[[0,-.068,.082,.12,.051],[0,-.077,.161,.109,.043],[0,-.098,.24,.083,.024],
    [0,-.122,.329,.067,.021],[0,-.13,.389,.046,.017],[0,-.134,.401,0]],'jaw',flesh,20)
  tube(paint,[[0,-.088,.194,.027,.013],[0,-.078,.295,.024,.01],[0,-.085,.396,.018,.009],
    [0,-.112,.462,.013,.006],[0,-.119,.489,.009,.004]],'jaw',[.41,.031,.048])
  sockets(kit,at(.159,.063,.224),s*.041,.93,.86)
  for(const side of [-1,1]) {
    const path=points=>points.map(([x,...rest])=>[x*side,...rest])
    const face=(m,points,extra,id='head',n=10)=>tube(m,path(points),id,extra,n)
    const tooth=(points,id='head')=>{
      face(teeth,points,null,id)
      face(bones,points,null,id,7)
    }
    face(paint,[[.004,-.119,.478,.006],[.013,-.115,.51,.006],[.042,-.096,.555,.004],[.047,-.087,.593,0]],
      [.47,.034,.047],'jaw')
    face(bones,[[.11,-.036,.046,.03],[.119,-.077,.106,.031],[.077,-.115,.223,.019],
      [.051,-.135,.33,.014],[.007,-.143,.394,.012]],null,'jaw')
    face(bones,[[.092,.051,.082,.045],[.127,.074,.164,.027],[.134,.092,.227,.018],
      [.081,.047,.31,.017],[.032,.006,.393,.014]],null)
    face(bones,[[.122,.062,.141,.026],[.14,-.022,.17,.022],[.095,-.031,.339,.017]],null)
    face(paint,[[.143,.015,-.012,.006],[.192,.021,.073,.017],[.19,.039,.124,.022],
      [.175,.051,.176,.017],[.149,.045,.238,.016],[.136,.022,.312,.006]],dark)
    face(skin,[[.164,.079,.044,.032],[.178,.1,.123,.032],[.153,.113,.184,.036],
      [.125,.094,.245,.027],[.099,.069,.295,.019],[.081,.064,.354,.004]],[.76,0,-.29])
    face(paint,[[.185,.108,.085,.005],[.18,.133,.153,.011],[.147,.143,.194,.008],
      [.117,.115,.24,.002]],bronze)
    ball(paint,[.086*side,.042,.377],[.017,.011,.018],'head',dark)
    for(let j=0;j<5;j++){
      const z=.174+j*.042
      ball(paint,[side*(.151-j*.011),-.006,z],[.012,.007,.008],'head',dark)
    }
    const f=l.w.fang
    tooth([[.097,-.01,.338,.026],[.105,-.048,.344,.022],
      [.112,-.044-.047*f,.352,.017],[.113,-.044-.095*f,.339,.01],[.108,-.044-.123*f,.309,0]])
    for(let i=0;i<5;i++){
      const z=.17+.029*i, x=.128-.006*i
      tooth([[x,-.019,z,.011],[x,-.047,z,.009],[x,-.067-.008*(i%2),z-.013,0]])
      tooth([[x-.029,-.093-.009*i,z,.009],[x-.031,-.058-.009*i,z-.008,0]],'jaw')
    }
  }
}

function sculpt(l,kit) {
  serpent(l,kit)
  crown(l,kit)
}

Object.assign(exports, { crown, sculpt })
}
__m['fish-mesh.js'] = exports => {
const { sockets } = __req('quad-head.js')

const lerp=(a,b,t)=>a+(b-a)*t
const along=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t))
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const bridge=(a,b,t)=>t<=0?a:t>=1?b:{[a]:1-t,[b]:t}
const dark=[.013,.023,.034],red=[.13,.016,.019]
const TAU=2*Math.PI
const sq=x=>x*x
const power=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e)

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
    return a.map((v,j)=>lerp(v,b[j],t*t*(3-2*t))+d*t*(1-t)*((1-t)*slopes[i][j]-t*slopes[i+1][j]))
  }
}

function loft(mesh,n,sides,make,reverse=false){
  let prev
  const tri=(a,b,c)=>reverse?mesh.tri(b,a,c):mesh.tri(a,b,c)
  for(let i=0;i<=n;i++){
    const row=[],pole=i===0||i===n
    for(let j=0;j<(pole?1:sides);j++)row.push(mesh.vertex(...make(i/n,j*TAU/sides,pole)))
    if(prev)for(let j=0;j<sides;j++){
      const a=prev[j%prev.length],b=prev[(j+1)%prev.length]
      const c=row[j%row.length],d=row[(j+1)%row.length]
      if(a!==b)tri(a,b,c)
      if(c!==d)tri(b,d,c)
    }
    prev=row
  }
}
function rod(m,a,b,r,id) {
  m.tube([[...a,r*.75],[...along(a,b,.13),r],[...along(a,b,.66),r*.65],[...b,r*.78]],id,null,7)
}

function flank(l,kit) {
  const {points:p,w:{span:s,girth:g,headScale:h}}=l
  const {skin,bones,paint}=kit
  const y=p.body[1], z=p.head[2], a=Math.sqrt(g), end=z+.964*h
  const at=(x,v,u)=>[x*h,y+v*h,z+u*h]
  const rear=[
    [-1.51,0,.08,.08],[-1.411,.079,.16,-.045],[-1.29,.074,.148,-.061],
    [-1.134,.085,.151,-.107],[-.91,.128,.18,-.15],[-.76,.171,.217,-.198],
    [-.51,.234,.3,-.257],[-.166,.306,.386,-.338],[.15,.349,.423,-.393],
    [.384,.357,.404,-.408],[.554,.354,.381,-.391]
  ].map(([u,r,t,b])=>[u*s,r*a,t*g,b*g])
  const face=[
    [0,.354,.371,-.368],[.095,.358,.363,-.339],[.173,.354,.355,-.228],
    [.261,.342,.344,-.132],[.41,.313,.302,-.086],[.552,.275,.246,-.081],
    [.703,.218,.18,-.094],[.782,.186,.141,-.097],[.879,.111,.099,-.054],
    [.938,.066,.048,-.024],[.964,0,.013,.013]
  ].map(([u,r,t,b])=>{
    const mix=smooth(-.06,.27,u)
    return [z+u*h,r*lerp(a,h,mix),t*lerp(g,h,mix),b*lerp(g,h,mix)]
  })
  const section=profile([...rear,...face])
  const weight=u=>{
    for(const [parent,child,t] of [['tail2','caudal',.119],['tail1','tail2',.166],
      ['tail0','tail1',.184],['body','tail0',.186]]){
      const center=p[child][2],w=t*s
      if(u<center+w)return bridge(parent,child,smooth(center+w,center-w,u))
    }
    return u<.285*s?bridge('body','chest',smooth(.007*s,.285*s,u)):
      u<.524*s?bridge('chest','neck',smooth(.29*s,.524*s,u)):bridge('neck','head',smooth(.555*s,.825*s,u))
  }
  function surface(u,q) {
    const [,r,top,bottom]=section(u),v=Math.sin(q),x=Math.cos(q),f=(u-z)/h
    const flat=smooth(.134,.325,f)*smooth(.953,.76,f)
    const dy=v<0?power(v,1-.61*flat):v
    const height=lerp(bottom,top,.5+.5*dy)
    const eye=Math.exp(-sq((f-.482)/.086)-sq((height/h-.092)/.078))
    const chine=Math.exp(-sq(v/.18))*smooth(-.42,-1.08,u/s)
    return [r*x*(1-.112*eye+.34*chine),y+height,u]
  }
  const lo=rear[0][0]
  loft(skin,109,52,(t,q)=>{
    const u=lerp(lo,end,t),v=Math.sin(q),f=(u-z)/h
    const band=.089*Math.sin(31*u)+.044*Math.sin(69*u+.5)
    const pale=smooth(-.09,-.19,v+band*.53)
    const palate=smooth(.19,.36,f)*smooth(.826,.738,f)*smooth(-.28,-.59,v)
    const tiger=sq(Math.max(0,Math.sin(29*u+1.72*v+.4*Math.sin(18*u))))*smooth(-.24,.2,v)*smooth(z+.2,z-.17,u)
    return [surface(u,q),weight(u),[.12+.72*smooth(-.34,.61,v),palate*1.52,pale-.31*tiger-.1-.33*tiger]]
  })
  for(const sign of [-1,1]){
    for(let j=0;j<5;j++){
      const path=[],lip=[]
      for(let k=0;k<=14;k++){
        const t=k/14,v=lerp(-.603+.028*j,.435+.067*j,t)
        const u=s*(.29+.079*j+.045*Math.sin(Math.PI*t)-.081*t)
        const [x,vv]=surface(u,sign>0?v:Math.PI-v)
        const r=Math.pow(Math.sin(t*Math.PI),.59)
        path.push([x+sign*.002,vv,u,.012*r,.016*r])
        lip.push([x+sign*.003,vv,u+.018,.014*r,.013*r])
      }
      paint.tube(path,i=>weight(path[i][2]),i=>along(dark,red,.51*Math.sin(i*Math.PI/14)),6)
      skin.tube(lip,i=>weight(lip[i][2]),i=>[.34,0,i<6?.69:-.08],7)
    }
    const keel=[]
    for(let i=0;i<=45;i++){
      const u=s*lerp(-1.377,.196,i/45),r=Math.sin(Math.PI*i/45)
      const pt=surface(u,sign>0?.045:Math.PI-.045)
      keel.push([...pt,.008*r,.011*r])
    }
    skin.tube(keel,i=>weight(keel[i][2]),[.13,0,.48],6)
  }

  const count=39
  for(let i=0;i<count;i++){
    const u=lerp(-1.4,.742,i/count)*s,U=u+2.142*s/count
    const [,w,top,bottom]=section(u),r=.018+w*.09
    const atZ=value=>[0,y+.062*smooth(-.89*s,-1.39*s,value),value]
    const cur=atZ(u),next=atZ(U)
    bones.tube([[...cur,r],[...along(cur,next,.22),r*1.04],[...along(cur,next,.55),r*.78],[...next,.97*r]],t=>weight(t<2?u:U),null,9)
    const anchor=along(cur,next,.5),bone=weight(u)
    bones.tube([[...anchor,.52*r],[0,lerp(anchor[1],y+top,.43),u,.37*r],[0,lerp(anchor[1],y+top,.72),u-.046,.16*r]],bone,null,6)
    if(u<-.63*s)rod(bones,anchor,[0,y+bottom*.65,u-.052],r*.46,bone)
    else if(u<.37*s)for(const sign of [-1,1]){
      const path=[]
      for(let j=0;j<=9;j++){
        const v=j/9
        path.push([sign*w*.8*Math.sin(2.24*v),y+bottom*v**1.41*.72,u-.164*v,r*(.34-.19*v)])
      }
      bones.tube(path,bone,null,6)
    }
  }
  jaws(kit,p,at,h)
}

function jaws(kit,p,at,h){
  const {skin,paint,teeth,bones}=kit
  const row=profile([[-.057,0,-.199,-.199],[.049,.244,-.08,-.325],[.176,.305,-.092,-.362],
    [.288,.308,-.171,-.368],[.484,.264,-.204,-.36],[.63,.203,-.206,-.337],
    [.751,.105,-.195,-.291],[.794,0,-.23,-.23]])
  loft(skin,41,36,(t,a)=>{
    const z=lerp(-.057,.794,t),[,r,up,down]=row(z)
    const v=Math.sin(a),d=v>0?power(v,.34):v,lip=smooth(.19,.29,z)*smooth(.31,.6,v)
    return [at(r*Math.cos(a),lerp(down,up,.5+.5*d),z),'jaw',[.04,1.54*lip,.91-.82*lip]]
  })
  paint.ball(at(0,-.183,.432),[.169*h,.039*h,.238*h],'jaw',red,18,10)
  loft(paint,14,28,(t,q,pole)=>{
    const u=.5+.5*Math.sin((t-.5)*Math.PI)
    const lip=pole?0:1
    const depth=lerp(-.242,.002,u)
    return [at(.258*Math.cos(q)*lip,depth,.275+.1*lip*Math.sin(q)-.047*Math.sin(t*Math.PI)),
      bridge('jaw','head',u),along(dark,red,.16+.46*Math.abs(Math.cos(q)))]
  },true)
  sockets(kit,at(.303,.105,.483),.053*h,1.04,.79)
  bones.ball(at(0,.13,.193),[.239*h,.146*h,.294*h],'head',null,16,9)
  for(const k of [-1,1]){
    const loc=(x,y,z)=>at(k*x,y,z)
    const pipe=(m,arr,id,extra,sides=10)=>m.tube(arr.map(([x,y,z,r,w=r])=>[...loc(x,y,z),r*h,w*h]),id,extra,sides)
    pipe(skin,[[.244,.163,.237,0],[.288,.169,.335,.046,.034],[.278,.164,.435,.049,.03],
      [.266,.139,.5,.04,.017],[.238,.109,.606,.031,.014],[.19,.067,.706,0]],'head',[.62,0,-.18])
    pipe(paint,[[.153,-.009,.808,0],[.152,-.004,.822,.012],[.127,-.011,.847,.014],[.101,-.017,.868,0]],'head',dark)
    pipe(bones,[[.13,.141,.114,.053],[.228,.111,.292,.068],[.25,.035,.443,.031],
      [.214,.024,.628,.036],[.136,.013,.749,.027],[.024,.018,.887,.013]],'head')
    pipe(bones,[[.079,.167,.155,.046],[.149,.206,.353,.036],[.25,.16,.448,.023],
      [.217,.117,.56,.022],[.154,.092,.759,.021],[.017,.018,.889,.013]],'head')
    pipe(bones,[[.173,.122,.087,.061],[.25,-.113,.164,.041],[.263,-.048,.292,.026]],'head')
    bones.ball(loc(.254,-.085,.158),[.051*h,.058*h,.053*h],'jaw')
    for(let i=0;i<6;i++){
      const u=i/5
      pipe(paint,[[.24,-.08,.175,0],[.265,-.101,.22,.025],
        [.235,lerp(-.041,-.206,u),.361-.039*Math.sin(Math.PI*u),.017,.01],
        [.169,lerp(-.049,-.206,u),.381-.04*Math.sin(Math.PI*u),.019,.012]],bridge('head','jaw',u),along(red,dark,.73),7)
    }
    for(const lower of [false,true]){
      const id=lower?'jaw':'head',dir=lower?1:-1
      const arch=t=>{
        const a=t*Math.PI*.5
        const x=(lower?.24:.277)*Math.cos(a)
        const y=lower?-.213+.056*(1-t)**4:-.044-.049*t
        const z=.27+(lower?.448:.504)*Math.sin(a)
        return [x,y,z]
      }
      const gum=[],bar=[]
      for(let i=0;i<=18;i++){
        const t=i/18,[x,y,z]=arch(t)
        gum.push([x,y,z,.024,.022]);bar.push([x,y-dir*.025,z,lower?.034:.023])
      }
      pipe(paint,gum,id,[.233,.041,.038],7)
      pipe(bones,bar,id,null,8)
      if(lower)rod(bones,loc(.25,-.08,.158),loc(.24,-.19,.27),.034*h,id)
      for(let j=0;j<13;j++){
        const t=(j+.52)/13,[x,y,z]=arch(t)
        const width=(.029-.013*t)*(.96+.09*Math.cos(3*j))
        const len=(lower?.077:.093)*(.57+.53*Math.sin(t*1.93))*(1+.12*Math.cos(4*j))
        const a=t*Math.PI*.5
        const draw=([progress,r])=>{
          const dx=power(Math.cos(progress*TAU),.82)*r*width
          const out=.45*width*Math.sin(progress*TAU)*r
          return [dx,out]
        }
        const blade=(m)=>{
          const tip=loc(x-.011*t,y+dir*len,z-.018)
          const start=loc(x,y-dir*.017,z)
          let prev
          for(const [v,r] of [[0,.87],[.18,1],[.53,.57],[.84,.21]]){
            const center=along(start,tip,v)
            const strip=[]
            for(let n=0;n<6;n++){
              const [dx,out]=draw([n/6,r])
              strip.push(m.vertex([center[0]+k*(out*Math.cos(a)-dx*Math.sin(a)),
                center[1],center[2]+dx*Math.cos(a)+out*Math.sin(a)+.011*v*(1-v)],id))
            }
            if(k*dir<0)strip.reverse()
            if(prev)for(let n=0;n<6;n++){
              const next=(n+1)%6
              m.tri(prev[n],prev[next],strip[n]);m.tri(prev[next],strip[next],strip[n])
            }
            else for(let n=1;n<5;n++)m.tri(strip[0],strip[n+1],strip[n])
            prev=strip
          }
          const end=m.vertex(tip,id)
          for(let n=0;n<6;n++)m.tri(prev[n],prev[(n+1)%6],end)
        }
        blade(teeth);blade(bones)
      }
    }
  }
}

function sail(kit,rows,map,bind,reverse=false,caudal=false){
  const section=profile(rows),lo=rows[0][0],hi=rows.at(-1)[0]
  const at=(t,u,r=0)=>{
    const v=lerp(lo,hi,t),[,front,back,width,offset=0]=section(v)
    return map(v,lerp(front,back,u),offset+r*width)
  }
  const weight=t=>bind(lerp(lo,hi,t))
  loft(kit.skin,caudal?51:28,18,(t,q)=>{
    const edge=.5+.5*Math.sin(q)
    const r=Math.cos(q)*(1.48-edge)
    return [at(t,edge,r),weight(t),[.43+.37*edge,0,-.11-.5*smooth(.84,.982,t)-.21*smooth(.83,1,edge)]]
  },!reverse)
  const lead=[]
  for(let i=0;i<=18;i++){
    const t=i/18
    lead.push([...at(t,.233),.018*(.24+.76*Math.sin(Math.PI*t)**.5)])
  }
  kit.bones.tube(lead,i=>weight(i/18),null,7)
  const rays=caudal?22:13
  for(let i=1;i<rays;i++){
    const t=i/rays,path=[],ids=[]
    for(let j=0;j<=4;j++){
      const u=j*.25,t0=lerp(caudal?.39:0,t,.71+.29*u)
      path.push([...at(t0,.22+.69*u),(.009-.005*u)*(.6+.4*Math.sin(Math.PI*t))])
      ids.push(weight(t0))
    }
    kit.bones.tube(path,i=>ids[i],null,5)
  }
}
function fins(l,kit){
  const {points:p,w:{girth:g,span:s,fin:f,crest:c,tailScale:t}}=l
  const root=p.caudal
  sail(kit,[[-.521,-.367,-.367,0],[-.442,-.244,-.333,.013],[-.326,-.128,-.27,.021],
    [-.212,-.026,-.221,.028],[-.093,.044,-.177,.041],[0,.106,-.19,.063],
    [.115,.055,-.226,.048],[.235,-.023,-.273,.039],[.402,-.113,-.34,.029],
    [.596,-.252,-.469,.02],[.716,-.371,-.529,.012],[.839,-.558,-.558,0]],
    (y,z,x)=>[x*t,root[1]+y*t,root[2]+z*t],()=>'caudal',true,true)
  const back=p.dorsal
  sail(kit,[[-.067,.233,-.317,.047],[.024,.26,-.332,.081],[.108,.201,-.26,.063],
    [.23,.13,-.198,.053],[.392,.043,-.202,.036],[.548,-.078,-.252,.023],
    [.657,-.208,-.289,.014],[.737,-.339,-.339,0]],
    (y,z,x)=>[x*Math.sqrt(g),back[1]+c*y,back[2]+z*s],
    y=>bridge('dorsal','dorsalTip',smooth(.24,.48,y)),true)
  for(const k of [1,-1]){
    const height=k>0?.121:.091
    sail(kit,[[-.042,.085,-.18,.014],[.037,.094,-.158,.026],[.116,.014,-.111,.018],[.187,-.127,-.127,0]],
      (y,z,x)=>[x,p.body[1]+k*(g*height+y),s*(z-(k>0?.868:.975))],()=>'tail1',k===1)
  }
  for(const side of ['L','R']){
    const k=side==='L'?1:-1,base='pecFin'+side,tip='pecTip'+side,vent='ventFin'+side
    const a=p[base],b=p[vent]
    sail(kit,[[-.122,.213,-.269,.024,.016],[.012,.211,-.243,.068,0],[.174,.111,-.349,.056,-.045],
      [.392,-.043,-.524,.041,-.104],[.562,-.215,-.677,.033,-.169],[.76,-.491,-.759,.02,-.201],
      [.92,-.782,-.782,0,-.167]],(x,z,r)=>[a[0]+x*k*f,a[1]+r*f,a[2]+z*f],
      x=>bridge(base,tip,smooth(.241,.589,x)),k<0)
    sail(kit,[[-.067,.118,-.134,.011,0],[.036,.109,-.166,.032,-.044],
      [.138,.009,-.205,.023,-.094],[.253,-.233,-.233,0,-.112]],
      (x,z,r)=>[b[0]+k*x*f,b[1]+r*f,b[2]+z*f],()=>vent,k<0)
    rod(kit.bones,p.chest,a,.034,'chest')
    rod(kit.bones,p.tail0,b,.023,'tail0')
  }
  rod(kit.bones,p.body,back,.026,'body')
  rod(kit.bones,p.tail1,[0,p.body[1]+.14*g,-.868*s],.016,'tail1')
  rod(kit.bones,p.tail1,[0,p.body[1]-.12*g,-.975*s],.016,'tail1')
}
function sculpt(l,kit){
  flank(l,kit)
  fins(l,kit)
}

Object.assign(exports, { jaws, sail, sculpt })
}
__m['fusion-human.js'] = exports => {
const tau=2*Math.PI
const add=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z]
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const shade=(c,f)=>c.map(x=>Math.min(1,f*x))
const bind=(a,b,t)=>t<=0?a:t>=1?b:{[a]:1-t,[b]:t}
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const bell=x=>Math.exp(-x*x)
const gold=[.76,.375,.094], light=[1,.75,.32], brass=[.29,.097,.027]
const ink=[.015,.007,.02], skin=[.76,.407,.28], shadow=[.42,.149,.083]
const iron=[.025,.044,.071], steel=[.105,.17,.215]
function palette(l) {
  return l.w.enamel==='jade'
    ? {gem:[.062,.96,.82],enamel:[.018,.235,.269],hair:[.033,.064,.13],gloss:[.094,.318,.412]}
    : {gem:[.98,.085,.024],enamel:[.27,.029,.065],hair:[.043,.015,.056],gloss:[.236,.041,.097]}
}
function join(mesh,a,b) {
  for(let i=0;i<a.length;i++) {
    const j=(i+1)%a.length
    mesh.tri(a[i],b[i],a[j]);mesh.tri(a[j],b[i],b[j])
  }
}
function ring(mesh,rows,n,vertex) {
  let prev
  for(let j=0;j<rows;j++) {
    const row=Array.from({length:n},(_,i)=>vertex(j,i*tau/n))
    if(prev)join(mesh,prev,row)
    prev=row
  }
  return prev
}
function jewel(mesh,center,x,y,z,id,col) {
  const p=(dx,dy,dz)=>add(center,dx*x,dy*y,dz*z)
  const tip=mesh.vertex(p(-.1,.14,1),id,shade(col,1.6))
  const back=mesh.vertex(p(0,0,-.4),id,col)
  const g=[]
  for(let i=0;i<8;i++){
    const a=tau*i/8
    g.push(mesh.vertex(p(Math.cos(a),Math.sin(a),0),id,shade(col,i===2?1.8:i%2?.68:.35)))
  }
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    mesh.tri(tip,g[i],g[j]); mesh.tri(back,g[j],g[i])
  }
}
function trunk(l,kit,colors) {
  const {girth:g,span:s,clavicle=1,back=0,ribs=0}=l.w,{paint,bones}=kit
  const width=y=>1+.68*(clavicle-1)*smooth(.366,.51,y)*smooth(.618,.55,y)
    +.014*ribs*smooth(.17,.38,y)*smooth(.592,.449,y)
  const pt=(x,y,z)=>[g*x*width(y),s*y,g*z], weight=y=>bind('body','chest',smooth(.19,.408,y))
  const waist=l.waist=[]
  const base=[
    [0,.146,.109],[.027,.147,.11],[.073,.139,.101],[.139,.119,.089],
    [.186,.118,.088],[.247,.127,.093],[.293,.142,.097],[.344,.158,.113],
    [.414,.177,.135],[.48,.184,.113],[.526,.192,.096],[.554,.19,.084],
    [.584,.123,.072],[.602,.076,.064],[.618,.061,.056]
  ]
  ring(kit.skin,base.length,32,(j,a)=>{
    const [y,x,z]=base[j]
    const id=kit.skin.vertex(pt(x*Math.cos(a),y,z*Math.sin(a)),j?weight(y):'body',[.52,0,-.34])
    if(!j)waist.push(id)
    return id
  })
  const neck=[[.54,.075,-.008],[.586,.067,-.012],[.633,.055,-.008],[.685,.052,.004],[.738,.057,.018],[.754,.053,.018]]
  const neckBind=y=>bind('chest','neck',smooth(.566,.644,y))
  if(l.w.face==='human')for(const m of [kit.skin,paint]){
    m.tube(neck.map(([y,r,z])=>[...pt(0,y,z),g*r*(m===paint?1.012:.96)]),
      i=>neckBind(neck[i][0]),m===paint?i=>shade(skin,i<4?.87:.72):[.18,0,.3],20)
  }
  const shell=[
    [-.015,.15,.114,0,brass],[.001,.16,.12,0,gold],[.015,.161,.121,0,light],
    [.022,.159,.12,0,brass],[.055,.15,.115,0,iron],[.073,.148,.112,0,gold],
    [.083,.148,.112,0,light],[.094,.142,.109,0,iron],[.153,.126,.097,0,steel],
    [.184,.128,.096,0,iron],[.225,.133,.101,.018,iron],[.274,.147,.112,.026,steel],
    [.323,.165,.124,.039,iron],[.367,.179,.139,.041,colors.enamel],[.425,.188,.155,.025,colors.enamel],
    [.474,.192,.135,.018,colors.enamel],[.523,.197,.115,.016,iron],
    [.554,.19,.098,.024,steel],[.584,.146,.088,.024,iron],
    [.603,.091,.076,0,brass],[.612,.092,.077,0,gold],[.621,.09,.075,0,light],
    [.634,.075,.065,0,iron],[.641,.075,.064,0,gold],[.644,.051,.048,0,brass]
  ]
  const on=([y,x,z,d],a,gap=0)=>{
    const sin=Math.sin(a),cos=Math.cos(a),front=Math.max(0,sin)
    const ridge=(.014*bell(cos/.105)+.014*bell((Math.abs(cos)-.44)/.28))*front*d/.04
    return pt((x+gap)*cos,y-d*front**4,(z+gap)*sin+ridge-.009*smooth(.5,.6,y))
  }
  ring(paint,shell.length,48,(j,a)=>{
    const row=shell[j], [y,,,,color]=row
    return paint.vertex(on(row,a),weight(y),shade(color,.72+.22*Math.abs(Math.cos(4*a))+.2*Math.sin(a)))
  })
  for(const j of [10,11,12,13,15,16,18]){
    const row=shell[j]
    const path=[]
    for(let i=0;i<=36;i++){
      const a=tau*i/36
      path.push([...on(row,a,.002),g*(j===13||j===16?.0063:.0037)])
    }
    paint.tube(path,weight(row[0]),j===13||j===16?gold:brass,6)
  }
  for(const k of [-1,1]){
    for(const [offset,color] of [[.083,gold],[.19,brass]]){
      const path=shell.slice(4,19).map((row,i)=>{
        const angle=Math.PI/2+k*(offset+.47*Math.sin(i*.42)**2)
        return [...on(row,angle,.005),g*(i<8?.0046:.0065)]
      })
      paint.tube(path,i=>weight(shell[4+i][0]),color,6)
    }
    const trim=[[.0,.372,.174],[.056,.408,.172],[.108,.472,.138],[.145,.526,.09],[.181,.561,.062]]
    paint.tube(trim.map(([x,y,z],i)=>[...pt(k*x,y,z),[.007,.013,.015,.011,.004][i]*g]),'chest',gold,8)
  }
  for(const [y,z,w,id] of [[.042,.122,.038,'body'],[.416,.176,.033,'chest'],[.558,.11,.019,'chest']]){
    paint.ball(pt(0,y,z-.013),[w*.64*g,w*s,.017*g],id,brass,10,5)
    jewel(paint,pt(0,y,z),w*1.37*g,w*1.85*s,w*.47*g,id,gold)
    jewel(paint,pt(0,y,z+w*.21),w*g,w*1.43*s,w*.53*g,id,colors.gem)
  }
  for(let j=0;j<17+back;j++){
    const low=j<8+back, pitch=low?8/(8+back):1
    const y=.019+.042*(low?(j+.5)*pitch-.5:j-back), r=y<.55?.031:.018, z=-.046*Math.sin(5*y)+.013*y
    const id=y<.57?weight(y):neckBind(y)
    bones.tube([[...pt(0,y-.021*pitch,z),r*g],[...pt(0,y-.012*pitch,z),r*g],
      [...pt(0,y,z),r*g*.81],[...pt(0,y+.017*pitch,z),r*g],[...pt(0,y+.021*pitch,z),r*g*.81]],id,null,8)
    bones.tube([[...pt(0,y,z-r*.4),r*.59*g],[...pt(0,y,z-r*1.22),r*.45*g],
      [...pt(0,y-.014*pitch,z-r*2),r*.14*g]],id,null,6)
    for(const k of [-1,1])bones.tube([[...pt(0,y,z),r*.32*g],[...pt(k*r*1.67,y+.006*pitch,z-r*.69),r*.23*g]],id,null,6)
  }
  const pairs=10+ribs, ribWidth=.0072*g*9/(pairs-1)
  for(let i=0;i<pairs;i++){
    const row=i*9/(pairs-1), y=.525-row*.026, r=.151-.041*((row-4)/6)**2
    for(const k of [-1,1]){
      const arc=[]
      for(let j=0;j<=10;j++){
        const a=Math.PI*j/10
        arc.push([...pt(k*r*Math.sin(a),y-.033*j/10,-.078*Math.cos(a)),ribWidth])
      }
      bones.tube(arc,weight(y),null,6)
    }
  }
  bones.tube([[...pt(0,.306,.08),.01],[...pt(0,.47,.084),.018],[...pt(0,.54,.066),.025]],'chest',null,7)
}

function arm(l,{paint,bones,skin:veil},side,colors){
  const p=l.points,k=side==='L'?1:-1
  const {girth:g,reach:r}=l.w, size=Math.sqrt(g*r)
  const a='shoulder'+side,b='elbow'+side,c='wrist'+side,d='fingers'+side
  const A=p[a],B=p[b],C=p[c],D=p[d]
  const line=(m,start,end,rows,id,color,n=12)=>{
    m.tube(rows.map(([t,w,h=w])=>[...mix(start,end,t),w*size,h*size]),id,color,n)
  }
  const top=[[0,.058],[.14,.061],[.38,.05],[.59,.049],[.81,.038],[1,.036]]
  const low=[[0,.035],[.17,.046],[.29,.045],[.49,.038],[.84,.026],[1,.024]]
  const upper=i=>bind(a,b,smooth(.8,1.17,top[i][0]))
  const lower=i=>bind(a,b,smooth(-.18,.17,low[i][0]))
  for(const m of [paint,veil]){
    const shell=m===veil?([t,w])=>[t,.97*w]:row=>row
    const dye=m===veil?[.2,0,.1]:skin
    line(m,A,B,top.map(shell),upper,dye,14)
    line(m,B,C,low.map(shell),lower,dye,14)
  }
  paint.ball(B,[.036*size,.036*size,.036*size],bind(a,b,.5),skin)
  paint.ball(A,[.087*size,.077*size,.086*size],a,iron,18,10)
  for(let i=0;i<3;i++){
    const t=.25-i*.131,w=.076+i*.007
    line(paint,A,B,[[t-.19,w*.75],[t-.112,w],[t,w*1.1],[t+.022,w*1.11],[t+.036,w]],
      a,j=>[iron,colors.enamel,steel,gold,brass][j],16)
  }
  for(let j=0;j<3;j++){
    const tip=add(A,k*(.106-.014*j)*size,(.116-.014*j)*size,(.026-.049*j)*size)
    const start=add(A,.034*k*size,.03*size,(.022-.042*j)*size)
    line(paint,start,tip,[[0,.03],[.34,.025],[.85,.008],[1,0]],a,i=>[iron,brass,gold,light][i],8)
  }
  const badge=add(A,0,.005*size,.099*size)
  jewel(paint,badge,.029*size,.041*size,.012*size,a,gold)
  jewel(paint,add(badge,0,0,.007*size),.018*size,.029*size,.012*size,a,colors.gem)
  line(paint,A,B,[[.38,.051],[.39,.057],[.42,.057],[.45,.053],[.46,.049]],a,
    i=>[brass,gold,light,gold,brass][i])
  line(paint,B,C,[[.035,.033],[.096,.057],[.12,.059],[.16,.058],[.27,.053],[.5,.045],
    [.76,.035],[.81,.036],[.89,.033],[.93,.027]],b,
    i=>[iron,gold,light,brass,colors.enamel,steel,iron,gold,light,brass][i],14)
  const rib=[[.18,.055],[.42,.048],[.73,.035],[.9,.03]]
  paint.tube(rib.map(([t,h],i)=>[...add(mix(B,C,t),0,0,h*size*.91),[.004,.01,.008,.004][i]*size]),
    b,gold,7)
  line(paint,B,C,[[.92,.025],[.945,.029],[.98,.029],[1,.024]],b,i=>i===1?colors.gem:gold)
  const clavicle=l.w.clavicle??1
  if(clavicle!==1){
    const seat=[k*.104*g,A[1]-.012,-.006*g]
    for(const m of [paint,veil])m.tube([0,.39,.78,1].map((t,i)=>
      [...mix(seat,A,t),size*[.054,.059,.055,.049][i]]),
      i=>bind('chest',a,[0,0,.19,.53][i]),m===paint?iron:[.23,0,-.14],14)
  }
  bones.tube([[k*.008,A[1],.05,.013],[k*.124*g*clavicle,A[1]+.016,.037,.01],[...A,.017]],'chest',null,8)
  bones.tube([[k*.108*g*clavicle,A[1]-.127,-.063,.005],
    [k*.12*g*clavicle,A[1]-.042,-.063,.044,.011],[k*.15*g*clavicle,A[1],-.031,.036,.014]],'chest',null,8)
  line(bones,A,B,[[0,.024],[.14,.015],[.79,.012],[.96,.022],[1,.015]],a,null,8)
  for(const sign of [-1,1])line(bones,add(B,sign*.01*size,0,0),add(C,sign*.009*size,0,0),
    [[0,.011],[.32,.008],[.81,.006],[1,.009]],b,null,7)
  const hand=(x,y,z)=>add(C,k*(.94*x+.325*y-.103*z)*size,(.342*x-.895*y+.285*z)*size,(.303*y+.951*z)*size)
  const f=(x,y,z)=>add(D,k*(.94*x+.325*y-.103*z)*size,(.342*x-.895*y+.285*z)*size,(.303*y+.951*z)*size)
  paint.ball(C,[.026*size,.025*size,.025*size],bind(b,c,.5),skin)
  line(paint,C,D,[[-.05,.019,.014],[.24,.032,.018],[.63,.042,.016],[.91,.043,.014],[1.06,.035,.011]],
    i=>i===4?bind(c,d,.38):c,skin)
  line(veil,C,D,[[-.01,.017,.012],[.24,.028,.014],[.63,.037,.013],[.98,.033,.009]],c,[.14,0,.24])
  line(bones,C,D,[[0,.014],[.26,.018],[.38,.013]],c,null,8)
  for(let i=0;i<4;i++){
    const x=.03-.019*i, len=[.079,.089,.083,.066][i], curl=[.016,.019,.024,.028][i]
    const path=[[0,.01],[.42,.009],[.7,.008],[.94,.006],[1,0]].map(([u,w])=>
      [...f(x*(1+.42*u),len*u,curl*u*u),w*size])
    paint.tube(path,j=>j?d:bind(c,d,.58),skin,8)
    veil.tube(path.map(([x,y,z,r])=>[x,y,z,.77*r]),j=>j?d:bind(c,d,.58),[.18,0,.12],6)
    bones.tube(path.map(([x,y,z,r])=>[x,y,z,.47*r]),d,null,6)
    bones.tube([[...hand(x*.4,.022,0),.005*size],[...f(x,0,0),.004*size]],c,null,6)
  }
  const thumb=[[.017,.027,.004,.013],[.035,.048,.014,.016],[.051,.066,.022,.012],
    [.061,.094,.033,.009],[.061,.1,.034,0]].map(([x,y,z,w])=>[...hand(x,y,z),w*size])
  paint.tube(thumb,c,skin,9)
  veil.tube(thumb.map(([x,y,z,r])=>[x,y,z,r*.82]),c,[.18,0,.12],6)
  bones.tube(thumb.map(([x,y,z,r])=>[x,y,z,r*.48]),c,null,6)
}

function portrait(l,kit,dye){
  const {paint,bones,eyes}=kit,{headScale:h}=l.w, at=(x,y,z)=>add(l.points.head,x*h,y*h,z*h)
  const H='head',J='jaw'
  const ball=(m,p,r,color,id=H,n=12)=>m.ball(at(...p),r.map(v=>h*v),id,color,n,8)
  const line=(m,rows,color,id=H,n=9)=>m.tube(rows.map(([x,y,z,r,b=r])=>[...at(x,y,z),h*r,h*b]),id,color,n)
  const profile=[
    [-.046,.009,.089,.072],[-.04,.027,.099,.031],[-.028,.047,.103,-.011],[-.01,.063,.106,-.04],
    [.011,.073,.107,-.061],[.036,.084,.108,-.088],[.059,.092,.106,-.098],
    [.08,.094,.102,-.106],[.102,.097,.107,-.11],[.128,.098,.108,-.108],
    [.161,.094,.098,-.094],[.191,.078,.078,-.076],[.211,.053,.055,-.05],[.222,.008,.008,-.012]
  ]
  function section(y) {
    y=Math.min(profile.at(-1)[0],Math.max(profile[0][0],y))
    const i=Math.max(1,profile.findIndex(p=>p[0]>=y)),a=profile[i-1],b=profile[i]
    return mix(a,b,(y-a[0])/(b[0]-a[0]))
  }
  const face=(x,y)=>{
    const [,r,front,back]=section(y),a=Math.abs(x)
    const curve=Math.sqrt(Math.max(0,1-(x/r)**2))
    const bridge=.025*bell(x/.012)*bell((y-.05)/.037)
    const nose=.009*bell(x/.016)*bell((y-.034)/.01)
    const cheeks=.007*bell((a-.053)/.031)*bell((y-.049)/.02)
    const eyes=.004*bell((a-.04)/.024)*bell((y-.082)/.014)
    const mouth=.006*bell(x/.028)*bell(y/.008)
    return (front+back)/2+curve*(.5*(front-back)+bridge+nose+cheeks-eyes-mouth)
  }
  const headBind=y=>bind(H,J,smooth(.01,-.01,y))
  const surface=(j,a)=> {
    const y=profile[0][0]+(.222-profile[0][0])*j/44
    const [,r,front,back]=section(y),x=r*Math.cos(a),v=Math.sin(a)
    const z=v>0?face(x,y):(front+back)/2+v*(front-back)/2
    const blush=bell((Math.abs(x)-.051)/.022)*bell((y-.04)/.022)*Math.max(0,v)
    return paint.vertex(at(x,y,z),headBind(y),mix(skin,[.82,.232,.189],.57*blush))
  }
  ring(kit.skin,23,26,(j,a)=>{
    const y=-.046+.268*j/22
    const [,r,front,back]=section(y),x=r*Math.cos(a),v=Math.sin(a),mid=(front+back)/2
    const z=v>0?face(x,y):mid+v*(front-back)/2
    return kit.skin.vertex(at(.929*x,y,mid+.911*(z-mid)),headBind(y),[.14,0,.1])
  })
  const first=paint.P.length/3
  ring(paint,45,52,surface)
  const chin=paint.vertex(at(0,-.0465,.08),J,skin)
  for(let i=0;i<52;i++)paint.tri(chin,first+i,first+(i+1)%52)
  ball(bones,[0,.127,-.005],[.087,.088,.096],null,H,15)
  ball(bones,[0,.054,.045],[.066,.045,.052],null)
  ball(bones,[0,.035,.093],[.01,.036,.009],null)
  line(bones,[[0,.103,-.026,.051],[0,.034,-.009,.037],[0,.011,-.004,.027]],null)
  const lipWeight=(u,v)=>bind(H,J,.5+(v-.5)*(1-u*u))
  const lipPoint=(u,v,depth)=>{
    const x=.027*u, y=.002+(1-u*u)*(.001-.004*v)
    return at(x,y,face(x,y)+depth)
  }
  let last
  const topLip=[],lowerLip=[]
  for(let i=0;i<=24;i++){
    const u=(i-12)/12*.997, end=1-u*u, x=u*.027
    const top=.002+end*(.004+.002*bell((Math.abs(u)-.3)/.24)),bot=.002-.005*end
    topLip.push([...at(x,top,face(x,top)+.004),h*(.00061+.0024*end)])
    lowerLip.push([...at(x,bot,face(x,bot)+.004),h*(.0005+.0037*end)])
    const next=[0,.16,.68,1].map((v,j)=>paint.vertex(lipPoint(u,v,.0043),lipWeight(u,v),
      j===1&&Math.abs(u)<.72?[.205,.101,.103]:[.042,.004,.011]))
    if(last)for(let j=0;j<3;j++){
      paint.tri(last[j],last[j+1],next[j]);paint.tri(next[j],last[j+1],next[j+1])
    }
    last=next
  }
  paint.tube(topLip,i=>lipWeight((i-12)/12,0),[.41,.047,.065],8)
  paint.tube(lowerLip,i=>lipWeight((i-12)/12,1),[.66,.109,.119],8)
  for(const k of [-1,1]){
    const side=rows=>rows.map(([x,...rest])=>[k*x,...rest])
    line(bones,side([[.066,.047,.016,.012],[.059,-.018,.037,.013],[.032,-.03,.071,.012],[0,-.028,.086,.012]]),null,J)
    line(bones,side([[.016,.056,.087,.01],[.043,.044,.085,.01],[.074,.055,.055,.011],
      [.064,.099,.067,.009],[.034,.11,.083,.01],[.015,.095,.09,.009]]),null)
    const marker=(rows,color,id=H)=>line(paint,rows.map(([x,y,r,z=.003])=>[k*x,y,face(x,y)+z,r]),color,id,7)
    const rim=(u,v)=>{
      const x=.038+.023*u,y=.077+.005*u+v*(1-u*u)*.011
      return [k*x,y,face(x,y)+.002+.006*(1-u*u)*(1-v*v)]
    }
    for(let i=0;i<8;i++){
      const v0=-1+i/4,v1=v0+.25
      const strip=[]
      for(let j=0;j<=16;j++){
        const u=(j-8)/8*.999
        strip.push(...[v0,v1].map(v=>paint.vertex(at(...rim(u,v)),H,mix([.94,.85,.75],[.54,.348,.266],v*v*.5))))
        if(j){
          const a=strip[j*2-2],b=strip[j*2-1],c=strip[j*2],d=strip[j*2+1]
          if(k>0){paint.tri(a,c,b);paint.tri(c,d,b)}
          else {paint.tri(a,b,c);paint.tri(c,b,d)}
        }
      }
    }
    const iris=(u,v)=>{
      const [x,y,z]=rim(.415*u-.07,.815*v)
      return at(x,y,z+.001+.0016*(1-u*u-v*v))
    }
    kit.eyeList.push({at:iris(0,0),look:[.17*k,0,.985],r:.014*h})
    let old
    const middle=eyes.vertex(iris(0,0),H,[0,0,1,1.08])
    for(let i=1;i<=5;i++){
      const row=[]
      for(let j=0;j<22;j++){
        const u=Math.cos(j*tau/22)*i/5,v=Math.sin(j*tau/22)*i/5
        row.push(eyes.vertex(iris(k*u,v),H,[.77*u,.77*v,1,1.08]))
      }
      if(old)join(eyes,old,row)
      else for(let j=0;j<22;j++)eyes.tri(middle,row[j],row[(j+1)%22])
      old=row
    }
    const top=[], bottom=[]
    for(let i=0;i<=12;i++){
      const u=i/6-1
      top.push([...rim(u,1),.0018+.0013*u])
      bottom.push([...rim(u,-1),.00075+.00051*u])
    }
    top.push([.069*k,.089,face(.069,.089)+.003,0])
    line(paint,top,ink,H,7)
    line(paint,bottom,shadow,H,6)
    marker([[.014,.096,.0005],[.021,.099,.0034],[.046,.108,.004],[.058,.109,.0031],[.072,.101,.0004]],ink)
    marker([[.004,.03,.0005],[.009,.029,.0017],[.014,.032,.0006]],shadow)
    line(paint,side([[.081,.044,-.003,.015],[.094,.055,0,.018],[.111,.071,-.009,.014],
      [.126,.095,-.031,.01],[.141,.123,-.053,0]]),skin)
    line(paint,side([[.096,.057,.014,.006],[.115,.076,-.002,.005],[.133,.108,-.037,0]]),shadow)
    ball(paint,[.101*k,.043,.012],[.009,.011,.009],gold)
    line(paint,side([[.101,.044,.012,.0025],[.11,.016,.024,.002]]),light)
    jewel(paint,at(.11*k,0,.024),.009*h,.02*h,.01*h,H,dye.gem)
  }
  coiffure(l,paint,dye,at,line)
}

function coiffure(l,m,dye,at,line) {
  const h=l.w.headScale, head='head'
  const {hair,gloss,gem}=dye
  ring(m,21,56,(i,a)=>{
    const b=i/20, front=Math.sin(a), q=.5+.5*front
    const u=(1.75-.56*smooth(.25,.79,q)+.73*(1-q))*(1-.986*b)
    const ridge=.004*Math.cos(a*12+b*2)
    const p=at((.118+ridge)*Math.cos(a)*Math.sin(u),.109+.137*Math.cos(u),
      (.135+ridge)*front*Math.sin(u)-.009)
    return m.vertex(p,head,mix(hair,gloss,.2+.2*Math.sin(a*14+b*3)))
  })
  const shorter=l.standalone||l.w.wings!=='none'
  for(const k of [-1,1]){
    const side=rows=>rows.map(([x,...rest])=>[k*x,...rest])
    for(let j=0;j<6;j++){
      const t=j/5,y=shorter?-.12-.07*t:-.27-.16*t
      const path=side([
        [.043*t,.211,-.053,.024],[.047+.043*t,.148,-.069,.041],
        [.053+.043*t,.084,-.106+.038*t,.047],[.049+.055*t,.019,-.131+.035*t,.046],
        [.041+.08*t,-.084,-.151+.035*t,.038],
        [.029+.097*t,y*.73,-.185+.021*t,.031],
        [.04+.09*t,y*.92,-.227+.028*t,.018],
        [.061+.09*t,y,-.222+.031*t,0]
      ])
      line(m,path,mix(hair,gloss,.042+.072*(j%3)),head,9)
    }
    const curl=side([[.016,.215,.043,.025],[.073,.163,.085,.024],[.09,.107,.06,.019],
      [.094,.057,.046,.018],[.087,.012,.058,.014],[.078,-.032,.082,.013],
      [.09,-.072,.092,.009],[.105,-.096,.079,.005],[.103,-.112,.065,0]])
    line(m,curl,mix(hair,gloss,.32),head,12)
    line(m,curl.map(([x,y,z,r])=>[x,y,z+r*.94,r*.109]),gloss,head,6)
    for(let i=0;i<3;i++){
      const t=i*.012
      line(m,side([[.003,.18+t,.092,.016],[.036,.166+t,.111,.019],
        [.073,.138+t,.092,.021],[.095,.109+t,.048,.022],[.113,.073+t,.016,.012],
        [.129,.034+t,-.043,0]]),mix(hair,gloss,.14+.18*i),head,10)
    }
    line(m,side([[0,.132,.117,.004],[.048,.151,.134,.008],[.085,.145,.11,.009],
      [.111,.124,.053,.008],[.12,.108,-.006,.005]]),gold,head)
    for(let i=0;i<3;i++){
      const j=i*.023
      line(m,side([[.093,.121,.084,.011],[.114,.15-j*.45,.045,.017],
        [.132+j,.178-j,.008,.012],[.143+j,.217-j*1.5,-.036-j,.002]]),
        n=>[brass,gold,light,gold][n],head,7)
    }
  }
  jewel(m,at(0,.153,.12),.034*h,.056*h,.018*h,head,gold)
  jewel(m,at(0,.152,.13),.021*h,.036*h,.013*h,head,gem)
}

function portraitHead(l,kit) {
  portrait({...l,standalone:true},kit,palette(l))
}

function sculpt(l,kit) {
  const colors=palette(l)
  trunk(l,kit,colors)
  arm(l,kit,'L',colors)
  arm(l,kit,'R',colors)
  if(l.w.face==='human'){
    portrait(l,kit,colors)
    kit.primaryEyeVertices=kit.eyes.P.length/3
  }
}

Object.assign(exports, { arm, portraitHead, sculpt })
}
__m['fusion-tail.js'] = exports => {
const { Vector3: V } = __req('three')

const circle=2*Math.PI
const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const joint=(a,b,t)=>a===b||t<=0?a:t>=1?b:{[a]:1-t,[b]:t}
const color=(a,b,t)=>blend(a,b,Math.max(0,Math.min(1,t)))
const ochre=[.42,.184,.054],gold=[.82,.52,.18],ebony=[.017,.025,.023]
const blue=[.021,.13,.207],sea=[.055,.44,.52],ice=[.43,.85,.88]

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
    band(paint,frame,.38,count-.65,196,3,(t,x)=>{
      const scallop=.046*Math.cos(27*t*circle)
      return [(sign>0?.566:Math.PI-.566)+scallop+x*.038,Math.abs(x)>.75?ebony:ochre]
    })
  }
  for(let j=0;j<47;j++){
    const u=1.33+.448*j,f=frame(u)
    const r=f.w*.147
    skin.tube([[...f.at(0,-f.h*.84),r],[...f.at(0,-f.h*1.022),r*.93,r*.84],
      [...f.at(0,-f.h*1.09,r*.88),r*.49],[...f.at(0,-f.h*1.106,1.47*r),0]],
      f.bind,[.74,0,-.21],7)
  }
}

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
    const anchor=l.points[base]
    kit.bones.tube([[...l.points.spine1,.022*g],[...anchor,.02*g]],'spine1',null,8)
  }
}

function sculpt(l,kit){
  const snake=l.w.base==='snake',frame=makeFrames(l),count=l.lower.line.length
  hide(l,kit,frame,count,snake)
  skeleton(kit,frame,count,snake)
  if(snake)serpent(kit,frame,count)
  else ocean(l,kit,frame)
}

Object.assign(exports, { sculpt })
}
__m['fusion-wing.js'] = exports => {
const { plan: bird } = __req('bird-plan.js')
const { placeVane } = __req('fusion-wing-plan.js')
const { wing, feather } = __req('bird-mesh.js')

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
  for(let i=0;i<10;i++){
    const t=i/9,root=lerp(a,b,t*.83)
    const end=add(root,s*(.06+.042*t)*k,-.14*k,-(.25+.055*t)*k)
    feather(paint,add(root,0,.04*k,-.023*k),end,.054*k,
      mix('chest',A,Math.min(1,.48+t)),lerp(ochre,ivory,.34+.22*Math.cos(i*2.7)),[0,1,0],null,.065*k)
  }
}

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
  const {frame,span=1,girth=1}=l.w
  const h=frame==='human'?add(a,-a[0]*.52,-.237*span,.02*girth):
    add(a,-a[0]*.46,-.058*girth,-.267*span)
  membrane(paint,rays[4],line(c,b,C,B),0,k,s,[.36,.068,.055])
  membrane(paint,line(b,tips[4],B,C),line(b,h,B,'chest'),.18,k,s,[.29,.044,.039])
  membrane(paint,line(b,h,B,'chest'),line(b,a,B,A),0,k,s,[.17,.038,.047])
}

function sculpt(l,kit){
  if(l.w.wings==='none')return
  for(const s of [1,-1]){
    const ids=segments.map(id=>id+(s>0?'L':'R')),points=ids.map(id=>l.points[id])
    girdle(l,kit,s,ids,points)
    if(l.w.wings==='bat')dragon(l,kit,s,ids,points)
    else plume(l,kit,s,ids,points)
  }
}

Object.assign(exports, { sculpt })
}
__m['fusion-head.js'] = exports => {
const { quadKit } = __req('quad-kit.js')
const { insert, quadHead, sockets } = __req('quad-head.js')
const { animalHead, placedHorns } = __req('animal.js')
const { headSurface, unpackHide } = __req('animal-hide.js')
const { face: eagle, feather } = __req('bird-mesh.js')
const { crown: cobra } = __req('snake-mesh.js')
const { jaws } = __req('fish-mesh.js')
const { portraitHead } = __req('fusion-human.js')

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
  return hinge.map((v,i)=>v-animal.axis[i])
}

function fitHead(l,kit,{s,face,size:h,h:head,j:jaw,origin,yaw,mammal,hinge,radius:R},animals){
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
    const cap=add(origin,...rotate([0,.09*R,.26*R]))
    kit.skin.ball(cap,[.92*R,.85*R,.87*R],head,[.28,0,-.18],15,10)
    kit.bones.ball(cap,[.34*R,.38*R,.39*R],head)
  }
  if(s){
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
    const root=.066*l.w.girth
    const path=[0,.22,.45,.67,.86,1].map((f,i)=>{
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

Object.assign(exports, { fitHead })
}
__m['fusion-fin.js'] = exports => {
const { feather } = __req('bird-mesh.js')

function socket(l){
  const {base,frame,tailScale:t,girth:g}=l.w
  const id=l.tailLine?.at(-1)??l.lower?.line?.at(-1)??'tail2'
  const orient=point=>l.mirrorCoil&&base==='snake'?[-point[0],point[1],point[2]]:point
  const p=orient(l.points[id])
  const tip=l.tailTip?orient(l.tailTip):l.lower?.tip??l.beast.tailTip
  const d=tip.map((v,i)=>v-p[i]),length=Math.hypot(...d)
  const r=Math.hypot(d[0],d[2])
  const u=r>1e-6?[-d[2]/r,0,d[0]/r]:[1,0,0]
  const v=[u[2],0,-u[0]]
  const proportion=frame==='human'?(base==='fish'?1.27:base==='snake'?.88:.77):
    frame==='trike'?(base==='fish'||base==='snake'?1.31:1.12):base==='snake'?1.11:1
  const size=proportion*Math.sqrt(t)*Math.pow(g,.24)
  const depth=Math.min(.11*size,length*.46)
  const origin=tip.map((x,i)=>x-d[i]*depth/length)
  const anchor=f=>origin.map((x,i)=>x+d[i]*f*depth/length)
  const at=(x,y,z)=>tip.map((a,i)=>a+size*(u[i]*x+(i===1?y:0)+v[i]*z))
  return {id,at,size,anchor,u,v}
}

const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const amber=[.92,.54,.17], teal=[.028,.31,.39], ink=[.024,.047,.071], pearl=[.79,.84,.63]

function flukes({paint,bones},{at,size:s,id},preview){
  const rays=10, rows=preview?7:13, cols=preview?20:40
  for(const side of [-1,1]){
    const point=(a,b,face=0)=>{
      const wave=Math.cos(2*Math.PI*b*rays)
      const t=a*(1-.022*(1-wave)*a*a)
      const x=.027*b+t*(.014+.48*b)+.086*b*Math.sin(t*Math.PI)
      const y=.017*b+.35*t*t*(.53+.47*b)+.17*t*b-.039*Math.sin(Math.PI*t)
      const z=.033*b+t*(.245+.42*b**1.7)+.112*b*Math.sin(t*Math.PI)
      const h=.026*(1-t)**2+.002+.012*(1+wave)*Math.sin(t*Math.PI)*.5
      return at(side*x,y+h*face,z)
    }
    let prev
    for(let i=0;i<=rows;i++){
      const a=i/rows,ring=[]
      for(let j=0;j<2*cols;j++){
        const b=1-Math.abs(1-j/cols),ray=(1+Math.cos(2*Math.PI*b*rays))*.5
        const light=.35+.55*a+.10*Math.sin(16*a+3*b)
        const dye=mix(mix(ink,teal,light),b>.91?amber:pearl,.05+ray**3*.38*a+.24*a**8)
        ring.push(paint.vertex(point(a,b,Math.sign(cols-j)*(j===0?0:1)),id,dye))
      }
      const tri=(a,b,c)=>side===1?paint.tri(a,b,c):paint.tri(a,c,b)
      if(prev)for(let j=0;j<ring.length;j++){
        const k=(j+1)%ring.length
        tri(prev[j],prev[k],ring[j]);tri(prev[k],ring[k],ring[j])
      }
      if(!i||i===rows){
        for(let j=0;j<cols;j++){
          const a=ring[j],b=ring[j+1],c=ring[2*cols-j-1],d=ring[(2*cols-j)%ring.length]
          if(c!==b)i?tri(a,b,c):tri(a,c,b)
          if(d!==a)i?tri(a,c,d):tri(a,d,c)
        }
      }
      prev=ring
    }
    for(let j=0;j<=rays;j++){
      const path=[]
      for(let i=0;i<=7;i++)path.push([...point(i/7,j/rays),.009*s*(1-.91*i/7)])
      bones.tube(path,id,null,5)
    }
  }
}

function plumage({paint,bones},{at,size:s,id},preview){
  const layers=preview?2:3
  for(let layer=0;layer<layers;layer++){
    const count=6-layer,k=[1,.64,.41][layer]
    for(let j=-count;j<=count;j++){
      const a=j/count,b=Math.abs(a)
      const p=at(.03*a,.014*layer,-.006)
      const q=at(a*.455*k,(.43-.21*b*b)*k+.08*layer,(.69-.33*b*b)*k)
      const dye=layer===0?mix(ink,teal,.33+.46*b):layer===1?mix(teal,ink,.61):mix(amber,ink,.11+.68*b)
      feather(paint,p,q,.059*s*(1-.14*layer),id,dye,[0,1,0],layer===0?amber:pearl,-.085*k*s,.024*a*k*s)
      if(!layer)bones.tube([[...p,.009*s],[...mix(p,q,.5),.006*s],[...q,.001*s]],id,null,5)
    }
  }
}

function sting({skin,paint,bones},{at,size:s,id,u,v}){
  const path=[[0,0],[.049,.14],[.153,.25],[.297,.318],[.446,.315],[.58,.252],[.666,.132],[.688,-.004]]
    .map(([h,d])=>at(0,h,d))
  skin.tube(path.map((p,i)=>[...p,(.045+.003*i)*s]),id,[.21,0,-.15],12)
  for(let j=1;j<path.length;j++){
    const r=s*(j===7?.107:.065+.003*j),p=path[j-1],q=path[j]
    const nodes=[-.025,.12,.51,.8,.92,1.02].map((f,i)=>[...mix(p,q,f),r*[.56,.77,.95,1,.95,.51][i]])
    skin.tube(nodes,id,i=>[.8,0,i===4?.37:-.25],14)
    bones.tube(nodes.map(([x,y,z,r])=>[x,y,z,r*.44]),id,null,7)
    if(j<7)for(const sign of [-1,1]){
      const base=mix(p,q,.75)
      const tooth=(x,y,z)=>base.map((n,i)=>n+r*(u[i]*x*sign+(i===1?y:0)+v[i]*z))
      paint.tube([[...tooth(.7,0,0),r*.27],[...tooth(1.12,.31,.13),r*.16],[...tooth(1.37,.73,.34),0]],id,ink,7)
    }
  }
  const needle=[[.685,-.033,.07],[.69,-.123,.061],[.661,-.205,.046],[.606,-.273,.034],
    [.54,-.315,.022],[.453,-.326,.012],[.395,-.315,0]].map(([h,d,r])=>[...at(0,h,d),r*s])
  paint.tube(needle,id,i=>mix(ink,amber,(i/6)**2),14)
  bones.tube(needle.map(([x,y,z,r])=>[x,y,z,r*.6]),id,null,7)
}

function addFin(l,kit){
  const {fin}=l.w
  if(!['fish','bird','sting'].includes(fin))return
  const mount=socket(l),{size:s,id,at,anchor}=mount
  const reflect=l.mirrorCoil&&l.w.base==='snake'
  const offsets=reflect?[kit.skin,kit.bones,kit.paint].map(m=>[m,m.P.length,m.F.length]):[]
  const joint=[[...anchor(0),.018*s],[...anchor(.55),.046*s],[...anchor(1),.063*s],
    [...at(0,.012,.048),.052*s],[...at(0,.034,.081),.012*s]]
  kit.skin.tube(joint,id,[.61,0,-.17],14)
  kit.bones.tube(joint.map(([x,y,z,r])=>[x,y,z,.48*r]),id,null,8)
  const make={fish:flukes,bird:plumage,sting}
  make[fin](kit,mount,l.preview)
  for(const [m,start,first] of offsets){
    for(let i=start;i<m.P.length;i+=3)m.P[i]*=-1
    for(let i=first;i<m.F.length;i+=3)[m.F[i+1],m.F[i+2]]=[m.F[i+2],m.F[i+1]]
  }
}

Object.assign(exports, { addFin })
}
__m['fusion-cross.js'] = exports => {
const { quadBody, strut } = __req('quad-body.js')
const { sail } = __req('fish-mesh.js')
const { sculpt: human } = __req('fusion-human.js')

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
function pelvis(l,{skin}){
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
  const first=skin.P.length/3
  skin.tube(path,i=>binds[i],[.42,0,-.03],l.preview?14:24)
  const sides=(skin.P.length/3-first-2)/path.length
  for(let i=0;i<path.length;i++)for(let j=0;j<sides;j++){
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
function crossMesh(l,kit){
  if(l.beast)quadBody({...l.beast,preview:l.preview,layer:l.layer,seed:l.seed},kit)
  else{
    human(l,kit)
    const hips=pelvis(l,kit)
    for(const side of ['L','R'])digitigrade(l,kit,side,hips[side])
  }
  trailing(l,kit)
}

Object.assign(exports, { crossMesh, pelvis })
}
__m['fusion-legs.js'] = exports => {
const T = __req('three')
const { pelvis } = __req('fusion-cross.js')
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const bind=(a,b,t)=>t<=0?a:t>=1?b:{[a]:1-t,[b]:t}
const shade=(s,d)=>s.map(v=>v*d)
const gold=[.62,.297,.076],iron=[.028,.046,.077],hide=[.69,.34,.212]
const coat=[.46,0,-.07]
function stitch(m,a,b){
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length
    m.tri(a[i],a[j],b[i]);m.tri(a[j],b[j],b[i])
  }
}
function humanLegMesh(l,kit){
  const {points:p,w,humanLeg:{unit:u,ground:y}}=l
  const up=w.frame==='human',seam=up?pelvis(l,kit):null
  const {bones,skin,paint}=kit
  const dye=w.enamel==='jade'?[.026,.145,.164]:[.19,.027,.05]
  const bodySuit=up?mix(iron,dye,.23):null
  for(const s of ['L','R']){
    const a='hip'+s,b='knee'+s,c='ankle'+s,d='toes'+s,side=s==='L'?1:-1
    const A=p[a],B=p[b],C=p[c],D=p[d],stride=up?1:1.16
    const point=(pt,x=0,h=0,z=0)=>[pt[0]+side*x*u,pt[1]+h*u,pt[2]+z*u]
    const levels=[
      [.22,.089,.103,-.006],[.32,.085,.093,.002],[.45,.078,.085,.007],
      [.63,.068,.073,.009],[.79,.057,.066,.007],[.91,.051,.056,.003],
      [.98,.049,.055,.004],[1.037,.048,.051,.003],[1.13,.048,.054,-.005],
      [1.25,.054,.065,-.015],[1.37,.053,.064,-.017],[1.51,.047,.056,-.014],
      [1.66,.038,.045,-.009],[1.82,.029,.034,-.005],[1.92,.031,.035,-.005],
      [2,.034,.04,-.002],[2.08,.031,.037,-.007]]
    if(!up)levels.unshift([-.17,.071,.084,-.012],[0,.107,.118,-.021],[.12,.103,.111,-.012])
    const rows=levels.map(([t,x,z,dz])=>{
      const center=t<=1?mix(A,B,t):mix(B,C,t-1)
      const bone=t<.34?bind('body',a,(t+.145)/.47):t<1.2?bind(a,b,(t-.86)/.28):bind(b,c,(t-1.87)/.2)
      return {t,center:point(center,0,0,dz),x:x*u*stride,z:z*u*stride,bone}
    })
    function draw(m,scale,opening){
      let last=opening
      const turn=side===1?-2*Math.PI/3:Math.PI/3
      for(const [i,r] of rows.entries()){
        const loop=[]
        for(let k=0;k<24;k++){
          const angle=turn+k*Math.PI/12
          const x=Math.cos(angle),z=Math.sin(angle),v=r.center
          const muscle=1+.034*Math.cos(angle*3+.7)*Math.sin(r.t*Math.PI)
          loop.push(m.vertex([v[0]+scale*x*r.x*muscle,v[1],v[2]+scale*z*r.z*muscle],r.bone,
            m===skin?coat:shade(bodySuit,1+.19*z+.15*x*side)))
        }
        if(last)stitch(m,last,loop)
        else{
          const center=m.vertex([r.center[0],r.center[1]+(up?.102:.004)*u,r.center[2]],up?'body':r.bone,m===skin?coat:bodySuit)
          for(let j=0;j<24;j++)m.tri(loop[(j+1)%24],loop[j],center)
        }
        last=loop
      }
      const end=m.vertex(rows.at(-1).center,c,m===skin?coat:bodySuit)
      for(let i=0;i<24;i++)m.tri(last[i],last[(i+1)%24],end)
    }
    draw(skin,1,seam?.[s])
    if(up) {
      const opening=seam[s].map(j=>paint.vertex(skin.P.slice(3*j,3*j+3).map((v,k)=>k===1?v:v*1.025),'body',bodySuit))
      draw(paint,1.025,opening)
      if(side===1)paint.tube([[-.012,.156,.116],[-.043,.173,.127],[-.074,.188,.133],[-.103,.199,.133],
        [-.151,.205,.124],[-.163,.207,.124],[-.17,.208,.123]].map(([h,x,z])=>[0,h*w.girth,-.006*w.girth,x*w.girth,z*w.girth]),
        'body',i=>[gold,iron,dye,dye,iron,gold,iron][i],28)
      const band=(pt,h,rx,rz,binder,col)=>paint.tube([[-h,.985],[-.8*h,1],[.72*h,1],[h,.96]].map(([dy,f])=>[...point(pt,0,dy),rx*u*f,rz*u*f]),binder,i=>i===0||i===3?gold:col,18)
      band(rows[3].center,.018,.074,.079,a,iron)
      band(rows[9].center,.021,.058,.072,b,dye)
      band(rows[14].center,.022,.036,.041,b,iron)
      const cap=point(B,0,0,.046)
      paint.ball(cap,[.044*u,.049*u,.022*u],bind(a,b,.5),gold,14)
      paint.ball(point(cap,0,0,.006),[.04*u,.043*u,.021*u],bind(a,b,.5),iron,14)
      paint.ball(point(cap,0,.002,.023),[.015*u,.02*u,.008*u],bind(a,b,.5),dye,10)
    }
    bones.ball(A,[.031,.03,.03].map(x=>x*u),a)
    bones.tube([[...A,.026*u],[...point(mix(A,B,.09),.023),.026*u],[...point(mix(A,B,.46),.009),.014*u],
      [...mix(A,B,.88),.019*u],[...B,.033*u]],a,null,10)
    bones.ball(point(B,0,.004,.041),[.018*u,.022*u,.01*u],bind(a,b,.5))
    for(const k of [-1,1]){
      const r=k>0?.006:.014
      bones.tube([[...point(B,.016*k,-.008),r*1.39*u],[...point(mix(B,C,.15),.013*k),r*u],
        [...point(mix(B,C,.79),.013*k),r*.72*u],[...point(C,.017*k),r*1.22*u]],b,null,8)
    }
    const foot=(z,h,x=0)=>[C[0]+side*(x+.096*z)*u,y+h*u,C[2]+z*u]
    const outline=[[-.064,.039,0,0],[-.055,.041,.024,.025],[-.032,.05,.034,.048],
      [.001,.047,.036,.047],[.027,.047,.035,.044],[.058,.043,.034,.032],
      [.094,.035,.043,.029],[.126,.032,.049,.032],[.147,.028,.048,.028],[.161,.026,.037,.022],[.17,.027,0,0]]
    for(const m of up?[skin,paint]:[skin]){
      const f=m===paint?1.019:1
      m.tube(outline.map(([z,h,rx,ry])=>[...foot(z,h),rx*u*f,ry*u*f]),i=>bind(c,d,i<7?0:(i-7)*.18),m===paint?hide:coat,18)
    }
    bones.ball(foot(-.019,.042),[.023*u,.025*u,.036*u],c)
    for(let i=0;i<5;i++){
      const x=[-.033,-.01,.009,.026,.041][i],r=[.013,.0105,.0093,.0083,.0076][i],end=[.197,.2,.194,.185,.174][i]
      const path=[[.129,.025,.76],[.149,.021,1],[end-.012,.02,.98],[end-.004,.019,.72],[end,.019,0]]
      for(const m of up?[paint,skin,bones]:[skin,bones]){
        const size=r*u*(m===bones?.47:m===paint?1.03:1)
        m.tube(path.map(([z,h,f])=>[...foot(z,h,x*(.88+.12*(z-.129)/.06)),size*f]),j=>j<1?c:d,m===paint?hide:coat,9)
      }
      bones.tube([[...foot(.008,.055,x*.31),.007*u],[...foot(.079,.044,x*.69),.004*u],[...foot(.135,.024,x),.006*u]],c,null,6)
    }
  }
  if(up&&l.tailTip){
    const chain=[p.tail0,p.tail1,p.tail2,l.tailTip]
    const curve=new T.CatmullRomCurve3(chain.map(x=>new T.Vector3(...x)))
    const line=curve.getPoints(18),joints=['body','tail0','tail1','tail2']
    for(const m of [skin,bones])m.tube(line.map((pt,i)=>[...pt.toArray(),(.063-.046*i/18)*u*(m===bones?.38:1)]),
      i=>{const x=Math.min(2.999,i/6+.48),j=Math.floor(x);return bind(joints[j],joints[j+1],x-j)},coat,14)
  }
}

Object.assign(exports, { humanLegMesh })
}
__m['fusion-talons.js'] = exports => {
const { pelvis } = __req('fusion-cross.js')
const { feather } = __req('bird-mesh.js')
const { strut } = __req('quad-body.js')

const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const bind=(a,b,t)=>t<=0?a:t>=1?b:{[a]:1-t,[b]:t}
const umber=[.19,.056,.014],ochre=[.72,.29,.032],ivory=[.89,.69,.32]
const slate=[.029,.046,.075],ink=[.012,.009,.014],highlight=[.36,.27,.18]

function leg(l,{skin,paint,bones},side,seam){
  const {u,ground}=l.raptor,k=side==='L'?1:-1,up=!!seam
  const [a,b,c,d,t]=['hip','knee','ankle','toes','talon'].map(id=>id+side)
  const [A,B,C,D]=[a,b,c,d].map(id=>l.points[id])
  const pt=(p,x,y,z)=>[p[0]+k*x*u,p[1]+y*u,p[2]+z*u]
  const at=(x,y,z)=>[D[0]+k*x*u,ground+y*u,D[2]+z*u]
  let prev=seam
  const levels=[
    [.31,.089,.111,-.02],[.45,.092,.106,-.011],[.64,.086,.092,-.009],
    [.83,.077,.082,-.011],[1,.069,.075,.001],[1.15,.067,.079,-.003],
    [1.35,.061,.076,-.006],[1.58,.055,.064,-.006],[1.78,.038,.047,0],
    [1.92,.035,.045,-.002],[2,.035,.042,-.007],[2.18,.031,.036,0],
    [2.44,.025,.032,0],[2.66,.026,.027,0],[2.87,.033,.037,0],
    [3,.056,.054,.009]
  ]
  if(!up)levels.unshift([-.32,.022,.03,-.014],[-.24,.069,.089,-.017],
    [-.11,.094,.124,-.014],[.08,.105,.132,-.017],[.2,.099,.118,-.022])
  for(const [q,rx,rz,shift] of levels){
    const center=q<1?mix(A,B,q):q<2?mix(B,C,q-1):mix(C,D,q-2)
    const weight=q<.41?bind('body',a,(q+.14)/.53):q<1.33?bind(a,b,(q-.79)/.4):q<2.4?bind(b,c,(q-1.8)/.4):bind(c,d,(q-2.85)/.23)
    const row=[]
    for(let j=0;j<24;j++){
      const angle=Math.PI*(j/12+(k>0?-2/3:1/3))
      const scale=up||q>1.4?1:1.21
      const x=Math.cos(angle),z=Math.sin(angle)
      row.push(skin.vertex(pt(center,k*x*rx*scale,0,z*rz*scale+shift),weight,[.5,0,-.15+.19*z]))
    }
    if(!prev){
      const top=skin.vertex(pt(center,0,.014,0),'body',[.41,0,-.16])
      for(let j=0;j<24;j++)skin.tri(row[(j+1)%24],row[j],top)
    }else for(let j=0;j<24;j++){
      const n=(j+1)%24
      skin.tri(prev[j],prev[n],row[j]);skin.tri(prev[n],row[n],row[j])
    }
    prev=row
  }
  const center=skin.vertex(D,d,[.54,0,.14])
  for(let j=0;j<24;j++)skin.tri(prev[j],prev[(j+1)%24],center)
  strut(bones,l.points.body,A,.027*u,'body')
  strut(bones,A,B,.026*u,a)
  strut(bones,B,C,.018*u,b)
  strut(bones,pt(B,.021,0,0),pt(mix(B,C,.74),.019,0,0),.008*u,b)
  strut(bones,C,D,.015*u,c)
  bones.ball(pt(B,0,.003,.042),[.021*u,.024*u,.01*u],bind(a,b,.5))
  const count=l.preview?7:12
  if(!up)for(let j=0;j<=count;j++){
    const angle=3.6*j/count-1.8,x=Math.cos(angle),z=Math.sin(angle)
    const root=pt(A,.088*x,.037,.098*z-.023)
    const tip=pt(mix(A,B,.51),.161*x,-.013,.169*z-.024)
    feather(paint,root,tip,.045*u,bind('body',a,.74),mix(slate,umber,.48+.28*Math.sin(j*1.8)),
      [k*x,0,z],null,.034*u)
  }
  for(let layer=0;layer<3;layer++){
    const q=[.29,.65,1.16][layer]
    const root=layer===2?mix(B,C,.16):mix(A,B,q)
    const end=layer===0?mix(A,B,.98):mix(B,C,layer===1?.46:.93)
    for(let j=0;j<count;j++){
      const ang=(j+.45*layer)*2*Math.PI/count,x=Math.cos(ang),z=Math.sin(ang)
      if(x<-.57&&up)continue
      const w=(layer===2?.057:.078)*(up?1:1.22)
      const r=pt(root,w*x,.017,w*z-.008)
      const tip=pt(end,w*1.41*x+.01,-.019-.017*Math.sin(j*4),w*1.38*z-.031)
      const wt=layer===0?a:layer===1?bind(a,b,.48):b
      const col=mix(slate,layer===2?ivory:umber,.08+.37*(.5+.5*Math.cos(j*2.165)))
      feather(paint,r,tip,.046*u,wt,col,[k*x,0,z],layer===2?umber:null,.024*u)
    }
  }
  paint.tube([[0,.039],[.22,.036],[.54,.031],[.82,.036],[1,.044]].map(([f,r])=>[...mix(C,D,f),r*u]),
    i=>i===4?bind(c,d,.6):c,umber,13)
  const plates=l.preview?5:9
  for(let j=0;j<plates;j++){
    const f=(j+.6)/plates, r=(.035+.029*(f-.51)**2)*u
    const h=.41/plates
    const nodes=[-.95,-.45,.9,1].map((off,i)=>[...mix(C,D,f+h*off),r*[.9,1,1.04,.98][i]])
    paint.tube(nodes,c,i=>i===3?umber:mix(ochre,ivory,.09+.14*f),10)
  }
  paint.ball(at(.001,.051,.009),[.066*u,.051*u,.079*u],d,ochre,14)
  bones.ball(D,[.036*u,.025*u,.035*u],d)
  for(const j of [-1,0,1,2]){
    const back=j===2,dx=back?-.043:.115*j,dz=back?-.155:j===0?.211:.178
    const f=back?d:t
    const digit=(v,h)=>at(dx*v,h,dz*v)
    const rows=[[0,.052,.033],[.19,.041,.035],[.35,.033,.031],[.48,.032,.026],[.59,.031,.031],
      [.72,.028,.025],[.84,.029,.028],[.96,.037,.028],[1,.042,.022]]
    const weight=q=>back?d:bind(d,t,(q-.27)/.41)
    paint.tube(rows.map(([v,h,r])=>[...digit(v,h),r*u]),i=>weight(rows[i][0]),
      i=>mix(umber,ochre,[.8,.85,.71,.42,.95,.53,.85,.96,.51][i]),11)
    for(let n=0;n<3;n++){
      const v=n/3
      strut(bones,digit(v,n?.035:.052),digit(v+1/3,.036),.012*u,weight(v+.17))
    }
    const dir=Math.hypot(dx,dz)
    const hook=(v,h,r)=>[...digit(1+v/dir,h),r*u]
    const claw=[hook(-.024,.046,.019),hook(-.008,.057,.024),hook(.018,.068,.023),
      hook(.043,.07,.02),hook(.071,.059,.015),hook(.086,.041,.011),
      hook(.091,.019,.006),hook(.087,.001,0)]
    paint.tube(claw,f,i=>mix(ink,highlight,[.32,.23,.18,.29,.39,.58,.86,1][i]),12)
    bones.tube(claw.map(([x,y,z,r])=>[x,y,z,r*.59]),f,null,7)
    paint.tube(claw.slice(1,6).map(([x,y,z,r],i)=>[x,y+r*.99,z,[0,.0021,.0027,.0016,0][i]*u]),f,highlight,5)
  }
}

function talonMesh(l,kit){
  const seam=l.beast?null:pelvis(l,kit)
  for(const side of ['L','R'])leg(l,kit,side,seam?.[side])
  if(!seam)return
  const {skin,bones,paint}=kit,{points:p,w}=l
  const line=[p.tail0,p.tail1,p.tail2,l.tailTip],s=Math.sqrt(w.girth)
  for(const m of [skin,bones])m.tube(line.map((q,i)=>[...q,[.072,.069,.044,.022][i]*s*(m===bones?.34:1)]),
    i=>['body','tail0','tail1','tail2'][i],[.55,0,-.12],13)
  const fan=!w.fin||w.fin==='plain'
  for(let i=-6;i<=6;i++){
    const a=i/6,span=fan?.61:.36
    const start=mix(p.tail0,p.tail1,.45)
    const tip=[a*span*.54,-(.106+.085*a*a)*s,p.tail1[2]-span*(1-.29*a*a)*w.tailScale]
    feather(paint,start,tip,.057*s,f=>f<.18?'tail0':f<.67?'tail1':'tail2',
      mix(slate,umber,.21+.27*Math.abs(a)),[0,1,0],ivory,.052*s)
  }
}

Object.assign(exports, { talonMesh })
}
__m['fusion-arms.js'] = exports => {
const { arm } = __req('fusion-human.js')
const { quadKit } = __req('quad-kit.js')

function appendArms(l,kit){
  const pairs=l.w.limbs==='arms4'?['','2']:['']
  for(const pair of pairs)for(const s of ['L','R']){
    const suffix=pair+s
    const k=s==='L'?1:-1,root='auxRoot'+suffix,bend='auxBend'+suffix,tip='auxTip'+suffix
    const ids=['chest','shoulder'+s,'elbow'+s,'wrist'+s,'fingers'+s]
    const mapped=['chest',root,bend,tip,tip]
    const q=quadKit({ids,preview:l.preview})
    const a=l.points[root],b=l.points[bend],c=l.points[tip]
    const d=[c[0]+k*.04,c[1]-.062,c[2]+.041], z=a[2]
    const size=l.armSize
    const points=Object.fromEntries([l.points.chest,a,b,c,d].map(([x,y,w],i)=>[ids[i],[x,y,w-z]]))
    arm({points,w:{girth:size,reach:size}},q,s,{gem:[.066,.87,.77],enamel:[.053,.143,.181]})
    for(const name of ['paint','skin','bones']){
      const from=q[name],to=kit[name],offset=to.P.length/3
      for(let i=0;i<from.P.length/3;i++){
        const bind={}
        for(let j=i*4;j<i*4+4;j++)if(from.W[j]){
          const bone=mapped[from.J[j]]
          bind[bone]=(bind[bone]??0)+from.W[j]
        }
        to.vertex([from.P[3*i],from.P[3*i+1],from.P[3*i+2]+z],bind,from.extra.slice(3*i,3*i+3))
      }
      for(const index of from.F)to.F.push(offset+index)
    }
    const seat=[a[0]*.49,a[1]-.036,z]
    kit.skin.tube([[...seat,.076*size],[...a,.067*size],[...a.map((v,i)=>v*.67+b[i]*.33),.053*size]],
      i=>i===0?'chest':i===1?{chest:.3,[root]:.7}:root,[.38,0,-.17],14)
  }
}

Object.assign(exports, { appendArms })
}
__m['fusion-horse.js'] = exports => {
const { horseShape } = __req('horse.js')
const { horsePoint } = __req('fusion-horse-plan.js')
const { strut } = __req('quad-body.js')

const templates=[]
const ease=(a,b,x)=>{
  const t=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
const blend=(a,b,t)=>t<=0?a:t>=1?b:{[a]:1-t,[b]:t}
function weight(x,y,z,tail,rigid){
  if(tail){
    if(z> -1.41)return blend('body','tail0',ease(-1.21,-1.36,z))
    if(y>.705)return blend('tail0','tail1',ease(-1.41,-1.507,z))
    return blend('tail1','tail2',ease(.705,.48,y))
  }
  const rear=z<-.55,s=(x<0?'R':'L')+(rear?'':'~1')
  if(y>.96)return 'body'
  if(y>.45){
    const out=rigid?1:ease(.019,.103,Math.abs(x))
    const belt=rear?ease(-.755,-.981,z):ease(-.31,-.13,z)
    const leg=out*belt
    if(y>.694)return blend('hip'+s,'body',1-leg*(1-ease(.694,.874,y)))
    const t=ease(.525,.694,y)
    return {body:1-leg,['knee'+s]:leg*(1-t),['hip'+s]:leg*t}
  }
  if(y>.242)return blend('ankle'+s,'knee'+s,ease(.29,.45,y))
  return blend('toes'+s,'ankle'+s,ease(.086,.19,y))
}

function saddle(l,skin) {
  let prev=l.waist
  for(const [y,rx,rz,z] of [[-.023,.154,.126,-.005],[-.069,.179,.15,-.015],[-.126,.162,.146,-.022],[-.17,.101,.093,-.037]]){
    const row=prev.map((_,j)=>{
      const a=j*Math.PI/16,g=l.w.girth
      return skin.vertex([rx*g*Math.cos(a),y*g,(z+rz*Math.sin(a))*g],'body',[.49,0,-.09])
    })
    for(let i=0;i<32;i++){
      const k=(i+1)%32
      skin.tri(prev[i],prev[k],row[i]);skin.tri(prev[k],row[k],row[i])
    }
    prev=row
  }
  const cap=skin.vertex([0,-.18*l.w.girth,-.035*l.w.girth],'body',[.4,0,-.1])
  for(let i=0;i<32;i++)skin.tri(prev[i],prev[(i+1)%32],cap)
}

function horseMesh(l,kit) {
  const ref=templates[l.preview?1:0]??=horseShape({height:1.16,width:.31,preview:l.preview})
  if(!l.beast)saddle(l,kit.skin)
  for(const key of ['skin','bones']){
    const out=kit[key],mesh=ref[key],offset=out.P.length/3,bone=key==='bones'
    for(let i=0;i<mesh.P.length;i+=3){
      const x=mesh.P[i],y=mesh.P[i+1],z=mesh.P[i+2]
      const bind=bone&&i<ref.frameEnd?'body':weight(x,y,z,i>=mesh.tailStart,bone)
      const top=l.beast?.96:1.018
      const p=horsePoint(l.horse,x,y>top?top+(y-top)*.23:y,z)
      out.vertex(p,bind,bone?null:[mesh.extra[i],mesh.extra[i+1],mesh.extra[i+2]])
    }
    for(const index of mesh.F)out.F.push(offset+index)
  }
  const join=horsePoint(l.horse,0,.916,-.078)
  strut(kit.bones,l.points.body,join,.026,'body')
  strut(kit.bones,l.points.tail1,l.points.tail2,.012,'tail1')
  strut(kit.bones,l.points.tail2,l.tailTip,.009,'tail2')
}

Object.assign(exports, { horseMesh })
}
__m['fusion-fore.js'] = exports => {
const { sculpt: wings } = __req('fusion-wing.js')
const { quadKit } = __req('quad-kit.js')
const { sail } = __req('fish-mesh.js')

function pectorals(l,kit){
  const f=l.foreFit.size
  for(const side of ['L','R']){
    const s=side==='L'?1:-1,base='pecFin'+side,tip='pecTip'+side
    const a=l.points[base],anchor=[a[0]*.46,a[1]+.02,a[2]-.071]
    const rod=[[...anchor,.026*f],[...a,.024*f]]
    kit.bones.tube(rod,'chest',null,8)
    kit.skin.tube([[...anchor,.061*f],[...a,.069*f],[a[0]+s*.09*f,a[1]-.015*f,a[2]-.02*f,.044*f]],
      i=>i===0?'chest':i===1?{chest:.5,[base]:.5}:base,[.35,0,-.09],14)
    sail(kit,[[-.122,.213,-.269,.024,.016],[.012,.211,-.243,.068,0],[.174,.111,-.349,.056,-.045],
      [.392,-.043,-.524,.041,-.104],[.562,-.215,-.677,.033,-.169],[.76,-.491,-.759,.02,-.201],
      [.92,-.782,-.782,0,-.167]],(x,z,r)=>[a[0]+x*s*f,a[1]+r*f,a[2]+z*f],
      x=>{
        const t=Math.max(0,Math.min(1,(x-.241)/.348)),v=t*t*(3-2*t)
        return {[base]:1-v,[tip]:v}
      },s<0)
  }
}

function forewings(l,kit){
  const points={},ids=['chest'],to=[l.ids.indexOf('chest')]
  for(const side of ['L','R']){
    const host=['shoulder','elbow','wrist','fingers']
    for(const [index,part] of ['wing','wingElbow','wingWrist','wingTip'].entries()){
      const key=host[index]+side
      points[part+side]=l.points[key]
      ids.push(part+side)
      to.push(l.ids.indexOf(key))
    }
  }
  const ref=quadKit({ids,preview:l.preview})
  wings({w:{...l.w,wings:'bird'},points,wingFit:l.foreFit},ref)
  for(const name of ['skin','bones','paint']){
    const src=ref[name],dst=kit[name],offset=dst.P.length/3
    for(const attr of ['P','W','extra'])for(const x of src[attr])dst[attr].push(x)
    for(const i of src.J)dst.J.push(to[i])
    for(const i of src.F)dst.F.push(offset+i)
  }
}

function sculptFore(l,kit){
  if(!l.foreFit)return
  if(l.w.fore==='fins')pectorals(l,kit)
  else forewings(l,kit)
}

Object.assign(exports, { sculptFore })
}
__m['fusion-mesh.js'] = exports => {
const { horseMesh } = __req('fusion-horse.js')
const { sculptFore } = __req('fusion-fore.js')
const { bindSpine } = __req('fusion-spine.js')
const { quadBody } = __req('quad-body.js')
const { fitHead } = __req('fusion-head.js')
const { talonMesh } = __req('fusion-talons.js')
const { humanLegMesh } = __req('fusion-legs.js')
const { crossMesh } = __req('fusion-cross.js')
const { addFin } = __req('fusion-fin.js')
const { appendArms } = __req('fusion-arms.js')
const { sculpt: wings } = __req('fusion-wing.js')
const { sculpt: human } = __req('fusion-human.js')
const { sculpt: lower } = __req('fusion-tail.js')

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
function sculpt(l,kit,animals){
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

Object.assign(exports, { sculpt })
}
__m['quad-engine.js'] = exports => {
const { quadLayout } = __req('quad-layout.js')
const { quadKit } = __req('quad-kit.js')
const { quadBody } = __req('quad-body.js')
const { quadHead } = __req('quad-head.js')
const { quadNature, wholeSurface } = __req('quad-nature.js')
const { types, isSpecies, dimensions } = __req('fauna.js')
const { describeRig } = __req('rig-ports.js')
const { sculpt: bird } = __req('bird-mesh.js')
const { sculpt: fish } = __req('fish-mesh.js')
const { sculpt: snake } = __req('snake-mesh.js')
const { quadChains, quadSolve } = __req('quad-rig.js')

const { sculpt: fusion } = __req('fusion-mesh.js')
const sculptors={bird,fish,snake,fusion}
const quadMounts={
  head:['neck','head','head'],tail:['body','tail0','tail'],
  foreL:['chest','shoulderL','leg'],foreR:['chest','shoulderR','leg'],
  legL:['body','hipL','leg'],legR:['body','hipR','leg']
}
function animalLayout(w,layer){
  if(!isSpecies(w))return {...quadLayout(w,layer),chains:quadChains,mounts:quadMounts}
  const model=types[w.id].plan({...w,...dimensions(w)})
  return {...model,kind:w.id,ids:Object.keys(model.points),seed:w.seed,layer}
}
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
function fitsUndo(geo){
  let bytes=0
  for(const mesh of Object.values(geo))if(mesh?.P){
    for(const a of Object.values(mesh))if(ArrayBuffer.isView(a))bytes+=a.byteLength
  }
  return bytes<=5*1024*1024
}

function measurements(m,matrices,coat,posed) {
  const last=m.frame
  if(last && coat===last.coat && matrices.every((v,i)=>Object.is(v,last.pose[i])))return last
  const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
  const sample=(g,step,stride)=>posed(matrices,g.P,g.J,g.W,step,box,stride)
  const all=[sample(m.geo.bones,5,5)]
  for(const g of [m.geo.skin,m.geo.shown,m.geo.teeth,m.geo.paint,coat&&m.geo.nature])if(g)all.push(sample(g,1,10))
  return {box,coat,all,pose:matrices.slice(),length:all.reduce((n,a)=>n+a.length,0)}
}

function quadEngine(normals,posed) {
  let last, previous, start
  function makeQuad(layout,animals,key,reflect) {
    const kit=quadKit(layout)
    if(layout.kind==='fusion')layout.mirrorCoil=reflect
    if(layout.kind) sculptors[layout.kind](layout,kit,animals)
    else {
      quadBody(layout,kit)
      quadHead(layout,kit,animals)
      if(layout.nature) quadNature(layout,kit)
    }
    if(reflect&&layout.kind==='snake') reflectCoil(layout,kit)
    if(layout.kind && layout.w?.nature)wholeSurface(layout,kit)
    const geo={socket:true,natureKind:layout.nature??layout.w?.nature}
    for(const name of ['bones','skin','eyes','teeth','shown','nature','paint']) {
      if(kit[name].P.length)geo[name]=kit[name].finish(normals)
    }
    if(kit.primaryEyeVertices)geo.eyes.primaryCount=kit.primaryEyeVertices
    const b=geo.bones, n=b.P.length/3
    b.part=new Uint8Array(n);b.side=new Uint8Array(n);b.loadId=new Int16Array(n).fill(-1)
    for(let i=0;i<n;i++){
      const id=b.J[4*i]
      b.part[i]=id; b.side[i]=/R(?:~[12])?$/.test(layout.ids[id])?1:0
    }
    const report={animal:true,quad:!layout.kind,ports:describeRig(layout),parts:layout.ids,loads:[],over:[]}
    return {key,geo,report,eyes:kit.eyeList}
  }
  return (job,animals)=>{
    const reflect=(job.w.id==='snake'||job.w.base==='snake') && !!job.e?.mirror?.[0]
    const shape=JSON.stringify([Object.keys(job.w).filter(k=>!['locks','mode','generation'].includes(k)).sort().map(k=>[k,job.w[k]]),job.layer,reflect,!!job.preview])
    const key='animal'+shape+'+', hide=job.look==='hide'
    let m=last?.key===shape?last:previous?.key===shape?previous:null
    if(!m){
      const layout=animalLayout(job.w,job.layer)
      layout.preview=!!job.preview
      m={...makeQuad(layout,animals,shape,reflect),layout}
    }
    const layout=m.layout
    if(!job.thumbnail && m!==last){
      if(!last?.layout.preview)previous=last&&fitsUndo(last.geo)?last:null
      else if(m===previous)previous=null
      last=m
    }
    if(job.drag) {
      if(start?.serial!==job.drag.serial || start?.key!==shape) start={key:shape,serial:job.drag.serial,e:job.e}
      job={...job,e:start.e}
    } else start=null
    const {matrices,dots,sel,edit}=quadSolve(layout,job)
    const B=m.geo.bones
    let box=null,samples,proxyCount=0
    if(job.live)samples=new Float32Array(0)
    else{
      const frame=measurements(m,matrices,!!(hide&&m.geo.nature),posed)
      if(!job.thumbnail)m.frame=frame
      box=frame.box.slice()
      proxyCount=frame.all[0].length/3
      samples=new Float32Array(frame.length)
      let at=0
      for(const a of frame.all){samples.set(a,at);at+=a.length}
    }
    const part=new Uint8Array(proxyCount), side=new Uint8Array(proxyCount), load=new Int16Array(proxyCount).fill(-1)
    for(let i=0;i<proxyCount;i++){part[i]=B.part[i*5];side[i]=B.side[i*5]}
    const transform=([x,y,z],t,joint='head')=>{
      const h=layout.ids.indexOf(joint)*16
      return [0,1,2].map(i=>matrices[h+i]*x+matrices[h+i+4]*y+matrices[h+i+8]*z+t*matrices[h+i+12])
    }
    const eyes=m.eyes.map(eye=>({at:transform(eye.at,1,eye.joint),look:transform(eye.look,0,eye.joint),r:eye.r}))
    const out={type:'result',id:job.id,key,hide,matrices,report:m.report,box,air:0,samples,part,side,load,proxyCount,eyes}
    if(layout.kind==='fish'||job.w.base==='fish')out.air=.24
    if(layout.kind==='bird' && (Math.abs(edit.body?.[0]??0)>5 || (edit.wingL?.[0]??0)>22))out.air=.28
    if(!layout.kind||layout.beast||layout.pads)out.pads=(layout.pads??['fingersL','fingersR','toesL','toesR']).map(id=>{
      const i=layout.ids.indexOf(id)
      const depth=id.endsWith('~1')&&layout.foreHoofY?layout.foreHoofY:
        id.startsWith('toes')&&layout.hindFootY?layout.hindFootY:(layout.beast??layout).footY
      return dots[i].at.map((x,k)=>x+matrices[16*i+8+k]*(layout.dino?.065:.05)-matrices[16*i+4+k]*depth)
    })
    if(job.have!==key)out.geo={...m.geo,hide}
    if(job.drag)out.edit=edit
    if(job.joints)Object.assign(out,{dots,sel,follow:{},pairs:1})
    return out
  }
}

Object.assign(exports, { animalLayout, quadEngine })
}
__m['engine.js'] = exports => {
const { quadEngine } = __req('quad-engine.js')
const { isAnimal } = __req('fauna.js')
const { mythForm } = __req('myth.js')
const { crest } = __req('crest.js')
const { make, withSupport, reweight } = __req('make.js')
const { support, measure } = __req('support.js')
const { Body, Pose } = __req('pose.js')
const { unpack } = __req('codec.js')
const { girdleWithin } = __req('limits.js')
const { prepare } = __req('hide.js')
const { eyeLayout, eyeballs, lids, faceRoom, skullRoom } = __req('eyes.js')
const { growSkin } = __req('limbs.js')
const { solvePose, jawBone, jawSkin, drag, dots, gizmo, followValues } = __req('joints.js')
const { headSurface, animalLids, neck, withHead, tailHide, hornRims, bareParts, hoofLegs } = __req('animal-hide.js')

const inflate = async bytes => JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text())
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0))

function partOf(m) {
  const s = m.side, level = m.level?.[0]
  switch (m.kind) {
    case 'horn': return ['horns', null]
    case 'tail': return ['tail', null]
    case 'fingerclaw': return ['hand', 'hand.' + s]
    case 'skull': return ['head', 'skullBase']
    case 'uptooth': return ['head', null]
    case 'jaw': case 'lowtooth': return ['jaw', null]
    case 'vertebra': case 'facet': return level === 'C' ? ['cervical', 'cervical'] : level === 'L' ? ['lumbar', 'lumbar'] : ['ribs', 'thoracic']
    case 'rib': case 'sternum': return ['ribs', 'ribs']
    case 'pelvis': return ['pelvis', 'pelvis']
    case 'collarbone': return ['clavicle', 'clavicle.' + s]
    case 'bladebone': return ['clavicle', 'scapula.' + s]
    case 'armbone': return ['upperArm', 'humerus.' + s]
    case 'ulnabone': case 'radiusbone': return ['forearm', 'forearm.' + s]
    case 'wrist': return ['hand', 'hand.' + s]
    case 'finger': return ['fingers', 'hand.' + s]
    case 'thighbone': return ['thigh', 'femur.' + s]
    case 'tibia': case 'fibula': case 'kneecap': return ['shank', 'shank.' + s]
    default: return ['foot', 'foot.' + s]
  }
}

function normals(P, F) {
  const N = new Float32Array(P.length)
  for (let i = 0; i < F.length; i += 3) {
    const a = F[i] * 3, b = F[i + 1] * 3, c = F[i + 2] * 3
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
    N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.sqrt(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l }
  return N
}

function posed(M, P, J, W, step, box, sample = step) {
  const out = new Float32Array(sample ? Math.ceil(P.length / (3 * sample)) * 3 : 0)
  for (let v = 0, o = 0; v < P.length / 3; v += step) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; let a = 0, b = 0, c = 0, t = 0
    for (let k = v * 4; k < v * 4 + 4; k++) {
      const w = W[k]; if (!w) continue
      const m = J[k] * 16; t += w
      a += w * (M[m] * x + M[m + 4] * y + M[m + 8] * z + M[m + 12]); b += w * (M[m + 1] * x + M[m + 5] * y + M[m + 9] * z + M[m + 13]); c += w * (M[m + 2] * x + M[m + 6] * y + M[m + 10] * z + M[m + 14])
    }
    a /= t; b /= t; c /= t
    if (sample && v % sample === 0) { out[o++] = a; out[o++] = b; out[o++] = c }
    if (a < box[0]) box[0] = a; if (b < box[1]) box[1] = b; if (c < box[2]) box[2] = c; if (a > box[3]) box[3] = a; if (b > box[4]) box[4] = b; if (c > box[5]) box[5] = c
  }
  return out
}

function createEngine(post) {
  const sources = {}
  const four = quadEngine(normals,posed)
  let last = null // the body made last: a new pose alone does not make it again

  let animals = null // the animal skulls, one set for both bodies
  async function load(sex, gz, more) {
    const o = await inflate(gz), { data, bones, rig } = o
    if (more) animals = await inflate(more)
    if (animals) data.animals = animals
    const std = make(data, bones, rig, {}), body = new Body(std.data, std.rig), skins = std.data.parts.map((p, i) => {
      if (p.name !== 'skin') return null
      const J = p.J.slice(), W = p.W.slice(); body.ease(J, W, p.P, p.F)
      return { i, J, W, names: body.bones.map(b => b.name) } // names: the spine bones differ from body to body
    })
    const low = Math.min(...std.info.pieces.filter(m => m.kind === 'uptooth').flatMap(m => Array.from({ length: m.count }, (_, i) => std.bones.P[(m.start + i) * 3 + 1])))
    sources[sex] = { data, bones, rig, teeth: low, measured: measure(data, rig), eased: skins.find(Boolean) }
  }

  function weights(eased, made, body) {
    const J = new Uint8Array(eased.J.length), W = eased.W.slice(), to = eased.names.map(n => body.ix[n])
    for (let i = 0; i < J.length; i++) {
      if (!W[i]) continue
      const j = to[eased.J[i]]
      if (j === undefined) { W[i - i % 4] += W[i]; W[i] = 0 } else J[i] = j // a bone that this body has not got: the first one takes its share
    }
    if (made.info.levels) reweight(made.data, made.info.levels, J, W, made.data.parts[eased.i].P)
    return [J, W]
  }

  function hidden(src) {
    if (src.hide) return src.hide
    const h = prepare(src.data), skin = h.data.parts.find(p => p.name === 'skin'), first = []
    h.weld.forEach((a, i) => { first[a] ??= i })
    const q = new Uint16Array(bytes(skin.p).buffer), rest = Float64Array.from(q, (v, i) => skin.lo[i % 3] + v / 65535 * skin.size[i % 3])
    h.data.animals = src.data.animals
    return src.hide = { ...h, rest, weld: i => i < h.weld.length ? first[h.weld[i]] : i }
  }

  function gape(P, S, F, extra, scale) {
    const long = (Q, a, b) => Math.hypot(Q[a * 3] - Q[b * 3], Q[a * 3 + 1] - Q[b * 3 + 1], Q[a * 3 + 2] - Q[b * 3 + 2])
    let lo = Infinity, hi = -Infinity // the inside of the mouth of the file says where the mouth is
    for (let i = 0; i < extra.length / 3; i++) if (extra[i * 3 + 1] === 2) { lo = Math.min(lo, S[i * 3 + 1]); hi = Math.max(hi, S[i * 3 + 1]) }
    const n = extra.length / 3, now = new Float64Array(n), was = new Float64Array(n)
    for (let k = 0; k < F.length; k += 3) {
      const a = F[k], b = F[k + 1], c = F[k + 2]
      if (![a, b, c].every(i => S[i * 3 + 1] > lo - .012 && S[i * 3 + 1] < hi + .012 && Math.abs(S[i * 3]) < .036 && S[i * 3 + 2] > S[a * 3 + 2] - .05)) continue
      const x = long(P, a, b) + long(P, b, c) + long(P, c, a), y = long(S, a, b) + long(S, b, c) + long(S, c, a)
      for (const i of [a, b, c]) { now[i] += x; was[i] += y * scale }
    }
    for (let i = 0; i < n; i++) {
      if (!was[i] || extra[i * 3 + 1] === 2) continue
      const step = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
      const m = 2 * step(now[i] / was[i], 1.2, 2.1) * (1 - step(Math.abs(S[i * 3]), .02, .034))
      if (m > extra[i * 3 + 1]) extra[i * 3 + 1] = m
    }
  }

  function showTeeth(T, pieces, data, low, scale) {
    const eyes = data.parts.find(p => p.name === 'eyes'), line = eyes.lo[1] + eyes.size[1] / 2 - .071, upper = pieces.filter(m => m.kind === 'uptooth')
    const drop = Math.max(0, low - line + .007) * scale // low: the lower edge of these teeth on the standard body
    for (const m of upper) for (let i = m.start * 3; i < (m.start + m.count) * 3; i += 3) T[i + 1] -= drop
  }

  function unmade(src) {
    if (src.rest) return src.rest
    const skin = src.data.parts.find(p => p.name === 'skin' && p.face), q = new Uint16Array(bytes(skin.p).buffer)
    return src.rest = Float64Array.from(q, (v, i) => skin.lo[i % 3] + v / 65535 * skin.size[i % 3])
  }

  function beast(skin, src, made, body, rest, base, eyes, jawRow, seed, species) {
    let fixed = []
    const A = made.info.animal, head = body.ix.head, hide = A && src.data.animals[A.kind].hide
    if (made.info.recipe.feet.kind === 'hoof') skin = hoofLegs(skin, { base, made, names: body.bones.map(b => b.name) })
    if (hide) {
      const c = src.rig.spine.C5
      const surface = headSurface(hide, A, eyes, seed, species)
      skin = neck(skin, { base, rest, at: { y: c[1], z: c[2] }, made, head, hide, surface })
      skin = withHead(skin, surface, head, jawRow)
    }
    if (made.info.tail) ({ skin, fixed } = tailHide(skin, { made, root: body.ix.root, names: body.bones.map(b => b.name) }))
    if (skin.extra) skin = hornRims(skin, { made, head })
    return { skin, fixed }
  }

  function build(job) {
    const src = sources[job.sex], hide = job.look === 'hide' ? hidden(src) : null
    const jaw = job.e?.jaw?.[0] ?? 0, gaping = !!jaw, teeth = (job.recipe.jaw?.open ?? 0) + jaw >= 6
    const looking = !!(job.e?.eyes?.[0] || job.e?.eyes?.[1])
    const key = JSON.stringify([job.sex, job.recipe, job.on, job.s, !!hide, gaping, teeth, looking, job.w])
    if (last?.key === key && (last.skin || !job.skin)) return last
    const full = support(job.recipe, src.measured, { s: job.s }), shown = job.on ? full : support(job.recipe, src.measured, { s: job.s, support: false })
    const made = make(hide?.data ?? src.data, src.bones, src.rig, job.on ? withSupport(job.recipe, full.sizes) : job.recipe, { skin: job.skin, seed: job.w?.seed, species:job.w?.id })
    if (gaping) jawBone(made)
    const body = new Body(made.data, made.rig), B = made.bones
    const eyes = eyeLayout(made, src.data.parts.find(p => p.name === 'eyes')), shut = !made.info.recipe.eyes.show
    skullRoom(eyes, B.P, made.info.pieces)
    const count = B.P.length / 3, part = new Uint8Array(count), side = new Uint8Array(count), loadId = new Int16Array(count).fill(-1), parts = [], loadKeys = []
    const atlas = made.rig.spine.skull, size = made.info.recipe.head.size
    for (const m of made.info.pieces) {
      const [p, l] = partOf(m)
      let pi = parts.indexOf(p); if (pi < 0) pi = parts.push(p) - 1
      let li = -1; if (l) { li = loadKeys.indexOf(l); if (li < 0) li = loadKeys.push(l) - 1 }
      part.fill(pi, m.start, m.start + m.count); side.fill(m.side === 'L' ? 0 : 1, m.start, m.start + m.count)
      for (let v = m.start; v < m.start + m.count; v++) if (l !== 'skullBase' || Math.hypot(B.P[v * 3] - atlas[0], B.P[v * 3 + 1] - atlas[1], B.P[v * 3 + 2] - atlas[2]) < .042 * Math.max(1, size)) loadId[v] = li
    }
    const get = (o, k) => { const [a, s] = k.split('.'); const v = s ? o?.[a]?.[s] : o?.[a]; return typeof v === 'number' ? v : v?.size ?? 1 }
    const loads = loadKeys.map(k => ({ key: k, load: get(shown.loads, k), thick: get(full.sizes, k), over: full.over.includes(k), short: shown.short.includes(k) || get(shown.loads, k) > job.s * 1.001 }))
    const headBone = body.ix.head
    const geo = { bones: { P: B.P, N: normals(B.P, B.F), J: B.J, W: B.W, F: B.F, part, side, loadId }, eyes: eyeballs(eyes, headBone) }
    if (looking) geo.eyes.J = Uint16Array.from(geo.eyes.J, (x, i) => i % 4 ? x : made.info.names.length + 1 + Math.floor(i / 4 / (geo.eyes.J.length / 8)))
    const animal = !!made.info.animal
    geo.hide = !!hide; geo.socket = animal
    if (hide) { const shown = bareParts(made, animal && src.data.animals[made.info.animal.kind].hide, geo.bones.N, job.w?.seed, job.w?.id); if (shown) geo.shown = shown }
    if (hide) geo.lids = (animal ? animalLids : lids)(eyes, headBone, !shut)
    if (hide && !animal && teeth) { // an open mouth shows its teeth
      const F = []
      for (const m of made.info.pieces) if (m.kind === 'uptooth' || m.kind === 'lowtooth') for (let k = m.tri; k < m.tri + m.tris * 3; k++) F.push(B.F[k])
      geo.teeth = { P: B.P.slice(), N: geo.bones.N, J: B.J, W: B.W, F: Uint32Array.from(F) }
    }
    let crestBase
    if (job.skin) {
      const skin = made.data.parts.find(p => p.name === 'skin')
      const [J, W] = weights(src.eased, made, body)
      let F = Uint32Array.from(skin.F), extra
      if (hide) {
        if (!animal) faceRoom(eyes, skin.P, hide.rest, shut)
        F = F.map(hide.weld)
        extra = new Float32Array(skin.P.length); extra.set(hide.attr.subarray(0, extra.length))
        const j = made.info.recipe.jaw
        if (!animal && teeth) gape(gaping ? opened(made, skin.P) : skin.P, hide.rest, F, extra, eyes[0].base / .0135 * Math.max(1, j.size * Math.sqrt(j.long)) ** .8)
      }
      const grown = growSkin({ P: skin.P, J, W, F }, made) // hands and added arms
      if (gaping && !animal) Object.assign(grown, jawSkin(made, grown.J, grown.W))
      if (extra && grown.from) { // new corners take the colours of the corner they were made from
        const more = new Float32Array(grown.P.length); more.set(extra)
        for (let i = skin.P.length / 3; i < more.length / 3; i++) { const a = grown.from[i]; if (a >= 0) for (let c = 0; c < 3; c++) more[i * 3 + c] = more[a * 3 + c]; if (grown.claw[i]) more[i * 3 + 1] = grown.claw[i] }
        extra = more
      }
      const { skin: done, fixed } = beast({ P: grown.P, J: grown.J, W: grown.W, F: grown.F, extra }, src, made, body, hide?.rest ?? unmade(src), skin.P.length / 3, eyes, gaping ? made.info.names.length : null, job.w?.seed, job.w?.id)
      const N = normals(done.P, done.F)
      for (const [i, n] of fixed) N.set(n, i * 3)
      geo.skin = { P: done.P, N, J: done.J, W: done.W, F: done.F, extra: done.extra }
      if (hide && job.w) crestBase = { ...geo.skin }
      if (geo.teeth) showTeeth(geo.teeth.P, made.info.pieces, src.data, src.teeth, eyes[0].base / .0135)
    }
    if(job.w) mythForm(geo,body,made,job.w,parts,normals)
    return last = {
      key, skin: job.skin, made, body, geo, crestBase, eyes, headBone,
      report: { parts, loads, status: full.status, over: full.over, neck: { lift: made.info.neck.lift, stretch: made.info.neck.stretch }, mass: shown.mass.total }
    }
  }

  function opened(made, P) {
    const share = made.info.jawSkin, out = Float32Array.from(P), [, y, z] = made.info.jaw.axis, c = Math.cos(.4), s = Math.sin(.4)
    for (let i = 0; share && i < share.length; i++) if (share[i]) {
      const dy = P[i * 3 + 1] - y, dz = P[i * 3 + 2] - z
      out[i * 3 + 1] += share[i] * (dy * c - dz * s - dy); out[i * 3 + 2] += share[i] * (dy * s + dz * c - dz)
    }
    return out
  }

  function chosen(m, sex, row) {
    const b = m.body; b.anchor = null; b.hits = []
    let pose
    if (row.key) pose = b.preset(row.key)
    else if (row.angles) pose = unpack({ source: row.id, angles: row.angles, fist: row.fist, handShape: row.handShape }, sex)
    else { pose = Pose.from(row.frame); for (const s of 'LR') pose.girdle[s] = girdleWithin(pose.girdle[s]) }
    return pose
  }

  let held = null // the drag under way: from the press to the release

  let queue = Promise.resolve()
  async function handle(job) {
    if (job.type === 'load') {
      if(job.sex==='animals') animals ??= await inflate(job.animals)
      else await load(job.sex, job.gz, job.animals)
      return post({ type: 'loaded', sex: job.sex })
    }
    if (isAnimal(job.w)) {
      const start=performance.now(), out=four(job,animals)
      out.ms=performance.now()-start
      return post(out,[out.matrices,out.samples,out.part,out.side,out.load].map(a=>a.buffer))
    }
    const hybrid = job.w?.id === 'ghost' || job.w?.id === 'centaur'
    if(hybrid) {
      job.recipe = {...job.recipe}
      for (const k of ['feet','tail','foot','shank','thigh']) delete job.recipe[k]
    }
    const t0 = performance.now(), m = build(job), base = chosen(m, job.sex, job.row)
    let edit = job.e ?? {}
    const hiddenJoint = id => /^(ankle|hip|toes|knee|tail)/.test(id)
    if(hybrid) {
      const stand = m.body.preset('stand')
      base.root.copy(stand.root)
      for(const k of Object.keys(stand.q)) if(/^(pelvis|thigh|shin|foot|toes)/.test(k)) base.q[k].copy(stand.q[k])
      edit = Object.fromEntries(Object.entries(edit).filter(([id])=>!hiddenJoint(id)))
      if(job.w.id==='centaur') edit.body=[0,edit.body?.[1]??0,0]
    }
    if (job.drag) { // `to` is where the finger is, in the body's own space
      const d = job.drag, now = held?.serial === d.serial && held.made === m.made ? held.state : null
      const got = drag(m.body, m.made, base, edit, m.eyes, now, d)
      held = { serial: d.serial, made: m.made, state: got.state }; edit = got.edit
    }
    const solved = solvePose(m.body, m.made, base, edit, m.eyes), M = solved.M
    const box = [9, 9, 9, -9, -9, -9], B = m.geo.bones
    let samples = job.live ? new Float32Array(0) : posed(M, B.P, B.J, B.W, 7, box)
    const proxyCount=samples.length/3
    if (!job.live && m.geo.skin) {
      const frameSkin = ['centaur','ghost','dwarf','titan','minotaur','zombie','alien','burrow'].includes(job.w?.id)
      const g = m.geo.skin, a = posed(M, g.P, g.J, g.W, 1, box, frameSkin ? 6 : 0)
      if (a.length) {
        const b = new Float32Array(samples.length + a.length)
        b.set(samples); b.set(a, samples.length); samples = b
      }
    }
    const n = samples.length / 3, part = new Uint8Array(n), side = new Uint8Array(n), lid = new Int16Array(n)
    for(let i=proxyCount;i<n;i++){part[i]=m.report.parts.indexOf('pelvis');lid[i]=-1}
    for (let i = 0; i < proxyCount; i++) { part[i] = B.part[i * 7]; side[i] = B.side[i * 7]; lid[i] = B.loadId[i * 7] }
    const out = { type: 'result', id: job.id, proxyCount, matrices: M, box: job.live ? null : box, air: (job.w?.id==='ghost' ? .16 : hybrid ? 0 : job.row.air ? .15 : 0) + (edit.height?.[0] ?? 0) / 100, samples, part, side, load: lid, report: m.report, ms: performance.now() - t0 }
    if (job.drag) out.edit = edit
    if (job.joints) { // for the joint points, the sliders and the axes on the screen
      out.dots = dots(m.body, m.made, solved, m.eyes)
      if(hybrid) out.dots=out.dots.filter(d=>!hiddenJoint(d.id) && !(job.w.id==='centaur' && d.id==='body'))
      out.sel = job.sel ? gizmo(m.body, m.made, solved, base, edit, m.eyes, job.sel) : null
      out.pairs = m.made.info.recipe.arms.pairs
      out.follow = {}; for (let p = 1; p < out.pairs; p++) if (!edit['free' + p]?.[0]) Object.assign(out.follow, followValues(m.body, m.made, solved, p))
      out.ms = performance.now() - t0
    }
    const layer = m.crestBase && ['plate','mane','pebble'].includes(job.layer) ? job.layer : ''
    out.key = m.key + layer + (m.skin ? '+' : '')
    const give = job.have !== out.key
    const h = M.subarray(m.headBone * 16, m.headBone * 16 + 16)
    out.eyes = m.eyes.map(e => {
      const x = Math.sin(e.yaw ?? 0), z = Math.cos(e.yaw ?? 0), front = [e.C[0] + x * e.c, e.C[1], e.C[2] + z * e.c] // an animal eye looks to the side
      return { at: [0, 1, 2].map(d => h[d] * front[0] + h[4 + d] * front[1] + h[8 + d] * front[2] + h[12 + d]), look: [0, 1, 2].map(d => h[d] * x + h[8 + d] * z), r: Math.max(e.a, e.b) }
    })
    if (give) {
      out.geo = m.crestBase
        ? { ...m.geo, ...crest(m.crestBase, m.body, m.made.info.recipe, job.w, normals, layer) }
        : m.geo
      if (job.thumbnail && job.look === 'hide') {
        out.geo = { ...out.geo }
        delete out.geo.bones
      }
    }
    out.ms = performance.now() - t0
    post(out, [out.matrices.buffer, samples.buffer, part.buffer, side.buffer, lid.buffer])
  }
  return job => { queue = queue.then(() => handle(job)).catch(e => post({ type: 'error', id: job.id, sex: job.sex, message: String(e?.stack || e) })) }
}

Object.assign(exports, { createEngine })
}

const { createEngine } = __req('engine.js')
if (typeof document === 'undefined') { const run = createEngine((m, t) => postMessage(m, t)); onmessage = e => run(e.data); postMessage({ type: 'ready' }) }
else globalThis.monsterEngine = createEngine
})()
