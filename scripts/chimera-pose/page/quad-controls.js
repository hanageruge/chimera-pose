import { isFusion, stations } from './fusion.js'
import { animals, types, isSpecies, isAnimal, dimensions } from './fauna.js'
import { QUADS, quadLabels, quadRanges, quadTraits, isQuad, natural, natureTypes, natureRanges, hasRelief } from './quad-layout.js'
import { quadPoses, quadPoseNames } from './quad-poses.js'
import { W } from './words.js'

// Keep the animal editor separate from the human proportions and pose library.
export function fourControls({$,el,press,get,change,begin,commit,ask,show,select,pose}) {
  const shapes = $('quadForms'), pick=$('quadPoses')
  const forms=Object.keys({...QUADS,...animals})
  for(const id of forms) {
    const button=el('button',{type:'button',onclick:()=>select(id)},el('b',{textContent:W.races[id]}),
      el('small',{textContent:types[id]?.name??(id==='wolf'?'オオカミ':'トリケラトプス')}))
    button.dataset.quad=id; shapes.append(button)
  }
  const toHuman=$('showHumans')
  toHuman.onclick=()=>{
    $('species').hidden=!$('species').hidden
    toHuman.setAttribute('aria-expanded',!$('species').hidden)
  }
  $('goJoints').onclick=()=>pose()
  $('quadReset').onclick=()=>change(()=>{
    const s=get()
    if(isFusion(s.w)){
      if(!s.w.locks.includes('frame')){delete s.w.back;delete s.w.ribs;trimBack(s)}
      for(const [key,part] of Object.entries(stations)){
        if(!s.w.locks.includes(key))for(const k of part.knobs)s.w[k]=1
      }
      fitPose()
      return
    }
    s.w=isSpecies(s.w)?{...structuredClone(animals[s.w.id].w),...natural(s.w)}:{...structuredClone(QUADS[s.w.id].w),...natural(s.w)}; fitPose()
  })
  const items=$('quadNature')
  for (const [key,label] of Object.entries(natureTypes)) {
    const b=el('button',{type:'button',textContent:label,onclick:()=>change(()=>{
      const s=get(),w=s.w
      if(w.locks?.includes('skin'))return
      s.k='hide'
      if(key==='none') {delete w.nature;delete w.density;delete w.growth}
      else {
        const coat=natural({...w,nature:key})
        delete w.density;delete w.growth
        Object.assign(w,coat)
      }
    })})
    b.dataset.nature=key; (['none','rock','crystal','roots'].includes(key)?items:$('otherCoats')).append(b)
  }
  function trimBack(s){
    for(let i=s.w.back||0;i<6;i++)if(s.e)delete s.e['spine'+(30+i)]
  }
  const boneSliders=['back','ribs'].map(key=>{
    const input=$('shape-'+key),out=input.nextElementSibling
    const update=()=>{out.textContent='＋'+input.value+(key==='back'?'個':'対');input.setAttribute('aria-valuetext',out.textContent)}
    input.oninput=()=>{
      const s=get()
      if(!isFusion(s.w)||s.w.locks.includes('frame'))return
      begin()
      if(+input.value)s.w[key]=+input.value
      else delete s.w[key]
      update();ask(true)
    }
    input.onchange=()=>{trimBack(get());commit();show();ask(false)}
    return w=>{input.disabled=w.locks.includes('frame');input.value=w[key]||0;update()}
  })
  const inputs=[]
  function createSliders(kind){
    inputs.length=0
    $('quadSliders').replaceChildren()
    $('natureKnobs').replaceChildren()
    const names={...(kind?.knobs??quadLabels),density:'密度',growth:'大きさ'}
    const ranges={...(kind?Object.fromEntries(Object.keys(kind.knobs).map(k=>[k,[.75,1.25]])):quadRanges),...natureRanges}
    for(const [key,[lo,hi]] of Object.entries(ranges)){
      const id='shape-'+key
      const input=el('input',{id,type:'range',min:Math.round(lo*100),max:Math.round(hi*100),step:1})
      const out=el('output');out.setAttribute('for',id)
      const update=()=>{ out.textContent=input.value+'%';input.setAttribute('aria-valuetext',out.textContent) }
      input.oninput=()=>{
        const s=get()
        if(!isAnimal(s.w))return
        begin();s.w[key]=+input.value/100;update();ask(true)
      }
      input.onchange=()=>{fitPose();commit();show();ask(false)}
      $(key in natureRanges?'natureKnobs':'quadSliders').append(el('div',{},el('label',{htmlFor:id,textContent:names[key]}),input,out))
      inputs.push(v=>{
        if(isFusion(v)){
          if(key==='wingScale')input.parentElement.hidden=v.wings==='none'
          if(key==='tailScale')input.parentElement.hidden=v.frame==='human'&&v.base==='human'&&!v.fin
          if(key==='reach')input.previousElementSibling.textContent=v.frame==='human'?['fish','snake'].includes(v.base)?'腕の長さ':'手足の長さ':v.fore==='fins'?'脚・胸びれ':v.fore==='feathers'?'脚・前翼':'脚の長さ'
        }
        if(key==='ridge')input.parentElement.hidden=!!v.nature; if(!(key in v))return; input.value=Math.round(v[key]*100);update()})
    }
  }
  let poseKey='', options
  const poses=w=>{
    const key=JSON.stringify([w.id,isSpecies(w)?dimensions(w):quadTraits(w)])
    if(key!==poseKey) {options=isSpecies(w)?types[w.id].plan(w).poses:quadPoses(w.id==='trike',w);poseKey=key}
    return options
  }
  const buttons=quadPoseNames.map((name,i)=>{
    const b=el('button',{type:'button',textContent:name,onclick:()=>change(()=>{
      const s=get(), entry=poses(s.w)[i]
      if(i)s.e=structuredClone(entry.e);else delete s.e
      s.p='pose/stand'
    })})
    b.dataset.quadPose=i;return b
  })
  function fitPose() {
    const i=buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')
    const s=get()
    if(i>0&&isAnimal(s.w))s.e=structuredClone(poses(s.w)[i].e)
  }
  pick.replaceChildren(...buttons)
  let current
  return ()=>{
    const s=get(),id=s.w?.id,quad=isAnimal(s.w),kind=types[id]
    for(const b of shapes.children) press(b,b.dataset.quad===id)
    if(current!==id) {
      $('species').hidden=quad;toHuman.setAttribute('aria-expanded',false)
      if(quad) {
        createSliders(kind)
        $('animalBodyTitle').textContent=(kind?.title??'四足')+'の体形'
        $('animalPoseTitle').textContent=(kind?.title??'四足')+'のポーズ'
        $('animalHint').textContent=kind?.hint??'前脚と後脚を別々に動かせます。横から見ると肘と膝の曲がり方が分かります。'
        $('goJoints').textContent=kind?.action??'足先をつかんで動かす'
      }
      current=id
    }
    for(const k of ['quadPanel','quadPick','showHumans']) $(k).hidden=!quad
    for(const k of ['sex','support','humanBody','humanPick','how']) $(k).hidden=quad||k==='how'&&!$('detail').hidden
    $('quadCoat').hidden=!quad
    $('extraBones').hidden=!isFusion(s.w)
    if(isFusion(s.w))boneSliders.forEach(f=>f(s.w))
    if(!quad)return
    const v=kind?{...dimensions(s.w),...natural(s.w)}:{...quadTraits(s.w), ...natural(s.w)}
    $('natureKnobs').hidden=!hasRelief(v.nature)
    $('coatMore').hidden=!kind
    for(const b of $('quadCoat').querySelectorAll('[data-nature]'))press(b,b.dataset.nature===(v.nature||'none'))
    const extra=$('otherCoats').querySelector('[aria-pressed=true]')
    $('extraFinish').textContent=extra?'その他の素材　'+extra.textContent:'その他の素材'
    inputs.forEach(f=>f(v))
    const changed=isFusion(s.w)?Object.keys(kind.knobs).some(k=>v[k]!==1):Object.keys(kind?.knobs??quadRanges).some(k=>v[k]!== (animals[id]??QUADS[id]).w[k])
    $('quadReset').disabled=!changed
    const now=JSON.stringify(s.e??{})
    if(pick.dataset.state!==now || pick.dataset.shape!==JSON.stringify(v) || pick.dataset.id!==id) {
      pick.dataset.state=now;pick.dataset.shape=JSON.stringify(v);pick.dataset.id=id
      const options=poses(s.w)
      buttons.forEach((b,i)=>{
        b.textContent=options[i].name
        press(b,i===0?now==='{}':JSON.stringify(options[i].e)===now)
      })
    }
  }
}
