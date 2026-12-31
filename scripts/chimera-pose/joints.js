// Joint by joint posing of a made body: the values of every joint, its axes, dragging, and the matrices of the
// finished pose. Pure (no DOM): runs in the engine and in node. The pose model is the studio's (Pose, Body, copied by
// build.mjs); what it has no number for (fingers one by one, jaw, eyes, tail) is turned on top of its matrices.
import { Matrix4, Quaternion as Q, Vector3 as V, Euler } from 'three'
import { Pose, euler, angles, parts } from './pose.js'
import { hipOf, hipAt, bendOf, NOD } from './limits.js'
import * as spine from './spine.js'
import { poseArms } from './limbs-pose.js'
import { poseTail } from './tail-pose.js'
import { palm } from './animal.js'
import { fingerBone } from './limbs.js'

const D = Math.PI / 180, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = x => x > 180 ? x - 360 : x < -180 ? x + 360 : x
const side = id => /([LR])(~\d)?$/.exec(id)?.[1]
const pairOf = id => +(/~(\d)$/.exec(id)?.[1] ?? 0)
const bare = id => id.replace(/~\d$/, '').replace(/[LR]$/, '')
const k = s => s === 'L' ? 1 : -1
const ARM = ['shoulder', 'elbow', 'forearm', 'wrist']

// ---------------------------------------------------------------- numbers <-> pose
/** Bend, opening and twist of a shoulder or hip. Two sets of numbers give the same place: the one with less twist is shown. */
function ball(q, s) {
  const a = hipOf(q, k(s)), b = [wrap(a[0] - 180), wrap(180 - a[1]), wrap(a[2] + 180)]
  return Math.abs(b[2]) < Math.abs(a[2]) - .01 ? b : a
}
const hand = q => angles(q) // [to the little finger, forearm turn, wrist bend], in the hand's order YXZ
const setHand = (q, x, y, z) => q.copy(euler(x, y, z))

const JOINT = {
  body: { read: p => angles(p.q.pelvis), write: (p, v) => p.q.pelvis.copy(euler(...v)) },
  root: { read: p => p.root.toArray(), write: (p, v) => p.root.fromArray(v) },
  loin: { read: (p, s, tab) => parts(p, tab).low, write: (p, v, s, tab) => trunk(p, v, parts(p, tab).high) },
  chest: { read: (p, s, tab) => parts(p, tab).high, write: (p, v, s, tab) => trunk(p, parts(p, tab).low, v) },
  neck: { read: p => angles(p.q.head, NOD), write: (p, v) => p.q.head.copy(euler(...v, NOD)) },
  girdle: { read: (p, s) => [...p.girdle[s]], write: (p, v, s) => { p.girdle[s] = [v[0], v[1]] } },
  shoulder: { read: (p, s) => ball(p.q['upperArm' + s], s), write: (p, v, s) => p.q['upperArm' + s].copy(hipAt(...v, k(s))) },
  elbow: { read: (p, s) => [-bendOf(p.q['foreArm' + s])], write: (p, v, s) => p.q['foreArm' + s].copy(euler(-v[0])) },
  forearm: { read: (p, s) => [k(s) * hand(p.q['hand' + s])[1]], write: (p, v, s) => { const a = hand(p.q['hand' + s]); setHand(p.q['hand' + s], a[0], k(s) * v[0], a[2]) } },
  wrist: { read: (p, s) => { const a = hand(p.q['hand' + s]); return [-k(s) * a[2], a[0]] }, write: (p, v, s) => { const a = hand(p.q['hand' + s]); setHand(p.q['hand' + s], v[1], a[1], -k(s) * v[0]) } },
  grip: { read: (p, s) => [p.gripPercent(s)], write: (p, v, s) => p.setGripPercent(s, clamp(v[0], 0, 100)) },
  hip: { read: (p, s) => ball(p.q['thigh' + s], s), write: (p, v, s) => p.q['thigh' + s].copy(hipAt(...v, k(s))) },
  knee: { read: (p, s) => [bendOf(p.q['shin' + s])], write: (p, v, s) => p.q['shin' + s].copy(euler(v[0])) },
  ankle: { read: (p, s) => { const a = angles(p.q['foot' + s]); return [a[0], k(s) * a[2]] }, write: (p, v, s) => { const a = angles(p.q['foot' + s]); p.q['foot' + s].copy(euler(v[0], a[1], k(s) * v[1])) } },
  toes: { read: (p, s) => [-angles(p.q['toes' + s])[0]], write: (p, v, s) => { const a = angles(p.q['toes' + s]); p.q['toes' + s].copy(euler(-v[0], a[1], a[2])) } }
}
/** Sets lower and upper trunk, each by itself (the studio's "hold one part of the back" with both held). */
function trunk(p, low, high) {
  p.rules.lock.lumbar = [...low]; p.rules.lock.thorax = [...high]
  p.q.chest.copy(euler(-p.auto.arms).multiply(euler(...low.map((x, i) => x + high[i]))))
}
// the order in which a pose is changed: a later one reads what an earlier one has set
const ORDER = ['root', 'body', 'loin', 'chest', 'neck', 'girdle', 'shoulder', 'elbow', 'forearm', 'wrist', 'grip', 'hip', 'knee', 'ankle', 'toes']

function writeAll(body, pose, edit, pair) {
  for (const j of ORDER) for (const s of /^(root|body|loin|chest|neck)$/.test(j) ? [''] : 'LR') {
    const v = edit[j + s + (pair ? '~' + pair : '')]
    if (v && (!pair || ARM.includes(j))) JOINT[j].write(pose, v, s, body.tab)
  }
  return pose
}
/** The chosen pose with the fine changes (the first pair of arms). */
export const poseOf = (body, base, edit = {}) => writeAll(body, edit.mirror?.[0] ? base.mirror() : base.clone(), edit, 0)
/** The same with the arms of pair `pair` where they are set on their own. */
export const pairPose = (body, base, edit, pair) => writeAll(body, poseOf(body, base, edit), edit, pair)

// ---------------------------------------------------------------- ranges (estimates, see REPORT-MO3-JOINTS.md)
/** How far a lower jaw opens, per head (ours). */
export const JAW = { human: 40, deer: 30, mandrill: 60, baboon: 60, gorilla: 50, mammoth: 25, triceratops: 35 }
const share = row => spine.upTo(row)[4] // the part of a trunk bend that the lumbar spine does
const LUMBAR = { fore: share(spine.TRUNK.fore), back: share(spine.TRUNK.back), turn: share(spine.TRUNK.turn), side: share(spine.TRUNK.side) }
const M = (key, lo, hi) => ({ key, lo: Math.round(lo), hi: Math.round(hi) })
/** The movements of a joint: [{ key, lo, hi }] in the order of its numbers. */
export function movesOf(id, q) {
  const j = bare(id)
  if (j === 'neck') { const n = q.cervical.count / 7, c = (x, most) => clamp(x * n, -most, most); return [M('neckBend', c(-65, 150), c(60, 150)), M('neckTurn', c(-80, 150), c(80, 150)), M('neckLean', c(-50, 90), c(50, 90))] } // shared by the vertebrae; past these the three angles can no longer be told apart
  if (j === 'loin' || j === 'chest') {
    const low = j === 'loin', n = low ? q.lumbar.count / 5 : Math.max(12, q.ribs.pairs) / 12, at = p => (low ? LUMBAR[p] : 1 - LUMBAR[p]) * n
    return [M(j + 'Bend', -30 * at('back'), 45 * at('fore')), M(j + 'Turn', -40 * at('turn'), 40 * at('turn')), M(j + 'Lean', -50 * at('side'), 50 * at('side'))]
  }
  if (j === 'body') return [M('bodyPitch', -180, 180), M('bodyYaw', -180, 180), M('bodyRoll', -180, 180)]
  if (j === 'height') return [{ ...M('height', 0, 100), unit: 'cm' }]
  if (j === 'girdle') return [M('shrug', -10, 20), M('protract', -20, 20)]
  if (j === 'shoulder') return [M('armFlex', -60, 180), M('armSide', -30, 180), M('armTwist', -80, 90)]
  if (j === 'elbow') return [M('elbow', -5, 145)]
  if (j === 'forearm') return [M('forearm', -90, 90)]
  if (j === 'wrist') return [M('wristFlex', -70, 90), M('ulnar', -25, 43)]
  if (j === 'grip') return [{ ...M('grip', 0, 100), unit: '%' }]
  if (j === 'fingers') return Array.from({ length: q.fingers.count }, (_, i) => M(i ? 'finger' : 'thumb', -20, 90))
  if (j === 'hip') return [M('legFlex', -17, 125), M('legSide', -20, 45), M('legTwist', -47, 51)]
  if (j === 'knee') return [M('knee', -1, 150)]
  if (j === 'ankle') return [M('ankle', -40, 55), M('eversion', -30, 20)]
  if (j === 'toes') return [M('toes', -35, 60)]
  if (j === 'jaw') return [M('jaw', 0, JAW[q.head.kind])]
  if (j === 'eyes') return [M('lookUp', -30, 25), M('lookSide', -35, 35)]
  if (j.startsWith('tail')) { const up = j === 'tail0' ? [-30, 110] : [-60, 60]; return [M('tailUp', ...up), M('tailSide', -60, 60)] }
  return []
}
/** The numbers behind each joint of the panel (a panel may hold more than one set). */
export const storesOf = id => {
  const s = side(id), p = pairOf(id) ? '~' + pairOf(id) : ''
  if (id === 'body') return ['body', 'height']
  if (bare(id) === 'fingers') return ['grip' + s + p, 'fingers' + s + p]
  return [id]
}
/** The joints this body has. */
export function jointsOf(made) {
  const q = made.info.recipe, pairs = q.arms.pairs, out = ['body', 'loin', 'chest', 'neck', 'jaw', 'eyes']
  if (made.info.tail) out.push('tail0', 'tail1', 'tail2')
  for (const s of 'LR') out.push(...['girdle', ...ARM, 'fingers', 'hip', 'knee', 'ankle', 'toes'].map(j => j + s))
  for (let p = 1; p < pairs; p++) for (const s of 'LR') out.push(...ARM.map(j => j + s + '~' + p))
  return out
}

// ---------------------------------------------------------------- the jaw's own bone
/** Hangs the lower jaw and its teeth on a bone of their own (the first one after all the others). Once per made body. */
export function jawBone(made) {
  const B = made.bones, row = made.info.names.length, J = Uint16Array.from(B.J)
  for (const m of made.info.pieces) if (m.kind === 'jaw' || m.kind === 'lowtooth')
    for (let i = m.start * 4; i < (m.start + m.count) * 4; i++) if (B.W[i]) J[i] = row
  made.bones = { ...B, J }
}

/** The same for the skin of the chin, only needed once the pose opens the mouth: the share of each corner's head weight
 *  that goes with the jaw (make.js: info.jawSkin) moves to the jaw bone. Returns the new { J, W }. */
export function jawSkin(made, J, W) {
  const share = made.info.jawSkin, row = made.info.names.length, head = made.info.limbs?.ix.head ?? made.info.names.indexOf('head')
  if (!share) return { J, W }
  const j2 = Uint16Array.from(J), w2 = Uint8Array.from(W)
  for (let i = 0; i < share.length; i++) {
    if (!share[i]) continue
    let at = -1, least = -1
    for (let c = i * 4; c < i * 4 + 4; c++) { if (w2[c] && j2[c] === head) at = c; else if (least < 0 || w2[c] < w2[least]) least = c }
    if (at < 0) continue
    const moved = Math.round(w2[at] * share[i])
    if (!moved) continue
    w2[at] -= moved; w2[at] += w2[least]; j2[least] = row; w2[least] = moved
  }
  return { J: j2, W: w2 }
}

// ---------------------------------------------------------------- the finished pose
const rotationOf = m => new Q().setFromRotationMatrix(m)
const about = (at, q) => new Matrix4().makeTranslation(at.x, at.y, at.z).multiply(new Matrix4().makeRotationFromQuaternion(q)).multiply(new Matrix4().makeTranslation(-at.x, -at.y, -at.z))
const turnDeg = (axis, deg) => new Q().setFromAxisAngle(axis, deg * D)

/** Every finger of one hand: the names of its bones, the places of its joints at rest, and the axis it closes about. */
function fingerChains(body, made, s) {
  const count = made.info.recipe.fingers.count, n = new V(...palm(made.data, s)).normalize(), H = name => body.H[body.ix[name]]
  const list = count === 5
    ? [1, 2, 3, 4, 5].map(f => ({ names: [1, 2, 3].map(j => `finger${f}-${j}.${s}`), at: [1, 2, 3].map(j => H(`finger${f}-${j}.${s}`)), thumb: f === 1 }))
    : made.info.limbs.fingersAt[s].map(f => ({ names: [1, 2, 3].map(j => fingerBone(f, j, s)), at: f.joints.map(p => new V(...p)), thumb: f.k === 'T' }))
  for (const f of list) f.axis = f.at[2].clone().sub(f.at[0]).cross(n).normalize()
  return list
}
const SPREAD = { finger: [1, 1.2, .8], thumb: [.4, .8, 1] } // how a bend is shared by the three joints of a finger (ours)

/** The matrices of all bones for the pose `base` with `edit`, and three more: jaw, left and right eye. `eyes` = the eye layout. */
export function solvePose(body, made, base, edit = {}, eyes = []) {
  const L = made.info.limbs, names = made.info.names, pairs = made.info.recipe.arms.pairs, own = {}
  body.anchor = null
  for (let p = 1; p < pairs; p++) if (edit['free' + p]?.[0]) {
    const pose = pairPose(body, base, edit, p)
    body.anchor = null; body.solve(pose); own[p] = { pose, m: body.m.map(x => x.clone()) }
  }
  const pose = poseOf(body, base, edit)
  body.anchor = null; body.solve(pose)
  const M3 = poseArms(body, made, own)
  let M4 = new Float32Array((names.length + 3) * 16)
  M4.set(M3.subarray(0, Math.min(M3.length, names.length * 16)))
  if (made.info.tail) poseTail(body, made, M4, [0, 1, 2].map(g => edit['tail' + g]))
  const get = i => new Matrix4().fromArray(M4, i * 16), put = (i, m) => M4.set(m.elements, i * 16)
  // ---- fingers one by one
  for (const s of 'LR') for (let p = 0; p < pairs; p++) {
    const bend = edit['fingers' + s] // added hands bend their fingers as the first pair does, unless on their own
    const v = own[p] ? edit['fingers' + s + '~' + p] ?? bend : bend
    if (!v?.some(x => x)) continue
    const ix = n => p ? L.copy[p][L.ix[n]] : body.ix[n] ?? L.ix[n], d = new V(...(p ? L.shift[s][p] : [0, 0, 0]))
    fingerChains(body, made, s).forEach((f, i) => {
      if (!v[i]) return
      const rows = f.names.map(ix)
      let was = get(ix('wrist.' + s)), now = was.clone()
      rows.forEach((row, j) => {
        const mine = get(row), local = was.clone().invert().multiply(mine)
        now = now.multiply(local).multiply(about(f.at[j].clone().add(d), turnDeg(f.axis, v[i] * SPREAD[f.thumb ? 'thumb' : 'finger'][j])))
        was = mine; put(row, now)
      })
    })
  }
  // ---- jaw and eyes: bones of their own, after all the others
  const head = get(L ? L.ix.head : body.ix.head), N = names.length
  put(N, head.clone().multiply(about(new V(...made.info.jaw.axis), turnDeg(X, edit.jaw?.[0] ?? 0))))
  const [up = 0, to = 0] = edit.eyes ?? []
  for (let i = 0; i < 2; i++) {
    const eye = eyes[i], C = eye ? new V(...eye.C) : new V()
    const right = X.clone().applyAxisAngle(Y, eye?.yaw ?? 0)
    put(N + 1 + i, head.clone().multiply(about(C, turnDeg(Y, to).multiply(turnDeg(right, -up)))))
  }
  return { M: M4, pose, own }
}

/** Where the arms of an added or first pair are drawn against where the pose has them: a rigid move. */
function placed(body, made, solved, id) {
  const p = pairOf(id), s = side(id), L = made.info.limbs
  if (!L || !s || !ARM.includes(bare(id)) && bare(id) !== 'fingers') return new Matrix4()
  const name = (bare(id) === 'shoulder' ? 'upperarm01.' : bare(id) === 'elbow' ? 'lowerarm01.' : 'wrist.') + s
  const i = body.ix[name], at = p ? L.copy[p][L.ix[name]] : i, m = solved.own[p]?.m[i] ?? body.m[i], d = p ? L.shift[s][p] : [0, 0, 0]
  return new Matrix4().fromArray(solved.M, at * 16).multiply(new Matrix4().makeTranslation(...d)).multiply(m.clone().invert())
}

/** The values of the second and third pair as they are while they follow the first: set on their own with these, nothing moves. */
export function followValues(body, made, solved, p) {
  const out = {}
  for (const s of 'LR') {
    const pose = solved.pose.clone(), turn = body.turns?.[p]?.[s]
    if (turn) pose.q['upperArm' + s].premultiply(turn)
    for (const j of ARM) out[j + s + '~' + p] = JOINT[j].read(pose, s).map(x => Math.round(x * 10) / 10)
  }
  return out
}

// ---------------------------------------------------------------- points and axes for the screen
const CHILD = { girdle: 'collarbone', shoulder: 'upperarm01', elbow: 'lowerarm01', forearm: 'lowerarm01', wrist: 'wrist', fingers: 'wrist', hip: 'upperleg01', knee: 'lowerleg01', ankle: 'foot', toes: 'toe2-1' }
const END = { shoulder: 'lowerarm01', elbow: 'wrist', forearm: 'finger3-1', wrist: 'finger3-1', hip: 'lowerleg01', knee: 'foot', ankle: 'toe3-1' }

/** The middle of the head and the point of the chin, at rest. */
function headOf(made) {
  if (made.headRest) return made.headRest
  const mid = new V(), chin = new V(); let n = 0, far = -1e9
  for (const piece of made.info.pieces) {
    if (piece.kind === 'skull') for (let i = piece.start; i < piece.start + piece.count; i++, n++) mid.add(new V().fromArray(made.bones.P, i * 3))
    if (piece.kind === 'jaw') for (let i = piece.start; i < piece.start + piece.count; i++) { const p = new V().fromArray(made.bones.P, i * 3); if (p.z - p.y > far) { far = p.z - p.y; chin.copy(p) } }
  }
  made.chin = chin
  return made.headRest = mid.divideScalar(n || 1)
}

/** Places of points of the drawn body. */
function points(body, made, solved, eyes) {
  const L = made.info.limbs, N = made.info.names.length
  const m = i => new Matrix4().fromArray(solved.M, i * 16)
  /** A bone's row and rest joint, for the first pair or a copy. */
  const bone = (name, p = 0) => {
    const i = body.ix[name] ?? L?.ix[name], s = name.at(-1)
    return p ? { row: L.copy[p][L.ix[name]], rest: body.H[i].clone().add(new V(...L.shift[s][p])) } : { row: i, rest: body.H[i].clone() }
  }
  const at = (name, p) => { const b = bone(name, p); return b.rest.applyMatrix4(m(b.row)) }
  const carried = (name, rest) => rest.clone().applyMatrix4(m(body.ix[name]))
  const T = body.tab, first = n => 'v.' + n, neckBase = first(T.NECK_BONES[0]), loinBase = first(T.TRUNK_BONES[0]), chestBase = first(T.TRUNK_BONES[T.LUMBAR + 1])
  headOf(made)
  const collar = s => { const [a, b] = made.rig.sides[s].collar.map(p => new V(k(s) * p[0], p[1], p[2])); return [a, b] }
  const eyeMid = eyes.length ? new V(...eyes[0].C).add(new V(...(eyes[1] ?? eyes[0]).C)).multiplyScalar(.5) : made.headRest.clone()
  const tail = body.tailPoints, cut = g => tail ? Math.floor((tail.length - 1) * g / 3) : 0
  /** [pivot, end of what turns] of a joint. */
  const ends = id => {
    const j = bare(id), s = side(id), p = pairOf(id)
    if (j === 'body') return [at('root'), at(neckBase)]
    if (j === 'loin') return [at(loinBase), at(chestBase)]
    if (j === 'chest') return [at(chestBase), at(neckBase)]
    if (j === 'neck') return [at(neckBase), carried('head', made.headRest)]
    if (j === 'head') return [carried('head', made.headRest), carried('head', made.headRest)]
    if (j === 'jaw') return [carried('head', new V(...made.info.jaw.axis)), made.chin.clone().applyMatrix4(m(N))]
    if (j === 'eyes') { const c = carried('head', eyeMid.clone().add(new V(0, 0, .02))); return [c, c.clone().add(new V(0, 0, .14).applyQuaternion(rotationOf(m(N + 1))))] }
    if (j.startsWith('tail')) { const g = +j[4]; return [tail[cut(g)].clone(), tail[cut(g + 1)].clone()] }
    if (j === 'girdle') { const [a, b] = collar(s), c = m(body.ix['collarbone.' + s]); return [a.clone().add(b).multiplyScalar(.5).applyMatrix4(c), at('upperarm01.' + s)] }
    if (j === 'toes') { const b = bone('toe2-1.' + s); return [at('toe2-1.' + s), b.rest.add(new V(0, 0, .08)).applyMatrix4(m(b.row))] }
    if (j === 'fingers') return [at('finger3-1.' + s, p), at('finger3-3.' + s, p)] // the standard middle finger's place, also with another count
    if (j === 'forearm') return [at('lowerarm01.' + s, p).lerp(at('wrist.' + s, p), .55), at('finger3-1.' + s, p)]
    return [at(CHILD[j] + '.' + s, p), at(END[j] + '.' + s, p)]
  }
  return { m, at, bone, ends, carried, chestBase, loinBase }
}

/** A dot for every joint, and the head (dragged like a limb). */
export function dots(body, made, solved, eyes) {
  const P = points(body, made, solved, eyes)
  return [...jointsOf(made), 'head'].map(id => ({ id, at: P.ends(id)[0].toArray() }))
}

/** The movements of the chosen joint as it is now: number, range, and the axis it turns about at the joint. */
export function gizmo(body, made, solved, base, edit, eyes, id) {
  if (!jointsOf(made).includes(id)) return null
  const P = points(body, made, solved, eyes), q = made.info.recipe, s = side(id), p = pairOf(id), j = bare(id)
  const free = p ? !!edit.free1?.[0] && p === 1 || !!edit['free' + p]?.[0] : true
  const pose = p && free ? solved.own[p].pose : solved.pose
  const before = poseOf(body, base, edit.mirror ? { mirror: edit.mirror } : {})
  const follow = p && !free ? followValues(body, made, solved, p) : null
  const raw = {}, moves = []
  const X_ = placed(body, made, solved, id), turn = rotationOf(X_)
  const W = pose.world(), [pivot, end] = P.ends(id), along = end.clone().sub(pivot)
  const add = (store, i, move, v, offset, start, axis, at = pivot, to = along, ref2) => {
    const long = to.length()
    let ref = to.clone().addScaledVector(axis, -to.dot(axis))
    if (ref.length() < .35 * long) { ref = (ref2 ?? Z).clone().addScaledVector(axis, -(ref2 ?? Z).dot(axis)); if (ref.length() < .3) ref = X.clone().addScaledVector(axis, -X.dot(axis)) }
    moves.push({ id: store, i, ...move, v: v + offset, offset, from: start + offset, at: at.toArray(), axis: axis.toArray(), ref: ref.normalize().toArray(), len: clamp(long * .62, .06, .24) })
  }
  const E = (a, order) => new Q().setFromEuler(new Euler(a[0] * D, a[1] * D, a[2] * D, order))
  const world = (parent, local) => local.clone().applyQuaternion(parent ? W[parent] : new Q()).applyQuaternion(turn).normalize()
  for (const store of storesOf(id)) {
    const name = bare(store), moves_ = movesOf(store, q)
    if (store === 'height') { raw.height = edit.height ?? [0]; moves_.forEach((mv, i) => moves.push({ id: store, i, ...mv, v: raw.height[i], offset: 0, from: 0 })); continue }
    if (name === 'jaw' || name === 'eyes' || name.startsWith('tail') || name === 'fingers') {
      const n = moves_.length, v = Array.from({ length: n }, (_, i) => edit[store]?.[i] ?? (p && !free ? edit['fingers' + s]?.[i] ?? 0 : 0))
      raw[store] = v
      const head = rotationOf(P.m(body.ix.head))
      moves_.forEach((mv, i) => {
        if (name === 'jaw') add(store, i, mv, v[i], q.jaw.open, 0, X.clone().applyQuaternion(head))
        else if (name === 'eyes') add(store, i, mv, v[i], 0, 0, (i ? Y.clone() : X.clone().negate()).applyQuaternion(head))
        else if (name === 'fingers') {
          const f = fingerChains(body, made, s)[i], L = made.info.limbs, d = new V(...(p ? L.shift[s][p] : [0, 0, 0]))
          const rowOf = n2 => { const r = body.ix[f.names[n2]] ?? L.ix[f.names[n2]]; return p ? L.copy[p][r] : r }
          const a = f.axis.clone().applyQuaternion(rotationOf(P.m(P.bone('wrist.' + s, p).row)))
          const at = f.at[0].clone().add(d).applyMatrix4(P.m(rowOf(0))), tip = f.at[2].clone().add(d).applyMatrix4(P.m(rowOf(2)))
          add(store, i, mv, v[i], 0, 0, a, at, tip.sub(at))
        } else {
          const root = rotationOf(P.m(body.ix.root))
          add(store, i, mv, v[i], 0, 0, (i ? Y.clone() : X.clone()).applyQuaternion(root))
        }
      })
      continue
    }
    const values = follow ? follow[store] ?? JOINT[name].read(pose, s, body.tab) : JOINT[name].read(pose, s, body.tab)
    const v = edit[store] && free ? edit[store] : values
    const start = JOINT[name].read(before, s, body.tab)
    raw[store] = v.map(x => Math.round(x * 10) / 10)
    moves_.forEach((mv, i) => {
      let parent = null, axis
      if (name === 'shoulder' || name === 'hip') {
        parent = name === 'hip' ? 'pelvis' : 'chest'
        const e = E([-v[0], 0, 0], 'XZY'), f = e.clone().multiply(E([0, 0, k(s) * v[1]], 'XZY'))
        axis = i === 0 ? X.clone().negate() : i === 1 ? Z.clone().applyQuaternion(e).multiplyScalar(k(s)) : Y.clone().applyQuaternion(f).multiplyScalar(k(s))
      } else if (name === 'neck') {
        parent = 'chest'
        const e = E([v[0], 0, 0], 'XZY'), f = e.clone().multiply(E([0, 0, v[2]], 'XZY'))
        axis = i === 0 ? X.clone() : i === 1 ? Y.clone().applyQuaternion(f) : Z.clone().applyQuaternion(e)
      } else if (name === 'body' || name === 'loin' || name === 'chest') {
        parent = name === 'body' ? null : 'pelvis'
        const y = E([0, v[1], 0], 'YXZ'), x = y.clone().multiply(E([v[0], 0, 0], 'YXZ'))
        axis = i === 0 ? X.clone().applyQuaternion(y) : i === 1 ? Y.clone() : Z.clone().applyQuaternion(x)
        if (name === 'chest') axis.applyQuaternion(E(parts(pose, body.tab).low, 'YXZ'))
      } else if (name === 'elbow') { parent = 'upperArm' + s; axis = X.clone().negate() }
      else if (name === 'knee') { parent = 'thigh' + s; axis = X.clone() }
      else if (name === 'forearm') { parent = 'foreArm' + s; axis = Y.clone().multiplyScalar(k(s)) }
      else if (name === 'wrist') {
        parent = 'foreArm' + s
        const a = hand(pose.q['hand' + s]), y = E([0, a[1], 0], 'YXZ'), x = y.clone().multiply(E([a[0], 0, 0], 'YXZ'))
        axis = i === 0 ? Z.clone().applyQuaternion(x).multiplyScalar(-k(s)) : X.clone().applyQuaternion(y)
      } else if (name === 'ankle') {
        parent = 'shin' + s
        const a = angles(pose.q['foot' + s]), y = E([0, a[1], 0], 'YXZ'), x = y.clone().multiply(E([a[0], 0, 0], 'YXZ'))
        axis = i === 0 ? X.clone().applyQuaternion(y) : Z.clone().applyQuaternion(x).multiplyScalar(k(s))
      } else if (name === 'toes') { parent = 'foot' + s; axis = X.clone().negate().applyQuaternion(E([0, angles(pose.q['toes' + s])[1], 0], 'YXZ')) }
      else if (name === 'girdle') { parent = 'chest'; axis = i === 0 ? Z.clone().multiplyScalar(k(s)) : Y.clone().multiplyScalar(-k(s)) }
      else if (name === 'grip') { moves.push({ id: store, i, ...mv, v: v[i], offset: 0, from: start[i] }); return }
      add(store, i, mv, v[i], 0, start[i], world(parent, axis))
    })
  }
  return { id, moves, raw, pair: p, free, follow }
}

// ---------------------------------------------------------------- dragging a point
export const HANDLE = /^(head|body|(wrist|elbow)[LR](~\d)?|(ankle|knee)[LR])$/
const arc = (o, a, b) => new Q().setFromUnitVectors(a.clone().sub(o).normalize(), b.clone().sub(o).normalize())

/** How far outside its range a number is. What was outside before may stay as far out, not further. */
const over = (x, was, m) => m ? Math.max(0, Math.min(m.lo, was) - x, x - Math.max(m.hi, was)) : 0
const held = (v, was, moves) => v.map((x, i) => moves[i] ? clamp(x, Math.min(moves[i].lo, was[i]), Math.max(moves[i].hi, was[i])) : x)
/** A shoulder or hip has two sets of numbers for one place: the one that fits the ranges and stays near the last one. */
function fitting(v, was, moves) {
  const other = [wrap(v[0] - 180), wrap(180 - v[1]), wrap(v[2] + 180)]
  const cost = x => x.reduce((s, y, i) => s + over(y, was[i], moves[i]) * 1000 + Math.abs(wrap(y - was[i])), 0)
  return cost(other) < cost(v) ? other : v
}

/** The studio's pull (page/app.js), with the limits of the made body laid on afterwards. */
function pull(body, pose, id, to, floor) {
  const j = bare(id), s = side(id), w = body.solve(pose)
  if (id === 'head') {
    const o = body.at('v.' + body.tab.NECK_BONES[0]), h = body.carry('head', body.headRest), d = arc(o, h, to)
    pose.q.head.copy(w.chest.clone().invert().multiply(d).multiply(w.head))
  } else if (id === 'body') {
    const by = to.clone().sub(body.at('root'))
    by.y = Math.max(by.y, floor + .12 - body.at('root').y)
    body.planted(pose, () => { pose.root.x += by.x; pose.root.z += by.z })
    body.sink(pose, new V(0, by.y, 0))
  } else if (j === 'wrist') {
    to.y = Math.max(to.y, floor + .03)
    let last = Infinity
    for (let n = 0; n < 4; n++) { const miss = body.reach(pose, 'arm', s, to); if (miss > last - .003 || miss < .003) break; last = miss }
  } else if (j === 'ankle') {
    const low = floor + body['ankle' + s], near = to.y < low + .03, was = w['foot' + s].clone()
    if (near) to.y = low
    pose.pin[s] = near
    body.reach(pose, 'leg', s, to)
    body.holdFoot(pose, s, was)
  } else { // elbow and knee swing round the line from shoulder to hand, hip to ankle; the far end stays
    const arm = j === 'elbow', endName = (arm ? 'wrist.' : 'foot.') + s
    const end = body.at(endName), far = w[(arm ? 'hand' : 'foot') + s].clone()
    body.reach(pose, arm ? 'arm' : 'leg', s, end, to, arm ? null : far)
    if (!arm) body.holdFoot(pose, s, far) // the sole keeps the way it lay; a hand stays as the wrist had it
  }
  body.solve(pose)
}

/** One move of a drag. `state` is kept by the caller from press to release (null at the press); `to` = where the finger
 *  wants the point, in the body's own space; `floor` = the floor's height there. Returns { state, edit }. */
export function drag(body, made, base, edit, eyes, state, { id, to, limits = true, floor }) {
  const p = pairOf(id), j = bare(id), s = side(id), q = made.info.recipe
  if (!state) {
    let now = { ...edit }
    const solved = solvePose(body, made, base, now, eyes)
    if (p && !now['free' + p]?.[0]) now = { ...now, ...followValues(body, made, solved, p), ['free' + p]: [1] }
    const pose = p ? pairPose(body, base, now, p) : poseOf(body, base, now)
    const ids = p ? ARM.flatMap(a => 'LR'.split('').map(side => a + side))
      : ['root', 'body', 'loin', 'chest', 'neck', ...'LR'.split('').flatMap(side => ['girdle', ...ARM, 'hip', 'knee', 'ankle', 'toes'].map(a => a + side))]
    const start = Object.fromEntries(ids.map(i => [i, JOINT[bare(i)].read(pose, side(i), body.tab)]))
    state = { pose, start, edit: now, ids, anchor: null, placed: placed(body, made, solved, id) }
  }
  body.headRest = headOf(made)
  const limitsWere = body.limits
  body.limits = false
  const want = new V(...to), arm = made.info.limbs && s && /^(wrist|elbow)/.test(j)
  let aim = want.clone().applyMatrix4(state.placed.clone().invert()), out = state.edit, best = null
  // With more than one pair the drawn arm is held out from where the pose has it, by an amount that changes as it
  // lifts: the aim is moved by what is still missing until the drawn hand is under the finger.
  for (let round = 0; round < (arm ? 8 : 1); round++) {
    body.anchor = state.anchor
    pull(body, state.pose, id.replace(/~\d$/, ''), aim.clone(), floor)
    state.anchor = body.anchor
    out = { ...state.edit }
    for (const i of state.ids) {
      const was = state.start[i], name = bare(i)
      let v = JOINT[name].read(state.pose, side(i), body.tab)
      if (name === 'shoulder' || name === 'hip') v = fitting(v, was, movesOf(i, q))
      if (!v.some((x, n) => Math.abs(i === 'root' ? x - was[n] : wrap(x - was[n])) > (i === 'root' ? .0005 : .15))) continue
      if (limits && i !== 'root' && name !== 'body') v = held(v, was, movesOf(i, q))
      out[p ? i + '~' + p : i] = v.map(x => Math.round(x * (i === 'root' ? 1000 : 10)) / (i === 'root' ? 1000 : 10))
    }
    if (!arm) break
    const solved = solvePose(body, made, base, out, eyes)
    state.placed = placed(body, made, solved, id)
    const name = (j === 'wrist' ? 'wrist.' : 'lowerarm01.') + s, i = body.ix[name], row = p ? made.info.limbs.copy[p][i] : i
    const miss = want.clone().sub(body.H[i].clone().add(new V(...(p ? made.info.limbs.shift[s][p] : [0, 0, 0]))).applyMatrix4(new Matrix4().fromArray(solved.M, row * 16)))
    if (!best || miss.length() < best.miss) best = { miss: miss.length(), out }
    if (miss.length() < .01) break
    aim.addScaledVector(miss, .6)
  }
  if (best) out = best.out
  body.limits = limitsWere
  return { state, edit: out }
}
