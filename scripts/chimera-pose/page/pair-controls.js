import { isFusion, slots, valueAt, breeds, presetFusion, front } from './fusion.js'

import { SPECIES } from './lineage.js'
import { QUADS } from './quad-layout.js'
import { animals } from './fauna.js'
import { W } from './words.js'
import { inheritPart, adaptable, pairChange, pairText, uppers, bodies, frameWord } from './pairing.js'

// Both the quick controls and the detailed parts panel edit the same recipe.
const details = {
  frame:{wolf:'獣の胴',trike:'恐竜の胴',human:'人の胴'},
  wings:{none:'翼',bird:'羽の翼',bat:'竜の翼'},
  fin:{plain:'尾の先',fish:'尾びれ',bird:'尾羽',sting:'毒針'},
  limbs:{none:'腕・脚',arms:'腕＋2本',arms4:'腕＋4本',claws:'鉤爪',legs:'獣脚'},
  heads:{one:'頭の数',three:'三つ首'}
}
const defaults = { wings:'none', fin:'plain', limbs:'none', heads:'one' }
const titles = {face:'頭',base:'下半身',frame:'胴体',wings:'翼',fin:'尾の先',limbs:'追加の肢',heads:'頭の数'}

export function pairControls({$,el,press,get,set,change,announce}) {
  const pane=$('pairBuilder'),picker=$('pairPicker'),grid=$('pairGrid')
  const art=JSON.parse(grid.dataset.art)
  grid.removeAttribute('data-art')
  let mode='upper'
  const title=(w,key)=>key==='face'?(mode==='upper'?'上半身':w.heads==='three'?'中央の頭':'頭'):mode==='upper'?'下半身':'体'
  function swap(key,value){
    const current=get(),next=pairChange(current,mode,key,value)
    if(!next)return
    change(()=>set(next))
    if(key==='heads' && next.w.heads==='three')announce('左右の頭は「部位」で選べます。')
    else if(!isFusion(current.w))announce('共通の骨格に合わせました。取り消しで元の姿勢に戻れます。')
    else announce('')
  }
  const donors={...QUADS,...animals,...SPECIES,...Object.fromEntries(Object.keys(breeds).map(id=>[id,presetFusion(id)]))}
  const artKey=key=>key==='face'?(mode==='upper'?'upper':'face'):(mode==='upper'?'base':'body')
  function pick(key,fromSource=false){
    const s=adaptable(get()),w=s.w
    if(w.locks.includes(key))return
    const whole=mode==='upper'?key==='face':key==='base'
    $('pairTitle').textContent=title(w,key)+'を選ぶ'
    $('pairHint').textContent=whole?(w.locks.includes('frame')?'胴体を固定中です。変更するには「部位」で固定を解除してください。':key==='face'?'頭と一緒に胸と前脚・腕が変わります。':'頭を残して、胴体と下半身を替えます。'):''
    $('pairHint').hidden=!whole
    press($('simplePair'),!fromSource);press($('sourcePair'),fromSource)
    $('simplePair').onclick=()=>pick(key)
    $('sourcePair').onclick=()=>pick(key,true)
    if(fromSource){
      $('pairHint').hidden=false
      $('pairHint').textContent=whole?'原型の体格・翼・外皮を共通の骨格に合わせます。固定した部位は残ります。':
        key==='face'?'原型から頭の種類・大きさ・数を引き継ぎます。':'原型から脚や尾の種類と長さを引き継ぎます。'
    }
    const keys=Object.keys(fromSource?donors:key==='face'?uppers:bodies)
    grid.replaceChildren(...keys.map(v=>{
      if(fromSource){
        const donor=donors[v],d=adaptable(donor).w,child=inheritPart(s,mode,key,donor)
        const label=W.races[v]??breeds[v][0]
        const hint=key==='face'?slots.face.choices[d.face]+(d.heads==='three'?' ×3':''):slots.base.choices[d.base]
        const button=el('button',{type:'button',disabled:!child,onclick:()=>{
          picker.close()
          change(()=>set(child))
          announce(label+'から'+title(w,key)+'を引き継ぎました。')
        }},el('img',{alt:'',width:120,height:120,src:art.donor[v]}),el('span',{textContent:label}),el('small',{textContent:hint}))
        button.dataset.source=v
        return button
      }
      const name=key==='base'&&whole?bodies[v][0]:slots[key].choices[v]
      const frame=key==='face'?uppers[v]:bodies[v][1]
      const subtitle=({feathers:'前翼',fins:'胸びれ',none:'前脚なし'})[front[v]]??frameWord[frame]+'の胴'
      const b=el('button',{type:'button',disabled:!pairChange(s,mode,key,v),onclick:()=>{
        picker.close()
        swap(key,v)
      }},el('img',{alt:'',width:128,height:128,src:art[artKey(key)][v]}),el('span',{textContent:name}))
      if(whole)b.append(el('small',{textContent:subtitle}))
      b.dataset.choice=v
      press(b,w[key]===v&&(!whole||w.frame===frame&&w.fore===front[v]))
      return b
    }))
    const opening=!picker.open
    if(opening)picker.showModal()
    const selected=grid.querySelector('[aria-pressed=true]')
    if(opening)selected?.focus({preventScroll:true})
    picker.scrollTop=0
    if(selected&&selected.getBoundingClientRect().bottom>picker.getBoundingClientRect().bottom)selected.scrollIntoView({block:'nearest'})
  }
  $('closePair').onclick=()=>picker.close()
  picker.onclick=e=>{
    if(e.target!==picker)return
    const r=picker.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)picker.close()
  }
  const pair=['face','base'].map(key=>{
    const button=$('pair-'+key)
    button.onclick=()=>pick(key)
    return w=>{
      const v=w[key],locked=w.locks.includes(key),name=pairText(w,mode,key)
      const icon=artKey(key)
      if(button.dataset.value!==icon+v){
        button.dataset.value=icon+v
        button.querySelector('img').src=art[icon][v]
      }
      button.querySelector('strong').textContent=name
      button.classList.toggle('longName',name.length>5)
      const label=title(w,key)
      button.disabled=locked
      button.querySelector('small').textContent=label+(locked?' · 固定':'')
      button.setAttribute('aria-label',label+'、'+name+(locked?'、部位で固定を解除':'を変更'))
    }
  })
  const extras=Object.keys(details).map(key=>{
    const select=$('accent-'+key),tile=select.parentElement
    const labels=key==='heads'?{one:'一つ首',three:'三つ首'}:slots[key].choices
    select.replaceChildren(...Object.entries(labels).map(([value,textContent])=>el('option',{value,textContent})))
    select.onchange=()=>swap(key,select.value)
    return w=>{
      const value=valueAt(w,key)
      select.value=value
      const constrained=key==='heads'&&(w.locks.includes('leftFace')||w.locks.includes('rightFace'))
      select.disabled=w.locks.includes(key)||constrained
      tile.classList.toggle('added',key!=='frame'&&value!==defaults[key])
      tile.querySelector('span').textContent=details[key][value]
      tile.title=titles[key]+'　'+labels[value]+(select.disabled?'（部位で固定を解除）':'')
    }
  })
  function update(){
    const s=get(),w=adaptable(s).w
    pane.hidden=false
    $('conversion').hidden=isFusion(s.w)
    if(isFusion(s.w)){
      const label=$('lineName')
      label.replaceChildren(el('span',{textContent:pairText(w,mode,'face')}),' × ',el('span',{textContent:pairText(w,mode,'base')}))
    }
    press($('headMode'),mode==='head')
    press($('upperMode'),mode==='upper')
    pair.forEach(f=>f(w))
    extras.forEach(f=>f(w))
  }
  $('headMode').onclick=()=>{mode='head';update()}
  $('upperMode').onclick=()=>{mode='upper';update()}
  $('boneEdit').onclick=()=>{
    if(!isFusion(get().w))change(()=>set(adaptable(get())))
    $('t-parts').click()
    $('shape-clavicle').scrollIntoView({block:'center'})
    $('shape-clavicle').focus({preventScroll:true})
  }
  return update
}
