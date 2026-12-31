// Bind a boss, a plate or a hair tuft to the exact same four bones as its root.
// All measurements are in rest space. Joint edits only change the bone matrices.
import { tube } from './made-parts.js'
export function crest(s, body, recipe, w, normals, only) {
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
  // Select actual surface vertices, rejecting cut-away triangles, mouth, eyes and claws.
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
  // Even for fur, keep the random draws above in exactly the same order.
  if (only && only !== 'mane') {
    const d = only === 'plate' ? plate : pebble
    return d.P.length ? { [only]: typed(d) } : {}
  }
  // Curved tapered locks. Spread roots by triangle area rather than vertex
  // count so the dense neck and the broad shoulder get the same coverage.
  // Four pairs per lock, at most 30,000 vertices. All eight share the
  // binding of the nearest anchor and move together as the joint turns.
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
  // Stratify over the whole surface. A few finer flyaways break the
  // silhouette, with a low, broader layer underneath to hide the roots.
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
    // Comb backwards from the neck, fanning down the deltoids. The
    // tangent component carries the strand; only the small arch lifts it.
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
