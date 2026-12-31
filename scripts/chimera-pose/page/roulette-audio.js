// Two original mechanical sounds. Synthesize once per context, without
// external samples or calls to the creature generator's random stream.
function impact(context, latch) {
  const rate = context.sampleRate
  const buffer = context.createBuffer(1, Math.ceil(rate * (latch ? .235 : .036)), rate)
  const data = buffer.getChannelData(0)
  let seed = 93861
  function strike(offset, noise, modes) {
    const start = Math.round(offset * rate)
    for (let i = start; i < data.length; i++) {
      const t = (i-start) / rate
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0
      let value = noise * (seed / 2147483648 - 1) * Math.exp(-t * (latch ? 225 : 600))
      for (const [hz,level,decay] of modes) {
        value += level * Math.sin(t * 2 * Math.PI * hz) * Math.exp(-t / decay)
      }
      data[i] += value * Math.min(1, t * 6500, (data.length - i - 1) * 500 / rate)
    }
  }
  if (latch) {
    // The pawl drops into place, then a short metallic response.
    strike(0, .18, [[173,.225,.026],[404,.13,.017],[1082,.108,.012],[2410,.072,.009]])
    strike(.013, .096, [[253,.1,.025],[1290,.09,.013],[3412,.047,.013]])
    strike(.053, .155, [[317,.115,.027],[878,.072,.039],[2147,.07,.032],[3904,.027,.019]])
    strike(.069, .05, [[445,.045,.032],[2036,.04,.023]])
  } else {
    strike(0, .16, [[740,.136,.006],[1693,.118,.0045],[3379,.07,.003]])
    strike(.006, .038, [[1229,.055,.005]])
  }
  return buffer
}

export function rouletteAudio(button) {
  // The previous HTML can still be cached during a Pages update.
  if (!button) return { begin(){}, click(){}, finish(){} }
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
  const key = 'chimera-pose-roulette-muted'
  let enabled = !!Audio, ctx, tick, latch, timer
  const playing = new Set()
  try { if (localStorage.getItem(key) === '1') enabled = false } catch {}
  function reflect() {
    button.setAttribute('aria-pressed',String(enabled))
    button.title = enabled ? 'ルーレットの音を消す' : 'ルーレットの音を出す'
  }
  function silence() {
    for (const node of playing) node.stop()
    playing.clear()
  }
  function rest() {
    clearTimeout(timer)
    if (ctx?.state === 'running') ctx.suspend().catch(()=>{})
  }
  function begin() {
    // Called directly in the tap handler, including on WebKit.
    if (!enabled) return
    silence()
    try {
      if (!ctx || ctx.state === 'closed') {
        ctx = new Audio({latencyHint:'interactive'})
        tick = impact(ctx,false)
        latch = impact(ctx,true)
      }
      ctx.resume().catch(()=>{})
      clearTimeout(timer)
      timer = setTimeout(rest,2200)
    } catch {
      // A browser that denies audio can still run the full editor.
      enabled = false
      button.hidden = true
    }
  }
  function play(buffer, rate) {
    if (!enabled || !buffer || document.hidden || ctx.state !== 'running') return
    const node = ctx.createBufferSource()
    node.buffer = buffer
    node.playbackRate.value = rate
    node.connect(ctx.destination)
    node.onended = () => { playing.delete(node); node.disconnect() }
    playing.add(node)
    node.start()
  }
  button.hidden = !Audio
  reflect()
  button.onclick = () => {
    enabled = !enabled
    reflect()
    try { localStorage.setItem(key,enabled ? '0' : '1') } catch {}
    if (!enabled) { silence(); rest() }
    else begin()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { silence(); rest() }
  })
  return {
    begin,
    click: step => play(tick, [1,.975,1.027,.992][step % 4]),
    finish: () => play(latch,1)
  }
}
