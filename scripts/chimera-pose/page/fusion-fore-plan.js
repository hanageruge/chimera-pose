// A paired ventral appendage uses the original forelimb attachment.
// Dorsal wings, any extra arms, and the horse's own forelegs stay independent.
import { plan as fish } from './fish-plan.js'
import { plan as eagle } from './bird-plan.js'
import { placeVane } from './fusion-wing-plan.js'

const leg=['shoulder','elbow','wrist','fingers']
const wing=['wing','wingElbow','wingWrist','wingTip']

export function planFore(l){
  const {w,beast:b,points:p}=l
  if(!b||!['fins','feathers','none'].includes(w.fore))return
  // Trunk contouring still needs the original shoulder section even when
  // there are no exposed appendages. Keep it outside the moving chain.
  b.omitFront=w.fore
  b.points={...b.points}
  l.pads=(l.pads??['toesL','toesR']).filter(id=>!id.startsWith('fingers'))
  const fins=w.fore==='fins', d=b.dino, twin=w.wings!=='none'
  if(fins&&!d&&w.face==='fish'){
    // Align the snout, gills and trunk. The same in-place displacement
    // reaches the primary jaw and the torso's terminal cross section.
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
