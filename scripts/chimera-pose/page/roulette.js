// Reuse the part picker portraits, never build intermediate 3D bodies.
import { rouletteAudio } from './roulette-audio.js'
import { labelChild } from './fusion.js'
import { isQuad, quadVariants } from './quad-layout.js'
import { isSpecies, variations } from './fauna.js'
import { HIDES } from './hide.js'
import { W } from './words.js'

function sectors(parent, result, pool, slot, art) {
  if (pool) {
    const showLegs = pool.every(s => s.w.face === pool[0].w.face) && pool.some(s => s.w.base !== pool[0].w.base)
    return pool.map(s => {
      const {face,base} = s.w
      return {
        image:showLegs ? art.base[base] : art.face[face],
        tint:HIDES[s.c][0],
        label:labelChild(parent,s,W)
      }
    })
  }
  // Original animal rigs roll changes within one species, not a new head.
  const w = parent.w
  if (isQuad(w) || isSpecies(w)) {
    const traits = isQuad(w) ? quadVariants : variations(w)
    const face = w.id==='trike' ? 'triceratops' : w.id
    return traits.map(label => ({image:art.face[face],label,trait:true}))
  }
  const head = result.r.head?.kind ?? 'human'
  const heads = Object.keys(W.heads)
  const win = slot % heads.length, origin = heads.indexOf(head)
  ;[heads[win],heads[origin]] = [heads[origin],heads[win]]
  return heads.map(key => {
    return {image:art.face[key],label:W.heads[key]+' × '+W.footKinds[result.r.feet?.kind ?? 'human']}
  })
}

export function createRoulette({$,el,art}) {
  const overlay = $('roulette'), wheel = overlay.querySelector('.wheel')
  const hub = overlay.querySelector('.hub'), button = $('surprise').querySelector('span')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const sound = rouletteAudio($('rouletteSound'))
  let frame = 0
  const active = () => !overlay.hidden
  function close() {
    if (!active()) return
    cancelAnimationFrame(frame)
    overlay.hidden = true
    overlay.classList.remove('landed','reveal')
    wheel.replaceChildren()
    button.textContent = W.surprise
  }
  function skip() {
    if (active() && !overlay.classList.contains('landed')) sound.finish()
    close()
  }
  overlay.onclick = skip
  function spin(parent,result,pool,slot) {
    if (reduce.matches) return
    sound.begin()
    const items = sectors(parent,result,pool,slot,art)
    const n = items.length, winner = slot % n, arc = 360 / n
    wheel.style.setProperty('--arc',arc+'deg')
    wheel.replaceChildren(...items.map(({image,tint,label,trait},i)=>{
      const tile = el('div', {className:'sector'}, el('img',{src:image,alt:''}))
      tile.style.transform = 'rotate('+i*arc+'deg)'
      if (tint) tile.style.setProperty('--tint',tint)
      if (trait) tile.append(el('small',{textContent:label}))
      return tile
    }))
    let last = -1, landed = false, fading = false, boundary = 0
    function select(i) {
      if (last === i) return
      const item = items[i]
      const [name,base] = item.label.split(' × ')
      hub.querySelector('img').src = item.image
      hub.querySelector('strong').textContent = name
      hub.querySelector('span').textContent = base ? '× '+base : ''
      last = i
    }
    button.textContent = 'スキップ'
    overlay.hidden = false
    // Every sector starts on the same dial. Align the actual winner at twelve.
    const end = 720 - winner * arc
    const start = performance.now()
    function tick(now) {
      const elapsed = Math.max(0,now-start)
      if (reduce.matches || elapsed >= 1720) return close()
      const progress = Math.min(1,elapsed / 1250)
      const angle = end * (1 - (1-progress)**2.45)
      wheel.style.transform = 'rotate('+angle+'deg)'
      // Use the same boundary as the pointer. Never replay missed clicks in a burst.
      const step = Math.round(angle / arc)
      select((2*n-step)%n)
      if (step !== boundary && progress < 1) sound.click(step)
      boundary = step
      if (!landed && progress===1) {
        overlay.classList.add('landed')
        landed = true
        sound.finish()
      }
      if (!fading && elapsed>=1560) { overlay.classList.add('reveal'); fading = true }
      frame = requestAnimationFrame(tick)
    }
    tick(start)
  }
  return {spin,close,skip,active}
}
