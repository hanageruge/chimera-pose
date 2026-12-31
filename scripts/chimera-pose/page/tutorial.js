import { spotlight } from './spotlight.js'

// The guide can change tabs. Only the visitor's edits change the model.
const steps = [
  ['body', 'おまかせ', '「おまかせ」で新しい姿が出ます。今の姿を残すなら「次へ」を押します。',
    'Get started', 'Tap おまかせ for a random creature, or Next to keep this one.'],
  ['body', '体を組み合わせる', '左で上半身、右で下半身を選びます。ワシに魚の尾をつけてみませんか？',
    'Mix bodies', 'Select the upper body (上半身) on the left and the lower body (下半身) on the right.'],
  ['parts', '翼を変える', '「部位」の「背中」で翼を選びます。次に混ぜても残したい部位は「固定」を押します。',
    'Pick wings', 'In 部位, change the wings under 背中. Tap 固定 to keep a part when mixing again.'],
  ['pose', 'ポーズと向き', '「ポーズ」で姿勢を選び、背景をドラッグして回します。ピンチやホイールで拡大できます。',
    'Pose & turn', 'Pick a pose in ポーズ. Drag the background to rotate. Pinch or scroll to zoom.'],
  ['save', '保存・シェア', '「保存」で「背景あり」か「背景透過」を選び、画像を確認して保存します。投稿文も編集できます。',
    'Save & share', 'In 保存, try 背景あり (background) or 背景透過 (transparent). Save the PNG and edit the caption.']
]
const tips = {
  draw: ['もう一度「おまかせ」で引き直せます。前の姿に戻すには左向きの矢印を押します。',
    'Tap おまかせ again for another creature. Use the undo arrow to go back.'],
  pair: ['もう片方も選んでみましょう。どちらも何度でも組み替えられます。',
    'Try the other half too. You can swap either part as often as you like.'],
  lock: ['固定した部分を変えるには「部位」で「固定中」を押してから「つくる」に戻ります。',
    'To unlock a part, tap 固定中 in 部位, then return to つくる.'],
  pinned: ['「背中」の「固定中」を押すと、翼を変えられます。残したいときはそのまま「次へ」。',
    'Tap 固定中 beside 背中 to unlock the wings, or Next to keep them.'],
  wing: ['次に混ぜても翼を残すなら「固定」を押します。もう一度押すと固定を解除できます。',
    'Tap 固定 to keep these wings when mixing again. Tap 固定中 to unlock them.'],
  head: ['左で頭、右で体を選びます。片方を残して、もう片方だけの交換もできます。',
    'Pick a head (頭) on the left and a body (体) on the right. Swap either one or both.'],
  shape: ['「部位」で変えたい場所を選び、つまみで形を調整します。', 'In 部位, choose a body part and adjust its shape with the sliders.'],
  expand: ['右上の矢印で編集パネルを開くと、続きの操作を試せます。', 'Use the arrows in the top right to show the editor again.'],
  coat: ['「素材」で色や質感を選びます。「部位」に戻ると体の形を調整できます。',
    'Choose colors or textures in 素材. Return to 部位 to change the shape.'],
  rotate: ['背景をドラッグして横や後ろから見てみましょう。ピンチやホイールで拡大できます。',
    'Drag the background to see the side or back. Pinch or scroll to zoom.'],
  angle: ['「保存」には今の向きが反映されます。気に入った角度が決まったら「次へ」。',
    'The saved image uses this angle. Tap Next when you like the view.'],
  saved: ['あとで編集を続けるには「保存」でリンクをコピーしておきましょう。',
    'To edit this creature later, copy its link in 保存.']
}

// Only the tutorial flag is transient. Preserve language, model and other URL options.
export function editorURL() {
  const url = new URL(location.href)
  if (url.searchParams.has('tutorial')) url.searchParams.delete('tutorial')
  return url
}

export function createTutorial({ $, tab, roulette, shared, resize }) {
  const start = $('tourStart'), panel = $('tour'), next = $('tourNext'), back = $('tourBack')
  const language = $('tourLanguage'), params = new URLSearchParams(location.search)
  let en = params.get('lang') === 'en', step = 0, hint = ''

  const editor = document.querySelector('aside')
  const picker = $('pairPicker'), pickerTip = $('tourPairTip')
  const focus = spotlight(panel, targetArea)

  function targetArea() {
    if (!step) return $('surprise')
    if (editor.hidden) return $('expand')
    if (step === 1) return [$('pair-face'), $('pair-base')]
    if (step === 2) {
      if (hint === 'coat') return $('hides')
      if (!$('detail').hidden) return $('knobs').firstElementChild || $('back')
      if (!$('assembly').hidden) return $('pick-wings').closest('.choosePart')
      return $('quadPanel').hidden ? $('parts') : $('quadSliders').firstElementChild
    }
    if (step === 3) {
      if ($('posePick').hidden) return $('poseMode')
      return $('quadPick').hidden ? $('quick') : $('quadPoses')
    }
    return [$('png'), $('pngClear')]
  }

  // A native dialog is in the top layer. Keep the instructions with the
  // choices and leave the live draw and the image preview unobstructed.
  function syncFocus() {
    if (panel.hidden) return
    const paused = roulette.active() || !!document.querySelector('dialog[open]')
    panel.style.visibility = paused ? 'hidden' : ''
    pickerTip.hidden = !picker.open
    if (paused) focus.clear()
    else focus.refresh()
  }
  const overlays = new MutationObserver(syncFocus)
  for (const modal of document.querySelectorAll('dialog')) overlays.observe(modal, {attributes:true, attributeFilter:['open']})
  overlays.observe($('roulette'), {attributes:true, attributeFilter:['hidden']})

  function labels() {
    panel.lang = start.lang = en ? 'en' : 'ja'
    start.textContent = en ? 'Guide' : '使い方'
    pickerTip.lang = panel.lang
    pickerTip.textContent = en ? 'Pick one of these shapes. You can undo the swap with the left arrow.' :
      '好きな形をひとつ選びます。選んだ後も左向きの矢印で元に戻せます。'
    language.textContent = en ? '日本語' : 'EN'
    language.lang = en ? 'ja' : 'en'
    language.title = en ? '日本語で読む' : 'Read in English'
    language.setAttribute('aria-label', language.title)
    back.title = en ? 'Back' : '前へ'
    back.setAttribute('aria-label', back.title)
    $('tourEnd').title = en ? 'Close guide' : '使い方を閉じる'
    $('tourEnd').setAttribute('aria-label', $('tourEnd').title)
  }

  function render() {
    const item = steps[step]
    const simple = step === 2 && $('assembly').hidden
    panel.dataset.topic = hint === 'coat' ? 'coat' : !step ? 'draw' : simple ? 'shape' : item[0]
    $('tourStep').textContent = (step + 1) + ' / ' + steps.length
    $('tourTitle').textContent = hint === 'coat' ? (en ? 'Surface' : '色と質感') :
      simple ? (en ? 'Reshape' : '形を変える') : item[en ? 3 : 1]
    const tip = step && editor.hidden ? tips.expand : tips[hint] || (simple ? tips.shape : null)
    $('tourTip').textContent = tip ? tip[en ? 1 : 0] : item[en ? 4 : 2]
    back.disabled = !step
    next.textContent = step === steps.length - 1 ? (en ? 'Done' : '完了') : (en ? 'Next' : '次へ')
    resize()
    syncFocus()
  }

  function setStep(index, coat = false) {
    step = index
    hint = coat ? 'coat' : ''
    if (step === 1 && $('headMode').getAttribute('aria-pressed') === 'true') hint = 'head'
    if (step === 1 && ($('pair-face').disabled || $('pair-base').disabled)) hint = 'lock'
    if (step === 2 && !coat && !$('assembly').hidden && $('pick-wings').disabled) hint = 'pinned'
    revealTarget()
    render()
  }

  function revealTarget() {
    const index = step
    if (!index || editor.hidden) return
    const pane = hint === 'coat' ? $('tab-coat') : $('tab-' + steps[index][0])
    const area = targetArea()
    const target = Array.isArray(area) ? area[0] : area
    if (!target) return
    // Allow space for the sticky parts heading and keep nearby options in view.
    const offset = (pane.querySelector('.bar')?.offsetHeight || 0) + 8
    const y = pane.scrollTop + target.getBoundingClientRect().top - pane.getBoundingClientRect().top
    const room = pane.clientHeight - offset - target.offsetHeight
    if (!target.getClientRects().length || y + target.offsetHeight + 4 <= pane.clientHeight) {
      pane.scrollTop = 0
    } else {
      const margin = index === 2 && room < 60 ? 0 : Math.max(0, room / 2)
      pane.scrollTop = y - offset - margin
    }
  }

  function go(index) {
    // The first hint sits over the existing editor, even on an edited model.
    if (index === 0) setStep(0)
    else tab(steps[index][0]) // follow() also handles direct tab selection.
  }

  function open() {
    panel.hidden = false
    start.setAttribute('aria-expanded', 'true')
    go(0)
    $('tourTitle').focus({preventScroll:true})
  }
  function close() {
    panel.hidden = true
    pickerTip.hidden = true
    focus.clear()
    start.setAttribute('aria-expanded', 'false')
    resize()
    start.focus({preventScroll:true})
  }
  function suggest(index, key) {
    if (panel.hidden || step !== index || hint === key) return
    hint = key
    render()
  }
  labels()
  start.hidden = false
  start.onclick = () => panel.hidden ? open() : close()
  $('tourEnd').onclick = close
  next.onclick = () => step === steps.length - 1 ? close() : go(step + 1)
  back.onclick = () => { go(step - 1); if (back.disabled) next.focus({preventScroll:true}) }
  language.onclick = () => { en = !en; labels(); revealTarget(); render() }
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden && !e.defaultPrevented && !roulette.active() && !document.querySelector('dialog[open]')) close()
  })
  $('surprise').addEventListener('click', () => { if (roulette.active()) suggest(0, 'draw') })
  $('expand').addEventListener('click', () => { if (!panel.hidden) { revealTarget(); render() } })
  $('pairModes').addEventListener('click', () => { if (!panel.hidden) setStep(1) })
  $('pairGrid').addEventListener('click', e => { if (e.target.closest('button')) suggest(1, 'pair') })
  $('pick-wings').addEventListener('change', () => suggest(2, 'wing'))
  $('partChoices').addEventListener('click', e => {
    if (e.target.closest('[data-lock="wings"]')) suggest(2, $('pick-wings').disabled ? 'pinned' : '')
  })
  $('tab-pose').addEventListener('click', e => {
    if (!panel.hidden && e.target.closest('button')) {
      suggest(3, 'rotate')
      syncFocus()
    }
  })
  $('shot').addEventListener('close', () => suggest(4, 'saved'))

  if (params.get('tutorial') === '1') {
    try { history.replaceState(history.state, '', editorURL().href) } catch {}
    if (!shared) open()
  }
  return {
    follow(id) {
      if (panel.hidden) return
      const index = {body:1, parts:2, coat:2, pose:3, save:4}[id]
      setStep(index, id === 'coat')
    },
    rotated: () => suggest(3, 'angle')
  }
}
