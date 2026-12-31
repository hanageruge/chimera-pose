// Grow directly on the posed creature's rest mesh. One surface pass gives
// outward normals, and (for roots) an edge graph to follow around joints.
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

// Faceted, inset base. A short chipped roof for slate and a terminating
// pyramid for crystal. Independent face normals keep the bevels readable.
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

export function quadNature(l,kit) {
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

  // Each segment owns its own budget, including the short wrists and
  // tip of the tail. Exclude soles, mucosa, mandible, lids and orbits.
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
      // Keep ear tips, the crest rim and the narrow base of each horn clear.
      const above=(y-points.head[1])/l.headScale
      if(above<-.05 || above>(d?.203:.135))continue
      if(eyeList.some(({at,r})=>(x-at[0])**2+(y-at[1])**2+(z-at[2])**2<(r*1.75+.054*l.headScale)**2))continue
    }
    valid[i]=1
    groups[J[b]].push(i)
  }

  // Trace both ways through incident triangles so every ring retains
  // the underlying skin weights, even across a flexed knee or the tail.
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

  // Farthest point selection avoids piling growths into the densest
  // patches of triangulation and reaches all sides of each segment.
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
        // A fan of curved ribbons follows each sampled normal. The curled
        // raised keel shares the skin's shader and the root's rig weights.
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

// Reclassify the complete visible surface in bind space. Give the feather
// fan, wing membrane, hair, costume, mouth and horns the same finish as the
// trunk. Keep their original faces, joint indices and weights. Only the eyes
// stay on the separate gaze shader. No material-specific texture is loaded.
export function wholeSurface(l,kit) {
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
  // Relief is secondary. Even at the lowest density, every triangle above
  // retains the continuous 3-D texture. Use small budgets on narrow joints.
  const params={...l,...w,ids:l.ids,points:l.points,dino:w.frame==='trike',whole:true}
  quadNature(params,kit)
}
