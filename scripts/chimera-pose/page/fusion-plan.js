import { quadLayout } from './quad-layout.js'
import { quadChains, controls } from './quad-rig.js'
import { quadPoses } from './quad-poses.js'
import { extend as torso } from './fusion-human-plan.js'
import { extend as lower } from './fusion-tail-plan.js'
import { extend as wing } from './fusion-wing-plan.js'
import { readFusion } from './fusion.js'

// Normalized sockets are at the back of the skull. The jaw is always local
// to that skull, even on the two secondary necks.
const headSpec={
  bird:[1.34,-.049,.117,33],wolf:[1,-.048,.055,40],
  snake:[1,-.046,.071,44],wyrm:[1.19,-.046,.071,43],fish:[.50,-.063,.158,38]
}
const plus=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z]
const label={body:'骨盤と全身',chest:'背骨と胸',neck:'首の付け根',head:'頭',jaw:'下あご',shoulder:'前脚の肩',elbow:'前脚の肘',wrist:'手根',fingers:'前足先',hip:'後脚の股関節',knee:'後脚の膝',ankle:'後脚の飛節',toes:'後ろ足先',tail0:'尾の根元',tail1:'尾の中ほど',tail2:'尾の先'}
function beast(l) {
  const {w}=l,d=w.frame==='trike',heavy=w.base==='saur'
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
function head(l,s) {
  const {w,points:p}=l, human=w.frame==='human',d=w.frame==='trike'
  const face=w.face==='human'?'snake':w.face
  const [scale,y,z,open]=headSpec[face]
  const size=scale*w.headScale*(human?.618:d?1.48:1)*(s?.84:1)
  const h=s?'skull'+s:'head', j=s?'bite'+s:'jaw'
  if(s){
    const side=s==='L'?1:-1, n='nape'+s, prefix=side>0?'左の':'右の'
    const wide=(d?.56:human?.31:.417)*Math.max(.88,w.headScale)
    p[n]=plus(p.chest,side*wide*.32,human?.155*w.span:.08,human?.025:.32*w.span)
    p[h]=plus(p.head,side*wide,human?.091:d?.226:.014,human?.16:-.175)
    l.chains.push(['body','chest',n,h,j])
    l.names[n]=prefix+'追加の首';l.names[h]=prefix+'頭';l.names[j]=prefix+'下あご'
    l.moves[n]=[['neckBend','x',-27,26],['neckTurn',side>0?'y':'-y',-18,44],['neckLean',side>0?'z':'-z',-17,17]]
    l.moves[h]=[['neckBend','x',-31,34],['neckTurn',side>0?'y':'-y',-22,46],['neckLean',side>0?'z':'-z',-21,21]]
    l.mounts[n]=['chest',n,'neck'];l.handles[h]=n
    for(let i=1;i<6;i++){
      const e=l.poses[i].e
      e[n]=[[-9,8,-10,3,12][i-1],6+2*side]
      e[h]=[side*(i+3),i===3?side*18:10]
      e[j]=[i===1?open-4:i===4?open-10:4]
    }
  }else{
    if(w.face==='human')return
    if(w.face==='bird')l.names.jaw='下のくちばし'
    for(let i=1;i<6;i++){
      const e=l.poses[i].e
      if(human)e.head=[-6,i===3?18:-5]
      e.jaw=[i===1?open-2:i===4?Math.round(open*.56):i===5?0:8]
    }
  }
  p[j]=plus(p[h],0,y*size,z*size)
  l.moves[j]=[['jaw','x',0,open]]
  l.faces.push({s,face,size,h,j})
}
function auxiliary(l) {
  const {w,points:p}=l,leg=w.limbs==='legs',human=w.frame==='human',d=w.frame==='trike'
  const scale=human?.81:d?1.16:1
  for(const side of ['L','R']){
    const k=side==='L'?1:-1,h='auxRoot'+side,b='auxBend'+side,t='auxTip'+side
    const root=leg?[k*(d?.33:.21)*w.girth,p.chest[1]-.11,-.045]:
      plus(p.chest,k*(human?.124:d?.282:.163)*w.girth,human?.008:.024,human?.008:.185*w.span)
    p[h]=root
    p[b]=leg?[root[0]*1.38,root[1]*.55,-.182]:plus(root,k*.321*scale,-.147*scale,.14*scale)
    p[t]=leg?[root[0]*1.46,.067,.045]:plus(p[b],k*.118*scale,.119*scale,.299*scale)
    const prefix=(k>0?'左':'右')+(leg?'の中脚':'の追加腕')
    l.names[h]=prefix+'の付け根';l.names[b]=prefix+(leg?'の膝':'の肘');l.names[t]=prefix+(leg?'の足先':'の爪')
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
    }
  }
}
export function plan(raw){
  const w=readFusion(raw), human=w.frame==='human'
  const l={w,points:{body:[0,0,0]},chains:[],names:{body:'全身'},words:{},handles:{},mounts:{},faces:[],
    moves:{body:[['bodyPitch','x',-45,45],['bodyYaw','y',-180,180],['bodyRoll','z',-48,48]]},
    poses:['基本姿勢','身構える','突進','振り向く','呼び寄せる','休む'].map(name=>({name,e:{}}))}
  if(human){torso(l);lower(l)}
  else beast(l)
  head(l,'')
  if(w.heads==='three'){head(l,'L');head(l,'R')}
  if(w.limbs!=='none')auxiliary(l)
  if(w.wings!=='none')wing(l)
  return l
}
