// More arm pairs and other finger counts: the rest shape (bones and skin). Pure numbers, like make.js.
// How the added parts move is in limbs-pose.js.

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = a => Math.sqrt(dot(a, a)), unit = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, t) => add(a, mul(sub(b, a), t))
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }

// ---------------------------------------------------------------- where the extra pairs sit
/** The chest part of the trunk grows to take them. */
export const room = pairs => 1 + .28 * (pairs - 1)
/** Per pair from the top: how far down (m) and how far the sides move in (factor of the shoulder's width). */
export const DROP = .15, IN = [1, .86, .76], BACK = .016
export const ARM_BONES = ['clavicle', 'shoulder01', 'bladebone', 'collarbone', 'upperarm01', 'upperarm02', 'armbone', 'midarm', 'lowerarm01', 'lowerarm02', 'ulnabone', 'radiusbone', 'wrist',
  ...[1, 2, 3, 4, 5].flatMap(f => [1, 2, 3].map(j => `finger${f}-${j}`))]
export const ARM_PIECES = ['collarbone', 'bladebone', 'armbone', 'ulnabone', 'radiusbone', 'wrist', 'finger', 'fingerclaw']
export const HELPS = [.25, .5, .75] // bones between trunk and upper arm, for the root of an added arm

// ---------------------------------------------------------------- fingers
const R_STD = .0095
/** The fingers of a hand with `count` fingers, the thumb aside: each made from the standard fingers a and b (0 index .. 3 little). */
export function fingerList(count) {
  const m = count - 1
  return Array.from({ length: m }, (_, k) => {
    const u = m <= 4 ? k : 3 * k / (m - 1), a = Math.floor(u + 1e-9), t = u - a < 1e-6 ? 0 : u - a
    return { k, u, a: a + 2, b: (t ? a + 1 : a) + 2, t, src: Math.min(3, Math.round(u)) + 2 }
  })
}
const GIRTH = m => m <= 4 ? 1 : [.9, .85, .8][m - 5]

/** Where the fingers of the left hand (or, with s 'R', the right) start and point, in the standard shape. */
export function handPlan(data, count, s = 'L') {
  const B = Object.fromEntries(data.bones.map(b => [b.name, b])), H = n => B[n + '.' + s].head
  const wrist = H('wrist'), K = [2, 3, 4, 5].map(f => H(`finger${f}-1`)), mid = K.reduce((a, p) => add(a, mul(p, .25)), [0, 0, 0])
  const along = unit(sub(mid, wrist)), w0 = sub(K[0], K[3]), across = unit(sub(w0, mul(along, dot(w0, along)))), normal = unit(cross(along, across))
  const x = p => dot(sub(p, wrist), across), xs = K.map(x), centre = x(mid)
  const list = fingerList(count), m = list.length, girth = GIRTH(m)
  // five or more besides the thumb: the palm widens until every finger has its own room
  const spread = m > 4 ? (m - 1) * (2 * R_STD * girth + .0038) / (xs[0] - xs[3]) : 1
  const dir = f => unit(sub(B[`finger${f}-3.${s}`].tail, H(`finger${f}-1`)))
  for (const f of list) {
    const at = mix(K[f.a - 2], K[f.b - 2], f.t), xu = x(at), xn = centre + (xu - centre) * spread
    f.knuckle = add(at, mul(across, xn - xu))
    f.from = K[f.src - 2]
    const want = unit(add(unit(mix(dir(f.a), dir(f.b), f.t)), mul(across, spread > 1 ? (xn - centre) * 2.2 : 0)))
    f.turn = turnBetween(dir(f.src), want)
    f.unturn = turnBetween(want, dir(f.src))
    f.girth = girth
  }
  const shift = mul(across, (x(list[0].knuckle) - xs[0]) * .6)
  const thumb = { k: 'T', a: 1, b: 1, t: 0, src: 1, from: H('finger1-1'), knuckle: add(H('finger1-1'), shift), reach: sub(H('finger1-2'), H('finger1-1')), turn: null, girth: 1 }
  return { fingers: [thumb, ...list], wrist, along, across, normal, centre, x, B, s }
}
/** Shortest turn that takes direction a to direction b, as a function of a vector. */
function turnBetween(a, b) {
  const axis = cross(a, b), s = len(axis), c = dot(a, b)
  if (s < 1e-6) return null
  const k = mul(axis, 1 / s)
  return v => add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)))
}
export const turned = (f, v) => f.turn ? f.turn(v) : v
/** The thumb's base stays on the wrist bone it sits on: the shift grows along its first bone. */
export const thumbPoint = (f, p) => add(p, mul(sub(f.knuckle, f.from), smooth(dot(sub(p, f.from), f.reach) / dot(f.reach, f.reach), 0, .9)))
/** A point of the new finger's standard shape, back on the finger it is made from. */
const onSource = (f, p) => add(f.from, f.unturn ? f.unturn(sub(p, f.knuckle)) : sub(p, f.knuckle))
export const fingerBone = (f, j, s) => `fx${f.k}-${j}.${s}`
/** The bones a hand of another finger count adds, per side. */
export const fingerBones = (count, s) => ['T', ...fingerList(count).map(f => f.k)].flatMap(k => [1, 2, 3].map(j => `fx${k}-${j}.${s}`))

/** A point of a palm bone (in the standard shape) moved to where the knuckle of finger f is now. */
export function palmPoint(plan, f, p) {
  const t = dot(sub(p, plan.wrist), plan.along) / dot(sub(f.from, plan.wrist), plan.along)
  return add(p, mul(sub(f.knuckle, f.from), smooth(t, .15, .95)))
}

// ---------------------------------------------------------------- the skin of a hand with another count
/** Distance to a rounded cone from a to b, flattened along the palm's normal n by `flat`. */
function cone(n, a, b, ra, rb, flat = 1) {
  const squash = p => add(p, mul(n, dot(p, n) * (flat - 1))), A = squash(a), d = sub(squash(b), A), L = dot(d, d) || 1e-12
  return p => {
    const x = p[0] + n[0] * (p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) * (flat - 1), y = p[1] + n[1] * (p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) * (flat - 1), z = p[2] + n[2] * (p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) * (flat - 1)
    const t = clamp(((x - A[0]) * d[0] + (y - A[1]) * d[1] + (z - A[2]) * d[2]) / L, 0, 1)
    return Math.hypot(x - A[0] - d[0] * t, y - A[1] - d[1] * t, z - A[2] - d[2] * t) - (ra + (rb - ra) * t)
  }
}
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h) }

/** Sizes of the standard hand's skin: the wrist's half widths and each finger's radius. */
function measureHand(plan, data, K) {
  const names = data.bones.map(b => b.name), B = plan.B, s = plan.s, per = {}, ring = { w: [9, -9], n: [9, -9] }
  const fore = unit(sub(plan.wrist, B['lowerarm01.' + s].head))
  for (let i = 0; i < K.P.length / 3; i++) {
    let top = 0; for (let k = 1; k < 4; k++) if (K.W[i * 4 + k] > K.W[i * 4 + top]) top = k
    const name = names[K.J[i * 4 + top]], p = [K.P[i * 3], K.P[i * 3 + 1], K.P[i * 3 + 2]]
    if (!name.endsWith('.' + s)) continue
    const m = /^finger(\d)-(\d)/.exec(name)
    if (m) {
      const a = B[name].head, b = B[name].tail, u = unit(sub(b, a)), r = sub(p, a), t = dot(r, u)
      if (t > 0 && t < len(sub(b, a)) * .8) (per[m[1] + m[2]] ??= []).push(len(sub(r, mul(u, t))))
    } else if (/^(wrist|lowerarm)/.test(name) && Math.abs(dot(sub(p, plan.wrist), fore)) < .009) {
      for (const [key, axis] of [['w', plan.across], ['n', plan.normal]]) { const v = dot(sub(p, plan.wrist), axis); ring[key] = [Math.min(ring[key][0], v), Math.max(ring[key][1], v)] }
    }
  }
  const radius = {}; for (const [k, list] of Object.entries(per)) radius[k] = list.sort((a, b) => a - b)[list.length >> 1]
  return { radius, ring }
}

/** Surface of the field f (negative inside) on a grid of step h: one corner per crossed cell (surface nets). */
function surface(f, lo, hi, h) {
  const n = [0, 1, 2].map(c => Math.ceil((hi[c] - lo[c]) / h) + 2), at = (i, j, k) => i + n[0] * (j + n[1] * k), val = new Float32Array(n[0] * n[1] * n[2])
  const B = 5, far = h * B * 1.1 // a block whose middle is further than this from the surface has no crossing
  for (let K = 0; K < n[2]; K += B) for (let J = 0; J < n[1]; J += B) for (let I = 0; I < n[0]; I += B) {
    const m = (B - 1) / 2, mid = f([lo[0] + (I + m) * h, lo[1] + (J + m) * h, lo[2] + (K + m) * h]), skip = Math.abs(mid) > far
    for (let k = K; k < Math.min(n[2], K + B); k++) for (let j = J; j < Math.min(n[1], J + B); j++) for (let i = I; i < Math.min(n[0], I + B); i++) val[at(i, j, k)] = skip ? mid : f([lo[0] + i * h, lo[1] + j * h, lo[2] + k * h])
  }
  const id = new Int32Array(val.length).fill(-1), P = [], F = []
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let inside = 0; for (let c = 0; c < 8; c++) if (val[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))] < 0) inside++
    if (!inside || inside === 8) continue
    const sum = [0, 0, 0]; let count = 0
    for (let c = 0; c < 8; c++) for (let d = 0; d < 3; d++) {
      if (c >> d & 1) continue
      const e = c | 1 << d, a = val[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))], b = val[at(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2))]
      if (a < 0 === b < 0) continue
      const t = a / (a - b); count++
      sum[0] += i + (c & 1) + (d === 0 ? t : 0); sum[1] += j + (c >> 1 & 1) + (d === 1 ? t : 0); sum[2] += k + (c >> 2) + (d === 2 ? t : 0)
    }
    id[at(i, j, k)] = P.length / 3; P.push(lo[0] + sum[0] / count * h, lo[1] + sum[1] / count * h, lo[2] + sum[2] / count * h)
  }
  const step = [1, n[0], n[0] * n[1]]
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) for (let d = 0; d < 3; d++) {
    const v = at(i, j, k), a = val[v] < 0, b = val[v + step[d]] < 0
    if (a === b) continue
    const u = step[(d + 1) % 3], w = step[(d + 2) % 3], q = [id[v - u - w], id[v - w], id[v], id[v - u]]
    if (!a) q.reverse()
    F.push(q[0], q[1], q[2], q[0], q[2], q[3])
  }
  return { P, F }
}
/** Each corner halfway to the middle of its neighbours. */
function relax(P, F, rounds) {
  const link = Array.from({ length: P.length / 3 }, () => new Set())
  for (let i = 0; i < F.length; i += 3) for (let c = 0; c < 3; c++) { link[F[i + c]].add(F[i + (c + 1) % 3]); link[F[i + (c + 1) % 3]].add(F[i + c]) }
  for (let r = 0; r < rounds; r++) {
    const was = P.slice()
    link.forEach((l, a) => { for (let d = 0; d < 3; d++) { let s = 0; for (const b of l) s += was[b * 3 + d]; P[a * 3 + d] = (was[a * 3 + d] + s / l.size) / 2 } })
  }
}

const handCache = new WeakMap()
/** Skin of a hand with `count` fingers in the standard shape: corners, triangles, and for each corner up to 4 [bone, weight].
 *  bone = { f (finger plan, or null for the palm), j }. */
function handSkin(data, K, count, s) {
  let per = handCache.get(data); if (!per) handCache.set(data, per = {})
  const key = count + s; if (per[key]) return per[key]
  const plan = handPlan(data, count, s), { radius, ring } = measureHand(plan, data, K), { wrist, along, across, normal, B } = plan
  const off = add(mul(across, (ring.w[0] + ring.w[1]) / 2), mul(normal, (ring.n[0] + ring.n[1]) / 2))
  const rw = (ring.w[1] - ring.w[0]) / 2, rn = (ring.n[1] - ring.n[0]) / 2, base = add(wrist, off)
  const palm = [], fingers = [] // primitives: { d, bone }
  palm.push({ bone: { f: null }, d: cone(normal, add(base, mul(along, -.022)), add(base, mul(along, .014)), rw * .97, rw * .93, Math.max(1, rw / rn)) })
  for (const f of plan.fingers) {
    const g = f.girth, at = j => { const p = B[`finger${f.src}-${j}.${s}`]; return [add(f.knuckle, turned(f, sub(p.head, f.from))), add(f.knuckle, turned(f, sub(p.tail, f.from)))] }
    const rad = j => (radius[`${f.src}${j}`] ?? R_STD) * g
    const list = []
    if (f.k === 'T') {
      const [a, b] = at(1)
      palm.push({ bone: { f, j: 1 }, d: cone(normal, mix(base, a, .5), b, .017, .0115) })
      palm.push({ bone: { f: null }, d: cone(normal, mix(a, b, .8), add(plan.fingers[1].knuckle, mul(along, -.022)), .0062, .0062) })
    } else {
      const start = add(add(base, mul(across, (plan.x(f.knuckle) - plan.x(base)) * .42)), mul(along, .012))
      palm.push({ bone: { f: null }, d: cone(normal, start, add(f.knuckle, mul(along, -.006)), .0118, Math.min(.0112, rad(1) * 1.12), 1.22) })
    }
    for (const j of f.k === 'T' ? [2, 3] : [1, 2, 3]) {
      const [a, b] = at(j), r0 = rad(j) * (j === 1 ? 1 : 1.04), r1 = j === 3 ? rad(3) * .82 : Math.min(rad(j), rad(j + 1))
      const end = j === 3 ? add(b, mul(unit(sub(a, b)), r1 * .7)) : b
      list.push({ bone: { f, j }, a, b: end, d: cone(normal, a, end, r0, r1) })
    }
    fingers.push(list)
  }
  // a narrowed hand: the edge of the palm runs straight from the wrist to the last finger
  if (count < 5) palm.push({ bone: { f: null }, d: cone(normal, add(base, mul(across, -rw * .45)), add(plan.fingers.at(-1).knuckle, mul(along, -.014)), rw * .52, .0095, 1.15) })
  const chain = (list, p, k) => list.reduce((a, q) => smin(a, q.d(p), k), 9)
  const field = p => {
    let tips = 9; for (const l of fingers) { const d = chain(l, p, .0025); if (d < tips) tips = d }
    return smin(chain(palm, p, .008), tips, .0035)
  }
  const lo = [9, 9, 9], hi = [-9, -9, -9]
  const reach = [add(base, mul(along, -.022)), ...plan.fingers.flatMap(f => [1, 2, 3].map(j => add(f.knuckle, turned(f, sub(B[`finger${f.src}-${j}.${s}`].tail, f.from))))), B['finger1-1.' + s].head]
  for (const p of reach) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], p[c] - rw - .008); hi[c] = Math.max(hi[c], p[c] + rw + .008) }
  const { P, F } = surface(field, lo, hi, .0022)
  relax(P, F, 2)
  // weights: the finger this corner belongs to, or the palm, never two fingers
  const bones = [], claw = []
  for (let v = 0; v < P.length / 3; v++) {
    const p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]
    let best = null, low = 9; for (const l of fingers) for (const q of l) { const d = q.d(p); if (d < low) { low = d; best = l } }
    const all = [...palm, ...best].map(q => ({ bone: q.bone, d: q.d(p) })), min = Math.min(...all.map(x => x.d))
    const got = new Map()
    for (const x of all) { const w = Math.exp(-(x.d - min) / .0032), id = x.bone.f ? x.bone.f.k + '/' + x.bone.j : 'palm'; const o = got.get(id); if (!o) got.set(id, { bone: x.bone, w }); else o.w = Math.max(o.w, w) }
    const top = [...got.values()].sort((a, b) => b.w - a.w).slice(0, 4), sum = top.reduce((a, x) => a + x.w, 0)
    bones.push(top.map(x => [x.bone, x.w / sum]))
    const q = best.at(-1), r = sub(p, q.a), u = sub(q.b, q.a) // the outer half of the last bone
    claw.push(smooth(dot(r, u) / dot(u, u), .5, .8))
  }
  return per[key] = { plan, P, F, bones, claw }
}

// ---------------------------------------------------------------- the whole skin
/** Four [bone, weight] as bytes that add up to 255. */
function pack(list, J, W) {
  const sum = new Map(); for (const [b, w] of list) if (w > 0) sum.set(b, (sum.get(b) ?? 0) + w)
  const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((a, x) => a + x[1], 0) || 1
  let left = 255; const out = [0, 0, 0, 0], ids = [0, 0, 0, 0]
  for (let k = 3; k >= 0; k--) { const x = top[k]; ids[k] = x ? x[0] : 0; out[k] = k ? x ? Math.round(x[1] / all * 255) : 0 : left; left -= out[k] }
  J.push(...ids); W.push(...out)
}
const ARMISH = /^(upperarm0|lowerarm0|wrist|finger|midarm|armbone|ulnabone|radiusbone|fx)/

/** The skin of the made body with its hands and added arms. `skin` = { P, J, W, F } with the weights the page draws with. */
export function growSkin(skin, made) {
  const L = made.info.limbs
  if (!L) return skin
  const names = L.names, ix = L.ix
  const P = Array.from(skin.P), J = Array.from(skin.J), W = Array.from(skin.W)
  let F = Array.from(skin.F)
  const point = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]
  const weightOf = (i, test) => { let a = 0, t = 0; for (let k = i * 4; k < i * 4 + 4; k++) { if (!W[k]) continue; t += W[k]; if (test(names[J[k]])) a += W[k] } return a / (t || 1) }
  const froms = Array.from({ length: P.length / 3 }, (_, i) => i), claw = [] // the corner each one was made from, for its colours
  const push = (p, list, a = -1) => { P.push(p[0], p[1], p[2]); pack(list, J, W); froms.push(a < 0 ? -1 : froms[a]); return P.length / 3 - 1 }

  // ---- hands with another count of fingers
  if (L.fingers !== 5) for (const s of 'LR') {
    const side = L.sides[s], wrist = side.wristAt, fore = unit(sub(wrist, side.elbowAt)), n = P.length / 3
    // the forearm is cut off just short of the wrist, exactly at a plane, so its end is one clean ring
    const past = i => dot(sub(point(i), wrist), fore) + .006
    const ofHand = i => weightOf(i, b => b.endsWith('.' + s) && /^(wrist|finger|lowerarm)/.test(b)) > .6
    const cuts = new Map(), split = (a, b) => { // a is kept, b is beyond the plane
      const key = a + '-' + b
      if (!cuts.has(key)) {
        const t = past(a) / (past(a) - past(b)), list = []
        for (const [v, share] of [[a, 1 - t], [b, t]]) for (let c = v * 4; c < v * 4 + 4; c++) if (W[c]) list.push([J[c], W[c] / 255 * share])
        cuts.set(key, push(add(point(a), mul(sub(point(b), point(a)), t)), list, a))
      }
      return cuts.get(key)
    }
    // A vertex is shared by several faces. Classify it once for this cut.
    const beyond = new Uint8Array(n), cutHand = new Uint8Array(n)
    for (let v = 0; v < n; v++) {
      const j = v * 3
      const dist = (P[j]-wrist[0])*fore[0] + (P[j+1]-wrist[1])*fore[1] + (P[j+2]-wrist[2])*fore[2]
      if (dist + .006 > 0) { beyond[v] = 1; cutHand[v] = +ofHand(v) }
    }
    const keep = []
    for (let i = 0; i < F.length; i += 3) {
      const u = F[i], v = F[i + 1], w = F[i + 2]
      if (!(cutHand[u] || cutHand[v] || cutHand[w])) { keep.push(u, v, w); continue }
      const tri = [u, v, w], out = [beyond[u], beyond[v], beyond[w]]
      const poly = []
      for (let c = 0; c < 3; c++) {
        const a = tri[c], b = tri[(c + 1) % 3], A = out[c], B = out[(c + 1) % 3]
        if (!A) poly.push(a)
        if (A !== B) poly.push(A ? split(b, a) : split(a, b))
      }
      for (let c = 2; c < poly.length; c++) keep.push(poly[0], poly[c - 1], poly[c])
    }
    F = keep
    const hand = handSkin(L.data, L.std, L.fingers, s), start = P.length / 3
    for (let v = 0; v < hand.P.length / 3; v++) {
      const p = [hand.P[v * 3], hand.P[v * 3 + 1], hand.P[v * 3 + 2]], o = [0, 0, 0], list = []
      for (const [bone, w] of hand.bones[v]) {
        const q = bone.f ? side.finger(bone.f, onSource(bone.f, p)) : side.palm(p)
        for (let c = 0; c < 3; c++) o[c] += w * q[c]
        list.push([ix[bone.f ? fingerBone(bone.f, bone.j, s) : 'wrist.' + s], w])
      }
      claw[push(o, list, cuts.values().next().value ?? -1)] = hand.claw[v]
    }
    fitWrist({ P, J, W, F, names }, s, wrist, fore, start)
    for (const i of hand.F) F.push(start + i)
  }

  // ---- added arms
  if (L.pairs > 1) {
    const n = P.length / 3
    // the chest is longer now: the armpit of the first pair must not reach down all of it
    const chestBone = ix.spine01
    // the hanging arm itself: further out than the shoulder joint, or well down the upper arm and close to its line
    const onArm = (p, side) => {
      const S = side.socketAt, axis = sub(side.elbowAt, S), r = sub(p, S), t = dot(r, axis) / dot(axis, axis)
      return Math.abs(p[0]) > Math.abs(S[0]) + .012 || t > .15 && len(sub(r, mul(axis, t))) < .062
    }
    for (let i = 0; i < n; i++) {
      const s = P[i * 3] > 0 ? 'L' : 'R', side = L.sides[s], S = side.socketAt
      if (onArm(point(i), side) || P[i * 3 + 1] > S[1] - .04) continue
      const keep = smooth(P[i * 3 + 1], S[1] - .15, S[1] - .04), list = []
      let moved = 0
      for (let k = i * 4; k < i * 4 + 4; k++) {
        if (!W[k]) continue
        const w = W[k] / 255
        if (ARMISH.test(names[J[k]]) || /^shoulder01/.test(names[J[k]])) { list.push([J[k], w * keep]); moved += w * (1 - keep) } else list.push([J[k], w])
      }
      if (moved < .004) continue
      const j = [], w = []; pack([...list, [chestBone, moved]], j, w)
      for (let k = 0; k < 4; k++) { J[i * 4 + k] = j[k]; W[i * 4 + k] = w[k] }
    }
    // the trunk, armpits included: what is mostly arm, or well down an arm, is left out
    const trunk = []; {
      const out = new Uint8Array(n)
      for (let i = 0; i < n; i++) {
        const side = L.sides[P[i * 3] > 0 ? 'L' : 'R'], a = weightOf(i, b => ARMISH.test(b))
        out[i] = a > .8 || a > .2 && onArm(point(i), side) ? 1 : 0
      }
      for (let i = 0; i < F.length; i += 3) if (!out[F[i]] && !out[F[i + 1]] && !out[F[i + 2]]) trunk.push(F[i], F[i + 1], F[i + 2])
    }
    const baseF = F.length
    for (const s of 'LR') {
      const side = L.sides[s], k = s === 'L' ? 1 : -1, S = side.socketAt, axis = unit(sub(side.elbowAt, S)), long = len(sub(side.elbowAt, S))
      const cut = .36 * long, far = i => dot(sub(point(i), S), axis) - cut
      // the arm below the cut, clipped exactly at the plane, as its own list of triangles, and the ring where it was cut off
      // the arm: what mostly follows its bones, and around the cut everything close to its line
      const limb = new Uint8Array(n); for (let i = 0; i < n; i++) {
        if (k * P[i * 3] <= 0) continue
        const a = weightOf(i, b => b.endsWith('.' + s) && ARMISH.test(b)), t = far(i), r = sub(point(i), S)
        if (a > .6 || a > .15 && Math.abs(t) < .06 && len(sub(r, mul(axis, dot(r, axis)))) < .075) limb[i] = 1
      }
      const made = new Map(), onCut = new Set()
      const split = (a, b) => { // where the edge a-b meets the plane, with the weights in between
        if (far(a) < 0 !== true) [a, b] = [b, a]
        const key = a + '-' + b
        if (!made.has(key)) {
          const t = far(a) / (far(a) - far(b)), list = []
          for (const [v, share] of [[a, 1 - t], [b, t]]) for (let c = v * 4; c < v * 4 + 4; c++) if (W[c]) list.push([J[c], W[c] / 255 * share])
          const at = push(mix(point(a), point(b), t), list, a); made.set(key, at); onCut.add(at)
        }
        return made.get(key)
      }
      const tris = []
      for (let i = 0; i < baseF; i += 3) {
        const t = [F[i], F[i + 1], F[i + 2]]
        if (!t.every(v => limb[v]) || t.every(v => far(v) < 0)) continue
        const poly = []
        for (let c = 0; c < 3; c++) { const a = t[c], b = t[(c + 1) % 3]; if (far(a) >= 0) poly.push(a); if (far(a) >= 0 !== far(b) >= 0) poly.push(split(a, b)) }
        for (let c = 1; c + 1 < poly.length; c++) tris.push(poly[0], poly[c], poly[c + 1])
      }
      // the frame of the cross section: e1 to the outer side of the arm, e2 to the front
      const front = [0, 0, 1], e2 = unit(sub(front, mul(axis, dot(front, axis)))), e1 = unit(cross(e2, axis)), out = e1[0] * k < 0 ? mul(e1, -1) : e1
      // the ring where it was cut off, in order round the arm
      const at = new Map(); for (const i of onCut) at.set(point(i).map(x => Math.round(x * 2e4)).join(), i)
      const mid = [...at.values()].reduce((a, i) => add(a, mul(point(i), 1 / at.size)), [0, 0, 0])
      const angle = i => Math.atan2(dot(sub(point(i), mid), e2), dot(sub(point(i), mid), out))
      const loop = [...at.values()].sort((a, b) => angle(a) - angle(b))
      const round = loop.map(i => { const r = sub(point(i), mid); return { i, a: dot(r, out), b: dot(r, e2), t: dot(r, axis) } })
      const radius = round.reduce((a, r) => a + Math.hypot(r.a, r.b) / round.length, 0)
      for (let pair = 1; pair < L.pairs; pair++) {
        const d = L.shift[s][pair], start = P.length / 3, to = new Map()
        const bone = b => L.copy[pair][b] ?? b
        for (const i of tris) if (!to.has(i)) { to.set(i, P.length / 3); P.push(P[i * 3] + d[0], P[i * 3 + 1] + d[1], P[i * 3 + 2] + d[2]); froms.push(froms[i]); claw[P.length / 3 - 1] = claw[i]; for (let c = 0; c < 4; c++) { J.push(W[i * 4 + c] ? bone(J[i * 4 + c]) : 0); W.push(W[i * 4 + c]) } }
        for (const i of tris) F.push(to.get(i))
        // the root: rings from a wide foot on the side of the trunk to the cut
        const S2 = add(S, d), wide = radius / .045
        const centre = [S2[0], S2[1] - .012, S2[2]]
        const foot = round.map(r => {
          const angle = Math.atan2(r.b, r.a)
          return onTrunk({ P, J, W, F: trunk, names, chestBone }, k, centre[1] + .058 * wide * Math.cos(angle), centre[2] + .052 * wide * Math.sin(angle), centre[1])
        })
        const helper = HELPS.map((_, h) => ix[`help${pair}-${h}.${s}`])
        const RINGS = 9, rings = []
        const own = (i, share) => [0, 1, 2, 3].map(c => [J[i * 4 + c], W[i * 4 + c] / 255 * share])
        for (let q = -1; q <= RINGS; q++) {
          const t = Math.max(0, q) / RINGS
          if (q === RINGS) { rings.push(loop.map(i => to.get(i))); continue }
          rings.push(round.map((r, n) => { // one corner of this ring
            const hit = foot[n], a = hit.p, b = add(point(r.i), d)
            let p
            if (q < 0) p = add(a, [-k * .05, (centre[1] - a[1]) * .4, -a[2] * .4]) // the open edge hides deep inside the trunk
            else {
              // leaves the trunk flat, arrives along the arm; the shoulder muscle swells it
              const root = add(a, [-k * .022, 0, 0]), c1 = add(root, [k * .06, (centre[1] - a[1]) * .12, (centre[2] - a[2]) * .12]), c2 = sub(b, mul(axis, .055 * Math.max(1, wide * .8))), u = 1 - t
              p = [0, 1, 2].map(c => u * u * u * root[c] + 3 * u * u * t * c1[c] + 3 * u * t * t * c2[c] + t * t * t * b[c])
              const swell = Math.sin(Math.PI * t) * .016 * wide * Math.max(0, r.a / (radius || 1))
              p = add(p, mul(out, swell))
            }
            const trunkW = share => hit.weights.map(([b, w]) => [b, w * share])
            const level = i => i === 0 ? trunkW : i <= HELPS.length ? share => [[helper[i - 1], share]] : share => own(to.get(r.i), share)
            const x = smooth(t, .04, .96) * (HELPS.length + 1), lo = Math.min(HELPS.length, Math.floor(x)), f = x - lo
            return push(p, [...level(lo)(1 - f), ...level(lo + 1)(f)], r.i)
          }))
        }
        const flip = !faceOut(P, rings, loop.length, mid, d)
        for (let q = 0; q + 1 < rings.length; q++) for (let n = 0; n < loop.length; n++) {
          const a = rings[q][n], b = rings[q][(n + 1) % loop.length], c = rings[q + 1][(n + 1) % loop.length], e = rings[q + 1][n]
          if (flip) F.push(a, c, b, a, e, c); else F.push(a, b, c, a, c, e)
        }
      }
    }
  }
  return { P: Float32Array.from(P), J: Uint16Array.from(J), W: Uint8Array.from(W), F: Uint32Array.from(F), from: froms, claw }
}

/** Makes the wrist end of a new hand (corners from `start`) meet the open end of the forearm: same width all round,
 *  and the same weights there, so that the two stay together when the wrist bends. */
function fitWrist({ P, J, W, F, names }, s, wrist, fore, start) {
  const point = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]
  const e1 = unit(cross(fore, [0, 0, 1])), e2 = cross(fore, e1)
  const polar = i => { const r = sub(point(i), wrist), t = dot(r, fore), side = sub(r, mul(fore, t)); return { i, t, r: len(side), a: Math.atan2(dot(side, e2), dot(side, e1)), side } }
  // the open end: edges that only one triangle of the forearm uses
  // The ring below can use only endpoints within 12 cm. Keep every edge
  // touching that area, with a margin larger than a weld cell (0.05 mm).
  const near = new Uint8Array(start), keys = new Array(start), edges = new Map()
  for (let i = 0; i < start; i++) {
    const j = i * 3
    if (Math.abs(P[j]-wrist[0]) < .121 && Math.abs(P[j+1]-wrist[1]) < .121 && Math.abs(P[j+2]-wrist[2]) < .121) near[i] = 1
  }
  const key = i => keys[i] ??= point(i).map(x => Math.round(x * 2e4)).join()
  for (let f = 0; f < F.length; f += 3) for (let c = 0; c < 3; c++) {
    const a = F[f + c], b = F[f + (c + 1) % 3]
    if (!near[a] && !near[b]) continue
    const A = key(a), B = key(b); if (A === B) continue
    const k = A < B ? A + B : B + A, e = edges.get(k); if (e) e.n++; else edges.set(k, { a, b, n: 1 })
  }
  const ring = []
  for (const e of edges.values()) if (e.n === 1) for (const i of [e.a, e.b]) {
    if (Math.hypot(...sub(point(i), wrist)) < .12 && [0, 1, 2, 3].some(c => W[i * 4 + c] && names[J[i * 4 + c]].endsWith('.' + s) && /^(wrist|lowerarm)/.test(names[J[i * 4 + c]]))) ring.push(polar(i))
  }
  if (ring.length < 6) return
  ring.sort((a, b) => a.a - b.a)
  /** The forearm's end at an angle: radius, place along the arm and the nearest corner. */
  const endAt = angle => {
    let k = ring.findIndex(r => r.a >= angle); if (k < 0) k = 0
    const b = ring[k], a = ring[(k + ring.length - 1) % ring.length], turn = x => (x + 4 * Math.PI) % (2 * Math.PI)
    const u = turn(angle - a.a) / (turn(b.a - a.a) || 1)
    return { r: a.r + (b.r - a.r) * u, t: a.t + (b.t - a.t) * u, i: u < .5 ? a.i : b.i }
  }
  const BINS = 20, level = ring.reduce((a, r) => a + r.t / ring.length, 0), wide = new Array(BINS).fill(0)
  const bin = a => Math.min(BINS - 1, Math.floor((a + Math.PI) / (2 * Math.PI) * BINS))
  const hand = []; for (let i = start; i < P.length / 3; i++) hand.push(polar(i))
  const reach = .045
  for (const h of hand) if (Math.abs(h.t - level) < .004 && h.r < .08) wide[bin(h.a)] = Math.max(wide[bin(h.a)], h.r)
  // the hand's own radius at any angle: between the bins, never in steps (steps showed as cracks)
  const even = wide.map((r, i) => (wide[(i + BINS - 1) % BINS] + 2 * r + wide[(i + 1) % BINS]) / 4)
  const ownAt = a => { const u = (a + Math.PI) / (2 * Math.PI) * BINS - .5 + BINS, i = Math.floor(u); return even[i % BINS] + (even[(i + 1) % BINS] - even[i % BINS]) * (u - i) }
  for (const h of hand) {
    if (h.t > level + reach || h.r > .09) continue
    const end = endAt(h.a), own = ownAt(h.a) || h.r, k = 1 - smooth(h.t, end.t + .004, end.t + reach)
    if (!k) continue
    const f = end.r / own * (.92 + .08 * smooth(h.t, end.t - .005, end.t)), i = h.i
    const p = add(add(wrist, mul(fore, h.t)), mul(h.side, 1 + (f - 1) * k))
    for (let c = 0; c < 3; c++) P[i * 3 + c] = p[c]
    const share = 1 - smooth(h.t, end.t, end.t + .02), list = []
    for (let c = 0; c < 4; c++) { if (W[i * 4 + c]) list.push([J[i * 4 + c], W[i * 4 + c] / 255 * (1 - share)]); if (W[end.i * 4 + c]) list.push([J[end.i * 4 + c], W[end.i * 4 + c] / 255 * share]) }
    const j = [], w = []; pack(list, j, w)
    for (let c = 0; c < 4; c++) { J[i * 4 + c] = j[c]; W[i * 4 + c] = w[c] }
  }
}

/** Whether quads in the order (ring q, n), (ring q, n+1), (ring q+1, n+1) look outwards. */
function faceOut(P, rings, count, mid, d) {
  const q = rings.length - 3, at = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]
  const centre = rings[q].reduce((a, i) => add(a, mul(at(i), 1 / count)), [0, 0, 0])
  let sum = 0
  for (let n = 0; n < count; n++) {
    const a = at(rings[q][n]), b = at(rings[q][(n + 1) % count]), c = at(rings[q + 1][n])
    sum += dot(cross(sub(b, a), sub(c, a)), sub(a, centre))
  }
  return sum > 0
}

/** Where a ray from the side hits the trunk at height y and depth z, with the weights there. */
function onTrunk({ P, J, W, F, names, chestBone }, k, y, z, towards) {
  const hit = (y, z) => {
    let best = null
    for (let i = 0; i < F.length; i += 3) {
      const a = F[i] * 3, b = F[i + 1] * 3, c = F[i + 2] * 3
      const y0 = P[a + 1], y1 = P[b + 1], y2 = P[c + 1], z0 = P[a + 2], z1 = P[b + 2], z2 = P[c + 2]
      const den = (y1 - y0) * (z2 - z0) - (y2 - y0) * (z1 - z0); if (Math.abs(den) < 1e-12) continue
      const u = ((y - y0) * (z2 - z0) - (y2 - y0) * (z - z0)) / den, v = ((y1 - y0) * (z - z0) - (y - y0) * (z1 - z0)) / den
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue
      const x = P[a] + u * (P[b] - P[a]) + v * (P[c] - P[a])
      if (k * x > 0 && (!best || k * x > k * best.p[0])) best = { p: [x, y, z], corners: [[F[i], 1 - u - v], [F[i + 1], u], [F[i + 2], v]] }
    }
    return best
  }
  // off the side of the trunk: come nearer to the middle until the ray meets it
  let got = null
  for (let t = 0; t <= 1 && !got; t += .1) got = hit(y + (towards - y) * t, z * (1 - .8 * t))
  if (!got) { // nothing that way: the nearest corner of the trunk
    let best = 9
    for (const i of F) { const d = Math.hypot(P[i * 3 + 1] - y, P[i * 3 + 2] - z); if (k * P[i * 3] > .03 && d < best) { best = d; got = { p: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], corners: [[i, 1]] } } }
  }
  const weights = []
  // the foot of the root goes with the trunk alone, never with the first pair's arm
  for (const [i, share] of got.corners) for (let c = 0; c < 4; c++) if (W[i * 4 + c] && !ARMISH.test(names[J[i * 4 + c]])) weights.push([J[i * 4 + c], W[i * 4 + c] / 255 * share])
  const all = weights.reduce((a, x) => a + x[1], 0)
  return { p: got.p, weights: all > .02 ? weights.map(([b, w]) => [b, w / all]) : [[chestBone, 1]] }
}
