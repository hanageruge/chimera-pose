// Anisodactyl raptor feet. The raised intertarsal joint turns back from
// the knee; the long tarsometatarsus returns the pad under the hip.
import { controls, quadSolve } from './quad-rig.js'

export function talonPlan(l) {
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
    // Never extend a shared quadruped chain in place.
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
