// The horse uses its own four load-bearing legs. On a horizontal host
// the original forelegs remain, so there are six feet and no old hind pair.
import { controls, quadSolve } from './quad-rig.js'

const jointKeys=['hip','knee','ankle','toes']
const legKeys=(rear,s)=>jointKeys.map(k=>k+s+(rear?'':'~1'))
const rest={
  front:[[.142,.771,.026],[.127,.616,-.128],[.124,.357,-.040],[.125,.137,-.064]],
  hind:[[.142,.776,-1.073],[.137,.625,-.928],[.143,.377,-1.152],[.144,.143,-1.133]]
}
export function horsePoint(h,x,y,z){
  return [h.width*x,h.floor+h.height*y,h.z+z*h.length]
}
function register(l,id,pt,name,model){
  l.points[id]=pt
  l.names[id]=name
  l.moves[id]=controls(model,false).map(m=>[m.key,m.axis.toArray(),m.lo,m.hi,m.weight])
}

// The two forelimbs of the quadruped have already been posed by the host.
// Place the horse hooves against the same floor, then level each pastern.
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

export function horsePlan(l) {
  const {w,points:p,beast:b}=l, human=!b, d=w.frame==='trike'
  if(b){
    // The old tail socket still delimits the host skin, but the editable
    // tail now originates behind the horse. Keep the two points distinct.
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
