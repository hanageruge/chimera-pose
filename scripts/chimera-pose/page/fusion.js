import { natural, natureTypes } from './quad-layout.js'
// Recipes contain only choices and dimensions. Derived geometry and images never enter a link.
export const isFusion=w=>w?.id==='fusion'
export const stations={
  frame:{title:'胴体',choices:{wolf:'獣',trike:'恐竜',human:'人型'},knobs:['girth','span']},
  face:{title:'頭',choices:{human:'人',bird:'ワシ',wolf:'オオカミ',snake:'コブラ',fish:'サメ',wyrm:'竜'},knobs:['headScale']},
  base:{title:'下半身',choices:{paws:'獣脚',saur:'恐竜脚',snake:'蛇',fish:'魚'},knobs:['tailScale','reach']},
  wings:{title:'背中',choices:{none:'翼なし',bird:'羽の翼',bat:'竜の翼'},knobs:['wingScale']},
  limbs:{title:'追加の肢',choices:{none:'なし',claws:'鉤爪の腕',legs:'獣の脚'},knobs:[]},
  heads:{title:'頭の数',choices:{one:'1つ',three:'3つ'},knobs:[]}
}
export const mutationModes={all:'完全変異',parts:'部位変異',bones:'骨格変異',size:'小変異',skin:'素材変異'}
export const locks={...Object.fromEntries(Object.entries(stations).map(([k,x])=>[k,x.title])),skin:'色と外皮'}
export const knobs={girth:'胴の太さ',span:'胴の長さ',headScale:'頭の大きさ',reach:'手足の長さ',wingScale:'翼の長さ',tailScale:'尾の長さ'}
export const breeds={
  griffin:['グリフォン','wolf','bird','paws','bird','none','one','rust','fur'],
  lamia:['ラミア','human','human','snake','none','none','one','moss','scales'],
  mermaid:['人魚','human','human','fish','none','none','one','deep','smooth'],
  drake:['有翼竜','trike','wyrm','saur','bat','none','one','moss','scales'],
  cerberus:['ケルベロス','wolf','wolf','paws','none','none','three','stone','fur'],
  hydra:['ヒュドラ','trike','snake','saur','none','none','three','violet','scales']
}
export const options=(w,key)=>{
  const human=w.frame==='human'
  if(key==='base')return human?['snake','fish']:['paws','saur']
  if(key==='face')return Object.keys(stations.face.choices).filter(v=>v!=='human'||human)
  if(key==='limbs')return human?['none','claws']:['none','claws','legs']
  return Object.keys(stations[key].choices)
}
export const signature=w=>Object.keys(stations).map(k=>w[k]).join('.')
export const breedId=w=>Object.keys(breeds).find(id=>breeds[id].slice(1,7).join('.')===signature(w))
export const title=w=>breeds[breedId(w)]?.[0]??'キメラ'
export function readFusion(w){
  const out={id:'fusion',seed:w.seed,generation:Number.isSafeInteger(w.generation)&&w.generation>0?w.generation:0,ridge:1}
  for(const k of Object.keys(stations)){
    const list=options(out,k)
    out[k]=list.includes(w[k])?w[k]:list[0]
  }
  for(const k of Object.keys(knobs))out[k]=Number.isFinite(w[k])?Math.max(.75,Math.min(1.25,w[k])):1
  // Keep the crown and armour together when replacing just the tail.
  out.enamel=['jade','ruby'].includes(w.enamel)?w.enamel:out.base==='fish'?'jade':'ruby'
  out.mode=Object.hasOwn(mutationModes,w.mode)?w.mode:'all'
  out.locks=Object.keys(locks).filter(k=>Array.isArray(w.locks)&&w.locks.includes(k))
  return Object.assign(out,natural(w))
}
export function presetFusion(id){
  const [,frame,face,base,wings,limbs,heads,c,t]=breeds[id]
  return {r:{},w:readFusion({id:'fusion',frame,face,base,wings,limbs,heads,seed:49561+Object.keys(breeds).indexOf(id)*3571}),k:'hide',c,...(t!=='scales'?{t}:{})}
}
// A change between upright and horizontal spines needs a compatible lower body.
// A pin protects the selected module AND the dimensions intrinsic to that module.
export function exchange(w,key,value) {
  if(!Object.hasOwn(stations,key)||!options(w,key).includes(value)||w.locks.includes(key))return
  const next=readFusion({...w,[key]:value})
  if(w.locks.some(k=>k!=='skin'&&w[k]!==next[k]))return
  return next
}
export const usableKnobs=w=>Object.keys(knobs).filter(k=>k!=='wingScale'||w.wings!=='none')
const colours=['deep','rust','moss','violet','bone','stone']
const textures=['fur','scales','smooth',...Object.keys(natureTypes).filter(k=>k!=='none')]
export function familyKey(w){return 'fusion/'+signature(w)}
export function retainPose(s,w){
  const before=s.w
  const next={...s,w}
  if(!s.e)return next
  const e={}
  for(const [j,v] of Object.entries(s.e)){
    if(before.frame!==w.frame && !/^(wing|skull|bite|nape)/.test(j))continue
    if(before.base!==w.base && /^(spine|caudal|tail|dorsal|pec|vent|mirror|root)/.test(j))continue
    if(before.wings!==w.wings && /^wing/.test(j))continue
    if(before.face!==w.face && /^(jaw|bite)/.test(j))continue
    if(before.limbs!==w.limbs && /^aux/.test(j))continue
    if(before.heads!==w.heads && /^(skull|bite|nape)/.test(j))continue
    e[j]=v.slice()
  }
  if(Object.keys(e).length)next.e=e
  else delete next.e
  return next
}
export function unlocked(w,mode=w.mode){
  const keys=Object.keys(stations).filter(k=>!w.locks.includes(k))
  const dimensions=keys.flatMap(k=>stations[k].knobs).filter(k=>usableKnobs(w).includes(k))
  const swaps=keys.filter(k=>options(w,k).some(v=>v!==w[k]&&exchange(w,k,v)))
  const parts=swaps.filter(k=>['frame','face','base','wings'].includes(k))
  const bones=swaps.filter(k=>['heads','limbs','wings'].includes(k))
  const surface=!w.locks.includes('skin')
  return {dimensions,parts,bones,surface,ready:({all:!!(dimensions.length||swaps.length||surface),size:!!dimensions.length,parts:!!parts.length,bones:!!bones.length,skin:surface})[mode]}
}
export function children(s,nonce){
  const parent=s.w,mode=parent.mode,{dimensions,parts,bones,surface,ready}=unlocked(parent)
  if(!ready)return []
  let z=(nonce^parent.seed)>>>0
  const rand=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296)
  const pick=xs=>xs[Math.floor(rand()*xs.length)]
  const out=[],seen=new Set()
  for(let attempt=0;attempt<500&&out.length<9;attempt++){
    const n=out.length
    let w=structuredClone(parent),c=s.c,t=s.t??'scales'
    const keys=mode==='bones'?bones:mode==='parts'?parts:mode==='all'?[...new Set([...parts,...bones])]:[]
    if(keys.length){
      const start=(n+Math.floor(attempt/9))%keys.length
      for(let i=0;i<keys.length;i++){
        if(i&&rand()>(mode==='all'?.43:.36))continue
        const key=keys[(i+start)%keys.length]
        const valid=options(w,key).filter(v=>v!==parent[key]&&exchange(w,key,v))
        if(valid.length)w=exchange(w,key,pick(valid))
      }
    }
    if(mode==='size'||mode==='all'){
      const active=dimensions.filter(k=>usableKnobs(w).includes(k))
      for(let i=0;i<active.length;i++){
        const k=active[i]
        if(mode==='size'&&i!==n%active.length&&rand()>.25)continue
        const delta=(rand()<.5?-1:1)*(.06+.17*rand())
        w[k]=Math.max(.75,Math.min(1.25,Math.round(100*(w[k]+delta))/100))
      }
    }
    if(surface&&(mode==='skin'||mode==='all')){
      c=pick(colours)
      const finish=mode==='skin'&&attempt<textures.length?textures[(attempt*5+(nonce>>>0))%textures.length]:pick(textures)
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
    seen.add(key)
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
  const changes=Object.keys(stations).filter(k=>before[k]!==w[k]).map(k=>k==='heads'?'頭'+stations[k].choices[w[k]]:stations[k].choices[w[k]])
  if(changes.length)return changes.slice(0,2).join('・')
  if(parent.c!==child.c||parent.t!==child.t||before.nature!==w.nature)return words.hides[child.c]+'・'+(natureTypes[w.nature]??words.surfaces[child.t??'scales'])
  const k=usableKnobs(w).sort((a,b)=>Math.abs(w[b]-before[b])-Math.abs(w[a]-before[a]))[0]
  return knobs[k]+' '+Math.round(w[k]*100)+'%'
}
