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
  document.querySelector('.actions .primary').href=link.href
})
alternate(document.querySelector('.hybrid-head .picks'),document.querySelectorAll('.creature-grid'))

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
  trigger.addEventListener('click',event => {
    event.preventDefault()
    dialog.showModal()
    video.src = trigger.href
    video.play().catch(() => {}) // Keep the native controls if playback needs a second tap.
  })
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.onclick = e => { if (e.target===dialog) dialog.close() }
  dialog.addEventListener('close',() => {
    video.pause()
    video.removeAttribute('src')
    video.load()
    trigger.focus({preventScroll:true})
  })
}
