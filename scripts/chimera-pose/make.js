// make(data, bones, rig, recipe): reshapes the standing skeleton at rest. Pure, no DOM, no three.
// The pose code (patched copy of pose.js, see build.mjs) then moves the new body as it moves any other.
// Lengths in metres, +Y up, +Z front, +X the person's left.
import * as spineStd from '../pose-studio/page/spine.js'
import { EYE_SCHEMA, randomEyes } from './eyes.js'
import { hoofFoot } from './hoof-foot.js'
import { HEADS, animalHead, placedHorns, clawOn, palm, hoof, tailPlan } from './animal.js'
import { HORNS } from './made-parts.js'
import { room, DROP, IN, BACK, ARM_BONES, ARM_PIECES, HELPS, handPlan, turned, fingerBones, fingerBone, palmPoint, thumbPoint } from './limbs.js'

export const FORMAT = 'karada-monster/1'

// ---------------------------------------------------------------- recipe
const R = (lo, hi, def = 1) => ({ lo, hi, def })
const N = (lo, hi, def) => ({ lo, hi, def, int: true })
const LR = (lo, hi) => ({ lo, hi, def: 1, sides: true })
const LIMB = { length: LR(.3, 3), thick: LR(.3, 3) }
export const SCHEMA = {
  eyes: EYE_SCHEMA,
  head: { kind: { list: HEADS, def: 'human' }, size: R(.3, 4), tall: R(.5, 2.5), wide: R(.5, 2.5), deep: R(.5, 2.5) },
  horns: { kind: { list: HORNS, def: 'none' }, size: R(.4, 2.5), spread: R(.5, 2) },
  tail: { length: R(0, 3, 0), thick: R(.5, 2.5) },
  hands: { kind: { list: ['human', 'claws'], def: 'human' } },
  feet: { kind: { list: ['human', 'claws', 'hoof'], def: 'human' } },
  jaw: { size: R(.4, 3), long: R(.4, 3), wide: R(.4, 3), open: R(0, 60, 0) },
  cervical: { count: N(1, 30, 7), length: R(.5, 3) },
  clavicle: { length: LR(.3, 3) },
  ribs: { pairs: N(0, 24, 12), mode: { list: ['long', 'pack'], def: 'long' }, width: R(.5, 2), depth: R(.5, 2) },
  lumbar: { count: N(1, 15, 5), length: R(.5, 3) },
  upperArm: LIMB, forearm: LIMB, thigh: LIMB, shank: LIMB,
  hand: { size: R(.3, 4) }, foot: { size: R(.3, 4) }, fingers: { length: R(.3, 4), count: N(2, 8, 5) },
  pelvis: { width: R(.5, 2) },
  arms: { pairs: N(1, 3, 1) },
  // Thickness on top of the shape above, from the support calculation: bone lengths and joint places stay. Never thinner than standard.
  thick: { skullBase: R(1, 6), cervical: R(1, 6), thoracic: R(1, 6), lumbar: R(1, 6), ribs: R(1, 6), pelvis: R(1, 6),
    clavicle: LR(1, 6), scapula: LR(1, 6), humerus: LR(1, 6), forearm: LR(1, 6), femur: LR(1, 6), shank: LR(1, 6), hand: LR(1, 6), foot: LR(1, 6) },
  skin: { trunk: R(1, 6), neck: R(1, 6), upperArm: LR(1, 6), forearm: LR(1, 6), thigh: LR(1, 6), shank: LR(1, 6) }
}

/** Adds the result of support() (support.js) to a recipe. */
export function withSupport(recipe, sizes) {
  const q = parseRecipe(recipe), c = x => Math.min(6, Math.max(1, x))
  const pair = v => typeof v === 'number' ? { L: c(v), R: c(v) } : { L: c(v.L), R: c(v.R) }
  const thick = {}; for (const [k, s] of Object.entries(SCHEMA.thick)) { const v = k === 'pelvis' ? sizes.pelvis?.size : sizes[k]; if (v !== undefined) thick[k] = s.sides ? pair(v) : c(typeof v === 'number' ? v : Math.max(v.L, v.R)) }
  const skin = {}; for (const [k, s] of Object.entries(SCHEMA.skin)) if (sizes.skin?.[k] !== undefined) skin[k] = s.sides ? pair(sizes.skin[k]) : c(sizes.skin[k])
  const out = { ...recipe, format: FORMAT, thick, skin }
  if (sizes.pelvis?.width > 1) out.pelvis = { width: Math.min(2, q.pelvis.width * sizes.pelvis.width) }
  if (sizes.footLength > 1) out.foot = { size: Math.min(4, q.foot.size * sizes.footLength) }
  return out
}

/** Checks a recipe and fills in every default. Throws on unknown names and values out of range. */
export function parseRecipe(o = {}) {
  if (o === null || typeof o !== 'object' || Array.isArray(o)) throw Error('recipe must be an object')
  if (o.format !== undefined && o.format !== FORMAT) throw Error('unknown recipe format ' + o.format)
  for (const k in o) if (k !== 'format' && !(k in SCHEMA)) throw Error('unknown part ' + k)
  const num = (x, s, at) => {
    if (typeof x !== 'number' || !Number.isFinite(x) || x < s.lo || x > s.hi || s.int && !Number.isInteger(x)) throw Error(`bad value ${at}: ${x} (${s.lo}..${s.hi})`)
    return x
  }
  const out = {}
  for (const [part, knobs] of Object.entries(SCHEMA)) {
    const got = o[part] ?? {}
    if (typeof got !== 'object') throw Error('bad part ' + part)
    for (const k in got) if (!(k in knobs)) throw Error(`unknown knob ${part}.${k}`)
    out[part] = {}
    for (const [k, s] of Object.entries(knobs)) {
      const x = got[k], at = `${part}.${k}`
      if (s.list) { if (x !== undefined && !s.list.includes(x)) throw Error('bad value ' + at); out[part][k] = x ?? s.def }
      else if (s.sides) {
        if (x !== null && typeof x === 'object') for (const c in x) if (c !== 'L' && c !== 'R') throw Error('unknown side ' + at + '.' + c)
        const side = c => x === undefined ? s.def : typeof x === 'object' ? x[c] === undefined ? s.def : num(x[c], s, at) : num(x, s, at)
        out[part][k] = { L: side('L'), R: side('R') }
      } else out[part][k] = x === undefined ? s.def : num(x, s, at)
    }
  }
  return out
}

export const SAMPLES = [
  { id: 'big-head', name: '大頭', recipe: { format: FORMAT, head: { size: 2.6, tall: 1.35 } } },
  { id: 'long-neck', name: '長首', recipe: { format: FORMAT, cervical: { count: 18, length: 1.15 } } },
  { id: 'wide-shoulder', name: '広い肩', recipe: { format: FORMAT, clavicle: { length: 2.1 }, ribs: { width: 1.35 }, upperArm: { thick: 1.5 }, forearm: { thick: 1.4 } } },
  { id: 'long-trunk', name: '長い胴', recipe: { format: FORMAT, ribs: { pairs: 19 }, lumbar: { count: 8 } } },
  { id: 'big-jaw', name: '大あご', recipe: { format: FORMAT, jaw: { size: 1.7, long: 1.25, wide: 1.1, open: 8 } } },
  { id: 'six-arms', name: '六本腕', recipe: { format: FORMAT, arms: { pairs: 3 } } },
  { id: 'long-limbs', name: '長い手足', recipe: { format: FORMAT, upperArm: { length: 1.6 }, forearm: { length: 1.7 }, thigh: { length: 1.4 }, shank: { length: 1.5 }, hand: { size: 1.3 }, fingers: { length: 1.6 } } },
  { id: 'deer-neck', name: 'シカの頭と長い首', recipe: { format: FORMAT, head: { kind: 'deer' }, horns: { kind: 'antlers' }, cervical: { count: 12 }, feet: { kind: 'hoof' } } },
  { id: 'gorilla-horns', name: 'ゴリラの頭と巻き角', recipe: { format: FORMAT, head: { kind: 'gorilla' }, horns: { kind: 'curled' }, hands: { kind: 'claws' }, clavicle: { length: 1.4 }, upperArm: { length: 1.2, thick: 1.4 }, forearm: { length: 1.3, thick: 1.4 } } },
  { id: 'mammoth-tail', name: 'マンモスの頭としっぽ', recipe: { format: FORMAT, head: { kind: 'mammoth' }, tail: { length: 1.6, thick: 1.4 }, ribs: { width: 1.2 } } }
]

/** 'Surprise me': the seed gives the same body again. 2 to 4 places change a lot, the rest stays standard. */
export function randomRecipe(seed) {
  let a = (seed >>> 0) + 0x6d2b79f5
  const rnd = () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const two = x => Math.round(x * 100) / 100, pick = (lo, hi) => two(lo + (hi - lo) * rnd()), int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1))
  const either = (a, b) => rnd() < .5 ? a() : b()
  const pool = [
    r => { r.head = { size: either(() => pick(1.6, 3), () => pick(.55, .75)) } },
    r => { r.head = { ...r.head, tall: pick(1.3, 2), wide: pick(.8, 1.4), deep: pick(.8, 1.4) } },
    r => { r.jaw = { size: pick(1.3, 2), long: pick(.8, 1.6), wide: pick(.8, 1.3), open: int(0, 25) } },
    r => { r.cervical = { count: either(() => int(11, 24), () => int(2, 4)), length: pick(.9, 1.4) } },
    r => { r.clavicle = { length: either(() => pick(1.5, 2.5), () => pick(.5, .7)) } },
    r => { r.ribs = { ...r.ribs, pairs: either(() => int(16, 24), () => int(3, 7)), mode: rnd() < .7 ? 'long' : 'pack' } },
    r => { r.ribs = { ...r.ribs, width: pick(1.2, 1.7), depth: pick(1.1, 1.5) } },
    r => { r.lumbar = { count: either(() => int(8, 12), () => int(2, 3)), length: pick(.8, 1.3) } },
    r => { const k = { length: either(() => pick(1.4, 2.2), () => pick(.6, .75)) }; r.upperArm = { ...r.upperArm, ...k }; r.forearm = { ...r.forearm, ...k } },
    r => { const k = { length: either(() => pick(1.3, 1.8), () => pick(.6, .75)) }; r.thigh = { ...r.thigh, ...k }; r.shank = { ...r.shank, ...k } },
    r => { const g = pick(1.4, 2); for (const p of ['upperArm', 'forearm']) r[p] = { ...r[p], thick: g } },
    r => { r.hand = { size: pick(1.5, 2.5) }; r.fingers = { length: pick(.8, 2) } },
    r => { r.foot = { size: pick(1.5, 2.3) } },
    r => { r.pelvis = { width: either(() => pick(1.3, 1.7), () => pick(.65, .8)) } }
  ]
  const out = { format: FORMAT }, n = int(2, 4), left = [...pool]
  for (let i = 0; i < n; i++) left.splice(int(0, left.length - 1), 1)[0](out)
  randomEyes(out, rnd)
  // Arms and fingers came later: only seeds from 10000 up draw them, so a seed already shown keeps its body.
  if (seed >= 10000) {
    if (rnd() < .3) out.arms = { pairs: int(2, 3) }
    if (rnd() < .3) out.fingers = { ...out.fingers, count: either(() => int(6, 8), () => int(2, 4)) }
  }
  // Animal parts came after that: only seeds from 100000 up draw them.
  if (seed >= 100000) {
    if (rnd() < .6) {
      out.head = { ...out.head, kind: HEADS[int(1, HEADS.length - 1)] }
      // an animal head is large already
      if (out.head.size > 1.4) out.head.size = pick(1, 1.4)
    }
    if (rnd() < .35) out.horns = { kind: HORNS[int(1, 3)], size: pick(.8, 1.6), spread: pick(.8, 1.4) }
    if (rnd() < .4) out.tail = { length: pick(.6, 2.6), thick: pick(.8, 1.6) }
    if (rnd() < .25) out.hands = { kind: 'claws' }
    if (rnd() < .25) out.feet = { kind: rnd() < .5 ? 'claws' : 'hoof' }
  }
  return out
}

// ---------------------------------------------------------------- small maths
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])
const unit = a => mul(a, 1 / (len(a) || 1)), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
/** Integral of smooth(.,a,b) from far below up to x. */
const ramp = (x, a, b) => { if (x <= a) return 0; if (x >= b) return (b - a) / 2 + (x - b); const t = (x - a) / (b - a); return (b - a) * (t * t * t - t * t * t * t / 2) }
/** Turn about the x axis. */
const tip = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c] }
const mirrorX = p => [-p[0], p[1], p[2]]
/** Piecewise linear through sorted nodes [x, ...values]; flat outside. */
function along(nodes, x) {
  if (x <= nodes[0][0]) return nodes[0]
  for (let i = 1; i < nodes.length; i++) if (x <= nodes[i][0]) { const a = nodes[i - 1], b = nodes[i], t = (x - a[0]) / (b[0] - a[0] || 1), o = new Array(a.length); for (let k = 0; k < a.length; k++) o[k] = a[k] + (b[k] - a[k]) * t; return o }
  return nodes.at(-1)
}

// ---------------------------------------------------------------- reading the files
const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer }
function unpack(o) {
  const q = new Uint16Array(bytes(o.p)), P = new Float64Array(q.length)
  for (let i = 0; i < q.length; i++) P[i] = o.lo[i % 3] + q[i] / 65535 * o.size[i % 3]
  const F = o.count < 65536 ? new Uint16Array(bytes(o.f)) : new Uint32Array(bytes(o.f))
  return { n: q.length / 3, P, J: new Uint8Array(bytes(o.j)), W: new Uint8Array(bytes(o.w)), F }
}
const HELPERS = ['midarm.', 'midleg.', 'bladebone.', 'collarbone.', 'armbone.', 'ulnabone.', 'radiusbone.', 'thighbone.', 'kneecap.']
const FOOT = ['heel', 'nav', 'cub', 'ray1', 'ray2', 'ray3', 'ray4', 'ray5', 'tip1', 'tip2', 'tip3', 'tip4', 'tip5']
/** Bone names in the order in which Body numbers them. */
export function boneNames(data, spineNames, rig) {
  const out = data.bones.map(b => b.name)
  for (const s of 'LR') for (const n of HELPERS) out.push(n + s)
  for (const n of spineNames) if (n !== 'skull') out.push('v.' + n)
  if (rig.foot) for (const s of 'LR') for (const n of FOOT) out.push(n + '.' + s)
  return out
}
function welded(P) {
  const seen = new Map(), id = new Int32Array(P.length / 3)
  for (let i = 0; i < id.length; i++) { const k = Math.round(P[i * 3] * 2e4) + ',' + Math.round(P[i * 3 + 1] * 2e4) + ',' + Math.round(P[i * 3 + 2] * 2e4); if (!seen.has(k)) seen.set(k, seen.size); id[i] = seen.get(k) }
  return { id, n: seen.size }
}
function normals(P, F) {
  const { id, n } = welded(P), sum = new Float64Array(n * 3), out = new Float64Array(P.length)
  for (let i = 0; i < F.length; i += 3) {
    const [a, b, c] = [F[i], F[i + 1], F[i + 2]].map(k => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]), u = sub(b, a), v = sub(c, a)
    const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    for (const k of [F[i], F[i + 1], F[i + 2]]) for (let d = 0; d < 3; d++) sum[id[k] * 3 + d] += m[d]
  }
  for (let i = 0; i < id.length; i++) { const v = unit([sum[id[i] * 3], sum[id[i] * 3 + 1], sum[id[i] * 3 + 2]]); out.set(v, i * 3) }
  return out
}

const LUMBARS = ['L5', 'L4', 'L3', 'L2', 'L1'], THORAX = ['T12', 'T11', 'T10', 'T9', 'T8', 'T7', 'T6', 'T5', 'T4', 'T3', 'T2', 'T1'], CERV = ['C7', 'C6', 'C5', 'C4', 'C3'] // all from below
const OLD = [...LUMBARS, ...THORAX, ...CERV, 'C2', 'C1', 'skull']

const cache = new WeakMap()
/** Sorts the standard skeleton into its separate pieces (vertebra, rib, tooth, ...). Done once per file. */
function study(data, bones, rig) {
  let got = cache.get(bones); if (got) return got
  const B = unpack(bones), names = boneNames(data, Object.keys(rig.spine), rig), { id, n } = welded(B.P)
  const up = new Int32Array(n).map((_, i) => i), find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a }
  for (let i = 0; i < B.F.length; i += 3) { const a = find(id[B.F[i]]); up[find(id[B.F[i + 1]])] = a; up[find(id[B.F[i + 2]])] = find(a) }
  const groups = new Map()
  for (let i = 0; i < B.n; i++) { const k = find(id[i]); (groups.get(k) ?? groups.set(k, { v: [], f: [] }).get(k)).v.push(i) }
  for (let i = 0; i < B.F.length; i += 3) groups.get(find(id[B.F[i]])).f.push(B.F[i], B.F[i + 1], B.F[i + 2])
  const pieces = [...groups.values()]
  const P = i => [B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]]
  for (const p of pieces) {
    const w = {}, lo = [9, 9, 9], hi = [-9, -9, -9], mid = [0, 0, 0]
    for (const i of p.v) { for (let k = 0; k < 4; k++) if (B.W[i * 4 + k]) w[names[B.J[i * 4 + k]]] = (w[names[B.J[i * 4 + k]]] ?? 0) + B.W[i * 4 + k]; for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], B.P[i * 3 + c]); hi[c] = Math.max(hi[c], B.P[i * 3 + c]); mid[c] += B.P[i * 3 + c] / p.v.length } }
    Object.assign(p, { lo, hi, mid, has: Object.keys(w), own: Object.entries(w).sort((a, b) => b[1] - a[1])[0][0] })
    p.side = /\.[LR]$/.test(p.own) ? p.own.at(-1) : p.mid[0] < 0 ? 'R' : 'L'
  }
  // ribs: twelve pairs, numbered from above
  const ribs = pieces.filter(p => /^(v\.T|spine01)/.test(p.own) && p.v.length > 250 && Math.abs(p.mid[0]) > .02 && p.hi[0] - p.lo[0] > .04)
  if (ribs.length !== 24) throw Error('expected 24 ribs, found ' + ribs.length)
  for (const s of 'LR') ribs.filter(p => p.side === s).sort((a, b) => b.hi[1] - a.hi[1]).forEach((p, i) => { p.kind = 'rib'; p.rib = i + 1; p.level = 'T' + (i + 1) })
  const head = pieces.filter(p => p.own === 'head').sort((a, b) => b.v.length - a.v.length)
  const skull = head[0], jaw = head[1]; skull.kind = 'skull'; jaw.kind = 'jaw'
  const teeth = head.slice(2), bite = teeth.reduce((a, p) => a + p.mid[1], 0) / teeth.length
  for (const p of teeth) p.kind = p.mid[1] < bite ? 'lowtooth' : 'uptooth'
  for (const p of pieces) if (!p.kind) {
    const v = /^v\.(.*)$/.exec(p.own)
    if (v) {
      // the small pieces between two vertebrae (joint processes, discs) belong to the upper one
      const levels = p.has.filter(x => x.startsWith('v.')).map(x => x.slice(2))
      p.level = levels.sort((a, b) => OLD.indexOf(b) - OLD.indexOf(a))[0]; p.kind = p.v.length < 200 ? 'facet' : 'vertebra'
    } else if (p.own === 'spine01') p.kind = 'sternum'
    else if (p.own === 'root') p.kind = 'pelvis'
    else p.kind = p.own.replace(/\.[LR]$/, '').replace(/^(finger)(\d)-(\d)$/, 'finger')
  }
  // tibia and fibula share a bone name; so do nothing else
  for (const s of 'LR') pieces.filter(p => p.kind === 'lowerleg01' && p.side === s).sort((a, b) => b.v.length - a.v.length).forEach((p, i) => { p.kind = i ? 'fibula' : 'tibia' })
  got = { B, names, pieces, bite, nrm: normals(B.P, B.F), ribs }
  got.contact = {}
  for (const s of 'LR') for (const [name, a, b] of [['wrist', ['radiusbone'], ['wrist']], ['ankle', ['tibia'], ['foot']]]) {
    const pts = kinds => pieces.filter(p => kinds.includes(p.kind) && p.side === s).flatMap(p => p.v)
    let best = 9; for (const i of pts(a)) for (const j of pts(b)) { const x = P(i), y = P(j), d = len(sub(x, y)); if (d < best) { best = d; got.contact[name + s] = mul(add(x, y), .5) } }
  }
  // rib head = the point where the rib lies closest to its vertebra (the middle of the touching points, where there are several)
  for (const r of ribs) {
    const body = pieces.filter(p => p.kind === 'vertebra' && p.level === r.level).flatMap(p => p.v), d = r.v.map(i => Math.min(...body.map(j => len(sub(P(i), P(j))))))
    const low = Math.min(...d), touching = r.v.filter((i, k) => d[k] <= low + .0002), mid = touching.reduce((a, i) => add(a, mul(P(i), 1 / touching.length)), [0, 0, 0])
    r.headIndex = touching.reduce((a, i) => len(sub(P(i), mid)) < len(sub(P(a), mid)) ? i : a, touching[0]); r.headAt = P(r.headIndex)
  }
  // the two condyles of the jaw: highest points of its back half, one per side
  const zs = jaw.v.map(i => B.P[i * 3 + 2]), zmid = (Math.min(...zs) + Math.max(...zs)) / 2
  got.condyle = Object.fromEntries([...'LR'].map(s => {
    const side = jaw.v.filter(i => B.P[i * 3] * (s === 'L' ? 1 : -1) > .02 && B.P[i * 3 + 2] < zmid), top = Math.max(...side.map(i => B.P[i * 3 + 1])), v = side.filter(i => B.P[i * 3 + 1] > top - .006)
    return [s, { v, at: v.reduce((a, i) => add(a, mul(P(i), 1 / v.length)), [0, 0, 0]) }]
  }))
  // size of each vertebra and rib, for blending the shape of copies with their neighbours
  got.width = {}; for (const p of pieces) if (p.kind === 'vertebra') got.width[p.level] = p.hi[0] - p.lo[0]
  got.ribWidth = {}; for (const p of ribs) got.ribWidth[p.rib] = Math.max(got.ribWidth[p.rib] ?? 0, Math.max(Math.abs(p.lo[0]), Math.abs(p.hi[0])))
  cache.set(bones, got); return got
}

// ---------------------------------------------------------------- the spine
/** New vertebrae of one region, from below: each takes its shape from one old vertebra. */
function region(old, count) {
  const K = old.length, out = []
  if (count <= K) for (let j = 0; j < count; j++) out.push({ src: old[K - count + j], s: K - count + j })
  else for (let j = 0; j < count; j++) { const s = j * (K - 1) / (count - 1); out.push({ src: old[Math.round(s)], s }) }
  const n = {}; for (const v of out) { n[v.src] = (n[v.src] ?? -1) + 1; v.name = n[v.src] ? v.src + '.' + n[v.src] : v.src }
  return out
}
/** Size of a copy between its neighbours, as a factor of the vertebra it is made from. */
function blend(old, s, src, size) {
  const i = old.indexOf(src), f = s - i, other = old[i + Math.sign(f)]
  return other && size[other] ? lerp(1, size[other] / size[src], Math.abs(f)) : 1
}

function column(P, q, st, stretch = 1) {
  const lum = region(LUMBARS, q.lumbar.count), pairs = Math.max(12, q.ribs.pairs), tho = region(THORAX, pairs)
  const low = region(CERV, Math.max(0, q.cervical.count - 2)), top = ['C2', 'C1'].slice(2 - Math.min(2, q.cervical.count)).map(n => ({ src: n, name: n }))
  const rise = n => sub(P[OLD[OLD.indexOf(n) + 1]], P[n]), pack = q.ribs.mode === 'pack' && pairs > 12
  const height = list => list.reduce((a, v) => a + len(rise(v)), 0)
  const squeeze = pack ? height(THORAX) / height(tho.map(v => v.src)) : 1
  // the curve of each region, as tilt along its height, so that a longer or shorter part keeps the same gentle curve
  const curve = (old, list, factor) => {
    const all = height(old); let at = 0
    const nodes = old.map(n => { const r = rise(n), l = len(r), node = [(at + l / 2) / all, Math.atan2(r[2], r[1])]; at += l; return node })
    const total = list.reduce((a, v) => a + len(rise(v.src)), 0); at = 0
    const plain = list.length === old.length && list.every((v, i) => v.src === old[i])
    for (const v of list) {
      const r = rise(v.src), l = len(r); v.h = factor; v.angle = plain ? 0 : along(nodes, (at + l / 2) / total)[1] - Math.atan2(r[2], r[1]); at += l
      v.up = tip(mul(r, factor), v.angle)
    }
  }
  curve(LUMBARS, lum, q.lumbar.length); curve(THORAX, tho, squeeze * room(q.arms.pairs))
  if (low.length) curve(CERV, low, q.cervical.length * stretch)
  // stretch: see make(). It goes into C3..C7, or into C2 and C1 where there is nothing else
  for (const v of top) { v.h = low.length ? 1 : stretch; v.angle = 0; v.up = mul(rise(v.src), v.h) }
  const all = [...lum, ...tho, ...low, ...top], thickOf = v => v.src[0] === 'L' ? q.thick.lumbar : v.src[0] === 'T' ? q.thick.thoracic : v.src === 'C1' || v.src === 'C2' ? q.thick.cervical * q.thick.skullBase : q.thick.cervical
  let base = P.L5
  for (const v of all) {
    v.base = base; base = add(base, v.up)
    const old = v.src[0] === 'L' ? LUMBARS : v.src[0] === 'T' ? THORAX : CERV
    v.size = v.s === undefined ? 1 : blend(old, v.s, v.src, st.width); v.thick = thickOf(v)
  }
  const spine = {}; for (const v of all) spine[v.name] = v.base; spine.skull = base
  // old level -> new: every old stretch is shared by the vertebrae made from it, so the soft parts follow the same curve
  const nodes = [], regionOf = n => n[0] === 'L' ? 'trunk' : n[0] === 'T' ? 'trunk' : 'neck'
  for (let i = 0; i < OLD.length - 1; i++) {
    const n = OLD[i], mine = all.filter(v => v.src === n), r = rise(n)
    if (!mine.length) { const next = all.find(v => OLD.indexOf(v.src) > i); nodes.push({ old: P[n], now: next ? next.base : base, angle: 0, region: regionOf(n), n }) }
    else mine.forEach((v, k) => nodes.push({ old: add(P[n], mul(r, k / mine.length)), now: v.base, angle: v.angle, region: regionOf(n), n }))
  }
  nodes.push({ old: P.skull, now: base, angle: 0, region: 'neck', n: 'skull' })
  return { all, spine, nodes, lum, tho, low, top, pairs, rise }
}

/** The movement tables of pose.js (spine.js) for this count of vertebrae. */
function tables(col) {
  const std = { TRUNK_BONES: spineStd.TRUNK_BONES, NECK_BONES: spineStd.NECK_BONES, TRUNK: spineStd.TRUNK, NECK: spineStd.NECK }
  const trunk = [...col.lum, ...col.tho], neck = [...col.low, ...col.top]
  // share of a bend: an old vertebra's part is split among its copies, the part of a removed one goes to those that stay
  const share = (row, oldNames, list, regions) => {
    const out = new Array(list.length).fill(0)
    for (const reg of regions) {
      const mine = list.map((v, i) => [v, i]).filter(([v]) => reg.includes(v.src))
      let kept = 0, all = 0
      for (const n of reg) { const x = row[oldNames.indexOf(n)]; all += x; if (mine.some(([v]) => v.src === n)) kept += x }
      for (const [v, i] of mine) out[i] = row[oldNames.indexOf(v.src)] / mine.filter(([w]) => w.src === v.src).length * all / kept
    }
    return out
  }
  const table = (old, oldNames, list, regions) => Object.fromEntries(Object.entries(old).map(([k, row]) => [k, { known: row.known, by: share(row.by, oldNames, list, regions) }]))
  const skull = { src: 'skull', name: 'skull' }
  const neckRegions = col.low.length ? [[...CERV], ['C2'], ['C1'], ['skull']] : col.top.length > 1 ? [[...CERV, 'C2'], ['C1'], ['skull']] : [[...CERV, 'C2', 'C1'], ['skull']]
  const t = {
    TRUNK_BONES: trunk.map(v => v.name), NECK_BONES: [...neck.map(v => v.name), 'skull'],
    TRUNK: table(std.TRUNK, std.TRUNK_BONES, trunk, [LUMBARS, THORAX]),
    NECK: table(std.NECK, std.NECK_BONES, [...neck, skull], neckRegions)
  }
  t.LUMBAR = col.lum.length - 1
  t.LOWER_NECK = Math.max(0, t.NECK_BONES.indexOf('C2'))
  const have = n => trunk.some(v => v.name === n) || neck.some(v => v.name === n)
  const lowNeck = col.low.map(v => v.name), pickLow = f => lowNeck.length ? lowNeck[Math.round(f * (lowNeck.length - 1))] : neck[0].name
  const lumbarAt = n => col.lum.find(v => v.src === n)?.name ?? col.lum[0].name
  t.FOLLOW = { spine05: null, spine04: lumbarAt('L4'), spine03: lumbarAt('L2'), spine02: 'T10', neck01: pickLow(0), neck02: pickLow(.5), neck03: pickLow(1) }
  t.LIFT = ['T11', 'T10', 'T9', 'T8', 'T7'].filter(have)
  t.BOW = lowNeck.slice(1).reverse()
  return t
}

// ---------------------------------------------------------------- make
export function make(data, bones, rig, recipe, { skin = true, seed = 0, species } = {}) { // skin false: bones only, for a quick picture
  const q = parseRecipe(recipe)
  // A big head or jaw would sink into the chest: the neck grows until the head is clear of it.
  let neck = { stretch: 1, lift: 0, short: 0, levels: [] }
  if (headChanged(q)) {
    const probe = build(data, bones, rig, q, { skin: false, probe: true, species })
    if (probe.need > 0) {
      const most = Math.max(1, 4 / (probe.low ? q.cervical.length : 1)), want = 1 + probe.need / probe.rise, stretch = Math.min(most, want)
      neck = { stretch, lift: (stretch - 1) * probe.rise, short: (want - stretch) * probe.rise, levels: probe.levels }
    }
  }
  return build(data, bones, rig, q, { skin, neck, seed, species })
}
const headChanged = q => q.head.kind !== 'human' || Object.entries(q.head).some(([, v]) => v > 1) || q.jaw.size > 1 || q.jaw.long > 1 || q.jaw.wide > 1 || q.jaw.open > 0 || q.thick.skullBase > 1

/** How far the head must rise so that no part of it hangs below the collar bones. Seen from the front, a chin lower than
 *  that covers the chest even when it hangs well in front of it, so only the height counts. The standard chin is 7 cm above. */
function clearance(made, P) {
  let chest = -Infinity, chin = Infinity, front = -Infinity
  for (const m of made) if (m.kind === 'collarbone' || m.kind === 'sternum') for (let i = m.start; i < m.start + m.count; i++) {
    if (m.kind === 'collarbone') chest = Math.max(chest, P[i * 3 + 1])
    front = Math.max(front, P[i * 3 + 2])
  }
  for (const m of made) if (/^(skull|jaw|lowtooth|uptooth)$/.test(m.kind)) for (let i = m.start; i < m.start + m.count; i++) {
    // of an animal head (long snout, tusks) what reaches well past the front of the chest may hang lower
    const past = m.animal && (P[i * 3 + 2] > front + .03 || Math.abs(P[i * 3]) > .2)
    chin = Math.min(chin, P[i * 3 + 1] + (past ? .09 : 0))
  }
  return chest + .012 - chin
}

function build(data, bones, rig, q, { skin = true, probe = false, neck, seed = 0, species }) {
  const st = study(data, bones, rig), { B, pieces, condyle } = st, P = rig.spine
  const col = column(P, q, st, neck?.stretch)
  const boneHead = {}; for (const b of data.bones) boneHead[b.name] = b.head

  // where the standard spine lies at a given height; vertebrae are stretched and thickened about this line, so neighbours stay in step
  const oldLine = OLD.map(n => [P[n][1], P[n][2]])
  const lineZ = y => along(oldLine, y)[1]
  const vertebra = (p, src, w, h) => { const at = P[src], z = lineZ(p[1]); return [p[0] * w, (p[1] - at[1]) * h, (p[2] - z) * w + (z - at[2]) * h] }

  // ---- head
  const eyes = data.parts.find(p => p.name === 'eyes')
  const eyeLo = eyes ? eyes.lo : [0, P.skull[1] + .034, P.skull[2] + .1], eyeH = eyes ? eyes.size[1] : .028
  const yf = eyeLo[1] + eyeH * .4, yc = eyeLo[1] + eyeH + .025, zb = eyeLo[2] - .055, zf = eyeLo[2] - .012
  const po = P.skull, pn = col.spine.skull, h = q.head, ky = 1 + (h.tall - 1) * .25, kz = 1 + (h.deep - 1) * .25, kx = 1 + (h.wide - 1) * .5
  const skullBase = p => { if (q.thick.skullBase === 1) return p; const w = 1 - smooth(len(sub(p, po)), .022, .045), k = 1 + (q.thick.skullBase - 1) * w; return [po[0] + (p[0] - po[0]) * k, p[1], po[2] + (p[2] - po[2]) * k] }
  const alien = species === 'alien' && h.kind === 'human'
  const eyeY = eyeLo[1] + eyeH / 2, eyeZ = eyeLo[2] + (eyes?.size[2] ?? .027) - .0135
  const hinge = mul(add(condyle.L.at, condyle.R.at), .5)
  // where the skull sits on the atlas it keeps its size, or a big skull would sit beside the neck instead of on it
  const headMap = p => {
    const r = sub(p, po), w = smooth(len(r), .012, .05), d = [
      h.size * r[0] * lerp(kx, h.wide, smooth(p[1], yf, yc)),
      h.size * (ky * r[1] + (h.tall - ky) * (ramp(p[1], yf, yc) - ramp(po[1], yf, yc))),
      h.size * (h.deep * r[2] + (kz - h.deep) * (ramp(p[2], zb, zf) - ramp(po[2], zb, zf)))]
    if (alien) {
      // Use the original eye line for both the skull and the hide. Keep the
      // socket centres and the 8 mm neighbourhood sampled by eyeLayout intact.
      const x = Math.abs(p[0]), y = p[1] - eyeY, z = p[2] - eyeZ
      const dome = smooth(y, .009, .076), back = smooth(z, -.025, -.105)
      // Leave both ends of the jaw's axis and the intervening line in place.
      const free = smooth(Math.hypot(p[1] - hinge[1], p[2] - hinge[2]), .006, .040)
      const rear = back * smooth(y, -.037, .047) * free
      const chin = smooth(y, -.010, -.096) * smooth(z, -.112, -.033) * free
      const temple = smooth(x, .047, .096) * smooth(y, .04, -.005) * smooth(y, -.086, -.046) * free
      d[0] *= 1 + .235 * dome + .073 * rear - .26 * chin - .17 * temple
      d[1] += h.size * (.042 * smooth(y, .009, .093) + .011 * rear)
      d[2] -= h.size * (.042 * rear + .015 * dome)
      // Compress just the protruding bridge and tip, fading above the lips.
      const nose = smooth(x, .023, .009) * smooth(y, .006, -.024) * smooth(y, -.064, -.041)
      d[2] -= h.size * .77 * nose * ramp(z, .001, .017)
    }
    return add(pn, d.map((x, c) => Math.abs(x) > Math.abs(r[c]) ? lerp(r[c], x, w) : x))
  }
  const animal = animalHead(data, q, pn, species)
  const skinHead = animal ? p => add(pn, sub(p, po)) : headMap
  // ---- jaw: a change in the standard space that leaves both condyles where they are, then the same map as the skull
  const j = q.jaw, c = hinge, yb = st.bite, jawPlain = j.size === 1 && j.long === 1 && j.wide === 1
  // A big jaw grows mostly at chin and lower border; the tooth arch grows less, so that the two rows still belong to one face.
  const teethW = j.size ** .2 * j.wide, lowW = j.size ** .55 * j.wide, teethZ = j.size ** .25 * j.long, lowZ = j.size ** .6 * j.long
  const jawLocal = p => {
    if (jawPlain) return p
    const t = smooth(Math.hypot(p[1] - c[1], p[2] - c[2]), .022, .075), a = yb - .012, b = yb, low = smooth(yb - p[1], .008, .034)
    // below the bite the jaw grows downwards, the crowns stay where they meet the upper teeth
    const under = y => (b - y) - (ramp(b, a, b) - ramp(y, a, b))
    return [p[0] * (1 + (lerp(teethW, lowW, low) - 1) * t), p[1] - (j.size - 1) * Math.max(0, under(Math.min(p[1], b))), c[2] + (p[2] - c[2]) * (1 + (lerp(teethZ, lowZ, low) - 1) * t)]
  }
  const axis = headMap(c), open = j.open * Math.PI / 180
  const jawMap = p => { const x = headMap(jawLocal(p)); return open ? add(axis, tip(sub(x, axis), open)) : x }

  // ---- trunk and neck soft parts
  const chestW = y => lerp(1, q.ribs.width, smooth(y, P.L2[1], P.T9[1]) * (1 - .65 * smooth(y, P.T5[1], P.C7[1])) * (1 - smooth(y, P.C7[1], P.C5[1])))
  const chestD = y => lerp(1, q.ribs.depth, smooth(y, P.L2[1], P.T9[1]) * (1 - smooth(y, P.T2[1], P.C6[1])))
  const hipW = y => lerp(q.pelvis.width, 1, smooth(y, P.L5[1], P.L2[1]))
  const nodes = col.nodes.map(n => [n.old[1], n.now[0] - n.old[0], n.now[1] - n.old[1], n.now[2] - n.old[2], n.angle, n.old[2]])
  const below = [P.L5[1] - .02, 0, 0, 0, 0, P.L5[2]]
  nodes.unshift(below)
  const trunkMap = (p, soft) => {
    // ribs run down towards the front, so the front of the chest belongs to a higher vertebra than its own height says
    const y = p[1], lean = .5 * Math.max(0, p[2] - along(nodes, y)[5]) * smooth(y, P.T12[1] - .03, P.T9[1]) * (1 - smooth(y, P.C7[1] - .02, P.C5[1]))
    const n = along(nodes, y + lean), at = [0, clamp(y, nodes[0][0], po[1]), along(nodes, y)[5] - .025] // depth grows from the line of the rib heads
    const neckness = smooth(y, P.T2[1], P.C6[1]) * (1 - smooth(y, po[1], po[1] + .03))
    const girth = soft ? lerp(y > P.L5[1] - .08 ? q.skin.trunk : 1, q.skin.neck, neckness) : 1
    const d = sub(p, at), r = tip([d[0] * hipW(y) * chestW(y) * girth, d[1], d[2] * chestD(y) * girth], n[4])
    return [at[0] + r[0] + n[1], at[1] + r[1] + n[2], at[2] + r[2] + n[3]]
  }

  // ---- ribs
  const ribPlan = []
  for (const v of col.tho) { const k = +v.src.slice(1); if (k <= q.ribs.pairs) ribPlan.push({ v, k }) }
  // with more than twelve pairs every thoracic vertebra carries one
  const widths = new Map(), widthOf = v => widths.get(v) ?? widths.set(v, wideAt(v)).get(v), wideAt = v => blend(THORAX, v.s ?? THORAX.indexOf(v.src), v.src, Object.fromEntries(THORAX.map(n => [n, st.ribWidth[+n.slice(1)]])))
  const taper = k => [.35, .6, .85][k - 1] ?? 1
  const ribMap = (p, piece, v) => {
    const at = piece.headAt, w = lerp(1, q.ribs.width, taper(piece.rib)) * widthOf(v), d = q.ribs.depth
    const out = Math.abs(p[0]) - Math.abs(at[0]), x = Math.sign(p[0]) * (Math.abs(at[0]) + (out > 0 ? out * w : out))
    const free = smooth(len(sub(p, at)), .016, .05)
    // a thicker or squeezed vertebra takes the rib's end with it
    const end = sub(at, P[v.src]), carried = sub(vertebra(at, v.src, q.thick.thoracic, v.h), end)
    const x0 = [p[0] + (x - p[0]) * free, p[1], p[2] + (p[2] - at[2]) * (d - 1) * free]
    return add(v.base, tip(add(sub(x0, P[v.src]), carried), v.angle))
  }
  // the breast bone follows the front ends of the ribs that reach it
  const fronts = []
  for (let k = 7; k >= 1; k--) {
    const mine = ribPlan.filter(r => r.k === k), piece = st.ribs.find(r => r.rib === k && r.side === 'L')
    if (!mine.length) continue
    let front = null; for (const i of piece.v) { const x = [B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]]; if (!front || x[2] > front[2]) front = x }
    const now = mine.reduce((a, r) => add(a, mul(sub(ribMap(front, piece, r.v), front), 1 / mine.length)), [0, 0, 0])
    fronts.push([front[1], now[0], now[1], now[2]])
  }
  fronts.sort((a, b) => a[0] - b[0])
  const sternumMap = p => {
    if (!fronts.length) return trunkMap(p)
    const n = along(fronts, p[1]) // the shift of a front end already holds the change of depth
    return [p[0] * lerp(1, q.ribs.width, .5), p[1] + n[2], p[2] + n[3]]
  }

  // ---- arms and legs, per side (left coordinates are the standard's, the right side is its mirror image)
  // the joint ends of a long bone thicken less than its shaft, and do not get thinner at all
  const ends = (t, g) => g > 1 ? .3 + .7 * smooth(t, .02, .22) * smooth(1 - t, .02, .22) : smooth(t, .14, .34) * smooth(1 - t, .14, .34)
  const segment = (a, b, a2, f) => {
    const d = sub(b, a), L = len(d), u = unit(d), e = .12 * L, k = Math.max(1, Math.sqrt(f)), mid = (f * L - 2 * e * k) / (L - 2 * e)
    const stretch = s => f === 1 ? s : s < e ? s * k : s < L - e ? e * k + (s - e) * mid : f * L - (L - s) * k
    return (p, g = 1) => { const r = sub(p, a), s = dot(r, u), side = sub(r, mul(u, s)); return add(a2, add(mul(u, stretch(s)), mul(side, g))) }
  }
  const scaled = (a, a2, f) => p => add(a2, mul(sub(p, a), f))
  const sides = {}
  for (const s of 'LR') {
    const k = s === 'L' ? 1 : -1, H = n => boneHead[n + '.' + s], own = p => k > 0 ? p : mirrorX(p)
    const S = H('upperarm01'), E = H('lowerarm01'), W = H('wrist'), socket = own(rig.socket)
    const [c0, c1] = rig.collar.map(own), c0n = sternumMap(c0), cl = q.clavicle.length[s], d = sub(c1, c0)
    const shift = add(sub(c0n, c0), mul(d, cl - 1))
    const clav = p => { const t = clamp(dot(sub(p, c0), d) / dot(d, d), 0, 1); return add(p, add(sub(c0n, c0), mul(d, t * (cl - 1)))) }
    const gU = q.upperArm.thick[s], gF = q.forearm.thick[s], lu = q.upperArm.length[s], lf = q.forearm.length[s]
    // the head of the humerus stays in the socket of the shifted blade
    const headOff = segment(S, E, [0, 0, 0], lu)(socket), S2 = sub(add(socket, shift), headOff)
    const upper = segment(S, E, S2, lu), E2 = upper(E), fore = segment(E, W, E2, lf), wristAt = st.contact['wrist' + s], W2 = fore(W), hand = scaled(wristAt, fore(wristAt), q.hand.size)
    // a longer finger grows in the shafts; the narrow joint spaces stay as they are
    const chain = f => {
      const root = H(`finger${f}-1`), u = unit(sub(H(`finger${f}-3`), root)), fl = q.fingers.length
      const extent = k => { const t = pieces.filter(p => p.own === `finger${f}-${k}.${s}`).flatMap(p => p.v).map(i => dot(sub([B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]], root), u)); return [Math.min(...t), Math.max(...t)] }
      const bones = [1, 2, 3].map(extent), end = bones[2][1], keep = [1, 2].map(k => { const c = (bones[k - 1][1] + bones[k][0]) / 2, w = Math.max(.0022, Math.abs(bones[k][0] - bones[k - 1][1]) / 2 + .0008); return [c - w, c + w] })
      keep.unshift([0, Math.max(0, bones[0][0] + .0075)]) // the knuckle joint itself (the base of a finger bone)
      const held = keep.reduce((n, [a, b]) => n + b - a, 0), rate = fl > 1 ? (fl * end - held) / (end - held) : fl
      const stretch = t => { let out = 0, at = 0; for (const [a, b] of fl > 1 ? keep : []) { if (t <= a) break; out += (a - at) * rate + Math.min(t, b) - a; at = Math.min(t, b); if (t <= b) return out } return out + (t - at) * rate }
      return p => { const t = dot(sub(p, root), u); return hand(add(p, mul(u, t > 0 ? stretch(t) - t : 0))) }
    }
    const fingers = [1, 2, 3, 4, 5].map(chain)
    // another count of fingers: where each one (and its palm bone) starts now
    const plan = q.fingers.count === 5 ? null : handPlan(data, q.fingers.count, s), size = q.hand.size
    const finger = (f, p) => f.reach ? thumbPoint({ from: hand(f.from), knuckle: hand(f.knuckle), reach: sub(hand(add(f.from, f.reach)), hand(f.from)) }, fingers[0](p))
      : add(hand(f.knuckle), turned(f, sub(fingers[f.src - 1](p), hand(f.from))))
    const palm = p => hand(p)
    const hip = H('upperleg01'), knee = H('lowerleg01'), ankle = H('foot'), hip2 = [hip[0] * q.pelvis.width, hip[1], hip[2]]
    const thigh = segment(hip, knee, hip2, q.thigh.length[s]), knee2 = thigh(knee)
    const shin = segment(knee, ankle, knee2, q.shank.length[s]), ankleAt = st.contact['ankle' + s], foot = scaled(ankleAt, shin(ankleAt), q.foot.size)
    sides[s] = { k, own, shift, clav, upper, fore, hand, fingers, thigh, shin, foot, gU, gF, gT: q.thigh.thick[s], gS: q.shank.thick[s], sU: q.skin.upperArm[s], sF: q.skin.forearm[s], sT: q.skin.thigh[s], sS: q.skin.shank[s], cl, c0, c0n, c1, socket, plan, finger, palm, socketAt: S2, elbowAt: E2, wristAt: hand(wristAt) }
  }

  // under a hoof the foot is drawn narrow, its heel pulled up
  const hoofs = q.feet.kind === 'hoof' && Object.fromEntries([...'LR'].map(s => {
    let floor = 9; for (const p of pieces) if (p.side === s && /^(tip|ray|heel|cub|nav)/.test(p.own)) for (const i of p.v) floor = Math.min(floor, B.P[i * 3 + 1])
    return [s, hoofFoot(st.contact['ankle' + s], floor)]
  }))

  /** Where a point of the rest shape goes when it hangs on bone `name`. */
  const boneMap = (name, p, soft) => {
    const side = /\.([LR])$/.exec(name)?.[1], n = side ? name.slice(0, -2) : name, a = side && sides[side]
    if (n === 'head') return soft ? skinHead(skullBase(p)) : headMap(skullBase(p))
    if (!side) return n === 'spine01' && !soft ? sternumMap(p) : trunkMap(p, soft)
    switch (n) {
      case 'upperarm01': case 'upperarm02': case 'armbone': case 'midarm': return a.upper(p, soft ? a.gU * a.sU : 1)
      case 'lowerarm01': case 'lowerarm02': case 'ulnabone': case 'radiusbone': return a.fore(p, soft ? a.gF * a.sF : 1)
      case 'wrist': return a.hand(p)
      case 'shoulder01': case 'bladebone': return add(p, a.shift)
      case 'clavicle': case 'collarbone': return a.clav(p)
      case 'upperleg01': case 'upperleg02': case 'thighbone': case 'midleg': case 'kneecap': return a.thigh(p, soft ? a.gT * a.sT : 1)
      case 'lowerleg01': case 'lowerleg02': return a.shin(p, soft ? a.gS * a.sS : 1)
      case 'pelvis': return trunkMap(p, soft)
    }
    if (n.startsWith('finger')) return a.fingers[+n[6] - 1](p)
    return a.foot(p) // foot, toes and the parts of the foot
  }

  // ---------------- bones
  const spineNames = Object.keys(col.spine), names = boneNames(data, spineNames, rig)
  const fingerCount = q.fingers.count, pairs = q.arms.pairs, copy = [null]
  if (!probe && fingerCount !== 5) for (const s of 'LR') names.push(...fingerBones(fingerCount, s))
  if (!probe && pairs > 1) {
    const shared = ['L', 'R'].flatMap(s => [...ARM_BONES.map(n => n + '.' + s), ...(fingerCount === 5 ? [] : fingerBones(fingerCount, s))]).map(n => [names.indexOf(n), n])
    for (let pair = 1; pair < pairs; pair++) {
      copy[pair] = {}
      for (const [i, n] of shared) { copy[pair][i] = names.length; names.push(`${n}~${pair}`) }
      for (const s of 'LR') HELPS.forEach((_, h) => names.push(`help${pair}-${h}.${s}`))
    }
  }
  // the tail's bones come last
  let tail = null
  if (!probe && q.tail.length > 0) {
    let root = null // the end of the tail bone
    const end = pieces.filter(p => p.kind === 'pelvis' && Math.abs(p.mid[0]) < .01).sort((a, b) => a.v.length - b.v.length)[0]
    root = trunkMap([0, end.lo[1] + .008, end.lo[2] + .008])
    tail = { ...tailPlan(q, root), first: names.length }
    tail.radius.forEach((_, i) => names.push('tail' + i))
  }
  const ix = Object.fromEntries(names.map((n, i) => [n, i]))
  const OP = [], OJ = [], OW = [], OF = [], source = [], made = []
  const emit = (piece, map, rename, info) => {
    const start = OP.length / 3, v = piece.v, f = piece.f, to = [] // new bone index per old one
    piece.local ??= (() => { const at = new Map(v.map((i, n) => [i, n])); return Int32Array.from(f, i => at.get(i)) })()
    for (let m = 0; m < v.length; m++) {
      const i = v[m]; source.push(i)
      const x = map([B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]], i)
      OP.push(x[0], x[1], x[2])
      for (let k = i * 4; k < i * 4 + 4; k++) {
        const w = B.W[k]; let j = 0
        if (w) { j = to[B.J[k]]; if (j === undefined) { let n = st.names[B.J[k]]; if (rename) n = rename(n); j = to[B.J[k]] = ix[n]; if (j === undefined) throw Error('no bone ' + n) } }
        OJ.push(j); OW.push(w)
      }
    }
    const local = piece.local
    for (let n = 0; n < local.length; n++) OF.push(start + local[n])
    made.push({ kind: piece.kind, own: piece.own, side: piece.side, piece: pieces.indexOf(piece), start, count: v.length, tri: OF.length - f.length, tris: f.length / 3, ...info })
  }
  const thicker = (p, i, t, r) => t === 1 ? p : add(p, mul([st.nrm[i * 3], st.nrm[i * 3 + 1], st.nrm[i * 3 + 2]], (t - 1) * r))
  // long bones get thicker about their own middle line; the second bone of a pair moves aside to make room
  const lineOf = piece => {
    if (piece.line) return piece.line
    const e = [0, 1, 2].map(c => piece.hi[c] - piece.lo[c]), main = e.indexOf(Math.max(...e))
    let u = [0, 0, 0]
    const end = up => { const v = piece.v.filter(i => up ? B.P[i * 3 + main] > piece.hi[main] - .1 * e[main] : B.P[i * 3 + main] < piece.lo[main] + .1 * e[main]); return v.reduce((a, i) => add(a, mul([B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]], 1 / v.length)), [0, 0, 0]) }
    const a = end(false), b = end(true); u = unit(sub(b, a))
    return piece.line = { a, u, long: len(sub(b, a)) }
  }
  const stout = (piece, p, t) => { if (t === 1) return p; const { a, u, long } = lineOf(piece), r = sub(p, a), x = dot(r, u), side = sub(r, mul(u, x)); return add(p, mul(side, (t - 1) * ends(x / long, t))) }
  const aside = (piece, partner, p, t, radius) => {
    if (t <= 1 || !partner) return p
    const a = lineOf(piece), b = lineOf(partner), s = clamp(dot(sub(p, a.a), a.u) / a.long, 0, 1)
    const from = add(b.a, mul(b.u, b.long / 2)), to = add(a.a, mul(a.u, a.long / 2)), away = unit(sub(to, from))
    return add(p, mul(away, (t - 1) * radius * smooth(s, .1, .35) * smooth(1 - s, .1, .35)))
  }
  const partner = (kind, side) => pieces.find(x => x.kind === kind && x.side === side)
  const vertOf = name => col.all.findIndex(v => v.name === name)
  // the four long pieces of the hand that carry the fingers (not the thumb): which finger each one carries
  if (fingerCount !== 5 && !probe) for (const s of 'LR') {
    const bases = [2, 3, 4, 5].map(f => boneHead[`finger${f}-1.${s}`])
    const long = pieces.filter(p => p.kind === 'wrist' && p.side === s).sort((a, b) => len(sub(b.hi, b.lo)) - len(sub(a.hi, a.lo))).slice(0, 4)
    const of = new Map(long.map(p => [p, 2 + bases.reduce((best, b, i) => { const d = Math.min(...p.v.map(v => len(sub([B.P[v * 3], B.P[v * 3 + 1], B.P[v * 3 + 2]], b)))); return d < best[0] ? [d, i] : best }, [9, 0])[1]]))
    sides[s].palmOf = p => of.get(p)
  }
  /** A mesh that is not a piece of the standard skeleton, hung on one bone. */
  const emitMesh = (mesh, bone, info, map = p => p) => {
    const start = OP.length / 3, n = mesh.P.length / 3, b = ix[bone]
    for (let i = 0; i < n; i++) {
      const x = map(mesh.P.slice(i * 3, i * 3 + 3))
      OP.push(x[0], x[1], x[2]); OJ.push(b, 0, 0, 0); OW.push(255, 0, 0, 0); source.push(-1)
    }
    const tri = OF.length
    for (const i of mesh.F) OF.push(start + i)
    made.push({ own: bone, side: 'L', piece: -1, start, count: n, tri, tris: mesh.F.length / 3, ...info })
  }
  const hoofed = q.feet.kind === 'hoof', toe = p => /^tip\d/.test(p.own)
  for (const piece of pieces) {
    const s = piece.side, a = sides[s]
    if (probe && !(animal ? /^(collarbone|sternum)$/ : /^(collarbone|skull|jaw|lowtooth|uptooth)$/).test(piece.kind)) continue
    if (animal && /^(skull|jaw|lowtooth|uptooth)$/.test(piece.kind) || hoofed && toe(piece)) continue
    switch (piece.kind) {
      case 'vertebra': case 'facet':
        for (const v of col.all.filter(v => v.src === piece.level)) {
          const below = col.all[vertOf(v.name) - 1]
          emit(piece, p => add(v.base, tip(vertebra(p, v.src, v.size * v.thick, v.h), v.angle))
, n => n === 'v.' + piece.level ? 'v.' + v.name : n.startsWith('v.') ? 'v.' + (below?.name ?? v.name) : n, { level: v.name, src: v.src, scale: [v.size * v.thick, v.h] })
        }
        break
      case 'rib':
        for (const { v } of ribPlan.filter(r => r.k === piece.rib)) {
          emit(piece, (p, i) => thicker(ribMap(p, piece, v), i, 1 + (q.thick.ribs - 1) * smooth(len(sub(p, piece.headAt)), .004, .02), .0035), n => n === 'v.T' + piece.rib ? 'v.' + v.name : n.startsWith('v.') ? 'v.' + v.name : n, { level: v.name, src: v.src, rib: piece.rib, head: source.length + piece.v.indexOf(piece.headIndex) })
        }
        break
      case 'skull': emit(piece, p => headMap(skullBase(p)), null, {}); break
      case 'uptooth': emit(piece, headMap, null, {}); break
      case 'jaw': case 'lowtooth': emit(piece, jawMap, null, {}); break
      case 'sternum': emit(piece, sternumMap, null, {}); break
      case 'pelvis': emit(piece, (p, i) => thicker([p[0] * q.pelvis.width, p[1], p[2]], i, q.thick.pelvis, .005), null, {}); break
      case 'bladebone': emit(piece, (p, i) => add(thicker(p, i, q.thick.scapula[s], .0025), a.shift), null, {}); break
      case 'collarbone': emit(piece, (p, i) => a.clav(thicker(p, i, q.thick.clavicle[s], .006)), null, {}); break
      case 'armbone': emit(piece, p => a.upper(stout(piece, p, a.gU * q.thick.humerus[s])), null, {}); break
      case 'ulnabone': emit(piece, p => a.fore(stout(piece, p, a.gF * q.thick.forearm[s])), null, {}); break
      case 'radiusbone': emit(piece, p => a.fore(aside(piece, partner('ulnabone', s), stout(piece, p, a.gF * q.thick.forearm[s]), a.gF * q.thick.forearm[s], .008)), null, {}); break
      case 'thighbone': emit(piece, p => a.thigh(stout(piece, p, a.gT * q.thick.femur[s])), null, {}); break
      case 'kneecap': emit(piece, p => a.thigh(p), null, {}); break
      case 'tibia': emit(piece, p => a.shin(stout(piece, p, a.gS * q.thick.shank[s])), null, {}); break
      case 'fibula': emit(piece, p => a.shin(aside(piece, partner('tibia', s), stout(piece, p, a.gS * q.thick.shank[s]), a.gS * q.thick.shank[s], .011)), null, {}); break
      case 'wrist': case 'finger': {
        const thick = (p, i) => thicker(p, i, q.thick.hand[s], .003)
        if (!a.plan) { emit(piece, (p, i) => boneMap(piece.own, thick(p, i)), null, {}); break }
        const digit = /^finger(\d)-(\d)/.exec(piece.own), palmOf = piece.kind === 'wrist' && a.palmOf(piece)
        if (digit) for (const f of a.plan.fingers.filter(f => f.src === +digit[1]))
          emit(piece, (p, i) => a.finger(f, thick(p, i)), n => n.startsWith('finger') ? fingerBone(f, +digit[2], s) : n, { finger: f.k })
        else if (palmOf) for (const f of a.plan.fingers.filter(f => f.src === palmOf)) emit(piece, (p, i) => a.palm(palmPoint(a.plan, f, thick(p, i))), null, {})
        else emit(piece, (p, i) => a.palm(thick(p, i)), null, {})
        break
      }
      default: emit(piece, (p, i) => a.foot(hoofed ? hoofs[s](thicker(p, i, q.thick.foot[s], .004)) : thicker(p, i, q.thick.foot[s], .004)), null, {})
    }
  }

  // ---- animal parts
  if (animal) {
    emitMesh(animal.skull, 'head', { kind: 'skull', animal: true }, animal.map)
    emitMesh(animal.jaw, 'head', { kind: 'jaw', animal: true }, animal.jawMap)
  }
  if (!probe && q.horns.kind !== 'none') {
    let root = animal?.horn
    if (!root) { // the top of the forehead of the human skull
      const skull = pieces.find(p => p.kind === 'skull'), z = eyeLo[2] - .05
      let top = null
      for (const i of skull.v) { const x = [B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]]; if (Math.abs(x[0] - .04) < .012 && Math.abs(x[2] - z) < .014 && (!top || x[1] > top[1])) top = x }
      root = headMap(skullBase(top))
    }
    placedHorns(q, root, seed, species).forEach((m, i) => emitMesh(m, 'head', { kind: 'horn', side: i ? 'R' : 'L' }))
  }
  if (!probe) {
    // claws: on the last bone of every finger and toe
    const clawed = (m, from, down, long, radius) => {
      let far = -1, at = 0
      for (let i = m.start; i < m.start + m.count; i++) { const d = len(sub(OP.slice(i * 3, i * 3 + 3), from)); if (d > far) { far = d; at = i } }
      let near = 1e9, base = 0
      for (let i = m.start; i < m.start + m.count; i++) { const d = len(sub(OP.slice(i * 3, i * 3 + 3), from)); if (d < near) { near = d; base = i } }
      const end = OP.slice(at * 3, at * 3 + 3), start = OP.slice(base * 3, base * 3 + 3)
      const baseTip = add(end, mul(unit(sub(start, end)), .004))
      const dig = species === 'burrow' && m.kind === 'finger'
      const mesh = clawOn({ tip: baseTip, from: start, down, long: dig ? long * 1.84 : long, radius: dig ? radius * 1.36 : radius })
      if (dig) {
        // Spread the blade across the palm, leaving its hook and attachment
        // on the distal finger bone. The toe claws keep their regular shape.
        const u = unit(sub(baseTip, start)), v = down
        const across = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]])
        for (let i = 0; i < mesh.P.length; i += 3) {
          const offset = sub(mesh.P.slice(i, i + 3), baseTip)
          const spread = .18 + .64 * smooth(dot(offset, u) / long, .04, 1.28)
          const extra = dot(offset, across) * spread
          for (let k = 0; k < 3; k++) mesh.P[i + k] += extra * across[k]
        }
      }
      emitMesh(mesh, names[OJ[at * 4]], { kind: m.kind === 'finger' ? 'fingerclaw' : 'toeclaw', side: m.side })
    }
    if (q.hands.kind === 'claws') for (const m of made.filter(m => m.kind === 'finger' && /-3\./.test(m.own)))
      clawed(m, sides[m.side].wristAt, palm(data, m.side), .034 * q.hand.size * (m.own.startsWith('finger1') ? 1 : .92), .0068 * q.hand.size)
    if (q.feet.kind === 'claws') {
      // the front bone of each toe
      const last = new Map()
      for (const m of made) if (/^tip\d/.test(m.own)) { let z = -9; for (let i = m.start; i < m.start + m.count; i++) z = Math.max(z, OP[i * 3 + 2]); const k = m.own; if (!last.has(k) || z > last.get(k).z) last.set(k, { m, z }) }
      for (const { m } of last.values()) clawed(m, sides[m.side].foot(rig.foot.heel.at.map((v, c) => c || m.side === 'L' ? v : -v)), [0, -1, 0], (m.own.startsWith('tip1') ? .036 : .028) * q.foot.size, (m.own.startsWith('tip1') ? .0085 : .006) * q.foot.size)
    }
    if (hoofed) for (const s of 'LR') emitMesh(hoof(hoofs[s].box), 'foot.' + s, { kind: 'hoof', side: s }, sides[s].foot)
  }
  if (tail) {
    const piece = pieces.filter(p => p.kind === 'vertebra' && p.level === 'L1').sort((a, b) => b.v.length - a.v.length)[0]
    const at = new Map(piece.v.map((i, n) => [i, n])), mesh = { P: [], F: Array.from(piece.f, i => at.get(i)) }
    const zc = lineZ(piece.mid[1]), rise = len(sub(P.T12, P.L1))
    for (const i of piece.v) mesh.P.push(B.P[i * 3], B.P[i * 3 + 1] - piece.mid[1], B.P[i * 3 + 2] - zc)
    tail.at.forEach((c, i) => { const w = tail.width[i], h = tail.step / rise; emitMesh(mesh, 'tail' + i, { kind: 'tail' }, p => [c[0] + p[0] * w, c[1] + p[1] * h, c[2] + p[2] * w]) })
  }

  // ---- added arms: the first pair's arm bones once more, lower on the trunk
  const shift = { L: [], R: [] }, trunkBone = []
  let limbs = null
  if (!probe && (pairs > 1 || fingerCount !== 5)) {
    const front = y => { let z = -9; for (const m of made) if (m.kind === 'sternum') for (let i = m.start; i < m.start + m.count; i++) if (Math.abs(OP[i * 3 + 1] - y) < .03) z = Math.max(z, OP[i * 3 + 2]); return z }
    const own = made.slice(), levels = col.tho.map(v => ({ name: v.name, y: v.base[1] + v.up[1] / 2 }))
    for (let pair = 1; pair < pairs; pair++) {
      const drop = pair * DROP, inside = IN[pair], back = pair * BACK
      for (const s of 'LR') {
        const a = sides[s], k = a.k, S = a.socketAt
        const d = shift[s][pair] = [-S[0] * (1 - inside), -drop, -back]
        const c0 = a.own(a.c0n), from = front(c0[1]), to = front(c0[1] - drop), medial = from > -9 && to > -9 ? clamp(to - from, -.02, .08) : 0
        const warp = {
          collarbone: p => { const t = clamp((k * p[0] - k * c0[0]) / (k * S[0] - k * c0[0]), 0, 1); return [p[0] * inside, p[1] - drop, p[2] + lerp(medial, -back, t)] },
          bladebone: p => add(p, d)
        }
        for (const m of own) {
          if (m.side !== s || !ARM_PIECES.includes(m.kind)) continue
          const start = OP.length / 3, move = warp[m.kind] ?? (p => add(p, d))
          for (let i = m.start; i < m.start + m.count; i++) {
            const x = move([OP[i * 3], OP[i * 3 + 1], OP[i * 3 + 2]]); OP.push(x[0], x[1], x[2]); source.push(source[i])
            for (let c = i * 4; c < i * 4 + 4; c++) { OJ.push(OW[c] ? copy[pair][OJ[c]] ?? OJ[c] : 0); OW.push(OW[c]) }
          }
          const tri = OF.length
          for (let f = m.tri; f < m.tri + m.tris * 3; f++) OF.push(OF[f] - m.start + start)
          made.push({ ...m, start, tri, pair })
        }
      }
      const y = sides.L.socketAt[1] - drop
      trunkBone[pair] = 'v.' + levels.reduce((a, b) => Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a).name
    }
    // joints of the standard hand, moved to where each finger of this count is
    const fingersAt = {}
    if (fingerCount !== 5) for (const s of 'LR') fingersAt[s] = sides[s].plan.fingers.map(f => ({ k: f.k, a: f.a, b: f.b, t: f.t, joints: [1, 2, 3].map(j => sides[s].finger(f, boneHead[`finger${f.src}-${j}.${s}`])) }))
    // the far end of every finger of the first pair, with the bone it hangs on: to keep added hands above the floor
    const tips = { L: [], R: [] }
    for (const m of own) if (m.kind === 'finger') {
      let far = -1, got = null
      for (let i = m.start; i < m.start + m.count; i++) { const p = [OP[i * 3], OP[i * 3 + 1], OP[i * 3 + 2]], d = len(sub(p, sides[m.side].wristAt)); if (d > far) { far = d; got = { bone: names[OJ[i * 4]], p } } }
      tips[m.side].push(got)
    }
    limbs = { tips, pairs, fingers: fingerCount, names, ix, copy, shift, trunkBone, fingersAt, sides, data, std: skin ? unpack(data.parts.find(p => p.name === 'skin' && p.face)) : null }
  }

  if (probe) {
    const low = col.low.length > 0, mine = low ? col.low : col.top
    return { need: clearance(made, OP), rise: mine.reduce((a, v) => a + v.up[1], 0), low, levels: mine.map(v => v.name) }
  }

  // ---------------- skin and the other soft parts
  const changedSpine = q.cervical.count !== 7 || q.ribs.pairs > 12 || q.lumbar.count !== 5
  const jawWeight = jawNear(data, st)
  const levels = changedSpine ? col.all.map(v => ({ i: ix['v.' + v.name], y: v.base[1] + v.up[1] / 2 })).sort((a, b) => a.y - b.y) : null
  let jawSkin = null // how much of each corner of the skin goes with the lower jaw, for opening it in a pose (joints.js)
  const parts = !skin ? [] : data.parts.map(part => {
    const K = unpack(part), out = new Float64Array(K.n * 3), moved = new Float64Array(K.n * 3), J = Uint8Array.from(K.J), W = Uint8Array.from(K.W)
    const jw = part.name === 'skin' || part.name === 'hair' ? jawWeight(part, K) : null
    if (part.name === 'skin' && part.face && !animal) jawSkin = jw
    for (let i = 0; i < K.n; i++) {
      const p = [K.P[i * 3], K.P[i * 3 + 1], K.P[i * 3 + 2]], o = [0, 0, 0]; let all = 0
      const from = hoofs && part.name === 'skin' ? hoofs[p[0] > 0 ? 'L' : 'R'](p) : p
      for (let k = 0; k < 4; k++) {
        const w = K.W[i * 4 + k]; if (!w) continue
        const n = data.bones[K.J[i * 4 + k]].name
        let x = boneMap(n, from, true)
        if (n === 'head' && jw && jw[i] && !animal) { const a = jawMap(p), b = headMap(p); x = add(x, mul(sub(a, b), jw[i])) }
        for (let d = 0; d < 3; d++) o[d] += w * x[d]; all += w
      }
      for (let d = 0; d < 3; d++) moved[i * 3 + d] = o[d] / all - p[d]
    }
    soften(part, K, moved)
    for (let i = 0; i < K.n * 3; i++) out[i] = K.P[i] + moved[i]
    if (changedSpine) reweight(data, levels, J, W, out)
    const rest = { ...part }; delete rest.p; delete rest.j; delete rest.w; delete rest.f; delete rest.lo; delete rest.size
    return { ...rest, P: Float32Array.from(out), J, W, F: K.F.slice() }
  })

  // ---------------- joints
  const joints = data.bones.map(b => {
    const n = b.name, p = b.head
    const v = /^neck0(\d)$|^spine0(\d)$/.exec(n)
    const end = /^(wrist|foot)\.([LR])$/.exec(n) // hand and foot grow from the bone that carries them; their joint stays on the forearm and the shin
    if (end) { const a = sides[end[2]]; return { ...b, head: end[1] === 'foot' ? a.shin(p) : q.hand.size < 1 ? a.hand(p) : a.fore(p) } }
    return { ...b, head: n === 'head' ? headMap(p) : v ? trunkMap(p) : n === 'root' ? trunkMap(p) : boneMap(n, p) }
  })

  // ---------------- floor: under the lowest point of the feet
  const lowest = (P3, J, W) => { let lo = Infinity; for (let i = 0; i < P3.length / 3; i++) { let k = 0; while (k < 3 && !W[i * 4 + k]) k++; if (/^(foot|toe)/.test(data.bones[J[i * 4 + k]]?.name ?? '')) lo = Math.min(lo, P3[i * 3 + 1]) } return lo }
  const skinStd = data.parts.find(p => p.name === 'skin' && p.face), skinNow = parts[data.parts.indexOf(skinStd)], stdK = skin && unpack(skinStd)
  const floor = !skin ? data.floor : data.floor + lowest(skinNow.P, stdK.J, stdK.W) - lowest(Float32Array.from(stdK.P), stdK.J, stdK.W)

  // ---------------- rig
  const out = { ...rig, spine: col.spine }
  delete out.flesh; delete out.balls; delete out.muscles // baked for the standard body only
  out.sides = {}
  for (const s of 'LR') {
    const a = sides[s], own = a.own, left = f => p => own(f(own(p)))
    const moveBlade = left(p => add(p, a.shift))
    const [ex, ey, ez, ...radii] = rig.egg, egg = left(p => add(p, a.shift))([ex, ey, ez])
    out.sides[s] = {
      socket: moveBlade(rig.socket), marks: rig.marks.map(moveBlade), touch: rig.touch.map(moveBlade),
      collar: [own(a.c0n), own(a.clav(a.c1))], radius: rig.radius.map(left(p => a.fore(p))), egg: [...egg, ...radii],
      cap: left(p => a.thigh(p))(rig.cap), ac: len(sub(boneHead['lowerarm01.' + s], boneHead['upperarm01.' + s])),
      foot: Object.fromEntries(Object.entries(rig.foot).map(([n, v]) => [n, { ...v, at: left(a.foot)(v.at), ...(v.long ? { long: v.long * q.foot.size } : {}) }]))
    }
  }
  for (const k of ['socket', 'marks', 'touch', 'collar', 'radius', 'egg', 'cap', 'foot']) out[k] = out.sides.L[k]
  const spine = tables(col)
  out.spineTable = spine

  const OPa = Float32Array.from(OP)
  return {
    data: { format: data.format, bones: joints, floor, parts },
    bones: { name: bones.name, asset: bones.asset, P: OPa, J: limbs || tail ? Uint16Array.from(OJ) : Uint8Array.from(OJ), W: Uint8Array.from(OW), F: Uint32Array.from(OF) },
    rig: out, spine,
    info: { recipe: q, neck, limbs, tail, animal: animal && { kind: animal.kind, eyes: animal.eyes, map: animal.map, jawMap: animal.jawMap }, levels, pieces: made, source: Uint32Array.from(source), column: col.all.map(v => ({ name: v.name, src: v.src, h: v.h, size: v.size })), names, jaw: { map: jawMap, head: headMap, condyle, axis: animal ? animal.axis : axis }, jawSkin }
  }
}

// ---------------------------------------------------------------- helpers for the skin
const jawCache = new WeakMap()
/** How much of each point of the face goes with the lower jaw: near its bones, below the bite. */
function jawNear(data, st) {
  return (part, K) => {
    let got = jawCache.get(part); if (got) return got
    const { B, pieces, bite } = st, pts = pieces.filter(p => p.kind === 'jaw' || p.kind === 'lowtooth').flatMap(p => p.v)
    const head = data.bones.findIndex(b => b.name === 'head'), lo = [9, 9, 9], hi = [-9, -9, -9], far = .026
    for (const i of pts) for (let d = 0; d < 3; d++) { lo[d] = Math.min(lo[d], B.P[i * 3 + d]); hi[d] = Math.max(hi[d], B.P[i * 3 + d]) }
    got = new Float32Array(K.n)
    for (let i = 0; i < K.n; i++) {
      let has = false; for (let k = 0; k < 4; k++) if (K.W[i * 4 + k] && K.J[i * 4 + k] === head) has = true
      const x = K.P[i * 3], y = K.P[i * 3 + 1], z = K.P[i * 3 + 2]
      if (!has || x < lo[0] - far || x > hi[0] + far || y < lo[1] - far || y > bite + .012 || z < lo[2] - far || z > hi[2] + far) continue
      let near = 9; for (const v of pts) near = Math.min(near, (B.P[v * 3] - x) ** 2 + (B.P[v * 3 + 1] - y) ** 2 + (B.P[v * 3 + 2] - z) ** 2)
      got[i] = smooth(-Math.sqrt(near), -far, -.011) * (1 - smooth(y, bite - .004, bite + .01))
    }
    jawCache.set(part, got); return got
  }
}
const linkCache = new WeakMap()
/** Evens out the movement where skin goes over from one bone to another. A body that did not change keeps every point. */
function soften(part, K, moved, rounds = 6) {
  if (!moved.some(x => Math.abs(x) > 1e-9)) return
  let got = linkCache.get(part)
  if (!got) {
    const { id, n } = welded(K.P), link = Array.from({ length: n }, () => new Set()), mixed = new Uint8Array(n)
    for (let i = 0; i < K.F.length; i += 3) for (let c = 0; c < 3; c++) { const a = id[K.F[i + c]], b = id[K.F[i + (c + 1) % 3]]; if (a !== b) { link[a].add(b); link[b].add(a) } }
    for (let i = 0; i < K.n; i++) { let top = 0; for (let k = 0; k < 4; k++) top = Math.max(top, K.W[i * 4 + k]); if (top < 230) mixed[id[i]] = 1 }
    for (let r = 0; r < 2; r++) { const was = mixed.slice(); for (let a = 0; a < n; a++) if (was[a]) for (const b of link[a]) mixed[b] = 1 }
    got = { id, n, link: link.map(s => [...s]), mixed }; linkCache.set(part, got)
  }
  const { id, n, link, mixed } = got
  let now = new Float64Array(n * 3); for (let i = 0; i < K.n; i++) for (let d = 0; d < 3; d++) now[id[i] * 3 + d] = moved[i * 3 + d]
  for (let r = 0; r < rounds; r++) {
    const next = now.slice()
    for (let a = 0; a < n; a++) { const l = link[a]; if (!mixed[a] || !l.length) continue; for (let d = 0; d < 3; d++) { let s = 0; for (const b of l) s += now[b * 3 + d]; next[a * 3 + d] = now[a * 3 + d] * .5 + s / l.length * .5 } }
    now = next
  }
  for (let i = 0; i < K.n; i++) for (let d = 0; d < 3; d++) moved[i * 3 + d] = now[id[i] * 3 + d]
}
/** With other vertebrae than usual the skin of neck and loins hangs on the vertebrae themselves, so that it bends where the bones bend. */
export function reweight(data, levels, J, W, P) {
  const soft = new Set(data.bones.map((b, i) => /^(spine0[234]|neck0)/.test(b.name) ? i : -1).filter(i => i >= 0))
  for (let i = 0; i < J.length / 4; i++) {
    const w = new Map(); let loose = 0
    for (let k = 0; k < 4; k++) { const x = W[i * 4 + k]; if (!x) continue; const b = J[i * 4 + k]; if (soft.has(b)) loose += x; else w.set(b, (w.get(b) ?? 0) + x) }
    if (!loose) continue
    const y = P[i * 3 + 1]; let a = 0; while (a < levels.length - 1 && levels[a + 1].y < y) a++
    const lo = levels[a], hi = levels[Math.min(a + 1, levels.length - 1)], t = hi === lo ? 0 : clamp((y - lo.y) / (hi.y - lo.y), 0, 1)
    w.set(lo.i, (w.get(lo.i) ?? 0) + loose * (1 - t)); w.set(hi.i, (w.get(hi.i) ?? 0) + loose * t)
    const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, x) => s + x[1], 0); let left = 255
    for (let k = 3; k >= 0; k--) { const x = top[k]; J[i * 4 + k] = x ? x[0] : 0; W[i * 4 + k] = k ? x ? Math.round(x[1] / sum * 255) : 0 : left; left -= W[i * 4 + k] }
  }
}
