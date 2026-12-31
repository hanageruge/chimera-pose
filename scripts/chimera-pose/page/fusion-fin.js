import { feather } from './bird-mesh.js'

// A detachable, joint-local terminal segment. The cross-body rigs supply
// a world-space tip in the bind pose; the original coil instead reflects
// the points after drawing its skin and leaves the design guide unchanged.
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
  // Leave room for a tucked leg on a biped. The long horizontal tail
  // gets a broader terminal silhouette, even under a pair of wings.
  const proportion=frame==='human'?(base==='fish'?1.27:base==='snake'?.88:.77):
    frame==='trike'?(base==='fish'||base==='snake'?1.31:1.12):base==='snake'?1.11:1
  const size=proportion*Math.sqrt(t)*Math.pow(g,.24)
  // Start inside the final taper, where the host skin is fully weighted
  // to the same joint. Keep a short collar aligned with its tangent.
  const depth=Math.min(.11*size,length*.46)
  const origin=tip.map((x,i)=>x-d[i]*depth/length)
  const anchor=f=>origin.map((x,i)=>x+d[i]*f*depth/length)
  const at=(x,y,z)=>tip.map((a,i)=>a+size*(u[i]*x+(i===1?y:0)+v[i]*z))
  return {id,at,size,anchor,u,v}
}

const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const amber=[.92,.54,.17], teal=[.028,.31,.39], ink=[.024,.047,.071], pearl=[.79,.84,.63]

// Paired swept lobes. The notched trailing edge and grooved rays follow
// the same parametric curve on the two sides of a closed membrane.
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
  // Increasing dorsiflexion turns the tip back over the tail. Overlap
  // each pair of chitin cuffs with the continuous, soft inner strand.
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

export function addFin(l,kit){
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
  // Reflect the entire tip as a unit. Reconstructing just the tangent
  // would reverse asymmetric feather sweeps and swap strip winding.
  for(const [m,start,first] of offsets){
    for(let i=start;i<m.P.length;i+=3)m.P[i]*=-1
    for(let i=first;i<m.F.length;i+=3)[m.F[i+1],m.F[i+2]]=[m.F[i+2],m.F[i+1]]
  }
}
