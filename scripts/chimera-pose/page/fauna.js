// Models with their own joint graph. Shape data in links is always numeric.
import { isFusion, knobs, readFusion } from './fusion.js'
import { plan as fusion } from './fusion-plan.js'
import { isQuad } from './quad-layout.js'
import { plan as bird } from './bird-plan.js'
import { plan as snake } from './snake-plan.js'
import { plan as fish } from './fish-plan.js'

export const types = {
  bird:{plan:bird, title:'鳥型',name:'ワシ',seed:74291,c:'stone',t:'fur',
    knobs:{span:'翼の長さ',girth:'胸の厚み',headScale:'頭の大きさ',tailScale:'尾羽の長さ',leg:'脚の長さ',beak:'くちばし'},
    hint:'翼の左右を別々に動かせます。大きな点を引くと、付け根から連動します。', action:'翼をつかんで動かす'},
  snake:{plan:snake,title:'蛇型',name:'コブラ',seed:37452,c:'moss',
    knobs:{span:'胴の長さ',girth:'胴の太さ',headScale:'頭の大きさ',tailScale:'尾の長さ',hood:'首の広がり',fang:'牙の長さ'},
    hint:'頭や胴の大きな点を引くと、背骨が連動して曲がります。上からも見てみましょう。',action:'胴をつかんで曲げる'},
  fish:{plan:fish,title:'魚型',name:'サメ',seed:86991,c:'deep',t:'smooth',
    knobs:{span:'胴の長さ',girth:'体の厚み',headScale:'頭の大きさ',tailScale:'尾びれ',fin:'胸びれ',crest:'背びれ'},
    hint:'大きな点を引いて尾や胸びれを動かせます。下あごや背びれも個別に調整できます。',action:'ひれと尾を動かす'}
}
export const isSpecies = w=>Object.hasOwn(types,w?.id)
export const isAnimal = w=>isQuad(w)||isSpecies(w)
export function dimensions(w) {
  if(isFusion(w))return readFusion(w)
  const out={}
  for (const k of Object.keys(types[w.id].knobs))
    out[k]=Number.isFinite(w[k])?Math.max(.75,Math.min(1.25,w[k])):1
  return out
}
export const animals=Object.fromEntries(Object.entries(types).map(([id,{seed,c,t}])=>
  [id,{r:{},w:{id,seed,generation:0,ridge:1,...dimensions({id})},c,...(t?{t}:{}),k:'hide'}]))
types.fusion={plan:fusion,title:'キメラ',knobs,hint:'大きな点を引くと、付け根から連動します。重なる点は関節の一覧からも選べます。',action:'合体した体を動かす'}
let recent, latest
const defaults=new Map()
export function reference(id,w){
  if(id==='fusion'){
    if(w!==recent){recent=w;latest=fusion(w)}
    return latest
  }
  if(!defaults.has(id))defaults.set(id,types[id].plan(animals[id].w))
  return defaults.get(id)
}
export function variations(w){
  return [...Object.values(types[w.id].knobs), '細身','重厚','混合']
}
export function variant(parent,slot,nonce){
  const s=structuredClone(parent),w=s.w
  w.seed=1+((Math.imul(nonce,1664525)+Math.imul(slot+1,1013904223))>>>0)%2147483646
  w.generation=Math.min(Number.MAX_SAFE_INTEGER,1+(w.generation||0))
  let seed=w.seed
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  Object.keys(types[w.id].knobs).forEach((k,i)=>{
    const z=slot===i ? 1.21+.04*rand() : i===1 && slot===6 ? .75 : i===1 && slot===7 ? 1.25 :
      slot===8 ? .75+.5*rand() : w[k]+.32*(rand()-.5)
    w[k]=Math.max(.75,Math.min(1.25,Math.round(z*100)/100))
  })
  return s
}
