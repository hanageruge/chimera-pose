// Original, stylized proportions in metres. +Z faces forward, +X is animal left.
// Keys double as pose channel names. No human skeleton, angles or skin are used.
export const isQuad = w => w?.id === 'wolf' || w?.id === 'trike'
export const quadRanges = {
  span: [.8,1.36], girth: [.79,1.27], leg: [.78,1.24], neckScale: [.75,1.5],
  headScale: [.75,1.28], tailScale: [.6,1.42], hornScale: [.45,1.7], ridge: [0,2]
}
export function quadTraits(w) {
  const out = {}
  for (const [k,[lo,hi]] of Object.entries(quadRanges)) {
    const n = w[k]
    out[k] = Number.isFinite(n) ? Math.max(lo, Math.min(hi,n)) : k==='ridge' ? (w.id==='wolf' ? 1.25 : 1.4) : 1
  }
  return out
}
export const natureTypes = {none:'元の外皮',rock:'岩石',crystal:'結晶',roots:'樹木',
  skin:'素肌',pelt:'長い毛',plume:'羽毛',shell:'甲殻',decay:'腐敗',specter:'霊体',ice:'氷',lava:'溶岩'}
export const hasRelief=k=>['rock','crystal','roots','pelt','plume'].includes(k)
export const natureRanges = {density:[.25,1], growth:[.55,1.5]}
export function natural(w) {
  if (!Object.hasOwn(natureTypes,w.nature)||w.nature==='none') return {}
  if (!['fusion','bird','snake','fish'].includes(w.id)&&!['rock','crystal','roots'].includes(w.nature)) return {}
  const result={nature:w.nature}
  if(!hasRelief(w.nature))return result
  for(const [key,[lo,hi]] of Object.entries(natureRanges)) {
    result[key]=Number.isFinite(w[key]) ? Math.max(lo,Math.min(hi,w[key])) : key==='density'?.75:1
  }
  return result
}
export function quadLayout(w, layer) {
  const dino = w.id==='trike', traits = quadTraits(w)
  const { girth, leg, span, neckScale, headScale, tailScale } = traits
  const front = (dino?.67:.53)*span, back = -(dino?.65:.54)*span
  const lift = (leg-1)*(dino?.8:.73), half = (dino?.32:.19)*girth
  const p = {
    body: [0,(dino?1.03:.85)+lift,back], chest: [0,(dino?1.06:.91)+lift,.02*span],
    neck: [0,(dino?1.1:.96)+lift,front+.02]
  }
  const at = (a,b,c) => a.map((v,i)=>v+b[i]*c)
  p.head = at(p.neck,dino?[0,-.01,.46]:[0,.25,.42], neckScale)
  p.jaw = at(p.head,dino?[0,-.11,.12]:[0,-.048,.055],headScale)
  p.tail0 = at(p.body, dino?[0,.04,-.27]:[0,.015,-.19],1)
  // Short legs and long tails can be combined without lowering the neutral tip below the paws.
  const tail = (y,z) => at(p.tail0,[0,y*Math.min(1,leg/tailScale),z],tailScale)
  p.tail1 = dino?tail(-.09,-.47):tail(-.21,-.32)
  p.tail2 = dino?tail(-.24,-.92):tail(-.44,-.54)
  const tailTip = dino?tail(-.32,-1.54):tail(-.47,-.84)
  const footY = dino?.078:.055
  for(const s of ['L','R']) {
    const x = s==='L'?half:-half
    const legPoint = (wide,y,z) => [x*wide,footY+(y-footY)*leg,z]
    p['shoulder'+s] = [x,(dino?.82:.76)+lift,front]
    p['elbow'+s] = legPoint(dino?1.2:1.045,dino?.5:.47,front-(dino?.135:.15))
    p['wrist'+s] = legPoint(1.02,dino?.135:.15,front+.05)
    p['fingers'+s] = legPoint(1.02,footY,front+.07)
    p['hip'+s] = [x*.97,(dino?.92:.8)+lift,back]
    p['knee'+s] = legPoint(1.08,dino?.56:.51,back+(dino?.18:.22))
    p['ankle'+s] = legPoint(1,dino?.26:.24,back-(dino?.1:.14))
    p['toes'+s] = legPoint(1,footY,back-.07)
  }
  return {dino, points:p, ids:Object.keys(p), tailTip, footY, layer:layer??(dino?'plate':'mane'),seed:w.seed??1, ...traits, ...natural(w)}
}

const quad = (id,seed,c,t) => ({
  r:{}, w:{id,seed,generation:0,...quadTraits({id})}, c, ...(t?{t}:{}), k:'hide'
})
export const QUADS = {wolf:quad('wolf',53901,'stone','fur'),trike:quad('trike',15457,'moss')}
export const quadLabels = {
  span:'胴の長さ', girth:'胴の太さ', leg:'脚の長さ', neckScale:'首の長さ',
  headScale:'頭の大きさ', tailScale:'尾の長さ', hornScale:'角の長さ', ridge:'背中の突起'
}
export const quadVariants = ['長い胴','大きな胸','長い脚','長い首','大きな頭','長い尾','大きな角','背中の突起','低い姿勢']
export function quadChild(parent,slot,seed) {
  const s=structuredClone(parent), w=s.w
  w.seed=1+((Math.imul(seed,1664525)+Math.imul(slot+1,1013904223))>>>0)%2147483646
  w.generation=Math.min(Number.MAX_SAFE_INTEGER,1+(w.generation||0))
  let z=w.seed
  const rnd=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296)
  const v=quadTraits(w)
  Object.keys(quadRanges).forEach((key,i)=>{
    const [lo,hi]=quadRanges[key]
    const factor=slot===i? .85+.15*rnd() : slot===8 && key==='leg' ? .04 : (v[key]-lo)/(hi-lo)+.42*(rnd()-.5)
    w[key]=Math.round((lo+(hi-lo)*Math.min(1,Math.max(0,factor)))*100)/100
  })
  return s
}
