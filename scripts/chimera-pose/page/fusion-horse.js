import { horseShape } from './horse.js'
import { horsePoint } from './fusion-horse-plan.js'
import { strut } from './quad-body.js'

// One shared reference per detail level. Keep the original surfaces and
// body measurements immutable; only the copy in the current rig is posed.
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
    // Keep skin over the belly fixed, even just above its lowest point.
    // A thin strip driven by the legs would stretch like a web mid-stride.
    const leg=out*belt
    if(y>.694)return blend('hip'+s,'body',1-leg*(1-ease(.694,.874,y)))
    const t=ease(.525,.694,y)
    return {body:1-leg,['knee'+s]:leg*(1-t),['hip'+s]:leg*t}
  }
  if(y>.242)return blend('ankle'+s,'knee'+s,ease(.29,.45,y))
  return blend('toes'+s,'ankle'+s,ease(.086,.19,y))
}

// Reuse the actual bottom ring of the upright body. The taper runs into
// the withers and is always bound to the same root as the upper saddle.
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

export function horseMesh(l,kit) {
  const ref=templates[l.preview?1:0]??=horseShape({height:1.16,width:.31,preview:l.preview})
  if(!l.beast)saddle(l,kit.skin)
  for(const key of ['skin','bones']){
    const out=kit[key],mesh=ref[key],offset=out.P.length/3,bone=key==='bones'
    for(let i=0;i<mesh.P.length;i+=3){
      const x=mesh.P[i],y=mesh.P[i+1],z=mesh.P[i+2]
      const bind=bone&&i<ref.frameEnd?'body':weight(x,y,z,i>=mesh.tailStart,bone)
      // The long neck of the stock horse is hidden within the new host.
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
