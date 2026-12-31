// The hide of the animal parts (our own work, CC0): the head surface made by animals/hide-heads.py placed on the made
// body, the neck that joins it to the trunk, a tail round the tail bones, soft rims round horns, and what of the bones
// stays in sight (teeth, tusks, horns, claws, hooves). Pure numbers: no DOM, no three. Metres, +Y up, +Z front.
import { cutHead, aboveNeck } from './collar.js'
import { lids } from './eyes.js'
import { tube } from './made-parts.js'

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = a => Math.hypot(a[0], a[1], a[2]), unit = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, t) => add(a, mul(sub(b, a), t))
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const at3 = (P, i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]

const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0))
const cache = new WeakMap()
/** The arrays of a ready head surface, in the frame of its skull part. */
export function unpackHide(h) {
  let got = cache.get(h); if (got) return got
  const q = new Uint16Array(bytes(h.p).buffer), P = new Float64Array(q.length)
  for (let i = 0; i < q.length; i++) P[i] = h.lo[i % 3] + q[i] / 65520 * h.size[i % 3]
  const w = bytes(h.w), c = bytes(h.c), t = bytes(h.t)
  got = { P, F: new Uint16Array(bytes(h.f).buffer), w: Float32Array.from(w, v => v / 255), claw: Float32Array.from(c, v => v / 100), tone: Float32Array.from(t, v => (v - 128) / 100),
    show: { skull: bytes(h.show.skull), jaw: bytes(h.show.jaw) }, hard: { skull: bytes(h.hard.skull), jaw: bytes(h.hard.jaw) }, neck: h.neck }
  cache.set(h, got); return got
}

/** A mesh being put together. Weights are lists of [bone, share]. */
function builder(skin) {
  const P = Array.from(skin.P), J = Array.from(skin.J), W = Array.from(skin.W), F = Array.from(skin.F), extra = skin.extra ? Array.from(skin.extra) : null
  const vert = (p, weights, more = [0, 0, 0]) => {
    P.push(p[0], p[1], p[2])
    const sum = new Map(); for (const [b, w] of weights) if (w > 0) sum.set(b, (sum.get(b) ?? 0) + w)
    const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((s, x) => s + x[1], 0) || 1
    let left = 255
    for (let k = 0; k < 4; k++) { const w = k && top[k] ? Math.round(top[k][1] / all * 255) : 0; J.push(top[k]?.[0] ?? 0); W.push(w); left -= w }
    W[W.length - 4] = left
    extra?.push(more[0], more[1], more[2])
    return P.length / 3 - 1
  }
  const weightsOf = (i, share = 1) => { const out = []; for (let k = i * 4; k < i * 4 + 4; k++) if (W[k]) out.push([J[k], W[k] / 255 * share]); return out }
  const extraOf = i => extra ? [extra[i * 3], extra[i * 3 + 1], extra[i * 3 + 2]] : [0, 0, 0]
  const done = () => ({ P: Float32Array.from(P), J: Uint16Array.from(J), W: Uint8Array.from(W), F: Uint32Array.from(F), ...(extra && { extra: Float32Array.from(extra) }) })
  return { P, J, W, F, vert, weightsOf, extraOf, done }
}

// ---------------------------------------------------------------- the head
/** Default place of each eyeball of this animal and how the head surface gives way to eyes of another size or place. */
function eyeRoom(eyes, plain) {
  return p => {
    for (const eye of eyes) {
      const c0 = plain[eye.k > 0 ? 0 : 1], R = eye.base, d = sub(p, c0), rho = len(d) / R
      if (rho > 3.4) continue
      const w = 1 - smooth(rho, 1.45, 3.4), near = Math.min(1, 1.45 / (rho || 1)), c = Math.cos(eye.yaw), s = Math.sin(eye.yaw)
      // the eye's own directions: across, up, out
      const l = [d[0] * c - d[2] * s, d[1], d[2] * c + d[0] * s], k = [eye.a / R - 1, eye.b / R - 1, eye.c / R - 1]
      const g = [l[0] * k[0] * near, l[1] * k[1] * near, l[2] * k[2] * near], move = sub(eye.C, c0)
      p = add(p, mul(add(move, [g[0] * c + g[2] * s, g[1], g[2] * c - g[0] * s]), w))
      // nothing inside the eyeball
      const e = sub(p, eye.C), m = [(e[0] * c - e[2] * s) / eye.a, e[1] / eye.b, (e[2] * c + e[0] * s) / eye.c], q = len(m)
      if (q < 1.08 && q > .2) p = add(eye.C, mul(e, 1.08 / q))
    }
    return p
  }
}

function poseShare(kind, [x, y, z], w) {
  // Each original part's coordinates in metres, before scaling or reshaping.
  // Extend the lip mask around the back corner of the jaw as it swings
  // behind the cheek. These smooth transitions are model-specific estimates.
  const side = Math.abs(x)
  if (kind === 'deer') return Math.max(w, smooth(y, -.058, -.113) * smooth(z, .008, .055) * smooth(z, .165, .12))
  if (kind === 'mandrill' || kind === 'baboon') {
    // Carry the mandrill's chin between the cheeks so the throat does not fold at full opening.
    const chin = kind === 'mandrill' ? smooth(y, -.016, -.052) * smooth(z, .016, .068) * smooth(z, .11, .086) : 0
    const cheek = smooth(side, .01, .044) * smooth(y, .021, -.022) * smooth(z, -.048, -.01) * smooth(z, .085, .035)
    return Math.max(w, chin, cheek)
  }
  // Keep the lining with the jaw but leave the tusk roots and trunk on the skull.
  if (kind === 'mammoth') return Math.max(w, .88 * smooth(y, -.042, -.093) * smooth(z, .034, .076)) * smooth(z, .149, .12)
  if (kind === 'triceratops') return Math.max(w, smooth(side, .04, .073) * smooth(y, .015, -.064) * smooth(z, -.06, -.025) * smooth(z, .121, .069))
  return w
}

// The stag variant works in the original head's frame (millimetres). It is drawn
// on the hide only. The source skull, cached surface and other animals stay intact.
const bell = x => Math.exp(-x * x)
const stagLip = z => -122 - (z - 170) * .248
function stagMuzzle(x, y, z, jaw) {
  // A longer nose above a slightly tucked-in chin. Open the lip edges rather
  // than rotating the jaw here: the two angle controls must still compose.
  const front = smooth(z, 175, 281), snout = smooth(z, 154, 229)
  const edge = smooth(z, 169, 193) * (1 - .28 * smooth(z, 249, 280))
  const lip = bell((y - stagLip(z)) / 31)
  const flare = .32 * snout + .12 * bell((z - 270) / 20)
  const upper = 13 * front + 4 * bell((z - 261) / 13)
  return [x * (1 + flare),
    y + 15 * front + edge * lip * (13 - 21 * jaw) + 6 * jaw * smooth(z, 268, 292),
    z + upper * (1 - jaw) - 14 * front * jaw]
}

function stagFace(p, jaw, extra, i, strength) {
  const [x, y, z] = mul(p, 1000), a = Math.abs(x), side = Math.sign(x)
  const nose = stagMuzzle(x, y, z, jaw)
  // Local coordinates along the slant of the ridge above the eye. Push the
  // outer brow forward and down, keeping the inner rim clear of the eyeball.
  const outer = smooth(a, 41, 76), along = z - 123
  const brow = outer * bell((y - 14 + .43 * along) / 15) * bell(along / 43)
  const socket = bell((y + 10 + .15 * along) / 20) * bell((along - 3) / 31) * smooth(a, 32, 55)
  const cheek = outer * bell((y + 39 + .27 * along) / 13) * bell((along + 1) / 42)
  const temple = bell((a - 69) / 21) * bell((y - 24) / 22) * bell((z - 64) / 28)
  const crest = bell((y - 49 + .94 * (z - 118)) / 24) * bell((z - 126) / 61) * bell(a / 43)
  // Sweep the tips back, with a broad transition into the temple.
  const ear = smooth(a, 68, 156) * smooth(y, 1, 48) * smooth(z, 91, 51)
  nose[0] += side * (strength * (16 * brow + 9 * cheek) + 6 * temple - 4 * socket - 14 * ear)
  nose[1] += -6 * brow + 6 * crest + 3 * temple + 7 * ear
  nose[2] += 7 * brow + 5 * crest - 54 * ear
  const nostril = bell((z - 274) / 12) * bell((y + 113) / 12)
  extra[i + 1] = Math.max(extra[i + 1], .57 * socket, .62 * nostril)
  extra[i + 2] = clamp(extra[i + 2] + .16 * brow + .11 * cheek - 1.5 * socket - .9 * nostril, -1, 1)
  return mul(nose, .001)
}

// Our own tapered, recurved crowns. The lower row sits inside the upper row.
// A root is specified by distance along the snout, half-width and exposed length.
const STAG_TEETH = [
  [[181, 35, 8], [189, 30, 12], [198, 25, 15], [207, 20, 11], [216, 19, 15],
    [225, 20, 13], [236, 21, 29], [247, 20, 14], [256, 20, 17], [264, 15, 13], [269, 9, 12], [271, 3, 10]],
  [[185, 29, 9], [195, 23, 11], [206, 17, 13], [218, 14, 10], [230, 13, 14],
    [242, 13, 12], [254, 13, 18], [264, 8, 13], [276, 10, 12], [283, 4, 12]]
]
function stagTeeth(animal, seed) {
  const out = []
  for (const jaw of [0, 1]) for (const side of [-1, 1]) {
    const sign = jaw ? 1 : -1, map = jaw ? animal.jawMap : animal.map
    for (const [z, x, length] of STAG_TEETH[jaw]) {
      const root = stagMuzzle(side * x, stagLip(z) - sign * 2.7, z, jaw)
      const tall = length * (1 + .1 * Math.sin(seed * 3.1 + z * 2.3 + side))
      const wide = length >= 20 ? 5.7 : Math.min(4.1, x * 1.05)
      // The tip of the chin slopes away beneath the incisors.
      const depth = jaw ? 6 + 11 * smooth(z, 256, 281) : 6
      const path = [-depth, 0, tall * .42, tall * .77, tall].map(d => {
        const t = Math.max(0, d / tall)
        return add(root, [side * (jaw ? .8 : 1.6) * t, sign * d, -t * t * tall * .21])
      })
      const mesh = tube(path, t => wide * [1, .94, .69, .36, .065][t * 4], 9, { flat: .94 })
      for (let i = 0; i < mesh.P.length; i += 3) {
        const v = map(mul(at3(mesh.P, i / 3), .001))
        mesh.P[i] = v[0]; mesh.P[i + 1] = v[1]; mesh.P[i + 2] = v[2]
      }
      out.push({ ...mesh, jaw })
    }
  }
  return out
}

// Sculpt only the soft tissue here. animalHead applies the broad muzzle
// and the lowered ears consistently to every part of the head.
function bullFace(p, extra, i) {
  const [x, y, z] = mul(p, 1000), a = Math.abs(x), side = Math.sign(x)
  const temple = smooth(a, 39, 71), along = z - 125
  const ridge = temple * bell((y - 16 + .35 * along) / 18) * bell(along / 46)
  const socket = smooth(a, 28, 54) * bell((y + 10) / 19) * bell(along / 30)
  const jowl = temple * bell((y + 51) / 33) * bell((z - 117) / 45)
  const poll = bell(a / 48) * bell((y - 56) / 28) * bell((z - 101) / 57)
  // Stretch and recess the existing nostril openings. The roll surrounding
  // each nostril is continuous with the broad, dark nasal pad.
  const dx = (a - 12.5) / 6.4, dy = (y + 112) / 6.8
  const r = Math.hypot(dx, dy), facing = smooth(z, 250, 272)
  const pad = facing * smooth(y, -146, -128) * smooth(y, -86, -101)
  const hole = facing * smooth(r, 1.33, .56)
  const rim = facing * bell((r - 1.4) / .56)
  const nostril = facing * bell(r / 1.7)
  extra[i + 1] = Math.max(extra[i + 1], .47 * socket, .49 * pad + .25 * hole)
  extra[i + 2] = clamp(extra[i + 2] + .16 * ridge - socket - pad * .86 + .1 * rim, -1, 1)
  return mul([x + side * (10 * ridge + 8 * jowl - 2 * socket),
    y + 12 * poll - 5 * ridge + 3.6 * dy * nostril,
    z + 5 * poll + 6 * ridge + 3 * rim - 4.5 * hole], .001)
}

/** The made surface and its per-corner jaw shares, in the same order. `animal` = made.info.animal. */
export function headSurface(hide, animal, eyes, seed = 0, id) {
  const h = unpackHide(hide), n = h.w.length, P = new Float64Array(n * 3), extra = new Float32Array(n * 3)
  const e = animal.eyes, plain = [1, -1].map(k => { const yaw = k * e.yaw, v = e.at; return [k * v[0] - Math.sin(yaw) * e.r * .55, v[1], v[2] - Math.cos(yaw) * e.r * .55] })
  const room = eyeRoom(eyes, plain)
  const bull = id === 'minotaur' && animal.kind === 'deer'
  const stag = !bull && seed > 0 && animal.kind === 'deer', strength = stag ? 1 + .15 * Math.sin(seed * 51.37) : 0
  for (let i = 0; i < n; i++) {
    extra[i * 3 + 1] = h.claw[i]; extra[i * 3 + 2] = h.tone[i]
    const point = at3(h.P, i), q = bull ? bullFace(point, extra, i * 3) : stag ? stagFace(point, h.w[i], extra, i * 3, strength) : point
    const a = animal.map(q), x = h.w[i] ? mix(a, animal.jawMap(q), h.w[i]) : a
    P.set(room(x), i * 3)
  }
  const surface = { P, F: h.F, extra, jawShare: i => poseShare(animal.kind, at3(h.P, i), h.w[i]) }
  if (stag) surface.crowns = stagTeeth(animal, seed)
  return surface
}

/** Lids for eyes that look to the side: the made lids, turned with each eye. */
export function animalLids(eyes, head, open) {
  const list = eyes.map(eye => {
    const m = lids([eye], head, open), c = Math.cos(eye.yaw), s = Math.sin(eye.yaw)
    for (let i = 0; i < m.P.length; i += 3) {
      const x = m.P[i] - eye.C[0], z = m.P[i + 2] - eye.C[2]; m.P[i] = eye.C[0] + x * c + z * s; m.P[i + 2] = eye.C[2] + z * c - x * s
      const nx = m.N[i], nz = m.N[i + 2]; m.N[i] = nx * c + nz * s; m.N[i + 2] = nz * c - nx * s
    }
    return m
  })
  const join = (key, Type) => { const out = new Type(list.reduce((n, m) => n + m[key].length, 0)); let at = 0; for (const m of list) { out.set(m[key], at); at += m[key].length } return out }
  const F = join('F', Uint32Array); let at = list[0].F.length
  for (let k = 1; k < list.length; k++) { const shift = list.slice(0, k).reduce((n, m) => n + m.P.length / 3, 0); for (let i = 0; i < list[k].F.length; i++) F[at++] += shift }
  return { P: join('P', Float32Array), N: join('N', Float32Array), J: join('J', Uint8Array), W: join('W', Uint8Array), F, extra: join('extra', Float32Array) }
}

// ---------------------------------------------------------------- the neck
/** The open rims among the corners from `first` on, each in the direction of the triangle edges; longest first. */
function rims(P, F, first) {
  const key = i => Math.round(P[i * 3] * 2e4) + ',' + Math.round(P[i * 3 + 1] * 2e4) + ',' + Math.round(P[i * 3 + 2] * 2e4)
  const edges = new Map()
  for (let i = 0; i < F.length; i += 3) for (let c = 0; c < 3; c++) {
    const a = F[i + c], b = F[i + (c + 1) % 3]
    if (a >= first && b >= first && key(a) !== key(b)) edges.set(key(a) + '>' + key(b), [key(a), key(b), a])
  }
  const next = new Map()
  for (const [k, [a, b, i]] of edges) if (!edges.has(b + '>' + a)) next.set(a, [b, i])
  const out = []
  while (next.size) {
    const [start] = next.keys(), loop = []
    for (let v = start; next.has(v);) { const [b, i] = next.get(v); next.delete(v); loop.push(i); v = b }
    if (loop.length > 5) out.push(loop)
  }
  return out.sort((a, b) => b.length - a.length)
}

const mix1 = (a, b, t) => a + (b - a) * t

/** The head's hide cut level at height `y`: how far it reaches from (cx, cz) towards the angle `th`. */
function outline({ P, F }, y, cx, cz) {
  const cut = []
  for (let i = 0; i < F.length; i += 3) {
    const ends = []
    for (let c = 0; c < 3; c++) {
      const a = F[i + c] * 3, b = F[i + (c + 1) % 3] * 3, ya = P[a + 1] - y, yb = P[b + 1] - y
      if (ya > 0 !== yb > 0) { const t = ya / (ya - yb); ends.push(P[a] + (P[b] - P[a]) * t - cx, P[a + 2] + (P[b + 2] - P[a + 2]) * t - cz) }
    }
    if (ends.length === 4) cut.push(ends)
  }
  return th => {
    const x = Math.sin(th), z = Math.cos(th)
    let far = 0
    for (const [ax, az, bx, bz] of cut) {
      const sa = ax * z - az * x, sb = bx * z - bz * x
      if (sa > 0 === sb > 0) continue
      const t = sa / (sa - sb), d = (ax + (bx - ax) * t) * x + (az + (bz - az) * t) * z
      if (d > far) far = d
    }
    return far
  }
}

/** Takes the human head off the skin and draws a thick neck from the cut up into the animal head.
 *  `rest`: the unmade skin, `at`: the fifth neck vertebra of the unmade body. */
export function neck(skin, { base, rest, at, made, head, hide, surface }) {
  const before = skin.P.length / 3
  const cut = cutHead(skin, base, i => aboveNeck(rest, i, at))
  const b = builder(cut), loop = rims(b.P, b.F, before)[0]
  if (!loop) return cut
  const h = unpackHide(hide), [ny, nz, rx, rz] = h.neck, A = made.info.animal
  const top = A.map([0, ny, nz]), wx = len(sub(A.map([rx, ny, nz]), top)), wz = len(sub(A.map([0, ny, nz + rz]), top))
  const n = loop.length, pts = loop.map(i => at3(b.P, i)), mid = pts.reduce((s, p) => add(s, mul(p, 1 / n)), [0, 0, 0])
  // the neck's own bones: their places, and which bone each follows
  const bones = [], levels = new Map()
  for (const p of made.info.pieces) {
    if (!(p.kind === 'vertebra' || p.kind === 'facet') || p.level?.[0] !== 'C') continue
    const B = made.bones, e = levels.get(p.level) ?? levels.set(p.level, { y: 0, n: 0, bone: B.J[p.start * 4] }).get(p.level)
    for (let i = p.start; i < p.start + p.count; i++) { bones.push(at3(B.P, i)); e.y += B.P[i * 3 + 1]; e.n++ }
  }
  const spine = [...levels.values()].map(e => ({ y: e.y / e.n, w: [[e.bone, 1]] })).filter(e => e.y > mid[1] - .02 && e.y < top[1] - .015).sort((a, c) => a.y - c.y)
  spine.push({ y: top[1] - .012, w: [[head, 1]] })
  const along = y => {
    let k = 0; while (k < spine.length - 1 && spine[k + 1].y < y) k++
    const a = spine[k], c = spine[Math.min(k + 1, spine.length - 1)], t = c === a ? 0 : clamp((y - a.y) / (c.y - a.y), 0, 1)
    return [...a.w.map(([j, w]) => [j, w * (1 - t)]), ...c.w.map(([j, w]) => [j, w * t])]
  }
  // the direction of every rim corner as seen from above; kept in order round the neck
  let turn = 0
  const angle = pts.map(p => Math.atan2(p[0] - mid[0], p[2] - mid[2]))
  for (let i = 0; i < n; i++) { let d = angle[(i + 1) % n] - angle[i]; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; turn += d }
  const way = turn > 0 ? 1 : -1
  const even = angle.map((a, i) => angle[0] + way * 2 * Math.PI * i / n)
  const off = angle.map((a, i) => { let d = a - even[i]; d = Math.atan2(Math.sin(d), Math.cos(d)); return d })
  const slip = off.reduce((s, d) => s + d / n, 0)
  const length = Math.max(.02, top[1] - mid[1]), count = Math.max(7, Math.ceil(len(sub(top, mid)) / .012))
  let prev = loop
  const ring = (t, centre, radial, lift) => {
    // where the neck meets the head it stays just under the head's hide, so that no ledge shows at the nape
    const under = smooth(t, .6, .95), reach = under ? outline(surface, centre[1] + lift, centre[0], centre[2]) : null
    return loop.map((v, i) => {
    // the neck is near its full thickness well before it reaches the skull
    const p = pts[i], s = smooth(Math.pow(Math.min(1, t), .55), 0, 1), th = angle[i] * (1 - s) + (even[i] + slip) * s + (angle[i] - even[i] - slip > Math.PI ? 2 * Math.PI * s : angle[i] - even[i] - slip < -Math.PI ? -2 * Math.PI * s : 0)
    const r0 = Math.hypot(p[0] - mid[0], p[2] - mid[2]), e = radial(th), r = r0 + (e - r0) * s
    // the muscles at the sides and the nape swell between trunk and skull
    let R = r * (1 + Math.sin(Math.PI * Math.min(1, t)) * (.07 * Math.sin(th) ** 2 + .05 * Math.max(0, -Math.cos(th))))
    const y = centre[1] + (p[1] - mid[1]) * (1 - smooth(t, 0, .8)) + lift
    const D = reach?.(th)
    if (D) R = Math.min(R, mix1(R, Math.max(D - .004, R * .75), under))
    // never inside the neck bones; the hide swells round them in a rounded hump (a thickened neck under a great head)
    const R0 = R
    for (const q of bones) {
      const dy = Math.abs(q[1] - y)
      if (dy > .075) continue
      const dx = q[0] - centre[0], dz = q[2] - centre[2], need = Math.hypot(dx, dz) + .009
      if (need <= R) continue
      const w = smooth(Math.cos(Math.atan2(dx, dz) - th), .3, .9) * (1 - smooth(dy, .016, .075))
      if (R0 + (need - R0) * w > R) R = R0 + (need - R0) * w
    }
    const spineW = along(y), a = smooth(t, 0, .4), ex = b.extraOf(v), front = smooth(Math.cos(th), .2, .9)
    return b.vert([centre[0] + Math.sin(th) * R, y, centre[2] + Math.cos(th) * R],
      [...b.weightsOf(v, 1 - a), ...spineW.map(([j, w]) => [j, w * a])],
      [ex[0] * (1 - smooth(t, 0, .45)), ex[1] * (1 - a), ex[2] * (1 - a) + .7 * front * a])
    })
  }
  const stitch = next => {
    for (let i = 0; i < n; i++) { const a = prev[i], c = prev[(i + 1) % n], d = next[(i + 1) % n], e = next[i]; b.F.push(c, a, e, c, e, d) }
    prev = next
  }
  const ellipse = k => th => k / Math.hypot(Math.sin(th) / wx, Math.cos(th) / wz)
  for (let k = 1; k <= count; k++) { const t = k / count; stitch(ring(t, mix(mid, top, t), ellipse(1), 0)) }
  // on into the head, out of sight, and closed
  for (const [up, k] of [[.012, .76], [.024, .62], [.038, .48], [.052, .3]]) stitch(ring(1, add(top, [0, up, 0]), ellipse(k), 0))
  const lid = b.vert(add(top, [0, .058, 0]), [[head, 1]])
  for (let i = 0; i < n; i++) b.F.push(prev[(i + 1) % n], prev[i], lid)
  return b.done()
}

/** The shape's opening is already in P. Only an extra pose rotation needs a jaw row.
 *  Bind the lips and cheeks in the original head mesh, before tail and horn additions. */
export function withHead(skin, surface, head, jaw) {
  const b = builder(skin), first = b.P.length / 3, n = surface.P.length / 3
  for (let i = 0; i < n; i++) {
    const w = jaw == null ? 0 : surface.jawShare(i)
    b.vert(at3(surface.P, i), w ? [[head, 1 - w], [jaw, w]] : [[head, 1]], at3(surface.extra, i))
  }
  for (const v of surface.F) b.F.push(first + v)
  // Use the existing ivory attribute of the hide. Lower teeth carry the same
  // jaw row as the lip, even while the pose slider is being dragged.
  if (surface.crowns && skin.extra) for (const crown of surface.crowns) {
    const start = b.P.length / 3, bone = crown.jaw && jaw != null ? jaw : head
    for (let i = 0; i < crown.P.length / 3; i++) b.vert(at3(crown.P, i), [[bone, 1]], [0, 2.5, 0])
    for (const v of crown.F) b.F.push(start + v)
  }
  return b.done()
}

// ---------------------------------------------------------------- the leg into the hoof
/** The human foot is taken off above each hoof and drawn anew: leg, a soft rim round the top of the hoof, done. */
export function hoofLegs(skin, { base, made, names }) {
  const hoofs = made.info.pieces.filter(p => p.kind === 'hoof'), B = made.bones
  const sole = p => { let y = 9; for (let i = p.start; i < p.start + p.count; i++) y = Math.min(y, B.P[i * 3 + 1]); return y }
  const leg = names.map(x => /^(foot|toe|heel|nav|cub|cune|ray|tip|lowerleg)/.test(x))
  const floor = Object.fromEntries(hoofs.map(p => [p.side, sole(p)])), before = skin.P.length / 3
  const cut = cutHead(skin, base, i => {
    const y = skin.P[i * 3 + 1], side = skin.P[i * 3] > 0 ? 'L' : 'R'
    let share = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (leg[skin.J[k]]) share += skin.W[k]
    return share > 130 ? floor[side] + .098 - y || 1e-6 : -1
  })
  const b = builder(cut)
  for (const rim of rims(b.P, b.F, before)) {
    const n = rim.length, pts = rim.map(i => at3(b.P, i)), mid = pts.reduce((s, p) => add(s, mul(p, 1 / n)), [0, 0, 0])
    const piece = hoofs.find(p => p.side === (mid[0] > 0 ? 'L' : 'R')), bone = B.J[piece.start * 4], lo = floor[piece.side]
    if (Math.abs(mid[1] - lo - .098) > .03) continue
    // the middle of the hoof's top
    let z0 = 9, z1 = -9, x = 0; for (let i = piece.start; i < piece.start + piece.count; i++) { z0 = Math.min(z0, B.P[i * 3 + 2]); z1 = Math.max(z1, B.P[i * 3 + 2]); x += B.P[i * 3] / piece.count }
    const top = z0 + (z1 - z0) * .31, size = Math.max(.6, (z1 - z0) / .11)
    const angle = pts.map(p => Math.atan2(p[0] - mid[0], p[2] - mid[2]))
    let prev = rim
    const stitch = next => { for (let i = 0; i < n; i++) { const a = prev[i], c = prev[(i + 1) % n], d = next[(i + 1) % n], e = next[i]; b.F.push(c, a, e, c, e, d) } prev = next }
    // [height over the sole, half width, half depth, how far towards the hoof's middle, dark]; the last ring is the sole
    // inside the hoof, out to its toe, so that the skin stands on whatever the hoof stands on
    for (const [up, rx, rz, t, dark, middle = top] of [[.086, .026, .03, .45, 0], [.074, .025, .031, .8, 0], [.066, .031, .039, 1, -.2], [.058, .03, .038, 1, -.45], [.048, .019, .025, 1, -.5], [.02, .021, .034, 1, -.5], [.0004, .028, .05, 1, -.5, z0 + (z1 - z0) * .5]]) {
      stitch(rim.map((v, i) => {
        const p = pts[i], th = angle[i], r0 = Math.hypot(p[0] - mid[0], p[2] - mid[2]), e = size / Math.hypot(Math.sin(th) / rx, Math.cos(th) / rz), ex = b.extraOf(v)
        const r = r0 + (e - r0) * t, cx = mid[0] + (x - mid[0]) * t, cz = mid[2] + (middle - mid[2]) * t
        return b.vert([cx + Math.sin(th) * r, lo + up * size + (p[1] - mid[1]) * (1 - t), cz + Math.cos(th) * r], t < .6 ? [...b.weightsOf(v, .5), [bone, .5]] : [[bone, 1]], [0, 0, ex[2] * (1 - t) + dark * t])
      }))
    }
    const end = b.vert([x, lo + .0004, z0 + (z1 - z0) * .5], [[bone, 1]], [0, 0, -.5])
    for (let i = 0; i < n; i++) b.F.push(prev[(i + 1) % n], prev[i], end)
  }
  return b.done()
}

// ---------------------------------------------------------------- the tail
const DOWN_BACK = [0, -.6, -.8] // the way the tail leaves a standing body
const UNDER = [0, -.8, .6] // what is the front of the hanging tail at rest, seen as it leaves

/** How thick the covered tail is at `s` metres from the sacrum. */
function girth(tail, thick, s) {
  const L = tail.step * tail.radius.length, x = clamp(s / L, 0, 1)
  // a thick tail grows less at its root than along its length, so that the root still fits the hips
  return .007 * thick + .040 * (1 - x) ** 1.35 * Math.min(thick, 1.25 + .2 * thick) * (1 - .1 * Math.max(0, thick - 1.5) * (1 - x))
}

/** A hide tube round the tail bones, widening into the lower back. Returns the skin and the corners whose normals are
 *  those of the body (so that no edge shows). Also sets tail.fat, so that the tail is laid on the floor with its hide. */
export function tailHide(skin, { made, root, names }) {
  const tail = made.info.tail, thick = made.info.recipe.tail.thick, n = tail.radius.length, L = n * tail.step
  const b = builder(skin), O = tail.root, fixed = []
  const d = DOWN_BACK, e2 = UNDER, sides = 22, wide = .066 * Math.min(1.15, Math.sqrt(thick))
  // triangles of the trunk round the root
  const leg = names.map(x => /^(upperleg|lowerleg|foot|toe)/.test(x))
  const near = []
  for (let i = 0; i < b.F.length; i += 3) {
    const t = [b.F[i], b.F[i + 1], b.F[i + 2]]
    if (len(sub(at3(b.P, t[0]), O)) > .24) continue
    if (t.every(v => b.weightsOf(v).reduce((s, [j, w]) => s + (leg[j] ? w : 0), 0) > .65)) continue
    near.push(t)
  }
  const cast = o => {
    let best = null
    for (const t of near) {
      const [a, c, e] = t.map(v => at3(b.P, v)), u = sub(c, a), v = sub(e, a), p = cross(d, v), det = dot(u, p)
      if (Math.abs(det) < 1e-12) continue
      const s = sub(o, a), x = dot(s, p) / det, q = cross(s, u), y = dot(d, q) / det, far = dot(v, q) / det
      if (x < -1e-4 || y < -1e-4 || x + y > 1.0001 || far < 0 || far > .24) continue
      if (!best || far < best.far) if (dot(cross(u, v), d) > 0) best = { far, t, share: [1 - x - y, x, y], normal: unit(cross(u, v)) }
    }
    return best
  }
  const hits = Array.from({ length: sides }, (_, j) => {
    const th = j / sides * 2 * Math.PI, off = add([Math.cos(th) * wide, 0, 0], mul(e2, Math.sin(th) * wide * 1.15))
    const o = add(add(O, off), mul(d, -.07))
    let hit = cast(o)
    if (hit) return { ...hit, p: add(o, mul(d, hit.far)), th }
    let best = 9, v = 0
    const aim = add(add(O, off), mul(d, .045))
    for (const t of near) for (const i of t) { const x = len(sub(at3(b.P, i), aim)); if (x < best) { best = x; v = i } }
    return { p: at3(b.P, v), t: [v, v, v], share: [1, 0, 0], normal: d, th }
  })
  const exit = clamp(hits.reduce((s, h) => s + dot(sub(h.p, O), d) / sides, 0), .015, .13)
  const blend = (h, f) => [0, 1, 2].map(c => h.share[0] * f(h.t[0])[c] + h.share[1] * f(h.t[1])[c] + h.share[2] * f(h.t[2])[c])
  const skinWeights = h => h.t.flatMap((v, k) => b.weightsOf(v, h.share[k]))
  let prev = hits.map(h => { const i = b.vert(add(h.p, mul(h.normal, .0012)), skinWeights(h), blend(h, b.extraOf)); fixed.push([i, h.normal]); return i })
  const stitch = next => {
    for (let j = 0; j < sides; j++) { const a = prev[j], c = prev[(j + 1) % sides], e = next[(j + 1) % sides], f = next[j]; b.F.push(a, c, e, a, e, f) }
    prev = next
  }
  // the tail bones' room in cross section, along the hanging tail
  const bones = []
  for (const p of made.info.pieces) if (p.kind === 'tail') for (let i = p.start; i < p.start + p.count; i++) bones.push(at3(made.bones.P, i))
  const tailW = s => { const f = clamp(s / tail.step - .5, 0, n - 1), i = Math.min(n - 2, Math.floor(f)), t = n > 1 ? f - Math.max(0, i) : 0; return n > 1 ? [[tail.first + i, 1 - t], [tail.first + i + 1, t]] : [[tail.first, 1]] }
  const start = Math.min(exit + .022, L * .5), rings = Math.max(8, Math.ceil((L - start) / .016))
  const ringAt = (s, scale, under = 1) => Array.from({ length: sides }, (_, j) => {
    const th = hits[j].th, y = O[1] - s
    let r = Math.min(girth(tail, thick, s) * scale, Math.max(girth(tail, thick, s), wide * .98))
    // the ridge of the back goes on along the top of the tail
    const top = Math.max(0, -Math.sin(th)) ** 8, tooth = ((s / .05) % 1 + 1) % 1
    const spike = top * (1 - s / L) * .016 * thick * (tooth < .72 ? tooth / .72 : (1 - tooth) / .28)
    for (const q of bones) {
      if (Math.abs(q[1] - y) > .022) continue
      const dx = q[0] - O[0], dz = q[2] - O[2], far = Math.hypot(dx, dz)
      if (far + .006 > r && (dx * Math.cos(th) + dz * Math.sin(th)) / (far || 1) > .88) r = far + .006
    }
    r += spike
    const a = smooth(s, start, start + .1), ex = b.extraOf(prev[j]), low = smooth(Math.sin(th), 0, .8) * under
    return b.vert([O[0] + Math.cos(th) * r, y, O[2] + Math.sin(th) * r], tailW(s), [ex[0] * (1 - a), ex[1] * (1 - a), ex[2] * (1 - a) + .75 * low * a])
  })
  for (let k = 0; k <= rings; k++) {
    const s = start + (L - start) * k / rings, flare = 1 + .45 * (1 - smooth(s, start, start + .09))
    stitch(ringAt(s, flare))
  }
  stitch(ringAt(L + .012, .35))
  const end = b.vert([O[0], O[1] - L - .022, O[2]], tailW(L))
  for (let j = 0; j < sides; j++) b.F.push(prev[j], prev[(j + 1) % sides], end)
  tail.fat = tail.radius.map((r, i) => Math.max(r, girth(tail, thick, (i + .5) * tail.step) * .92))
  return { skin: b.done(), fixed }
}

// ---------------------------------------------------------------- rims and what stays bare
/** Whether p lies inside the closed surfaces of P, F (count of crossings upwards). */
export function inside(p, P, F) {
  let hits = 0
  const x = p[0] + 1.3e-6, z = p[2] + 1.7e-6
  for (let i = 0; i < F.length; i += 3) {
    const a = F[i] * 3, b = F[i + 1] * 3, c = F[i + 2] * 3
    const x0 = P[a] - x, x1 = P[b] - x, x2 = P[c] - x
    if (x0 > 0 && x1 > 0 && x2 > 0 || x0 < 0 && x1 < 0 && x2 < 0) continue
    const z0 = P[a + 2] - z, z1 = P[b + 2] - z, z2 = P[c + 2] - z
    const u = x1 * z2 - x2 * z1, v = x2 * z0 - x0 * z2, w = x0 * z1 - x1 * z0
    if (!(u >= 0 && v >= 0 && w >= 0 || u <= 0 && v <= 0 && w <= 0)) continue
    const s = u + v + w; if (!s) continue
    if ((u * P[a + 1] + v * P[b + 1] + w * P[c + 1]) / s > p[1]) hits += s > 0 ? 1 : -1
  }
  return hits !== 0
}

/** A roll of hide where each horn comes out. */
export function hornRims(skin, { made, head }) {
  const horns = made.info.pieces.filter(p => p.kind === 'horn')
  if (!horns.length) return skin
  const b = builder(skin), B = made.bones, sides = made.info.recipe.horns.kind === 'antlers' ? 10 : 12
  for (const piece of horns) {
    const centre = k => { const p = [0, 0, 0]; for (let j = 0; j < sides; j++) for (let c = 0; c < 3; c++) p[c] += B.P[(piece.start + k * sides + j) * 3 + c] / sides; return p }
    const count = Math.floor(piece.count / sides)
    // the last place along the horn that is still under the skin, going out from its root
    let k = 0
    while (k + 2 < Math.min(count, 14) && inside(centre(k + 1), b.P, b.F)) k++
    let a = centre(k), c = centre(k + 1)
    for (let step = 0; step < 6; step++) { const m = mix(a, c, .5); if (inside(m, b.P, b.F)) a = m; else c = m }
    const at = a, axis = unit(sub(centre(k + 1), centre(k)))
    const r = len(sub(at3(B.P, piece.start + k * sides), centre(k)))
    const u = unit(cross(axis, Math.abs(axis[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), v = cross(axis, u)
    const path = Array.from({ length: 19 }, (_, i) => { const t = i / 18 * 2 * Math.PI; return add(at, add(mul(u, Math.cos(t) * (r + .002)), mul(v, Math.sin(t) * (r + .002)))) })
    const ring = tube(path, () => Math.max(.0045, r * .42), 8), first = b.P.length / 3
    for (let i = 0; i < ring.P.length / 3; i++) b.vert(at3(ring.P, i), [[head, 1]], [0, 0, -.25])
    for (const f of ring.F) b.F.push(first + f)
  }
  return b.done()
}

/** What of the made bones stays in sight on the covered body, drawn as horn. extra: 0 ivory (teeth, tusks), 1 dark horn. */
export function bareParts(made, hide, N, seed = 0, id) {
  const B = made.bones, F = [], tone = new Float32Array(B.P.length / 3), show = hide && unpackHide(hide).show
  const bull = id === 'minotaur' && made.info.animal?.kind === 'deer'
  for (const m of made.info.pieces) {
    const own = m.animal && (m.kind === 'skull' || m.kind === 'jaw')
    if (own && !bull && seed > 0 && made.info.animal.kind === 'deer') continue // replaced by the stag crowns
    if (!(own || /^(horn|fingerclaw|toeclaw|hoof)$/.test(m.kind))) continue
    if (!own) tone.fill(m.kind === 'hoof' ? 1 : .75, m.start, m.start + m.count)
    else if (made.info.animal.kind === 'triceratops') tone.fill(.45, m.start, m.start + m.count)
    if (bull && m.kind === 'horn' && made.info.recipe.horns.kind === 'straight') {
      // Dark tips and a pale band below them, following the horn's growth.
      for (let i = 0; i < m.count; i++) {
        const t = i === m.count - 2 ? 0 : Math.floor(i / 12) / 36
        tone[m.start + i] = .72 - .47 * smooth(t, .08, .55) + .74 * smooth(t, .62, .94)
      }
    }
    for (let t = 0; t < m.tris; t++) {
      if (own && !(show?.[m.kind][t >> 3] & 1 << (t & 7))) continue
      F.push(B.F[m.tri + t * 3], B.F[m.tri + t * 3 + 1], B.F[m.tri + t * 3 + 2])
    }
  }
  return F.length ? { P: B.P.slice(), N, J: B.J, W: B.W, F: Uint32Array.from(F), extra: tone } : null
}
