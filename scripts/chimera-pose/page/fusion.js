import { natural, natureTypes } from './quad-layout.js'
// Recipes contain only choices and dimensions. Derived geometry and images never enter a link.
export const isFusion=w=>w?.id==='fusion'
export const stations={
  frame:{title:'胴体',choices:{wolf:'獣',trike:'恐竜',human:'人型'},knobs:['girth','span','clavicle']},
  face:{title:'頭',choices:{
    human:'人',bird:'ワシ',wolf:'オオカミ',snake:'コブラ',fish:'サメ',wyrm:'竜',
    deer:'シカ',mandrill:'マンドリル',baboon:'ヒヒ',gorilla:'ゴリラ',mammoth:'マンモス',triceratops:'トリケラトプス',bull:'牛'
  },knobs:['headScale']},
  base:{title:'下半身',choices:{human:'人の脚',paws:'獣脚',saur:'恐竜脚',talons:'鳥の脚',snake:'蛇の胴',fish:'魚の尾',horse:'馬の四脚'},knobs:['tailScale','reach']},
  wings:{title:'背中',choices:{none:'翼なし',bird:'羽の翼',bat:'竜の翼'},knobs:['wingScale']},
  limbs:{title:'追加の肢',choices:{none:'なし',arms:'人の腕＋2本',claws:'鉤爪の腕',legs:'獣の脚',arms4:'人の腕＋4本'},knobs:[]},
  heads:{title:'頭の数',choices:{one:'1つ',three:'3つ'},knobs:[]}
}
// Keep the six original fields in the pose key for existing saved poses.
const faces=stations.face.choices
export const slots={
  frame:stations.frame,face:stations.face,base:stations.base,wings:stations.wings,
  fore:{title:'前脚',choices:{legs:'前脚',feathers:'鳥の前翼',fins:'魚の胸びれ',none:'前脚なし'},knobs:[]},
  fin:{title:'尾の先',choices:{plain:'元の形',fish:'魚の尾びれ',bird:'鳥の尾羽',sting:'サソリの毒針'},knobs:[]},
  limbs:stations.limbs,heads:stations.heads,
  leftFace:{title:'左の頭',choices:faces,knobs:[]},rightFace:{title:'右の頭',choices:faces,knobs:[]}
}
const sideKey=k=>k==='leftFace'||k==='rightFace'
const sideDefault=w=>w.face==='human'?'snake':w.face
export const valueAt=(w,key)=>w[key]??(sideKey(key)?sideDefault(w):key==='fin'?'plain':key==='fore'?'legs':undefined)
export const coreCount=Object.values(stations).reduce((n,x)=>n*Object.keys(x.choices).length,1)
export const mutationModes={all:'完全変異',parts:'部位変異',bones:'骨格変異',size:'小変異',skin:'素材変異'}
export const locks={...Object.fromEntries(Object.entries(slots).map(([k,x])=>[k,x.title])),skin:'色と外皮'}
export const knobs={girth:'胴の太さ',span:'胴の長さ',clavicle:'鎖骨・肩幅',headScale:'頭の大きさ',reach:'手足の長さ',wingScale:'翼の長さ',tailScale:'尾の長さ'}
export const breeds={
  griffin:['グリフォン','wolf','bird','paws','bird','none','one','rust','fur'],
  lamia:['ラミア','human','human','snake','none','none','one','moss','scales'],
  mermaid:['人魚','human','human','fish','none','none','one','deep','smooth'],
  drake:['有翼竜','trike','wyrm','saur','bat','none','one','moss','scales'],
  cerberus:['ケルベロス','wolf','wolf','paws','none','none','three','stone','fur'],
  hydra:['ヒュドラ','trike','snake','saur','none','none','three','violet','scales']
}
export function options(w,key){
  if(sideKey(key)&&w.heads!=='three'||key==='fore'&&w.frame==='human')return []
  return Object.keys(slots[key].choices)
}
const core=w=>Object.keys(stations).map(k=>w[k]).join('.')
export const signature=w=>core(w)+(w.heads==='three'?'.'+valueAt(w,'leftFace')+'.'+valueAt(w,'rightFace'):'')+'.'+valueAt(w,'fin')+(w.fore?'.'+w.fore:'')
export const breedId=w=>Object.keys(breeds).find(id=>breeds[id].slice(1,7).join('.')===core(w)&&!w.fin&&!w.fore&&
  (w.heads==='one'||['leftFace','rightFace'].every(k=>valueAt(w,k)===sideDefault(w))))
export const title=w=>breeds[breedId(w)]?.[0]??'キメラ'
export function readFusion(w){
  const out={id:'fusion',seed:w.seed,generation:Number.isSafeInteger(w.generation)&&w.generation>0?w.generation:0,ridge:1}
  for(const k of Object.keys(stations)){
    const list=options(out,k)
    out[k]=list.includes(w[k])?w[k]:k==='base'?(out.frame==='human'?'snake':'paws'):list[0]
  }
  if(w.fore!=='legs'&&options(out,'fore').includes(w.fore))out.fore=w.fore
  if(w.fin!=='plain'&&options(out,'fin').includes(w.fin))out.fin=w.fin
  if(out.heads==='three')for(const key of ['leftFace','rightFace']){
    const face=Object.hasOwn(faces,w[key])?w[key]:sideDefault(out)
    if(face!==sideDefault(out))out[key]=face
  }
  for(const k of Object.keys(knobs))out[k]=Number.isFinite(w[k])?Math.max(.75,Math.min(1.25,w[k])):1
  for(const k of ['back','ribs'])if(Number.isInteger(w[k])&&w[k]>0)out[k]=Math.min(6,w[k])
  // Keep the crown and armour together when replacing just the tail.
  out.enamel=['jade','ruby'].includes(w.enamel)?w.enamel:out.base==='fish'?'jade':'ruby'
  out.mode=Object.hasOwn(mutationModes,w.mode)?w.mode:'all'
  out.locks=Object.keys(locks).filter(k=>(k==='skin'||options(out,k).length)&&Array.isArray(w.locks)&&w.locks.includes(k))
  return Object.assign(out,natural(w))
}
// Direct example and a safe entry point from any of the separate editors.
// A legacy pose never drives unrelated joints in a different skeleton.
export function sharkWalker(){
  const s=presetFusion('mermaid')
  s.w=readFusion({...s.w,face:'fish',base:'human',headScale:1.17,girth:1.04})
  s.e={jaw:[12],chest:[6,-10],neck:[-5,10],shoulderL:[23,7],elbowL:[27],shoulderR:[-13,12],elbowR:[14],hipL:[10,5],kneeL:[11],ankleL:[-1,-5],hipR:[-6,5],kneeR:[0],ankleR:[-6,-5]}
  return s
}
// Selecting an upper half sets the pectoral frame, including the shoulders
// and forelimbs. Selecting a head only replaces the skull at the neck.
export const uppers={
  human:'human', triceratops:'trike', wolf:'wolf', bull:'wolf', bird:'wolf',
  fish:'wolf', snake:'wolf', wyrm:'trike', deer:'wolf', mammoth:'trike',
  gorilla:'human', mandrill:'human', baboon:'human'
}
export const front={bird:'feathers',fish:'fins',snake:'none',talons:'feathers'}
const source={
  wolf:['wolf','paws'], trike:['triceratops','saur'], bird:['bird','talons'],
  snake:['snake','snake'], fish:['fish','fish'], centaur:['human','horse'], minotaur:['bull','human']
}
const mean=v=>typeof v==='object'&&v?((v.L??1)+(v.R??1))/2:v

// Keep a legacy original untouched until the first real exchange. Its local
// joint angles are not applicable to the new rig. Undo restores it intact.
export function adaptable(s){
  if(isFusion(s.w))return s
  const old=s.w??{},id=old.id,r=s.r??{}
  let [face,base]=source[id]??['human','human']
  const head=r.head?.kind
  if(head&&Object.hasOwn(uppers,head)&&!(id==='minotaur'&&head==='deer'))face=head
  const animal=['trike','wolf','bird','snake','fish'].includes(id)
  const frame=animal?uppers[face]:'human'
  const nature=old.nature??({ghost:'specter',zombie:'decay',burrow:'rock',bird:'plume'})[id]
  const w=readFusion({id:'fusion',seed:old.seed||49561,generation:old.generation,face,base,frame,
    wings:'none',fore:front[id],limbs:r.arms?.pairs===3?'arms4':r.arms?.pairs===2?'arms':'none',
    heads:'one',girth:old.girth??r.ribs?.width,span:id==='bird'?1:old.span??r.lumbar?.length,
    headScale:old.headScale??r.head?.size,clavicle:mean(r.clavicle?.length),reach:old.leg??mean(r.upperArm?.length),
    wingScale:id==='bird'?old.span:1,tailScale:old.tailScale??old.barrel??r.tail?.length,
    back:(r.lumbar?.count??5)-5,ribs:(r.ribs?.pairs??10)-10,nature,density:old.density,growth:old.growth})
  return {r:{},x:s.x,s:s.s,o:1,k:s.k??'hide',p:'pose/stand',c:s.c,...(s.t?{t:s.t}:{}),w}
}
export function mixSource(s){
  const parent=adaptable(s)
  return {...parent,w:{...parent.w,mode:'all'}}
}
export function presetFusion(id){
  const [,frame,face,base,wings,limbs,heads,c,t]=breeds[id]
  return {r:{},w:readFusion({id:'fusion',frame,face,base,wings,limbs,heads,seed:49561+Object.keys(breeds).indexOf(id)*3571}),k:'hide',c,...(t!=='scales'?{t}:{})}
}
// All frames accept every lower body. Side-head pins keep their actual species.
// A pin protects the selected module AND the dimensions intrinsic to that module.
export function exchange(w,key,value) {
  if(!Object.hasOwn(slots,key)||!options(w,key).includes(value)||w.locks.includes(key))return
  if(key==='heads'&&value==='one'&&w.locks.some(sideKey))return
  if(key==='frame'&&value==='human'&&w.locks.includes('fore'))return
  const raw={...w,[key]:value}
  if(key==='face'&&w.heads==='three')for(const side of ['leftFace','rightFace'])raw[side]=valueAt(w,side)
  const next=readFusion(raw)
  if(w.locks.some(k=>k!=='skin'&&valueAt(w,k)!==valueAt(next,k)))return
  return next
}
export const usableKnobs=w=>Object.keys(knobs).filter(k=>(k!=='wingScale'||w.wings!=='none')&&(k!=='tailScale'||w.frame!=='human'||w.base!=='human'||!!w.fin))
const colours=['deep','rust','moss','violet','bone','stone']
const textures=['fur','scales','smooth',...Object.keys(natureTypes).filter(k=>k!=='none')]
export function familyKey(w){return 'fusion/'+core(w)+(w.fore?'.'+w.fore:'')+(w.back?'.back'+w.back:'')+(w.fin?'.'+w.fin:'')+(w.leftFace||w.rightFace?'.'+valueAt(w,'leftFace')+'.'+valueAt(w,'rightFace'):'')}
export function retainPose(s,w){
  const before=s.w
  const next={...s,w}
  if(!s.e)return next
  const e={}
  for(const [j,v] of Object.entries(s.e)){
    if(/^spine3[0-5]$/.test(j)&&+j.slice(5)>=30+(w.back||0))continue
    if(before.frame!==w.frame && !/^(wing|skull|bite|nape)/.test(j))continue
    if(before.fore!==w.fore && /^(shoulder|elbow|wrist|fingers|pecFin|pecTip)/.test(j))continue
    if(before.base!==w.base && /^(spine(?!3[0-5])|caudal|tail|dorsal|vent|mirror|root|hip|knee|ankle|toes|talon)/.test(j))continue
    if(before.base!==w.base && w.frame==='human' && /^pec/.test(j))continue
    if(w.frame==='human'&&w.base==='human'&&!w.fin&&/^tail/.test(j))continue
    if(j==='biteL'&&valueAt(before,'leftFace')!==valueAt(w,'leftFace'))continue
    if(j==='biteR'&&valueAt(before,'rightFace')!==valueAt(w,'rightFace'))continue
    if(before.wings!==w.wings && /^wing/.test(j))continue
    if(before.face!==w.face && /^(jaw|bite)/.test(j))continue
    if(before.limbs!==w.limbs && /^aux/.test(j)){
      // The first graft is shared by the two- and four-arm layouts.
      if(![before.limbs,w.limbs].every(v=>v==='arms'||v==='arms4')||/2[LR]$/.test(j))continue
    }
    if(before.heads!==w.heads && /^(skull|bite|nape)/.test(j))continue
    e[j]=v.slice()
  }
  if(Object.keys(e).length)next.e=e
  else delete next.e
  return next
}
export function unlocked(w,mode=w.mode){
  const keys=Object.keys(slots).filter(k=>!w.locks.includes(k)&&options(w,k).length)
  const dimensions=keys.flatMap(k=>slots[k].knobs).filter(k=>usableKnobs(w).includes(k))
  const swaps=keys.filter(k=>options(w,k).some(v=>v!==valueAt(w,k)&&exchange(w,k,v)))
  const parts=swaps.filter(k=>['frame','face','base','wings','fin','fore','leftFace','rightFace'].includes(k))
  const bones=swaps.filter(k=>['heads','limbs','wings'].includes(k))
  const surface=!w.locks.includes('skin')
  return {dimensions,parts,bones,surface,ready:({all:!!(dimensions.length||swaps.length||surface),size:!!dimensions.length,parts:!!parts.length,bones:!!bones.length,skin:surface})[mode]}
}
export function children(s,nonce){
  const parent=s.w,mode=parent.mode,{dimensions,parts,bones,surface,ready}=unlocked(parent)
  if(!ready)return []
  let z=(nonce^parent.seed)>>>0
  // If both torso and lower body are pinned the very first draw picks
  // a head. Spread consecutive nonces over the entire bag from draw one.
  if(mode==='all')z=Math.imul(z,0x9e3779b1)>>>0
  const rand=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296)
  const pick=xs=>xs[Math.floor(rand()*xs.length)]
  // Deal nine distinct heads and cycle through the available lower bodies
  // and torsos before repeating. Pins skip only the corresponding bag.
  function shuffle(a){
    for(let j=a.length-1;j>0;j--){const i=Math.floor(rand()*(j+1));[a[j],a[i]]=[a[i],a[j]]}
    return a
  }
  const bags={}
  function deal(key,list){
    if(!bags[key]?.length)bags[key]=shuffle(list.slice())
    return bags[key].pop()
  }
  function mixed(w){
    for(const key of ['face','frame','base','wings','fin','limbs','heads']){
      if(w.locks.includes(key))continue
      const choices=options(w,key).filter(v=>exchange(w,key,v))
      // Fewer crowded silhouettes; allow wings and extra limbs even on
      // an upright or swimming host, but also give simpler plans a turn.
      if(key==='heads'&&choices.length>1)choices.push('one')
      if(key==='limbs')choices.push('none','none')
      w=exchange(w,key,deal(key,choices))
    }
    if(w.frame!=='human'&&!w.locks.includes('fore')){
      const fore=deal('fore',['legs','legs','legs','feathers','fins','none'])
      w=exchange(w,'fore',fore)
    }
    if(w.heads==='three'){
      const avoid=new Set([w.face])
      for(const key of ['leftFace','rightFace'])if(w.locks.includes(key))avoid.add(valueAt(w,key))
      for(const key of ['leftFace','rightFace'])if(!w.locks.includes(key)){
        const v=pick(options(w,key).filter(v=>!avoid.has(v)))
        w=exchange(w,key,v);avoid.add(v)
      }
    }
    return w
  }
  const out=[],seen=new Set(),structures=new Set([signature(parent)])
  for(let attempt=0;attempt<500&&out.length<9;attempt++){
    const n=out.length
    let w=structuredClone(parent),c=s.c,t=s.t??'scales'
    const keys=mode==='bones'?bones:mode==='parts'?parts:mode==='all'?[...new Set([...parts,...bones])]:[]
    if(mode==='all'&&keys.length){
      w=mixed(w)
      if(attempt<18&&structures.has(signature(w))){
        // Keep the head and lower body just dealt. Resolve repeats with
        // another appendage before consuming either of those bags.
        for(const k of ['fin','limbs','wings','frame']){
          if(w.locks.includes(k))continue
          const alt=options(w,k).map(v=>exchange(w,k,v)).find(x=>x&&!structures.has(signature(x)))
          if(alt){w=alt;break}
        }
        if(structures.has(signature(w)))continue
      }
    }else if(keys.length){
      const start=(n+Math.floor(attempt/9))%keys.length
      for(let i=0;i<keys.length;i++){
        if(i&&rand()>.36)continue
        const key=keys[(i+start)%keys.length]
        const valid=options(w,key).filter(v=>v!==valueAt(parent,key)&&exchange(w,key,v))
        if(valid.length)w=exchange(w,key,pick(valid))
      }
    }
    if(mode==='size'||mode==='all'){
      const active=dimensions.filter(k=>usableKnobs(w).includes(k))
      for(let i=0;i<active.length;i++){
        const k=active[i]
        if(mode==='size'&&i!==n%active.length&&rand()>.25)continue
        if(mode==='all'){
          // Pull exaggerated inherited proportions back towards the new
          // host. Single heads can be larger than a crown of three.
          const ideal=k==='headScale'?(w.heads==='three'?.94:1.04):k==='wingScale'?.94:1
          w[k]=Math.round((.16*w[k]+.84*ideal+(rand()-.5)*.19)*100)/100
          continue
        }
        const delta=(rand()<.5?-1:1)*(.06+.17*rand())
        w[k]=Math.max(.75,Math.min(1.25,Math.round(100*(w[k]+delta))/100))
      }
    }
    if(surface&&(mode==='skin'||mode==='all')){
      c=mode==='all'?deal('palette',colours):pick(colours)
      const finish=mode==='skin'&&attempt<textures.length?textures[(attempt*5+(nonce>>>0))%textures.length]:deal('coat',textures)
      if(Object.hasOwn(natureTypes,finish)){
        const coat=natural({...w,nature:finish})
        delete w.density;delete w.growth
        Object.assign(w,coat)
      }else{
        delete w.nature;delete w.density;delete w.growth
        t=finish
      }
    }
    const fingerprint=(x,col,texture)=>JSON.stringify([signature(x),...usableKnobs(x).map(k=>x[k]),col,x.nature??texture])
    const key=fingerprint(w,c,t)
    if(key===fingerprint(parent,s.c,s.t??'scales')||seen.has(key))continue
    seen.add(key);structures.add(signature(w))
    w.generation=Math.min(Number.MAX_SAFE_INTEGER,parent.generation+1)
    const child=retainPose(s,w)
    child.c=c
    if(t==='scales')delete child.t
    else child.t=t
    if(mode==='skin'||mode==='all')child.k='hide'
    out.push(child)
  }
  return out
}
export function labelChild(parent,child,words) {
  const w=child.w,before=parent.w
  if(before.mode==='all'&&signature(before)!==signature(w)&&!before.locks.includes('face')&&!before.locks.includes('base')){
    return faces[w.face]+' × '+slots.base.choices[w.base]
  }
  const changes=Object.keys(slots).filter(k=>options(w,k).length&&valueAt(before,k)!==valueAt(w,k)).map(k=>k==='heads'?'頭'+slots[k].choices[w[k]]:slots[k].choices[valueAt(w,k)])
  if(changes.length)return changes.slice(0,2).join('・')
  if(parent.c!==child.c||parent.t!==child.t||before.nature!==w.nature)return words.hides[child.c]+'・'+(natureTypes[w.nature]??words.surfaces[child.t??'scales'])
  const k=usableKnobs(w).sort((a,b)=>Math.abs(w[b]-before[b])-Math.abs(w[a]-before[a]))[0]
  return knobs[k]+' '+Math.round(w[k]*100)+'%'
}
