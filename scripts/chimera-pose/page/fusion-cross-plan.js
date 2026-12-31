// Cross the upright and horizontal waist sockets. Keep the original names for
// edit replay, but only expose joints which actually have a surface to move.
import { extend as torso } from './fusion-human-plan.js'
import { controls, quadSolve } from './quad-rig.js'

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
  // Set the foot pitch to counteract the three upstream flexion hinges.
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
    // Solve the same rolling/sliding pivots used by the editor at each leg.
    const rig={...l,ids:l.pads,chains:l.chains.filter(c=>l.pads.includes(c.at(-1)))}
    const low=Math.min(...quadSolve(rig,{e}).dots.map(d=>d.at[1]-foot))
    const [lift,t1,t2]=actions[i][2]
    e.tail0=[lift,t1];e.tail1=[-4,t2];e.tail2=[-8,5]
    e.root=[0,Math.round((floor-low)*1000)/1000,0]
  }
}

// A long articulated tail replaces the hind limbs at the pelvic girdle.
// The head and forelimb origins keep the host proportions and poses.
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

export function crossPlan(l,beast) {
  if(l.w.frame==='human')upright(l)
  else crawling(l,beast)
}
