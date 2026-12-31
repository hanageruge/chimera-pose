import { natureTypes } from './quad-layout.js'
import { isFusion, slots as stations, valueAt, options, exchange, retainPose, readFusion, presetFusion, locks, mutationModes, unlocked, breedId } from './fusion.js'

export function fusionControls({$,el,press,get,set,change,announce}) {
  const box=$('assembly'),fields=$('partChoices'),drawers=$('moreForms'),original=$('baseForms')
  const toggle=(b,wrap,open)=>{wrap.hidden=!open;b.setAttribute('aria-expanded',String(open))}
  const more=$('moreChimeras')
  if (matchMedia('(min-width:1050px) and (min-height:700px)').matches) toggle(more,drawers,true)
  more.onclick=()=>toggle(more,drawers,drawers.hidden)
  const other=$('otherForms')
  other.onclick=()=>toggle(other,original,original.hidden)
  for(const b of document.querySelectorAll('[data-fusion]')){
    const id=b.dataset.fusion
    b.onclick=()=>change(()=>{
      const current=get()
      set({x:current.x,s:current.s,o:1,p:'pose/stand',...presetFusion(id)})
      if(isFusion(current.w)&&current.w.locks.length)announce('原型を選び直したので、固定を解除しました。')
      toggle(other,original,false)
    })
  }
  const fixed=(k)=>el('button',{type:'button',className:'pin',onclick:()=>change(()=>{
    const w=get().w
    w.locks=w.locks.includes(k)?w.locks.filter(x=>x!==k):[...w.locks,k]
    get().w=readFusion(w)
  })})
  const controls=[]
  for(const [key,label] of Object.entries(locks)){
    const pin=fixed(key)
    pin.dataset.lock=key
    const row=el('div',{className:'choosePart'})
    const name='pick-'+key
    const input=key==='skin'?el('button',{type:'button',id:name,onclick:()=>{
      $('t-coat').click()
      $('t-coat').focus({preventScroll:true})
    }}):el('select',{id:name,onchange:ev=>{
      const current=get(),w=exchange(current.w,key,ev.target.value)
      if(!w)return
      change(()=>set(retainPose(current,w)))
      announce('')
      if(key==='heads'&&valueAt(w,key)==='three')announce('左右の頭を別々に選べます。')
    }})
    input.dataset.slot=key
    row.append(el('label',{htmlFor:name,textContent:label}),input,pin)
    fields.append(row)
    controls.push((s,words)=>{
      const w=s.w,locked=w.locks.includes(key)
      press(pin,locked)
      pin.textContent=locked?'固定中':'固定'
      pin.title=locked?'固定を解除':'この部位を残して混ぜる'
      pin.setAttribute('aria-label',label+(locked?'の固定を解除':'を固定'))
      if(key==='skin'){
        input.textContent=words.hides[s.c]+'・'+(natureTypes[w.nature]??words.surfaces[s.t??'scales'])
        input.disabled=locked
        return
      }
      const choices=options(w,key)
      if(key==='face')row.firstChild.textContent=w.heads==='three'?'中央の頭':'頭'
      if(input.dataset.choices!==choices.join()){
        input.dataset.choices=choices.join()
        input.replaceChildren(...choices.map(v=>el('option',{value:v,textContent:stations[key].choices[v]})))
      }
      row.hidden=!choices.length;input.value=valueAt(w,key)
      input.disabled=locked
      for(const op of input.options)op.disabled=!locked&&op.value!==valueAt(w,key)&&!exchange(w,key,op.value)
      for(const k of stations[key].knobs){
        const slider=$('shape-'+k)
        if(slider)slider.disabled=locked
      }
    })
  }
  const faceRow=$('pick-face').parentElement
  faceRow.after($('pick-leftFace').parentElement,$('pick-rightFace').parentElement)
  faceRow.before($('pick-heads').parentElement)
  $('releasePins').onclick=()=>change(()=>{get().w={...get().w,locks:[]}})
  const mode=$('mutationMode')
  mode.replaceChildren(...Object.entries(mutationModes).map(([value,textContent])=>el('option',{value,textContent})))
  mode.onchange=()=>change(()=>{get().w={...get().w,mode:mode.value}})
  const hints={
    all:'頭・胴・下半身・翼・尾の先・腕や脚・外皮を混ぜます。',
    size:'同じ部位を保って長さや太さを変えます。',
    parts:'頭、胴体、下半身、翼の組み合わせを変えます。',
    bones:'頭の数、追加の腕や脚、翼の組み合わせを変えます。',
    skin:'姿勢と形を保って外皮の色や質感を変えます。'
  }
  let prior=false
  return words=>{
    const s=get(),w=s.w,on=isFusion(w)
    if(on!==prior)toggle(other,original,!on)
    prior=on
    other.hidden=box.hidden=$('mutationNote').hidden=$('mutationTools').hidden=!on
    $('mutate').querySelector('small').textContent=on?'最大9体':'× 9'
    for(const b of document.querySelectorAll('[data-fusion]'))press(b,on&&b.dataset.fusion===breedId(w))
    const skinLocked=on&&w.locks.includes('skin')
    for(const node of $('quadCoat').querySelectorAll('button,input'))node.disabled=skinLocked
    for(const id of ['surface','hides'])for(const button of $(id).children)button.disabled=skinLocked
    $('unlockCoat').hidden=!skinLocked
    $('coatHint').textContent=skinLocked?'「色と外皮」を固定中です。':'頭から翼、手足、尾の先まで一緒に変わります。'
    $('mixAll').disabled=on&&!unlocked(w,'all').ready
    $('mixLabel').textContent=on&&w.locks.length?'固定以外を混ぜる':'全部混ぜる'
    if(!on){
      $('t-parts').classList.remove('pinned')
      $('t-parts').removeAttribute('aria-label')
      $('surprise').disabled=false
      return
    }
    controls.forEach(f=>f(s,words))
    const count=w.locks.length
    $('mixPinned').hidden=$('releasePins').hidden=!count
    $('mixPinned').disabled=$('mixAll').disabled
    $('partHeading').textContent=count?count+'か所固定':'部位の交換'
    $('releasePins').textContent='全解除'
    $('releasePins').setAttribute('aria-label','部位の固定をすべて解除')
    $('t-parts').classList.toggle('pinned',!!count)
    $('t-parts').setAttribute('aria-label',count?'部位、'+count+'か所を固定中':'部位')
    const extra=!w.locks.includes('frame')&&(w.back||w.ribs)
    $('quadReset').disabled=!extra&&Object.entries(stations).every(([k,v])=>w.locks.includes(k)||v.knobs.every(d=>w[d]===1))
    mode.value=w.mode
    const ready=unlocked(w).ready
    $('mutationNote').textContent=ready?hints[w.mode]+' 固定した部位はそのままです。':'変更できる部位がありません。固定を外すか変異の種類を変えてください。'
    $('mutationNote').classList.toggle('warning',!ready)
    $('surprise').disabled=!ready
    $('mutate').disabled=!ready
  }
}
