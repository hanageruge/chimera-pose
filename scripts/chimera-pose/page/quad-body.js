// Original creature meshes. +Z points towards the muzzle, +X towards the left.
// Generate one continuous hide over both girdles and the legs in the rest pose.
// A joint edit only needs new bone transforms, never a new distance volume.
const sat = a => Math.max(0, Math.min(1, a))
const ease = (a, b, x) => { const t = sat((x-a)/(b-a)); return t*t*(3-2*t) }
const mix = (a,b,t) => a+(b-a)*t
const lerp = (a,b,t) => a.map((v,i)=>mix(v,b[i],t))
const plus = ([x,y,z], u,v,w) => [x+u,y+v,z+w]
const between = (a,b,t) => t<=0?a:t>=1?b:{[a]:1-t,[b]:t}

// Shape-preserving interpolation of transverse section centres and radii.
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

// Surface nets. Local gradients also locate the upper coat and shoulder tufts.
// Each cell crossed by the zero contour owns one vertex, shared by all its faces.
function contour(skin,field,nx,ny,nz,step,x0,z0,coat) {
  const pitch=[1,nx,nx*ny], c=[0,1,nx,nx+1,nx*ny,nx*ny+1,nx*ny+nx,nx*ny+nx+1]
  // A diagonal cut of a lattice face would produce four triangles sharing
  // one edge. Join the closer exterior corner to the limb before extracting.
  // Occupancy only increases, so each pass strictly reduces empty samples.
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
      // The outermost row lies under the sole. Keep its contact patch flat.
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

// The spine runs between the girdles. Cross sections follow a high croup,
// tucked waist, deep rib cage and the taper from the nape to the occiput.
export function trunk(l) {
  const {points:p,dino:d,girth:g,headScale,clavicle=1,ribs=0} = l
  const z=p.body[2], span=p.shoulderL[2]-z, a=p.body[1], b=p.chest[1]
  const h=Math.sqrt(g), r=(d?.26:.14)*headScale, neck=p.head[2]-p.neck[2]
  const rows=[]
  const row=(z,y,w,up,down)=>rows.push([z,y+(up-down)*.5,w,(up+down)*.5])
  row(p.tail0[2]-.042,a,.012,.015,.015)
  row(p.tail0[2]+.02,a,(d?.23:.118)*g,(d?.233:.14)*h,(d?.228:.17)*h)
  row(z-.09,a,(d?.34:.176)*g,(d?.282:.173)*h,(d?.32:.21)*h)
  const section=(t,y,w,u,v)=>{
    // A flared chest reaches under the moved forelimb girdle. Leave the
    // waist and hind leg attachment unchanged when fitting a longer clavicle.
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
    // Smooth the unsupported chest into the pectoral fin or the hood.
    // An extended ribcage replaces the haunch of a walking forelimb.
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

// Distinct flexion silhouettes. The point of the fore elbow is caudal,
// the stifle cranial, and the long hind metatarsus runs down from the hock.
function limb(l,rear) {
  const {points:p,dino:d,girth:g,leg} = l
  const ids=rear?['hip','knee','ankle','toes']:['shoulder','elbow','wrist','fingers']
  const [a,b,c,f]=ids.map(id=>p[id+'L'])
  const r=Math.sqrt(g),rows=[]
  const ring=(pt,w,h,z=0)=>rows.push([pt[1],pt[0],pt[2]+z,w*r,h*r])
  if (d) {
    // Broad, low load-bearing pad. The wrist/hock and sole are rings of
    // the same surface as the shank, even as the distal bones articulate.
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
  // A borrowed hind limb can extend behind the host's croup. Keep an
  // exterior cell around every sampled cross section, including the blend.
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
  // Only sample leg sections within their narrow transition band.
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
        // Flatten the toe box, retaining the circular shaft above it.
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
      // Fade smoothly across the armpit. Outside the last barrel ring
      // the croup still belongs to the pelvis, never to the nearest leg.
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

// Broad articular ends, a slimmer shaft. A stylized internal drawing guide.
export function strut(bones,a,b,width,bind,flat=1) {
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
  // Insert the extra segments between the pelvis and the chest pivot.
  // The six neck segments retain their positions and connections.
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
      // The Chimera girdle bridges the front of the sternum and the
      // mobile forelimb. Both attachment points follow the trunk.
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

// Chamfered horn plates running horizontally into the pad. Each nail has
// a wide base and a short, blunt bearing edge set just above the floor.
function nail(skin,id,at,side,r) {
  const rows=[]
  const cut=[[-.6,0],[.6,0],[.86,.055],[.99,.18],[1,.4],[.89,.68],[.62,.91],[.19,1],[-.21,.985],[-.64,.87],[-.91,.64],[-1,.39],[-.98,.16],[-.84,.053]]
  // The inner and outer digits angle away from one another. Vary the
  // amount of wear at the tip slightly for each of the four feet.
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

export function quadBody(layout,kit) {
  const legs=layout.heavy===undefined?layout:{...layout,dino:layout.heavy}
  const rib=trunk(layout),front=layout.omitFront?null:limb(legs,false),hind=layout.foreOnly||layout.hindless?null:limb(legs,true)
  const roots=coatMesh(layout,kit.skin,rib,front,hind)
  spine(layout,kit.bones,rib)
  paws(layout,kit)
  if(!layout.foreOnly)plume(layout,kit)
  coatDetail(layout,kit.skin,roots,rib)
}

// Coarse silhouette detail rides the very same weights as the underlying
// patch of skin. The shader supplies the finer strands and scale boundaries.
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
    // Flattened armour over the exposed shoulders and haunches.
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

// A broad, shingled scute. The forward edge is embedded in the hide
// and the caudal lip is slightly raised. Surface normals are measured
// on the actual mesh, so each plate follows its own patch of shoulder.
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
