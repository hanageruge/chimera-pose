// A centaur in a local frame. One unit is the height of the join above the
// ground. +Z is forward. The paired legs are shaped in transverse sections;
// the barrel, shoulder blades and thighs meet as a single continuous surface.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const tau = 2 * Math.PI

// Shape-preserving cubic sections. At peaks (knee, hock, fetlock) the
// tangent is horizontal to keep a narrow tendon from overshooting.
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

// Closed sections, each ring running around its local path tangent.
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

// Surface nets. A cell crossed by the outline has one vertex at the mean
// of its edge intersections. Each sign change joins four neighbouring cells.
function surface(m, field, nx, ny, nz, lo, step) {
  const pitch = [1, nx, nx*ny], corners = [0, 1, nx, nx+1, nx*ny, nx*ny+1, nx*ny+nx, nx*ny+nx+1]
  // An oblique tendon can cut two opposite corners of the same square.
  // Join the nearer empty corner before extracting cells to avoid a
  // four-face edge. Only add interior samples, so this always terminates.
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

// Shallow, broad sternum, deep heart girth, rising flank and a round croup.
// Distance aft, topline, underline, half breadth.
const barrel = [
  [-.207,.814,.797,.008],[-.187,.885,.71,.093],[-.137,.967,.634,.151],
  [-.05,1.04,.574,.177],[.068,1.076,.54,.196],[.18,1.042,.519,.202],
  [.34,.987,.498,.226],[.49,.96,.505,.233],[.65,.963,.537,.221],
  [.805,.986,.593,.202],[.926,1.016,.61,.218],[1.036,1.028,.608,.225],
  [1.148,1.008,.629,.21],[1.229,.964,.667,.177],[1.298,.891,.723,.111],[1.325,.817,.799,.009]
]
// Local height, lateral centre, fore-aft centre, two radii and fraction of stride.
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
  // A clipped distance band is enough: isolated legs below the belly need
  // no samples at the centre of the body or between fore and hind feet.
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
  // Relax only the continuous hide, retaining the sharp rim of the hooves.
  const P = m.P, F = m.F, next = new Float32Array(P.length), weight = new Uint8Array(P.length/3)
  for(let i=0;i<F.length;i+=3)for(let k=0;k<3;k++){
    const a=F[i+k], b=F[i+(k+1)%3]
    weight[a]++
    for(let c=0;c<3;c++)next[3*a+c]+=P[3*b+c]
  }
  for(let i=0;i<P.length;i++)P[i]+=.39*(next[i]/weight[Math.floor(i/3)]-P[i])
}

// Broad, nearly level bearing edge, upright heel and a forward slant at the toe.
function hoof(m, leg) {
  const x = leg.rows[0][1], toe = leg.toe
  const profile = [
    [0,.034,.039,.045],[.002,.034,.044,.053],[.008,.033,.045,.055],
    [.015,.031,.044,.054],[.048,.02,.038,.045],[.057,.015,.036,.042],
    [.06,.014,.035,.04],[.064,.014,.034,.038],[.067,.014,.029,.034]
  ]
  sweep(m,profile.map(([y,z,w,d])=>[x,leg.lift+y,toe+z,w,d]),22,[0,1,-1],true)
}

// Long bones have flared articular ends; all axes follow the same leg
// profiles as the skin. These are guides, not a veterinary reference.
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
  // A dense core carries finer, tapered locks. Their ends separate in
  // curved points; neither the viewing direction nor random state matters.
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

// Raw surfaces also serve the independently articulated fusion rig.
export function horseShape({height,width,length=1,phase=0,preview=false}) {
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

export function horse({x,y,z,height,width,length=1,phase=0,root,normals}) {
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
