// How thick the supporting bones and flesh must be so that a reshaped skeleton could carry itself. Pure numbers: no drawing, no screen.
// Rule: keep the stress of the standard body (same margin), same cross-section shape, standing figure. It is a drawing rule, not a fracture prediction.
//   crushing  C / K^2   ->  K = (C/s)^(1/2)
//   bending   M / K^3   ->  K = (M/s)^(1/3)
//   buckling  B / K^4   ->  K = (B/s)^(1/4)     B = F * L^2 (Euler)
// C, M, B are ratios to the standard body, K is the thickness relative to standard, s is how much of the margin may be used up.

import { room, DROP } from './limbs.js'
import { horns, volume } from './made-parts.js'
import { tailPlan } from './animal.js'

// Provenance of every number: 'studied' = taken from a study as the studio already uses it; 'estimated' = ours; 'mechanics' = textbook formula.
export const SOURCES = {
  formulas: 'mechanics: compression P/A, bending M/Z, Euler buckling; cross-section scaled uniformly',
  segmentShares: 'studied (de Leva 1996, as copied from pose-studio/page/ground.js): upper arm, forearm, hand, thigh, shank, foot, chest, belly, hips, head+neck 6.8',
  neckSplit: 'estimated: head+neck 6.8 split into head 5.5 and neck 1.3',
  girdleShare: 'estimated: clavicle 0.1 and scapula 0.25 per side, taken out of the chest share',
  jawShare: 'estimated: lower jaw 0.08 of the head mass',
  structural: 'estimated: fraction of each segment (bone and the muscles that move it) that grows with thickness squared',
  muscleArms: 'estimated: neck 0.040 m, thoracic 0.050 m, lumbar 0.055 m',
  headCentre: 'estimated (ours in ground.js): head centre = head joint + 0.06 up, 0.02 forward',
  trunkOffsets: 'estimated (ours in ground.js): chest 0.056 m and belly 0.060 m in front of the spine',
  footZone: 'studied (King 1994, as used in ground.js): middle 0.6 of the foot length is usable',
  stanceWidth: 'estimated: pelvis width grows with the height of the centre of weight (same tipping angle)',
  animalHead: 'estimated: mass of each animal head against the human one, and its centre from the surface of the scanned skull (animals/parts)',
  horns: 'estimated: horn density 1500 kg/m3 on the volume we draw; centre given per kind',
  tail: 'estimated: a tail of bone and flesh 1.6 times as wide as the vertebrae drawn, 1000 kg/m3, carried by the pelvis',
  settings: 'estimated: body mass 70 kg, s = 2, thickness limit 6'
}

export const SHARE = { head: 5.5, neck: 1.3, chest: 15.7, belly: 15.5, hips: 11.8, clavicle: .1, scapula: .25, upperArm: 2.63, forearm: 1.5, hand: .59, thigh: 14.47, shank: 4.57, foot: 1.33 }
export const STRUCT = { neck: .6, chest: .45, belly: .45, hips: .45, upperArm: .65, forearm: .65, hand: .5, thigh: .65, shank: .65, foot: .5 }
export const MUSCLE_ARM = { neck: .040, thoracic: .050, lumbar: .055 }
const JAW = .08, FWD = { chest: .056, belly: .060 }, USABLE = .6
// horns: where their weight sits above and behind the root (m at size 1); root on the human skull from the skull joint
const HORN_AT = { straight: [.1, -.04], curled: [.03, -.05], antlers: [.19, -.02] }, HUMAN_HORN = [.09, .02], HORN_DENSITY = 1500, TAIL_FLESH = 1.6, TAIL_DENSITY = 1000
const TOTAL = SHARE.head + SHARE.neck + SHARE.chest + SHARE.belly + SHARE.hips + 2 * (SHARE.upperArm + SHARE.forearm + SHARE.hand + SHARE.thigh + SHARE.shank + SHARE.foot)

/** Plain numbers (metres) from the studio's body data: `data` = body-man.json, `rig` = rig.json .man. */
export function measure(data, rig) {
  const B = Object.fromEntries(data.bones.map(b => [b.name, b])), S = rig.spine
  const len = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), seg = (a, b) => len(B[a].head, B[b].head)
  const ankle = B['foot.L'].head, hj = B.head.head
  return {
    neckRise: ['C7', 'C6', 'C5', 'C4', 'C3', 'C2', 'C1'].map((n, i, a) => S[a[i + 1] ?? 'skull'][1] - S[n][1]).reverse(), // C1 first
    lumbar: S.T12[1] - S.L5[1], thoracic: S.C7[1] - S.T12[1],
    headUp: hj[1] + .06 - S.skull[1], headFwd: hj[2] + .02 - S.skull[2], neckLean: S.skull[2] - S.C7[2],
    spineT: S.T8[2], spineL: S.L2[2], c7z: S.C7[2], skullZ: S.skull[2],
    shoulderZ: B['upperarm01.L'].head[2],
    clavicle: seg('clavicle.L', 'shoulder01.L') + seg('shoulder01.L', 'upperarm01.L'),
    upperArm: seg('upperarm01.L', 'lowerarm01.L'), forearm: seg('lowerarm01.L', 'wrist.L'),
    hand: len(B['wrist.L'].head, B['finger3-3.L'].tail),
    thigh: seg('upperleg01.L', 'lowerleg01.L'), shank: seg('lowerleg01.L', 'foot.L'),
    pelvisWidth: 2 * B['upperleg01.L'].head[0], hipZ: B['upperleg01.L'].head[2], kneeZ: B['lowerleg01.L'].head[2],
    ankleZ: ankle[2], ankleH: ankle[1] - data.floor,
    ...(data.animals && { animals: Object.fromEntries(Object.entries(data.animals).map(([k, a]) => [k, { heavy: a.heavy, centre: a.centre, horn: a.horn }])) }),
    heel: rig.foot.heel.at[2] - rig.foot.heel.long / 2 - ankle[2], toe: B['toe3-1.L'].tail[2] - ankle[2]
  }
}

// ---- recipe (only what matters for weight and support). Lengths, sizes and counts are relative to standard; a value or {L, R}.
const side = (v, s, d = 1) => (v && typeof v === 'object' ? v[s] : v) ?? d
function shape(r = {}, d) {
  const h = r.head ?? {}, j = r.jaw ?? {}, c = r.cervical ?? {}, l = r.lumbar ?? {}, ribs = r.ribs ?? {}
  const size = h.size ?? 1, tall = h.tall ?? 1, wide = h.wide ?? 1, deep = h.deep ?? 1
  const count = c.count ?? 7, one = c.length ?? 1, rise = d.neckRise, L0 = rise.reduce((a, b) => a + b, 0), mean = rise.slice(2).reduce((a, b) => a + b, 0) / 5
  // C1 and C2 keep their own height; the length knob acts on the others
  const neck = count === 7 && one === 1 ? 1 : (rise[0] + (count > 1 ? rise[1] : 0) + Math.max(0, count - 2) * mean * one) / L0
  const pairs = ribs.pairs ?? 12, width = ribs.width ?? 1, depth = ribs.depth ?? 1
  const arms = r.arms?.pairs ?? 1, fingerCount = r.fingers?.count ?? 5
  const per = s => {
    const q = k => ({ length: side(r[k]?.length, s), thick: side(r[k]?.thick ?? r[k]?.[s]?.thick, s) , ...(r[k]?.[s] ?? {}) })
    return { clavicle: side(r.clavicle?.length ?? r.clavicle, s), upperArm: q('upperArm'), forearm: q('forearm'), thigh: q('thigh'), shank: q('shank'),
      hand: side(r.hand?.size ?? r.hand, s), fingers: side(r.fingers?.length ?? r.fingers, s), foot: side(r.foot?.size ?? r.foot, s) }
  }
  const animal = h.kind && h.kind !== 'human' ? d.animals?.[h.kind] : null
  if (h.kind && h.kind !== 'human' && !animal) throw Error('no animal part ' + h.kind)
  // weights of made parts, in the same shares as the rest of the body (70 kg in all)
  const kgToShare = TOTAL / 70
  let horn = null, tail = null
  if (r.horns?.kind && r.horns.kind !== 'none') {
    const k = (r.horns.size ?? 1) * size, at = HORN_AT[r.horns.kind], root = animal ? animal.horn : [0, ...HUMAN_HORN]
    const vol = horns(r.horns.kind, 1, r.horns.spread ?? 1).reduce((a, x) => a + volume(x), 0)
    horn = { mass: vol * k ** 3 * HORN_DENSITY * kgToShare, up: root[1] * size * tall + at[0] * k, fwd: root[2] * size * deep + at[1] * k }
  }
  if (r.tail?.length > 0) {
    const t = tailPlan({ tail: { length: r.tail.length, thick: r.tail.thick ?? 1 } }, [0, 0, 0])
    tail = { mass: t.radius.reduce((a, x) => a + Math.PI * (x * TAIL_FLESH) ** 2 * t.step, 0) * TAIL_DENSITY * kgToShare, long: t.step * t.radius.length }
  }
  return {
    animal, horn, tail,
    head: { size, tall, wide, deep, vol: size ** 3 * tall * wide * deep, cross: size * Math.sqrt(wide * deep) },
    jaw: { size: j.size ?? 1, long: j.long ?? 1, wide: j.wide ?? 1 },
    neck, lumbar: (l.count ?? 5) * (l.length ?? 1) / 5,
    thoracic: ((ribs.mode ?? 'extend') === 'pack' ? 1 : Math.max(12, pairs) / 12) * room(arms), arms, palm: 1 + .12 * (fingerCount - 5), // more fingers, a heavier hand
    pairs, width, depth, pelvis: r.pelvis?.width ?? 1, L: per('L'), R: per('R')
  }
}

const LIMB = ['upperArm', 'forearm', 'thigh', 'shank']
export const KEYS = ['skullBase', 'cervical', 'thoracic', 'lumbar', 'ribs', 'pelvis',
  ...['clavicle', 'scapula', 'humerus', 'forearm', 'femur', 'shank', 'hand', 'foot'].flatMap(n => [n + '.L', n + '.R'])]
const BONE = { upperArm: 'humerus', forearm: 'forearm', thigh: 'femur', shank: 'shank' }

// Geometry factor g per key: how thick the recipe's own shaping already made that part. Returned sizes come on top of it.
function gains(p, st) {
  const g = Object.fromEntries(KEYS.map(k => [k, 1])); g.skullBase = p.head.cross
  for (const s of 'LR') { for (const n of LIMB) g[BONE[n] + '.' + s] = p[s][n].thick; g['hand.' + s] = p[s].hand; g['foot.' + s] = p[s].foot * st.foot }
  return g
}

// Masses (shares) for a shaped body whose parts are made `k` times thicker.
function masses(p, k, st) {
  const soft = (name, x) => 1 + STRUCT[name] * (x * x - 1)
  const head = SHARE.head * p.head.vol * (1 - JAW), jaw = SHARE.head * p.head.vol * JAW * p.jaw.size ** 3 * p.jaw.long * p.jaw.wide
  const chestVol = p.thoracic * p.width * p.depth
  // an animal head is weighed and placed as one piece, its jaw with it
  const whole = p.animal ? (head + jaw) * p.animal.heavy : 0, hornMass = p.horn?.mass ?? 0
  const m = {
    head: (p.animal ? whole : head + jaw) + hornMass, cranium: p.animal ? whole : head, jaw: p.animal ? 0 : jaw, horns: hornMass, tail: p.tail?.mass ?? 0, neck: SHARE.neck * p.neck * soft('neck', k.cervical),
    chest: (SHARE.chest - 2 * (SHARE.clavicle + SHARE.scapula)) * chestVol * (1 + STRUCT.chest * ((k.thoracic ** 2 + k.ribs ** 2) / 2 - 1)),
    belly: SHARE.belly * p.lumbar * soft('belly', k.lumbar), hips: SHARE.hips * p.pelvis * st.width * soft('hips', k.pelvis)
  }
  for (const s of 'LR') {
    const q = p[s], x = m[s] = {}
    x.clavicle = SHARE.clavicle * q.clavicle * k['clavicle.' + s] ** 2; x.scapula = SHARE.scapula * k['scapula.' + s] ** 2
    for (const n of LIMB) x[n] = SHARE[n] * q[n].length * q[n].thick ** 2 * soft(n, k[BONE[n] + '.' + s])
    x.hand = SHARE.hand * q.hand ** 3 * (.6 + .4 * q.fingers) * p.palm * soft('hand', k['hand.' + s])
    x.foot = SHARE.foot * (q.foot * st.foot) ** 3 * soft('foot', k['foot.' + s])
    x.arm = x.upperArm + x.forearm + x.hand
  }
  m.upper = m.head + m.neck + m.chest + m.belly + m.hips + m.tail + ['L', 'R'].reduce((a, s) => a + (m[s].arm + m[s].clavicle + m[s].scapula) * p.arms, 0)
  m.total = m.upper + ['L', 'R'].reduce((a, s) => a + m[s].thigh + m[s].shank + m[s].foot, 0)
  return m
}

/** The body numbers with the centre of an animal head in place of the human one. */
const headed = (d, p) => p.animal ? { ...d, headUp: p.animal.centre[1], headFwd: p.animal.centre[2] } : d

// Demands [C, M, B] per key (unscaled; only ratios to the standard body are used). `K` = k * g.
function demands(d, p, m, k, g, st) {
  d = headed(d, p)
  const L0 = d.neckRise.reduce((a, b) => a + b, 0), neck = L0 * p.neck, thor = d.thoracic * p.thoracic, lum = d.lumbar * p.lumbar
  const h = p.head, up = d.headUp * h.size * h.tall
  // head centre in front of the skull base, the jaw further out
  const fwd = (m.cranium * d.headFwd * h.size * h.deep + m.jaw * h.size * h.deep * p.jaw.size * (.03 + .05 * p.jaw.long) + m.horns * (p.horn?.fwd ?? 0)) / m.head
  const headZ = d.skullZ + fwd, out = {}
  out.skullBase = [m.head * (1 + fwd / (MUSCLE_ARM.neck * k.skullBase * g.skullBase)), 0, 0]
  const dNeck = Math.max(0, d.neckLean * p.neck + fwd)
  out.cervical = [(m.head + m.neck) * (1 + dNeck / (MUSCLE_ARM.neck * k.cervical)), m.head * (neck + up) + m.neck * neck / 2, (m.head + m.neck / 2) * neck * neck]
  const L = m.L, R = m.R, arms = (L.arm + R.arm) * p.arms, girdle = (L.clavicle + L.scapula + R.clavicle + R.scapula) * p.arms, chestFwd = FWD.chest * p.depth
  const carried = (spine, rest) => Math.max(0, m.head * (headZ - spine) + m.neck * (d.c7z - spine) + m.chest * chestFwd + (arms + girdle) * (d.shoulderZ - spine) + rest)
  const Wt = m.head + m.neck + arms + girdle + m.chest
  out.thoracic = [Wt + carried(d.spineT, 0) / (MUSCLE_ARM.thoracic * k.thoracic),
    m.head * (thor + neck + up) + m.neck * (thor + neck / 2) + (arms + girdle) * thor * .8 + m.chest * thor / 2, 0]
  out.lumbar = [Wt + m.belly + carried(d.spineL, m.belly * FWD.belly) / (MUSCLE_ARM.lumbar * k.lumbar),
    m.head * (lum + thor + neck + up) + m.neck * (lum + thor + neck / 2) + (arms + girdle) * (lum + thor * .8) + m.chest * (lum + thor / 2) + m.belly * lum / 2, 0]
  const rib = p.pairs ? (arms + girdle + m.chest) / p.pairs : 0
  out.ribs = [rib, rib * Math.sqrt(p.width * p.depth), 0]
  out.pelvis = [m.upper, m.upper * d.pelvisWidth * p.pelvis * st.width, 0]
  for (const s of 'LR') {
    const q = p[s], x = m[s], cl = q.clavicle
    out['clavicle.' + s] = [x.arm, x.arm * cl, x.arm * cl * cl]
    out['scapula.' + s] = [x.arm, 0, 0]
    const lu = d.upperArm * q.upperArm.length, lf = d.forearm * q.forearm.length, lh = d.hand * q.hand
    // arm held out: moments about shoulder and elbow (segment centres as in ground.js)
    // axial force at mid-shaft (half of the bone's own segment), the same convention as in the legs
    const upper = x.upperArm / 2 + x.forearm + x.hand, low = x.forearm / 2 + x.hand
    out['humerus.' + s] = [upper, x.upperArm * .576 * lu + x.forearm * (lu + .457 * lf) + x.hand * (lu + lf + lh / 2), upper * q.upperArm.length ** 2]
    out['forearm.' + s] = [low, x.forearm * .457 * lf + x.hand * (lf + lh / 2), low * q.forearm.length ** 2]
    const thigh = m.upper / 2 + x.thigh / 2, shank = m.upper / 2 + x.thigh + x.shank / 2, foot = m.upper / 2 + x.thigh + x.shank + x.foot / 2
    out['femur.' + s] = [thigh, thigh * q.thigh.length, thigh * q.thigh.length ** 2]
    out['shank.' + s] = [shank, shank * q.shank.length, shank * q.shank.length ** 2]
    out['hand.' + s] = [x.hand, 0, 0]
    out['foot.' + s] = [foot, foot * q.foot * st.foot, 0]
  }
  return out
}

/** Centre of weight of the standing figure: height above the floor and distance in front of the ankles. */
function centre(d, p, m, st) {
  d = headed(d, p)
  const L0 = d.neckRise.reduce((a, b) => a + b, 0), neck = L0 * p.neck, thor = d.thoracic * p.thoracic, lum = d.lumbar * p.lumbar, h = p.head
  let y = 0, z = 0; const add = (w, py, pz) => { y += w * py; z += w * (pz - d.ankleZ) }
  const leg = s => d.ankleH * p[s].foot * st.foot + d.shank * p[s].shank.length + d.thigh * p[s].thigh.length
  const hip = (leg('L') + leg('R')) / 2, sh = hip + lum + thor * .85 // unequal legs: mean, the tilt is left out
  add(m.cranium, hip + lum + thor + neck + d.headUp * h.size * h.tall, d.skullZ + d.headFwd * h.size * h.deep)
  add(m.jaw, hip + lum + thor + neck, d.skullZ + h.size * h.deep * p.jaw.size * (.03 + .05 * p.jaw.long))
  if (p.horn) add(m.horns, hip + lum + thor + neck + p.horn.up, d.skullZ + p.horn.fwd)
  if (p.tail) add(m.tail, Math.max(.05, hip - p.tail.long * .35), d.hipZ - .08 - p.tail.long * .4)
  add(m.neck, hip + lum + thor + neck / 2, d.c7z)
  add(m.chest, hip + lum + thor / 2, d.spineT + FWD.chest * p.depth)
  add(m.belly, hip + lum / 2, d.spineL + FWD.belly)
  add(m.hips, hip + .05, d.hipZ)
  for (const s of 'LR') {
    const q = p[s], x = m[s], lu = d.upperArm * q.upperArm.length, lf = d.forearm * q.forearm.length
    add(x.clavicle + x.scapula, sh, d.shoulderZ)
    add(x.upperArm, sh - .576 * lu, d.shoulderZ)
    add(x.forearm, sh - lu - .457 * lf, d.shoulderZ)
    add(x.hand, sh - lu - lf - d.hand * q.hand / 2, d.shoulderZ)
    for (let pair = 1; pair < p.arms; pair++) { // added arms hang lower on the trunk
      const low = sh - pair * DROP
      add(x.clavicle + x.scapula, low, d.shoulderZ)
      add(x.upperArm, low - .576 * lu, d.shoulderZ)
      add(x.forearm, low - lu - .457 * lf, d.shoulderZ)
      add(x.hand, low - lu - lf - d.hand * q.hand / 2, d.shoulderZ)
    }
    add(x.thigh, hip - .385 * d.thigh * q.thigh.length, (d.hipZ + d.kneeZ) / 2)
    add(x.shank, hip - d.thigh * q.thigh.length - .437 * d.shank * q.shank.length, (d.kneeZ + d.ankleZ) / 2)
    add(x.foot, d.ankleH / 2 * q.foot * st.foot, d.ankleZ + (d.heel + d.toe) * .4 * q.foot * st.foot)
  }
  return { height: y / m.total, front: z / m.total }
}

const nest = flat => { const o = {}; for (const [k, v] of Object.entries(flat)) { const [a, s] = k.split('.'); if (s) (o[a] ??= {})[s] = v; else o[a] = v } return o }
const ones = () => Object.fromEntries(KEYS.map(k => [k, 1]))
const base = new WeakMap()
function standard(d) {
  let b = base.get(d); if (b) return b
  const p = shape({}, d), st = { width: 1, foot: 1 }, k = ones(), m = masses(p, k, st)
  base.set(d, b = { D: demands(d, p, m, k, ones(), st), com: centre(d, p, m, st) }); return b
}
const burden = (D, D0, K) => Math.max(D[0] / D0[0] / K ** 2, D0[1] ? D[1] / D0[1] / K ** 3 : 0, D0[2] ? D[2] / D0[2] / K ** 4 : 0)

/**
 * support(recipe, body, options) -> { sizes, loads, stress, status, over, short, notes, mass, sole, com }
 * body = measure(data, rig). options: s (1..3, default 2), massKg (70), cap (6), support (true; false = shape untouched, loads only),
 * fixed ({ 'clavicle.L': 1.2 } thickness chosen by hand, kept as is), start (sizes to begin the iteration from, flat keys).
 * sizes: multipliers of cross-section width ON TOP of what the recipe already shaped (>= 1, except hand-chosen values).
 */
export function support(recipe, body, options = {}) {
  const { s = 2, massKg = 70, cap = 6, support: on = true, fixed = {}, start } = options
  if (!(s > 0)) throw Error('s must be positive')
  const d = body, p = shape(recipe, d), ref = standard(d)
  const hand = { ...fixed }
  for (const q of 'LR') for (const n of LIMB) if (p[q][n].thick !== 1) hand[BONE[n] + '.' + q] ??= 1
  if (!p.pairs) hand.ribs ??= 1
  // a hand carries nothing but itself: it is the part that was reshaped, never a support. Its burden is still reported.
  for (const q of 'LR') hand['hand.' + q] ??= 1
  // parts whose stance the recipe leaves alone may be widened / lengthened
  const freeWidth = on && p.pelvis === 1, freeFoot = on && p.L.foot === 1 && p.R.foot === 1
  const st = { width: 1, foot: 1 }, k = ones()
  if (on) for (const key of KEYS) k[key] = hand[key] ?? start?.[key] ?? 1
  else Object.assign(k, hand)
  let g = gains(p, st), m, D, need = ones(), rounds = 0, settled = !on
  const step = {}
  while (on && rounds < 2000) {
    rounds++
    g = gains(p, st); m = masses(p, k, st); D = demands(d, p, m, k, g, st)
    let moved = 0
    for (const key of KEYS) {
      const now = D[key], was = ref.D[key]
      // thickness relative to standard that brings the worst of the three down to s
      const K = Math.max(Math.sqrt(now[0] / was[0] / s), was[1] ? Math.cbrt(now[1] / was[1] / s) : 0, was[2] ? Math.sqrt(Math.sqrt(now[2] / was[2] / s)) : 0)
      need[key] = K
      if (key in hand) continue
      const next = Math.max(1, Math.min(K, cap) / g[key])
      const was1 = step[key], now1 = next - k[key], rate = now1 / was1
      moved = Math.max(moved, Math.abs(now1) / k[key]); k[key] = next; step[key] = now1
      // a slow geometric tail (self weight close to the limit) is jumped over (Aitken); the loop still has to settle there
      if (rounds % 5 === 0 && rate > .3 && rate < .999) { k[key] = Math.max(1, Math.min(next + now1 * rate / (1 - rate), cap / g[key])); step[key] = 0 }
    }
    const c = centre(d, p, m, st)
    if (freeWidth) { const w = Math.min(2, Math.max(1, c.height / ref.com.height)); moved = Math.max(moved, Math.abs(w - st.width)); st.width = w }
    if (freeFoot) {
      // the centre of weight must stay inside the usable middle of the feet
      const mid = (d.heel + d.toe) / 2, half = (d.toe - d.heel) * USABLE / 2
      const f = Math.min(4, Math.max(1, c.front / (mid + half))); moved = Math.max(moved, Math.abs(f - st.foot)); st.foot = f
    }
    if (moved < 1e-6) { settled = true; break }
  }
  g = gains(p, st); m = masses(p, k, st); D = demands(d, p, m, k, g, st)
  // burden of the shape before any support
  const bare = { width: 1, foot: 1 }, k1 = { ...ones(), ...fixed }, g1 = gains(p, bare), D1 = demands(d, p, masses(p, k1, bare), k1, g1, bare)
  const loads = {}, stress = {}, over = [], short = []
  for (const key of KEYS) {
    if (key === 'ribs' && !p.pairs) { loads[key] = stress[key] = 0; continue }
    loads[key] = burden(D1[key], ref.D[key], g1[key]); stress[key] = burden(D[key], ref.D[key], g[key] * k[key])
    if (stress[key] > s * 1.001) {
      if (key in hand) short.push(key)
      else if (on && need[key] > cap * 1.001) over.push(key)
    }
  }
  const centreNow = centre(d, p, m, st), kg = massKg / TOTAL
  let tips = false
  if (centreNow.front > ((d.heel + d.toe) / 2 + (d.toe - d.heel) * USABLE / 2) * st.foot * Math.max(p.L.foot, p.R.foot) * 1.001) tips = true
  const notes = []
  if (on && tips) notes.push('tips: the centre of weight stays in front of the usable part of the feet')
  if (!settled) notes.push('not settled')
  if (!p.pairs) notes.push('no ribs: the arms hang on the thoracic spine alone')

  const flesh = (name, x) => Math.sqrt(1 + STRUCT[name] * (x * x - 1))
  const sizes = nest(k)
  sizes.pelvis = { size: k.pelvis, width: st.width }
  sizes.footLength = st.foot
  sizes.skin = {
    trunk: Math.max(flesh('chest', Math.sqrt((k.thoracic ** 2 + k.ribs ** 2) / 2)), flesh('belly', k.lumbar), flesh('hips', k.pelvis)),
    neck: flesh('neck', k.cervical)
  }
  for (const n of LIMB) sizes.skin[n] = { L: flesh(n, k[BONE[n] + '.L']), R: flesh(n, k[BONE[n] + '.R']) }
  // weight reaching each sole: half of everything above the legs plus that leg
  const sole = {}; for (const q of 'LR') sole[q] = (m.upper / 2 + m[q].thigh + m[q].shank + m[q].foot) * kg
  const parts = { ...(p.tail && { tail: m.tail * kg }), head: m.head * kg, neck: m.neck * kg, chest: m.chest * kg, belly: m.belly * kg, hips: m.hips * kg }
  for (const q of 'LR') for (const n of ['clavicle', 'scapula', 'upperArm', 'forearm', 'hand', 'thigh', 'shank', 'foot']) parts[n + '.' + q] = m[q][n] * kg * (/clavicle|scapula|Arm|arm|hand/.test(n) ? p.arms : 1) // all pairs together
  return {
    sizes, loads: nest(loads), stress: nest(stress), status: over.length || !settled ? 'cannot' : 'ok', over, short, notes, rounds,
    mass: { total: m.total * kg, parts }, sole, com: centreNow
  }
}
