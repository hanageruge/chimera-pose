import { isFusion, familyKey } from './fusion.js'
import { isSpecies, reference, types } from './fauna.js'
// 「関節を動かす」: points on the joints, the axes and the fan of the chosen one, dragging, sliders, saved poses.
// The numbers and axes come from the engine (joints.js); here they are only shown and changed.
import * as T from 'three'
import { isQuad } from './quad-layout.js'
import { W } from './words.js'
import { parseEdit, mirrorEdit, otherSide, flipped } from './pose-format.js'

const V = T.Vector3, D = Math.PI / 180
const AXIS_COLOURS = ['#f0a62a', '#4fc3d9', '#9ad06a']
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }
const pairOf = id => +(/~(\d)$/.exec(id)?.[1] ?? 0)
const parsed = id => /^(.*?)([LR])?(?:~(\d))?$/.exec(id)
/** 「2組目の左の肘」 */
export function jointName(id) {
  const [, j, s, p] = parsed(id)
  return (p ? W.pairName(+p + 1) : '') + (s ? W.side[s] : '') + W.joint[j]
}
const PRIORITY = ['wrist', 'ankle', 'head', 'body', 'elbow', 'knee', 'shoulder', 'hip', 'neck', 'jaw', 'tail0', 'tail1', 'tail2', 'chest', 'loin', 'forearm', 'girdle', 'toes', 'eyes', 'fingers']
const DRAGS = /^(head|body|(wrist|elbow)[LR](~\d)?|(ankle|knee)[LR])$/

export function createPoseEdit({ $, stage, canvas, cam, orbit, state, change, begin, commit, ask, card, refresh, lift, sheetUp, fitAll }) {
  let mode = false, sel = null, active = 0, info = { dots: [], sel: null, follow: {}, pairs: 1 }, shown = [], drag = null, serial = 0, zoomed = false, built = '', seen = null
  const species=()=>isSpecies(state().w)?state().w.id:null
  const four=()=>isQuad(state().w)||!!species()
  const family=()=>isFusion(state().w)?familyKey(state().w):species()??(four()?'quad':'human')
  const savedFamily=x=>x.family??(x.quad?'quad':'human')
  const describe=key=>(key==='coil'||key==='uncoil')&&state().e?.mirror?.[0]?['とぐろを調整する','ほどく','巻く']:species()&&reference(species(),state().w).words[key] || W.moves[key]
  const draggable=id=>species()?Object.hasOwn(reference(species(),state().w).handles,id):four()? /^(head|body|tail2|(wrist|elbow|fingers|ankle|knee|toes)[LR])$/.test(id) : DRAGS.test(id)
  const titleOf=id=>{
    if(species())return reference(species(),state().w).names[id] ?? id
    const [,j,side]=parsed(id)
    return four()?(side?W.side[side]:'')+(W.quadJoint[j]??W.joint[j]):jointName(id)
  }
  const marks = el('canvas', { id: 'marks3d' })
  canvas.after(marks)

  // ---------------------------------------------------------------- the panel
  const modes = $('poseMode'), panel = $('joints')
  const setMode = on => {
    $('tab-pose').scrollTop=0
    mode = on; $('posePick').hidden = on; panel.hidden = !on
    ;[...modes.children].forEach((b, i) => b.setAttribute('aria-pressed', !!i === on))
    if (on) sheetUp()
    if (!on) {sel=null; built=''; info.sel=null; jointBox.hidden=true; hint.hidden=!four();pick.value=''}
    card(on && !four() ? (['centaur','ghost'].includes(state().w?.id) ? W.upperHint : W.jointHint) : '', 4000)
    ask(false); refresh()
  }
  modes.replaceChildren(...W.poseModes.map((t, i) => el('button', { type: 'button', textContent: t, onclick: () => setMode(!!i) })))
  modes.children[0].setAttribute('aria-pressed', true); modes.children[1].setAttribute('aria-pressed', false)

  const pick = el('select', { id: 'jointSel', ariaLabel: W.jointPick, onchange: () => choose(pick.value || null) })
  const near = el('button', { type: 'button', textContent: W.near, onclick: () => closer() })
  const title = el('h2', { id: 'jointName' }), note = el('p', { className: 'small' }), rows = el('div', { id: 'jointRows' })
  const followBox = el('input', { type: 'checkbox', onchange: () => follow(followBox.checked) })
  const followRow = el('label', { className: 'check' }, followBox, el('span', { textContent: W.followFirst }))
  const reset = el('button', { type: 'button', textContent: W.resetJoint, onclick: () => change(() => write(e => { for (const id of stores()) delete e[id]; if(four() && sel==='body') delete e.root })) })
  const copy = el('button', { type: 'button', onclick: () => copyOver() })
  const jointBox = el('div', { hidden: true }, el('div', { className: 'bar' }, title, near), followRow, rows, note, el('div', { className: 'row' }, reset, copy))
  const limits = el('input', { type: 'checkbox', onchange: () => change(() => { if (limits.checked) delete state().f; else state().f = 0 }) })
  const flip = el('button', { type: 'button', textContent: W.mirrorAll, onclick: () => change(() => { const s = state(), e = mirrorEdit(s.e); if (e) s.e = e; else delete s.e }) })
  const clear = el('button', { type: 'button', textContent: W.resetAll, onclick: () => change(() => { delete state().e }) })
  const nameBox = el('input', { type: 'text', maxLength: 20, placeholder: W.poseName, ariaLabel: W.poseName })
  const list = el('div', { id: 'myPoses' })
  const keepButton = el('button', { type: 'button', textContent: W.keepPose, onclick: () => keepPose() })
  const rangeNote=el('p', { className:'small', textContent:W.rangeNote }), hint=el('p',{className:'small',textContent:W.quadHint})
  panel.replaceChildren(
    pick, hint, jointBox,
    el('label', { className: 'check' }, limits, el('span', { textContent: W.keepRange })),
    rangeNote,
    el('div', { className: 'row' }, flip, clear),
    el('h2', { textContent: W.myPoses }), el('div', { className: 'keep' }, nameBox, keepButton), list)

  // ---------------------------------------------------------------- the edit
  const stores = () => [...new Set(info.sel?.moves.map(m => m.id) ?? [])]
  /** Changes the edit of the state through `f`. */
  function write(f) {
    const s = state(), e = structuredClone(s.e ?? {})
    f(e)
    const clean = parseEdit(e)
    if (clean) s.e = clean; else delete s.e
  }
  /** An added pair that still follows the first is set on its own before it is moved. */
  function own(e) {
    const p = info.sel?.pair
    if (!p || info.sel.free || e['free' + p]) return
    for (const [id, v] of Object.entries(info.follow)) if (pairOf(id) === p) e[id] ??= [...v]
    e['free' + p] = [1]
    card(W.nowOwn(p + 1))
  }
  const slider = m => state().f === 0 && !m.unit ? [-180, 180] : m.unit ? [m.lo, m.hi]
    : [Math.floor(Math.min(m.lo, m.from, m.v)), Math.ceil(Math.max(m.hi, m.from, m.v))]
  /** Sets one movement to `v` degrees as shown. */
  function set(m, v) {
    const [lo, hi] = state().f === 0 && !m.unit ? [-180, 180] : m.unit ? [m.lo, m.hi] : [Math.floor(Math.min(m.lo, m.from)), Math.ceil(Math.max(m.hi, m.from))]
    v = Math.min(hi, Math.max(lo, v))
    write(e => {
      own(e)
      const a = e[m.id] ?? [...info.sel.raw[m.id]]
      a[m.i] = v - m.offset; e[m.id] = a
    })
    m.v = v // until the engine answers
  }
  function follow(on) {
    const p = info.sel?.pair
    if (!p) return
    change(() => write(e => {
      if (on) { for (const id of Object.keys(e)) if (pairOf(id) === p) delete e[id]; delete e['free' + p] } else own(e)
    }))
  }
  function copyOver() {
    const side = parsed(sel)[2]
    change(() => write(e => {
      own(e)
      for (const id of stores()) {
        const a = e[id] ?? info.sel.raw[id]
        if (side) e[otherSide(id)] = [...a]; else e[id] = flipped(id, a)
      }
    }))
  }

  // ---------------------------------------------------------------- saved poses, on this device only
  const read = () => { try { const x = JSON.parse(localStorage.getItem('monster-worlds-trial-poses')); return Array.isArray(x) ? x.filter(p => typeof p?.n === 'string' && typeof p.p === 'string').slice(0, 60) : [] } catch { return [] } }
  const store = x => { try { localStorage.setItem('monster-worlds-trial-poses', JSON.stringify(x)); return true } catch { card(W.cannotKeep); return false } }
  function keepPose() {
    const s = state(), all = read(), n = nameBox.value.trim() || W.myPose(all.length + 1)
    if (store([{ n, p: s.p, e: s.e, f: s.f, family:family() }, ...all.filter(x => x.n !== n || savedFamily(x)!==family())])) { nameBox.value = ''; showKept(); card(W.kept(n)) }
  }
  function showKept() {
    list.replaceChildren(...read().filter(x=>savedFamily(x)===family()).map(x => el('div', { className: 'row mine' },
      el('button', { type: 'button', textContent: x.n, onclick: () => change(() => { const s = state(); s.p = x.p; const e = parseEdit(x.e); if (e) s.e = e; else delete s.e; if (x.f === 0) s.f = 0; else delete s.f }) }),
      el('button', { type: 'button', textContent: W.remove, ariaLabel: x.n + W.remove, onclick: () => { store(read().filter(y => y.n !== x.n||savedFamily(y)!==family())); showKept() } }))))
  }
  let shownQuad=family()
  showKept()

  // ---------------------------------------------------------------- the chosen joint
  function choose(id, move = 0) {
    sel = id; active = move; info.sel = null; built = ''; seen = null
    hint.hidden=!four()||!!id
    jointBox.hidden = true; pick.value = id ?? ''
    if (id) sheetUp()
    ask(false); refresh()
  }
  function options() {
    const ids = info.dots.map(d => d.id).filter(id => four()||id !== 'head'), key = ids.join()
    if (pick.dataset.key === key) return
    pick.dataset.key = key
    const group = id => {
      if(species()) {
        if(species()==='fusion'){
          if(/^spine3[0-5]$/.test(id))return '追加の背骨'
          if(/^spine/.test(id))return state().w.base==='fish'?'魚の胴':+id.slice(5)<5?'蛇の胴':'とぐろと尾'
          if(/^(nape|skull|bite)/.test(id))return '追加の頭'
          if(/^aux/.test(id))return '追加の肢'
          if(state().w.base==='horse'&&/^(hip|knee|ankle|toes)/.test(id))return '馬の'+(id.endsWith('~1')?'前脚':'後脚')
          if(/^(shoulder|elbow|wrist|fingers)/.test(id))return (id.endsWith('L')?'左':'右')+(state().w.frame==='human'?'の腕':state().w.fore==='feathers'?'の前翼':'の前脚')
        }
        if(/^spine/.test(id))return +id.slice(5)<10?'首と胴':+id.slice(5)<30?'とぐろ':'尾'
        if(/^(wing|pec|vent|hip|knee|ankle|toes|talon)/.test(id))return (id.endsWith('L')?'左':'右')+(/wing/.test(id)?'の翼':/^(pec|vent)/.test(id)?'のひれ':'の脚')
        return /^(tail|caudal|dorsal)/.test(id)?'尾と背中':'胴と頭'
      }
      const [, j, s, p] = parsed(id); if(four()&&s)return W.side[s]+(/shoulder|elbow|wrist|fingers/.test(j)?'前脚':'後脚'); return s ? (p ? W.pairName(+p + 1) : '') + W.side[s] + (/shoulder|elbow|forearm|wrist|girdle|fingers/.test(j) ? W.armWord : W.legWord) : j.startsWith('tail') ? W.parts.tail : W.trunkWord }
    const groups = new Map()
    for (const id of ids) (groups.get(group(id)) ?? groups.set(group(id), []).get(group(id))).push(id)
    pick.replaceChildren(el('option', { value: '', textContent: W.jointPick }), ...[...groups].map(([name, g]) => el('optgroup', { label: name }, ...g.map(id => el('option', { value: id, textContent: titleOf(id) })))))
    if (sel && !ids.includes(sel)) choose(null); else pick.value = sel ?? ''
  }
  const label = (m, i) => m.key === 'finger' || m.key === 'thumb' ? W.fingerName(i, info.sel.moves.filter(x => x.key === 'finger').length + 1) : describe(m.key)[0]
  function buildRows() {
    const s = info.sel
    title.textContent = titleOf(sel)
    let finger = 0
    rows.replaceChildren(...s.moves.map((m, n) => {
      const name = label(m, m.key === 'finger' || m.key === 'thumb' ? finger++ : n), words = describe(m.key)
      const out = el('output'), range = el('input', { type: 'range', step: 1 }), ends = el('small')
      range.setAttribute('aria-label', titleOf(sel) + ' ' + name)
      range.oninput = () => { if (!info.sel) return; begin(); set(info.sel.moves[n], +range.value); active = n; values(range); ask(true, true) }
      range.onchange = () => { commit(); ask(false) }
      const step = d => el('button', { type: 'button', textContent: d < 0 ? '−' : '＋', ariaLabel: name + ' ' + (d < 0 ? words[1] : words[2]), onclick: () => { active = n; const now = info.sel.moves[n]; change(() => set(now, Math.round(now.v) + d)) } })
      const axis = el('button', { type: 'button', className: 'axisName', onclick: () => { active = n; values(); refresh() } }, el('i'), el('span', { textContent: name }))
      axis.firstChild.style.background = AXIS_COLOURS[n % 3]
      const row = el('div', { className: 'knob joint' }, axis, out, step(-1), range, step(1),
        el('div', { className: 'ends' }, el('span', { textContent: '− ' + words[1] }), ends, el('span', { textContent: words[2] + ' ＋' })))
      return row
    }))
    jointBox.hidden = false
  }
  /** Brings the sliders to the numbers. */
  function values(skip) {
    const s = info.sel
    if (!s) return
    s.moves.forEach((m, n) => {
      const row = rows.children[n]
      if (!row) return
      const range = row.querySelector('input'), out = row.querySelector('output'), unit = m.unit ?? '°'
      const [lo, hi] = slider(m), v = Math.round(m.v), outside = !m.unit && (m.v < m.lo - .6 || m.v > m.hi + .6)
      if (range !== skip) { range.min = lo; range.max = hi; range.value = v }
      out.textContent = (v || 0) + unit; out.classList.toggle('outside', outside)
      row.querySelector('small').textContent = m.unit ? '' : W.rangeOf(m.lo, m.hi)
      row.classList.toggle('active', n === active)
    })
    followRow.hidden = !s.pair; followBox.checked = !!s.pair && !s.free
    const side = parsed(sel)[2]
    copy.textContent = side ? W.copySide(W.side[side === 'L' ? 'R' : 'L']) : W.flipJoint
    copy.hidden = !side && !/^(neck|chest|loin|body|eyes|tail\d)$/.test(sel)
    reset.disabled = !s.moves.some(m => state().e?.[m.id]) && !(four() && sel==='body' && state().e?.root)
    const j = parsed(sel)[1]
    note.textContent = four()?'':W.jointNotes[j] ?? (/^tail/.test(j) ? W.jointNotes.tail : '')
    note.hidden = !note.textContent
  }
  function closer() {
    const at = info.sel?.moves.find(m => m.at)?.at ?? info.dots.find(d => d.id === sel)?.at
    if (!at) return
    const dir = cam.position.clone().sub(orbit.target).normalize(), to = new V(at[0], at[1] + lift(), at[2])
    cam.clearViewOffset(); orbit.target.copy(to); cam.position.copy(to).addScaledVector(dir, /^(fingers|toes|eyes)/.test(sel) ? .65 : /^(wrist|jaw)/.test(sel) ? 1.1 : 1.8)
    orbit.update(); zoomed = true; refresh()
  }

  // ---------------------------------------------------------------- on the figure
  const screen = p => { const q = new V(p[0], p[1] + lift(), p[2]).project(cam); return { x: (q.x + 1) / 2 * stage.clientWidth, y: (1 - q.y) / 2 * stage.clientHeight, z: q.z } }
  /** The points that fit without crowding, the important ones first. */
  function visible() {
    const s = sel ? parsed(sel) : null
    const order = d => { const [, j] = parsed(d.id), n = species() ? (draggable(d.id)?-3:j==='head'||j==='jaw'?0:1) : four() && (j==='toes'||j==='fingers')?-2:PRIORITY.indexOf(j); return (d.id === sel ? -100 : n) + pairOf(d.id) * .5 }
    const out = []
    for (const d of [...info.dots].sort((a, b) => order(a) - order(b))) {
      const [, j, side, p] = parsed(d.id), q = screen(d.at)
      // fingers only when the camera is near or the hand is the chosen thing
      if (!four() && j === 'fingers' && !(s && /^(wrist|fingers|forearm)$/.test(s[1]) && s[2] === side && s[3] === p) && cam.position.distanceTo(new V(d.at[0], d.at[1] + lift(), d.at[2])) > 1.3) continue
      const gap=species() ? (draggable(d.id)?19:29) : four() && (j==='toes'||j==='fingers') ? 16 : 26
      if (d.id !== sel && out.some(o => Math.hypot(o.x - q.x, o.y - q.y) < gap)) continue
      out.push({ ...q, id: d.id, at: d.at })
    }
    return out
  }
  /** Where the handle sits: clear of the joint's own point, and not under the buttons at the top and bottom of the stage. */
  function place(c, h) {
    let x = h.x - c.x, y = h.y - c.y, long = Math.hypot(x, y)
    if (long < 44) { if (long < 1) { x = 0; y = -1; long = 1 } x *= 44 / long; y *= 44 / long }
    const tall = stage.clientHeight, box = [22, stage.clientWidth - 22, Math.min(118, tall * .25), tall - Math.min(150, tall * .25)]
    let k = 1
    if (x > 0 && c.x + x > box[1]) k = Math.min(k, (box[1] - c.x) / x)
    if (x < 0 && c.x + x < box[0]) k = Math.min(k, (box[0] - c.x) / x)
    if (y > 0 && c.y + y > box[3]) k = Math.min(k, (box[3] - c.y) / y)
    if (y < 0 && c.y + y < box[2]) k = Math.min(k, (box[2] - c.y) / y)
    k = Math.max(k, Math.min(1, 44 / Math.hypot(x, y))) // never back onto the joint
    return { x: c.x + x * k, y: c.y + y * k }
  }
  /** The fan of the active movement: its points in space and on the screen. */
  function fan() {
    const m = info.sel?.moves[active]?.axis ? info.sel.moves[active] : info.sel?.moves.find(x => x.axis)
    if (!m) return null
    const at = new V(...m.at), axis = new V(...m.axis), ref = new V(...m.ref), side = axis.clone().cross(ref)
    const px = stage.clientHeight / (2 * Math.tan(cam.fov * D / 2) * cam.position.distanceTo(at.clone().setY(at.y + lift())))
    const r = Math.min(Math.max(m.len, 58 / px), 110 / px)
    const point = (deg, k = 1) => screen(at.clone().addScaledVector(ref, Math.cos(deg * D) * r * k).addScaledVector(side, Math.sin(deg * D) * r * k).toArray())
    const limit = state().f === 0 ? [-180, 180] : [m.lo, m.hi]
    return { m, at, r, px: r * px, point, from: Math.min(limit[0], m.v) - m.v, to: Math.max(limit[1], m.v) - m.v, outside: m.v < m.lo - .6 || m.v > m.hi + .6, handle: place(screen(m.at), point(0, 1.18)), centre: screen(m.at) }
  }
  function draw() {
    const w = stage.clientWidth, h = stage.clientHeight, r = Math.min(devicePixelRatio, 2)
    if (marks.width !== w * r || marks.height !== h * r) { marks.width = w * r; marks.height = h * r }
    const c = marks.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h)
    marks.hidden = !mode
    if (!mode) return
    shown = visible()
    const f = fan()
    const line = (a, b, colour, width) => { c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.strokeStyle = '#15171ccc'; c.lineWidth = width + 2.5; c.stroke(); c.strokeStyle = colour; c.lineWidth = width; c.stroke() }
    const disc = (p, radius, fill, ring, width = 2) => { c.beginPath(); c.arc(p.x, p.y, radius, 0, 7); c.fillStyle = fill; c.fill(); if (ring) { c.strokeStyle = ring; c.lineWidth = width; c.stroke() } }
    if (f) {
      const steps = Math.max(2, Math.ceil((f.to - f.from) / 6)), edge = Array.from({ length: steps + 1 }, (_, i) => f.point(f.from + (f.to - f.from) * i / steps))
      const colour = f.outside ? '#e2553a' : AXIS_COLOURS[info.sel.moves.indexOf(f.m) % 3]
      c.beginPath(); c.moveTo(f.centre.x, f.centre.y); for (const p of edge) c.lineTo(p.x, p.y); c.closePath()
      c.globalAlpha = .24; c.fillStyle = colour; c.fill(); c.globalAlpha = 1
      c.beginPath(); edge.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.strokeStyle = colour; c.lineWidth = 2; c.stroke()
      line(f.centre, f.handle, '#fff', 2)
    }
    // the axes, each through its joint
    info.sel?.moves.forEach((m, n) => {
      if (!m.axis) return
      if (m.key === 'finger' || m.key === 'thumb') { if (n !== active) return }
      const px = f ? f.r : .12, end = k => screen([0, 1, 2].map(d => m.at[d] + m.axis[d] * px * k)), on = f && f.m === m
      c.globalAlpha = on ? 1 : .75; line(end(-.9), end(.9), AXIS_COLOURS[n % 3], on ? 4 : 2); c.globalAlpha = 1
    })
    for (const d of shown) {
      const on = d.id === sel, pull = draggable(d.id)
      disc(d, on ? 8 : pull ? 6 : 4, on ? '#e2553a' : pull ? '#e9dcc0' : '#ffffffb0', on ? '#fff' : '#15171ce0', 2)
    }
    if (f) { disc(f.handle, 13, '#15171cd0', f.outside ? '#e2553a' : '#fff', 2.5); disc(f.handle, 5, f.outside ? '#e2553a' : '#fff') }
  }

  // ---------------------------------------------------------------- the finger
  const at = e => { const b = stage.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top } }
  const ray = new T.Raycaster()
  const onPlane = (p, plane) => { ray.setFromCamera(new T.Vector2(p.x / stage.clientWidth * 2 - 1, 1 - p.y / stage.clientHeight * 2), cam); return ray.ray.intersectPlane(plane, new V()) }
  stage.addEventListener('pointerdown', e => {
    if (!mode || e.target !== canvas || e.button) return
    if (drag) return e.stopImmediatePropagation()
    const p = at(e), reach = e.pointerType === 'mouse' ? 14 : 22, far = q => Math.hypot(q.x - p.x, q.y - p.y)
    const f = fan()
    let hit = null
    if (f && far(f.handle) <= reach + 2) {
      // how far the handle goes on the screen for one degree; where the fan is seen edge on, a plain sideways or up and down pull
      const a = f.point(0, 1.18), b = f.point(8, 1.18), t = { x: (b.x - a.x) / 8, y: (b.y - a.y) / 8 }, least = f.px * D * .7, long = Math.hypot(t.x, t.y)
      if (long < least) { if (long > 1e-3) { t.x *= least / long; t.y *= least / long } else t.y = -least }
      hit = { kind: 'turn', n: info.sel.moves.indexOf(f.m), v: f.m.v, t }
    } else {
      let best = null
      for (const d of shown) if (far(d) <= reach && (!best || far(d) < far(best))) best = d
      if (best) {
        const from = new V(best.at[0], best.at[1] + lift(), best.at[2]), plane = new T.Plane().setFromNormalAndCoplanarPoint(cam.getWorldDirection(new V()), from)
        hit = { kind: draggable(best.id) ? 'pull' : 'tap', id: best.id, plane, off: from.clone().sub(onPlane(p, plane) ?? from) }
      }
    }
    if (!hit) return
    e.stopImmediatePropagation(); e.preventDefault(); orbit.enabled = false
    try { canvas.setPointerCapture(e.pointerId) } catch {}
    drag = { ...hit, pointer: e.pointerId, x: p.x, y: p.y, on: false, serial: ++serial }
    if (hit.kind !== 'turn') { const id = hit.id === 'head' && !four() ? 'neck' : hit.id; if (id !== sel) choose(id) }
  }, true)
  addEventListener('pointermove', e => {
    if (drag?.pointer !== e.pointerId || drag.done) return
    const p = at(e)
    if (!drag.on) {
      if (drag.kind === 'tap' || Math.hypot(p.x - drag.x, p.y - drag.y) < 6) return
      drag.on = true; begin(); card('')
    }
    if (drag.kind === 'turn') {
      const m = info.sel?.moves[drag.n]
      if (!m) return
      active = drag.n
      set(m, Math.round(drag.v + ((p.x - drag.x) * drag.t.x + (p.y - drag.y) * drag.t.y) / (drag.t.x ** 2 + drag.t.y ** 2)))
      values(); ask(true, true)
    } else {
      const hit = onPlane(p, drag.plane)
      if (!hit) return
      const to = hit.add(drag.off)
      drag.to = [to.x, to.y - lift(), to.z]
      ask(true, true)
    }
  })
  const drop = e => {
    if (drag?.pointer !== e.pointerId || drag.done) return
    orbit.enabled = true
    if (!drag.on) { drag = null; return }
    if (drag.kind === 'turn') { drag = null; commit(); return ask(false) }
    drag.done = true; ask(false) // the last move; it is closed into one step when the answer is in
  }
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop)

  return {
    get mode() { return mode },
    get dragging() { return !!drag?.on },
    get zoomed() { return zoomed },
    get sel() { return sel },
    unzoom() { zoomed = false },
    draw,
    show() {
      if(shownQuad!==family()){
        shownQuad=family(); showKept(); sel=null; built=''; seen=null; info={dots:[],sel:null,follow:{},pairs:1}
        jointBox.hidden=true;pick.dataset.key='';nameBox.value=''
      }
      hint.hidden=!four()||!!sel
      flip.textContent=four()?'左右を反転':W.mirrorAll
      hint.textContent=types[species()]?.hint ?? W.quadHint
      clear.textContent=species()?'最初の姿勢に戻す':four()?'立ち姿に戻す':W.resetAll
      rangeNote.textContent=species()?'可動域は創作用の推定です。極端に曲げると体が重なる場合があります。':four()?W.quadRange:W.rangeNote
      limits.checked = state().f !== 0; flip.disabled = false; clear.disabled = !state().e; values() },
    /** What this part adds to a job for the engine. */
    job(floor) {
      const s = state(), out = { e: s.e, joints: mode, sel: mode ? sel : null }
      if (drag?.kind === 'pull' && drag.on && drag.to) out.drag = { serial: drag.serial, id: drag.id, to: drag.to, floor, limits: s.f !== 0 }
      return out
    },
    /** What the engine answered. */
    result(m, job) {
      if (m.edit && drag && job.drag?.serial === drag.serial) {
        const s = state(), e = parseEdit(m.edit)
        if (e) s.e = e; else delete s.e
        if (drag.done && !job.live) { drag = null; commit() }
      }
      if (!m.dots) return
      info = { dots: m.dots, sel: m.sel && m.sel.id === sel ? m.sel : null, follow: m.follow, pairs: m.pairs }
      options()
      if (info.sel) {
        const key = sel + info.sel.moves.map(x => x.key).join()
        if (key !== built) { built = key; if (active >= info.sel.moves.length || !info.sel.moves[active].axis) active = Math.max(0, info.sel.moves.findIndex(x => x.axis)); buildRows() }
        values(rows.querySelector('input:active') ?? undefined)
        jointBox.hidden = false
        if (seen !== sel) { seen = sel; const body = $('tab-pose'); body.scrollTop += title.parentElement.getBoundingClientRect().top - body.getBoundingClientRect().top - 4 }
      }
      clear.disabled = !state().e
    },
    check: { get info() { return info }, get shown() { return shown }, fan, choose: (id, n) => choose(id, n), setMode }
  }
}
