import { adaptable, uppers, front, slots, exchange, readFusion, retainPose, valueAt } from './fusion.js'

export { adaptable, uppers }
export const bodies={
  human:['人','human'],paws:['四足獣','wolf'],saur:['四足恐竜','trike'],
  horse:['馬の四脚','human'],talons:['鳥の脚','wolf'],snake:['蛇の胴','wolf'],fish:['魚の尾','wolf']
}
export function pairChange(s,mode,key,value){
  const parent=adaptable(s)
  let w=parent.w
  if(!Object.hasOwn(slots[key].choices,value))return
  const changes={[key]:value}
  if(mode==='upper'&&key==='face')changes.frame=uppers[value]
  if(mode==='head'&&key==='base')changes.frame=bodies[value][1]
  for(const [k,v] of Object.entries(changes)){
    if(valueAt(w,k)===v)continue
    w=exchange(w,k,v)
    if(!w)return
  }
  if((mode==='upper'&&key==='face'||mode==='head'&&key==='base')&&w.frame!=='human'){
    const fore=front[value]??'legs'
    if(fore!==valueAt(w,'fore')){
      w=exchange(w,'fore',fore)
      if(!w)return
    }
  }
  return retainPose(parent,w)
}
export const frameWord={wolf:'獣',trike:'恐竜',human:'人'}
export function pairText(w,mode,key){
  const {face,base,frame}=w
  const head=slots.face.choices[face],legs=slots.base.choices[base]
  if(key==='face')return mode==='upper'&&uppers[face]!==frame?head+'・'+frameWord[frame]+'胴':head
  if(mode==='upper')return legs
  return bodies[base][1]===frame?bodies[base][0]:frameWord[frame]+'胴・'+legs
}

// A template contributes only its side of the cut. A pinned optional
// feature wins over the template. The face/torso/base are atomic.
export function inheritPart(s,mode,key,donor){
  const parent=adaptable(s),w=parent.w,other=adaptable(donor),d=other.w
  const head=key==='face',trunk=head===(mode==='upper')
  const raw={...w}
  const fixed=k=>w.locks.includes(k)
  if(fixed(key))return
  if(head){
    raw.face=d.face;raw.headScale=d.headScale
    if(!fixed('heads')&&!fixed('leftFace')&&!fixed('rightFace')){
      raw.heads=d.heads;raw.leftFace=d.leftFace;raw.rightFace=d.rightFace
    }else if(w.heads==='three'){
      raw.leftFace=valueAt(w,'leftFace');raw.rightFace=valueAt(w,'rightFace')
    }
  }else{
    raw.base=d.base;raw.reach=d.reach;raw.tailScale=d.tailScale
    if(!fixed('fin'))raw.fin=d.fin
  }
  if(trunk){
    if(!fixed('frame'))for(const k of ['frame','clavicle','girth','span','back','ribs'])raw[k]=d[k]
    if(!fixed('fore'))raw.fore=d.fore
    if(!fixed('limbs'))raw.limbs=d.limbs
    if(!fixed('wings')){raw.wings=d.wings;raw.wingScale=d.wingScale}
    if(!fixed('skin'))for(const k of ['nature','growth','density','enamel'])raw[k]=d[k]
  }
  const next=readFusion(raw)
  if(w.locks.some(k=>!next.locks.includes(k)||valueAt(w,k)!==valueAt(next,k)))return
  const result=retainPose(parent,next)
  if(trunk&&!fixed('skin')){
    result.c=other.c
    if(other.t)result.t=other.t
    else delete result.t
  }
  return result
}
