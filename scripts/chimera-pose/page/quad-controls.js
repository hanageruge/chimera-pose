import { QUADS, quadLabels, quadRanges, quadTraits, isQuad, natural, natureTypes, natureRanges } from './quad-layout.js'
import { quadPoses, quadPoseNames } from './quad-poses.js'
import { W } from './words.js'

// Keep the animal editor separate from the human proportions and pose library.
export function fourControls({$,el,press,get,change,begin,commit,ask,show,select,pose}) {
  const shapes = $('quadForms'), pick=$('quadPoses')
  const forms=Object.keys(QUADS)
  for(const id of forms) {
    const button=el('button',{type:'button',onclick:()=>select(id)},el('b',{textContent:W.races[id]}),
      el('small',{textContent:id==='wolf'?'オオカミ':'トリケラトプス'}))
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
    s.w={...structuredClone(QUADS[s.w.id].w),...natural(s.w)}; fitPose()
  })
  const items=$('quadNature')
  for (const [key,label] of Object.entries(natureTypes)) {
    const b=el('button',{type:'button',textContent:label,onclick:()=>change(()=>{
      const s=get(),w=s.w
      s.k='hide'
      if(key==='none') {delete w.nature;delete w.density;delete w.growth}
      else Object.assign(w,natural({...w,nature:key}))
    })})
    b.dataset.nature=key; items.append(b)
  }
  const inputs=[], names={...quadLabels,density:'密度',growth:'大きさ'}
  for(const [key,[lo,hi]] of Object.entries({...quadRanges,...natureRanges})){
    const id='shape-'+key
    const input=el('input',{id,type:'range',min:Math.round(lo*100),max:Math.round(hi*100),step:1})
    const out=el('output');out.setAttribute('for',id)
    const update=()=>{ out.textContent=input.value+'%';input.setAttribute('aria-valuetext',out.textContent) }
    input.oninput=()=>{
      const s=get()
      if(!isQuad(s.w))return
      begin();s.w[key]=+input.value/100;update();ask(true)
    }
    input.onchange=()=>{fitPose();commit();show();ask(false)}
    $(key in natureRanges?'natureKnobs':'quadSliders').append(el('div',{},el('label',{htmlFor:id,textContent:names[key]}),input,out))
    inputs.push(v=>{if(key==='ridge')input.parentElement.hidden=!!v.nature; if(!(key in v))return; input.value=Math.round(v[key]*100);update()})
  }
  let poseKey='', options
  const poses=w=>{
    const key=JSON.stringify([w.id,quadTraits(w)])
    if(key!==poseKey) {options=quadPoses(w.id==='trike',w);poseKey=key}
    return options
  }
  const buttons=quadPoseNames.map((name,i)=>{
    const b=el('button',{type:'button',textContent:name,onclick:()=>change(()=>{
      const s=get(), entry=poses(s.w)[i]
      if(i)s.e=entry.e;else delete s.e
      s.p='pose/stand'
    })})
    b.dataset.quadPose=i;return b
  })
  function fitPose() {
    const i=buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')
    const s=get()
    if(i>0&&isQuad(s.w))s.e=poses(s.w)[i].e
  }
  pick.replaceChildren(...buttons)
  let current
  return ()=>{
    const s=get(),id=s.w?.id,quad=isQuad(s.w)
    for(const b of shapes.children) press(b,b.dataset.quad===id)
    if(current!==id) {
      $('species').hidden=quad;toHuman.setAttribute('aria-expanded',false)
      current=id
    }
    for(const k of ['quadPanel','quadPick','quadCoat','showHumans']) $(k).hidden=!quad
    for(const k of ['sex','support','humanBody','humanPick','how']) $(k).hidden=quad||k==='how'&&!$('detail').hidden
    if(!quad)return
    const v={...quadTraits(s.w), ...natural(s.w)}
    $('natureKnobs').hidden=!v.nature
    for(const b of items.children)press(b,b.dataset.nature===(v.nature||'none'))
    inputs.forEach(f=>f(v))
    const changed=Object.keys(quadRanges).some(k=>v[k]!==QUADS[id].w[k])
    $('quadReset').disabled=!changed
    const now=JSON.stringify(s.e??{})
    if(pick.dataset.state!==now || pick.dataset.shape!==JSON.stringify(v) || pick.dataset.id!==id) {
      pick.dataset.state=now;pick.dataset.shape=JSON.stringify(v);pick.dataset.id=id
      const options=poses(s.w)
      buttons.forEach((b,i)=>press(b,i===0?now==='{}':JSON.stringify(options[i].e)===now))
    }
  }
}
