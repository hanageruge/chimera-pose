import { createTutorial, editorURL } from './tutorial.js'
import { createRoulette } from './roulette.js'
import { adaptable } from './pairing.js'
import { pairControls } from './pair-controls.js'
import { accentChoices } from './accents.js'
import { fusionControls } from './fusion-controls.js'
import { isFusion, presetFusion, slots, sharkWalker, mixSource, children, labelChild, title as fusionTitle, unlocked } from './fusion.js'
import { animals, isAnimal, isSpecies, variations } from './fauna.js'
import { isQuad, QUADS, quadVariants, natureTypes } from './quad-layout.js'
import { fourControls } from './quad-controls.js'
import { guideMap } from './maps.js'
// The screen: a figure in 3D and a panel to reshape, pose and save it. The calculations run in engine.js.
import { SPECIES, readWild, offspring, scaleOf, hybrid } from './lineage.js'
import * as T from 'three'
import { OrbitControls } from './OrbitControls.js'
import { SCHEMA, FORMAT, SAMPLES, randomRecipe, parseRecipe } from './make.js'
import { W } from './words.js'
import { HEAD_THUMBS } from './thumbs.js'
import { EYE_SCHEMA, IRIS, PUPILS } from './eyes.js'
import { HIDES, HIDE_IDS } from './hide.js'
import { hideMaterial, eyeMaterial, hornMaterial, growthMaterial } from './hide-material.js'
import { parseEdit } from './pose-format.js'
import { createPoseEdit } from './pose-edit.js'

const $ = id => document.getElementById(id), V = T.Vector3
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }
const press = (e, on) => e.setAttribute('aria-pressed', !!on)
const host = globalThis.monsterHost // how this build reads its data and starts its worker, see build-page.mjs

for (const e of document.querySelectorAll('[data-t]')) e.textContent = W[e.dataset.t]
$('marks').replaceChildren(...W.legendMarks.map(t => el('span', { textContent: t })))
document.title = W.title

// ---------------------------------------------------------------- state
const PARTS = {
  eyes: ['eyes.show', 'eyes.size', 'eyes.shape', 'eyes.bulge', 'eyes.gap', 'eyes.pupil', 'eyes.kind', 'eyes.iris'],
  head: ['head.kind', 'head.size', 'head.tall', 'head.wide', 'head.deep'], horns: ['horns.kind', 'horns.size', 'horns.spread'], jaw: ['jaw.size', 'jaw.long', 'jaw.wide', 'jaw.open'],
  cervical: ['cervical.count', 'cervical.length'], clavicle: ['clavicle.length'], ribs: ['ribs.pairs', 'ribs.mode', 'ribs.width', 'ribs.depth'],
  lumbar: ['lumbar.count', 'lumbar.length'], pelvis: ['pelvis.width'], tail: ['tail.length', 'tail.thick'], arms: ['arms.pairs'], upperArm: ['upperArm.length', 'upperArm.thick'], forearm: ['forearm.length', 'forearm.thick'],
  hand: ['hands.kind', 'hand.size'], fingers: ['fingers.count', 'fingers.length'], thigh: ['thigh.length', 'thigh.thick'], shank: ['shank.length', 'shank.thick'], foot: ['feet.kind', 'foot.size']
}
const LOADS = {
  head: ['skullBase'], cervical: ['cervical'], clavicle: ['clavicle', 'scapula'], ribs: ['ribs', 'thoracic'], lumbar: ['lumbar'], pelvis: ['pelvis'],
  arms: ['clavicle', 'humerus'], upperArm: ['humerus'], forearm: ['forearm'], hand: ['hand'], fingers: ['hand'], thigh: ['femur'], shank: ['shank'], foot: ['foot']
}
const spec = key => { const [p, k] = key.split('.'); return SCHEMA[p][k] }

/** The recipe holds only what differs from standard. */
function tidy(r) {
  const out = {}
  for (const [p, knobs] of Object.entries(SCHEMA)) for (const [k, s] of Object.entries(knobs)) {
    let v = r?.[p]?.[k]
    if (v === undefined) continue
    if (s.sides && typeof v === 'object') v = (v.L ?? s.def) === (v.R ?? s.def) ? v.L ?? s.def : { L: v.L ?? s.def, R: v.R ?? s.def }
    if (v !== s.def) (out[p] ??= {})[k] = v
  }
  return out
}
const LOOKS = ['bones', 'both', 'hide']
const SURFACES = ['scales', 'smooth', 'fur']
const layerOf = s => s.w?.nature ? 'pebble' : s.t === 'fur' ? 'mane' : s.t === 'smooth' ? 'pebble' : 'plate'
const first = () => ({ r: tidy(SAMPLES[0].recipe), x: 'man', p: 'pose/stand', o: 1, s: 2, k: 'both', c: HIDE_IDS[0] })
let state = first(), past = [], future = [], before = null, linked = true, part = null

// ---------------------------------------------------------------- keeping: the address and this device
const encode = s => btoa(JSON.stringify(s)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
/** A saved state, or null for anything that is not one. */
function decode(text) {
  try {
    if (typeof text !== 'string' || text.length > 6000) return null
    const o = JSON.parse(atob(text.replaceAll('-', '+').replaceAll('_', '/')))
    parseRecipe(o.r)
    const w = o.w && readWild(o.w)
    return { ...(w ? { w } : {}), r: tidy(o.r), x: o.x === 'woman' ? 'woman' : 'man', p: typeof o.p === 'string' ? o.p : 'pose/stand', o: o.o === 0 ? 0 : 1, s: o.s >= 1 && o.s <= 3 ? o.s : 2, k: LOOKS.includes(o.k) ? o.k : 'both', c: HIDE_IDS.includes(o.c) ? o.c : HIDE_IDS[0], ...(SURFACES.includes(o.t) && o.t !== 'scales' ? { t: o.t } : {}), ...(o.e && parseEdit(o.e) ? { e: parseEdit(o.e) } : {}), ...(o.f === 0 ? { f: 0 } : {}) }
  } catch { return null }
}
const store = { get: () => { try { return localStorage.getItem('monster-worlds-trial') } catch { return null } }, set: v => { try { localStorage.setItem('monster-worlds-trial', v) } catch {} } }
const fromHash = () => { try {
  if(location.hash==='#shark')return {...first(),...sharkWalker()}
  return decode(/[#&]m=([\w-]+)/.exec(location.hash)?.[1]) } catch { return null } }
const linkNow = () => editorURL().href.split('#')[0] + '#m=' + encode(state)
function keep() {
  const code = encode(state)
  store.set(code)
  try { history.replaceState(null, '', '#m=' + code) } catch {}
  $('link').value = linkNow(); $('copied').textContent = ''
}

// ---------------------------------------------------------------- history
const snap = () => JSON.stringify(state)
const begin = () => { roulette.close(); before ??= snap() }
function commit() {
  if (before && before !== snap()) { past.push(before); if (past.length > 80) past.shift(); future = []; keep() }
  before = null; buttons()
  if (isAnimal(state.w)) showFour()
}
/** One change that can be undone. */
function change(f) { begin(); f(); commit(); show(); ask(false) }
function step(from, to) {
  roulette.close()
  if (!from.length) return
  to.push(snap()); state = JSON.parse(from.pop()); before = null; keep(); buttons(); show(); ask(false)
}
function buttons() {
  $('undo').disabled = !past.length; $('redo').disabled = !future.length
  if(review && review.recipe!==snap())clearReview()
}

// ---------------------------------------------------------------- the scene
const canvas = $('view'), stage = $('stage')
let gl
try { gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }) } catch (e) { $('loading').textContent = W.noGL; throw e }
const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .05, 80), sun = new T.DirectionalLight(0xfff0db, 2.73), back = new T.DirectionalLight(0xb3d5ff, 2.66)
sun.position.set(-1, 4, 3); back.position.set(2.5, 2.2, -3)
scene.add(new T.HemisphereLight(0xe5e9ff, 0x483947, 1.44), sun, back)
const floor = new T.Mesh(new T.CircleGeometry(1, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x262a34, transparent: true, opacity: .8 }))
// Up to six fading contact patches, all in the existing floor draw call. They
// disappear with the floor in transparent, depth and line-art exports.
const plainFloor=floor.material
const pads=Array.from({length:6},()=>new T.Vector4())
const animalFloor=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{pads:{value:pads}},
  vertexShader:`varying vec2 ground; varying vec2 disc;
    void main(){vec4 world=modelMatrix*vec4(position,1.);ground=world.xz;disc=position.xz;
      gl_Position=projectionMatrix*viewMatrix*world;}`,
  fragmentShader:`uniform vec4 pads[6]; varying vec2 ground; varying vec2 disc;
    void main(){
      float shade=.0;
      for(int i=0;i<6;i++){
        vec2 v=(ground-pads[i].xy)/pads[i].w;
        shade+=exp(-dot(v,v)*1.65)*pads[i].z;
      }
      float r=length(disc);
      vec3 base=mix(vec3(.078,.091,.113),vec3(.169,.187,.221),smoothstep(.13,1.,r));
      gl_FragColor=vec4(pow(base*(1.-.9*min(1.,shade)),vec3(2.2)),.93*(1.-smoothstep(.85,1.,r)));
      #include <colorspace_fragment>
    }`
})
floor.renderOrder = -1; floor.position.y = -.002; scene.add(floor)
cam.position.set(1.7, 1.0, 4.2)
const orbit = new OrbitControls(cam, canvas)
orbit.target.set(0, .85, 0); orbit.minDistance = .5; orbit.maxDistance = 30; orbit.maxPolarAngle = Math.PI * .6; orbit.enablePan = false
orbit.addEventListener('change', () => refresh())
// Only the interactive view changes resolution. The output camera renders
// to an independent full-size target, even on a high-DPR mobile screen.
const smallDevice=()=>matchMedia('(pointer: coarse)').matches || innerWidth<=700
let restoreTimer, inMotion=false
function renderScale(moving){
  const ratio=Math.min(devicePixelRatio,moving?1.3:2)
  if(gl.getPixelRatio()!==ratio){gl.setPixelRatio(ratio);refresh()}
}
function movingView(){
  if(!smallDevice())return
  if(!inMotion){inMotion=true;renderScale(true)}
  clearTimeout(restoreTimer)
  restoreTimer=setTimeout(()=>{inMotion=false;renderScale(false)},180)
}
let tour, orbiting=false
orbit.addEventListener('start',()=>{orbiting=true})
orbit.addEventListener('end',()=>{orbiting=false})
orbit.addEventListener('change',()=>{if(orbiting){movingView();tour?.rotated()}})
let queued = 0
function drawStage(){
  queued=0
  gl.render(scene,cam)
  poseEdit?.draw()
  painted()
}
const refresh = () => { queued ||= requestAnimationFrame(drawStage) }
let poseEdit = null

const naturalMaterials = Object.fromEntries(['rock','crystal','roots'].map(k=>[k,growthMaterial(k)]))
const material = {
  paint: new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.57}),
  bones: new T.MeshStandardMaterial({ vertexColors: true, roughness: .72 }),
  veil: new T.MeshStandardMaterial({ color: 0xa9b0c8, roughness: .6, transparent: true, opacity: .25, depthWrite: false }),
  hide: hideMaterial(),
  lids: hideMaterial({ lids: true }),
  horn: hornMaterial(),
  eyes: eyeMaterial(),
  teeth: new T.MeshStandardMaterial({ color: 0xd9cfb4, roughness: .45 })
}
/** A set of bone matrices shared by the meshes that hang on it, standing on the floor. */
function rig() {
  const group = new T.Group(), bones = Array.from({ length: 768 }, () => { const b = new T.Bone(); b.matrixWorldAutoUpdate = false; return b })
  const skeleton = new T.Skeleton(bones, bones.map(() => new T.Matrix4()))
  scene.add(group)
  return { group, bones, skeleton, meshes: {} }
}
const boneRig = rig(), skinRig = rig(), eyeRig = rig()
function mesh(r, name, d, mat) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(d.P, 3)); g.setAttribute('normal', new T.BufferAttribute(d.N, 3))
  g.setAttribute('skinIndex', new T.BufferAttribute(d.J, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(d.W, 4, true))
  g.setIndex(new T.BufferAttribute(d.F, 1))
  if (d.extra) g.setAttribute('extra', new T.BufferAttribute(d.extra, d.extra.length / (d.P.length / 3)))
  if (name === 'eyes') g.userData.primaryCount=d.primaryCount
  if (name === 'paint') g.setAttribute('color',g.getAttribute('extra'))
  if (name === 'bones') g.setAttribute('color', new T.BufferAttribute(new Float32Array(d.P.length), 3))
  let m = r.meshes[name]
  if (!m) { m = r.meshes[name] = new T.SkinnedMesh(g, mat); r.group.add(m); m.bindMode = 'detached'; m.bind(r.skeleton, new T.Matrix4()); m.frustumCulled = false }
  else { m.geometry.dispose(); m.geometry = g; m.material = mat }
  m.renderOrder = mat === material.veil ? 2 : 0
}
function setMatrices(r, M, lift) {
  for (let i = 0; i < M.length / 16; i++) r.bones[i].matrixWorld.fromArray(M, i * 16)
  r.group.position.y = lift; r.group.updateMatrixWorld()
}
/** Shows what belongs to the look. The hide is never put on a skin that was not made for it (its cover is in the shape). */
const mainEyes=(p,n)=>n?p.subarray(0,3*n):p
function dress() {
  const hidden = state.k === 'hide', fits = hidden === !!geoHide, bare = skinRig.meshes.shown, s = skinRig.meshes.skin, lid = skinRig.meshes.lids, e = eyeRig.meshes.eyes
  boneRig.group.visible = !hidden || !fits
  skinRig.group.visible = state.k !== 'bones' && fits
  if (s) { s.material = hidden ? material.hide : material.veil; s.renderOrder = hidden ? 0 : 2 }
  if (lid) lid.visible = hidden && lid.userData.there
  if (skinRig.meshes.paint) skinRig.meshes.paint.visible = hidden && skinRig.meshes.paint.userData.there
  if (skinRig.meshes.nature) skinRig.meshes.nature.visible = hidden && skinRig.meshes.nature.userData.there
  if (bare) bare.visible = hidden && bare.userData.there
  if (skinRig.meshes.teeth) skinRig.meshes.teeth.visible = hidden && skinRig.meshes.teeth.userData.there
  if (e) e.visible = fits && (hidden && !geoSocket || state.r.eyes?.show !== 0)
  for (const id of ['plate','mane','pebble']) {
    const b = skinRig.meshes[id]
    if (b) b.visible = hidden && b.userData.there && (state.t || 'scales') === ({plate:'scales',mane:'fur',pebble:'smooth'})[id]
  }
  material.hide.setHide(HIDES[state.c], state.w?.nature ?? state.t, state.w?.id)
  material.lids.setHide(HIDES[state.c], state.w?.nature ?? state.t, state.w?.id)
  material.eyes.setEyes(IRIS[state.r.eyes?.iris ?? 'amber'], PUPILS.indexOf(state.r.eyes?.kind ?? 'slit'), state.w?.id)
  refresh()
}

// ---------------------------------------------------------------- colours of the bones
const colour = hex => new T.Color(hex).toArray() // to linear
const BONE = colour('#e9dcc0'), AMBER = colour('#f0a62a'), RED = colour('#d8331f'), PICK = colour('#f08a6c')
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
const tint = x => x <= 1.15 ? BONE : x < 2 ? mix(BONE, AMBER, (x - 1.15) / .85) : mix(AMBER, RED, Math.min(1, (x - 2) / 3))
let geo = null, report = null
function paintBones() {
  const m = boneRig.meshes.bones
  if (!m || !geo || !report || !boneRig.group.visible) return
  const a = m.geometry.attributes.color.array, { part: ids, loadId } = geo, chosen = part ? report.parts.indexOf(part) : -1
  const own = state.o ? report.loads.map(() => BONE) : report.loads.map(l => tint(l.load))
  const picked = own.map(c => mix(c, PICK, .7)), plain = mix(BONE, PICK, .7)
  for (let i = 0; i < ids.length; i++) {
    const l = loadId[i], on = ids[i] === chosen, c = l < 0 ? on ? plain : BONE : (on && state.o ? picked : own)[l]
    a[i * 3] = c[0]; a[i * 3 + 1] = c[1]; a[i * 3 + 2] = c[2]
  }
  m.geometry.attributes.color.needsUpdate = true; refresh()
}

// ---------------------------------------------------------------- asking the engine
let geoHide = false, geoSocket = false, eyesNow = []
let engine, busy = null, wanted = null, jobId = 0, haveKey = '', lastResult = null, fitted = '', busyTimer = 0
const loaded = {}, poses = new Map()
const stats = { jobs: [], drafts: [], engine: [], handed: [], drawing: 0 } // times of the last updates, for measuring

function ask(draft, live = false) { // live: only the pose changes while a finger drags, the figure stays where it stands
  if(draft)movingView()
  wanted = { draft, live, at: wanted?.at ?? performance.now() } // the oldest change not yet in the picture
  send()
}
// Both side heads can be the first imported skull on an otherwise procedural animal.
const usesSkull=w=>w?.id==='trike'||isFusion(w)&&[w.face,w.leftFace,w.rightFace].some(f=>
  ['deer','bull','mandrill','baboon','gorilla','mammoth','triceratops'].includes(f))
const requiredData=()=>usesSkull(state.w)?'animals':isAnimal(state.w)?null:state.x
async function loadData(key) {
  if(key!=='animals'&&loaded.animals)await loaded.animals
  const [gz,animals] = await Promise.all([
    key==='animals' ? null : host.data(key),
    loaded.animals ? null : host.data('animals')
  ])
  await new Promise((done,fail)=>{
    loaded[key+'!']={done,fail}
    engine.post({type:'load',sex:key,gz,animals},[gz,animals].filter(Boolean))
  })
  if(animals) loaded.animals=true
}
async function send() {
  if (busy || !wanted || !engine) return
  const { draft, live, at } = wanted, sex = state.x, key=requiredData()
  wanted = null; busy = { draft, live, at }
  busyTimer ||= setTimeout(() => { $('busy').hidden = false }, 250)
  if(key) {
    try {
      loaded[key] ??= loadData(key)
      await Promise.all([loaded[key],isAnimal(state.w)?null:humanLibrary()])
    } catch (e) {
      delete loaded[key]; console.error(e); failed()
      if(wanted) send()
      return
    }
    if(key!==requiredData()){busy=null;return send()}
  }
  if(!isAnimal(state.w)&&!poses.has(state.p))state.p='pose/stand'
  const row = poses.get(state.p) ?? poses.get('pose/stand')
  const joint = poseEdit.job(floorY)
  busy.drag = joint.drag
  engine.post({ type: 'job', id: ++jobId, sex, w: state.w, recipe: { format: FORMAT, ...state.r }, on: !!state.o, s: state.s, row, look: state.k, layer: layerOf(state), preview: draft && !live && smallDevice(), skin: !draft || live || state.k === 'hide', have: haveKey, live, ...joint })
}
function failed() { busy = null; idle(); if (!lastResult) $('loading').textContent = W.failed; else card(W.failed) }
function idle() { clearTimeout(busyTimer); busyTimer = 0; $('busy').hidden = true }
function receive(m) {
  if (typeof m.id === 'string' && m.id.startsWith('child/')) return renderChild(m)
  if (m.type === 'loaded') return loaded[m.sex + '!'].done()
  if (m.type === 'error') { console.error(m.message); return m.id === undefined ? loaded[m.sex + '!']?.fail(Error(m.message)) : failed() }
  const job = busy, wasHidden=geoHide; busy = null
  if (m.geo) {
    geo = m.geo.bones; mesh(boneRig, 'bones', geo, material.bones)
    if (m.geo.skin) { geoHide = m.geo.hide; mesh(skinRig, 'skin', m.geo.skin, geoHide ? material.hide : material.veil) }
    geoSocket = m.geo.socket
    for (const [name, mat] of [['paint',material.paint],['nature',naturalMaterials[m.geo.natureKind]], ['lids', material.lids], ['shown', naturalMaterials[m.geo.natureKind] ?? material.horn], ['plate',material.hide], ['mane',material.hide], ['pebble',material.hide]]) {
      if (m.geo[name]) mesh(skinRig, name, m.geo[name], mat)
      if (skinRig.meshes[name]) skinRig.meshes[name].userData.there = !!m.geo[name]
    }
    if (m.geo.teeth) mesh(skinRig, 'teeth', m.geo.teeth, material.teeth)
    if (skinRig.meshes.teeth) skinRig.meshes.teeth.userData.there = !!m.geo.teeth
    mesh(eyeRig, 'eyes', m.geo.eyes, material.eyes)
    material.hide.setSockets(mainEyes(m.geo.eyes.P,m.geo.eyes.primaryCount),m.geo.skin?.P)
    haveKey = m.key
  }
  if (m.report.animal && m.hide!==undefined) geoHide=m.hide
  // a live answer has no new samples or box: the last ones stay, and so does the floor
  const live = !m.box
  if (live) Object.assign(m, { box: lastResult.box, samples: lastResult.samples, part: lastResult.part, proxyCount:lastResult.proxyCount, side: lastResult.side, load: lastResult.load })
  else floorY = m.box[1]
  lastResult = m; report = m.report
  const lift = m.air - floorY
  setMatrices(boneRig, m.matrices, lift); setMatrices(eyeRig, m.matrices, lift)
  eyesNow = m.eyes
  floor.visible=state.w?.base!=='fish' && state.w?.base!=='snake' && !longCoil(state) && state.w?.id!=='fish' && !(state.w?.id==='bird' && m.air>0)
  floor.material=m.pads?.length?animalFloor:plainFloor
  if(m.pads?.length) {
    let x=0,z=0
    for(const pad of pads)pad.set(0,0,0,1)
    m.pads.forEach(([px,py,pz],i)=>{
      const gap=Math.max(0,py+lift)
      pads[i].set(px,pz,1/(1+gap*11),((state.w?.id==='trike'||state.w?.frame==='trike')?.233:.152)+gap*.28)
      x+=px/m.pads.length;z+=pz/m.pads.length
    })
    const radius=Math.max(...m.pads.map(([a,,c])=>Math.hypot(a-x,c-z)))
    floor.position.set(x,-.002,z)
    floor.scale.setScalar(radius+((state.w?.id==='trike'||state.w?.frame==='trike')?.43:.32))
  }
  if (m.key.endsWith('+')) setMatrices(skinRig, m.matrices, lift) // a quick draft leaves the skin as it was until the finger lifts
  const view = state.p + state.x + (isFusion(state.w)?[state.w.frame,state.w.heads,state.w.base,state.w.face,state.w.wings,state.w.fin,state.w.fore,state.w.limbs].join('.'):(state.w?.id ?? '')) + (longCoil(state)?'wide':''), turn = view !== fitted && (isAnimal(state.w) || poses.get(state.p))
  fitted = view
  dress()
  // Pose-only replies keep the same part colours and structural loads.
  if (m.geo || m.report.animal && wasHidden && m.hide===false) { paintBones(); readout() }
  // while joints are moved the camera stays put, so that the point under the finger does not run away
  if (turn || !(live || job.drag || poseEdit.mode)) { poseEdit.unzoom(); fit(job.draft, turn ? (state.w ? angleOf(state) : turn.view ?? 0) : null) }
  poseEdit.result(m, job)
  $('loading').hidden = true; $('mutate').disabled = isFusion(state.w)&&!unlocked(state.w).ready
  pending = { draft: job.draft, at: job.at, ms: m.ms }
  if (wanted) send(); else idle()
}
let pending = null
/** Time from the change to the frame after the one that shows it, kept for measuring. */
function painted() {
  if (!pending) return
  const { draft, at, ms } = pending, list = draft ? stats.drafts : stats.jobs
  pending = null; stats.drawing++
  stats.handed.push(performance.now() - at); if (stats.handed.length > 200) stats.handed.shift()
  requestAnimationFrame(() => { list.push(performance.now() - at); if (list.length > 200) list.shift(); stats.engine.push(ms); if (stats.engine.length > 200) stats.engine.shift(); stats.drawing-- })
}

// ---------------------------------------------------------------- the camera
/** Room the controls on the stage take above and below the figure. */
const space = () => ({ top: Math.max(56, $('notes').offsetHeight ? $('over').offsetTop + $('notes').offsetTop + $('notes').offsetHeight + 4 : $('over').offsetTop + $('top').offsetHeight + 4), bottom: 76 })
const offsetView = () => { const w = stage.clientWidth, h = stage.clientHeight, { top, bottom } = space(); if (w && h) cam.setViewOffset(w, h, 0, (bottom - top) / 2, w, h) }
/** Where the camera must stand, looking from `dir`, for the whole body to fill the free part of the stage. */
function place(dir) {
  const m = lastResult, p = m.samples, lift = boneRig.group.position.y, H = stage.clientHeight || 1, W_ = stage.clientWidth || 1, { top, bottom } = space()
  const probe = cam.clone(); probe.position.copy(dir); probe.lookAt(0, 0, 0); probe.updateMatrixWorld()
  const right = new V().setFromMatrixColumn(probe.matrixWorld, 0), up = new V().setFromMatrixColumn(probe.matrixWorld, 1), v = new V()
  const tan = Math.tan(cam.fov * Math.PI / 360), y = tan * Math.max(.3, (H - top - bottom) / H), x = tan * W_ / H * (W_>640?.91:.9)
  let l = -Infinity, r = l, a = l, b = l, near = l
  const add = () => { const z = v.dot(dir), h = v.dot(right) / x, k = v.dot(up) / y; l = Math.max(l, z - h); r = Math.max(r, z + h); a = Math.max(a, z - k); b = Math.max(b, z + k); near = Math.max(near, z) }
  for (let i = 0; i < p.length; i += 3) { v.set(p[i], p[i + 1] + lift, p[i + 2]); add() }
  const [x0, y0, z0, x1, y1, z1] = m.box // skin reaches a little further than the bones
  for (const bx of [x0, x1]) for (const by of [y0, y1]) { v.set(bx * .93 + (x0 + x1) * .035, by + lift, (z0 + z1) / 2); add() }
  const far = Math.max((l + r) / 2, (a + b) / 2, near + .1), at = new V().addScaledVector(right, (r - l) * x / 2).addScaledVector(up, (b - a) * y / 2)
  at.addScaledVector(dir, v.set((x0 + x1) / 2, (y0 + y1) / 2 + lift, (z0 + z1) / 2).dot(dir))
  return { at, position: at.clone().addScaledVector(dir, far - at.dot(dir)) }
}
// In the extended poses the tail runs directly away from the front camera.
const longCoil = s => s.w?.id==='snake' && s.e?.spine11 && s.e?.spine23 && s.e?.spine34
const angleOf = s => isFusion(s.w)?(s.w.base==='horse'?(s.w.wings==='none'?-54:-39):s.w.heads==='three'?(s.w.frame!=='human'&&['snake','fish'].includes(s.w.base)?-31:-19):s.w.frame==='human'?s.w.base==='fish'?-57:s.w.face==='fish'?-39:-24:s.w.wings==='none'?-52:-34):longCoil(s) ? (s.e?.mirror?.[0]?-38:38) : ({bird:-26,snake:-31,fish:-61,wolf:-56,trike:-54,alien:-18,burrow:-21,centaur:-59,minotaur:-26,dwarf:-31,titan:-31,zombie:-37,ghost:-25,mutant:-18})[s.w?.id]??-49
const isSized = () => ['dwarf','titan','giant'].includes(state.w?.id)
$('fixedScale').onchange = ()=>fit(false,-31)
let fittedDistance = 0
function fit(draft, view, zoom = 1) {
  if (!lastResult) return
  offsetView()
  const dir = view === null ? cam.position.clone().sub(orbit.target).normalize() : new V().setFromSphericalCoords(1, Math.PI / 2 - (longCoil(state)?.71:state.w?.id==='snake'?.26:isAnimal(state.w)?.108:.05), (view || 22) * Math.PI / 180)
  const to = place(dir)
  const fixed = $('fixedScale').checked && isSized()
  const origin = lastResult.box
  if (!lastResult.pads?.length) floor.position.set(0,-.002,state.w?.id==='centaur' ? (origin[2]+origin[5])*.5 : 0)
  if (fixed) {
    const {top,bottom} = space(), h=stage.clientHeight, unit=scaleOf(state.w)
    const tan=Math.tan(cam.fov*Math.PI/360)
    const distance=Math.max(2.51*h/Math.max(1,h-top-bottom),1.94*h/Math.max(1,stage.clientWidth))/(tan*unit)
    to.at.set(0,2.32/unit,0)
    to.position.copy(to.at).addScaledVector(dir,distance)
  }
  // while a slider moves the camera only steps back, so that the change itself is what is seen
  if (draft && view === null && to.position.distanceTo(to.at) <= cam.position.distanceTo(orbit.target) * 1.02) return refresh()
  fittedDistance = to.position.distanceTo(to.at)
  cam.position.copy(to.position)
  if (zoom !== 1) cam.position.sub(to.at).multiplyScalar(zoom).add(to.at)
  orbit.target.copy(to.at); orbit.update()
  const reach = to.position.distanceTo(to.at); if(!lastResult.pads?.length)floor.scale.setScalar(fixed ? 1.08 / scaleOf(state.w) : state.w?.id==='centaur' ? 1.25*(state.w.barrel??1) : Math.min(1.1, Math.max(.4, reach * .1)))
  refresh()
}
let stageWidth=0, stageHeight=0, stageRatio=0
function resizeStage(preserveZoom = false) {
  const w = stage.clientWidth, h = stage.clientHeight
  if (!w || !h || (w===stageWidth && h===stageHeight && stageRatio===devicePixelRatio)) return
  stageWidth=w; stageHeight=h; stageRatio=devicePixelRatio
  renderScale(inMotion); gl.setSize(w, h, false); cam.aspect = w / h
  offsetView()
  if (lastResult && !poseEdit?.zoomed && !poseEdit?.dragging) {
    const zoom = preserveZoom && fittedDistance ? cam.position.distanceTo(orbit.target) / fittedDistance : 1
    fit(false, null, zoom)
  }
  // Resizing clears the WebGL buffer. Paint before the browser composites
  // the enlarged canvas, including the first frame of a sheet drag.
  if(queued)cancelAnimationFrame(queued)
  drawStage()
}
new ResizeObserver(() => resizeStage()).observe(stage)

// ---------------------------------------------------------------- touching the figure
let touch = null
const fingers = new Set()
canvas.addEventListener('pointerdown', e => { fingers.add(e.pointerId); touch = fingers.size === 1 && e.button === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null })
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => {
  fingers.delete(e.pointerId)
  if (touch?.id !== e.pointerId) return
  const still = t === 'pointerup' && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) < 9
  touch = null
  if (still) tap(e)
})
// iOS can start selection on the caption or the stage behind the joint overlay.
for (const event of ['selectstart', 'contextmenu', 'dragstart']) {
  stage.addEventListener(event, e => e.preventDefault(), true)
}
/** The bone nearest to the finger. */
function pick(x, y, reach) {
  const m = lastResult
  if (!m) return null
  const p = m.samples, lift = boneRig.group.position.y, w = stage.clientWidth, h = stage.clientHeight, v = new V()
  let best = null, score = Infinity
  for (let i = 0; i < (m.proxyCount ?? p.length/3); i++) {
    v.set(p[i * 3], p[i * 3 + 1] + lift, p[i * 3 + 2]).project(cam)
    const d = Math.hypot((v.x + 1) / 2 * w - x, (1 - v.y) / 2 * h - y)
    if (d > reach) continue
    const s = d + v.z * 400 // of two bones at the same place the nearer one
    if (s < score) { score = s; best = { part: m.report.parts[m.part[i]], side: m.side[i] ? 'R' : 'L', load: m.load[i] < 0 ? null : m.report.loads[m.load[i]] } }
  }
  return best
}
/** Whether the finger is on an eye that looks this way. */
function onEye(x, y, reach) {
  if (!eyeRig.meshes.eyes?.visible) return false
  const lift = boneRig.group.position.y, w = stage.clientWidth, h = stage.clientHeight, up = new V().setFromMatrixColumn(cam.matrixWorld, 0)
  return eyesNow.some(e => {
    const at = new V(e.at[0], e.at[1] + lift, e.at[2])
    if (new V().fromArray(e.look).dot(cam.position.clone().sub(at).normalize()) < .25) return false
    const p = at.clone().project(cam), q = at.clone().addScaledVector(up, e.r).project(cam), sx = (p.x + 1) / 2 * w, sy = (1 - p.y) / 2 * h
    return Math.hypot(sx - x, sy - y) < Math.max(Math.hypot(q.x - p.x, q.y - p.y) / 2 * w, reach * .6)
  })
}
function tap(e) {
  if (poseEdit.mode) return // the joint points answer, see pose-edit.js
  if (isAnimal(state.w)) {
    const bounds=stage.getBoundingClientRect()
    const bone=pick(e.clientX-bounds.left,e.clientY-bounds.top,20)
    if (bone && report.animal) {tab('pose');poseEdit.check.setMode(true);poseEdit.check.choose(bone.part)}
    return
  }
  if (onEye(e.clientX - stage.getBoundingClientRect().left, e.clientY - stage.getBoundingClientRect().top, e.pointerType === 'mouse' ? 14 : 24)) { card(''); return open('eyes') }
  const b = stage.getBoundingClientRect(), hit = pick(e.clientX - b.left, e.clientY - b.top, e.pointerType === 'mouse' ? 14 : 24)
  if (!hit) return card('')
  open(hit.part)
  if (!state.o) card(loadText(hit.load, W.parts[hit.part]), 7000)
}
const num = x => x >= 10 ? Math.round(x) : (Math.round(x * 10) / 10).toFixed(1)
const loadName = key => { const [n, s] = key.split('.'); return (s ? W.side[s] : '') + W.loadParts[n] }
function loadText(l, name) {
  if (!l) return W.noLoad(name)
  const lines = [W.burden(loadName(l.key), num(l.load))]
  if (l.over) lines.push(W.cannot)
  else if (l.thick > 1.02) lines.push(W.carry(num(l.thick)))
  else lines.push(W.carryOk)
  if (!l.over && l.load > state.s * 1.001) lines.push(W.fragile)
  else if (l.load > 1.15 && l.thick <= 1.02) lines.push(W.within)
  return lines.join('\n')
}
let cardTimer = 0
function card(text, ms = 3500) { $('card').textContent = text; $('card').hidden = !text; clearTimeout(cardTimer); if (text) cardTimer = setTimeout(() => card(''), ms) }

// ---------------------------------------------------------------- what the result says
function readout() {
  if(report.animal) {
    for(const id of ['legend','cannot','neck','partLoad']) $(id).hidden=true
    return
  }
  $('legend').hidden = !!state.o || state.k === 'hide'
  const over = [...new Set(report.over.map(loadName))]
  $('cannot').hidden = report.status !== 'cannot'
  $('cannot').textContent = W.cannot + (over.length ? W.cannotAt(over.slice(0, 4).join('、') + (over.length > 4 ? ' ほか' : '')) : '')
  const { lift, stretch } = report.neck
  $('neck').hidden = !(stretch > 1.04); $('neck').textContent = W.neck(Math.max(1, Math.round(lift * 100)))
  $('mass').textContent = hybrid(state.w) ? W.hybridMass : W.mass(Math.round(report.mass)) + (isSized() ? ' '+W.projection : '')
  partLoad()
}
function partLoad() {
  const p = $('partLoad')
  p.hidden = true
  if (!part || !LOADS[part] || !report || state.o) return
  const mine = report.loads.filter(l => LOADS[part]?.includes(l.key.split('.')[0])).sort((a, b) => b.load - a.load)
  p.textContent = mine.length ? loadText(mine[0], W.parts[part]) : W.noLoad(W.parts[part]); p.hidden = false
}

// ---------------------------------------------------------------- knobs
const value = (key, side) => { const [p, k] = key.split('.'), v = state.r[p]?.[k]; return (typeof v === 'object' ? v[side] : v) ?? spec(key).def }
function set(key, v, side) {
  const [p, k] = key.split('.'), s = spec(key)
  if (!s.list) v = Math.min(s.hi, Math.max(s.lo, s.int || key === 'jaw.open' ? Math.round(v) : Math.round(v * 100) / 100))
  if (s.sides && !linked) v = { L: value(key, 'L'), R: value(key, 'R'), [side]: v }
  state.r = tidy({ ...state.r, [p]: { ...state.r[p], [k]: v } })
}
const trim = x => String(Math.round(x * 100) / 100)
function text(key, v) {
  if (spec(key).int) return W.count(v, spec(key).def, W.units[key])
  if (key === 'jaw.open') return W.degrees(v)
  if (key === 'tail.length' && !v) return W.tails.none
  if (key === 'eyes.shape') return W.shape(v)
  if (key === 'eyes.bulge') return W.percent(Math.round(v * 100))
  return W.times(trim(v))
}
const choiceNames = { 'ribs.mode': W.modes, 'eyes.kind': W.pupils, 'eyes.iris': W.irises, 'head.kind': W.heads, 'horns.kind': W.hornKinds, 'hands.kind': W.handKinds, 'feet.kind': W.footKinds }

// Use the same units as the editor. The list shows one value. Opening the part shows every difference.
function partValue(key, v) {
  if (key === 'head.kind' && v === 'deer' && state.w?.id === 'minotaur') return W.bullHead
  if (spec(key).list) return choiceNames[key][v]
  if (key === 'eyes.show') return W.eyesOff
  if (key === 'eyes.shape') return W.shape(v)
  if (key === 'eyes.bulge') return W.bulge(Math.round(v * 100))
  if (key === 'jaw.open') return W.openAngle(trim(v))
  if (key === 'arms.pairs') return W.armsTotal(v * 2)
  if (key === 'fingers.count') return W.perHand(v)
  if (spec(key).int) return v + W.units[key]
  return W.shortKnobs[key.split('.')[1]] + W.ratio(trim(v))
}
function partChanges(id) {
  const changes = []
  let asymmetric = false
  for (const key of PARTS[id]) {
    const [p, k] = key.split('.'), v = state.r[p]?.[k]
    if (v === undefined) continue
    if (typeof v === 'object') {
      asymmetric = true
      for (const side of ['L','R']) if (v[side] !== spec(key).def) changes.push(W.side[side] + partValue(key, v[side]))
    } else changes.push(partValue(key, v))
  }
  return { changes, label: asymmetric ? W.unequal : changes[0] ?? W.standard }
}
let knobs = []
function knob(key, side) {
  const s = spec(key), label = (side ? W[side === 'L' ? 'left' : 'right'] + '：' : '') + W.knobs[key]
  if (s.toggle) {
    const input = el('input', { type: 'checkbox' })
    input.dataset.key = key; input.onchange = () => change(() => set(key, input.checked ? 1 : 0))
    knobs.push(() => { input.checked = !!value(key) })
    return el('label', { className: 'check' }, input, el('span', { textContent: label }))
  }
  if (s.list) {
    const names = choiceNames[key]
    const row = el('div', { className: key === 'head.kind' ? 'grid four' : s.swatch ? 'swatches' : 'row' }, ...s.list.map(m => {
      const b = el('button', { type: 'button', onclick: () => change(() => set(key, m)) })
      if (key === 'head.kind') { headButton(b, m); return b }
      if (s.swatch) { b.style.setProperty('--c', s.swatch[m]); b.className = 'swatch'; b.ariaLabel = label + ' ' + names[m]; b.title = names[m] } else b.textContent = names[m]
      return b
    }))
    const box = el('div', { className: 'knob list' }, el('span', { className: 'name', textContent: label }), row)
    knobs.push(() => s.list.forEach((m, i) => press(row.children[i], value(key) === m)))
    return box
  }
  const degrees = key === 'jaw.open', stepBy = s.int ? 1 : degrees ? 5 : key === 'eyes.shape' ? .2 : .1
  const out = el('output'), input = el('input', { type: 'range', min: s.lo, max: s.hi, step: s.int || degrees ? 1 : .05 })
  input.setAttribute('aria-label', label); input.dataset.key = key; if (side) input.dataset.side = side
  const update = () => { const v = value(key, side ?? 'L'); if (document.activeElement !== input || !before) input.value = v; out.textContent = text(key, v); out.classList.toggle('changed', v !== s.def); input.setAttribute('aria-valuetext', out.textContent) }
  input.oninput = () => { begin(); set(key, +input.value, side); out.textContent = text(key, value(key, side ?? 'L')); ask(true) }
  input.onchange = () => { commit(); show(); ask(false) }
  const nudge = d => el('button', { type: 'button', textContent: d < 0 ? '−' : '＋', ariaLabel: label + ' ' + (d < 0 ? W.less : W.more), onclick: () => change(() => set(key, value(key, side ?? 'L') + d * stepBy, side)) })
  knobs.push(update)
  const box = el('div', { className: 'knob' }, el('span', { className: 'name', textContent: label }), out, nudge(-1), input, nudge(1))
  if (key === 'eyes.shape') box.append(el('div', { className: 'ends' }, ...W.shapeEnds.map(t => el('span', { textContent: t }))))
  return box
}
function buildKnobs() {
  knobs = []
  const sided = PARTS[part].some(k => spec(k).sides)
  $('linkedRow').hidden = !sided; $('linked').checked = linked
  $('knobs').replaceChildren(...PARTS[part].flatMap(k => spec(k).sides && !linked ? [knob(k, 'L'), knob(k, 'R')] : [knob(k)]))
}
let listPosition = 0
function open(id) {
  if (!PARTS[id]) return
  tab('parts')
  if (!part) listPosition = $('tab-parts').scrollTop
  if (PARTS[id].some(key => value(key, 'L') !== value(key, 'R'))) linked = false
  part = id; $('home').hidden = true; $('detail').hidden = false; $('how').hidden = true
  $('partName').textContent = W.parts[id]; buildKnobs(); show(); paintBones(); partLoad()
  $('tab-parts').scrollTop = 0
  if (low()) sheet(45)
}
function close() {
  const source = $('parts').querySelector('[data-part="' + part + '"]')
  part = null; knobs = []; $('home').hidden = false; $('detail').hidden = true; $('how').hidden = false
  show(); paintBones()
  $('tab-parts').scrollTop = listPosition
  const target = source.hidden ? $('changesOnly') : source
  target.focus({ preventScroll: true })
  target.scrollIntoView({ block: 'nearest' })
}
$('back').textContent = '‹ ' + W.back
$('back').onclick = close
$('linked').onchange = e => { linked = e.target.checked; buildKnobs(); show() }
$('resetPart').onclick = () => change(() => { const r = { ...state.r }; for (const key of PARTS[part]) { const [p, k] = key.split('.'); if (r[p]) { r[p] = { ...r[p] }; delete r[p][k] } } state.r = tidy(r) })

// ---------------------------------------------------------------- animal parts: the quick choices at the top
function headButton(b, kind) { b.className = 'head'; b.dataset.head = kind; b.append(el('img', { src: HEAD_THUMBS[kind], alt: '' }), el('span', { textContent: W.heads[kind] })) }
const TAILS = { none: 0, short: .8, middle: 1.6, long: 2.8 }
let animalTab = 'head', picks = []
/** A button that sets one knob to one value. */
function choice(key, v, label) {
  const b = el('button', { type: 'button', onclick: () => change(() => set(key, v)) })
  b.dataset.set = key + '=' + v
  if (label) b.textContent = label
  picks.push(() => press(b, value(key, 'L') === v))
  return b
}
const fine = id => el('button', { type: 'button', className: 'fine', textContent: W.fine + ' ›', onclick: () => open(id) })
function buildPicks() {
  picks = []
  const box = $('animalPick')
  if (animalTab === 'head') box.replaceChildren(el('div', { className: 'grid four' }, ...SCHEMA.head.kind.list.map(k => { const b = choice('head.kind', k); headButton(b, k); return b })))
  if (animalTab === 'horns') box.replaceChildren(el('div', { className: 'grid four' }, ...SCHEMA.horns.kind.list.map(k => choice('horns.kind', k, W.hornKinds[k]))), fine('horns'))
  if (animalTab === 'tail') box.replaceChildren(el('div', { className: 'grid four' }, ...Object.entries(TAILS).map(([n, v]) => choice('tail.length', v, W.tails[n]))), fine('tail'))
  if (animalTab === 'limbs') box.replaceChildren(...[['hands.kind', W.handRow, W.handKinds], ['feet.kind', W.footRow, W.footKinds]].map(([key, name, names]) => {
    const [p, k] = key.split('.')
    return el('div', { className: 'limbrow' }, el('span', { textContent: name }), el('div', { className: 'row' }, ...SCHEMA[p][k].list.map(m => choice(key, m, names[m]))))
  }))
  ;[...$('animalTabs').children].forEach(b => press(b, b.dataset.tab === animalTab))
  for (const u of picks) u()
}
$('animalTabs').setAttribute('aria-label', W.animalTitle)
$('animalTabs').replaceChildren(...Object.keys(W.animalTabs).map(t => { const b = el('button', { type: 'button', textContent: W.animalTabs[t], onclick: () => { animalTab = t; buildPicks(); showLineage() } }); b.dataset.tab = t; return b }))
buildPicks()

// Presets are starting points. The full state of each individual stays in its link.
const preset = id => {
  const a = structuredClone(animals[id] ?? QUADS[id] ?? SPECIES[id])
  return { ...first(), x: state.x, ...a, r: tidy(a.r), k: 'hide' }
}
const showFour = fourControls({ $,el,press,get:()=>state,change,begin,commit,ask,show,
  select:id=>change(()=>{state=preset(id)}),pose:()=>poseEdit.check.setMode(true) })
const editActions={$,el,press,get:()=>state,set:s=>{state=s},change,announce:msg=>card(msg,1800)}
const showFusion=fusionControls(editActions)
const art = JSON.parse($('pairGrid').dataset.art)
$('pairGrid').removeAttribute('data-art')
const showPair=pairControls({...editActions,art})
const roulette=createRoulette({$,el,art})
const roll = () => Math.floor(Math.random() * 2147483646)+1
$('species').replaceChildren(...Object.keys(SPECIES).map(id => {
  const b = el('button', { type:'button', textContent:W.races[id], title:W.shapes[id], onclick:()=>change(()=>{ state=preset(id) }) })
  b.dataset.species=id; return b
}))
for(const field of ['stride','barrel']) {
  const input=$(field)
  input.oninput = () => {
    if(state.w?.id!=='centaur')return
    begin();state.w[field]=+input.value; $(field+'Out').textContent=Math.round(100*input.value)+'%'; ask(true)
  }
  input.onchange=()=>{commit();show();ask(false)}
}
function showLineage() {
  const w = state.w, id = w?.id
  for (const b of $('species').children) press(b, id === b.dataset.species)
  for(const b of document.querySelectorAll('[data-head=deer]')) {
    b.querySelector('span').textContent = id==='minotaur' ? W.bullHead : W.heads.deer
    b.title = id==='minotaur' ? W.bullSource : W.heads.deer
  }
  $('hoofControls').hidden=id!=='centaur'
  $('sizeRow').hidden=!isSized()
  $('scaleNum').textContent='× '+scaleOf(w).toFixed(2)
  $('scaleNum').title=W.scaleLabel(scaleOf(w))
  $('formHint').textContent=id==='centaur'?W.horseNote:id==='ghost'?W.ghostNote:isSized()?W.tall:''
  $('formHint').hidden=!$('formHint').textContent
  if(id==='centaur') for(const k of ['stride','barrel']) { $(k).value=w[k]; $(k+'Out').textContent=Math.round(w[k]*100)+'%' }

  for(const b of $('animalTabs').children) b.hidden=hybrid(w)&&b.dataset.tab==='tail'
  if(hybrid(w)&&animalTab==='tail'){ animalTab='head';buildPicks() }
  for(const b of document.querySelectorAll('[data-set^="feet.kind"]')) b.closest('.limbrow').hidden=hybrid(w)
  $('traits').textContent = isFusion(w)?'':id && !w.generation ? W.shapes[id] : W.tipLine
  const name=isFusion(w)?fusionTitle(w):W.races[id]
  $('presetName').textContent = w?.generation ? '第'+w.generation+'世代' : name
  $('lineName').textContent = isFusion(w)?slots.face.choices[w.face]+' × '+slots.base.choices[w.base]:name??''
  $('lineName').hidden=!isAnimal(w)
  const pitch = Math.round((state.e?.chest?.[0] || 0)+(state.e?.loin?.[0] || 0))
  $('pitch').max = Math.min(45,5+Math.round(45*60/68*(state.r.lumbar?.count||5)/5))
  $('pitch').value = pitch; $('pitchOut').textContent = pitch+'°'
  $('ridge').value = w?.ridge ?? 0; $('ridgeOut').textContent = Math.round(100*(w?.ridge ?? 0)) + '%'
}
const wildState = () => state.w ??= { id:'', ridge:1, generation:0, seed:roll() }
// Absolute trunk overrides replace only the three sagittal angles. Mirror and twist are preserved.
$('pitch').oninput = ev => {
  begin()
  const bend = +ev.target.value, e = state.e ??= {}
  const angle = (k,x) => { e[k]=[x,e[k]?.[1]||0,e[k]?.[2]||0] }
  const high = Math.max(bend - Math.round(45*60/68*(state.r.lumbar?.count||5)/5), Math.min(5,Math.round(bend*8/68)))
  angle('chest', high); angle('loin', bend-high)
  angle('neck', -Math.min(Math.round(bend*.83),Math.round(65*(state.r.cervical?.count||7)/7)))
  $('pitchOut').textContent = bend+'°'
  ask(true,!!lastResult)
}
$('pitch').onchange = () => { commit(); show(); ask(false) }
$('ridge').oninput = e => { begin(); const w=wildState(); w.ridge=+e.target.value; state.k='hide'; showLineage(); ask(true) }
$('ridge').onchange = () => { commit(); show(); ask(false) }
$('rollShape').onclick = () => change(()=>{ wildState().seed=roll(); state.k='hide' })
// Previews reuse one worker and one scene. Make a single child at a time and
// dispose of its meshes immediately, leaving only a flat thumbnail in the dialog.
const brood = $('breed'), trial = rig()
trial.group.visible = false
// The chooser keeps only its last grid of flat canvases. It can be
// reopened for comparisons until the selected recipe changes.
let batch = null, review = null, serial = 0
function clearReview(){
  review = null
  $('reviewMix').hidden = true
  if(!batch) $('offspring').replaceChildren()
}
function releasePreview(){
  batch?.rt?.dispose()
  if(batch){batch.rt=null;batch.rgba=null}
}
function newBatch(mode='mutate') {
  releasePreview()
  if (!lastResult) return
  const nonce = roll(), id = ++serial
  const parent=mode==='mix'?mixSource(state):mode==='accents'?adaptable(state):state
  const ideas=mode==='accents'?accentChoices(parent,nonce):null
  const pool=ideas?ideas.map(x=>x.s):isFusion(parent.w)?children(parent,nonce):null
  if(pool&&!pool.length){card(ideas?'「部位」で固定を解除すると追加案が出ます。':'固定を外すか、変異の種類を変えてください。');return}
  const labels = ideas?ideas.map(x=>x.label):pool?pool.map(s=>labelChild(parent,s,W)):[...(isSpecies(state.w)?variations(state.w):isQuad(state.w)?quadVariants:W.traits)]
  if(!pool&&hybrid(state.w)) [labels[6],labels[8]]=state.w.id==='centaur'?W.horseTraits:W.mistTraits
  const kids = labels.map((trait, slot) => {
    const s = pool?pool[slot]:offspring(state,slot,nonce)
    s.r = tidy(s.r)
    const img = el('canvas');img.setAttribute('aria-hidden','true')
    const b = el('button', {type:'button', disabled:true, onclick:()=>{
      releasePreview()
      const picked=batch
      batch=null; review=null; brood.close()
      change(()=>{state=structuredClone(s)})
      review={grid:picked, recipe:snap(), current:slot}
      $('reviewMix').hidden=false
      if(!$('tab-body').hidden)$('tab-body').scrollTop=0
      for(const kid of picked.kids) press(kid.b,kid.b===b)
    }},img,el('span',{textContent:trait}))
    return {s,b,img}
  })
  clearReview()
  batch = {id, kids, i:0, parent:snap(), mode}
  $('shuffle').textContent=mode==='mix'?'もう一度混ぜる':ideas?'別の追加案':'別の候補を見る'
  $('breedTitle').textContent=ideas?slots.face.choices[parent.w.face]+' × '+slots.base.choices[parent.w.base]:mode==='mix'?'混ぜた個体を選ぶ':W.chooseChild
  $('offspring').classList.toggle('few',kids.length<4)
  $('offspring').replaceChildren(...kids.map(k=>k.b))
  $('shuffle').disabled = true
  if (!brood.open) brood.showModal()
  nextChild(id)
}
function nextChild(id) {
  if (!batch || id!==batch.id || !brood.open) return
  if (batch.parent!==snap()) { brood.close(); return }
  const i = batch.i
  $('progress').textContent = W.progress(i,batch.kids.length)
  if (i===batch.kids.length) { releasePreview(); $('shuffle').disabled = false; return }
  if (busy || wanted) { requestAnimationFrame(()=>nextChild(id)); return }
  const {s} = batch.kids[i]
  if(usesSkull(s.w)&&loaded.animals!==true){
    loaded.animals??=loadData('animals')
    loaded.animals.then(()=>nextChild(id),e=>{
      delete loaded.animals
      renderChild({id:'child/'+id+'/'+i,type:'error',message:e.message})
    })
    return
  }
  engine.post({type:'job', id:'child/'+id+'/'+i, sex:s.x, recipe:{format:FORMAT,...s.r}, w:s.w,
    on:!!s.o, s:s.s, row:poses.get(s.p), e:s.e, look:s.k, layer:layerOf(s), thumbnail:true, preview:smallDevice(), skin:true, have:''})
}
function renderChild(m) {
  if (!batch || !brood.open || m.id!=='child/'+batch.id+'/'+batch.i) return
  const {id,kids,i} = batch, {s,b,img} = kids[i]
  try {
    if (m.type==='error') throw Error(m.message)
    thumbnail(m,s,img); b.disabled = false
  } catch (e) { console.error(e); b.classList.add('failed'); b.lastChild.textContent = W.trialError }
  batch.i++
  requestAnimationFrame(()=>nextChild(id))
}
// Reuse one GPU target and one readback buffer for a whole grid. Write
// directly into the tile instead of serializing and decoding nine PNGs.
function thumbnail(m,s,out) {
  const d=m.geo, hidden=s.k==='hide'
  if(!batch.rt){
    const w=smallDevice()?224:320,h=Math.round(w*33/32)
    batch.rt=new T.WebGLRenderTarget(w,h,{samples:smallDevice()?0:2,colorSpace:T.SRGBColorSpace})
    batch.rgba=new Uint8Array(w*h*4)
  }
  const rt=batch.rt,{width:w,height:h}=rt
  const visible = [skinRig.group,boneRig.group,eyeRig.group,floor].map(x=>x.visible)
  const prev=gl.getRenderTarget()
  try {
    skinRig.group.visible=boneRig.group.visible=eyeRig.group.visible=floor.visible=false
    if (!hidden) {
      mesh(trial,'bones',d.bones,material.bones)
      const rgb=trial.meshes.bones.geometry.attributes.color.array
      for (let j=0;j<rgb.length;j+=3) rgb.set(BONE,j)
    }
    if (s.k!=='bones') mesh(trial,'skin',d.skin,hidden?material.hide:material.veil)
    if (hidden) {
      material.hide.setHide(HIDES[s.c],s.w?.nature??s.t,s.w?.id)
      material.lids.setHide(HIDES[s.c],s.w?.nature??s.t,s.w?.id)
      material.eyes.setEyes(IRIS[s.r.eyes?.iris??'amber'],PUPILS.indexOf(s.r.eyes?.kind??'slit'),s.w?.id)
      const layer = layerOf(s)
      for(const [key,mat] of [['paint',material.paint],['nature',naturalMaterials[d.natureKind]],['shown',naturalMaterials[d.natureKind] ?? material.horn],['teeth',material.teeth],['lids',material.lids],[layer,material.hide]]) if(d[key]) mesh(trial,key,d[key],mat)
      material.hide.setSockets(mainEyes(d.eyes.P,d.eyes.primaryCount),d.skin?.P)
    }
    if (hidden && !d.socket || s.r.eyes?.show!==0) mesh(trial,'eyes',d.eyes,material.eyes)
    trial.group.visible=true; setMatrices(trial,m.matrices,0)
    const c=new T.PerspectiveCamera(30,w/h,.03,100), dir=isFusion(s.w)?new T.Vector3().setFromSphericalCoords(1,Math.PI/2-.16,angleOf(s)*Math.PI/180):cam.position.clone().sub(orbit.target).normalize()
    frame(c,dir,m.samples,0,w,h,.91)
    const data=batch.rgba
    gl.setRenderTarget(rt); gl.render(scene,c); gl.readRenderTargetPixels(rt,0,0,w,h,data)
    out.width=w;out.height=h
    // A CPU-backed tile keeps the original pixels across GPU context switches.
    const ctx=out.getContext('2d',{willReadFrequently:true}), pix=ctx.createImageData(w,h)
    for(let row=0;row<h;row++) pix.data.set(data.subarray((h-1-row)*w*4,(h-row)*w*4),row*w*4)
    ctx.putImageData(pix,0,0)

  } finally {
    trial.group.visible=false
    for(const obj of Object.values(trial.meshes)) {trial.group.remove(obj);obj.geometry.dispose()}
    trial.meshes={}
    ;[skinRig.group,boneRig.group,eyeRig.group,floor].forEach((x,j)=>{x.visible=visible[j]})
    gl.setRenderTarget(prev)
    dress()
    if(eyeRig.meshes.eyes) material.hide.setSockets(mainEyes(eyeRig.meshes.eyes.geometry.attributes.position.array,eyeRig.meshes.eyes.geometry.userData.primaryCount),skinRig.meshes.skin?.geometry.attributes.position.array)
  }
}
$('mixAll').onclick=$('mixPinned').onclick=()=>newBatch('mix')
$('accentIdeas').onclick=()=>newBatch('accents')
$('reviewMix').onclick=()=>{
  if(!review||review.recipe!==snap()||brood.open)return
  // Job IDs keep in-flight renders of a previously closed dialog out.
  batch=review.grid
  batch.id=++serial; batch.parent=snap()
  brood.showModal()
  batch.kids[review.current].b.focus({preventScroll:true})
  nextChild(batch.id)
}
$('mutate').onclick=()=>newBatch()
$('shuffle').onclick=()=>newBatch(batch?.mode)
$('return').onclick = () => { releasePreview(); batch=null; brood.close() }
brood.onclose = () => {
  if(!brood.open){
    releasePreview();batch=null
    if(!review)clearReview()
  }
}


// ---------------------------------------------------------------- lists on the screen
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
$('samples').replaceChildren(...SAMPLES.map(s => el('button', { type: 'button', textContent: W.samples[s.id], onclick: () => { change(() => { state.r = tidy(s.recipe); if (state.w) { delete state.e; delete state.w } }) } })))
const partButtons = Object.keys(PARTS).map(id => {
  const b = el('button', { type: 'button', onclick: () => open(id) }, el('span', { textContent: W.parts[id] }), el('small'))
  b.dataset.part = id
  return b
})
$('parts').replaceChildren(...partButtons)
const availablePart = id => !hybrid(state.w) || !['foot','shank','thigh','tail'].includes(id)
function filterParts() {
  const only = $('changesOnly').checked
  for (const b of partButtons) b.hidden = !availablePart(b.dataset.part) || (only && !b.classList.contains('changed'))
}
$('changesOnly').onchange = filterParts
function showParts() {
  let count = 0
  for (const b of partButtons) {
    const id = b.dataset.part, { changes, label } = partChanges(id)
    const changed = changes.length > 0
    if (changed && availablePart(id)) count++
    b.classList.toggle('changed', changed)
    if (b.lastChild.textContent !== label) b.lastChild.textContent = label
    b.ariaLabel = W.parts[id] + '、' + (changed ? W.differences + '、' + changes.join('、') : W.standard)
    if (id === part) {
      $('resetPart').disabled = !changed
      $('partSummary').hidden = !changed
      $('partSummary').replaceChildren(el('strong', { textContent: W.differences }), ...changes.map(textContent => el('span', { textContent })))
    }
  }
  if (!count) $('changesOnly').checked = false
  $('changesOnly').disabled = !count
  $('changesCount').textContent = W.changesOnly(count)
  filterParts()
}
$('surprise').onclick = () => {
  if (roulette.active()) return roulette.skip()
  if (isFusion(state.w) && !unlocked(state.w).ready) return card('固定を外すか、変異の種類を変えてください。')
  const seed = 100000 + Math.floor(Math.random() * 900000)
  // Keep the original draw. Only the winning recipe enters history and the worker.
  const pool = isFusion(state.w) ? children(state, seed) : null
  const slot = seed % 9
  const next = pool ? pool[slot % pool.length] : isAnimal(state.w) ? offspring(state, slot, seed) : null
  if (pool && !next) return card('固定を外すか、変異の種類を変えてください。')
  const parent = state
  change(() => {
    if (next) state = next
    else {
      state = { ...state, r: tidy(randomRecipe(seed)) }
      if (state.w) { delete state.e; delete state.w }
    }
  })
  roulette.spin(parent, state, pool, slot)
}
$('restore').onclick = () => { change(() => { state.r = {}; if (state.w) { delete state.e; delete state.w } }) }

$('support').onclick = () => change(() => { state.o = state.o ? 0 : 1; card('') })
$('look').setAttribute('aria-label', W.lookLabel); $('sex').setAttribute('aria-label', W.sex)
$('look').replaceChildren(...LOOKS.map(k => el('button', { type: 'button', textContent: W.looks[k], onclick: () => { if (state.k !== k) change(() => { state.k = k }) } })))
// Color and material are edited together, away from the artwork.
$('unlockCoat').onclick=()=>change(()=>{state.w.locks=state.w.locks.filter(k=>k!=='skin')})
$('surface').setAttribute('aria-label', W.surfaceLabel)
$('surface').replaceChildren(...SURFACES.map(t => el('button', {
  type: 'button', textContent: W.surfaces[t], onclick: () => {
    if (state.k==='hide' && !state.w?.nature && (state.t ?? 'scales') === t) return
    begin()
    state.k='hide'
    if(state.w?.nature){delete state.w.nature;delete state.w.density;delete state.w.growth}
    if (t === 'scales') delete state.t
    else state.t = t
    commit(); show(); ask(false)
  }
})))
$('hides').setAttribute('aria-label', W.hideLabel)
$('hides').replaceChildren(...HIDE_IDS.map(id => { const b = el('button', { type: 'button', className: 'swatch', ariaLabel: W.hides[id], title: W.hides[id], onclick: () => { if (state.c !== id||state.k!=='hide') {
    const reveal=state.k!=='hide'
    begin(); state.c = id;state.k='hide';commit();show()
    if(reveal)ask(false)
  } } }); b.style.setProperty('--c', HIDES[id][0]); return b }))
$('sex').replaceChildren(...['man', 'woman'].map(k => el('button', { type: 'button', textContent: W[k], onclick: () => { if (state.x !== k) change(() => { state.x = k }) } })))
for(const key of ['undo','redo']){
  $(key).title=W[key]
  $(key).setAttribute('aria-label',W[key])
}
$('undo').onclick = () => step(past, future); $('redo').onclick = () => step(future, past)
$('whole').onclick = () => { poseEdit.unzoom(); fit(false, state.w ? angleOf(state) : poses.get(state.p)?.view ?? 0) }
addEventListener('keydown', e => {
  if ($('breed').open || $('shot').open || $('pairPicker').open) return
  if (e.key === 'Escape' && aside.hidden) { expand(false);return }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !/search|text/.test(e.target.type)) { e.preventDefault(); e.shiftKey ? step(future, past) : step(past, future) }
})

$('howText').replaceChildren(...W.howText.map(t => el('p', { textContent: t })))
$('s').oninput = e => { begin(); state.s = +e.target.value; $('sOut').textContent = (+e.target.value).toFixed(1); ask(true) }
$('s').onchange = () => { commit(); show(); ask(false) }

/** Brings every control to the state. */
function show() {
  if (part && (isAnimal(state.w)||!availablePart(part))) {
    part=null; knobs=[]; $('home').hidden=false; $('detail').hidden=true
  }
  showLineage()
  showFour()
  showFusion(W)
  showPair()
  poseEdit?.show()
  for (const u of knobs) u()
  for (const u of picks) u()
  $('support').setAttribute('aria-checked', !!state.o)
  ;[...$('look').children].forEach((b, i) => press(b, LOOKS[i] === state.k))
  $('coatName').textContent= W.hides[state.c]+' · '+(natureTypes[state.w?.nature]??W.surfaces[state.t??'scales'])
  $('coatName').hidden=!$('unlockCoat').hidden
  ;[...$('surface').children].forEach((b, i) => press(b, !state.w?.nature && SURFACES[i] === (state.t ?? 'scales')))
  ;[...$('hides').children].forEach((b, i) => press(b, HIDE_IDS[i] === state.c))
  dress()
  ;[...$('sex').children].forEach((b, i) => press(b, ['man', 'woman'][i] === state.x))
  SAMPLES.forEach((s, i) => press($('samples').children[i], same(tidy(s.recipe), state.r)))
  showParts()
  if (document.activeElement !== $('s') || !before) $('s').value = state.s
  $('sOut').textContent = state.s.toFixed(1)
  for (const b of document.querySelectorAll('[data-pose]')) press(b, b.dataset.pose === state.p)
  $('legend').hidden = isAnimal(state.w) || !!state.o || state.k === 'hide' || !report
  if (!state.o) return
  $('partLoad').hidden = true
}

// ---------------------------------------------------------------- poses
let rows = [], found = [], shown = 0
const fold = s => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96))
function poseButton(id, name) {
  // another pose takes the place of what was moved by hand; undo brings it back
  const b = el('button', { type: 'button', textContent: name, onclick: () => { card(''); change(() => { state.p = id; delete state.e }) } })
  b.dataset.pose = id; press(b, id === state.p); return b
}
function more() {
  const next = found.slice(shown, shown + 30); shown += next.length
  $('list').append(...next.map(r => poseButton(r.id, r.ja))); $('moreRows').hidden = shown >= found.length
}
function search() {
  const words = fold($('search').value).split(/\s+/).filter(Boolean)
  found = words.length ? rows.filter(r => words.every(w => (r.fold ??= fold(r.ja + ' ' + (r.words ?? ''))).includes(w))) : rows
  $('found').textContent = !words.length ? '' : found.length ? W.found(found.length) : W.none
  $('list').replaceChildren(); shown = 0; more()
}
$('search').placeholder = W.search; $('search').setAttribute('aria-label', W.search)
$('search').oninput = search; $('moreRows').onclick = more

// ---------------------------------------------------------------- joint by joint
let floorY = 0 // the lowest point of the body as last measured: where the floor is in the body's own space
poseEdit = createPoseEdit({ $, stage, canvas, cam, orbit, state: () => state, change, begin, commit, ask, card, refresh,
  lift: () => boneRig.group.position.y, sheetUp: () => { if (low()) sheet(45) } })

// ---------------------------------------------------------------- tabs and the sheet
const TABS = ['body','parts','coat','pose','save']
function tab(id) {
  if(aside.hidden)expand(false)
  if(id!=='parts' && part){
    part=null;knobs=[];$('home').hidden=false;$('detail').hidden=true;$('how').hidden=isAnimal(state.w)
    $('tab-parts').scrollTop=listPosition;paintBones()
  }
  for (const t of TABS) {
    const active=t===id
    $('tab-'+t).hidden=!active
    $('t-'+t).setAttribute('aria-selected',active)
    $('t-'+t).tabIndex=active?0:-1
  }
  if (id !== 'pose' && poseEdit?.mode) poseEdit.check.setMode(false)
  if(low())sheet(45)
  tour?.follow(id)
}
for(const [index,t] of TABS.entries()){
  const b=$('t-'+t)
  $('tab-'+t).setAttribute('aria-labelledby',b.id)
  b.onclick=()=>{
    if(!$('tab-'+t).hidden)$('tab-'+t).scrollTop=0
    tab(t)
  }
  b.onkeydown=e=>{
    const n={ArrowRight:index+1,ArrowLeft:index-1,Home:0,End:TABS.length-1}[e.key]
    if(!Number.isInteger(n))return
    e.preventDefault()
    const next=TABS[(n+TABS.length)%TABS.length]
    tab(next);$('t-'+next).focus()
  }
}
function expand(on){
  aside.hidden=on
  const label=on?'編集パネルを表示':'3Dを大きく表示'
  $('expand').setAttribute('aria-pressed',on)
  $('expand').setAttribute('aria-label',label)
  $('expand').title=label
  resizeStage()
}
$('expand').onclick=()=>expand(!aside.hidden)
const main = document.querySelector('main'), aside = document.querySelector('aside'), grip = $('grip')
const low = () => grip.offsetParent && aside.offsetHeight < 140
const sheet = to => aside.style.setProperty('--sheet', Math.max(0, Math.min(100, to)) + '%')
new ResizeObserver(()=>grip.setAttribute('aria-valuenow',Math.round(100*aside.clientHeight/Math.max(1,main.clientHeight)))).observe(aside)
let pull = null
grip.setAttribute('aria-label', W.grip)
// WebKit can retarget the synthetic click to a preset that just moved under the finger.
// The grip already handles taps and drags in pointerup.
grip.addEventListener('touchend', e => e.preventDefault(), { passive: false })
grip.addEventListener('pointerdown', e => { pull = { id: e.pointerId, y: e.clientY, h: aside.offsetHeight, moved: false }; grip.setPointerCapture(e.pointerId) })
grip.addEventListener('pointermove', e => { if (pull?.id !== e.pointerId) return; const d = pull.y - e.clientY; if (Math.abs(d) > 6) pull.moved = true; if (pull.moved) sheet(100 * (pull.h + d) / main.clientHeight) })
grip.addEventListener('pointerup', () => { if (pull && !pull.moved) sheet(low() ? 45 : aside.offsetHeight > main.clientHeight * .5 ? 45 : 70); pull = null })
grip.onpointercancel=()=>{pull=null}
grip.onkeydown = e => { const d = { ArrowUp: 8, ArrowDown: -8 }[e.key]; if (d) { e.preventDefault(); sheet(100 * aside.offsetHeight / main.clientHeight + d) } }

// ---------------------------------------------------------------- saving
function frame(c,dir,p,lift,w,h,pad) {
  // fitted to the portrait, not to the screen
  const v = new V(), tan = Math.tan(c.fov * Math.PI / 360)
  c.position.copy(dir); c.lookAt(0, 0, 0); c.updateMatrixWorld()
  const right = new V().setFromMatrixColumn(c.matrixWorld, 0), up = new V().setFromMatrixColumn(c.matrixWorld, 1), y = tan * pad, x = tan * w / h * pad
  let l = -Infinity, r = l, a = l, b = l
  for (let i = 0; i < p.length; i += 3) { v.set(p[i], p[i + 1] + lift, p[i + 2]); const z = v.dot(dir), hh = v.dot(right) / x, k = v.dot(up) / y; l = Math.max(l, z - hh); r = Math.max(r, z + hh); a = Math.max(a, z - k); b = Math.max(b, z + k) }
  const far = Math.max((l + r) / 2, (a + b) / 2), at = new V().addScaledVector(right, (r - l) * x / 2).addScaledVector(up, (b - a) * y / 2)
  c.position.copy(at).addScaledVector(dir, far - at.dot(dir)); c.lookAt(at)
}
function picture(clear, mode) {
  const w = 1536, h = 2048, c = new T.PerspectiveCamera(30, w / h, .05, 80), dir = cam.position.clone().sub(orbit.target).normalize()
  frame(c,dir,lastResult.samples,boneRig.group.position.y,w,h,.86)
  if(mode) {
    const prior=floor.visible
    try { floor.visible=false; return guideMap({gl,scene,c,w,h,mode}) }
    finally { floor.visible=prior; refresh() }
  }
  const target = new T.WebGLRenderTarget(w, h, { samples: 4, colorSpace: T.SRGBColorSpace }), px = new Uint8Array(w * h * 4)
  const groundVisible=floor.visible
  floor.visible = !clear && groundVisible
  gl.setRenderTarget(target); gl.setClearColor(0x15171c, clear ? 0 : 1); gl.clear(); gl.render(scene, c); gl.readRenderTargetPixels(target, 0, 0, w, h, px)
  gl.setRenderTarget(null); gl.setClearColor(0, 0); target.dispose(); floor.visible = groundVisible
  const out = el('canvas', { width: w, height: h }), g = out.getContext('2d'), image = g.createImageData(w, h)
  for (let row = 0; row < h; row++) image.data.set(px.subarray((h - 1 - row) * w * 4, (h - row) * w * 4), row * w * 4)
  if (clear) for (let i = 0; i < image.data.length; i += 4) { const al = image.data[i + 3]; if (al && al < 255) for (let k = 0; k < 3; k++) image.data[i + k] = Math.min(255, image.data[i + k] * 255 / al) }
  g.putImageData(image, 0, 0)
  if (!clear) { g.fillStyle = '#8d887c'; g.font = '30px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(W.disclaimer, w / 2, h - 36) }
  refresh()
  return out
}
let shot = null, saving = false
const saveButtons = ['png','pngClear','depth','edge'].map($)
async function save(button,clear,mode) {
  if (saving || $('shot').open) return
  if (!lastResult || busy || wanted) return card(W.waitForModel)
  saving = true
  button.setAttribute('aria-busy','true')
  for (const b of saveButtons) b.disabled = true
  try {
    const filename = mode ? 'chimera-pose-'+mode+'.png' : 'chimera-pose.png'
    const blob = await new Promise(resolve => picture(clear,mode).toBlob(resolve, 'image/png'))
    if (!blob) throw Error('PNG export')
    if ($('tab-save').hidden) return
    if (shot) URL.revokeObjectURL(shot.url)
    shot = { url: URL.createObjectURL(blob), button, type: mode || (clear ? 'savePngClear' : 'savePng'),
      drafts: { ja: W.post.ja.draft, en: W.post.en.draft } }
    $('shotDown').download = filename; $('shotImg').src = shot.url; $('shotDown').href = shot.url
    try {
      const files = [new File([blob], filename, { type: 'image/png' })]
      if (navigator.share && navigator.canShare?.({ files })) shot.files = files
    } catch {}
    $('shotShare').hidden = !shot.files
    showPost(postLang)
    $('shot').hidden = false
    $('shot').showModal()
    $('shot').scrollTop = 0
    $('shotText').closest('.shotTools').scrollTop = 0
  } catch {
    $('shot').hidden = true
    card(W.saveFailed)
  } finally {
    for (const b of saveButtons) b.disabled = false
    button.removeAttribute('aria-busy')
    saving = false
  }
}
for (const b of saveButtons) b.onclick = () => save(b, b.id !== 'png', ['edge','depth'].includes(b.id) ? b.id : undefined)
// Public captions never inherit the editor URL, query parameters or model data.
// Drafts live only in this image dialog, separately for each language.
let postLang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'ja'
const postText = $('shotText'), postStatus = $('shotStatus')
function postChanged() {
  postStatus.textContent = ''
  $('shotCopy').disabled = $('shotX').disabled = !postText.value.trim()
}
function showPost(lang) {
  postLang = lang
  const w = W.post[lang]
  $('shot').lang = lang
  $('shotLanguages').setAttribute('aria-label', w.language)
  press($('shotJa'), lang === 'ja'); press($('shotEn'), lang === 'en')
  const title = (w[shot.type] || W[shot.type]) + ' PNG'
  $('shotTitle').textContent = $('shotImg').alt = title
  $('shotClose').textContent = w.close
  $('shotDown').textContent = w.save
  $('shotShare').textContent = w.share
  $('shotHint').textContent = w.hint
  $('shotLabel').textContent = w.title
  $('shotCopy').textContent = w.copy
  $('shotX').textContent = w.x
  $('shotNote').textContent = w.note
  postText.value = shot.drafts[lang]
  postChanged()
}
postText.oninput = () => { shot.drafts[postLang] = postText.value; postChanged() }
$('shotJa').onclick = () => showPost('ja')
$('shotEn').onclick = () => showPost('en')
$('shot').onclose = () => {
  if ($('shot').open) return
  $('shot').hidden = true
  shot?.button.focus({preventScroll:true})
  if (shot) shot.drafts = null
  postText.value = ''
}
$('shotClose').onclick = () => $('shot').close()
$('shotCopy').onclick = async () => {
  const value = postText.value, current = shot, lang = postLang
  const active = () => $('shot').open && current === shot && lang === postLang && value === postText.value
  try {
    await navigator.clipboard.writeText(value)
    if (active()) postStatus.textContent = W.post[lang].copied
  } catch {
    if (!active()) return
    postText.focus(); postText.select()
    let ok = false
    try { ok = document.execCommand('copy') } catch {}
    postStatus.textContent = ok ? W.post[lang].copied : W.post[lang].select
  }
}
$('shotShare').onclick = async () => {
  const current = shot, w = W.post[postLang]
  const files = current.files, text = postText.value
  const packet = { files, text }
  let withCaption = false
  try { withCaption = !!text && navigator.canShare(packet) } catch {}
  $('shotShare').disabled = true
  postStatus.textContent = ''
  try {
    await navigator.share(withCaption ? packet : { files })
    if (shot === current && text) postStatus.textContent = w.imageOnly
  } catch (err) {
    if (shot === current && err.name !== 'AbortError') postStatus.textContent = w.failed
  } finally { $('shotShare').disabled = false }
}
$('shotX').onclick = () => {
  const url = new URL('https://x.com/intent/tweet')
  url.searchParams.set('text', postText.value)
  window.open(url.href, '_blank', 'noopener,noreferrer')
}
$('link').setAttribute('aria-label',W.linkLabel)
$('copy').onclick = async () => {
  const link = $('link')
  link.value = linkNow()
  try { await navigator.clipboard.writeText(link.value); $('copied').textContent = W.copied } catch {
    $('linkDetails').open = true
    link.focus(); link.select()
    let ok = false; try { ok = document.execCommand('copy') } catch {}
    $('copied').textContent = ok ? W.copied : W.copyHand
  }
}

// ---------------------------------------------------------------- start
addEventListener('hashchange', () => { const s = fromHash(); if (s && !same(s, state)) change(() => { state = s }) })
globalThis.monster = { get state() { return state }, get result() { return lastResult }, get joints() { return poseEdit.check }, stats, pick, idle: () => !roulette.active() && !busy && !wanted && !pending && !stats.drawing && !queued, cam, orbit } // for checks
tab('body'); buttons(); show()
let library
function humanLibrary(){
  return library??=host.poses().then(list=>{
    rows=list
    for(const r of rows)poses.set(r.id,r)
    $('quick').replaceChildren(...Object.entries(W.quick).filter(([id])=>poses.has(id)).map(([id,name])=>poseButton(id,name)))
    $('allTitle').textContent=W.allTitle(rows.length);search()
  }).catch(error=>{library=null;throw error})
}
try {
  engine=await host.engine(receive)
  const shared=fromHash(), stored=shared??decode(store.get())
  state=stored??{...first(),...presetFusion('griffin')}
  if(!isAnimal(state.w)){
    await humanLibrary()
    if(!poses.has(state.p))state.p='pose/stand'
  }
  $('link').value=linkNow()
  show(); ask(false)
  tour=createTutorial({ $, tab, roulette, shared, resize: () => resizeStage(true) })
} catch (e) { console.error(e); $('loading').textContent = W.failed }
