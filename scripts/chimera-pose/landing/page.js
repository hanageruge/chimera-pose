// Each preview is an ordinary link. The landing page needs no 3D renderer.
function alternate(row, panels, changed) {
  const buttons = row.querySelectorAll('button')
  buttons.forEach((button,i) => {
    button.onclick = () => {
      buttons.forEach((b,j) => {
        b.setAttribute('aria-pressed',i===j)
        panels[j].hidden = i!==j
      })
      changed?.(panels[i])
    }
  })
  row.hidden = false
}
alternate(document.querySelector('.material-picker'),document.querySelectorAll('[data-material]'),link=>{
  document.querySelector('.finish-copy .textlink').href=link.href
})
alternate(document.querySelector('.hybrid-head .picks'),document.querySelectorAll('.creature-grid'))

const reel = document.querySelector('.reel')
alternate(reel,document.querySelectorAll('[data-cast]'))
const castButtons = [...reel.querySelectorAll('button')]
function shiftCast(step,focus) {
  const active = castButtons.findIndex(b=>b.getAttribute('aria-pressed')==='true')
  const button = castButtons[(active+step+castButtons.length)%castButtons.length]
  button.click()
  if(focus) button.focus()
}
reel.addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft'||event.key==='ArrowRight') {
    event.preventDefault()
    shiftCast(event.key==='ArrowLeft'?-1:1,true)
  }
})
// Allow a horizontal flick but leave vertical scrolling and pinch zoom native.
const photos = document.querySelector('.portraits')
let start
photos.addEventListener('touchstart',event=>{
  start = event.touches.length===1 ? event.touches[0] : null
},{passive:true})
photos.addEventListener('touchend',event=>{
  if(!start) return
  const end = event.changedTouches[0], dx=end.clientX-start.clientX
  if(Math.abs(dx)>48 && Math.abs(dx)>Math.abs(end.clientY-start.clientY)*1.5){
    if(event.cancelable) event.preventDefault()
    shiftCast(dx<0?1:-1,false)
  }
  start=null
},{passive:false})

const controls = document.querySelector('.pair-controls')
const selected = key => controls.querySelector('[data-'+key+'][aria-pressed=true]').dataset[key]
const pairs = document.querySelectorAll('[data-pair]')

// The example, image and settings all follow one active pair. Keep user edits
// separate from the examples and local to this tab.
const en = document.documentElement.lang==='en'
const promptBox = document.getElementById('prompt')
const promptStatus = document.querySelector('.example [role=status]')
const hint = promptStatus.textContent
const getImage = document.querySelector('.get-image')
const recipe = document.querySelector('.recipe')
const draft = new Map()
let activePair

function fitExample(){
  promptBox.style.height='auto'
  promptBox.style.height=(promptBox.scrollHeight+3)+'px'
}
window.addEventListener('resize',fitExample)
function selectPair(pair) {
  if(pair===activePair) return
  if(activePair) draft.set(activePair,promptBox.value)
  activePair=pair
  pairs.forEach(a=>a.hidden=a.dataset.pair!==pair)
  const image = document.querySelector('[data-pair="'+pair+'"] img')
  const example = document.getElementById('examples').content.querySelector('[data-id="'+pair+'"]')
  const parts = JSON.parse(example.dataset.parts)
  document.getElementById('chosen-pair').textContent=image.alt
  promptBox.value=draft.get(pair)??example.textContent
  fitExample()
  promptStatus.textContent=hint
  getImage.href=image.src
  getImage.download='chimera-'+pair+'.webp'
  recipe.querySelector('code').textContent=JSON.stringify(parts,null,2)
  const file = recipe.querySelector('a')
  file.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(parts,null,2)+'\n')
  file.download='chimera-'+pair+'.json'
}

selectPair(selected('upper')+'-'+selected('lower'))
recipe.hidden=false
document.querySelector('.prompt-actions').hidden=false
promptBox.oninput=()=>{promptStatus.textContent=hint;fitExample()}
document.getElementById('copy-prompt').onclick=async()=>{
  const pair=activePair, value=promptBox.value
  if(!value.trim()){promptBox.focus();return}
  try {
    await navigator.clipboard.writeText(value)
    if(pair===activePair) promptStatus.textContent=en?'Prompt copied.':'プロンプトをコピーしました。'
  } catch {
    if(pair!==activePair) return
    promptBox.focus()
    promptBox.select()
    promptStatus.textContent=en?'Copy the selected text.':'選択した文章をコピーしてください。'
  }
}
// Encode the already-rendered, same-origin cutout only on demand. The external
// editor is never involved. If canvas is unavailable, retain the original WebP.
getImage.onclick=async event=>{
  event.preventDefault()
  const source = document.querySelector('[data-pair]:not([hidden]) img')
  const download=document.createElement('a')
  download.href=getImage.href
  download.download=getImage.download
  try {
    await source.decode()
    const canvas=document.createElement('canvas')
    canvas.width=source.naturalWidth
    canvas.height=source.naturalHeight
    canvas.getContext('2d').drawImage(source,0,0)
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    if(blob){
      const url=URL.createObjectURL(blob)
      download.href=url
      download.download=download.download.replace('.webp','.png')
      setTimeout(()=>URL.revokeObjectURL(url),60000)
    }
  } catch { /* Keep the source file for browsers without canvas access. */ }
  document.body.append(download)
  download.click()
  download.remove()
}
for(const group of controls.querySelectorAll('.pair-group')) {
  const options = group.querySelectorAll('button')
  for(const button of options) button.onclick = () => {
    options.forEach(b=>b.setAttribute('aria-pressed',b===button))
    selectPair(selected('upper')+'-'+selected('lower'))
  }
}
controls.hidden=false

const list = document.querySelector('#strip')
const arrows = document.querySelector('.arrows')
const [prev, next] = arrows.children
function update() {
  prev.disabled = list.scrollLeft <= 1
  next.disabled = list.scrollLeft + list.clientWidth >= list.scrollWidth - 1
}
function page(dir) {
  const step = list.children[1].offsetLeft - list.children[0].offsetLeft
  list.scrollBy({ left: dir * step * Math.max(1,Math.floor((list.clientWidth+15)/step)),
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}
prev.onclick = () => page(-1)
next.onclick = () => page(1)
list.addEventListener('scroll',update,{ passive:true })
window.addEventListener('resize',update)
arrows.hidden = false
update()

const preview = document.querySelector('.output')
const labels = document.querySelector('.captions')
const choices = document.querySelectorAll('.switch button')
choices.forEach((button,i) => {
  button.onclick = () => {
    preview.dataset.mode = i
    choices.forEach((item,j) => {
      item.setAttribute('aria-pressed',i===j)
      labels.children[j].hidden = preview.children[j].hidden = i!==j
    })
  }
})

const dialog = document.querySelector('dialog')
if (dialog && dialog.showModal) {
  const video = dialog.querySelector('video')
  const trigger = document.querySelector('.watch')
  const menu = dialog.querySelector('#cast-menu')
  const toggle = dialog.querySelector('.cast-toggle')
  const resume = menu.querySelector('.resume')
  // The same recipes and thumbnails serve both the poster and the end credits.
  document.querySelectorAll('[data-cast]').forEach((portrait,i)=>{
    const link = document.createElement('a')
    link.href=portrait.href
    link.append(castButtons[i].querySelector('img').cloneNode(),portrait.querySelector('strong').textContent,
      portrait.querySelector('svg').cloneNode(true))
    menu.querySelector('.cast-list').append(link)
  })
  function credits(open) {
    if(open) video.pause()
    toggle.setAttribute('aria-expanded',open)
    toggle.children[0].hidden=open
    toggle.children[1].hidden=!open
    resume.children[1].hidden=video.ended
    resume.children[2].hidden=!video.ended
    menu.hidden=!open
    video.inert=open
    if(open) {
      menu.scrollTop=0
      menu.querySelector('a').focus({preventScroll:true})
    }
  }
  function play() {
    credits(false)
    if(video.ended) video.currentTime=0
    video.play().catch(()=>{}) // Some browsers require a second tap on native controls.
  }
  toggle.onclick = () => {
    if(menu.hidden) credits(true)
    else play()
  }
  resume.onclick = () => {play();toggle.focus()}
  video.addEventListener('ended',()=>{if(dialog.open) credits(true)})
  trigger.addEventListener('click',event => {
    event.preventDefault()
    dialog.showModal()
    video.src = trigger.href
    play()
  })
  window.addEventListener('pagehide',()=>{if(dialog.open)dialog.close()})
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.onclick = e => { if (e.target===dialog) dialog.close() }
  dialog.addEventListener('close',() => {
    if(dialog.open) return // Ignore a queued close after a quick reopen.
    credits(false)
    video.pause()
    video.removeAttribute('src')
    video.load()
    trigger.focus({preventScroll:true})
  })
}
