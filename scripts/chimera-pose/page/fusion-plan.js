import { horsePlan } from './fusion-horse-plan.js'
import { planFore } from './fusion-fore-plan.js'
import { adjustFrame } from './fusion-spine.js'
import { quadLayout } from './quad-layout.js'
import { quadChains, controls } from './quad-rig.js'
import { quadPoses } from './quad-poses.js'
import { extend as torso } from './fusion-human-plan.js'
import { extend as lower } from './fusion-tail-plan.js'
import { extend as wing } from './fusion-wing-plan.js'
import { readFusion } from './fusion.js'

import { placeHead as head } from './fusion-head-plan.js'
import { crossPlan } from './fusion-cross-plan.js'
import { talonPlan } from './fusion-talons-plan.js'
import { humanLegPlan } from './fusion-legs-plan.js'

const plus=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z]
const label={body:'骨盤と全身',chest:'背骨と胸',neck:'首の付け根',head:'頭',jaw:'下あご',shoulder:'前脚の肩',elbow:'前脚の肘',wrist:'手根',fingers:'前足先',hip:'後脚の股関節',knee:'後脚の膝',ankle:'後脚の飛節',toes:'後ろ足先',tail0:'尾の根元',tail1:'尾の中ほど',tail2:'尾の先'}
function beast(l) {
  const {w}=l,d=w.frame==='trike',heavy=w.base==='saur'||(d&&['human','talons','horse'].includes(w.base))
  const cfg={...w,id:w.frame,leg:w.reach,neckScale:w.face==='bird'?1.13:1,ridge:w.wings==='none'?.86:.31}
  const b=quadLayout(cfg)
  b.heavy=heavy
  // Thicker distal pads require wider stances. The torso, shoulders and
  // hips are the host's, even when fitting a different pair of limbs.
  if(heavy!==d) {
    const alt=quadLayout({...cfg,id:heavy?'trike':'wolf'})
    b.footY=alt.footY
    for(const s of ['L','R'])for(const [key,parent] of [['wrist','shoulder'],['fingers','shoulder'],['ankle','hip'],['toes','hip'],['elbow','shoulder'],['knee','hip']]){
      const a=b.points[key+s],f=alt.points[key+s]
      a[0]=(s==='L'?1:-1)*Math.max(Math.abs(a[0]),(heavy?.258:.145)*Math.sqrt(w.girth))
      a[1]=f[1]; a[2]=b.points[parent+s][2]+f[2]-alt.points[parent+s][2]
    }
  }
  const p=b.points
  l.beast=b;l.points=p
  l.chains=quadChains.slice()
  for(const id of b.ids){
    l.names[id]=(id.endsWith('L')?'左の':id.endsWith('R')?'右の':'')+label[id.replace(/[LR]$/,'')]
    l.moves[id]=controls(id,d).map(m=>[m.key,m.axis.toArray(),m.lo,m.hi,m.weight])
  }
  l.handles={head:'neck',tail2:'tail0'}
  l.mounts={head:['neck','head','head'],tail:['body','tail0','tail']}
  for(const s of ['L','R']){
    l.handles['fingers'+s]='shoulder'+s;l.handles['toes'+s]='hip'+s
    l.mounts['fore'+s]=['chest','shoulder'+s,'leg']
    l.mounts['leg'+s]=['body','hip'+s,'leg']
  }
  const stock=quadPoses(d,cfg)
  l.poses=[0,4,2,5,1,3].map(i=>stock[i])
  l.poses[2].name='飛びかかる'
  l.poses[4].name='歩く'
  if(w.face==='bird') {
    p.head[1]+=.085
    if(w.wings!=='none')l.poses[1].name='翼を掲げる'
  }
}
function auxiliary(l,pair='') {
  const {w,points:p}=l,leg=w.limbs==='legs',human=w.frame==='human',d=w.frame==='trike'
  const four=w.limbs==='arms4',arms=w.limbs==='arms'||four
  const scale=human?.81:d?1.16:1
  if(arms)l.armSize=Math.sqrt(w.girth)*(d?1.32:human?.9:1.12)*(four?.89:1)
  for(const side of ['L','R']){
    const suffix=pair+side
    const k=side==='L'?1:-1,h='auxRoot'+suffix,b='auxBend'+suffix,t='auxTip'+suffix
    const root=leg?[k*(d?.33:.21)*w.girth,p.chest[1]-.11,-.045]:
      plus(p.chest,k*(human?.124:d?.282:.163)*w.girth,human?.008:.024,human?.008:.185*w.span)
    p[h]=root
    p[b]=leg?[root[0]*1.38,root[1]*.55,-.182]:plus(root,k*.321*scale,-.147*scale,.14*scale)
    p[t]=leg?[root[0]*1.46,.067,.045]:plus(p[b],k*.118*scale,.119*scale,.299*scale)
    if(leg&&human){
      const r=.88*w.reach
      p[h]=[k*.121*w.girth,.055*w.span,-.062]
      p[b]=plus(p[h],k*.216*r,-.228*r,-.121*r)
      p[t]=plus(p[b],k*.084*r,-.292*r,.131*r)
    }else if(four){
      // Separate the girdles along the host spine. Fan the upper pair
      // forward and the lower pair down to clear the primary forelimbs.
      const f=l.armSize
      if(human){
        p[h]=plus(p.chest,k*(pair?.121:.144)*w.girth,(pair?-.135:.051)*w.span,(pair?.022:.062)*w.girth)
      }else{
        p[h]=plus(p.chest,k*(d?.306:.171)*w.girth,pair?-.019:.025,(pair?-.109:.19)*w.span)
      }
      p[b]=pair?plus(p[h],k*.213*f,-.228*f,(human?.119:-.077)*f):plus(p[h],k*.293*f,-.076*f,.151*f)
      p[t]=pair?plus(p[b],k*.099*f,-.211*f,.172*f):plus(p[b],k*.185*f,-.031*f,.235*f)
    }else if(arms){
      const f=(d?1.36:human?.94:1.13)*Math.sqrt(w.girth)
      p[h]=plus(p.chest,k*(human?.135:d?.306:.171)*w.girth,human?.035:.059,human?-.031:.245*w.span)
      p[b]=plus(p[h],k*.255*f,-.165*f,.112*f)
      p[t]=plus(p[b],k*.147*f,-.136*f,.208*f)
    }
    const tier=human?(pair?'下':'上'):(pair?'後':'前')
    const prefix=(k>0?'左':'右')+(leg?'の中脚':'の追加腕')+(four?'（'+tier+'）':'')
    l.names[h]=prefix+'の付け根';l.names[b]=prefix+(leg?'の膝':'の肘');l.names[t]=prefix+(leg?'の足先':arms?'の手首':'の爪')
    l.moves[h]=[[leg?'legFlex':'armFlex','-x',-39,62],['armSide',k>0?'z':'-z',-19,44]]
    l.moves[b]=[[leg?'knee':'elbow',leg?'x':'-x',-26,64]]
    l.moves[t]=[['auxBend','x',-41,52]]
    l.words.auxBend=['先を曲げる','上へ','下へ']
    l.chains.push(['body','chest',h,b,t])
    l.handles[t]=h;l.mounts[h]=['chest',h,leg?'leg':'arm']
    for(let i=1;i<6;i++){
      const e=l.poses[i].e
      e[h]=leg?[(i===2?22:i===4?13:0)*k]:[i===1?34:i===5?-22:i*k*4,6]
      e[b]=[leg?i===2?14:0:i*6]
      e[t]=[leg?0:25-i*6]
      if(pair){
        e[h]=[[0,18,-12,7*k,21,-8][i],-3]
        e[b]=[8+4*i]
        e[t]=[i*4-16]
      }
    }
  }
}
export function plan(raw){
  const w=readFusion(raw), human=w.frame==='human'
  const l={w,points:{body:[0,0,0]},chains:[],names:{body:'全身'},words:{},handles:{},mounts:{},faces:[],
    moves:{body:[['bodyPitch','x',-45,45],['bodyYaw','y',-180,180],['bodyRoll','z',-48,48]]},
    poses:['基本姿勢','身構える','突進','振り向く','呼び寄せる','休む'].map(name=>({name,e:{}}))}
  if(w.base==='horse'){
    if(human)torso(l)
    else beast(l)
    horsePlan(l)
  }else if(w.base==='human'||w.base==='talons'){
    if(human)torso(l)
    else beast(l)
    if(w.base==='talons')talonPlan(l)
    else humanLegPlan(l)
  }else if(human!==['snake','fish'].includes(w.base)){
    l.cross=true
    crossPlan(l,beast)
  }else if(human){torso(l);lower(l)}
  else beast(l)
  head(l,'')
  if(w.heads==='three'){head(l,'L');head(l,'R')}
  if(w.limbs!=='none')auxiliary(l)
  if(w.limbs==='arms4')auxiliary(l,'2')
  if(w.wings!=='none')wing(l)
  adjustFrame(l)
  planFore(l)
  return l
}
