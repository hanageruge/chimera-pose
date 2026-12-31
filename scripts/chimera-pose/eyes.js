// Eyes made in code (our own work, CC0): eyeballs in the orbits, lids for the hide look, and the room the skin and
// the skull make for them. Pure, no DOM, no three. Lengths in metres, +Y up, +Z front.

const side = (lo, hi, def) => ({ lo, hi, def, sides: true })
export const IRIS = { amber: '#d9961e', red: '#c2301c', ice: '#7fc4e8', moss: '#8ca02c', violet: '#9560d6', black: '#241d1a' }
export const PUPILS = ['slit', 'round', 'bar']
export const EYE_SCHEMA = {
  show: { lo: 0, hi: 1, def: 1, int: true, toggle: true },
  size: side(.3, 3, 1),
  shape: side(-1, 1, 0), // -1 tall and thin, 0 round, 1 wide and thin
  bulge: side(0, 1, 0),
  gap: { lo: .7, hi: 1.8, def: 1 },
  pupil: side(.4, 2, 1),
  kind: { list: PUPILS, def: 'slit' },
  iris: { list: Object.keys(IRIS), def: 'amber', swatch: IRIS }
}

/** 'Surprise me'. Only draws from `rnd` after the body has been drawn, so old seeds keep their skeleton. */
export function randomEyes(out, rnd) {
  if (rnd() < .3) return
  const two = x => Math.round(x * 100) / 100, pick = (lo, hi) => two(lo + (hi - lo) * rnd()), one = list => list[Math.floor(rnd() * list.length)]
  const e = { size: rnd() < .7 ? pick(1.2, 2.4) : pick(.45, .8), iris: one(Object.keys(IRIS)), kind: one(PUPILS) }
  if (rnd() < .45) e.shape = pick(-.8, .8)
  if (rnd() < .3) e.bulge = pick(.2, .8)
  if (rnd() < .25) e.gap = pick(1.15, 1.5)
  out.eyes = e
}

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const R0 = .0135 // radius of the standard eyeball
const RIM = 66 * Math.PI / 180 // beyond this angle from the line of sight the skin lies on the eyeball

/** Where the two eyes are on this made body, at rest. `std`: the eyes part of the body file (only its box is used). */
export function eyeLayout(made, std) {
  const e = made.info.recipe.eyes, head = made.info.jaw.head
  if (made.info.animal) return socketEyes(made.info.animal.eyes, e)
  const c0 = [std.size[0] / 2 - .0145, std.lo[1] + std.size[1] / 2, std.lo[2] + std.size[2] - R0]
  const eyes = ['L', 'R'].map((s, i) => {
    const k = i ? -1 : 1, from = [k * c0[0], c0[1], c0[2]], at = head(from)
    const rate = d => { const hi = head(from.map((v, c) => c === d ? v + .008 : v)), lo = head(from.map((v, c) => c === d ? v - .008 : v)); return Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / .016 }
    const sx = rate(0), sy = rate(1), sz = rate(2), grow = Math.sqrt(sx * sy), r = R0 * grow * e.size[s], shape = e.shape[s]
    const a = r * (1 + Math.min(0, shape) * .68), b = r * (1 - Math.max(0, shape) * .68), c = Math.min(Math.max(a, b), 1.15 * Math.sqrt(a * b))
    const front = at[2] + R0 * sz - .002 * sz + (c - R0 * sz) * .3 + e.bulge[s] * c * 1.1
    return { s, k, from, at, a, b, c, base: R0 * grow, size: e.size[s], pupil: e.pupil[s], C: [at[0] * e.gap, at[1] + Math.max(0, b - R0 * sy) * .2, front - c] }
  })
  // big eyes must not run into each other: push them apart, and a little back round the head
  const [l, r] = eyes, need = (l.a + r.a) * 1.16 + .002, have = l.C[0] - r.C[0]
  if (have < need) for (const eye of eyes) { eye.C[0] += eye.k * (need - have) / 2; eye.C[2] -= (need - have) * .16 }
  return eyes
}

/** Eyeballs of an animal head: in its own sockets, sized by them, looking the way they open. */
function socketEyes({ at, r, yaw }, e) {
  return ['L', 'R'].map((s, i) => {
    const k = i ? -1 : 1, size = r * e.size[s], shape = e.shape[s], way = [k * Math.sin(yaw), 0, Math.cos(yaw)]
    const a = size * (1 + Math.min(0, shape) * .68), b = size * (1 - Math.max(0, shape) * .68), c = Math.min(Math.max(a, b), 1.15 * Math.sqrt(a * b))
    const out = e.bulge[s] * c * 1.1 - c * .55
    const from = [k * at[0] * e.gap, at[1], at[2]]
    return { s, k, at: from, a, b, c, yaw: k * yaw, base: r, size: e.size[s], pupil: e.pupil[s], C: from.map((v, d) => v + way[d] * out) }
  })
}

const grid = (rows, cols, at, close) => {
  const P = [], F = []
  for (let i = 0; i <= rows; i++) for (let j = 0; j < cols; j++) P.push(...at(i, j))
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = i * cols + j, b = i * cols + (j + 1) % cols, c = a + cols, d = b + cols
    F.push(a, c, b, b, c, d)
  }
  return { P, F }
}
function join(list, head) {
  const n = list.reduce((s, m) => s + m.P.length / 3, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), extra = new Float32Array(n * list[0].size), F = []
  let at = 0
  for (const m of list) { P.set(m.P, at * 3); N.set(m.N, at * 3); extra.set(m.extra, at * m.size); for (const i of m.F) F.push(at + i); at += m.P.length / 3 }
  const J = new Uint8Array(n * 4), W = new Uint8Array(n * 4)
  for (let i = 0; i < n; i++) { J[i * 4] = head; W[i * 4] = 255 }
  return { P, N, J, W, F: Uint32Array.from(F), extra }
}

/** The eyeballs. extra: for each corner its place on the eye as seen from in front (x, y, forward) and the pupil's size. */
export function eyeballs(eyes, head) {
  return join(eyes.map(eye => {
    const ROWS = 22, COLS = 32, N = [], extra = [], m = Math.min(eye.a, eye.b)
    const c = Math.cos(eye.yaw ?? 0), s = Math.sin(eye.yaw ?? 0), turn = v => eye.yaw ? [v[0] * c + v[2] * s, v[1], v[2] * c - v[0] * s] : v
    const mesh = grid(ROWS, COLS, (i, j) => {
      const t = i / ROWS * Math.PI, p = j / COLS * 2 * Math.PI, u = [Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)]
      const n = [u[0] / eye.a, u[1] / eye.b, u[2] / eye.c], l = Math.hypot(...n); N.push(...turn([n[0] / l, n[1] / l, n[2] / l]))
      // the iris stays a circle on a slim eye
      extra.push(u[0] * eye.a / m, u[1] * eye.b / m, u[2], eye.pupil)
      const p3 = turn([u[0] * eye.a, u[1] * eye.b, u[2] * eye.c])
      return [eye.C[0] + p3[0], eye.C[1] + p3[1], eye.C[2] + p3[2]]
    })
    return { ...mesh, N, extra, size: 4 }
  }), head)
}

/** Point of the eyeball's surface: `t` from the line of sight, `p` round it, `q` times the radius. */
const on = (eye, t, p, q) => [eye.C[0] + Math.sin(t) * Math.cos(p) * eye.a * q, eye.C[1] + Math.sin(t) * Math.sin(p) * eye.b * q, eye.C[2] + Math.cos(t) * eye.c * q]

/** Thick lids lying on the eyeball (hide look). open false: shut. extra: cover, claw, tone as on the skin. */
export function lids(eyes, head, open) {
  const deg = Math.PI / 180
  return join(eyes.map(eye => {
    const COLS = 40
    const inner = p => {
      const x = Math.cos(p), y = Math.sin(p)
      return open ? 1 / Math.hypot(x / (57 * deg), y / ((y > 0 ? 36 : 42) * deg)) : 1.5 * deg
    }
    // from the edge of the opening over the thick of the lid and on round the back, so that a big eye sits in a socket of hide; [share towards the rim, extra angle, radius]
    const rings = open ? [[0, -3, .97], [0, 0, 1.045], [.18, 1, 1.11], [.5, 0, 1.14], [.85, 0, 1.12], [1, 5, 1.09], [1, 14, 1.045], [1, 42, 1.035], [1, 75, 1.025], [1, 105, 1.01]]
      : [[0, 0, 1.05], [.04, 0, 1.075], [.12, 0, 1.07], [.5, 0, 1.11], [.85, 0, 1.11], [1, 5, 1.09], [1, 14, 1.045], [1, 42, 1.035], [1, 75, 1.025], [1, 105, 1.01]]
    const mesh = grid(rings.length - 1, COLS, (i, j) => {
      const p = j / COLS * 2 * Math.PI, [f, more, q] = rings[i], from = inner(p)
      // the upper lid is heavier
      return on(eye, from + (RIM - from) * f + more * deg, p, q + (Math.sin(p) > 0 && i > 1 && i < 5 ? .035 * Math.sin(p) : 0))
    })
    const N = new Float32Array(mesh.P.length), P = mesh.P
    for (let i = 0; i < mesh.F.length; i += 3) {
      const [a, b, c] = [mesh.F[i] * 3, mesh.F[i + 1] * 3, mesh.F[i + 2] * 3], u = [0, 1, 2].map(d => P[b + d] - P[a + d]), v = [0, 1, 2].map(d => P[c + d] - P[a + d])
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      for (const k of [a, b, c]) for (let d = 0; d < 3; d++) N[k + d] += n[d]
    }
    for (let i = 0; i < N.length; i += 3) {
      let l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1
      if ((P[i] - eye.C[0]) * N[i] + (P[i + 1] - eye.C[1]) * N[i + 1] + (P[i + 2] - eye.C[2]) * N[i + 2] < 0) l = -l
      for (let d = 0; d < 3; d++) N[i + d] /= l
    }
    const extra = []; for (let i = 0; i < rings.length; i++) for (let j = 0; j < COLS; j++) extra.push(0, 0, i < 2 ? -1 : i < 5 ? -.35 : -.1)
    return { ...mesh, N, extra, size: 3 }
  }), head)
}

/** Opens the face to the eyes' size and shape, in place. `P`: the made skin, `S`: the same corners of the unmade skin. */
export function faceRoom(eyes, P, S, shut) {
  for (const eye of eyes) {
    const f = clamp(eye.a / eye.base, .3, 1.7), g = clamp(eye.b / eye.base, .3, 1.7), most = Math.max(f, g)
    const far = 2.6 + 2 * Math.max(0, most - 1), dx = eye.C[0] - eye.at[0], dy = eye.C[1] - eye.at[1], dz = eye.C[2] + eye.c - (eye.at[2] + eye.base)
    const reach = R0 * (far + 1)
    for (let i = 0; i < S.length; i += 3) {
      const ux = S[i] - eye.from[0], uy = S[i + 1] - eye.from[1], uz = S[i + 2] - eye.from[2]
      if (Math.abs(ux) > reach || Math.abs(uy) > reach || uz < -.012 || uz > .05 || S[i] * eye.k < -.004) continue
      const rho = Math.hypot(ux / R0, uy / (R0 * .8))
      if (rho > far) continue
      // first the lids of the file grow or shrink with the eye and move with it
      const w = 1 - smooth(rho, 1.25, far), near = Math.min(1, 1.25 / (rho || 1)), mid = smooth(S[i] * eye.k, -.002, .008)
      P[i] += w * mid * (dx + (f - 1) * (P[i] - eye.at[0]) * near)
      P[i + 1] += w * (dy + (g - 1) * (P[i + 1] - eye.at[1]) * near)
      P[i + 2] += w * dz * .8
      // then nothing may cut into the eyeball or hang in front of it
      const nx = (P[i] - eye.C[0]) / eye.a, ny = (P[i + 1] - eye.C[1]) / eye.b, nz = (P[i + 2] - eye.C[2]) / eye.c
      let q = Math.hypot(nx, ny, nz), t = Math.acos(clamp(nz / (q || 1), -1, 1))
      const p = Math.atan2(ny, nx)
      if (rho < 1.2) { t = RIM + .09; q = .86 } // the lids and the pocket behind them go inside, under the new lids
      else if (t < RIM && q < 2) { t = RIM + .05; q = 1.05 }
      else if (q < 1.05 && t < 2.1) q = 1.05
      else continue
      const to = on(eye, t, p, q)
      P[i] = to[0]; P[i + 1] = to[1]; P[i + 2] = to[2]
    }
  }
}

/** Big eyes: the orbits of the skull widen with them, in place. */
export function skullRoom(eyes, P, pieces) {
  for (const m of pieces) {
    if (m.kind !== 'skull' || m.animal) continue
    for (const eye of eyes) {
      const k = clamp(Math.max(eye.a, eye.b) / eye.base, 1, 2.2)
      if (k < 1.08) continue
      for (let i = m.start * 3; i < (m.start + m.count) * 3; i += 3) {
        const x = P[i] - eye.at[0], y = P[i + 1] - eye.at[1], z = P[i + 2] - eye.at[2], unit = eye.base
        if (z < -1.2 * unit || P[i] * eye.k < 0) continue
        const rho = Math.hypot(x, y) / unit, far = 2.2 + 1.6 * (k - 1)
        if (rho < far) {
          const w = 1 - smooth(rho, 1.3, far), near = Math.min(1, 1.3 / (rho || 1)), grow = 1 + (Math.min(k, 1.7) - 1) * near * w * smooth(z, -1.2 * unit, -.2 * unit)
          P[i] = eye.at[0] + x * grow + (eye.C[0] - eye.at[0]) * w
          P[i + 1] = eye.at[1] + y * grow
        }
      }
    }
  }
}
