;(() => {
const noWorker = () => { try { return /[?&]noworker/.test(location.search) } catch { return false } }
const startWorker = (url, receive) => new Promise((done, fail) => {
  if (noWorker()) return fail()
  const w = new Worker(url), t = setTimeout(fail, 20000)
  w.onerror = () => { clearTimeout(t); fail() }
  w.onmessage = e => { if (e.data.type !== 'ready') return; clearTimeout(t); w.onmessage = m => receive(m.data); w.onerror = x => receive({ type: 'error', message: x.message }); done({ post: (m, give) => w.postMessage(m, give) }) }
})
const onPage = receive => { const run = globalThis.monsterEngine(m => setTimeout(() => receive(m))); return { post: m => setTimeout(() => run(m), 16) } }
const addScript = props => new Promise((done, fail) => { const s = Object.assign(document.createElement('script'), props); s.onload = done; s.onerror = fail; document.head.append(s); if (!props.src) done() })

const get = async f => { const r = await fetch(new URL(f, document.baseURI)); if (!r.ok) throw Error(f); return r.arrayBuffer() }
globalThis.monsterHost = {
  data: sex => get('data/' + sex + '.bin'),
  poses: async () => JSON.parse(await new Response(new Blob([await get('data/poses.bin')]).stream().pipeThrough(new DecompressionStream('gzip'))).text()),
  engine: async receive => { try { return await startWorker('worker.js', receive) } catch { await addScript({ src: 'worker.js' }); return onPage(receive) } }
}
})()
;(() => {
const __m = {}, __c = {}
const __req = n => { if (n === 'three') return THREE; let e = __c[n]; if (!e) { e = __c[n] = {}; __m[n](e) } return e }
__m['spine.js'] = exports => {
const TRUNK_BONES = ['L5', 'L4', 'L3', 'L2', 'L1', 'T12', 'T11', 'T10', 'T9', 'T8', 'T7', 'T6', 'T5', 'T4', 'T3', 'T2', 'T1'], NECK_BONES = ['C7', 'C6', 'C5', 'C4', 'C3', 'C2', 'C1', 'skull']
const to = (sum, ...a) => { const s = a.reduce((x, y) => x + y); return a.map(x => x * sum / s) }
const TRUNK = {
  fore: { known: 'total', by: [...to(60, 1.12, 1.08, 1, .93, .87), ...to(8, 1.3, 1.3, 1, .8, .6, .5, .5, .5, .5, .4, .3, .3)] },
  back: { known: 'drawn', by: [...to(35, 1.6, 1, .9, .8, .7), ...to(15, 1.6, 1.6, 1.3, 1, .8, .6, .6, .6, .6, .5, .4, .4)] },
  turn: { known: 'measured', by: [...to(8.1, 1, 1, 1, 1, 1), ...to(24.9, .5, 1.3, 2.6, 2.7, 2.5, 2.3, 1.9, 1.8, 1.6, 1.4, 1.6, 1.2)] },
  side: { known: 'measured', by: [...to(19.9, .5, .9, 1.2, 1.2, 1.2), ...to(15.6, 2.2, 2.3, 1.8, 1.6, 1.3, 1.7, 1.1, .8, .9, 1.4, 1.3, 1.4)] } // lumbar part drawn
}
const NECK = {
  fore: { known: 'drawn', by: to(100, 7, 12, 14, 13, 11, 8, 15, 20) }, back: { known: 'drawn', by: to(100, 7, 12, 14, 13, 11, 8, 15, 20) },
  turn: { known: 'measured', by: [1.5, 1.6, 4, 4.6, 4.5, 2.2, 36.2, 1.7] }, side: { known: 'drawn', by: to(100, 9, 14, 16, 16, 12, 8, 13, 12) }
}
const upTo = row => { const all = row.by.reduce((a, b) => a + b); let s = 0; return row.by.map(x => (s += x) / all) }
const measured = (n, i) => i === 1 || i === 2 && n[0] === 'T'

Object.assign(exports, { NECK, NECK_BONES, TRUNK, TRUNK_BONES, measured, upTo })
}
__m['eyes.js'] = exports => {

const side = (lo, hi, def) => ({ lo, hi, def, sides: true })
const IRIS = { amber: '#d9961e', red: '#c2301c', ice: '#7fc4e8', moss: '#8ca02c', violet: '#9560d6', black: '#241d1a' }
const PUPILS = ['slit', 'round', 'bar']
const EYE_SCHEMA = {
  show: { lo: 0, hi: 1, def: 1, int: true, toggle: true },
  size: side(.3, 3, 1),
  shape: side(-1, 1, 0), // -1 tall and thin, 0 round, 1 wide and thin
  bulge: side(0, 1, 0),
  gap: { lo: .7, hi: 1.8, def: 1 },
  pupil: side(.4, 2, 1),
  kind: { list: PUPILS, def: 'slit' },
  iris: { list: Object.keys(IRIS), def: 'amber', swatch: IRIS }
}

function randomEyes(out, rnd) {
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

function eyeLayout(made, std) {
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
  const [l, r] = eyes, need = (l.a + r.a) * 1.16 + .002, have = l.C[0] - r.C[0]
  if (have < need) for (const eye of eyes) { eye.C[0] += eye.k * (need - have) / 2; eye.C[2] -= (need - have) * .16 }
  return eyes
}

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

function eyeballs(eyes, head) {
  return join(eyes.map(eye => {
    const ROWS = 22, COLS = 32, N = [], extra = [], m = Math.min(eye.a, eye.b)
    const c = Math.cos(eye.yaw ?? 0), s = Math.sin(eye.yaw ?? 0), turn = v => eye.yaw ? [v[0] * c + v[2] * s, v[1], v[2] * c - v[0] * s] : v
    const mesh = grid(ROWS, COLS, (i, j) => {
      const t = i / ROWS * Math.PI, p = j / COLS * 2 * Math.PI, u = [Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)]
      const n = [u[0] / eye.a, u[1] / eye.b, u[2] / eye.c], l = Math.hypot(...n); N.push(...turn([n[0] / l, n[1] / l, n[2] / l]))
      extra.push(u[0] * eye.a / m, u[1] * eye.b / m, u[2], eye.pupil)
      const p3 = turn([u[0] * eye.a, u[1] * eye.b, u[2] * eye.c])
      return [eye.C[0] + p3[0], eye.C[1] + p3[1], eye.C[2] + p3[2]]
    })
    return { ...mesh, N, extra, size: 4 }
  }), head)
}

const on = (eye, t, p, q) => [eye.C[0] + Math.sin(t) * Math.cos(p) * eye.a * q, eye.C[1] + Math.sin(t) * Math.sin(p) * eye.b * q, eye.C[2] + Math.cos(t) * eye.c * q]

function lids(eyes, head, open) {
  const deg = Math.PI / 180
  return join(eyes.map(eye => {
    const COLS = 40
    const inner = p => {
      const x = Math.cos(p), y = Math.sin(p)
      return open ? 1 / Math.hypot(x / (57 * deg), y / ((y > 0 ? 36 : 42) * deg)) : 1.5 * deg
    }
    const rings = open ? [[0, -3, .97], [0, 0, 1.045], [.18, 1, 1.11], [.5, 0, 1.14], [.85, 0, 1.12], [1, 5, 1.09], [1, 14, 1.045], [1, 42, 1.035], [1, 75, 1.025], [1, 105, 1.01]]
      : [[0, 0, 1.05], [.04, 0, 1.075], [.12, 0, 1.07], [.5, 0, 1.11], [.85, 0, 1.11], [1, 5, 1.09], [1, 14, 1.045], [1, 42, 1.035], [1, 75, 1.025], [1, 105, 1.01]]
    const mesh = grid(rings.length - 1, COLS, (i, j) => {
      const p = j / COLS * 2 * Math.PI, [f, more, q] = rings[i], from = inner(p)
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

function faceRoom(eyes, P, S, shut) {
  for (const eye of eyes) {
    const f = clamp(eye.a / eye.base, .3, 1.7), g = clamp(eye.b / eye.base, .3, 1.7), most = Math.max(f, g)
    const far = 2.6 + 2 * Math.max(0, most - 1), dx = eye.C[0] - eye.at[0], dy = eye.C[1] - eye.at[1], dz = eye.C[2] + eye.c - (eye.at[2] + eye.base)
    const reach = R0 * (far + 1)
    for (let i = 0; i < S.length; i += 3) {
      const ux = S[i] - eye.from[0], uy = S[i + 1] - eye.from[1], uz = S[i + 2] - eye.from[2]
      if (Math.abs(ux) > reach || Math.abs(uy) > reach || uz < -.012 || uz > .05 || S[i] * eye.k < -.004) continue
      const rho = Math.hypot(ux / R0, uy / (R0 * .8))
      if (rho > far) continue
      const w = 1 - smooth(rho, 1.25, far), near = Math.min(1, 1.25 / (rho || 1)), mid = smooth(S[i] * eye.k, -.002, .008)
      P[i] += w * mid * (dx + (f - 1) * (P[i] - eye.at[0]) * near)
      P[i + 1] += w * (dy + (g - 1) * (P[i + 1] - eye.at[1]) * near)
      P[i + 2] += w * dz * .8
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

function skullRoom(eyes, P, pieces) {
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

Object.assign(exports, { EYE_SCHEMA, IRIS, PUPILS, eyeLayout, eyeballs, faceRoom, lids, randomEyes, skullRoom })
}
__m['limbs.js'] = exports => {

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = a => Math.sqrt(dot(a, a)), unit = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, t) => add(a, mul(sub(b, a), t))
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }

const room = pairs => 1 + .28 * (pairs - 1)
const DROP = .15, IN = [1, .86, .76], BACK = .016
const ARM_BONES = ['clavicle', 'shoulder01', 'bladebone', 'collarbone', 'upperarm01', 'upperarm02', 'armbone', 'midarm', 'lowerarm01', 'lowerarm02', 'ulnabone', 'radiusbone', 'wrist',
  ...[1, 2, 3, 4, 5].flatMap(f => [1, 2, 3].map(j => `finger${f}-${j}`))]
const ARM_PIECES = ['collarbone', 'bladebone', 'armbone', 'ulnabone', 'radiusbone', 'wrist', 'finger', 'fingerclaw']
const HELPS = [.25, .5, .75] // bones between trunk and upper arm, for the root of an added arm

const R_STD = .0095
function fingerList(count) {
  const m = count - 1
  return Array.from({ length: m }, (_, k) => {
    const u = m <= 4 ? k : 3 * k / (m - 1), a = Math.floor(u + 1e-9), t = u - a < 1e-6 ? 0 : u - a
    return { k, u, a: a + 2, b: (t ? a + 1 : a) + 2, t, src: Math.min(3, Math.round(u)) + 2 }
  })
}
const GIRTH = m => m <= 4 ? 1 : [.9, .85, .8][m - 5]

function handPlan(data, count, s = 'L') {
  const B = Object.fromEntries(data.bones.map(b => [b.name, b])), H = n => B[n + '.' + s].head
  const wrist = H('wrist'), K = [2, 3, 4, 5].map(f => H(`finger${f}-1`)), mid = K.reduce((a, p) => add(a, mul(p, .25)), [0, 0, 0])
  const along = unit(sub(mid, wrist)), w0 = sub(K[0], K[3]), across = unit(sub(w0, mul(along, dot(w0, along)))), normal = unit(cross(along, across))
  const x = p => dot(sub(p, wrist), across), xs = K.map(x), centre = x(mid)
  const list = fingerList(count), m = list.length, girth = GIRTH(m)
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
function turnBetween(a, b) {
  const axis = cross(a, b), s = len(axis), c = dot(a, b)
  if (s < 1e-6) return null
  const k = mul(axis, 1 / s)
  return v => add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)))
}
const turned = (f, v) => f.turn ? f.turn(v) : v
const thumbPoint = (f, p) => add(p, mul(sub(f.knuckle, f.from), smooth(dot(sub(p, f.from), f.reach) / dot(f.reach, f.reach), 0, .9)))
const onSource = (f, p) => add(f.from, f.unturn ? f.unturn(sub(p, f.knuckle)) : sub(p, f.knuckle))
const fingerBone = (f, j, s) => `fx${f.k}-${j}.${s}`
const fingerBones = (count, s) => ['T', ...fingerList(count).map(f => f.k)].flatMap(k => [1, 2, 3].map(j => `fx${k}-${j}.${s}`))

function palmPoint(plan, f, p) {
  const t = dot(sub(p, plan.wrist), plan.along) / dot(sub(f.from, plan.wrist), plan.along)
  return add(p, mul(sub(f.knuckle, f.from), smooth(t, .15, .95)))
}

function cone(n, a, b, ra, rb, flat = 1) {
  const squash = p => add(p, mul(n, dot(p, n) * (flat - 1))), A = squash(a), d = sub(squash(b), A), L = dot(d, d) || 1e-12
  return p => {
    const x = p[0] + n[0] * (p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) * (flat - 1), y = p[1] + n[1] * (p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) * (flat - 1), z = p[2] + n[2] * (p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) * (flat - 1)
    const t = clamp(((x - A[0]) * d[0] + (y - A[1]) * d[1] + (z - A[2]) * d[2]) / L, 0, 1)
    return Math.hypot(x - A[0] - d[0] * t, y - A[1] - d[1] * t, z - A[2] - d[2] * t) - (ra + (rb - ra) * t)
  }
}
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h) }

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
function relax(P, F, rounds) {
  const link = Array.from({ length: P.length / 3 }, () => new Set())
  for (let i = 0; i < F.length; i += 3) for (let c = 0; c < 3; c++) { link[F[i + c]].add(F[i + (c + 1) % 3]); link[F[i + (c + 1) % 3]].add(F[i + c]) }
  for (let r = 0; r < rounds; r++) {
    const was = P.slice()
    link.forEach((l, a) => { for (let d = 0; d < 3; d++) { let s = 0; for (const b of l) s += was[b * 3 + d]; P[a * 3 + d] = (was[a * 3 + d] + s / l.size) / 2 } })
  }
}

const handCache = new WeakMap()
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

function pack(list, J, W) {
  const sum = new Map(); for (const [b, w] of list) if (w > 0) sum.set(b, (sum.get(b) ?? 0) + w)
  const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((a, x) => a + x[1], 0) || 1
  let left = 255; const out = [0, 0, 0, 0], ids = [0, 0, 0, 0]
  for (let k = 3; k >= 0; k--) { const x = top[k]; ids[k] = x ? x[0] : 0; out[k] = k ? x ? Math.round(x[1] / all * 255) : 0 : left; left -= out[k] }
  J.push(...ids); W.push(...out)
}
const ARMISH = /^(upperarm0|lowerarm0|wrist|finger|midarm|armbone|ulnabone|radiusbone|fx)/

function growSkin(skin, made) {
  const L = made.info.limbs
  if (!L) return skin
  const names = L.names, ix = L.ix
  const P = Array.from(skin.P), J = Array.from(skin.J), W = Array.from(skin.W)
  let F = Array.from(skin.F)
  const point = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]
  const weightOf = (i, test) => { let a = 0, t = 0; for (let k = i * 4; k < i * 4 + 4; k++) { if (!W[k]) continue; t += W[k]; if (test(names[J[k]])) a += W[k] } return a / (t || 1) }
  const froms = Array.from({ length: P.length / 3 }, (_, i) => i), claw = [] // the corner each one was made from, for its colours
  const push = (p, list, a = -1) => { P.push(p[0], p[1], p[2]); pack(list, J, W); froms.push(a < 0 ? -1 : froms[a]); return P.length / 3 - 1 }

  if (L.fingers !== 5) for (const s of 'LR') {
    const side = L.sides[s], wrist = side.wristAt, fore = unit(sub(wrist, side.elbowAt)), n = P.length / 3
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

  if (L.pairs > 1) {
    const n = P.length / 3
    const chestBone = ix.spine01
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
      const front = [0, 0, 1], e2 = unit(sub(front, mul(axis, dot(front, axis)))), e1 = unit(cross(e2, axis)), out = e1[0] * k < 0 ? mul(e1, -1) : e1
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

function fitWrist({ P, J, W, F, names }, s, wrist, fore, start) {
  const point = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]
  const e1 = unit(cross(fore, [0, 0, 1])), e2 = cross(fore, e1)
  const polar = i => { const r = sub(point(i), wrist), t = dot(r, fore), side = sub(r, mul(fore, t)); return { i, t, r: len(side), a: Math.atan2(dot(side, e2), dot(side, e1)), side } }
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
  let got = null
  for (let t = 0; t <= 1 && !got; t += .1) got = hit(y + (towards - y) * t, z * (1 - .8 * t))
  if (!got) { // nothing that way: the nearest corner of the trunk
    let best = 9
    for (const i of F) { const d = Math.hypot(P[i * 3 + 1] - y, P[i * 3 + 2] - z); if (k * P[i * 3] > .03 && d < best) { best = d; got = { p: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], corners: [[i, 1]] } } }
  }
  const weights = []
  for (const [i, share] of got.corners) for (let c = 0; c < 4; c++) if (W[i * 4 + c] && !ARMISH.test(names[J[i * 4 + c]])) weights.push([J[i * 4 + c], W[i * 4 + c] / 255 * share])
  const all = weights.reduce((a, x) => a + x[1], 0)
  return { p: got.p, weights: all > .02 ? weights.map(([b, w]) => [b, w / all]) : [[chestBone, 1]] }
}

Object.assign(exports, { ARM_BONES, ARM_PIECES, BACK, DROP, HELPS, IN, fingerBone, fingerBones, fingerList, growSkin, handPlan, palmPoint, room, thumbPoint, turned })
}
__m['made-parts.js'] = exports => {

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = a => Math.sqrt(dot(a, a)), unit = a => mul(a, 1 / (len(a) || 1))

const HORNS = ['none', 'straight', 'curled', 'antlers']

function smoothed(points, steps) {
  const at = i => points[Math.max(0, Math.min(points.length - 1, i))], out = []
  for (let i = 0; i + 1 < points.length; i++) for (let s = 0; s < steps; s++) {
    const t = s / steps, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    out.push([0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)))
  }
  out.push(points.at(-1))
  return out
}

function tube(path, radius, sides = 10, { flat = 1, ridges = 0 } = {}) {
  const P = [], F = [], n = path.length
  let side = null
  for (let i = 0; i < n; i++) {
    const t = unit(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)]))
    side = unit(side ? sub(side, mul(t, dot(side, t))) : cross(t, Math.abs(t[2]) < .9 ? [0, 0, 1] : [1, 0, 0]))
    const other = cross(t, side), r = radius(i / (n - 1)) * (ridges && i % 2 ? 1 - ridges : 1)
    for (let j = 0; j < sides; j++) {
      const a = j / sides * 2 * Math.PI
      P.push(...add(path[i], add(mul(side, Math.cos(a) * r), mul(other, Math.sin(a) * r * flat))))
    }
  }
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides
    F.push(a, b, a + sides, b, b + sides, a + sides)
  }
  const first = P.length / 3; P.push(...path[0]); P.push(...path[n - 1])
  for (let j = 0; j < sides; j++) F.push(first, (j + 1) % sides, j, first + 1, (n - 1) * sides + j, (n - 1) * sides + (j + 1) % sides)
  return { P, F }
}

function joined(list) {
  const P = [], F = []
  for (const m of list) { const k = P.length / 3; for (const x of m.P) P.push(x); for (const i of m.F) F.push(i + k) }
  return { P, F }
}
const mirrored = m => ({ P: m.P.map((x, i) => i % 3 ? x : -x), F: m.F.map((v, i) => i % 3 === 1 ? m.F[i + 1] : i % 3 === 2 ? m.F[i - 1] : v) })

function leftHorn(kind, spread) {
  const s = spread, out = p => [p[0] * s + Math.max(0, p[1]) * (s - 1) * .35, p[1], p[2]]
  if (kind === 'straight') {
    const path = smoothed([[-.004, -.022, 0], [.008, .03, -.004], [.036, .11, -.026], [.062, .2, -.072], [.076, .27, -.128]].map(out), 6)
    return tube(path, t => .021 * (1 - t) ** .8 + .0012, 12)
  }
  if (kind === 'curled') { // a ram's spiral: up and back, down behind the ear, forward beside the jaw
    const pts = [[-.006, -.022, 0]]
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, a = t * 1.62 * Math.PI, r = .092 * (1 - .38 * t)
      pts.push([.012 + (.03 + .085 * t) * s, -.066 + r * Math.cos(a) + .072 - .012 * t, -r * Math.sin(a) * 1.05 - .004])
    }
    return tube(smoothed(pts, 4), t => .031 * (1 - t) ** .65 + .003, 12, { flat: .82, ridges: .1 })
  }
  const beam = smoothed([[-.003, -.02, 0], [.014, .05, -.012], [.07, .13, -.055], [.14, .21, -.045], [.17, .3, .005], [.15, .37, .05]].map(out), 6)
  const along = t => beam[Math.round(t * (beam.length - 1))]
  const tine = (t, d, long, r) => {
    const a = along(t), b = add(a, mul(unit(d), long)), mid = add(add(a, mul(sub(b, a), .5)), [0, long * .08, 0])
    return tube(smoothed([a, mid, b], 5), u => r * (1 - u) ** .85 + .001, 8)
  }
  return joined([tube(beam, t => .016 * (1 - t) ** .6 + .0018, 10),
    tine(.14, [.1, .35, 1], .11, .0095), tine(.42, [.2 * s, .9, .55], .12, .0095), tine(.64, [.3 * s, 1, -.15], .13, .0085), tine(.82, [-.35, .8, .45], .09, .007),
    tube([[-.003, -.012, 0], [.002, .006, -.001]], () => .024, 12)])
}

function horns(kind, size = 1, spread = 1) {
  if (kind === 'none') return []
  const L = leftHorn(kind, spread), grown = m => ({ P: m.P.map(x => x * size), F: m.F })
  const left = grown(L)
  return [left, mirrored(left)]
}

function claw(tip, dir, down, long, radius) {
  const d = unit(dir), side = unit(sub(down, mul(d, dot(down, d))))
  const path = [-.25, 0, .25, .5, .75, 1].map(t => add(tip, add(mul(d, long * (t < 0 ? t * .5 : t)), mul(side, long * .55 * Math.max(0, t) ** 2))))
  return tube(path, t => radius * Math.max(0, 1 - Math.max(0, t - .2) / .8) ** .8 + .0004, 8, { flat: .7 })
}

function hoof(box, { lo, hi } = box) {
  const cx = (lo[0] + hi[0]) / 2, w = (hi[0] - lo[0]) / 2 + .006, floor = lo[1], tall = Math.max(.07, (hi[1] - lo[1]) * 1.35), back = lo[2] - .012, front = hi[2] + .012
  const half = k => {
    const sides = 22, rows = [[0, 1], [.16, 1], [.36, .95], [.58, .86], [.77, .74], [.91, .6], [1, .4]], P = [], F = [] // height share, size share
    for (const [h, s] of rows) for (let j = 0; j < sides; j++) {
      const a = j / sides * 2 * Math.PI, c = Math.cos(a), sn = Math.sin(a)
      const zc = (back + front) / 2 - h * (front - back) * .2, depth = (front - back) / 2 * s
      const x = c * k > 0 ? Math.abs(c) ** .7 * w * .5 * s * k : Math.abs(c) ** .35 * w * .42 * s * -k
      const z = zc + sn * depth * (sn > 0 ? 1 - .28 * Math.abs(c) : 1)
      P.push(cx + k * w * .5 + x, floor + h * tall * (sn > 0 ? 1 - .35 * sn : 1), z)
    }
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < sides; j++) {
      const a = i * sides + j, b = i * sides + (j + 1) % sides
      F.push(a, a + sides, b, b, a + sides, b + sides)
    }
    for (let j = 1; j + 1 < sides; j++) { F.push(0, j, j + 1); const t = (rows.length - 1) * sides; F.push(t, t + j + 1, t + j) }
    return { P, F }
  }
  return joined([half(1), half(-1)])
}

function volume(m) {
  let v = 0
  for (let i = 0; i < m.F.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => m.P.slice(m.F[i + k] * 3, m.F[i + k] * 3 + 3))
    v += dot(a, cross(b, c)) / 6
  }
  return Math.abs(v)
}

Object.assign(exports, { HORNS, claw, hoof, horns, joined, tube, volume })
}
__m['animal.js'] = exports => {
const { horns, claw, hoof, volume, tube } = __req('made-parts.js')
const { handPlan } = __req('limbs.js')

const HEADS = ['human', 'deer', 'mandrill', 'baboon', 'gorilla', 'mammoth', 'triceratops']

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], len = a => Math.hypot(a[0], a[1], a[2])
const tip = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c] }

const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer }
const cache = new WeakMap()
function unpacked(o) {
  let got = cache.get(o); if (got) return got
  const q = new Uint16Array(bytes(o.p)), P = new Array(q.length)
  for (let i = 0; i < q.length; i++) P[i] = o.lo[i % 3] + q[i] / 65535 * o.size[i % 3]
  got = { P, F: Array.from(new Uint16Array(bytes(o.f))) }
  cache.set(o, got); return got
}

const CONDYLE = { deer: [0, -.01, .067] }

const ease = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
function bullHead(p) {
  const [x, y, z] = mul(p, 1000), a = Math.abs(x)
  const snout = ease(151 + 25 * ease(-78, -123, y), 237, z), front = ease(201, 278, z)
  const nose = ease(-156, -138, y), chin = 1 - nose
  const width = 1 + .71 * snout + .34 * front + .24 * ease(240, 268, z) * nose
  const bridge = 11 * snout + 6 * front
  const ear = 5.5 * Math.log1p(Math.exp((a - 68) / 5.5)) * ease(92, 60, z)
  return [.001 * (x * width + Math.sign(x) * .25 * ear),
    .001 * (y + bridge - 1.5 * ear), .001 * (z + front * (14 * nose - 13 * chin))]
}

function animalHead(data, q, at, id) {
  const kind = q.head.kind
  if (kind === 'human') return null
  const part = data.animals?.[kind]
  if (!part) throw Error('no animal part ' + kind)
  const h = q.head, j = q.jaw, k = [h.size * h.wide, h.size * h.tall, h.size * h.deep]
  const bull = kind === 'deer' && id === 'minotaur'
  const scale = p => [at[0] + p[0] * k[0], at[1] + p[1] * k[1], at[2] + p[2] * k[2]]
  const map = bull ? p => scale(bullHead(p)) : scale
  const hinge = part.hinge, axis = map(hinge), open = j.open * Math.PI / 180, g = [j.size * j.wide, j.size, j.size * j.long]
  const jawMap = p => { const x = scale((bull ? bullHead(p) : p).map((v, c) => hinge[c] + (v - hinge[c]) * g[c])); return open ? add(axis, tip(sub(x, axis), open)) : x }
  const e = part.eyes
  return { kind, map, jawMap, axis: CONDYLE[kind] ? jawMap(CONDYLE[kind]) : axis, skull: unpacked(part.skull), jaw: unpacked(part.jaw),
    eyes: { at: map(e.at), r: e.r * h.size * Math.sqrt(h.wide * h.tall), yaw: e.yaw * Math.PI / 180 }, horn: map(bull ? [.034, .043, .085] : part.horn) }
}

function bullHorns(size, spread) {
  return [1, -1].map(side => {
    const path = Array.from({ length: 37 }, (_, i) => {
      const t = i / 36, u = 1 - t, a = 3 * t * u * u, b = 3 * t * t * u, c = t * t * t
      return mul([side * spread * (.19 * a + .28 * b + .183 * c),
        .021 * a + .008 * b + .164 * c, -.032 * a + .006 * b + .072 * c], size)
    })
    return tube(path, t => size * (.001 + .036 * (1 - t) ** .91) *
      (1 - .042 * (1 - t) * Math.sin(t * 89)), 12, { flat: .94 })
  })
}

function placedHorns(q, root, seed = 0, id) {
  const bull = id === 'minotaur' && q.head.kind === 'deer' && q.horns.kind === 'straight'
  const size = q.horns.size * q.head.size
  const grown = bull ? bullHorns(size, q.horns.spread) : horns(q.horns.kind, size, q.horns.spread)
  if (seed && !bull) for (const m of grown) {
    const rnd = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296)
    const tilt = (rnd()-.5)*.55, sweep = .26+rnd()*.5, wave = rnd()*6.28
    for (let i=0;i<m.P.length;i+=3) {
      const h = Math.max(0,m.P[i+1]-.016)
      m.P[i] += h*(tilt+.065*Math.sin(h*27+wave))
      m.P[i+2] -= h*(sweep+.072*Math.sin(h*31+wave))
    }
  }
  return grown.map((m, i) => ({ P: m.P.map((x, k) => x + (k % 3 === 0 && i ? -root[0] : root[k % 3])), F: m.F }))
}

const clawOn = t => claw(t.tip, sub(t.tip, t.from), t.down, t.long, t.radius)
function palm(data, s) { const n = handPlan(data, 5, s).normal; return s === 'L' ? n : mul(n, -1) }


function tailPlan(q, root) {
  const { length, thick } = q.tail, n = Math.round(5 + length * 8), step = length * .38 / n
  const width = Array.from({ length: n }, (_, i) => (.62 - .46 * i / Math.max(1, n - 1)) * thick)
  return { root, step, radius: width.map(w => w * .033), width, at: width.map((w, i) => [root[0], root[1] - (i + .5) * step, root[2]]) }
}

Object.assign(exports, { HEADS, animalHead, clawOn, hoof, palm, placedHorns, tailPlan, volume })
}
__m['hoof-foot.js'] = exports => {
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }

function hoofFoot(ankle, floor) {
  const f = p => {
    if (Math.abs(p[0] - ankle[0]) > .12 || p[1] > ankle[1] + .035) return p
    const m = smooth(ankle[1] + .035 - p[1], 0, .05), dz = p[2] - ankle[2]
    const lift = .045 * smooth(.05 - dz, 0, .085) * clamp((ankle[1] - p[1]) / (ankle[1] - floor), 0, 1)
    return [p[0] + m * (ankle[0] + (p[0] - ankle[0]) * .62 - p[0]), p[1] + lift, p[2] + m * (dz * (dz > 0 ? .5 : .6) - dz)]
  }
  f.box = { lo: [ankle[0] - .025, floor, ankle[2] + .012], hi: [ankle[0] + .025, floor + .05, ankle[2] + .098] }
  return f
}

Object.assign(exports, { hoofFoot })
}
__m['make.js'] = exports => {
const spineStd = __req('spine.js')
const { EYE_SCHEMA, randomEyes } = __req('eyes.js')
const { hoofFoot } = __req('hoof-foot.js')
const { HEADS, animalHead, placedHorns, clawOn, palm, hoof, tailPlan } = __req('animal.js')
const { HORNS } = __req('made-parts.js')
const { room, DROP, IN, BACK, ARM_BONES, ARM_PIECES, HELPS, handPlan, turned, fingerBones, fingerBone, palmPoint, thumbPoint } = __req('limbs.js')

const FORMAT = 'karada-monster/1'

const R = (lo, hi, def = 1) => ({ lo, hi, def })
const N = (lo, hi, def) => ({ lo, hi, def, int: true })
const LR = (lo, hi) => ({ lo, hi, def: 1, sides: true })
const LIMB = { length: LR(.3, 3), thick: LR(.3, 3) }
const SCHEMA = {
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
  thick: { skullBase: R(1, 6), cervical: R(1, 6), thoracic: R(1, 6), lumbar: R(1, 6), ribs: R(1, 6), pelvis: R(1, 6),
    clavicle: LR(1, 6), scapula: LR(1, 6), humerus: LR(1, 6), forearm: LR(1, 6), femur: LR(1, 6), shank: LR(1, 6), hand: LR(1, 6), foot: LR(1, 6) },
  skin: { trunk: R(1, 6), neck: R(1, 6), upperArm: LR(1, 6), forearm: LR(1, 6), thigh: LR(1, 6), shank: LR(1, 6) }
}

function withSupport(recipe, sizes) {
  const q = parseRecipe(recipe), c = x => Math.min(6, Math.max(1, x))
  const pair = v => typeof v === 'number' ? { L: c(v), R: c(v) } : { L: c(v.L), R: c(v.R) }
  const thick = {}; for (const [k, s] of Object.entries(SCHEMA.thick)) { const v = k === 'pelvis' ? sizes.pelvis?.size : sizes[k]; if (v !== undefined) thick[k] = s.sides ? pair(v) : c(typeof v === 'number' ? v : Math.max(v.L, v.R)) }
  const skin = {}; for (const [k, s] of Object.entries(SCHEMA.skin)) if (sizes.skin?.[k] !== undefined) skin[k] = s.sides ? pair(sizes.skin[k]) : c(sizes.skin[k])
  const out = { ...recipe, format: FORMAT, thick, skin }
  if (sizes.pelvis?.width > 1) out.pelvis = { width: Math.min(2, q.pelvis.width * sizes.pelvis.width) }
  if (sizes.footLength > 1) out.foot = { size: Math.min(4, q.foot.size * sizes.footLength) }
  return out
}

function parseRecipe(o = {}) {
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

const SAMPLES = [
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

function randomRecipe(seed) {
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
  if (seed >= 10000) {
    if (rnd() < .3) out.arms = { pairs: int(2, 3) }
    if (rnd() < .3) out.fingers = { ...out.fingers, count: either(() => int(6, 8), () => int(2, 4)) }
  }
  if (seed >= 100000) {
    if (rnd() < .6) {
      out.head = { ...out.head, kind: HEADS[int(1, HEADS.length - 1)] }
      if (out.head.size > 1.4) out.head.size = pick(1, 1.4)
    }
    if (rnd() < .35) out.horns = { kind: HORNS[int(1, 3)], size: pick(.8, 1.6), spread: pick(.8, 1.4) }
    if (rnd() < .4) out.tail = { length: pick(.6, 2.6), thick: pick(.8, 1.6) }
    if (rnd() < .25) out.hands = { kind: 'claws' }
    if (rnd() < .25) out.feet = { kind: rnd() < .5 ? 'claws' : 'hoof' }
  }
  return out
}

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])
const unit = a => mul(a, 1 / (len(a) || 1)), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const ramp = (x, a, b) => { if (x <= a) return 0; if (x >= b) return (b - a) / 2 + (x - b); const t = (x - a) / (b - a); return (b - a) * (t * t * t - t * t * t * t / 2) }
const tip = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c] }
const mirrorX = p => [-p[0], p[1], p[2]]
function along(nodes, x) {
  if (x <= nodes[0][0]) return nodes[0]
  for (let i = 1; i < nodes.length; i++) if (x <= nodes[i][0]) { const a = nodes[i - 1], b = nodes[i], t = (x - a[0]) / (b[0] - a[0] || 1), o = new Array(a.length); for (let k = 0; k < a.length; k++) o[k] = a[k] + (b[k] - a[k]) * t; return o }
  return nodes.at(-1)
}

const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer }
function unpack(o) {
  const q = new Uint16Array(bytes(o.p)), P = new Float64Array(q.length)
  for (let i = 0; i < q.length; i++) P[i] = o.lo[i % 3] + q[i] / 65535 * o.size[i % 3]
  const F = o.count < 65536 ? new Uint16Array(bytes(o.f)) : new Uint32Array(bytes(o.f))
  return { n: q.length / 3, P, J: new Uint8Array(bytes(o.j)), W: new Uint8Array(bytes(o.w)), F }
}
const HELPERS = ['midarm.', 'midleg.', 'bladebone.', 'collarbone.', 'armbone.', 'ulnabone.', 'radiusbone.', 'thighbone.', 'kneecap.']
const FOOT = ['heel', 'nav', 'cub', 'ray1', 'ray2', 'ray3', 'ray4', 'ray5', 'tip1', 'tip2', 'tip3', 'tip4', 'tip5']
function boneNames(data, spineNames, rig) {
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
      const levels = p.has.filter(x => x.startsWith('v.')).map(x => x.slice(2))
      p.level = levels.sort((a, b) => OLD.indexOf(b) - OLD.indexOf(a))[0]; p.kind = p.v.length < 200 ? 'facet' : 'vertebra'
    } else if (p.own === 'spine01') p.kind = 'sternum'
    else if (p.own === 'root') p.kind = 'pelvis'
    else p.kind = p.own.replace(/\.[LR]$/, '').replace(/^(finger)(\d)-(\d)$/, 'finger')
  }
  for (const s of 'LR') pieces.filter(p => p.kind === 'lowerleg01' && p.side === s).sort((a, b) => b.v.length - a.v.length).forEach((p, i) => { p.kind = i ? 'fibula' : 'tibia' })
  got = { B, names, pieces, bite, nrm: normals(B.P, B.F), ribs }
  got.contact = {}
  for (const s of 'LR') for (const [name, a, b] of [['wrist', ['radiusbone'], ['wrist']], ['ankle', ['tibia'], ['foot']]]) {
    const pts = kinds => pieces.filter(p => kinds.includes(p.kind) && p.side === s).flatMap(p => p.v)
    let best = 9; for (const i of pts(a)) for (const j of pts(b)) { const x = P(i), y = P(j), d = len(sub(x, y)); if (d < best) { best = d; got.contact[name + s] = mul(add(x, y), .5) } }
  }
  for (const r of ribs) {
    const body = pieces.filter(p => p.kind === 'vertebra' && p.level === r.level).flatMap(p => p.v), d = r.v.map(i => Math.min(...body.map(j => len(sub(P(i), P(j))))))
    const low = Math.min(...d), touching = r.v.filter((i, k) => d[k] <= low + .0002), mid = touching.reduce((a, i) => add(a, mul(P(i), 1 / touching.length)), [0, 0, 0])
    r.headIndex = touching.reduce((a, i) => len(sub(P(i), mid)) < len(sub(P(a), mid)) ? i : a, touching[0]); r.headAt = P(r.headIndex)
  }
  const zs = jaw.v.map(i => B.P[i * 3 + 2]), zmid = (Math.min(...zs) + Math.max(...zs)) / 2
  got.condyle = Object.fromEntries([...'LR'].map(s => {
    const side = jaw.v.filter(i => B.P[i * 3] * (s === 'L' ? 1 : -1) > .02 && B.P[i * 3 + 2] < zmid), top = Math.max(...side.map(i => B.P[i * 3 + 1])), v = side.filter(i => B.P[i * 3 + 1] > top - .006)
    return [s, { v, at: v.reduce((a, i) => add(a, mul(P(i), 1 / v.length)), [0, 0, 0]) }]
  }))
  got.width = {}; for (const p of pieces) if (p.kind === 'vertebra') got.width[p.level] = p.hi[0] - p.lo[0]
  got.ribWidth = {}; for (const p of ribs) got.ribWidth[p.rib] = Math.max(got.ribWidth[p.rib] ?? 0, Math.max(Math.abs(p.lo[0]), Math.abs(p.hi[0])))
  cache.set(bones, got); return got
}

function region(old, count) {
  const K = old.length, out = []
  if (count <= K) for (let j = 0; j < count; j++) out.push({ src: old[K - count + j], s: K - count + j })
  else for (let j = 0; j < count; j++) { const s = j * (K - 1) / (count - 1); out.push({ src: old[Math.round(s)], s }) }
  const n = {}; for (const v of out) { n[v.src] = (n[v.src] ?? -1) + 1; v.name = n[v.src] ? v.src + '.' + n[v.src] : v.src }
  return out
}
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
  for (const v of top) { v.h = low.length ? 1 : stretch; v.angle = 0; v.up = mul(rise(v.src), v.h) }
  const all = [...lum, ...tho, ...low, ...top], thickOf = v => v.src[0] === 'L' ? q.thick.lumbar : v.src[0] === 'T' ? q.thick.thoracic : v.src === 'C1' || v.src === 'C2' ? q.thick.cervical * q.thick.skullBase : q.thick.cervical
  let base = P.L5
  for (const v of all) {
    v.base = base; base = add(base, v.up)
    const old = v.src[0] === 'L' ? LUMBARS : v.src[0] === 'T' ? THORAX : CERV
    v.size = v.s === undefined ? 1 : blend(old, v.s, v.src, st.width); v.thick = thickOf(v)
  }
  const spine = {}; for (const v of all) spine[v.name] = v.base; spine.skull = base
  const nodes = [], regionOf = n => n[0] === 'L' ? 'trunk' : n[0] === 'T' ? 'trunk' : 'neck'
  for (let i = 0; i < OLD.length - 1; i++) {
    const n = OLD[i], mine = all.filter(v => v.src === n), r = rise(n)
    if (!mine.length) { const next = all.find(v => OLD.indexOf(v.src) > i); nodes.push({ old: P[n], now: next ? next.base : base, angle: 0, region: regionOf(n), n }) }
    else mine.forEach((v, k) => nodes.push({ old: add(P[n], mul(r, k / mine.length)), now: v.base, angle: v.angle, region: regionOf(n), n }))
  }
  nodes.push({ old: P.skull, now: base, angle: 0, region: 'neck', n: 'skull' })
  return { all, spine, nodes, lum, tho, low, top, pairs, rise }
}

function tables(col) {
  const std = { TRUNK_BONES: spineStd.TRUNK_BONES, NECK_BONES: spineStd.NECK_BONES, TRUNK: spineStd.TRUNK, NECK: spineStd.NECK }
  const trunk = [...col.lum, ...col.tho], neck = [...col.low, ...col.top]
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

function make(data, bones, rig, recipe, { skin = true, seed = 0, species } = {}) { // skin false: bones only, for a quick picture
  const q = parseRecipe(recipe)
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

function clearance(made, P) {
  let chest = -Infinity, chin = Infinity, front = -Infinity
  for (const m of made) if (m.kind === 'collarbone' || m.kind === 'sternum') for (let i = m.start; i < m.start + m.count; i++) {
    if (m.kind === 'collarbone') chest = Math.max(chest, P[i * 3 + 1])
    front = Math.max(front, P[i * 3 + 2])
  }
  for (const m of made) if (/^(skull|jaw|lowtooth|uptooth)$/.test(m.kind)) for (let i = m.start; i < m.start + m.count; i++) {
    const past = m.animal && (P[i * 3 + 2] > front + .03 || Math.abs(P[i * 3]) > .2)
    chin = Math.min(chin, P[i * 3 + 1] + (past ? .09 : 0))
  }
  return chest + .012 - chin
}

function build(data, bones, rig, q, { skin = true, probe = false, neck, seed = 0, species }) {
  const st = study(data, bones, rig), { B, pieces, condyle } = st, P = rig.spine
  const col = column(P, q, st, neck?.stretch)
  const boneHead = {}; for (const b of data.bones) boneHead[b.name] = b.head

  const oldLine = OLD.map(n => [P[n][1], P[n][2]])
  const lineZ = y => along(oldLine, y)[1]
  const vertebra = (p, src, w, h) => { const at = P[src], z = lineZ(p[1]); return [p[0] * w, (p[1] - at[1]) * h, (p[2] - z) * w + (z - at[2]) * h] }

  const eyes = data.parts.find(p => p.name === 'eyes')
  const eyeLo = eyes ? eyes.lo : [0, P.skull[1] + .034, P.skull[2] + .1], eyeH = eyes ? eyes.size[1] : .028
  const yf = eyeLo[1] + eyeH * .4, yc = eyeLo[1] + eyeH + .025, zb = eyeLo[2] - .055, zf = eyeLo[2] - .012
  const po = P.skull, pn = col.spine.skull, h = q.head, ky = 1 + (h.tall - 1) * .25, kz = 1 + (h.deep - 1) * .25, kx = 1 + (h.wide - 1) * .5
  const skullBase = p => { if (q.thick.skullBase === 1) return p; const w = 1 - smooth(len(sub(p, po)), .022, .045), k = 1 + (q.thick.skullBase - 1) * w; return [po[0] + (p[0] - po[0]) * k, p[1], po[2] + (p[2] - po[2]) * k] }
  const alien = species === 'alien' && h.kind === 'human'
  const eyeY = eyeLo[1] + eyeH / 2, eyeZ = eyeLo[2] + (eyes?.size[2] ?? .027) - .0135
  const hinge = mul(add(condyle.L.at, condyle.R.at), .5)
  const headMap = p => {
    const r = sub(p, po), w = smooth(len(r), .012, .05), d = [
      h.size * r[0] * lerp(kx, h.wide, smooth(p[1], yf, yc)),
      h.size * (ky * r[1] + (h.tall - ky) * (ramp(p[1], yf, yc) - ramp(po[1], yf, yc))),
      h.size * (h.deep * r[2] + (kz - h.deep) * (ramp(p[2], zb, zf) - ramp(po[2], zb, zf)))]
    if (alien) {
      const x = Math.abs(p[0]), y = p[1] - eyeY, z = p[2] - eyeZ
      const dome = smooth(y, .009, .076), back = smooth(z, -.025, -.105)
      const free = smooth(Math.hypot(p[1] - hinge[1], p[2] - hinge[2]), .006, .040)
      const rear = back * smooth(y, -.037, .047) * free
      const chin = smooth(y, -.010, -.096) * smooth(z, -.112, -.033) * free
      const temple = smooth(x, .047, .096) * smooth(y, .04, -.005) * smooth(y, -.086, -.046) * free
      d[0] *= 1 + .235 * dome + .073 * rear - .26 * chin - .17 * temple
      d[1] += h.size * (.042 * smooth(y, .009, .093) + .011 * rear)
      d[2] -= h.size * (.042 * rear + .015 * dome)
      const nose = smooth(x, .023, .009) * smooth(y, .006, -.024) * smooth(y, -.064, -.041)
      d[2] -= h.size * .77 * nose * ramp(z, .001, .017)
    }
    return add(pn, d.map((x, c) => Math.abs(x) > Math.abs(r[c]) ? lerp(r[c], x, w) : x))
  }
  const animal = animalHead(data, q, pn, species)
  const skinHead = animal ? p => add(pn, sub(p, po)) : headMap
  const j = q.jaw, c = hinge, yb = st.bite, jawPlain = j.size === 1 && j.long === 1 && j.wide === 1
  const teethW = j.size ** .2 * j.wide, lowW = j.size ** .55 * j.wide, teethZ = j.size ** .25 * j.long, lowZ = j.size ** .6 * j.long
  const jawLocal = p => {
    if (jawPlain) return p
    const t = smooth(Math.hypot(p[1] - c[1], p[2] - c[2]), .022, .075), a = yb - .012, b = yb, low = smooth(yb - p[1], .008, .034)
    const under = y => (b - y) - (ramp(b, a, b) - ramp(y, a, b))
    return [p[0] * (1 + (lerp(teethW, lowW, low) - 1) * t), p[1] - (j.size - 1) * Math.max(0, under(Math.min(p[1], b))), c[2] + (p[2] - c[2]) * (1 + (lerp(teethZ, lowZ, low) - 1) * t)]
  }
  const axis = headMap(c), open = j.open * Math.PI / 180
  const jawMap = p => { const x = headMap(jawLocal(p)); return open ? add(axis, tip(sub(x, axis), open)) : x }

  const chestW = y => lerp(1, q.ribs.width, smooth(y, P.L2[1], P.T9[1]) * (1 - .65 * smooth(y, P.T5[1], P.C7[1])) * (1 - smooth(y, P.C7[1], P.C5[1])))
  const chestD = y => lerp(1, q.ribs.depth, smooth(y, P.L2[1], P.T9[1]) * (1 - smooth(y, P.T2[1], P.C6[1])))
  const hipW = y => lerp(q.pelvis.width, 1, smooth(y, P.L5[1], P.L2[1]))
  const nodes = col.nodes.map(n => [n.old[1], n.now[0] - n.old[0], n.now[1] - n.old[1], n.now[2] - n.old[2], n.angle, n.old[2]])
  const below = [P.L5[1] - .02, 0, 0, 0, 0, P.L5[2]]
  nodes.unshift(below)
  const trunkMap = (p, soft) => {
    const y = p[1], lean = .5 * Math.max(0, p[2] - along(nodes, y)[5]) * smooth(y, P.T12[1] - .03, P.T9[1]) * (1 - smooth(y, P.C7[1] - .02, P.C5[1]))
    const n = along(nodes, y + lean), at = [0, clamp(y, nodes[0][0], po[1]), along(nodes, y)[5] - .025] // depth grows from the line of the rib heads
    const neckness = smooth(y, P.T2[1], P.C6[1]) * (1 - smooth(y, po[1], po[1] + .03))
    const girth = soft ? lerp(y > P.L5[1] - .08 ? q.skin.trunk : 1, q.skin.neck, neckness) : 1
    const d = sub(p, at), r = tip([d[0] * hipW(y) * chestW(y) * girth, d[1], d[2] * chestD(y) * girth], n[4])
    return [at[0] + r[0] + n[1], at[1] + r[1] + n[2], at[2] + r[2] + n[3]]
  }

  const ribPlan = []
  for (const v of col.tho) { const k = +v.src.slice(1); if (k <= q.ribs.pairs) ribPlan.push({ v, k }) }
  const widths = new Map(), widthOf = v => widths.get(v) ?? widths.set(v, wideAt(v)).get(v), wideAt = v => blend(THORAX, v.s ?? THORAX.indexOf(v.src), v.src, Object.fromEntries(THORAX.map(n => [n, st.ribWidth[+n.slice(1)]])))
  const taper = k => [.35, .6, .85][k - 1] ?? 1
  const ribMap = (p, piece, v) => {
    const at = piece.headAt, w = lerp(1, q.ribs.width, taper(piece.rib)) * widthOf(v), d = q.ribs.depth
    const out = Math.abs(p[0]) - Math.abs(at[0]), x = Math.sign(p[0]) * (Math.abs(at[0]) + (out > 0 ? out * w : out))
    const free = smooth(len(sub(p, at)), .016, .05)
    const end = sub(at, P[v.src]), carried = sub(vertebra(at, v.src, q.thick.thoracic, v.h), end)
    const x0 = [p[0] + (x - p[0]) * free, p[1], p[2] + (p[2] - at[2]) * (d - 1) * free]
    return add(v.base, tip(add(sub(x0, P[v.src]), carried), v.angle))
  }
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
    const headOff = segment(S, E, [0, 0, 0], lu)(socket), S2 = sub(add(socket, shift), headOff)
    const upper = segment(S, E, S2, lu), E2 = upper(E), fore = segment(E, W, E2, lf), wristAt = st.contact['wrist' + s], W2 = fore(W), hand = scaled(wristAt, fore(wristAt), q.hand.size)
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
    const plan = q.fingers.count === 5 ? null : handPlan(data, q.fingers.count, s), size = q.hand.size
    const finger = (f, p) => f.reach ? thumbPoint({ from: hand(f.from), knuckle: hand(f.knuckle), reach: sub(hand(add(f.from, f.reach)), hand(f.from)) }, fingers[0](p))
      : add(hand(f.knuckle), turned(f, sub(fingers[f.src - 1](p), hand(f.from))))
    const palm = p => hand(p)
    const hip = H('upperleg01'), knee = H('lowerleg01'), ankle = H('foot'), hip2 = [hip[0] * q.pelvis.width, hip[1], hip[2]]
    const thigh = segment(hip, knee, hip2, q.thigh.length[s]), knee2 = thigh(knee)
    const shin = segment(knee, ankle, knee2, q.shank.length[s]), ankleAt = st.contact['ankle' + s], foot = scaled(ankleAt, shin(ankleAt), q.foot.size)
    sides[s] = { k, own, shift, clav, upper, fore, hand, fingers, thigh, shin, foot, gU, gF, gT: q.thigh.thick[s], gS: q.shank.thick[s], sU: q.skin.upperArm[s], sF: q.skin.forearm[s], sT: q.skin.thigh[s], sS: q.skin.shank[s], cl, c0, c0n, c1, socket, plan, finger, palm, socketAt: S2, elbowAt: E2, wristAt: hand(wristAt) }
  }

  const hoofs = q.feet.kind === 'hoof' && Object.fromEntries([...'LR'].map(s => {
    let floor = 9; for (const p of pieces) if (p.side === s && /^(tip|ray|heel|cub|nav)/.test(p.own)) for (const i of p.v) floor = Math.min(floor, B.P[i * 3 + 1])
    return [s, hoofFoot(st.contact['ankle' + s], floor)]
  }))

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
  if (fingerCount !== 5 && !probe) for (const s of 'LR') {
    const bases = [2, 3, 4, 5].map(f => boneHead[`finger${f}-1.${s}`])
    const long = pieces.filter(p => p.kind === 'wrist' && p.side === s).sort((a, b) => len(sub(b.hi, b.lo)) - len(sub(a.hi, a.lo))).slice(0, 4)
    const of = new Map(long.map(p => [p, 2 + bases.reduce((best, b, i) => { const d = Math.min(...p.v.map(v => len(sub([B.P[v * 3], B.P[v * 3 + 1], B.P[v * 3 + 2]], b)))); return d < best[0] ? [d, i] : best }, [9, 0])[1]]))
    sides[s].palmOf = p => of.get(p)
  }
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
    const fingersAt = {}
    if (fingerCount !== 5) for (const s of 'LR') fingersAt[s] = sides[s].plan.fingers.map(f => ({ k: f.k, a: f.a, b: f.b, t: f.t, joints: [1, 2, 3].map(j => sides[s].finger(f, boneHead[`finger${f.src}-${j}.${s}`])) }))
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

  const joints = data.bones.map(b => {
    const n = b.name, p = b.head
    const v = /^neck0(\d)$|^spine0(\d)$/.exec(n)
    const end = /^(wrist|foot)\.([LR])$/.exec(n) // hand and foot grow from the bone that carries them; their joint stays on the forearm and the shin
    if (end) { const a = sides[end[2]]; return { ...b, head: end[1] === 'foot' ? a.shin(p) : q.hand.size < 1 ? a.hand(p) : a.fore(p) } }
    return { ...b, head: n === 'head' ? headMap(p) : v ? trunkMap(p) : n === 'root' ? trunkMap(p) : boneMap(n, p) }
  })

  const lowest = (P3, J, W) => { let lo = Infinity; for (let i = 0; i < P3.length / 3; i++) { let k = 0; while (k < 3 && !W[i * 4 + k]) k++; if (/^(foot|toe)/.test(data.bones[J[i * 4 + k]]?.name ?? '')) lo = Math.min(lo, P3[i * 3 + 1]) } return lo }
  const skinStd = data.parts.find(p => p.name === 'skin' && p.face), skinNow = parts[data.parts.indexOf(skinStd)], stdK = skin && unpack(skinStd)
  const floor = !skin ? data.floor : data.floor + lowest(skinNow.P, stdK.J, stdK.W) - lowest(Float32Array.from(stdK.P), stdK.J, stdK.W)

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

const jawCache = new WeakMap()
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
function reweight(data, levels, J, W, P) {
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

Object.assign(exports, { FORMAT, SAMPLES, SCHEMA, boneNames, make, parseRecipe, randomRecipe, reweight, withSupport })
}
__m['hide.js'] = exports => {

const HIDES = { stone: ['#85858c', '#6c6c78', '#aaa69c'], moss: ['#6f7446', '#585f3a', '#a9a878'], deep: ['#44618a', '#364d72', '#8c9fae'],
  violet: ['#735787', '#5d4876', '#a592a8'], rust: ['#9a553c', '#7b4332', '#bd9272'], bone: ['#cfc7b2', '#a79f8c', '#e6e1d2'] } // main, cover, belly
const HIDE_IDS = Object.keys(HIDES)

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const gauss = x => Math.exp(-x * x)
const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer }
const base64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s) }

function topology(P, F) {
  const seen = new Map(), id = new Int32Array(P.length / 3)
  for (let i = 0; i < id.length; i++) { const k = Math.round(P[i * 3] * 2e4) + ',' + Math.round(P[i * 3 + 1] * 2e4) + ',' + Math.round(P[i * 3 + 2] * 2e4); if (!seen.has(k)) seen.set(k, seen.size); id[i] = seen.get(k) }
  const n = seen.size, link = Array.from({ length: n }, () => new Set()), first = new Int32Array(n)
  for (let i = id.length - 1; i >= 0; i--) first[id[i]] = i
  for (let i = 0; i < F.length; i += 3) for (let c = 0; c < 3; c++) { const a = id[F[i + c]], b = id[F[i + (c + 1) % 3]]; if (a !== b) { link[a].add(b); link[b].add(a) } }
  const tri = Int32Array.from(F, i => id[i])
  return { id, n, first, link: link.map(s => [...s]), tri }
}
function normalsOf(Q, top) {
  const N = new Float64Array(Q.length), F = top.tri
  for (let i = 0; i < F.length; i += 3) {
    const a = F[i] * 3, b = F[i + 1] * 3, c = F[i + 2] * 3
    const ux = Q[b] - Q[a], uy = Q[b + 1] - Q[a + 1], uz = Q[b + 2] - Q[a + 2], vx = Q[c] - Q[a], vy = Q[c + 1] - Q[a + 1], vz = Q[c + 2] - Q[a + 2]
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
    for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z }
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l }
  return N
}
function relax(Q, top, w, rounds, back = 0) {
  const { link } = top, move = k => {
    const was = Q.slice()
    for (let a = 0; a < top.n; a++) {
      const l = link[a]; if (!w[a] || !l.length) continue
      for (let d = 0; d < 3; d++) { let s = 0; for (const b of l) s += was[b * 3 + d]; Q[a * 3 + d] = was[a * 3 + d] + k * w[a] * (s / l.length - was[a * 3 + d]) }
    }
  }
  for (let r = 0; r < rounds; r++) { move(.6); if (back) move(-back) }
}

function envelope(Q, list, y0, y1) {
  const step = .012, n = Math.ceil((y1 - y0) / step) + 1, sigma = .03, rows = []
  for (let j = 0; j < n; j++) {
    const y = y0 + j * step
    let zlo = 9, zhi = -9
    for (const a of list) if (Math.abs(Q[a * 3 + 1] - y) < .02 && Math.abs(Q[a * 3]) < .06) { zlo = Math.min(zlo, Q[a * 3 + 2]); zhi = Math.max(zhi, Q[a * 3 + 2]) }
    rows.push({ y, z: zhi > zlo ? (zlo + zhi) / 2 : null })
  }
  for (const r of rows) if (r.z === null) r.z = rows.find(x => x.z !== null)?.z ?? 0
  const zs = rows.map((r, j) => { let s = 0, t = 0; rows.forEach((o, k) => { const g = gauss((k - j) * step / .05); s += g * o.z; t += g }); return s / t })
  rows.forEach((r, j) => {
    r.z = zs[j]
    const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0]
    for (const a of list) {
      const dy = Q[a * 3 + 1] - r.y; if (Math.abs(dy) > 2.2 * sigma) continue
      const x = Q[a * 3], z = Q[a * 3 + 2] - r.z, g = gauss(dy / sigma), t = Math.atan2(Math.abs(x), z), f = [1, Math.cos(t), Math.cos(2 * t)], rad = Math.hypot(x, z)
      for (let i = 0; i < 3; i++) { v[i] += g * f[i] * rad; for (let k = 0; k < 3; k++) M[i][k] += g * f[i] * f[k] }
    }
    for (let i = 0; i < 3; i++) M[i][i] += 1e-6
    for (let i = 0; i < 3; i++) for (let k = i + 1; k < 3; k++) { const f = M[k][i] / M[i][i]; for (let c = i; c < 3; c++) M[k][c] -= f * M[i][c]; v[k] -= f * v[i] }
    r.c = [0, 0, 0]; for (let i = 2; i >= 0; i--) { let s = v[i]; for (let k = i + 1; k < 3; k++) s -= M[i][k] * r.c[k]; r.c[i] = s / M[i][i] }
  })
  return (x, y, z) => {
    const f = clamp((y - y0) / step, 0, n - 1.001), j = Math.floor(f), u = f - j, A = rows[j], B = rows[j + 1], mix = (a, b) => a + (b - a) * u
    const at = mix(A.z, B.z), t = Math.atan2(Math.abs(x), z - at), rad = mix(A.c[0], B.c[0]) + mix(A.c[1], B.c[1]) * Math.cos(t) + mix(A.c[2], B.c[2]) * Math.cos(2 * t)
    const l = Math.hypot(x, z - at) || 1
    return [x / l * rad, at + (z - at) / l * rad]
  }
}

const cache = new WeakMap()
function prepare(data) {
  let got = cache.get(data); if (got) return got
  const at = data.parts.findIndex(p => p.name === 'skin' && p.face), part = data.parts[at]
  const q = new Uint16Array(bytes(part.p)), P = Float64Array.from(q, (v, i) => part.lo[i % 3] + v / 65535 * part.size[i % 3])
  const J = new Uint8Array(bytes(part.j)), W = new Uint8Array(bytes(part.w)), F = part.count < 65536 ? new Uint16Array(bytes(part.f)) : new Uint32Array(bytes(part.f))
  const top = topology(P, F), n = top.n, Q = new Float64Array(n * 3)
  for (let a = 0; a < n; a++) for (let d = 0; d < 3; d++) Q[a * 3 + d] = P[top.first[a] * 3 + d]
  const bone = Object.fromEntries(data.bones.map(b => [b.name, b]))
  const share = re => { const hit = data.bones.map(b => re.test(b.name)), o = new Float64Array(n); for (let a = 0; a < n; a++) { const i = top.first[a]; let s = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (hit[J[k]]) s += W[k]; o[a] = s / 255 } return o }
  const arm = share(/^(upperarm|lowerarm|wrist|finger)/), head = share(/^head$/)
  const eyes = data.parts.find(p => p.name === 'eyes')
  const eye = [eyes.size[0] / 2 - .0145, eyes.lo[1] + eyes.size[1] / 2, eyes.lo[2] + eyes.size[2] / 2 + .002] // left eye; the right one mirrors it
  const hip = bone['upperleg01.L'].head, knee = bone['lowerleg01.L'].head, neck = bone.neck01.head
  const yLow = hip[1] - .45 * (hip[1] - knee[1]), yTop = neck[1] - .035

  const cover = new Float64Array(n)
  for (let a = 0; a < n; a++) {
    const x = Math.abs(Q[a * 3]), y = Q[a * 3 + 1]
    const low = yLow - .55 * clamp(x - .09, -.06, .08)
    const height = smooth(y, low - .08, low + .06) * (1 - smooth(y, yTop - .045, yTop + .03))
    cover[a] = height * (1 - smooth(arm[a], .25, .8)) * (1 - head[a])
    if (y > neck[1] - .2) cover[a] *= 1 - smooth(x, bone['upperarm01.L'].head[0] - .045, bone['upperarm01.L'].head[0] + .005)
  }

  const trunk = []; for (let a = 0; a < n; a++) if (arm[a] < .3 && head[a] < .5 && Q[a * 3 + 1] > hip[1] - .02 && Q[a * 3 + 1] < yTop + .05 && Math.abs(Q[a * 3]) < .24) trunk.push(a)
  const shell = envelope(Q, trunk.filter(a => Q[a * 3 + 1] < neck[1] - .09 ? true : Math.abs(Q[a * 3]) < .13), hip[1] - .03, yTop + .06)
  for (const a of trunk) {
    const x = Q[a * 3], y = Q[a * 3 + 1], z = Q[a * 3 + 2], [sx, sz] = shell(x, y, z)
    const t = smooth(cover[a], .05, .9) * smooth(y, hip[1] - .02, hip[1] + .06) * (1 - smooth(y, yTop - .07, yTop + .02))
    Q[a * 3] = x + (sx - x) * t; Q[a * 3 + 2] = z + (sz - z) * t
  }
  relax(Q, top, cover.map(c => Math.min(1, c * 1.5)), 40, .62)
  const under = new Float64Array(n)
  for (let a = 0; a < n; a++) under[a] = (1 - smooth(Math.abs(Q[a * 3]), .045, .1)) * smooth(Q[a * 3 + 1], hip[1] - .17, hip[1] - .09) * (1 - smooth(Q[a * 3 + 1], hip[1] + .09, hip[1] + .15)) * (arm[a] < .3 ? 1 : 0)
  relax(Q, top, under, 90)
  relax(Q, top, under, 30, .62)

  let N = normalsOf(Q, top)
  const crest = new Float64Array(n)
  for (let a = 0; a < n; a++) {
    const x = Q[a * 3], y = Q[a * 3 + 1], behind = smooth(-N[a * 3 + 2], .25, .8)
    let out = .007 * cover[a]
    const ridge = gauss(x / .017) * behind * smooth(y, hip[1] + .02, hip[1] + .1) * (1 - arm[a]), tooth = ((y / .052) % 1 + 1) % 1
    const spike = ridge * (.004 + .02 * (tooth < .75 ? tooth / .75 : (1 - tooth) / .25))
    crest[a] = ridge
    for (let d = 0; d < 3; d++) Q[a * 3 + d] += N[a * 3 + d] * out
    Q[a * 3 + 2] -= spike; Q[a * 3 + 1] -= spike * .25
  }

  const claw = new Float64Array(n)
  for (let a = 0; a < n; a++) {
    if (head[a] < .02) continue
    const k = head[a], x = Q[a * 3], y = Q[a * 3 + 1] - eye[1], z = Q[a * 3 + 2], ax = Math.abs(x), side = Math.sign(x)
    const front = smooth(z, eye[2] - .045, eye[2] - .012)
    const brow = gauss((y - .025 - .25 * (ax - .02)) / .012) * gauss((ax - .028) / .026) * front
    Q[a * 3 + 2] += .011 * brow * k; Q[a * 3 + 1] += .002 * brow * k
    const nose = gauss(ax / .022) * smooth(y, -.058, -.044) * (1 - smooth(y, -.014, .008)) * front
    Q[a * 3 + 2] -= Math.max(0, z - (eye[2] + .004)) * .85 * nose * k
    const lips = gauss((y + .071) / .013) * (1 - smooth(ax, .026, .042)) * front
    Q[a * 3 + 2] += (eye[2] + .012 - z) * .45 * lips * k
    const slit = gauss((y + .071) / .0045) * (1 - smooth(ax, .032, .046)) * front
    Q[a * 3 + 2] -= .003 * slit * k; crest[a] = Math.max(crest[a], slit * 1.4 * k, brow * .55 * k)
    const cheek = gauss((y + .022) / .016) * gauss((ax - .052) / .018) * front
    Q[a * 3] += side * .006 * cheek * k; Q[a * 3 + 2] += .004 * cheek * k
    const out = smooth(ax, .07, .084) * (1 - smooth(z, eye[2] - .06, eye[2] - .035)) * smooth(y, -.07, -.045) * (1 - smooth(y, .045, .065))
    Q[a * 3] -= side * Math.max(0, ax - .072) * .55 * out * k
    const ear = smooth(ax, .07, .082) * (1 - smooth(z, eye[2] - .075, eye[2] - .05)) * smooth(y, -.05, -.03) * (1 - smooth(y, .035, .055))
    if (ear) { const up = smooth(y, -.005, .03) * ear; Q[a * 3 + 1] += .042 * up * up * k; Q[a * 3 + 2] -= .03 * up * up * k; Q[a * 3] += side * .008 * up * k }
    const top_ = gauss(x / .012) * smooth(y, .045, .08), wave = .5 + .5 * Math.cos((Q[a * 3 + 2] - y) / .03 * 6.283)
    Q[a * 3 + 1] += .008 * top_ * wave * k; crest[a] = Math.max(crest[a], top_ * k)
  }

  for (let a = 0; a < n; a++) {
    const i = top.first[a], y = P[i * 3 + 1] - eye[1], z = P[i * 3 + 2] - eye[2]
    if (head[a] < .5 || Math.abs(P[i * 3]) > .027 || y < -.084 || y > -.056 || z > -.002 || z < -.035) continue
    for (let b = 0; b < n; b++) { const k = top.first[b]; if (Math.abs(P[k * 3] - P[i * 3]) < .006 && Math.abs(P[k * 3 + 1] - P[i * 3 + 1]) < .004 && P[k * 3 + 2] > P[i * 3 + 2] + .008) { claw[a] = 2; break } }
  }

  for (const side of 'LR') for (const [name, long] of [...[1, 2, 3, 4, 5].map(f => [`finger${f}-3.${side}`, .016]), ...[1, 2, 3, 4, 5].map(f => [`toe${f}-1.${side}`, .013])]) {
    const b = bone[name]; if (!b?.tail) continue
    const i0 = data.bones.indexOf(b), d = b.tail.map((v, c) => v - b.head[c]), l = Math.hypot(...d), u = d.map(v => v / l), mine = []
    for (let a = 0; a < n; a++) { const i = top.first[a]; let w = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (J[k] === i0) w += W[k]; if (w > 90) { const r = [0, 1, 2].map(c => Q[a * 3 + c] - b.head[c]); mine.push([a, r, r[0] * u[0] + r[1] * u[1] + r[2] * u[2]]) } }
    if (!mine.length) continue
    const end = Math.max(...mine.map(m => m[2]))
    for (const [a, r, t] of mine) {
      const s = smooth(t, end - .015, end - .002); if (!s) continue
      claw[a] = Math.max(claw[a], smooth(s, .25, .7))
      for (let c = 0; c < 3; c++) Q[a * 3 + c] += u[c] * long * s * s - (r[c] - u[c] * t) * .55 * s * s
    }
  }

  N = normalsOf(Q, top)
  let tone = new Float64Array(n)
  for (let a = 0; a < n; a++) {
    const l = top.link[a]; let dip = 0
    for (const b of l) dip += (Q[b * 3] - Q[a * 3]) * N[a * 3] + (Q[b * 3 + 1] - Q[a * 3 + 1]) * N[a * 3 + 1] + (Q[b * 3 + 2] - Q[a * 3 + 2]) * N[a * 3 + 2]
    tone[a] = clamp(N[a * 3 + 2] * .75 - clamp(dip / (l.length || 1) / .0016, 0, 1) * 1.2 - crest[a], -1, 1)
  }
  for (let r = 0; r < 3; r++) { const was = tone.slice(); for (let a = 0; a < n; a++) { let s = was[a]; for (const b of top.link[a]) s += was[b]; tone[a] = s / (top.link[a].length + 1) } }

  const mantle = new Float64Array(n)
  for (let a = 0; a < n; a++) {
    const ax = Math.abs(Q[a * 3]), y = Q[a * 3 + 1], out = smooth(N[a * 3 + 1] - N[a * 3 + 2] * .7, -.25, .6)
    mantle[a] = .85 * out * smooth(y, neck[1] - .15, neck[1] - .05) * (1 - smooth(y, neck[1] + .01, neck[1] + .05)) * (1 - smooth(ax, .2, .3)) * (1 - head[a])
    mantle[a] = Math.max(mantle[a], .75 * smooth(Math.abs(N[a * 3]) - N[a * 3 + 2] * .5, .2, .9) * smooth(y, knee[1], yLow + .02) * (1 - smooth(y, yLow + .05, hip[1])) * (1 - arm[a]))
  }

  const lo = [9, 9, 9], hi = [-9, -9, -9]
  for (let a = 0; a < n; a++) for (let d = 0; d < 3; d++) { lo[d] = Math.min(lo[d], Q[a * 3 + d]); hi[d] = Math.max(hi[d], Q[a * 3 + d]) }
  const size = hi.map((v, d) => v - lo[d]), packed = new Uint16Array(part.count * 3), K = part.count
  const attr = new Float32Array(K * 3) // cover, claw (2: inside the mouth), tone
  for (let i = 0; i < K; i++) {
    const a = top.id[i]
    for (let d = 0; d < 3; d++) packed[i * 3 + d] = Math.round((Q[a * 3 + d] - lo[d]) / size[d] * 65535)
    attr[i * 3] = Math.max(cover[a], mantle[a]); attr[i * 3 + 1] = claw[a]; attr[i * 3 + 2] = tone[a]
  }
  const parts = data.parts.slice(); parts[at] = { ...part, p: base64(new Uint8Array(packed.buffer)), lo, size }
  got = { data: { ...data, parts }, attr, weld: top.id }
  cache.set(data, got); return got
}

Object.assign(exports, { HIDES, HIDE_IDS, prepare })
}
__m['words.js'] = exports => {
const W = {
  depth: '深度画像', edge: '輪郭画像', depthHint: '手前ほど白く', edgeHint: '白地に黒い線',
  pitch: '胴の前傾', stockTitle: '原型から選ぶ', lineTitle: '異形化', sprout: '背中の隆起', reroll: '角と突起を変える',
  upperHint:'手・肘・頭の点を引っぱれます。点を押すと軸が出ます。', bullHead:'牛頭', bullSource:'シカの骨格を元にした創作の牛頭です。', skinMenu:'外皮', fixedScale: '縮尺をそろえる', scaleLabel: n => '基準に対する倍率 '+n+'倍', stride: '馬の歩幅', barrel: '馬体の長さ',
  tall: '巨人と小人は「縮尺をそろえる」で大きさを比較できます。', horseNote:'腕や首はポーズで動かせます。馬の脚は歩幅で調整します。骨は概略です。',
  projection:'表示用の倍率です。支えの計算は人型の骨格を基にした参考値です。', hybridMass:'馬体や霧を含む全身の重さは計算していません。',
  ghostNote:'上半身にポーズを付けられます。腰から下は霧の形に変わります。', horseTraits:['踏み出す脚','馬体の長さ'], mistTraits:['長い指','大きな目'],
  races: { bird:'鳥型',snake:'蛇型',fish:'魚型',wolf:'四足獣型', trike:'四足恐竜型', alien:'宇宙人', burrow:'地底人', centaur:'ケンタウロス',minotaur:'ミノタウルス',titan:'巨人',dwarf:'小人',zombie:'ゾンビ',ghost:'幽霊', fiend: '魔獣', holy: '聖獣', dragon: '竜人', giant: '角の巨人', beast: '獣人種', mutant: '変異種' },
  shapes: { bird:'ワシの左右の翼、風切羽、鉤爪を別々に動かせます。',snake:'鎌首をもたげ、とぐろを巻いたコブラです。',fish:'胸びれ、背びれ、尾びれが動くサメです。',wolf:'長い脚と豊かな毛並みを持つ、オオカミ型の獣。', trike:'重い胴と大きな襟飾りを持つ、トリケラトプス型の恐竜。', alien:'青白い肌と黒い目。細長い三本指。', burrow:'厚い岩の装甲と、地面を掘る四本の爪。', centaur:'四脚の馬体と、人型の上半身。', minotaur:'シカの骨格から作った牛頭に、太い首とひづめ。',titan:'岩の冠を頂き、大きな拳を構える巨人。',dwarf:'とがった耳に長いひげ、ずんぐりした小人。',zombie:'濁った目とひびの入った肌。片脚を引きずる姿勢。',ghost:'光の縁を残して、裾が霧に溶ける幽霊。' , fiend: '前傾した胸と太い肩、牙のあるシカの頭。', holy: '枝角を広げ、長い首と白い毛を持つ。', dragon: '背びれのような突起と太い尾、三本の指。', giant: '小さな頭に、分厚い胸と腕。', beast: '長い腕と肩の毛、ひづめの足。', mutant: '四本の腕。左右で異なる目と前腕。' },
  lineage: (name,g) => (name || 'オリジナル') + (g ? '　' + g + '世代目' : '　原型'),
  birth: '突然変異', chooseChild: '次の個体を選ぶ', progress: (n,total) => n === total ? '「候補に戻る」で選び直せます。' : '候補を作成中　' + n + ' / '+total,
  closeLine: '閉じる', trialError: 'この形は描画できませんでした。', retry: '再試行',
  traits: ['長い首', '肩と胸郭', '変わり角', '片腕の発達', '長い頭骨', '腕の本数', '脚と足先', '背骨と突起', '尾と短い脚'],
  tipLine: '今の形から9体を作ります。選択後も「取り消し」で親に戻れます。',
  title: 'Chimera Pose', disclaimer: '実在の人体や病気を示すものではありません', loading: '読み込んでいます…', failed: '読み込めませんでした。ページを再読み込みしてください。', noGL: 'この端末では3Dを表示できません。',
  man: '男性', woman: '女性', sex: '体の型',
  support: '支える体にする', on: '入', off: '切',
  looks: { bones: '骨だけ', both: '骨＋皮膚', hide: '皮膚で覆う' }, hideLabel: '皮膚の色',
  surfaceLabel: '顔と手足の質感', surfaces: { scales: 'うろこ', smooth: 'ツルツル', fur: '短い毛' },
  hides: { stone: '石の色', moss: '苔の色', deep: '深い青', violet: '紫', rust: 'さび色', bone: '骨の白' },
  irises: { amber: 'こはく色', red: '赤', ice: '水色', moss: '苔の色', violet: '紫', black: '黒' },
  pupils: { slit: '縦の細い瞳', round: '丸', bar: '横長' }, shapeEnds: ['縦長', '丸', '横長'],
  shape: v => Math.abs(v) < .03 ? '丸' : `${v < 0 ? '縦長' : '横長'} ${Math.round(Math.abs(v) * 100)}%`, percent: n => `${n}%（標準は0%）`, lookLabel: '見え方',
  undo: '取り消し', redo: 'やり直し', whole: '全身',
  grip: 'パネルの高さを変える',
  samplesTitle: '見本', surprise: 'おまかせ', restore: 'もとに戻す',
  samples: { 'big-head': '大頭', 'long-neck': '長首', 'wide-shoulder': '広い肩', 'long-trunk': '長い胴', 'big-jaw': '大あご', 'six-arms': '六本腕', 'long-limbs': '長い手足', 'deer-neck': 'シカの頭と長い首', 'gorilla-horns': 'ゴリラの頭と巻き角', 'mammoth-tail': 'マンモスの頭としっぽ' },
  animalTitle: '動物の部品', animalTabs: { head: '頭', horns: '角', tail: 'しっぽ', limbs: '手足' },
  heads: { human: '人', deer: 'シカ', mandrill: 'マンドリル', baboon: 'ヒヒ', gorilla: 'ゴリラ', mammoth: 'マンモス', triceratops: 'トリケラトプス' },
  hornKinds: { none: 'なし', straight: 'まっすぐ', curled: '巻き角', antlers: '枝角' },
  handKinds: { human: '人の手', claws: 'かぎ爪' }, footKinds: { human: '人の足', claws: 'かぎ爪', hoof: 'ひづめ' },
  tails: { none: 'なし', short: '短い', middle: '長い', long: 'とても長い' }, handRow: '手', footRow: '足', fine: '大きさや形を調整',
  animalSource: '動物の骨：スミソニアン博物館のCC0データ（軽くするために簡略化し、大きさは人の体に合わせて変えています）。角・しっぽ・爪・ひづめは自作の形です。',
  partsTitle: '部位を選んで変える', partsHint: '3Dの骨を押しても選べます。', back: '部位一覧', resetPart: '標準に戻す',
  standard: '標準', differences: '標準と違う設定', changesOnly: n => '標準と違う部位だけ表示（' + n + '）',
  unequal: '左右差あり', eyesOff: '非表示', armsTotal: n => n + '本', perHand: n => '片手' + n + '本',
  ratio: n => n + '倍', openAngle: n => '開き' + n + '°', bulge: n => '突出' + n + '%',
  shortKnobs: { size: '大きさ', tall: '縦', wide: '幅', deep: '前後', length: '長さ', long: '長さ', thick: '太さ', width: '幅', depth: '奥行', gap: '間隔', pupil: '瞳', spread: '開き' },
  linked: '左右そろえる', left: '左', right: '右',
  parts: { eyes: '目', head: '頭', horns: '角', tail: 'しっぽ', jaw: '下顎骨', cervical: '首の骨', clavicle: '鎖骨', ribs: '肋骨・胸', lumbar: '腰の骨', pelvis: '骨盤', arms: '腕の本数', upperArm: '上腕', forearm: '前腕', hand: '手', fingers: '指', thigh: 'もも', shank: 'すね', foot: '足' },
  knobs: {
    'head.kind': '頭の形', 'horns.kind': '角の形', 'horns.size': '角の大きさ', 'horns.spread': '角の開き', 'tail.length': 'しっぽの長さ', 'tail.thick': 'しっぽの太さ', 'hands.kind': '指先', 'feet.kind': '足先',
    'eyes.show': '眼球を出す', 'eyes.size': '大きさ', 'eyes.shape': '細さ', 'eyes.bulge': '飛び出し', 'eyes.gap': '間隔', 'eyes.pupil': '瞳の大きさ', 'eyes.kind': '瞳の形', 'eyes.iris': '瞳の色',
    'head.size': '全体の大きさ', 'head.tall': '縦', 'head.wide': '横', 'head.deep': '前後',
    'jaw.size': '大きさ', 'jaw.long': '長さ', 'jaw.wide': '幅', 'jaw.open': '口を開ける',
    'cervical.count': '頚椎の本数', 'cervical.length': '1個の長さ', 'clavicle.length': '長さ',
    'ribs.pairs': '肋骨の対の数', 'ribs.mode': '12対より増やした時', 'ribs.width': '胸の幅', 'ribs.depth': '胸の奥行き',
    'lumbar.count': '腰椎の本数', 'lumbar.length': '1個の長さ', 'pelvis.width': '骨盤の幅',
    'upperArm.length': '長さ', 'upperArm.thick': '太さ', 'forearm.length': '長さ', 'forearm.thick': '太さ', 'thigh.length': '長さ', 'thigh.thick': '太さ', 'shank.length': '長さ', 'shank.thick': '太さ',
    'arms.pairs': '腕の対の数', 'fingers.count': '指の本数（片手）', 'hand.size': '手の大きさ', 'fingers.length': '指の長さ', 'foot.size': '足の大きさ'
  },
  modes: { long: '胴を伸ばす', pack: '胴に詰める' },
  times: x => `標準の${x}倍`, count: (n, std, unit) => `${n}${unit}（標準は${std}${unit}）`, degrees: n => `${n}°（標準は0°）`,
  units: { 'cervical.count': '個', 'lumbar.count': '個', 'ribs.pairs': '対', 'arms.pairs': '対', 'fingers.count': '本' },
  less: '減らす', more: '増やす',
  neck: cm => `頭が胸に当たらないよう、首を約${cm}cm伸ばしています。`, neckShort: '首の本数が少ないため、あごが胸に重なります。',
  loadParts: { skullBase: '頭蓋の付け根', cervical: '頚椎', thoracic: '胸椎', lumbar: '腰椎', ribs: '肋骨', pelvis: '骨盤', clavicle: '鎖骨', scapula: '肩甲骨', humerus: '上腕骨', forearm: '前腕の骨', femur: '大腿骨', shank: 'すねの骨', hand: '手の骨', foot: '足の骨' },
  side: { L: '左の', R: '右の' },
  burden: (name, load) => `${name}：負担は標準の${load}倍`,
  carry: k => `支えるには太さ${k}倍`, carryOk: '今の太さで支えられます', fragile: '折れやすい状態です', within: '骨の余裕の内側です',
  cannot: 'この絵の上限（標準の6倍）まで太くしても支えきれません', cannotAt: names => `（${names}）`,
  noLoad: name => `${name}：支えの計算をしていない骨です`,
  legend: '骨の負担（標準の何倍）', legendMarks: ['1倍', '2倍', '5倍〜'],
  quick: {
    'pose/stand': '立つ', 'pose/41': '腰に手', 'pose/squat': 'しゃがむ', 'pose/armsup': '両腕を上げる', 'pose/oneleg': '片脚立ち', 'pose/1': '走る', 'lib/0325': 'ジャンプ', 'pose/25': 'いすに座る', 'pose/23': '床に座る',
    'lib/0288': '振りかぶる', 'lib/0117': 'パンチ', 'lib/0052': '拳を突き上げる', 'lib/0033': '腕を組む', 'lib/0063': '両手を広げる', 'lib/0025': '空を飛ぶ', 'lib/0409': '低く構える', 'lib/0197': '床をはう', 'lib/0076': 'お辞儀'
  },
  poseModes: ['ポーズを選ぶ', '関節を動かす'], jointHint: '点を押すと軸が出ます。手・足・肘・膝・頭・腰の点は引っぱれます。', jointPick: '動かす関節を選ぶ', near: 'ここに寄る',
  joint: { body: '全身', loin: '腰（胴の下）', chest: '胸（胴の上）', neck: '首', jaw: 'あご', eyes: '目', tail0: 'しっぽの根元', tail1: 'しっぽの中ほど', tail2: 'しっぽの先', girdle: '肩甲骨・鎖骨', shoulder: '肩', elbow: '肘', forearm: '前腕', wrist: '手首', fingers: '手の指', hip: '股関節', knee: '膝', ankle: '足首', toes: '足の指' },
  pairName: n => `${n}組目の`, armWord: '腕', legWord: '脚', trunkWord: '胴と頭',
  quadJoint: {body:'骨盤と全身',chest:'背骨と胸',neck:'首の付け根',head:'頭',jaw:'下あご',shoulder:'前脚の肩',elbow:'前脚の肘',wrist:'前脚の手根',fingers:'前足先',hip:'後脚の股関節',knee:'後脚の膝',ankle:'後脚の飛節',toes:'後ろ足先'},
  quadHint:'大きな点をドラッグして足先や頭を動かせます。小さな点を押すと角度を調整できます。',
  quadRange:'創作用に推定した範囲です。極端な姿勢では、脚が重なったり足が浮いたりすることがあります。',
  moves: {
    quadCarpus:['手根を曲げる','伸ばす','曲げる'], quadHock:['飛節を曲げる','伸ばす','曲げる'], quadPawTurn:['足先を回す','内へ','外へ'],
    bodyPitch: ['前後に傾ける', '後ろへ', '前へ'], bodyYaw: ['向きを変える', '右へ', '左へ'], bodyRoll: ['横に傾ける', '左へ', '右へ'], height: ['床からの高さ', '低く', '高く'],
    loinBend: ['曲げる／反らす', '反らす', '曲げる'], loinTurn: ['ひねる', '右へ', '左へ'], loinLean: ['横に倒す', '左へ', '右へ'],
    chestBend: ['曲げる／反らす', '反らす', '曲げる'], chestTurn: ['ひねる', '右へ', '左へ'], chestLean: ['横に倒す', '左へ', '右へ'],
    neckBend: ['曲げる／反らす', '反らす', '曲げる'], neckTurn: ['回す', '右を向く', '左を向く'], neckLean: ['横に倒す', '左へ', '右へ'],
    shrug: ['肩を上げる／下げる', '下げる', '上げる'], protract: ['前に出す／後ろに引く', '引く', '出す'],
    armFlex: ['前に上げる／後ろに引く', '後ろへ', '前へ'], armSide: ['横に上げる／下ろす', '下ろす', '上げる'], armTwist: ['腕をねじる', '内へ', '外へ'],
    elbow: ['肘を曲げる／伸ばす', '伸ばす', '曲げる'], forearm: ['手のひらを返す', '内へ', '外へ'], wristFlex: ['手首を曲げる／反らす', '反らす', '曲げる'], ulnar: ['手首を横に曲げる', '親指側', '小指側'],
    grip: ['全部の指を握る', '開く', '握る'], thumb: ['親指', '伸ばす', '曲げる'], finger: ['指', '伸ばす', '曲げる'],
    legFlex: ['脚を前に上げる／引く', '後ろへ', '前へ'], legSide: ['脚を開く／閉じる', '閉じる', '開く'], legTwist: ['脚をねじる', '内へ', '外へ'],
    knee: ['膝を曲げる／伸ばす', '伸ばす', '曲げる'], ankle: ['つま先を下げる／上げる', '上げる', '下げる'], eversion: ['足の裏を返す', '内へ', '外へ'], toes: ['足の指を反らす／曲げる', '曲げる', '反らす'],
    jaw: ['口を開ける', '閉じる', '開ける'], lookUp: ['上下を見る', '下', '上'], lookSide: ['左右を見る', '右', '左'], tailUp: ['上げる／下げる', '下げる', '上げる'], tailSide: ['左右に振る', '右へ', '左へ']
  },
  fingerName: (i, n) => i === 0 ? '親指' : n === 5 ? ['人差し指', '中指', '薬指', '小指'][i - 1] : `指${i + 1}`,
  rangeOf: (lo, hi) => `範囲 ${lo}〜${hi}（推定）`, resetJoint: 'この関節を戻す', copySide: side => `${side}側も同じに`, flipJoint: '左右を反対に',
  followFirst: '1組目に合わせて動く', nowOwn: n => `${n}組目を別々に動かします`,
  keepRange: '動く範囲を守る', rangeNote: '「推定」の範囲は、人の関節の資料をもとに決めた目安です。形を変えた体や動物の部品で実際に動く範囲は分かりません。骨の太さや長さによるぶつかりは計算していません。範囲の外の角度は朱色で出ます。',
  mirrorAll: 'ポーズ全体を左右反転', resetAll: '動かした分を全部戻す', myPoses: 'この端末に保存したポーズ', poseName: 'ポーズの名前', keepPose: 'ポーズを保存', myPose: n => `ポーズ${n}`, kept: n => `「${n}」を保存しました`, remove: '消す', cannotKeep: 'この端末には保存できませんでした',
  jointNotes: {
    loin: '腰の骨の本数が多いほど、曲がる範囲が広がります（1個ぶんは同じ）。', neck: '首の骨の本数が多いほど、曲がる範囲が広がります（1個ぶんは同じ）。',
    girdle: '肩甲骨と鎖骨は、範囲を守らない時も決まった幅の中で動きます。', fingers: '指は1本ずつ曲げます。指を開く動きはありません。', jaw: '頭の形のつまみで開けた分に足して開きます。',
    tail: '押した所より先が一緒に動きます。床より下へは行きません。'
  },
  quickTitle: 'よく使うポーズ', search: 'ポーズを言葉で探す（例：座る、走る）', found: n => `${n}件`, none: '見つかりません', more_: 'もっと見る', allTitle: n => `すべてのポーズ（${n}）`, air: '',
  saveTitle: '画像を保存・シェア', savePng: '背景あり', savePngClear: '背景透過',
  copy: '編集用リンクをコピー', copied: 'コピーしました。このリンクから編集を再開できます。', copyHand: '下のリンクを長押ししてコピーしてください。', linkLabel: 'この体とポーズのリンクを表示',
  close: '閉じる',
  post: {
    ja: {
      title: '投稿文', language: '投稿文の言語', close: '閉じる',
      draft: 'Chimera Poseで怪物を作りました。\n#KaradaPose #ChimeraPose\nhttps://hanageruge.com/works/chimera-pose',
      save: '画像を保存', share: '画像をシェア', hint: '画像は長押しでも保存できます。',
      copy: '投稿文をコピー', copied: '投稿文をコピーしました。', select: '選択した投稿文をコピーしてください。',
      x: 'Xに投稿 ↗', note: '画像は先に保存し、Xの下書きに添付してください。',
      failed: '共有画面を開けませんでした。画像を保存し、投稿文をコピーしてください。',
      imageOnly: '共有先によっては画像だけが届きます。投稿文はコピーして使えます。'
    },
    en: {
      title: 'Caption', language: 'Caption language', close: 'Close',
      draft: 'Made with Chimera Pose.\n#KaradaPose #ChimeraPose\nhttps://hanageruge.com/en/works/chimera-pose',
      save: 'Save image', share: 'Share image', hint: 'You can also press and hold the image to save it.',
      copy: 'Copy caption', copied: 'Caption copied.', select: 'Copy the selected caption.',
      x: 'Post on X ↗', note: 'Save the image first, then attach it to your draft on X.',
      failed: 'Could not open sharing. Save the image and copy the caption instead.',
      imageOnly: 'Some apps only receive the image. You can also copy the caption.',
      savePng: 'Background', savePngClear: 'Transparent', depth: 'Depth', edge: 'Outline'
    }
  },
  saveNote: 'リンクを開くと現在の体形とポーズを復元できます。データはこの端末とリンクの中に保存されます。',
  waitForModel: '体の更新が終わってから、もう一度お試しください。', saveFailed: '画像を作成できませんでした。もう一度お試しください。',
  how: '計算のしくみ', reserve: '骨の余裕', reserveNote: '1＝標準の体と同じ余裕を保つ。2＝余裕を半分まで使う（最初の値）。3＝さらに使う。大きいほど細い骨で支えます。',
  howText: [
    '重さは部位の体積に比例させています。大きさ3倍の頭は、重さ27倍です。',
    '立った姿勢で、上の重さを下の骨へ順に足し、支える骨の太さを決めます。',
    '押しつぶす力（圧縮）、曲げる力、細長い骨が折れ曲がる力（座屈）の3つを見て、一番太くなる値を使います。',
    '支える側を太くすると体も重くなるので、太さが変わらなくなるまで計算をくり返します。',
    '推定で決めた値：全身の重さ70kg、骨の余裕（下のつまみ）、色が変わる境目、太さの上限6倍（絵の上限）。部位ごとの重さの割合は de Leva（1996）の値をもとにしています。',
    'これは絵を作るための規則です。人の骨が折れるかどうかの予測には使えません。'
  ],
  mass: kg => `この体の重さの目安：約${kg}kg`,
  credits: '自作コード・造形・ポーズは CC0 1.0。人の骨は Blender Studio、皮膚は MakeHuman、外部ポーズも CC0。3D表示は Three.js と OrbitControls（MIT）。'
}

Object.assign(exports, { W })
}
__m['thumbs.js'] = exports => {
const HEAD_THUMBS = {
  human: 'data:image/webp;base64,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',
  deer: 'data:image/webp;base64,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',
  mandrill: 'data:image/webp;base64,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',
  baboon: 'data:image/webp;base64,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',
  gorilla: 'data:image/webp;base64,UklGRtIJAABXRUJQVlA4WAoAAAAgAAAAfwAAfwAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDgg5AcAAHAkAJ0BKoAAgAA+YSiSRyQiIaEoEwuAgAwJZwDTlJitCBYlrwrFvL/3Pwl8lHwOUvcL/KPwJ+884/Bn4h6hHsXfnbH9+P/ecfmmM0APJh/yPIf9W+wT+u3W29Gs67uyPWKXg3PGV4H9/q09FyGv70QqEcAiIiq95/2BPSysWddz9mjeLz5GoJJACYSdpJvLLBoB6maJKKwWhpL9FVP62rcQ1O295jc4a9DPpcpP1pz67325fdig8m/iDuzdGnfLB8Dzd88kmuZA2ZCmX0hGc5gCuwvRhKCP9ZxYYfT7TJ3XdeOkPx3iuqNwFztcLe+/X/NqDxEmdeXViZ62OOz1KDlAznY2zhg4x6ZWi+K37jO/mb/LzFK3EG9k/t/MmuILf2SWPLUIWG/V1NKG5AD+++FX9iPlADUSACSirqKnrOjn+HnAJ51HCK179in8SYyoME1UL/E/UOrk0O0/qScZAoubuDXwaWD1OSwfc79ZzOzpMfrjAzmomNJ8bsF270hOUbhu/6lOKs6FP9AkFQCf5QH8/ViITz7x7p7cqJzFLtpa+eOnla7GY3VRTltZcnxtrAUGxbZTKI7YPcvGIVdKGuw/wAhVncd7TPBn+y2x/oOVvPvpwWHeuoRqRfu12L25yqzai222PzdPo9JMjGPHwjXMfl2hbMN8P7/ESv4hhEaMEksX9wdANPivjOELWbAZHGWHvRa+2aRASin++h9ek3WU1zxe69Nr9GG8ZsCh0g76QL11D0V2bKWqQi9fDlcOhfBQrf+/ZiM93sPVvuYj1zvd0M+bbDQeWBbdQhKahyRi74ZovxKcgjvxIFTfcpbTRv3laCx/CEkbKgI/eLT0pUc+pjdyKhCuhRziswICPvInPl+AIMfMaVDOccVR0sKS0dKz54iPKnH/RrIfw/BuxSXBp5h6+G0m1RGr+6DmFeBg7z9PR/ruilmmoHqh6dWUjvplbkZtkUzlufN461zMrYtx82dH1jmpRGJ0DewmeiMCuPATOeWKHhBdapQh72YWa49K6cKj+BIGuwVeOI6bRdJnb4oQEBboT8gpw3ArgtzZGc8Vv+GTiYQgMZ0j8H75E4CboXDC5zY7NFxfxCMUf1GTnK7GWDfs5O4cAqhcb5ZmU/3NX4JBdKbWQk5vcRa0uwlqR4ZkW6L4GVyGnmc0CMSVPdQZflrXHWFd/R+oMXJ3W7C3HnyWCwSmn4/QLrLKF1RFAs3TJb3FHpIior97EZoi2hAfBpPUv+NjLisrElRhYs6vjK/DrPz2GfeKuZ6z7fC9kQYAiJKptD/hkqxCQPcH03PPRWRfwBixV5ZajQF0MUp7Nd4bNzbFFieqrWLFTDr8jqdrsUZI5PkbHezcwVOjt+jQLi6++GW206nYgio/aYm4lfMP7B1VmEp4DUnyIyYxPT6MOu6xEotH7e4NRsYQK4lMKhnDWGrvrjA9uMsvriMgSB6RfmVblibDkRk2ztfBUs1+2vwSRJx6h0UKghUd7v56L98jcQfyI2j3+8t9Y6wCWadg+UVgWlQsS4vjoE2RVqGrUo3zbyeGGQKBj8iSWAMzuHQ9MxK2DoDKPsiXargZfCcfFSvh4Ub5IUkq+Dq1FeImx8UndOU04Vchwv7tn7pIO5T/mWfNx0JEWFUA5l3KZTZH8XYpMlYnVjBL5+7Jx9heXcNTUYIA8fHSyjOLQJmNkcwj3HeK8o9Xq6yUjDAyZlYbqGQN7zDcfSUWBBK9XmNUwsWMByUd8DSUK1MdofYuqg6Ftvn5yinaeTHc+Nf2vwugnzf9HDvIuBlB+7WBUc086rqozeMIAAALfzvQdfHxRDvm7oIWKm5l6jvjffqVefEMWbk/Ce37rRm15mMChiutcyTPKZO0DGJYCc1UngbpWRVU3+DyY4nNyUrbsDShef770OG3tQvzV80TFFyesOW2J2Qh6ctSNWBtt+OnywQd57d4S18qmwo5A86bCukwaauxq+JHMhV+xbX3ofz7PX3WsWLaGurvYFGTPN3JxfqSwdQ3HY7FwwIj/zQ3QetYppCPFrZfiZ6mLjAj8vLYZDpsKqXYIYRY32Kowrwi6T0y41/icPpT3wOUxZsQdv8PrK2zfjqhWnUsPnAHJ8N/7/+cCxybvDTV4oBUPn1ZVuNKmuFsMcWzXlkQhPo6s860yVyTGWf49URV5W422uwu+Af9IobUPs7NVXfh5WcKDW2hMcYH6bM/0vsmp7ZpaU9NeMAOE9VWMejYsbTY8K4G5dm9s6Lp3+2ZrG2t4ksYO10OdVf+ridaEG1uepgDSt+hSMu8/IzRvGBFYiXVOc8aUeWmvzrcnZFw03Nr93MHNVyDx3CAj8DNzXaaDoAkhAtpQjZlSUAKyXZr2X/EJaKbkN2hmAiA5n5saH/J/vCLlYcJc++1+QP5QAld48dbJOj8vLtZ8kZsDtIvdT71cvFN0iZv6opvWFTaWJmCDxCCwUSOKuOKk7xzcliFejazpecXGyFJ+d5vdk1JPoZxc3rtJaqSui6DDCp5jt91hdh7j6W3vW8DurwJLexNFQdEZsPZEBCG4lhyc0zDP6Z7EZt/3U/O9i28Y9sOpZU/msaKAl+qDuU/lZf7PLofQqv7Dd+Ac57V+2r79UeLQxuLKJPROZkyvH4mmSrXdvXPQc/qniMS9E3TL8HLuqIvx2qo0jzsOCvaLf8SCjbUj8bth43QAAA=',
  mammoth: 'data:image/webp;base64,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',
  triceratops: 'data:image/webp;base64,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'
}

Object.assign(exports, { HEAD_THUMBS })
}
__m['hide-material.js'] = exports => {
const T = __req('three')

const PARS = `
uniform vec3 hideMain, hideCover, hideBelly;
varying vec3 vRest, vHide; varying float vFront;
vec3 hash3(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
float noise3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  float a = hash3(i).x, b = hash3(i + vec3(1, 0, 0)).x, c = hash3(i + vec3(0, 1, 0)).x, d = hash3(i + vec3(1, 1, 0)).x,
    e = hash3(i + vec3(0, 0, 1)).x, g = hash3(i + vec3(1, 0, 1)).x, h = hash3(i + vec3(0, 1, 1)).x, k = hash3(i + 1.).x;
  return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y), mix(mix(e, g, f.x), mix(h, k, f.x), f.y), f.z); }
vec2 scales(vec3 p) { vec3 i = floor(p - .5), f = p - i; float a = 8., b = 8., own = 0.;
  for (int k = 0; k < 8; k++) {
    vec3 g = vec3(k & 1, (k >> 1) & 1, k >> 2), h = hash3(i + g), r = g + .2 + h * .6 - f; float d = dot(r, r);
    if (d < a) { b = a; a = d; own = h.x; } else if (d < b) b = d; }
  return vec2(smoothstep(0., .42, sqrt(b) - sqrt(a)), own); }
`

const BUMP = `
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  float curve = (dot(dFdx(normal), sx) + dot(dFdy(normal), sy)) / max(dot(sx,sx) + dot(sy,sy), 1e-10);
  float recess = smoothstep(3., 100., -curve);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1) * faceDirection;
  normal = normalize(abs(det) * normal - sign(det) * (dFdx(height) * r1 + dFdy(height) * r2));
`

const COLOUR = `
  float fwHide = length(fwidth(vRest));
  float washLow = noise3(vRest * 9.5) - .5;
  float mottling = noise3(vRest * 37. + washLow * .64) - .5;
  float grain = (noise3(vRest * 210.) - .5) * (1. - smoothstep(.002, .009, fwHide));
  float orbitDist = min(distance(vRest, socketA.xyz) / socketA.w, distance(vRest, socketB.xyz) / socketB.w);
  float socketShade = 1. - smoothstep(1.12, 2.5, orbitDist);
  float cheek = 1. - smoothstep(2.1, 6.8, orbitDist);
  float tone = clamp(vHide.z, -1., 1.);
  float throat = smoothstep(.22, .91, tone + washLow * .22);
  float claw = smoothstep(.24, .62, vHide.y);
  float mouth = smoothstep(.8, 1.3, vHide.y);
  float ivory = smoothstep(2.2, 2.45, vHide.y);
  float thick = smoothstep(.46, .93, vHide.x + .17 * mottling);
  float mantle = smoothstep(.15, .68, vHide.x + .2 * mottling);
  vec3 dye = mix(hideMain, hideCover, mantle * .89);
  dye = mix(dye, hideBelly, throat * mix(.36, .19, mantle));
  float value = dot(dye, vec3(.27, .58, .15));
  dye = mix(dye, value * vec3(.79, .94, 1.12), .28);
  dye *= vec3(.84, .88, .93) + washLow * vec3(.52, .46, .35) + .29 * mottling + .20 * grain;
  dye *= (1. - .51 * smoothstep(.05, 1., -tone)) * (1. - .54 * socketShade);
  vec3 coat = dye;
  float height = 0.;
  float coatRough = .58;
  float coatSheen = 0.;
`
const PLATES = `
  if (plateShare > 0.) {
    vec3 q = vRest;
    q.y += .16 * q.z - .18 * abs(q.x);
    q += vec3(.0019, .0034, -.0015) * mottling;
    vec2 pattern = vec2(.5);
    if (thick < 1.) {
      vec2 fine = scales(q * vec3(71., 86., 61.));
      vec2 coarse = scales(q * vec3(42., 54., 37.) + .62);
      pattern = mix(coarse, fine, max(cheek, smoothstep(-.35, .28, washLow + mottling * .35)));
    }
    if (thick > 0.) {
      vec3 shell = vRest - vec3(0., .48 * vRest.x * vRest.x, 0.) + .004 * mottling;
      vec2 plate = scales(shell * mix(vec3(21., 25., 23.), vec3(16., 34., 20.), smoothstep(-.1, .42, vFront)));
      pattern = mix(pattern, plate, thick);
    }
    float fade = 1. - smoothstep(.003, .018, fwHide / (1. + thick));
    float crown = smoothstep(.01, .54, pattern.x);
    float lip = crown * (1. - smoothstep(.35, .91, pattern.x));
    float raised = pattern.y - .5;
    float ridges = .42 + .58 * crown + .19 * lip + raised * .34;
    coat *= mix(1., ridges, fade * plateShare);
    height += (mix(.00118, .00265, thick) * (.72 * crown + .33 * pattern.x + .12 * lip)
              * (1. + .42 * raised) + .00033 * grain) * fade * plateShare;
    coatRough = mix(.69, .44 + .13 * mottling - .1 * raised, crown);
  }
`
const SMOOTH = `
  float finishShare = 1. - .31 * mantle;
  float film = noise3(vRest * vec3(63., 48., 62.) + .8 * washLow) - .5;
  coat *= vec3(1.01, .96, .99) + vec3(.32, .11, .16) * film + vec3(.04, -.05, .0) * mottling;
  coatRough = mix(coatRough, .365 + .105 * mottling + .115 * film + .07 * grain, finishShare);
  height += (.00038 * film + .00064 * mottling + .00017 * grain) * finishShare;
  coatSheen = finishShare * (.92 + .36 * film);
`
const FUR = `
  vec3 p = vRest;
  vec3 head = .5 * (socketA.xyz + socketB.xyz);
  float headSpan = max(.06, distance(socketA.xyz, socketB.xyz));
  vec3 localP = p - head;
  float faceShare = smoothstep(-1.32, -.48, localP.y / headSpan)
                  * (1. - smoothstep(1.1, 1.9, abs(localP.x) / headSpan));
  float flow = faceShare * (1.07 + .18 * sin(localP.z * 17.) + .24 * washLow);
  float cs = cos(flow), sn = sin(flow);
  p.yz = mat2(cs, sn, -sn, cs) * localP.yz;
  p.x *= 1. + .21 * clamp(vRest.y, -.72, .94);
  p.z += (.021 * socketShade + .01 * sin(p.y * 8. + p.x * 12.)) * faceShare;
  p.xz += vec2(.008, .018) * washLow + .004 * vec2(1., -.65) * mottling;
  float tuft = (noise3(p * vec3(108., 19., 108.)) - .5) * (1. - smoothstep(.004, .016, fwHide));
  p.xz += .005 * tuft * vec2(1., -.47);
  float lock = (noise3(p * vec3(310., 44., 310.) + 3.7) - .5) * (1. - smoothstep(.0013, .007, fwHide));
  float fibre = 0.;
  if (fwHide < .0035) fibre = (noise3(p * vec3(845., 78., 845.) - 2.4) - .5) * (1. - smoothstep(.0005, .0035, fwHide));
  float strands = .68 * tuft + 1.04 * lock + 1.16 * fibre;
  float tips = smoothstep(.13, .54, strands);
  float nap = clamp(.74 + strands + .24 * tips, .21, 1.9);
  float finishShare = (1. - .29 * mantle) * (1. - .76 * socketShade);
  coat *= mix(vec3(1.), vec3(nap) * vec3(.94, .98, 1.02) + tips * vec3(.24, .18, .11), finishShare);
  coatRough = mix(coatRough, .89, finishShare);
  height += (.0031 * tuft + .0015 * lock + .00058 * fibre) * finishShare;
  coatSheen = finishShare * nap;
`
const DETAILS = `
  coat = mix(coat, vec3(.02, .015, .014) * (.94 + .31 * grain), claw);
  coat = mix(coat, vec3(.057, .009, .012) * (.8 + .4 * mottling), mouth);
  coat = mix(coat, vec3(.47, .365, .21), ivory);
  height *= 1. - claw;
  coatSheen *= 1. - claw;
  coatRough = mix(coatRough, .42, claw);
  diffuseColor.rgb = coat;
`
const LIGHT = `
  vec3 eyeDir = normalize(vViewPosition);
  vec3 wn = inverseTransformDirection(normal, viewMatrix);
  float grazing = 1. - clamp(dot(normal, eyeDir), 0., 1.);
  float sky = smoothstep(-.67, .67, wn.y - .38 * wn.x);
  float softRim = grazing * grazing * (.11 + .89 * sky);
  outgoingLight *= (1. - .56 * recess) * mix(vec3(.55, .60, .71), vec3(.97, .99, 1.), sky);
  outgoingLight += vec3(.036, .054, .092) * softRim * (1. - claw);
`
const GLOSS = `
  vec3 bounce = inverseTransformDirection(reflect(-eyeDir, normal), viewMatrix);
  float strip = smoothstep(.57, .95, dot(bounce, normalize(vec3(-.83, .61, .34))))
              * (1. - smoothstep(.02, .4, abs(dot(bounce, normalize(vec3(.34, 0., .83))))));
  outgoingLight += vec3(.075, .093, .14) * coatSheen * (strip + .57 * softRim) * (1. - .6 * recess);
`
const SHEEN = `
  outgoingLight += coatSheen * (.009 + .44 * softRim) * mix(hideBelly, vec3(.4, .49, .63), .36);
`

const appearance = id => ['ghost', 'zombie', 'alien', 'burrow'].includes(id) ? id : ''
const eyeBounds = [0, 1].map(() => ({
  centre: new T.Vector3(0, 10, 0), radius: new T.Vector3(.01, .01, .01)
}))
const ALMOND = `
  vec3 socketCentre = position.x > 0. ? leftCentre : rightCentre;
  vec3 halfSize = position.x > 0. ? leftSize : rightSize;
  vec3 unitLid = (position - socketCentre) / halfSize;
  float rimWeight = smoothstep(.28, .67, unitLid.z) * (1. - smoothstep(-.92, -.1, extra.z));
  float tip = smoothstep(.1, .89, abs(unitLid.x));
  float lidY = unitLid.y * (1. - .51 * tip) + .26 * sign(socketCentre.x) * unitLid.x;
  lidY = mix(unitLid.y, lidY, rimWeight);
  float lidZ = sqrt(max(.001, dot(unitLid.yz, unitLid.yz) - lidY * lidY));
  if (rimWeight > 0.) transformed.yz = socketCentre.yz + vec2(lidY, lidZ) * halfSize.yz;
`
const CELADON = `
  float jade = smoothstep(.016, .09, hideMain.b - hideMain.g) * smoothstep(.018, .057, hideMain.g - hideMain.r);
  float glaze = dot(coat, vec3(.23,.67,.1));
  vec3 pearl = mix(coat * 1.21 + glaze * vec3(.26,.57,.63), glaze * vec3(2.05,4.44,3.63), jade);
  coat = pearl * (1. - .23 * socketShade) * (1. - .14 * mantle);
  height *= mix(.42, 1., max(mantle, plateShare));
  coatRough = mix(coatRough, .395, .37 * (1. - mantle));
  vec3 constellation = vec3(abs(vRest.x), vRest.yz) * 31. + vec3(.34,.7,.26);
  vec3 glintCell = hash3(floor(constellation));
  float starDist = length(fract(constellation) - .5 - (glintCell - .5) * .38);
  float lens = .073 + .08 * glintCell.z;
  float AAstar = clamp(fwHide * 12., .015, .16);
  float maskStar = smoothstep(.01, .47, glintCell.x + .36 * cheek) * (1. - claw)
                 * (1. - socketShade) * (1. - .69 * mantle) * (1. - smoothstep(.006, .021, fwHide));
  float points = (1. - smoothstep(lens - AAstar, lens + AAstar, starDist)) * maskStar;
  float hazeStar = (1. - smoothstep(0., .31, starDist)) * maskStar;
`
const STAR_LIGHT = `
  outgoingLight += vec3(.07,.91,.82) * (.22 * hazeStar + .085 * softRim) + vec3(.52,1.,.98) * points;
`
const BEDROCK = `
  vec3 slab = vRest * vec3(13., 18., 14.);
  slab.y += .43 * slab.x + .28 * slab.z;
  slab += vec3(.23,-.3,.12) * mottling;
  vec2 faceRock = scales(slab);
  float resolutionRock = 1. - smoothstep(.008,.031,fwHide);
  float faultRock = (1. - smoothstep(.012,.24,faceRock.x)) * resolutionRock;
  float rimRock = (1. - smoothstep(.025,.19,abs(faceRock.x - .29))) * resolutionRock;
  float iron = smoothstep(.66,.97,faceRock.y + .32 * mottling);
  float strata = sin((vRest.y + .27 * vRest.x - .09 * vRest.z + .008 * washLow) * 370.);
  float rockMix = (.51 + .49 * max(plateShare, mantle)) * (1. - .43 * cheek);
  vec3 basalt = mix(coat, vec3(dot(coat,vec3(.32,.5,.18))), .39);
  basalt *= (.56 + .58 * faceRock.y + .11 * strata * resolutionRock + .48 * grain);
  basalt += vec3(.18,.077,.02) * iron * (.25 + rimRock);
  basalt *= 1. - .83 * faultRock;
  coat = mix(coat, basalt, rockMix) * (1. - .47 * socketShade);
  height += rockMix * (.0011 * rimRock - .0034 * faultRock + .00066 * grain + .00027 * strata * resolutionRock);
  coatRough = mix(coatRough, .86 - .29 * iron, .79 * rockMix);
`
const MINERAL_LIGHT = `
  outgoingLight *= 1. - .44 * recess;
  outgoingLight += vec3(.33,.091,.008) * iron * rimRock * rockMix * (1. - claw);
`
const MIST = `
  float trail = 1. - smoothstep(trainEnd, .09, vRest.y);
  vec3 eddy = vRest;
  eddy.x += .048 * sin(6. * eddy.y + 3. * eddy.z) + .069 * washLow;
  eddy.z += .053 * sin(8. * eddy.y - 4. * eddy.x) + .027 * mottling;
  float gas = noise3(eddy * vec3(21., 6., 21.));
  float wisp = noise3(eddy * vec3(46., 13., 46.) + gas * 1.9);
  float vapour = smoothstep(.1, .91, .66 * gas + .34 * wisp + .15 * washLow);
  float energy = .7 + .43 * vapour;
  float litSkin = dot(coat, vec3(.24,.63,.13));
  coat = (.66 * coat + litSkin * vec3(.39, .87, 1.13)) * energy;
  coatRough = mix(coatRough, .51, .34);
`
const GHOST_LIGHT = `
  float frost = 1. - abs(dot(ghostNormal, eyeDir));
  float edgeGlow = smoothstep(.12, .98, frost);
  float spirit = (1. - .75 * recess) * (1. - .68 * socketShade) * (1. - .96 * mouth);
  vec3 aura = mix(vec3(.21, .79, 1.), normalize(hideMain + vec3(.021)), .27);
  outgoingLight *= .88;
  outgoingLight += aura * spirit * (.068 + .16 * vapour * trail + .59 * edgeGlow);
  outgoingLight += vec3(.2, .67, 1.) * socketShade * .14;
  outgoingLight += vec3(.39, .87, 1.) * smoothstep(.69, 1., frost) * .29;
  float trainAlpha = smoothstep(trainEnd, .18, vRest.y + (.095 + .21 * trail) * (vapour - .48));
  float ghostAlpha = trainAlpha * (.86 + .12 * vapour) * (1. - .52 * edgeGlow);
  ghostAlpha = mix(ghostAlpha, 1., smoothstep(.35, .55, vRest.y) * (1. - .26 * edgeGlow));
  ghostAlpha *= gl_FrontFacing ? 1. : .21;
  if (ghostAlpha < .012) discard;
  diffuseColor.a *= ghostAlpha;
`
const PARCHMENT = `
  vec3 pith = vRest + vec3(.031, -.013, .04) * washLow + vec3(.004, .007, -.004) * mottling;
  float bloom = noise3(pith * vec3(20., 15., 25.)) + .45 * mottling + .15 * grain;
  float patchiness = smoothstep(.52, .79, bloom);
  float spots = smoothstep(.54, .8, noise3(pith * 94.) + .34 * grain + .31 * mottling);
  float fault = noise3(pith * vec3(22., 9., 16.) + 9.7) + .23 * mottling - .51;
  float AA = clamp(fwidth(fault), .001, .14);
  float cracks = (1. - smoothstep(.006, .025 + AA, abs(fault))) * .055 / (.055 + AA);
  cracks *= smoothstep(.28, .61, bloom) * (1. - smoothstep(.005, .022, fwHide));
  float peeling = (1. - smoothstep(.01, .057 + AA, abs(fault + .063))) * patchiness;
  float powder = smoothstep(.39, .82, -washLow + grain * .24 + .3 * bloom);
  float dryValue = dot(coat, vec3(.27, .62, .11));
  vec3 ash = mix(coat * vec3(.85, 1.08, .97), vec3(.89, 1.06, .82) * dryValue, .46);
  ash = mix(ash, dryValue * vec3(.45, .49, .33), .81 * patchiness);
  ash *= 1. - .58 * spots;
  ash += vec3(.082, .081, .06) * (powder + .61 * peeling);
  ash *= (1. - .91 * cracks) * (1. - .59 * socketShade) * (1. - .37 * smoothstep(.31, .91, -tone));
  coat = ash;
  height += .00068 * peeling - .00155 * cracks - .00048 * spots + .00022 * grain;
  coatRough = mix(coatRough, .89, .55 + .32 * patchiness);
  coatSheen *= .46;
`
const DEAD_LIGHT = `
  outgoingLight *= 1. - .37 * recess;
  outgoingLight = mix(outgoingLight, vec3(.014, .013, .009), .58 * mouth * (1. - ivory));
`

const WILD_SURFACE = {
  skin:`
    coat=mix(dye,vec3(.39,.19,.115)*(.84+.32*tone+.12*mottling),.44);
    coat*=1.-.58*socketShade;
    height=.00051*grain+.00028*mottling; coatRough=.54+.13*grain;
  `,
  pelt:`float plateShare=0.;`+FUR+`
    coat=mix(coat,coat*vec3(1.28,1.18,1.14),.48+tone*.48);
    coatSheen*=1.42;
  `,
  plume:`
    vec3 vane=vRest*vec3(19.,12.,15.);
    vane.z+=.37*vane.y;
    vec2 overlap=scales(vane+.16*washLow);
    float streak=noise3(vRest*vec3(219.,34.,72.)+1.3*washLow);
    vec3 petrol=mix(vec3(.023,.034,.072),vec3(.012,.22,.185),overlap.y);
    coat=mix(dye,petrol,.54)*(.4+.75*overlap.x+.44*streak+.56*tone);
    height=.0022*overlap.x+.0013*streak;
    coatRough=.49;coatSheen=1.25;
  `,
  shell:`
    vec3 hull=vRest*vec3(5.,8.,6.);
    hull.y+=.21*hull.z;
    vec2 carapace=scales(hull+.09*mottling);
    float bevel=smoothstep(.008,.21,carapace.x);
    float edgePlate=1.-smoothstep(.035,.22,abs(carapace.x-.23));
    coat=(.51*dye+vec3(.11,.043,.018)*(.9+.5*carapace.y))*(.08+bevel*(.49+.97*carapace.y)+edgePlate*.38);
    height=.01*bevel+.0017*edgePlate+.0005*grain;
    coatRough=.31+.15*carapace.y;coatSheen=.51;
  `,
  decay:PARCHMENT,
  specter:`
    float ebb=noise3(vRest*vec3(12.,3.,14.)+.9*washLow);
    coat=(dye*.24+vec3(.014,.12,.165))*(.21+ebb);
    coatRough=.73;
  `,
  ice:`
    vec2 floes=scales(vRest*vec3(6.,3.,5.)+.34*washLow);
    float crack=1.-smoothstep(.0,.065,floes.x);
    float fog=smoothstep(.22,.83,floes.y+.34*mottling+.18*grain);
    coat=mix(.24*dye+vec3(.012,.135,.24),vec3(.54,.76,.87),.68*fog+.32*crack);
    height=.0014*floes.x-.0017*crack+.0007*grain;
    coatRough=.17+.35*fog;coatSheen=1.61;
  `,
  lava:`
    vec2 crust=scales(vRest*vec3(9.,10.,9.)+.36*washLow+.11*mottling);
    float glow=(1.-smoothstep(.004,.112,crust.x))*(.35+.78*crust.y+.17*mottling);
    coat=(vec3(.016,.011,.014)+.047*dye)*(.71+.56*crust.y+.33*grain);
    height=.006*crust.x+.0021*grain-.004*glow;
    coatRough=.82;
  `,
  rock:`
    vec3 slab=vRest*vec3(8.6,10.,8.5)+.37*washLow+.12*mottling;
    vec2 chips=scales(slab);
    float groove=1.-smoothstep(.005,.15,chips.x);
    float rim=smoothstep(.08,.32,chips.x)*(1.-smoothstep(.32,.64,chips.x));
    float grit=noise3(vRest*84.+1.4*washLow)-.5;
    float cleft=abs(noise3(vRest*vec3(13.,23.,11.)+.36*mottling)-.58);
    float seam=(1.-smoothstep(.007,.052,cleft))*(1.-smoothstep(.005,.014,fwHide));
    vec3 basalt=mix(vec3(.041,.038,.039),vec3(.23,.201,.153),.52+washLow+.23*grit);
    coat=(.76*basalt+.24*dye)*(.61+.62*chips.y+.52*grit+.69*grain+.25*rim);
    coat=(coat+.047*seam)*(1.-.9*groove)*(1.-.61*socketShade);
    height=.0065*chips.x+.003*rim+.0032*grit+.0011*grain-.001*seam;
    coatRough=.8-.21*rim;
  `,
  crystal:`
    vec3 gemP=vRest*vec3(9.,8.,10.);
    gemP.y+=.44*gemP.z;
    vec2 gems=scales(gemP+.14*washLow);
    float edge=1.-smoothstep(.003,.09,gems.x);
    float facet=clamp(gems.y+.08*mottling,0.,1.);
    float band=.5+.5*sin(26.*vRest.y+54.*vRest.z+2.*washLow);
    vec3 mineral=mix(vec3(.002,.018,.041),vec3(.034,.47,.53),facet*facet);
    coat=mineral*(.73+1.4*hideMain)*(.54+.45*gems.x+.057*band);
    coat=mix(coat,vec3(.19,.66,.65),edge*(.07+.31*facet));
    coat*=1.-.71*socketShade;
    height=.0039*gems.x+.0013*facet+.00026*band;
    coatRough=.19+.12*facet;
    coatSheen=.85;
  `,
  roots:`
    vec3 axis=vRest;
    float vertical=1.-smoothstep(.4,.79,vRest.y);
    axis.yz=mat2(1.-vertical,-vertical,vertical,1.-vertical)*axis.yz;
    axis.x+=.037*washLow+.007*mottling;
    axis.y+=.036*washLow-.004*mottling;
    float furrow=noise3(axis*vec3(49.,51.,6.)+washLow*.25);
    float fiber=noise3(axis*vec3(163.,147.,23.)+furrow*.56)-.5;
    float crest=smoothstep(.22,.73,furrow+.27*fiber);
    float split=1.-smoothstep(.14,.34,furrow+.19*fiber);
    vec3 wood=mix(vec3(.024,.009,.006),vec3(.28,.138,.052),crest);
    wood*=.72+.49*mottling+.68*fiber+.74*grain;
    float moss=smoothstep(.17,.47,washLow+.28*mottling+.09*grain);
    coat=mix(wood,vec3(.064,.089,.023)+.084*dye,moss)*(.74+1.16*hideMain);
    coat*=(1.-.76*split)*(1.-.68*socketShade);
    height=.0057*crest+.002*fiber+.0007*grain-.0029*split;
    coatRough=.89-.17*crest;
  `
}
const WILD_CATCH = {
  lava:`outgoingLight+=vec3(1.86,.22+.31*glow,.014)*glow*glow;`,
  specter:`outgoingLight+=vec3(.27,.95,1.15)*(.12*ebb+1.32*softRim);diffuseColor.a=clamp(.36+.47*ebb+.19*softRim,.21,.97);`,
  ice:`outgoingLight+=vec3(.43,.75,.92)*(.13*crack+.55*softRim);`,
  plume:`outgoingLight+=vec3(.01,.27,.31)*softRim;`,
  rock:`outgoingLight+=vec3(.36,.084,.01)*groove*smoothstep(.16,.48,washLow+.17*grit)*(1.-claw);`,
  crystal:`outgoingLight+=vec3(.044,.42,.47)*(.48*softRim+.29*edge*facet+.08*facet*facet)*(1.-claw);`,
  roots:''
}

function hideMaterial({ lids = false } = {}) {
  const colours = { hideMain: { value: new T.Color() }, hideCover: { value: new T.Color() }, hideBelly: { value: new T.Color() } }
  const sockets = { socketA: { value: new T.Vector4(0, 10, 0, .01) }, socketB: { value: new T.Vector4(0, 10, 0, .01) } }
  const trainEnd = { value: -.64 }
  const m = new T.MeshStandardMaterial({ roughness: .66, side: T.DoubleSide })
  let finish = 'scales', spirit = ''
  m.customProgramCacheKey = () => 'creature-hide-' + finish + spirit + (lids && spirit === 'alien' ? '-lid' : '')
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, colours, sockets)
    s.vertexShader = 'attribute vec3 extra; varying vec3 vRest, vHide; varying float vFront;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position; vHide = extra; vFront = normal.z;')
    const fur = finish === 'fur', original = finish === 'scales'
    const ghost = spirit === 'ghost', zombie = spirit === 'zombie'
    const alien = spirit === 'alien', burrow = spirit === 'burrow'
    if (alien && lids) {
      Object.assign(s.uniforms, {
        leftCentre: { value: eyeBounds[0].centre }, leftSize: { value: eyeBounds[0].radius },
        rightCentre: { value: eyeBounds[1].centre }, rightSize: { value: eyeBounds[1].radius }
      })
      s.vertexShader = 'uniform vec3 leftCentre, rightCentre, leftSize, rightSize;\n' +
        s.vertexShader.replace('vRest = position;', ALMOND + 'vRest = transformed;')
    }
    if (ghost) {
      s.uniforms.trainEnd = trainEnd
      s.fragmentShader = 'uniform float trainEnd;\n' + s.fragmentShader
    }
    const share = original ? '1.' : spirit ? '.71 * mantle' : fur ? '.36 * mantle' : '.32 * mantle'
    const paint = WILD_SURFACE[finish] ? COLOUR + WILD_SURFACE[finish] + DETAILS : COLOUR + 'float plateShare = ' + share + ';\n' + PLATES + (original ? '' : fur ? FUR : SMOOTH)
      + (ghost ? MIST : zombie ? PARCHMENT : alien ? CELADON : burrow ? BEDROCK : '') + DETAILS
    const light = LIGHT + (WILD_CATCH[finish] || '') + (original ? '' : fur ? SHEEN : GLOSS)
      + (ghost ? GHOST_LIGHT : zombie ? DEAD_LIGHT : alien && !lids ? STAR_LIGHT : burrow ? MINERAL_LIGHT : '')
    s.fragmentShader = 'uniform vec4 socketA, socketB;\n' + PARS + s.fragmentShader
      .replace('#include <map_fragment>', paint)
      .replace('#include <normal_fragment_maps>', (ghost ? 'vec3 ghostNormal = normal;\n' : '') + BUMP)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(coatRough, .28, .96);')
      .replace('#include <opaque_fragment>', light + '#include <opaque_fragment>')
  }
  m.setHide = (list, kind = 'scales', species) => {
    Object.keys(colours).forEach((k, i) => colours[k].value.set(list[i]))
    const next = Object.hasOwn(WILD_SURFACE,kind) ? kind : kind === 'fur' ? (lids ? 'smooth' : 'fur') : kind === 'smooth' ? 'smooth' : 'scales'
    const fx = appearance(species)
    if (finish !== next || spirit !== fx) {
      finish = next; spirit = fx
      m.transparent = (fx === 'ghost'||next==='specter') && !lids
      m.forceSinglePass = m.transparent
      m.needsUpdate = true
    }
  }
  m.setSockets = (points, surface) => {
    if (surface?.length && spirit === 'ghost') {
      let low = 0
      for (let i = 1; i < surface.length; i += 3) low = Math.min(low, surface[i])
      trainEnd.value = Math.min(-.22, low * .93)
    }
    if (!points?.length || points.length % 6) return
    const n = points.length / 2
    for (const [j, socket] of [sockets.socketA, sockets.socketB].entries()) {
      let x = Infinity, y = Infinity, z = Infinity, X = -Infinity, Y = -Infinity, Z = -Infinity
      for (let i = j * n; i < (j + 1) * n; i += 3) {
        x = Math.min(x, points[i]); y = Math.min(y, points[i + 1]); z = Math.min(z, points[i + 2])
        X = Math.max(X, points[i]); Y = Math.max(Y, points[i + 1]); Z = Math.max(Z, points[i + 2])
      }
      socket.value.set((x + X) * .5, (y + Y) * .5, (z + Z) * .5, Math.max(.001, (X - x + Y - y + Z - z) / 6))
      if (!lids) {
        eyeBounds[j].centre.set(socket.value.x, socket.value.y, socket.value.z)
        eyeBounds[j].radius.set(Math.max(.001, (X-x)/2), Math.max(.001, (Y-y)/2), Math.max(.001, (Z-z)/2))
      }
    }
  }
  return m
}

function hornMaterial() {
  const m = new T.MeshStandardMaterial({ roughness: .49, side: T.DoubleSide })
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute float extra; varying vec3 vRest, vGrain; varying float vHorn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position; vHorn = extra; vGrain = normal;')
    s.fragmentShader = 'varying float vHorn; varying vec3 vGrain;\n' + PARS + s.fragmentShader
      .replace('#include <map_fragment>', `
        float horn = smoothstep(.1, .72, vHorn);
        float fine = 1. - smoothstep(.06, .46, length(fwidth(vGrain)));
        float stripe = noise3(vGrain * 7.5 + vRest * 26.);
        float streak = (noise3(vGrain * 16. + vRest * 52.) - .5) * fine;
        float band = noise3(vRest * vec3(44., 153., 63.) + .4 * stripe) - .5;
        float ridge = smoothstep(.2, .77, stripe + .51 * streak);
        float height = (.00088 * ridge + .0004 * band + .0003 * streak) * fine * horn;
        vec3 ivory = vec3(.5, .36, .2) * (.89 + .26 * band + .19 * stripe);
        vec3 keratin = mix(vec3(.045, .026, .018), vec3(.195, .127, .08), ridge);
        keratin *= (.9 + .44 * streak + .49 * band) * (1. - .56 * smoothstep(.79, .97, vHorn));
        diffuseColor.rgb = mix(ivory, keratin, horn);`)
      .replace('#include <normal_fragment_maps>', BUMP)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = .52 - .14 * ridge + .09 * band;')
      .replace('#include <opaque_fragment>', `
        float point = smoothstep(60., 240., curve) * horn;
        outgoingLight *= (1. - .58 * recess) * (.89 + .68 * point);
        outgoingLight += vec3(.044, .039, .032) * point * (.5 + .5 * ridge);
        #include <opaque_fragment>`)
  }
  return m
}

const GHOST_EYES = `
        float corona = (1. - smoothstep(.2, 1.1, radius)) * front;
        vec3 glow = vec3(.31, .83, 1.) + .2 * iris;
        outgoingLight = outgoingLight * .23 + glow * corona * (.56 + .52 * lidShadow);
        outgoingLight += vec3(.62, .75, .78) * (1. - smoothstep(.0, .62, radius)) * front;
        outgoingLight *= 1. - .34 * pupil;
`
const CLOUDY_EYES = `
        float layer = .5 + .5 * sin(5. * at.x + 4. * sin(6. * at.y + .7) + 8. * radius);
        vec3 haze = mix(vec3(.245, .297, .227), vec3(.52, .56, .47), layer * .29 + .41 * inIris);
        haze += .066 * iris + .04 * streak;
        float scatterLight = (1. - smoothstep(.4, 1.19, radius)) * (.26 + .74 * lidShadow);
        outgoingLight = mix(outgoingLight, haze * scatterLight * (1. - .34 * pupil), .74 * front);
`
const OBSIDIAN_EYES = `
        float obsidian = 1. - smoothstep(.021, .052, max(iris.r, max(iris.g, iris.b)));
        vec3 eyeReflection = reflect(-normalize(vViewPosition), normalize(normal));
        float horizon = smoothstep(-.03,.09,eyeReflection.y) * (1. - smoothstep(.09,.64,eyeReflection.y));
        float panel = smoothstep(.76,.97,dot(eyeReflection,normalize(vec3(-.57,.52,.74))))
                    * (1. - smoothstep(.038,.11,abs(eyeReflection.x + .57)));
        float glassEdge = pow(1. - clamp(dot(normalize(vViewPosition),normalize(normal)),0.,1.), 3.);
        vec3 glass = vec3(.0022,.004,.0065) + vec3(.004,.01,.014) * inIris * darkRim;
        glass *= 1. - .88 * pupil;
        outgoingLight = mix(outgoingLight, glass + outgoingLight * .16, obsidian);
        outgoingLight += vec3(.34,.68,.82) * (.056 * horizon + .38 * panel + .15 * glassEdge)
                       * (.42 + .58 * lidShadow);
`
const MINER_EYES = `
        float embers = inIris * (1. - pupil) * darkRim * (.75 + streak);
        outgoingLight *= mix(.46, 1.07, inIris);
        outgoingLight += iris * vec3(.49,.63,.28) * embers * (.45 + .55 * lidShadow);
`

function eyeMaterial() {
  const u = { iris: { value: new T.Color() }, kind: { value: 0 } }
  const m = new T.MeshStandardMaterial({ roughness: .315 })
  let spirit = ''
  m.customProgramCacheKey = () => 'creature-eye-' + spirit
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = 'attribute vec4 extra; varying vec4 vEye;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vEye = extra;')
    s.fragmentShader = 'uniform vec3 iris; uniform int kind; varying vec4 vEye;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 at = vEye.xy;
        float front = step(0., vEye.z), radius = length(at), soft = .65 * fwidth(radius) + .004;
        const float IRIS = ${spirit === 'burrow' ? '.61' : '.7'};
        float inIris = (1. - smoothstep(IRIS - soft, IRIS + soft, radius)) * front;
        float r = radius / IRIS;
        float spin = atan(at.y, at.x + 1.e-6);
        float resolve = 1. - smoothstep(.055, .19, length(fwidth(at)));
        float streak = resolve * (.14 * sin(spin * 31. + 3. * sin(spin * 9.) + r * 3.)
                     + .12 * sin(spin * 63. + 1.8 * sin(spin * 17.) - r * 4.));
        float lidShadow = 1. - .79 * smoothstep(-.26, .54, at.y + .29 * at.x * at.x);
        float darkRim = 1. - .86 * smoothstep(.72, .97, r);
        vec3 colour = iris * (.39 + .55 * smoothstep(.12, .76, r) + streak) * darkRim;
        colour *= mix(vec3(.58, .37, .26), vec3(1.1, .98, .9), smoothstep(.21, .68, r));
        float P = vEye.w * IRIS;
        vec2 hole = kind == 0 ? vec2(.22 * P, min(.96 * IRIS, .96 * P + .1)) : kind == 1 ? vec2(min(.9 * IRIS, .46 * P)) : vec2(min(.94 * IRIS, .82 * P + .06), .26 * P);
        float d = length(at / hole);
        float edge = min(.58, .64 * fwidth(d)) + .012;
        float pupil = (1. - smoothstep(1. - edge, 1. + edge, d)) * inIris;
        colour *= .44 + .56 * smoothstep(.93, 1.32, d);
        vec3 sclera = mix(vec3(.031, .015, .011), vec3(.008, .005, .004), smoothstep(.7, 1.2, radius));
        diffuseColor.rgb = mix(mix(sclera, colour, inIris), vec3(.002, .001, .0011), pupil);`)
      .replace('#include <opaque_fragment>', `
        { vec3 n = normalize(normal);
          float glint = smoothstep(.993, .9995, dot(n, normalize(vec3(-.24, .27, .95))));
          float reflection = smoothstep(.91, .99, dot(n, normalize(vec3(-.32, .32, .92))));
          outgoingLight = outgoingLight * lidShadow + vec3(.61, .69, .83) * (glint + .052 * reflection); }
        ${spirit === 'ghost' ? GHOST_EYES : spirit === 'zombie' ? CLOUDY_EYES : spirit === 'alien' ? OBSIDIAN_EYES : spirit === 'burrow' ? MINER_EYES : ''}
        #include <opaque_fragment>`)
  }
  m.setEyes = (colour, k, species) => {
    const next = appearance(species)
    if (spirit !== next) { spirit = next; m.needsUpdate = true }
    u.iris.value.set(colour)
    if (u.iris.value.getHex() === 0xd9961e) u.iris.value.set(0xc37632)
    u.kind.value = k
  }
  return m
}

function growthMaterial(kind) {
  const gem=kind==='crystal', stone=kind==='rock'
  const m=new T.MeshStandardMaterial({roughness:gem?.23:stone?.78:.88,metalness:gem?.25:.04,flatShading:gem||stone})
  const grain=`
    float strata=noise3(vRest*vec3(12.,24.,10.));
    float grain=noise3(vRest*74.+1.4*strata)-.5;
    float speck=(noise3(vRest*226.)-.5)*(1.-smoothstep(.003,.013,length(fwidth(vRest))));
    float tip=clamp(vGrowth,0.,1.);
  `
  const paint=gem?`
    float cloud=smoothstep(.32,.72,strata+.21*grain);
    float band=sin(36.*vGrowth+3.*strata);
    vec3 gemTint=mix(vec3(.006,.023,.044),vec3(.02,.31,.35),smoothstep(.03,.72,tip));
    diffuseColor.rgb=mix(gemTint,vec3(.49,.92,.86),smoothstep(.74,1.,tip)*(.81+.18*cloud));
    diffuseColor.rgb*=.74+.48*cloud+.075*band;
    float height=.00010*grain;
  `:stone?`
    float vein=1.-smoothstep(.009,.07,abs(strata+.21*grain-.59));
    vec3 rockTint=mix(vec3(.036,.038,.048),vec3(.22,.191,.144),strata+.43*grain);
    diffuseColor.rgb=(rockTint+.062*vein)*(.24+.77*smoothstep(.02,.82,tip))*(.93+.94*grain+.8*speck);
    float height=.0037*grain+.0011*speck-.0012*vein;
  `:`
    float fiber=noise3(vRest*vec3(133.,32.,95.)+strata)-.5;
    diffuseColor.rgb=mix(vec3(.033,.017,.011),vec3(.25,.127,.058),strata+.38*grain)*(.81+.65*fiber+.34*speck);
    float height=.0016*fiber+.0006*grain;
  `
  m.customProgramCacheKey=()=>'growth-'+kind
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute float extra; varying vec3 vRest; varying float vGrowth;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vRest=position;vGrowth=extra;')
    s.fragmentShader='varying float vGrowth;\n'+PARS+s.fragmentShader
      .replace('#include <map_fragment>',grain+paint)
      .replace('#include <normal_fragment_maps>',BUMP)
      .replace('#include <opaque_fragment>',(gem?`
        float rim=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
        outgoingLight+=vec3(.03,.36,.4)*tip*(rim+.3*tip*tip);
      `:'')+'\n#include <opaque_fragment>')
  }
  return m
}

Object.assign(exports, { eyeMaterial, growthMaterial, hideMaterial, hornMaterial })
}
__m['pose-format.js'] = exports => {

const SIDED = /^(girdle|shoulder|elbow|forearm|wrist|grip|fingers|hip|knee|ankle|toes|wing|wingElbow|wingWrist|wingTip|talon|pecFin|pecTip|ventFin|nape|skull|bite|aux(?:Root|Bend|Tip)2?)([LR])(~[12])?$/
const MID = /^(head|neck|chest|loin|body|height|root|jaw|eyes|tail[0-2]|dorsal|dorsalTip|caudal|spine(?:[0-9]|[12][0-9]|3[0-6])|free[12]|mirror)$/
const FLIP = { head: [1, 2], neck: [1, 2], chest: [1, 2], loin: [1, 2], body: [1, 2], root: [0], eyes: [1], tail0: [1], tail1: [1], tail2: [1] }

const round = (x, id) => id === 'root' ? Math.round(x * 1000) / 1000 : Math.round(x * 10) / 10

function parseEdit(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return
  const out = {}
  for (const [id, v] of Object.entries(o)) {
    if (!(SIDED.test(id) || MID.test(id)) || !Array.isArray(v) || !v.length || v.length > 9) continue
    if (!v.every(x => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= 360)) continue
    out[id] = v.map(x => round(x, id))
  }
  return Object.keys(out).length ? out : undefined
}
const otherSide = id => id.replace(SIDED, (_, j, s, p) => j + (s === 'L' ? 'R' : 'L') + (p ?? ''))
const flipped = (id, v) => v.map((x, i) => (/^(spine|dorsal|caudal)/.test(id) ? i>0 : FLIP[id]?.includes(i)) && x ? -x : x)

function mirrorEdit(edit = {}) {
  const out = {}
  for (const [id, v] of Object.entries(edit)) if (id !== 'mirror') out[otherSide(id)] = flipped(id, v)
  if (!edit.mirror?.[0]) out.mirror = [1]
  return Object.keys(out).length ? out : undefined
}

Object.assign(exports, { flipped, mirrorEdit, otherSide, parseEdit })
}
__m['pose-edit.js'] = exports => {
const { isFusion, familyKey } = __req('fusion.js')
const { isSpecies, reference, types } = __req('fauna.js')
const T = __req('three')
const { isQuad } = __req('quad-layout.js')
const { W } = __req('words.js')
const { parseEdit, mirrorEdit, otherSide, flipped } = __req('pose-format.js')

const V = T.Vector3, D = Math.PI / 180
const AXIS_COLOURS = ['#f0a62a', '#4fc3d9', '#9ad06a']
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }
const pairOf = id => +(/~(\d)$/.exec(id)?.[1] ?? 0)
const parsed = id => /^(.*?)([LR])?(?:~(\d))?$/.exec(id)
function jointName(id) {
  const [, j, s, p] = parsed(id)
  return (p ? W.pairName(+p + 1) : '') + (s ? W.side[s] : '') + W.joint[j]
}
const PRIORITY = ['wrist', 'ankle', 'head', 'body', 'elbow', 'knee', 'shoulder', 'hip', 'neck', 'jaw', 'tail0', 'tail1', 'tail2', 'chest', 'loin', 'forearm', 'girdle', 'toes', 'eyes', 'fingers']
const DRAGS = /^(head|body|(wrist|elbow)[LR](~\d)?|(ankle|knee)[LR])$/

function createPoseEdit({ $, stage, canvas, cam, orbit, state, change, begin, commit, ask, card, refresh, lift, sheetUp, fitAll }) {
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

  const stores = () => [...new Set(info.sel?.moves.map(m => m.id) ?? [])]
  function write(f) {
    const s = state(), e = structuredClone(s.e ?? {})
    f(e)
    const clean = parseEdit(e)
    if (clean) s.e = clean; else delete s.e
  }
  function own(e) {
    const p = info.sel?.pair
    if (!p || info.sel.free || e['free' + p]) return
    for (const [id, v] of Object.entries(info.follow)) if (pairOf(id) === p) e[id] ??= [...v]
    e['free' + p] = [1]
    card(W.nowOwn(p + 1))
  }
  const slider = m => state().f === 0 && !m.unit ? [-180, 180] : m.unit ? [m.lo, m.hi]
    : [Math.floor(Math.min(m.lo, m.from, m.v)), Math.ceil(Math.max(m.hi, m.from, m.v))]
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

  const screen = p => { const q = new V(p[0], p[1] + lift(), p[2]).project(cam); return { x: (q.x + 1) / 2 * stage.clientWidth, y: (1 - q.y) / 2 * stage.clientHeight, z: q.z } }
  function visible() {
    const s = sel ? parsed(sel) : null
    const order = d => { const [, j] = parsed(d.id), n = species() ? (draggable(d.id)?-3:j==='head'||j==='jaw'?0:1) : four() && (j==='toes'||j==='fingers')?-2:PRIORITY.indexOf(j); return (d.id === sel ? -100 : n) + pairOf(d.id) * .5 }
    const out = []
    for (const d of [...info.dots].sort((a, b) => order(a) - order(b))) {
      const [, j, side, p] = parsed(d.id), q = screen(d.at)
      if (!four() && j === 'fingers' && !(s && /^(wrist|fingers|forearm)$/.test(s[1]) && s[2] === side && s[3] === p) && cam.position.distanceTo(new V(d.at[0], d.at[1] + lift(), d.at[2])) > 1.3) continue
      const gap=species() ? (draggable(d.id)?19:29) : four() && (j==='toes'||j==='fingers') ? 16 : 26
      if (d.id !== sel && out.some(o => Math.hypot(o.x - q.x, o.y - q.y) < gap)) continue
      out.push({ ...q, id: d.id, at: d.at })
    }
    return out
  }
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
    job(floor) {
      const s = state(), out = { e: s.e, joints: mode, sel: mode ? sel : null }
      if (drag?.kind === 'pull' && drag.on && drag.to) out.drag = { serial: drag.serial, id: drag.id, to: drag.to, floor, limits: s.f !== 0 }
      return out
    },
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

Object.assign(exports, { createPoseEdit, jointName })
}
__m['lineage.js'] = exports => {
const { isFusion, readFusion, children } = __req('fusion.js')
const { isSpecies, isAnimal, dimensions, variant } = __req('fauna.js')
const { isQuad, quadTraits, quadChild, natural } = __req('quad-layout.js')
const { SCHEMA, parseRecipe } = __req('make.js')

const wild = (id, seed, ridge, generation = 0) => ({ id, seed, ridge, generation })
const stock = (kind, size, horns, length, thick, width, arms, reach, legs, claws = true) => ({
  head: { kind, size }, horns, eyes: { size: .77, shape: .42, pupil: .74 },
  hands: { kind: claws ? 'claws' : 'human' }, feet: { kind: claws ? 'claws' : 'hoof' },
  cervical: { length }, clavicle: { length: width }, ribs: { width: Math.min(1.55, width), depth: thick },
  upperArm: { length: reach, thick: arms }, forearm: { length: reach * 1.05, thick: arms * .9 },
  thigh: { length: legs, thick }, shank: { length: legs, thick }, hand: { size: 1.26 }, fingers: { length: 1.28 },
  tail: { length: 1.6 }
})
const stalk = (bend, reach, side, elbow, jaw, turn = 0) => ({
  chest: [Math.round(bend * .11765), turn, 0], loin: [Math.round(bend * .88235), 0, 0], neck: [-Math.round(bend * .83), -turn || 0, 0],
  girdleL: [9, 12], girdleR: [7, 9], shoulderL: [reach, side, 12], shoulderR: [reach - 16, side + 8, 8],
  elbowL: [elbow], elbowR: [elbow + 12], gripL: [27], gripR: [36], jaw: [jaw]
})
const scaleOf = w => w?.id === 'titan' ? 2.12 : w?.id === 'dwarf' ? .59 : 1
const hybrid = w => ['centaur','ghost'].includes(w?.id)
const SPECIES = {
  alien: { w:wild('alien',39181,.16), c:'deep', t:'smooth',
    e:{neck:[6,-7,4],chest:[1,6,0],shoulderL:[28,19,4],shoulderR:[14,42,53],
       elbowL:[19],elbowR:[108],forearmR:[-21],forearmL:[-34],wristR:[-16,5],gripL:[7],hipL:[4,6,3],hipR:[-4,4,2]},
    r:{head:{size:1.39,wide:1.12,tall:1.06,deep:1.22}, jaw:{size:.85,wide:.82,long:.9},
       eyes:{size:2.07,shape:.35,gap:1.17,bulge:.05,iris:'black',kind:'round',pupil:1.37},
       cervical:{count:9,length:1.13},clavicle:{length:.92},ribs:{width:.78,depth:.81,pairs:11},
       upperArm:{length:1.22,thick:.64},forearm:{length:1.3,thick:.59},hand:{size:1.07},fingers:{count:3,length:1.74},
       pelvis:{width:.83},thigh:{length:1.21,thick:.68},shank:{length:1.32,thick:.63},foot:{size:.88}} },
  burrow: { w:wild('burrow',41736,1.07), c:'rust',
    e:{...stalk(37,47,40,36,5,-6),neck:[-24,6,2],shoulderR:[19,32,4],elbowR:[36],forearmR:[-47],forearmL:[-49],
       wristL:[11,0],wristR:[10,1],hipL:[27,17,17],hipR:[23,16,13],kneeL:[40],kneeR:[44],ankleL:[-11,0],ankleR:[-14,0]},
    r:{head:{size:1.19,wide:1.29,tall:.86,deep:1.11},jaw:{size:1.08,wide:1.18},eyes:{iris:'amber',size:.69,gap:1.08,shape:.5},
       cervical:{length:.78},ribs:{width:1.33,depth:1.26},clavicle:{length:1.47},lumbar:{count:5,length:.8},
       upperArm:{length:.94,thick:1.45},forearm:{length:1.13,thick:1.93},hands:{kind:'claws'},hand:{size:1.52},fingers:{count:4,length:1.01},
       pelvis:{width:1.09},thigh:{length:.82,thick:1.36},shank:{length:.81,thick:1.23},feet:{kind:'claws'},foot:{size:1.21}} },
  centaur: { w: { ...wild('centaur',45126,.38), stride:.35, barrel:1 }, c:'rust', t:'fur',
    e: { neck:[-3,-17,0], chest:[3,-9,0], shoulderL:[26,31,6], shoulderR:[-12,23,4], elbowL:[40], elbowR:[36], gripR:[53], gripL:[24] },
    r: { head:{size:1.09}, ribs:{width:1.16,depth:1.09}, clavicle:{length:1.19}, upperArm:{thick:1.19}, forearm:{thick:1.14}, eyes:{iris:'ice',kind:'round'} } },
  minotaur: { w: wild('minotaur',60617,.49), c:'rust', t:'fur',
    e: {...stalk(21,33,30,18,1,-6),gripL:[26],gripR:[15],fingersL:[17,27,32,36,36],fingersR:[17,22,27,33,34],hipL:[6,10,6],hipR:[-4,12,6]},
    r: {...stock('deer',1.32,{kind:'straight',size:1.23,spread:1.17},.9,1.27,1.47,1.58,1.12,1.08,false),
      head:{kind:'deer',size:1.32,wide:1.38,deep:.78,tall:1.12},eyes:{size:1.05,iris:'amber',kind:'round',shape:.28},hand:{size:1.39},fingers:{length:1.07}, tail:{length:1.39,thick:.66},foot:{size:1.23} } },
  titan: { w:wild('titan',8013,.92), c:'stone',
    e:{ ...stalk(10,20,27,14,0,-4),gripL:[43],gripR:[32],fingersL:[18,34,38,41,40],fingersR:[21,29,33,36,37],hipL:[3,9,7],hipR:[-3,11,4]},
    r:{head:{size:.86,wide:1.12},eyes:{iris:'ice',size:.88},cervical:{length:.88},clavicle:{length:1.6},ribs:{pairs:14,width:1.46,depth:1.32},
       upperArm:{length:1.28,thick:1.61},forearm:{length:1.24,thick:1.7},hand:{size:1.52},pelvis:{width:1.23},thigh:{length:1.19,thick:1.45}, shank:{length:1.21,thick:1.31},foot:{size:1.38} } },
  dwarf: { w:wild('dwarf',5634,.29), c:'moss', t:'fur',
    e:{ neck:[-7,-11,1],shoulderL:[18,32,10],shoulderR:[-9,27,-8],elbowL:[41],elbowR:[39],gripL:[26],gripR:[45],hipL:[1,8,8],hipR:[-2,6,4] },
    r:{head:{size:1.16,wide:1.06},eyes:{iris:'amber',size:1.04,kind:'slit'},cervical:{length:.88},ribs:{pairs:10,width:1.13},lumbar:{count:4},clavicle:{length:1.15},
       upperArm:{length:.84,thick:1.1},forearm:{length:.84,thick:1.17},thigh:{length:.71,thick:1.12}, shank:{length:.71,thick:1.1},foot:{size:1.07} } },
  zombie: { w:wild('zombie',73764,.19), c:'moss',
    e:{chest:[4,-8,4],loin:[22,0,4],neck:[-4,16,23],jaw:[21], shoulderL:[98,18,7],shoulderR:[62,39,14],elbowL:[24],elbowR:[36],
       wristL:[-41,6],wristR:[-43,8],gripL:[25],gripR:[37], hipL:[27,6,8],kneeL:[33],hipR:[-7,6,1],kneeR:[11]},
    r:{head:{wide:.94,deep:1.05},eyes:{size:{L:.8,R:1.1},iris:'ice',kind:'round',pupil:.5},jaw:{long:1.05},cervical:{length:1.16},clavicle:{length:1.05},
       ribs:{width:.87,depth:.86},pelvis:{width:.92},fingers:{length:1.25},upperArm:{length:1.11,thick:.75},forearm:{length:1.13,thick:.68},thigh:{thick:.77},shank:{thick:.75}}},
  ghost: { w: wild('ghost',32845,.18), c:'deep',t:'smooth',
    e:{neck:[11,-12,-8],chest:[4,-6,0],jaw:[8],shoulderR:[32,54,16], shoulderL:[61,47,11], elbowR:[36],elbowL:[40],wristL:[-35,0],wristR:[-29,8],gripL:[21],gripR:[17]},
    r:{eyes:{iris:'ice',size:1.25,shape:.35},head:{tall:1.09},cervical:{length:1.18},lumbar:{count:6},pelvis:{width:.85},ribs:{width:.88,depth:.89},
       upperArm:{length:1.16,thick:.81},forearm:{length:1.14,thick:.71},fingers:{length:1.5},hands:{kind:'claws'}} },
  fiend: { w: wild('fiend', 2357, 1.1), c: 'deep', e: stalk(41, 55, 36, 28, 2, -9),
    r: { ...stock('deer', 1.21, { kind: 'antlers', size: .94, spread: 1.22 }, 1.24, 1.22, 1.34, 1.42, 1.21, .94),
      head: { kind: 'deer', size: 1.21, wide: 1.13, deep: 1.1 }, fingers: { count: 4, length: 1.54 } } },
  holy: { w: wild('holy', 4544, .38), c: 'bone', t: 'fur', e: { neck: [-6, -16, 4], shoulderR: [14, 23, 0], elbowR: [32] },
    r: { ...stock('deer', .97, { kind: 'antlers', size: 1.58, spread: 1.54 }, 1.03, .94, .98, .87, .94, 1.27, false),
      cervical: { count: 14, length: 1.15 }, eyes: { iris: 'ice', kind: 'bar', size: .87 }, hand: {size: .91}, tail: {length: .68} } },
  dragon: { w: wild('dragon', 14938, 1.87), c: 'moss', e: stalk(32, 49, 51, 24, 12, 10),
    r: { ...stock('triceratops', .94, { kind: 'straight', size: 1.16, spread: 1.18 }, 1.22, 1.14, 1.23, 1.13, 1.18, 1.12),
      cervical: { count: 10, length: 1.04 }, tail: { length: 2.91, thick: 1.84 }, lumbar: { count: 7 }, fingers: { count: 3, length: 1.7 } } },
  giant: { w: wild('giant', 8494, .8), c: 'rust', t: 'smooth', e: stalk(19, 28, 28, 17, 6),
    r: { ...stock('gorilla', .73, { kind: 'curled', size: 1.25 }, .73, 1.5, 1.59, 1.81, 1.11, .83),
      ribs: { width: 1.72, depth: 1.58, pairs: 14 }, hand: { size: 1.71 }, pelvis: { width: 1.33 }, tail: {length: 0}, feet: { kind: 'hoof' } } },
  beast: { w: wild('beast', 3956, .76), c: 'stone', t: 'fur', e: stalk(31, 42, 32, 22, 17, -14),
    r: { ...stock('mandrill', 1.32, { kind: 'none' }, 1.16, 1.09, 1.3, 1.2, 1.49, 1.08),
      feet: { kind: 'hoof' }, forearm: { length: 1.56, thick: 1.2 }, fingers: { length: 1.39, count: 4 } } },
  mutant: { w: wild('mutant', 7153, 1.27), c: 'violet', t: 'smooth', e: { ...stalk(25, 52, 55, 36, 11),
    free1: [1], 'shoulderL~1': [18, 20, 8], 'shoulderR~1': [23, 21, 17], 'elbowL~1': [23], 'elbowR~1': [41] },
    r: { ...stock('baboon', 1.05, { kind: 'straight', spread: 1.6 }, 1.27, 1.16, 1.25, 1.18, 1.2, 1.14),
      eyes: { size: { L: 1.36, R: .71 }, iris: 'red' }, arms: { pairs: 2 }, forearm: { length: { L: 1.49, R: .89 }, thick: { L: 1.23, R: .87 } },
      fingers: { count: 3, length: 1.63 }, lumbar: { count: 8 }, tail: { length: 2.57, thick: .7 } } }
}
function readWild(w) {
  if (!w || !Number.isInteger(w.seed) || w.seed < 1 || w.seed > 2147483647 || (!isSpecies(w)&&!Number.isFinite(w.ridge))) return
  if(isFusion(w))return readFusion(w)
  const safe = wild(isAnimal(w) || Object.hasOwn(SPECIES, w.id) ? w.id : '', w.seed, Math.max(0, Math.min(2, isSpecies(w)?1:w.ridge)), Number.isSafeInteger(w.generation) && w.generation > 0 ? w.generation : 0)
  if (isSpecies(w)) Object.assign(safe,dimensions(w),natural(w))
  if (isQuad(w)) Object.assign(safe,quadTraits(w),natural(w))
  if (safe.id==='centaur') {
    safe.stride = Number.isFinite(w.stride) ? Math.min(1,Math.max(-1,w.stride)) : 0
    safe.barrel = Number.isFinite(w.barrel) ? Math.min(1.4,Math.max(.8,w.barrel)) : 1
  }
  return safe
}
function offspring(parent, slot, nonce) {
  if (isFusion(parent.w)) {const pool=children(parent,nonce);return pool[slot%pool.length]??parent}
  if (isSpecies(parent.w)) return variant(parent,slot,nonce)
  if (isQuad(parent.w)) return quadChild(parent,slot,nonce)
  const child = JSON.parse(JSON.stringify(parent)), q = parseRecipe(child.r)
  let n = (nonce ^ (parent.w?.seed || 0) ^ Math.imul(slot + 1, 0x45d9f3b)) >>> 0
  const random = () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296)
  const scale = (part, key, by, one = '') => {
    const spec = SCHEMA[part][key], v = q[part][key], a = by * (.86 + random() * .28)
    const adjust = x => Math.max(spec.lo, Math.min(spec.hi, Math.round(x * a * 100) / 100))
    q[part][key] = spec.sides ? { L: one === 'R' ? v.L : adjust(v.L), R: one === 'L' ? v.R : adjust(v.R) } : adjust(v)
  }
  const w = child.w = wild(parent.w?.id || '', Math.floor(random() * 2147483646) + 1, parent.w?.ridge ?? 1, (parent.w?.generation || 0) + 1)
  if (w.id==='centaur') { w.stride=parent.w.stride??0; w.barrel=parent.w.barrel??1 }
  const side = random() < .5 ? 'L' : 'R'
  const grow = (p, k, add) => { const s = SCHEMA[p][k]; q[p][k] = q[p][k] + add <= s.hi ? q[p][k] + add : Math.max(s.lo, q[p][k] - add) }
  switch (slot) {
    case 0: grow('cervical', 'count', 3 + Math.floor(random() * 4)); scale('cervical', 'length', 1.23); scale('head', 'wide', .8); break
    case 1: scale('ribs', 'width', 1.29); scale('clavicle', 'length', 1.4); scale('upperArm', 'thick', 1.58); scale('head', 'size', .75); break
    case 2: q.horns.kind = ['antlers','curled','straight'].filter(k => k !== q.horns.kind)[Math.floor(random()*2)]; scale('horns','size',1.6); scale('horns','spread',1.32); break
    case 3: scale('upperArm','length',1.43,side); scale('forearm','length',1.7,side); scale('forearm','thick',1.46,side); scale('hand','size',1.18); break
    case 4: scale('head','size',1.36); scale('head','deep',1.35); scale('head','tall',.83); scale('eyes','size',.81); break
    case 5: q.arms.pairs = q.arms.pairs === 3 ? 2 : q.arms.pairs + 1; q.hands.kind = 'claws'; grow('fingers','count',1); scale('forearm','length',.89); break
    case 6:
      if(w.id==='centaur'){w.stride=w.stride>0?-.84:.84;scale('pelvis','width',1.18);break}
      if(w.id==='ghost'){scale('fingers','length',1.55);scale('hand','size',1.28);break}
      q.feet.kind = q.feet.kind === 'hoof' ? 'claws' : 'hoof'; scale('thigh','length',1.34); scale('shank','length',1.55); scale('pelvis','width',.86); break
    case 7: grow('lumbar','count',3); grow('ribs','pairs',3); scale('ribs','width',.77); w.ridge = 1.85; break
    case 8:
      if(w.id==='centaur'){w.barrel=w.barrel>1.17?.84:1.28+random()*.12;scale('ribs','depth',1.18);break}
      if(w.id==='ghost'){scale('head','wide',.77);scale('cervical','length',1.6);scale('eyes','size',1.55);break}
      q.tail.length = 2.45 + random() * .55; q.tail.thick = 1.6 + random() * .86; scale('shank','length',.73); scale('thigh','length',.76); scale('head','wide',1.26); break
  }
  child.r = q
  return child
}

Object.assign(exports, { SPECIES, hybrid, offspring, readWild, scaleOf })
}
__m['maps.js'] = exports => {
const T = __req('three')

function capture(gl, scene, c, w, h) {
  const pixels = new Uint8Array(w * h * 4)
  const previous = gl.getRenderTarget(), face = gl.getActiveCubeFace(), level = gl.getActiveMipmapLevel()
  const clear = gl.getClearColor(new T.Color()), alpha = gl.getClearAlpha(), auto = gl.autoClear
  const background = scene.background, override = scene.overrideMaterial
  const ids = new Map()
  const target = new T.WebGLRenderTarget(w, h, { samples: 0, colorSpace: T.NoColorSpace })
  const mat = new T.ShaderMaterial({
    uniforms: { limit: { value: c.far }, part: { value: 1 } },
    blending: T.NoBlending, toneMapped: false,
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      varying float eye;
      void main() {
        #include <skinbase_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        #include <project_vertex>
        eye = -mvPosition.z;
      }`,
    fragmentShader: `
      varying float eye;
      uniform float limit, part;
      void main() {
        float d = floor(clamp(eye / limit, 0., 1.) * 16777215.);
        vec3 digits = mod(floor(d / vec3(65536., 256., 1.)), 256.);
        gl_FragColor = vec4(digits, part) / 255.;
      }`
  })
  try {
    mat.onBeforeRender = (renderer, world, camera, geometry, mesh, group) => {
      if (!ids.has(mesh)) ids.set(mesh, 1 + ids.size % 255)
      mat.uniforms.part.value = ids.get(mesh)
      mat.uniformsNeedUpdate = true
      const source = group && Array.isArray(mesh.material) ? mesh.material[group.materialIndex] : mesh.material
      mat.side = source.side
    }
    scene.background = null
    scene.overrideMaterial = mat
    gl.autoClear = false
    gl.setRenderTarget(target)
    gl.setClearColor(0, 0)
    gl.clear(true, true, false)
    gl.render(scene, c)
    gl.readRenderTargetPixels(target, 0, 0, w, h, pixels)
  } finally {
    scene.overrideMaterial = override
    scene.background = background
    gl.autoClear = auto
    gl.setClearColor(clear, alpha)
    gl.setRenderTarget(previous, face, level)
    target.dispose()
    mat.dispose()
  }
  return pixels
}

const mask = 0xffffff
function line(center, a, b, threshold) {
  if ((a >>> 24) !== (center >>> 24) || (b >>> 24) !== (center >>> 24)) return true
  return Math.abs((center & mask) * 2 - (a & mask) - (b & mask)) > threshold
}

function guideMap({ gl, scene, c, w, h, mode }) {
  if (mode !== 'depth' && mode !== 'edge') throw new RangeError('mode')
  const depth = mode === 'depth', raw = capture(gl, scene, c, w, h)
  const samples = new Uint32Array(raw.buffer)
  let near = Infinity, far = -Infinity
  for (let i = 0, j = 0; i < samples.length; i++, j += 4) {
    const z = (raw[j] << 16) | (raw[j + 1] << 8) | raw[j + 2], part = raw[j + 3]
    samples[i] = part ? (part << 24) | z : 0
    if (part) { near = Math.min(near, z); far = Math.max(far, z) }
  }
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d'), image = ctx.createImageData(w, h), dst = image.data
  const range = Math.max(1, far - near), pixel = 2 / (h * c.projectionMatrix.elements[5])
  for (let y = 0; y < h; y++) {
    let j = (h - 1 - y) * w * 4
    for (let x = 0, i = y * w; x < w; x++, i++, j += 4) {
      const sample = samples[i], z = sample & mask
      let tone
      if (depth) {
        tone = sample ? 255 - 254 * (z - near) / range : 0
      } else {
        const step = Math.max(2, 4 * pixel * (c.isPerspectiveCamera ? z : mask / c.far))
        const edge = line(sample, x ? samples[i - 1] : 0, x + 1 < w ? samples[i + 1] : 0, step) ||
          line(sample, y ? samples[i - w] : 0, y + 1 < h ? samples[i + w] : 0, step)
        tone = edge ? 0 : 255
      }
      dst[j] = dst[j + 1] = dst[j + 2] = tone
      dst[j + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

Object.assign(exports, { guideMap })
}
__m['quad-layout.js'] = exports => {
const isQuad = w => w?.id === 'wolf' || w?.id === 'trike'
const quadRanges = {
  span: [.8,1.36], girth: [.79,1.27], leg: [.78,1.24], neckScale: [.75,1.5],
  headScale: [.75,1.28], tailScale: [.6,1.42], hornScale: [.45,1.7], ridge: [0,2]
}
function quadTraits(w) {
  const out = {}
  for (const [k,[lo,hi]] of Object.entries(quadRanges)) {
    const n = w[k]
    out[k] = Number.isFinite(n) ? Math.max(lo, Math.min(hi,n)) : k==='ridge' ? (w.id==='wolf' ? 1.25 : 1.4) : 1
  }
  return out
}
const natureTypes = {none:'元の外皮',rock:'岩石',crystal:'結晶',roots:'樹木',
  skin:'素肌',pelt:'長い毛',plume:'羽毛',shell:'甲殻',decay:'腐敗',specter:'霊体',ice:'氷',lava:'溶岩'}
const hasRelief=k=>['rock','crystal','roots','pelt','plume'].includes(k)
const natureRanges = {density:[.25,1], growth:[.55,1.5]}
function natural(w) {
  if (!Object.hasOwn(natureTypes,w.nature)||w.nature==='none') return {}
  if (!['fusion','bird','snake','fish'].includes(w.id)&&!['rock','crystal','roots'].includes(w.nature)) return {}
  const result={nature:w.nature}
  if(!hasRelief(w.nature))return result
  for(const [key,[lo,hi]] of Object.entries(natureRanges)) {
    result[key]=Number.isFinite(w[key]) ? Math.max(lo,Math.min(hi,w[key])) : key==='density'?.75:1
  }
  return result
}
function quadLayout(w, layer) {
  const dino = w.id==='trike', traits = quadTraits(w)
  const { girth, leg, span, neckScale, headScale, tailScale } = traits
  const front = (dino?.67:.53)*span, back = -(dino?.65:.54)*span
  const lift = (leg-1)*(dino?.8:.73), half = (dino?.32:.19)*girth
  const p = {
    body: [0,(dino?1.03:.85)+lift,back], chest: [0,(dino?1.06:.91)+lift,.02*span],
    neck: [0,(dino?1.1:.96)+lift,front+.02]
  }
  const at = (a,b,c) => a.map((v,i)=>v+b[i]*c)
  p.head = at(p.neck,dino?[0,-.01,.46]:[0,.25,.42], neckScale)
  p.jaw = at(p.head,dino?[0,-.11,.12]:[0,-.048,.055],headScale)
  p.tail0 = at(p.body, dino?[0,.04,-.27]:[0,.015,-.19],1)
  const tail = (y,z) => at(p.tail0,[0,y*Math.min(1,leg/tailScale),z],tailScale)
  p.tail1 = dino?tail(-.09,-.47):tail(-.21,-.32)
  p.tail2 = dino?tail(-.24,-.92):tail(-.44,-.54)
  const tailTip = dino?tail(-.32,-1.54):tail(-.47,-.84)
  const footY = dino?.078:.055
  for(const s of ['L','R']) {
    const x = s==='L'?half:-half
    const legPoint = (wide,y,z) => [x*wide,footY+(y-footY)*leg,z]
    p['shoulder'+s] = [x,(dino?.82:.76)+lift,front]
    p['elbow'+s] = legPoint(dino?1.2:1.045,dino?.5:.47,front-(dino?.135:.15))
    p['wrist'+s] = legPoint(1.02,dino?.135:.15,front+.05)
    p['fingers'+s] = legPoint(1.02,footY,front+.07)
    p['hip'+s] = [x*.97,(dino?.92:.8)+lift,back]
    p['knee'+s] = legPoint(1.08,dino?.56:.51,back+(dino?.18:.22))
    p['ankle'+s] = legPoint(1,dino?.26:.24,back-(dino?.1:.14))
    p['toes'+s] = legPoint(1,footY,back-.07)
  }
  return {dino, points:p, ids:Object.keys(p), tailTip, footY, layer:layer??(dino?'plate':'mane'),seed:w.seed??1, ...traits, ...natural(w)}
}

const quad = (id,seed,c,t) => ({
  r:{}, w:{id,seed,generation:0,...quadTraits({id})}, c, ...(t?{t}:{}), k:'hide'
})
const QUADS = {wolf:quad('wolf',53901,'stone','fur'),trike:quad('trike',15457,'moss')}
const quadLabels = {
  span:'胴の長さ', girth:'胴の太さ', leg:'脚の長さ', neckScale:'首の長さ',
  headScale:'頭の大きさ', tailScale:'尾の長さ', hornScale:'角の長さ', ridge:'背中の突起'
}
const quadVariants = ['長い胴','大きな胸','長い脚','長い首','大きな頭','長い尾','大きな角','背中の突起','低い姿勢']
function quadChild(parent,slot,seed) {
  const s=structuredClone(parent), w=s.w
  w.seed=1+((Math.imul(seed,1664525)+Math.imul(slot+1,1013904223))>>>0)%2147483646
  w.generation=Math.min(Number.MAX_SAFE_INTEGER,1+(w.generation||0))
  let z=w.seed
  const rnd=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296)
  const v=quadTraits(w)
  Object.keys(quadRanges).forEach((key,i)=>{
    const [lo,hi]=quadRanges[key]
    const factor=slot===i? .85+.15*rnd() : slot===8 && key==='leg' ? .04 : (v[key]-lo)/(hi-lo)+.42*(rnd()-.5)
    w[key]=Math.round((lo+(hi-lo)*Math.min(1,Math.max(0,factor)))*100)/100
  })
  return s
}

Object.assign(exports, { QUADS, hasRelief, isQuad, natural, natureRanges, natureTypes, quadChild, quadLabels, quadLayout, quadRanges, quadTraits, quadVariants })
}
__m['quad-rig.js'] = exports => {
const { Vector3: V, Quaternion: Q, Matrix4 } = __req('three')

const D = Math.PI / 180
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const joint = id => id.replace(/[LR]$/, '')
const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1)
const NX = new V(-1, 0, 0), NY = new V(0, -1, 0), NZ = new V(0, 0, -1)
const quadChains = [
  ['body', 'chest', 'neck', 'head', 'jaw'],
  ['body', 'tail0', 'tail1', 'tail2'],
  ...['L', 'R'].flatMap(s => [
    ['body', 'chest', 'shoulder' + s, 'elbow' + s, 'wrist' + s, 'fingers' + s],
    ['body', 'hip' + s, 'knee' + s, 'ankle' + s, 'toes' + s]
  ])
]

function controls(id, dino) {
  const j = joint(id), left = id.endsWith('L')
  const turn = left ? Y : NY
  const range = (key, axis, lo, hi, weight = 1) => ({ key, axis, lo, hi, weight })
  switch (j) {
    case 'body':
      return [range('bodyPitch', X, -40, 40), range('bodyYaw', Y, -180, 180), range('bodyRoll', Z, -35, 35)]
    case 'chest':
      return [range('chestBend', X, -20, 23), range('chestTurn', Y, -26, 26), range('chestLean', Z, -22, 22)]
    case 'neck': case 'head': {
      const tilt = (j === 'neck' ? 46 : 38) - (dino ? 10 : 0)
      return [range('neckBend', X, -tilt, tilt), range('neckTurn', Y, -tilt, tilt), range('neckLean', Z, -25, 25, .18)]
    }
    case 'jaw': return [range('jaw', X, 0, dino ? 24 : 40)]
    case 'tail0': case 'tail1': case 'tail2': {
      const limit = dino ? 30 : 48
      return [range('tailUp', X, -limit, limit), range('tailSide', NY, -limit, limit)]
    }
    case 'shoulder': case 'hip':
      return [range('legFlex', NX, dino ? -38 : -56, dino ? 44 : 66),
        range('legSide', left ? Z : NZ, -12, dino ? 28 : 43),
        range('legTwist', turn, -34, 34, .15)]
    case 'elbow': return [range('elbow', NX, -23, dino ? 62 : 90)]
    case 'knee': return [range('knee', X, -27, dino ? 59 : 84)]
    case 'wrist': return [range('quadCarpus', X, -17, dino ? 55 : 78, .65)]
    case 'ankle': return [range('quadHock', NX, -23, dino ? 53 : 72, .65)]
    case 'fingers': case 'toes':
      return [range('ankle', X, -55, 75), range('quadPawTurn', turn, -35, 35)]
    default: return []
  }
}

function glide(node) {
  const t = node.a[0] * D, r = node.roll
  const dir = node.moves[0].axis.x
  return new V(0, -r * (1 - Math.cos(t)), -dir * r * (Math.sin(t) - .35 * t))
}

function place(node) {
  const p = node.parent
  if (p) {
    node.at.copy(node.delta)
    if (node.roll) node.at.add(glide(node))
    node.at.applyQuaternion(p.q).add(p.at)
    node.q.copy(p.q)
  } else {
    node.at.copy(node.bind).add(node.shift)
    node.q.identity()
  }
  const spin = new Q()
  node.moves.forEach((m, i) => {
    node.axes[i].copy(m.axis).applyQuaternion(node.q)
    node.q.multiply(spin.setFromAxisAngle(m.axis, node.a[i] * D))
  })
}

const axisNames = {x:X,y:Y,z:Z,'-x':NX,'-y':NY,'-z':NZ}
function motion([key,a,lo,hi,weight=1]) {
  const axis=Array.isArray(a)?new V(...a).normalize():axisNames[a]
  if(!axis||!axis.lengthSq()) throw Error('Axis missing for '+key)
  return {key,axis,lo,hi,weight}
}
function skeleton({ points, dino, chains=quadChains, moves:defs }, e) {
  const nodes = Object.create(null)
  const shift = new V(...[0,1,2].map(i => clamp(e.root?.[i] ?? 0, -2, 2)))
  for (const path of chains) {
    let parent = null
    for (const id of path) {
      if (!nodes[id]) {
        const bind = new V(...points[id]), moves = defs ? defs[id].map(motion) : controls(id, dino)
        const delta = parent ? bind.clone().sub(parent.bind) : new V()
        const roll = /^(knee|elbow|ankle|wrist|auxBend|auxTip)/.test(id) ? Math.min(.013, delta.length() * .032) : 0
        const node = nodes[id] = {
          id, parent, bind, delta, moves, shift, roll, q: new Q(), at: new V(),
          axes: moves.map(() => new V()), a: moves.map((_, i) => e[id]?.[i] ?? 0)
        }
        if (parent && !parent.child) parent.child = node
        place(node)
      }
      parent = nodes[id]
    }
  }
  return nodes
}

function gizmo(n) {
  const along = n.child && n.id !== 'head' ? n.child.at.clone().sub(n.at) :
    new V(0, 0, n.id === 'tail2' ? -.27 : .18).applyQuaternion(n.q)
  const moves = n.moves.map(({ key, lo, hi }, i) => {
    const axis = n.axes[i]
    let ref = along.clone().projectOnPlane(axis)
    if (ref.lengthSq() < .0004) ref = (Math.abs(axis.z) < .8 ? Z : X).clone().projectOnPlane(axis)
    return { id: n.id, i, key, lo, hi, from: 0, v: n.a[i], offset: 0, at: n.at.toArray(),
      axis: axis.toArray(), ref: ref.normalize().toArray(), len: clamp(along.length() * .62, .08, .27) }
  })
  return { id: n.id, moves, raw: { [n.id]: n.a.slice() }, pair: 0, free: true }
}

function increment(cols, miss, damping) {
  let a = damping, b = 0, c = 0, d = damping, f = 0, g = damping
  for (const { j: { x, y, z }, weight } of cols) {
    a += x*x*weight; b += x*y*weight; c += x*z*weight
    d += y*y*weight; f += y*z*weight; g += z*z*weight
  }
  const A = d*g-f*f, B = c*f-b*g, C = b*f-c*d, E = a*g-c*c, F = b*c-a*f, G = a*d-b*b
  const u = new V(A*miss.x+B*miss.y+C*miss.z, B*miss.x+E*miss.y+F*miss.z, C*miss.x+F*miss.y+G*miss.z)
  u.divideScalar(a*A + b*B + c*C)
  for (const col of cols) col.step = col.j.dot(u) * col.weight / D
}

function pull(nodes, { id, to, limits = true, floor = 0 }, edit, origin) {
  const tip = nodes[id], end = joint(id), paw = !origin && (end === 'fingers' || end === 'toes')
  if (!tip || !to?.every(Number.isFinite)) return
  const stop = origin || (end === 'head' ? 'neck' : end === 'tail2' ? 'tail0' :
    ['elbow','wrist','fingers'].includes(end) ? 'shoulder' : 'hip')
  const chain = []
  for (let n = tip.parent; n; n = n.parent) {
    chain.unshift(n)
    if (origin ? n.id===origin : joint(n.id) === stop) break
  }
  if (!chain.length || (origin ? chain[0].id : joint(chain[0].id)) !== stop) return
  const target = new V(...to)
  if (paw) target.y = Math.max(target.y, Math.min(tip.at.y, floor + tip.bind.y))
  const sole = paw && tip.q.clone().multiply(new Q().setFromAxisAngle(tip.moves[1].axis, -tip.a[1] * D))
  const cols = chain.flatMap(n => n.moves.map((m, i) => ({
    n, i, j: new V(), weight: m.weight,
    lo: limits ? Math.min(m.lo, n.a[i]) : -180, hi: limits ? Math.max(m.hi, n.a[i]) : 180
  })))
  const update = () => { for (const n of chain) place(n); place(tip) }
  const length = tip.delta.length() + chain.slice(1).reduce((v, n) => v + n.delta.length(), 0)
  let best = cols.map(c => c.n.a[c.i]), error = target.distanceToSquared(tip.at)
  for (let it = 0; it < 14 && error > 1e-7; it++) {
    const miss = target.clone().sub(tip.at)
    for (const { n, i, j } of cols) j.copy(tip.at).sub(n.at).cross(n.axes[i]).negate()
    let free = cols
    const damping = (.028 * length) ** 2 + .003 * error
    while (free.length) {
      increment(free, miss, damping)
      const active = free.filter(({ n, i, lo, hi, step }) => step > 0 ? n.a[i] < hi : n.a[i] > lo)
      if (active.length === free.length) break
      free = active
    }
    if (!free.length) break
    let gain = 14 / Math.max(14, ...free.map(c => Math.abs(c.step)))
    let residual=Infinity
    for(const c of free)c.initial=c.n.a[c.i]
    for(let trial=0;trial<(origin?7:1);trial++){
      for(const {n,i,lo,hi,step,initial} of free)n.a[i]=clamp(initial+gain*step,lo,hi)
      update()
      residual=target.distanceToSquared(tip.at)
      if(residual<error)break
      gain*=.5
    }
    if (residual < error) { error = residual; best = cols.map(c => c.n.a[c.i]) }
    else break
  }
  const round = v => Math.round(v * 10) / 10
  cols.forEach(({ n, i }, k) => { n.a[i] = round(best[k]) })
  update()
  if (paw) {
    const v = Z.clone().applyQuaternion(sole).applyQuaternion(tip.parent.q.clone().invert())
    const { lo, hi } = tip.moves[0]
    tip.a[0] = round(clamp(Math.atan2(-v.y, v.z) / D, limits ? lo : -180, limits ? hi : 180))
    place(tip)
    edit[id] = tip.a.slice()
  }
  for (const n of chain) edit[n.id] = n.a.slice()
}

function movePelvis(layout, initial, drag, edit) {
  const root = initial.body
  const to = new V(...drag.to)
  const tips = ['fingersL', 'fingersR', 'toesL', 'toesR']
  const delta = to.sub(root.at).clampLength(0, .52 * layout.leg)
  let lo = 0, hi = 1
  const before = { ...edit }
  for (let it = 0; it < 7; it++) {
    const t = it === 0 ? 1 : (lo + hi) * .5
    const shift = root.shift.clone().addScaledVector(delta, t)
    const attempt = { ...before, root: shift.toArray().map(v => Math.round(v * 1000) / 1000) }
    const nodes = skeleton(layout, attempt)
    const reached = tips.every(id => {
      const goal = initial[id].at
      pull(nodes, { ...drag, id, to: goal.toArray(), floor: goal.y - layout.footY }, attempt)
      return nodes[id].at.distanceTo(goal) < .002
    })
    if (reached) {
      Object.assign(edit, attempt)
      if (t === 1) break
      lo = t
    } else hi = t
  }
}

function quadSolve(layout, job = {}) {
  const edit = { ...job.e }
  let nodes = skeleton(layout, edit)
  if (job.drag) {
    if(layout.handles){
      const base=layout.handles[job.drag.id]
      if(base)pull(nodes,job.drag,edit,base)
    }
    else if (job.drag.id === 'body') movePelvis(layout, nodes, job.drag, edit)
    else pull(nodes, job.drag, edit)
    nodes = skeleton(layout, edit)
  }
  const matrices = new Float32Array(layout.ids.length * 16)
  const matrix = new Matrix4(), offset = new V()
  const dots = layout.ids.map((id, i) => {
    const n = nodes[id]
    offset.copy(n.bind).applyQuaternion(n.q).negate().add(n.at)
    matrix.makeRotationFromQuaternion(n.q).setPosition(offset).toArray(matrices, i * 16)
    return { id, at: n.at.toArray() }
  })
  const sel = nodes[job.sel] ? gizmo(nodes[job.sel]) : null
  return { matrices, dots, sel, edit }
}

Object.assign(exports, { controls, quadChains, quadSolve })
}
__m['bird-plan.js'] = exports => {
function plan(w) {
  const { span=1, girth=1, leg=1, headScale=1, tailScale=1, beak=1 }=w
  const lift=.55*(leg-1), y=.72+lift
  const points={
    body:[0,y,-.12], chest:[0,y+.145,.105], neck:[0,y+.26,.26],
    head:[0,y+.425,.37], jaw:[0,y+.425-.049*headScale,.37+.117*headScale],
    tail0:[0,y-.018,-.292], tail1:[0,y-.018-.12*tailScale,-.292-.27*tailScale]
  }
  const chains=[['body','chest','neck','head','jaw'],['body','tail0','tail1']]
  const moves={
    body:[['bodyPitch','x',-38,68],['bodyYaw','y',-180,180],['bodyRoll','z',-72,72]],
    chest:[['chestBend','x',-22,26],['chestTurn','y',-32,32],['chestLean','z',-24,24]],
    neck:[['neckBend','x',-40,46],['neckTurn','y',-52,52],['neckLean','z',-30,30]],
    head:[['neckBend','x',-43,58],['neckTurn','y',-72,72],['neckLean','z',-30,30]],
    jaw:[['jaw','x',0,32]],
    tail0:[['tailUp','x',-28,60],['tailSide','-y',-42,42]],
    tail1:[['tailUp','x',-25,35],['tailSide','-y',-30,30]]
  }
  const words={
    flap:['翼を上下に振る','下げる','上げる'],
    sweep:['翼を前後に振る','前へ','後ろへ'],
    incidence:['翼の角度を変える','前縁を上げる','前縁を下げる'],
    foldElbow:['翼の肘を曲げる','伸ばす','曲げる'],
    foldWrist:['手首で翼を畳む','広げる','畳む'],
    quills:['風切羽を後ろに払う','前へ','後ろへ'],
    clawCurl:['鉤爪を握る','開く','握る']
  }
  const names={body:'全身',chest:'胸',neck:'首',head:'頭',jaw:'下のくちばし',tail0:'尾の付け根',tail1:'尾羽'}
  const mounts={head:['neck','head','head'],tail:['body','tail0','tail']}
  const handles={head:'neck',tail1:'tail0'}
  for(const side of ['L','R']){
    const s=side==='L'?1:-1, label=s>0?'左の':'右の'
    const yz=s>0?'y':'-y',zz=s>0?'z':'-z',ny=s>0?'-y':'y'
    const x=.179*girth
    function joint(id,title,at,opts){
      points[id+side]=at
      names[id+side]=label+title
      moves[id+side]=opts
    }
    const wing=(dx,dy,z)=>[s*(x+dx*span),y+.251+span*dy,z]
    joint('wing','翼の付け根',wing(0,0,.17),
      [['flap',zz,-62,65],['sweep',yz,-32,62],['incidence','x',-44,48]])
    joint('wingElbow','翼の肘',wing(.335,.148,-.012),
      [['foldElbow',ny,-38,105],['flap',zz,-45,35],['incidence','x',-55,36,.35]])
    joint('wingWrist','翼の手首',wing(.7,.242,.205),
      [['foldWrist',yz,-20,138],['flap',zz,-54,43],['incidence','x',-40,45]])
    joint('wingTip','翼の先',wing(.991,.277,.14),
      [['quills',yz,-26,48],['flap',zz,-38,30]])
    const foot=(dx,dy,z)=>[s*dx*girth,.057+leg*(dy-.057),z]
    joint('hip','股関節',foot(.12,.739,-.103),[['legFlex','-x',-74,80],['legSide',zz,-10,42],['legTwist',yz,-35,35]])
    joint('knee','膝',foot(.151,.51,.084),[['knee','x',-41,76]])
    joint('ankle','足首',foot(.155,.294,-.096),[['quadHock','-x',-30,75]])
    joint('toes','足先',foot(.172,.057,.044),[['ankle','x',-65,92],['quadPawTurn',yz,-32,36]])
    joint('talon','鉤爪',foot(.174,.05,.123),[['clawCurl','x',-16,61]])
    chains.push(['body','chest','wing'+side,'wingElbow'+side,'wingWrist'+side,'wingTip'+side],
      ['body','hip'+side,'knee'+side,'ankle'+side,'toes'+side,'talon'+side])
    handles['wingTip'+side]='wing'+side
    handles['toes'+side]='hip'+side
    mounts['wing'+side]=['chest','wing'+side,'wing']
    mounts['leg'+side]=['body','hip'+side,'leg']
  }
  const pair=opts=>Object.fromEntries(Object.entries(opts).flatMap(([id,a])=>[[id+'L',a],[id+'R',a.slice()]]))
  const tuck=pair({hip:[-46,5],knee:[22],ankle:[55],toes:[62],talon:[45]})
  const poses=[
    {name:'翼を広げる',e:{}},
    {name:'飛び立つ',e:{...pair({wing:[42,6,-16],wingElbow:[7,-10],wingWrist:[8,-19],hip:[-15],ankle:[13],toes:[42],talon:[17]}),body:[8],neck:[-16],head:[-6],jaw:[24],tail0:[8]}},
    {name:'滑空',e:{...tuck,...pair({wing:[-15,-4,-14],wingElbow:[-10],wingWrist:[14,-6]}),body:[26],neck:[9],head:[-24],tail0:[-6]}},
    {name:'旋回',e:{...tuck,body:[22,13,36],wingL:[-26,24,-19],wingR:[-1,-8,-16],wingElbowL:[32],wingWristL:[27,-24],neck:[4,-22],head:[-10,-24,-19],tail0:[-4,-20]}},
    {name:'獲物をつかむ',e:{...pair({wing:[27,16,-19],wingElbow:[21,-29],wingWrist:[-7,-26],hip:[58,9],knee:[-26],ankle:[-13],toes:[20],talon:[18]}),neck:[28],head:[4],jaw:[12],tail0:[-17]}},
    {name:'翼を畳む',e:{...pair({wing:[-22,55,-8],wingElbow:[97,-7,-25],wingWrist:[122,-17,21],wingTip:[8,-6]}),neck:[-16,18],head:[12,24],tail0:[-5]}}
  ]
  return {points,chains,moves,words,names,mounts,handles,poses,w,span,girth,leg,headScale,tailScale,beak}
}

Object.assign(exports, { plan })
}
__m['snake-plan.js'] = exports => {
function plan(w) {
  const {span=1,girth=1,headScale=1,tailScale=1,hood=1,fang=1}=w
  const r=.132*girth, level=.904*r+.0015, bend=.296*girth
  const points={body:[0,level,0]}, names={body:'全身',neck:'首',head:'頭',jaw:'下あご'}
  const words={
    cobraLift:['前後に曲げる','反らす','前に曲げる'],
    cobraYaw:['横を向く','右へ','左へ'], cobraLean:['横に倒す','右へ','左へ'],
    coil:['とぐろを調整する','巻く','ほどく'],
    muzzle:['頭を上下に動かす','上へ','下へ']
  }
  const moves={
    body:[['bodyPitch','x',-38,38],['bodyYaw','y',-180,180],['bodyRoll','z',-38,38]],
    head:[['muzzle','x',-49,39],['cobraYaw','y',-42,42],['cobraLean','-z',-25,25]],
    jaw:[['jaw','x',0,48]]
  }
  const fore=['body'], aft=['body'], step=.177*span
  const pitches=[13,40,73,98,111,108,99,93,88,75,44,16]
  for(const [i,angle] of pitches.entries()) {
    const id=i===11?'head':i===10?'neck':'spine'+i
    const [,y,z]=points[fore.at(-1)], a=angle*Math.PI/180
    points[id]=[0,y+step*Math.sin(a),z+step*Math.cos(a)]
    fore.push(id)
    if(id==='head')continue
    if(id!=='neck')names[id]=(i<5?'胴の前側 '+(i+1):'フード '+(i-4))
    const limit=i<5?30:18
    moves[id]=[['cobraLift','x',-limit,limit],['cobraYaw','y',-23,23],['cobraLean','-z',-18,18]]
  }
  const [,y,z]=points.head
  points.jaw=[0,y-.046*headScale,z+.071*headScale]
  const orbit=10.43*tailScale**.47, count=27
  const taper=t=>1-.94*Math.pow(t,3.6)
  const ground=t=>{
    const a=t*orbit, d=bend+a*.0585*girth*(.72+.28*span)
    return [bend-d*Math.cos(a),level*taper(t)+.0022*t*t,-d*Math.sin(a)]
  }
  for(let i=1;i<=count;i++) {
    const t=i/(count+1),id='spine'+(i+9)
    const p=ground(t),q=ground((i+1)/(count+1))
    const x=q[0]-p[0],z=q[2]-p[2],d=Math.hypot(x,z)
    points[id]=p
    names[id]=i<=20?'とぐろ '+i:'尾 '+(i-20)
    moves[id]=[['tailUp',[-z/d,0,x/d],-25,38],['coil','y',-23,56]]
    aft.push(id)
  }
  function unroll(scale,waves) {
    const e={}
    let last=0
    for(let i=1;i<aft.length;i++){
      const p=points[aft[i]],q=points[aft[i+1]]??ground(1)
      const a=Math.atan2(q[0]-p[0],q[2]-p[2])*180/Math.PI
      const change=-scale*a+waves*Math.sin(.48*i)
      if(i>1)e[aft[i]]=[0,Math.round(((change-last+540)%360-180)*10)/10]
      last=change
    }
    return e
  }
  const poses=[
    {name:'とぐろ',e:{}},
    {name:'威嚇',e:{spine0:[-11],spine1:[-7],spine3:[12],spine4:[9],neck:[-9],head:[-22],jaw:[43],spine34:[13,11],spine35:[15,14]}},
    {name:'飛びかかる',e:{spine0:[21],spine1:[24],spine2:[20],spine3:[3],spine5:[-14],spine8:[-13],neck:[-9],head:[-35],jaw:[35]}},
    {name:'Ｓ字にうねる',e:{...unroll(1,48),spine0:[21],spine1:[24],spine2:[23],spine3:[21],spine4:[6],spine5:[-11],spine7:[-13],spine8:[-11],spine9:[-16],neck:[-16],head:[-26],jaw:[5]}},
    {name:'振り向く',e:{spine1:[0,-12,-7],spine2:[0,-10],spine3:[0,-10],spine4:[0,-10],spine5:[0,-10],spine6:[0,-9],spine7:[0,-8],spine8:[0,-7],spine9:[0,-7],neck:[0,-15],head:[14,-31],jaw:[9]}},
    {name:'鎌首をもたげる',e:{...unroll(1,16),spine0:[-19],spine1:[-10],spine3:[14],spine4:[18],spine5:[11],spine8:[-4],neck:[-15,15],head:[-24,24],jaw:[27]}}
  ]
  const mounts={head:['neck','head','head'],tail:['body',aft[1],'tail'],hood:['body',fore[1],'neck']}
  const handles={head:'spine3',spine7:'spine1',spine4:'spine0',spine15:'spine10',spine21:'spine15',spine27:'spine21',spine32:'spine27',spine36:'spine32'}
  return {w:{...w,span,girth,headScale,tailScale,hood,fang},points,names,words,moves,
    chains:[[...fore,'jaw'],aft],handles,poses,mounts,fore,aft,tip:ground(1),radius:r}
}

Object.assign(exports, { plan })
}
__m['fish-plan.js'] = exports => {
function plan(w) {
  const {span:s=1,girth:g=1,headScale:h=1,tailScale:t=1,fin:f=1,crest:c=1}=w
  const y=1.16, skull=.69*s, radius=Math.sqrt(g)
  const points={
    body:[0,y,-.13*s], chest:[0,y,.146*s], neck:[0,y,.407*s],
    head:[0,y,skull], jaw:[0,y-.063*h,skull+.158*h],
    tail0:[0,y,-.4*s],tail1:[0,y,-.78*s],tail2:[0,y+.024,-1.12*s],
    caudal:[0,y+.065,-1.39*s],dorsal:[0,y+.347*g,.022*s],
    dorsalTip:[0,y+.347*g+.37*c,-.077*s]
  }
  const names={body:'全身',chest:'胸',neck:'えらの後ろ',head:'頭',jaw:'下あご',
    tail0:'尾の付け根',tail1:'尾の中ほど',tail2:'尾びれの手前',caudal:'尾びれ',
    dorsal:'背びれの付け根',dorsalTip:'背びれの先'}
  const words={
    fishPitch:['上を向く／下を向く','上へ','下へ'],fishYaw:['横に曲げる','右へ','左へ'],
    finLift:['ひれを上下に動かす','下へ','上へ'],finSweep:['ひれを前後に動かす','前へ','後ろへ'],
    finTwist:['ひれをひねる','前縁を上げる','前縁を下げる'],
    finRake:['背びれを寝かせる','後ろへ','前へ'],finLean:['背びれを倒す','右へ','左へ']
  }
  const trunk=(a,b)=>[['fishPitch','x',-a,a],['fishYaw','y',-b,b]]
  const tail=(a,b)=>[['tailUp','x',-a,a],['tailSide','-y',-b,b]]
  const crest=(a,b)=>[['finRake','x',-a,12],['finLean','-z',-b,b]]
  const moves={
    body:[['bodyPitch','x',-80,80],['bodyYaw','y',-180,180],['bodyRoll','z',-110,110]],
    chest:trunk(14,22),neck:trunk(11,16),head:trunk(14,17),jaw:[['jaw','x',0,43]],
    tail0:tail(16,33),tail1:tail(20,37),tail2:tail(22,42),caudal:tail(21,48),
    dorsal:crest(25,24),dorsalTip:crest(26,30)
  }
  const chains=[['body','chest','neck','head','jaw'],['body','tail0','tail1','tail2','caudal'],['body','dorsal','dorsalTip']]
  const handles={head:'chest',jaw:'neck',caudal:'tail0',dorsalTip:'dorsal'}
  const mounts={head:['neck','head','head'],tail:['body','tail0','tail'],dorsal:['body','dorsal','dorsal'],caudal:['tail2','caudal','caudal']}
  for(const side of ['L','R']){
    const left=side==='L',sign=left?1:-1, label=left?'左の':'右の'
    const base='pecFin'+side,tip='pecTip'+side,vent='ventFin'+side
    const low=sign*.274*radius
    points[base]=[low,y-.151*g,.287*s]
    points[tip]=[low+sign*.41*f,y-.151*g-.115*f,.287*s-.322*f]
    points[vent]=[sign*.124*radius,y-.173*g,-.61*s]
    names[base]=label+'胸びれの付け根';names[tip]=label+'胸びれの先';names[vent]=label+'腹びれ'
    const fin=(a,b)=>[['finLift',left?'z':'-z',-a,a],['finSweep',left?'y':'-y',-b,b],['finTwist','x',-22,22,.25]]
    moves[base]=fin(48,25); moves[tip]=fin(35,22);moves[vent]=fin(37,20)
    chains.push(['body','chest',base,tip],['body','tail0',vent])
    handles[tip]=base
    mounts[base]=['chest',base,'fin'];mounts[vent]=['tail0',vent,'fin']
  }
  const poses=[
    {name:'基本姿勢',e:{}},
    {name:'獲物に突進',e:{body:[-9,9,-12],head:[-11],jaw:[39],chest:[0,-8],tail0:[3,18],tail1:[-6,14],tail2:[0,-26],caudal:[0,-29],pecFinL:[-27,16],pecFinR:[-17,13],dorsal:[-15]}},
    {name:'急旋回',e:{body:[0,-22,36],chest:[-5,21],neck:[0,14],head:[-5,10],tail0:[0,32],tail1:[1,33],tail2:[-3,26],caudal:[0,-14],pecFinL:[-30,11],pecFinR:[33,-17],jaw:[12]}},
    {name:'海面へ跳ぶ',e:{body:[-51,7,10],chest:[-8],neck:[-5],jaw:[26],tail0:[-12,-17],tail1:[-18,-20],tail2:[-16,15],caudal:[0,32],pecFinL:[-22,-9],pecFinR:[-19,-16]}},
    {name:'深く潜る',e:{body:[39,-16,-17],chest:[9],head:[5],tail0:[11,13],tail1:[15,15],tail2:[11,-22],caudal:[-13,-39],dorsal:[-19],pecFinL:[18,17],pecFinR:[24,19],ventFinL:[16],ventFinR:[16]}},
    {name:'身をよじる',e:{body:[-11,13,-57],chest:[4,-17],neck:[-6,-14],head:[-7,-8],jaw:[19],tail0:[8,27],tail1:[10,30],tail2:[-6,-18],caudal:[11,-35],pecFinL:[32,-12],pecTipL:[18],pecFinR:[-24],dorsalTip:[-9,18]}}
  ]
  return {points,names,words,moves,chains,handles,poses,mounts,w:{...w,span:s,girth:g,headScale:h,tailScale:t,fin:f,crest:c}}
}

Object.assign(exports, { plan })
}
__m['quad-poses.js'] = exports => {
const { quadLayout } = __req('quad-layout.js')
const { quadSolve } = __req('quad-rig.js')

const quadPoseNames = ['立つ', '歩く', '駆ける', '身を低く', '吠える', '振り向く']
const pads = ['fingersL', 'fingersR', 'toesL', 'toesR']

function step(layout, pose, drop, contacts) {
  const { dino, leg, points } = layout
  const stride = leg * (dino ? .8 : 1)
  let e = { ...pose, root: [0, -Math.round(1000 * leg * drop) / 1000, 0] }
  for (const [i, id] of pads.entries()) {
    const [forward, up = 0, pitch = 0] = contacts[i]
    const [x,y,z] = points[id], to = [x, y + up * stride, z + forward * stride]
    e = quadSolve(layout, { e, drag: { id, to, floor: 0, limits: true } }).edit
    const a = e[id]
    const level = a[0] + pitch - (i < 2 ? pose.chest?.[0] ?? 0 : 0)
    a[0] = Math.min(75, Math.max(-55, Math.round(level * 10) / 10))
  }
  return e
}

function quadPoses(dino, w = {}) {
  const layout = quadLayout({ ...w, id: dino ? 'trike' : 'wolf' })
  const clearance = dino ? Math.max(0, Math.round(20 * (1 - layout.leg) +
    12 * (layout.headScale - 1) + 2 * (layout.neckScale - 1))) : 0
  const crouch = dino ? .115 : .16 - .18 * Math.max(0, 1 - layout.leg)
  const poses = [
    {},
    step(layout, {
      neck: [dino ? 4 : 12, 7, 0], head: [-6, -4, 0], tail0: [12, 13], tail1: [10, 8], tail2: [7, -13]
    }, .024, [[.25,.105,dino ? 4 : 12], [-.16], [-.16], [.215]]),
    step(layout, {
      chest: [3, 0, 0], neck: [dino ? 8 - clearance : 30, 0, 0], head: [dino ? -4 : -22, 0, 0],
      jaw: [dino ? 7 : 18], tail0: [dino ? 13 : 40, -8], tail1: [7, 7], tail2: [-12, 9]
    }, .068, [[.125], [.395,.165,-8], [.28,.18,dino ? 12 : 28], [-.37]]),
    step(layout, {
      chest: [dino ? 4 : 7, 0, 0], neck: [dino ? 8 - clearance : 29, 0, 0], head: [dino ? -5 : -21, 0, 0],
      jaw: [6], tail0: [dino ? 9 : 27, 18], tail1: [1, 4], tail2: [10, -17]
    }, crouch, [[.17], [.29], [-.14], [.045]]),
    {
      neck: [dino ? -17 : -26, 0, 0], head: [dino ? -14 : -30, -4, 0],
      jaw: [dino ? 22 : 38], tail0: [dino ? 15 : 31, 7], tail1: [5, 10], tail2: [8, -5]
    },
    {
      neck: [dino ? -3 : -8, dino ? -26 : -42, 0], head: [6, dino ? -23 : -32, -6],
      tail0: [16, -22], tail1: [11, -20], tail2: [2, -8]
    }
  ]
  return poses.map((e, i) => ({ name: quadPoseNames[i], e }))
}

Object.assign(exports, { quadPoseNames, quadPoses })
}
__m['fusion.js'] = exports => {
const { natural, natureTypes } = __req('quad-layout.js')
const isFusion=w=>w?.id==='fusion'
const stations={
  frame:{title:'胴体',choices:{wolf:'獣',trike:'恐竜',human:'人型'},knobs:['girth','span','clavicle']},
  face:{title:'頭',choices:{
    human:'人',bird:'ワシ',wolf:'オオカミ',snake:'コブラ',fish:'サメ',wyrm:'竜',
    deer:'シカ',mandrill:'マンドリル',baboon:'ヒヒ',gorilla:'ゴリラ',mammoth:'マンモス',triceratops:'トリケラトプス',bull:'牛'
  },knobs:['headScale']},
  base:{title:'下半身',choices:{human:'人の脚',paws:'獣脚',saur:'恐竜脚',talons:'鳥の脚',snake:'蛇の胴',fish:'魚の尾',horse:'馬の四脚'},knobs:['tailScale','reach']},
  wings:{title:'背中',choices:{none:'翼なし',bird:'羽の翼',bat:'竜の翼'},knobs:['wingScale']},
  limbs:{title:'追加の肢',choices:{none:'なし',arms:'人の腕＋2本',claws:'鉤爪の腕',legs:'獣の脚',arms4:'人の腕＋4本'},knobs:[]},
  heads:{title:'頭の数',choices:{one:'1つ',three:'3つ'},knobs:[]}
}
const faces=stations.face.choices
const slots={
  frame:stations.frame,face:stations.face,base:stations.base,wings:stations.wings,
  fore:{title:'前脚',choices:{legs:'前脚',feathers:'鳥の前翼',fins:'魚の胸びれ',none:'前脚なし'},knobs:[]},
  fin:{title:'尾の先',choices:{plain:'元の形',fish:'魚の尾びれ',bird:'鳥の尾羽',sting:'サソリの毒針'},knobs:[]},
  limbs:stations.limbs,heads:stations.heads,
  leftFace:{title:'左の頭',choices:faces,knobs:[]},rightFace:{title:'右の頭',choices:faces,knobs:[]}
}
const sideKey=k=>k==='leftFace'||k==='rightFace'
const sideDefault=w=>w.face==='human'?'snake':w.face
const valueAt=(w,key)=>w[key]??(sideKey(key)?sideDefault(w):key==='fin'?'plain':key==='fore'?'legs':undefined)
const coreCount=Object.values(stations).reduce((n,x)=>n*Object.keys(x.choices).length,1)
const mutationModes={all:'完全変異',parts:'部位変異',bones:'骨格変異',size:'小変異',skin:'素材変異'}
const locks={...Object.fromEntries(Object.entries(slots).map(([k,x])=>[k,x.title])),skin:'色と外皮'}
const knobs={girth:'胴の太さ',span:'胴の長さ',clavicle:'鎖骨・肩幅',headScale:'頭の大きさ',reach:'手足の長さ',wingScale:'翼の長さ',tailScale:'尾の長さ'}
const breeds={
  griffin:['グリフォン','wolf','bird','paws','bird','none','one','rust','fur'],
  lamia:['ラミア','human','human','snake','none','none','one','moss','scales'],
  mermaid:['人魚','human','human','fish','none','none','one','deep','smooth'],
  drake:['有翼竜','trike','wyrm','saur','bat','none','one','moss','scales'],
  cerberus:['ケルベロス','wolf','wolf','paws','none','none','three','stone','fur'],
  hydra:['ヒュドラ','trike','snake','saur','none','none','three','violet','scales']
}
function options(w,key){
  if(sideKey(key)&&w.heads!=='three'||key==='fore'&&w.frame==='human')return []
  return Object.keys(slots[key].choices)
}
const core=w=>Object.keys(stations).map(k=>w[k]).join('.')
const signature=w=>core(w)+(w.heads==='three'?'.'+valueAt(w,'leftFace')+'.'+valueAt(w,'rightFace'):'')+'.'+valueAt(w,'fin')+(w.fore?'.'+w.fore:'')
const breedId=w=>Object.keys(breeds).find(id=>breeds[id].slice(1,7).join('.')===core(w)&&!w.fin&&!w.fore&&
  (w.heads==='one'||['leftFace','rightFace'].every(k=>valueAt(w,k)===sideDefault(w))))
const title=w=>breeds[breedId(w)]?.[0]??'キメラ'
function readFusion(w){
  const out={id:'fusion',seed:w.seed,generation:Number.isSafeInteger(w.generation)&&w.generation>0?w.generation:0,ridge:1}
  for(const k of Object.keys(stations)){
    const list=options(out,k)
    out[k]=list.includes(w[k])?w[k]:k==='base'?(out.frame==='human'?'snake':'paws'):list[0]
  }
  if(w.fore!=='legs'&&options(out,'fore').includes(w.fore))out.fore=w.fore
  if(w.fin!=='plain'&&options(out,'fin').includes(w.fin))out.fin=w.fin
  if(out.heads==='three')for(const key of ['leftFace','rightFace']){
    const face=Object.hasOwn(faces,w[key])?w[key]:sideDefault(out)
    if(face!==sideDefault(out))out[key]=face
  }
  for(const k of Object.keys(knobs))out[k]=Number.isFinite(w[k])?Math.max(.75,Math.min(1.25,w[k])):1
  for(const k of ['back','ribs'])if(Number.isInteger(w[k])&&w[k]>0)out[k]=Math.min(6,w[k])
  out.enamel=['jade','ruby'].includes(w.enamel)?w.enamel:out.base==='fish'?'jade':'ruby'
  out.mode=Object.hasOwn(mutationModes,w.mode)?w.mode:'all'
  out.locks=Object.keys(locks).filter(k=>(k==='skin'||options(out,k).length)&&Array.isArray(w.locks)&&w.locks.includes(k))
  return Object.assign(out,natural(w))
}
function sharkWalker(){
  const s=presetFusion('mermaid')
  s.w=readFusion({...s.w,face:'fish',base:'human',headScale:1.17,girth:1.04})
  s.e={jaw:[12],chest:[6,-10],neck:[-5,10],shoulderL:[23,7],elbowL:[27],shoulderR:[-13,12],elbowR:[14],hipL:[10,5],kneeL:[11],ankleL:[-1,-5],hipR:[-6,5],kneeR:[0],ankleR:[-6,-5]}
  return s
}
const uppers={
  human:'human', triceratops:'trike', wolf:'wolf', bull:'wolf', bird:'wolf',
  fish:'wolf', snake:'wolf', wyrm:'trike', deer:'wolf', mammoth:'trike',
  gorilla:'human', mandrill:'human', baboon:'human'
}
const front={bird:'feathers',fish:'fins',snake:'none',talons:'feathers'}
const source={
  wolf:['wolf','paws'], trike:['triceratops','saur'], bird:['bird','talons'],
  snake:['snake','snake'], fish:['fish','fish'], centaur:['human','horse'], minotaur:['bull','human']
}
const mean=v=>typeof v==='object'&&v?((v.L??1)+(v.R??1))/2:v

function adaptable(s){
  if(isFusion(s.w))return s
  const old=s.w??{},id=old.id,r=s.r??{}
  let [face,base]=source[id]??['human','human']
  const head=r.head?.kind
  if(head&&Object.hasOwn(uppers,head)&&!(id==='minotaur'&&head==='deer'))face=head
  const animal=['trike','wolf','bird','snake','fish'].includes(id)
  const frame=animal?uppers[face]:'human'
  const nature=old.nature??({ghost:'specter',zombie:'decay',burrow:'rock',bird:'plume'})[id]
  const w=readFusion({id:'fusion',seed:old.seed||49561,generation:old.generation,face,base,frame,
    wings:'none',fore:front[id],limbs:r.arms?.pairs===3?'arms4':r.arms?.pairs===2?'arms':'none',
    heads:'one',girth:old.girth??r.ribs?.width,span:id==='bird'?1:old.span??r.lumbar?.length,
    headScale:old.headScale??r.head?.size,clavicle:mean(r.clavicle?.length),reach:old.leg??mean(r.upperArm?.length),
    wingScale:id==='bird'?old.span:1,tailScale:old.tailScale??old.barrel??r.tail?.length,
    back:(r.lumbar?.count??5)-5,ribs:(r.ribs?.pairs??10)-10,nature,density:old.density,growth:old.growth})
  return {r:{},x:s.x,s:s.s,o:1,k:s.k??'hide',p:'pose/stand',c:s.c,...(s.t?{t:s.t}:{}),w}
}
function mixSource(s){
  const parent=adaptable(s)
  return {...parent,w:{...parent.w,mode:'all'}}
}
function presetFusion(id){
  const [,frame,face,base,wings,limbs,heads,c,t]=breeds[id]
  return {r:{},w:readFusion({id:'fusion',frame,face,base,wings,limbs,heads,seed:49561+Object.keys(breeds).indexOf(id)*3571}),k:'hide',c,...(t!=='scales'?{t}:{})}
}
function exchange(w,key,value) {
  if(!Object.hasOwn(slots,key)||!options(w,key).includes(value)||w.locks.includes(key))return
  if(key==='heads'&&value==='one'&&w.locks.some(sideKey))return
  if(key==='frame'&&value==='human'&&w.locks.includes('fore'))return
  const raw={...w,[key]:value}
  if(key==='face'&&w.heads==='three')for(const side of ['leftFace','rightFace'])raw[side]=valueAt(w,side)
  const next=readFusion(raw)
  if(w.locks.some(k=>k!=='skin'&&valueAt(w,k)!==valueAt(next,k)))return
  return next
}
const usableKnobs=w=>Object.keys(knobs).filter(k=>(k!=='wingScale'||w.wings!=='none')&&(k!=='tailScale'||w.frame!=='human'||w.base!=='human'||!!w.fin))
const colours=['deep','rust','moss','violet','bone','stone']
const textures=['fur','scales','smooth',...Object.keys(natureTypes).filter(k=>k!=='none')]
function familyKey(w){return 'fusion/'+core(w)+(w.fore?'.'+w.fore:'')+(w.back?'.back'+w.back:'')+(w.fin?'.'+w.fin:'')+(w.leftFace||w.rightFace?'.'+valueAt(w,'leftFace')+'.'+valueAt(w,'rightFace'):'')}
function retainPose(s,w){
  const before=s.w
  const next={...s,w}
  if(!s.e)return next
  const e={}
  for(const [j,v] of Object.entries(s.e)){
    if(/^spine3[0-5]$/.test(j)&&+j.slice(5)>=30+(w.back||0))continue
    if(before.frame!==w.frame && !/^(wing|skull|bite|nape)/.test(j))continue
    if(before.fore!==w.fore && /^(shoulder|elbow|wrist|fingers|pecFin|pecTip)/.test(j))continue
    if(before.base!==w.base && /^(spine(?!3[0-5])|caudal|tail|dorsal|vent|mirror|root|hip|knee|ankle|toes|talon)/.test(j))continue
    if(before.base!==w.base && w.frame==='human' && /^pec/.test(j))continue
    if(w.frame==='human'&&w.base==='human'&&!w.fin&&/^tail/.test(j))continue
    if(j==='biteL'&&valueAt(before,'leftFace')!==valueAt(w,'leftFace'))continue
    if(j==='biteR'&&valueAt(before,'rightFace')!==valueAt(w,'rightFace'))continue
    if(before.wings!==w.wings && /^wing/.test(j))continue
    if(before.face!==w.face && /^(jaw|bite)/.test(j))continue
    if(before.limbs!==w.limbs && /^aux/.test(j)){
      if(![before.limbs,w.limbs].every(v=>v==='arms'||v==='arms4')||/2[LR]$/.test(j))continue
    }
    if(before.heads!==w.heads && /^(skull|bite|nape)/.test(j))continue
    e[j]=v.slice()
  }
  if(Object.keys(e).length)next.e=e
  else delete next.e
  return next
}
function unlocked(w,mode=w.mode){
  const keys=Object.keys(slots).filter(k=>!w.locks.includes(k)&&options(w,k).length)
  const dimensions=keys.flatMap(k=>slots[k].knobs).filter(k=>usableKnobs(w).includes(k))
  const swaps=keys.filter(k=>options(w,k).some(v=>v!==valueAt(w,k)&&exchange(w,k,v)))
  const parts=swaps.filter(k=>['frame','face','base','wings','fin','fore','leftFace','rightFace'].includes(k))
  const bones=swaps.filter(k=>['heads','limbs','wings'].includes(k))
  const surface=!w.locks.includes('skin')
  return {dimensions,parts,bones,surface,ready:({all:!!(dimensions.length||swaps.length||surface),size:!!dimensions.length,parts:!!parts.length,bones:!!bones.length,skin:surface})[mode]}
}
function children(s,nonce){
  const parent=s.w,mode=parent.mode,{dimensions,parts,bones,surface,ready}=unlocked(parent)
  if(!ready)return []
  let z=(nonce^parent.seed)>>>0
  if(mode==='all')z=Math.imul(z,0x9e3779b1)>>>0
  const rand=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296)
  const pick=xs=>xs[Math.floor(rand()*xs.length)]
  function shuffle(a){
    for(let j=a.length-1;j>0;j--){const i=Math.floor(rand()*(j+1));[a[j],a[i]]=[a[i],a[j]]}
    return a
  }
  const bags={}
  function deal(key,list){
    if(!bags[key]?.length)bags[key]=shuffle(list.slice())
    return bags[key].pop()
  }
  function mixed(w){
    for(const key of ['face','frame','base','wings','fin','limbs','heads']){
      if(w.locks.includes(key))continue
      const choices=options(w,key).filter(v=>exchange(w,key,v))
      if(key==='heads'&&choices.length>1)choices.push('one')
      if(key==='limbs')choices.push('none','none')
      w=exchange(w,key,deal(key,choices))
    }
    if(w.frame!=='human'&&!w.locks.includes('fore')){
      const fore=deal('fore',['legs','legs','legs','feathers','fins','none'])
      w=exchange(w,'fore',fore)
    }
    if(w.heads==='three'){
      const avoid=new Set([w.face])
      for(const key of ['leftFace','rightFace'])if(w.locks.includes(key))avoid.add(valueAt(w,key))
      for(const key of ['leftFace','rightFace'])if(!w.locks.includes(key)){
        const v=pick(options(w,key).filter(v=>!avoid.has(v)))
        w=exchange(w,key,v);avoid.add(v)
      }
    }
    return w
  }
  const out=[],seen=new Set(),structures=new Set([signature(parent)])
  for(let attempt=0;attempt<500&&out.length<9;attempt++){
    const n=out.length
    let w=structuredClone(parent),c=s.c,t=s.t??'scales'
    const keys=mode==='bones'?bones:mode==='parts'?parts:mode==='all'?[...new Set([...parts,...bones])]:[]
    if(mode==='all'&&keys.length){
      w=mixed(w)
      if(attempt<18&&structures.has(signature(w))){
        for(const k of ['fin','limbs','wings','frame']){
          if(w.locks.includes(k))continue
          const alt=options(w,k).map(v=>exchange(w,k,v)).find(x=>x&&!structures.has(signature(x)))
          if(alt){w=alt;break}
        }
        if(structures.has(signature(w)))continue
      }
    }else if(keys.length){
      const start=(n+Math.floor(attempt/9))%keys.length
      for(let i=0;i<keys.length;i++){
        if(i&&rand()>.36)continue
        const key=keys[(i+start)%keys.length]
        const valid=options(w,key).filter(v=>v!==valueAt(parent,key)&&exchange(w,key,v))
        if(valid.length)w=exchange(w,key,pick(valid))
      }
    }
    if(mode==='size'||mode==='all'){
      const active=dimensions.filter(k=>usableKnobs(w).includes(k))
      for(let i=0;i<active.length;i++){
        const k=active[i]
        if(mode==='size'&&i!==n%active.length&&rand()>.25)continue
        if(mode==='all'){
          const ideal=k==='headScale'?(w.heads==='three'?.94:1.04):k==='wingScale'?.94:1
          w[k]=Math.round((.16*w[k]+.84*ideal+(rand()-.5)*.19)*100)/100
          continue
        }
        const delta=(rand()<.5?-1:1)*(.06+.17*rand())
        w[k]=Math.max(.75,Math.min(1.25,Math.round(100*(w[k]+delta))/100))
      }
    }
    if(surface&&(mode==='skin'||mode==='all')){
      c=mode==='all'?deal('palette',colours):pick(colours)
      const finish=mode==='skin'&&attempt<textures.length?textures[(attempt*5+(nonce>>>0))%textures.length]:deal('coat',textures)
      if(Object.hasOwn(natureTypes,finish)){
        const coat=natural({...w,nature:finish})
        delete w.density;delete w.growth
        Object.assign(w,coat)
      }else{
        delete w.nature;delete w.density;delete w.growth
        t=finish
      }
    }
    const fingerprint=(x,col,texture)=>JSON.stringify([signature(x),...usableKnobs(x).map(k=>x[k]),col,x.nature??texture])
    const key=fingerprint(w,c,t)
    if(key===fingerprint(parent,s.c,s.t??'scales')||seen.has(key))continue
    seen.add(key);structures.add(signature(w))
    w.generation=Math.min(Number.MAX_SAFE_INTEGER,parent.generation+1)
    const child=retainPose(s,w)
    child.c=c
    if(t==='scales')delete child.t
    else child.t=t
    if(mode==='skin'||mode==='all')child.k='hide'
    out.push(child)
  }
  return out
}
function labelChild(parent,child,words) {
  const w=child.w,before=parent.w
  if(before.mode==='all'&&signature(before)!==signature(w)&&!before.locks.includes('face')&&!before.locks.includes('base')){
    return faces[w.face]+' × '+slots.base.choices[w.base]
  }
  const changes=Object.keys(slots).filter(k=>options(w,k).length&&valueAt(before,k)!==valueAt(w,k)).map(k=>k==='heads'?'頭'+slots[k].choices[w[k]]:slots[k].choices[valueAt(w,k)])
  if(changes.length)return changes.slice(0,2).join('・')
  if(parent.c!==child.c||parent.t!==child.t||before.nature!==w.nature)return words.hides[child.c]+'・'+(natureTypes[w.nature]??words.surfaces[child.t??'scales'])
  const k=usableKnobs(w).sort((a,b)=>Math.abs(w[b]-before[b])-Math.abs(w[a]-before[a]))[0]
  return knobs[k]+' '+Math.round(w[k]*100)+'%'
}

Object.assign(exports, { adaptable, breedId, breeds, children, coreCount, exchange, familyKey, front, isFusion, knobs, labelChild, locks, mixSource, mutationModes, options, presetFusion, readFusion, retainPose, sharkWalker, signature, slots, stations, title, unlocked, uppers, usableKnobs, valueAt })
}
__m['fusion-tail-plan.js'] = exports => {
const curve=(a,b)=>[['flukeRise','x',-a,a],['flukeBend','-y',-b,b]]
const bend=(a,b)=>[['lowerPitch','x',-a,a],['lowerSide','z',-b,b]]

function mermaid(l){
  const {w:{girth:g,tailScale:t},points,names,moves,handles,mounts}=l
  const size=Math.sqrt(g),len=.34+.66*t
  const line=['body','spine0','spine1','spine2','spine3','tail0','tail1','tail2','caudal']
  const guide=[[-.103,-.004],[-.237,.006],[-.399,.031],[-.581,.008],
    [-.773,-.079],[-.931,-.252],[-1.015,-.464],[-.995,-.705]]
  for(const [i,[y,z]] of guide.entries()) {
    const id=line[i+1]
    points[id]=[0,y*len,z*t]
    moves[id]=i<4?bend(i<2?15:24,18):curve(i===7?45:29,26)
    names[id]=['腰の下','腰びれの付け根','魚体の上部','魚体の下部','尾の付け根','尾の中ほど','尾びれの手前','尾びれ'][i]
  }
  l.chains.push(line)
  mounts.lower=['body','spine0','tail']
  mounts.caudal=['tail2','caudal','caudal']
  const base=points.spine1
  for(const side of ['L','R']){
    const sign=side==='L'?1:-1,label=sign>0?'左の':'右の'
    const a='pecFin'+side,b='pecTip'+side
    points[a]=[sign*.152*g,base[1],base[2]-.031]
    points[b]=[sign*(.152*g+.139*size),base[1]-.157*len,base[2]-.182*len]
    names[a]=label+'腰びれ';names[b]=label+'腰びれの先'
    const fin=(x,z)=>[['finStream','x',-x,x],['finFan',sign>0?'z':'-z',-z,z]]
    moves[a]=fin(28,34);moves[b]=fin(36,36)
    l.chains.push([...line.slice(0,3),a,b])
    mounts[a]=['spine1',a,'fin']
    handles[b]=a
  }
  Object.assign(handles,{spine3:'spine0',tail1:'spine2',caudal:'tail0'})
  l.lower={line,tip:[0,-.928*len,-.828*t]}
  const edits=[{},
    {spine2:[-9,4],spine3:[16,7],tail0:[12],tail1:[12,-18],tail2:[16,-21],caudal:[-13],pecFinL:[-7,30],pecFinR:[-8,26]},
    {spine1:[10],spine2:[19],spine3:[10],tail0:[-12,8],tail1:[-22,7],tail2:[-19,9],caudal:[-29],pecFinL:[8,-13],pecFinR:[10,-16]},
    {spine1:[-3,-14],spine2:[-8,-13],tail0:[0,-19],tail1:[7,-23],tail2:[14,-23],caudal:[25,-17],pecFinL:[-8,28],pecFinR:[18,-15]},
    {spine1:[-11,6],spine2:[-8,6],tail0:[12,16],tail1:[17,13],tail2:[14],caudal:[19,-14],pecFinR:[-22,18],pecFinL:[-24,17]},
    {spine0:[-12],spine1:[-11],spine2:[-11],spine3:[-10],tail0:[-24],tail1:[-18],tail2:[4],caudal:[11],pecFinL:[8,-11],pecFinR:[8,-11]}
  ]
  edits.forEach((e,i)=>Object.assign(l.poses[i].e,e))
}

function lamia(l){
  const {points,moves,names,w:{girth:g,tailScale:t}}=l
  const line=['body'],length=.9+.1*t,scale=g*(.93+.07*t)
  const rise=.949*length, floor=-rise-.144*g
  const guide=[[-.129,-.008],[-.311,.043],[-.496,.133],[-.692,.144],[-.864,.055]]
  const turns=11.46+(t-1)*3.06
  function point(i){
    if(i<5)return [0,guide[i][0]*length,guide[i][1]*scale]
    const f=(i-5)/17,a=turns*f,r=(.374+.071*a)*scale
    const up=Math.max(0,(f-.806)/.194)
    return [r*Math.cos(a)-.374*scale,floor+.144*g*(1-.951*f**3.8)+.237*up*up,
      (-.148*scale-r*Math.sin(a))]
  }
  for(let i=0;i<22;i++){
    const id='spine'+i
    line.push(id);points[id]=point(i)
    names[id]=i<5?'蛇の胴 '+(i+1):i<18?'とぐろ '+(i-4):'尾 '+(i-17)
    if(i<5)moves[id]=bend(14,14)
    else{
      const a=points[id],b=point(i+1),x=b[0]-a[0],z=b[2]-a[2],d=Math.hypot(x,z)
      moves[id]=[['tailUp',[-z/d,0,x/d],-19,34],['uncoil','-y',-16,48]]
    }
  }
  l.lower={line,tip:point(22),floor}
  l.chains.push(line)
  l.mounts.lower=['body','spine0','tail']
  Object.assign(l.handles,{spine4:'spine0',spine9:'spine5',spine13:'spine9',spine17:'spine13',spine21:'spine17'})
  const edits=[{},
    {spine17:[3,7],spine18:[8,5],spine19:[12,6],spine20:[9,-3],spine21:[7,-4]},
    {spine11:[0,4],spine12:[0,5],spine13:[0,3],spine14:[0,6],spine15:[0,7],spine17:[0,10],spine18:[0,11],spine19:[2,14],spine20:[7,17]},
    {spine8:[0,9],spine9:[0,7],spine10:[0,5],spine14:[0,7],spine15:[0,5],spine19:[8,18],spine20:[12,20]},
    {spine15:[2,6],spine16:[3,6],spine17:[5,9],spine18:[6,12],spine19:[6,8],spine20:[-4,-6]},
    {spine18:[0,3],spine19:[0,2],spine20:[-3,0],spine21:[-7,0]}
  ]
  edits.forEach((e,i)=>Object.assign(l.poses[i].e,e))
}

function extend(l){
  Object.assign(l.words,{
    lowerPitch:['下半身を曲げる','前へ','後ろへ'],lowerSide:['左右に振る','右へ','左へ'],
    flukeRise:['尾を上下に振る','下へ','上へ'],flukeBend:['尾を横に振る','右へ','左へ'],
    finStream:['ひれを流す','前へ','後ろへ'],finFan:['ひれを広げる','閉じる','広げる'],
    uncoil:['とぐろを調整する','巻く','ほどく']
  })
  if(l.w.base==='snake')lamia(l)
  else mermaid(l)
}

Object.assign(exports, { extend })
}
__m['fusion-human-plan.js'] = exports => {
function extend(l) {
  const {points:p,moves,names,chains,mounts,handles,poses}=l
  const {span:s,girth:g,headScale:h,reach:r}=l.w
  p.chest=[0,.318*s,0]
  p.neck=[0,.588*s,-.013*g]
  p.head=[0,.738*s,.018*g]
  p.jaw=[0,p.head[1]+.025*h,p.head[2]+.015*h]
  Object.assign(names,{chest:'胸と背骨',neck:'首',head:'頭',jaw:'下あご'})
  moves.chest=[['chestBend','x',-27,35],['chestTurn','y',-44,44],['chestLean','z',-28,28]]
  moves.neck=[['neckBend','x',-32,32],['neckTurn','y',-45,45],['neckLean','z',-25,25]]
  moves.head=[['neckBend','x',-26,22],['neckTurn','y',-31,31],['neckLean','z',-17,17]]
  moves.jaw=[['jaw','x',0,18]]
  chains.push(['body','chest','neck','head','jaw'])
  mounts.head=['neck','head','head']
  handles.head='neck'
  const add=(a,x,y,z)=>[a[0]+x*r,a[1]+y*r,a[2]+z*r]
  for(const side of ['L','R']){
    const left=side==='L', sign=left?1:-1, label=left?'左の':'右の'
    const shoulder='shoulder'+side, elbow='elbow'+side, wrist='wrist'+side, fingers='fingers'+side
    p[shoulder]=[sign*.207*g,.531*s,0]
    p[elbow]=add(p[shoulder],sign*.123,-.274,-.022)
    p[wrist]=add(p[elbow],sign*.087,-.224,.105)
    p[fingers]=add(p[wrist],sign*.028,-.077,.026)
    names[shoulder]=label+'肩';names[elbow]=label+'肘'
    names[wrist]=label+'手首';names[fingers]=label+'指'
    const out=left?'z':'-z', twist=left?'y':'-y'
    moves[shoulder]=[['armFlex','-x',-42,145],['armSide',out,-28,128],['armTwist',twist,-72,72,.23]]
    moves[elbow]=[['elbow','-x',-23,112],['forearm',twist,-75,75,.14]]
    moves[wrist]=[['wristFlex','-x',-58,65],['ulnar',left?'-z':'z',-24,31]]
    moves[fingers]=[['grip','-x',-12,83]]
    chains.push(['body','chest',shoulder,elbow,wrist,fingers])
    mounts['arm'+side]=['chest',shoulder,'arm']
    handles[fingers]=shoulder
  }
  const addPose=(i,e,head,jaw)=>{
    Object.assign(poses[i].e,e)
    if(l.w.face==='human')Object.assign(poses[i].e,{head,jaw:[jaw]})
  }
  addPose(1,{chest:[14,17],neck:[-7,-9],shoulderL:[49,8,-21],elbowL:[8],wristL:[-26],fingersL:[-9],
    shoulderR:[-17,28,-10],elbowR:[75],fingersR:[71]},[3,-11],10)
  addPose(2,{chest:[24,-8],neck:[-19,12],shoulderL:[-34,30,15],elbowL:[-17],
    shoulderR:[106,14,-12],elbowR:[-18],wristR:[-13],fingersR:[-9]},[-13,5],0)
  addPose(3,{chest:[0,30,14],neck:[-6,26],shoulderL:[-20,57,-12],elbowL:[7],wristL:[-20],
    shoulderR:[32,50,4],elbowR:[22],wristR:[-21]},[-8,14,-5],0)
  addPose(4,{chest:[-8],neck:[-13,6],shoulderL:[43,42,14],elbowL:[40],wristL:[-18],
    shoulderR:[40,33,13],elbowR:[46],wristR:[-22]},[-9,-7],14)
  addPose(5,{chest:[6,-7,-5],neck:[10,13],shoulderL:[8,-20,-19],elbowL:[56],fingersL:[24],
    shoulderR:[9,-15,-14],elbowR:[34],fingersR:[27]},[9,7,9],0)
}

Object.assign(exports, { extend })
}
__m['fusion-wing-plan.js'] = exports => {
const { plan: bird } = __req('bird-plan.js')

const segments=['wing','wingElbow','wingWrist','wingTip']
function extend(l){
  const {frame,wings,span=1,girth=1,wingScale=1}=l.w
  if(wings==='none')return
  const human=frame==='human',trike=frame==='trike',bat=wings==='bat'
  const size=wingScale*(human ? .84 : trike ? 1.26 : 1.04)*(bat?.93:1)
  const width=(human ? .123 : trike ? .27 : .143)*girth
  const height=human ? .164*span : (trike ? .264 : .058)*Math.sqrt(girth)
  const depth=human?-.082*girth:(trike ? .335 : .298)*span
  const [x,y,z]=l.points.chest
  const base=bird({})
  const flare=human ? .47 : .36,sweep=human ? .33 : .185
  l.wingFit={size,flare,sweep}
  const edits=[
    null,
    {wing:[21,6,-7],wingElbow:[8,-6],wingWrist:[7,-4],wingTip:[4,-8]},
    bat ? {wing:[-30,9,-5],wingElbow:[-13,7,6],wingWrist:[5,4,2],wingTip:[-6,5]}
        : {wing:[-18,-12,-2],wingElbow:[-7,3,1],wingWrist:[7,3,2],wingTip:[-5,6]},
    bat ? {wing:[-20,17,-7],wingElbow:[22,-5,4],wingWrist:[26,-2,1],wingTip:[4,-13]}
        : {wing:[-10,-6,-9],wingElbow:[19,-7,1],wingWrist:[24,-8,1],wingTip:[6,-11]},
    bat ? {wing:[15,10,-10],wingElbow:[17,-16,2],wingWrist:[18,-13],wingTip:[4,-5]}
        : {wing:[17,14,-11],wingElbow:[13,-19,-1],wingWrist:[21,-23,1],wingTip:[8,-5]},
    bat ? {wing:[-10,35,-14],wingElbow:[57,12,21],wingWrist:[100,4,-9],wingTip:[24,-16]}
        : {wing:[9,14,-29],wingElbow:[61,-35,-47],wingWrist:[117,-32,28],wingTip:[14,-16]}
  ]
  for(const side of ['L','R']){
    const s=side==='L'?1:-1,root='wing'+side
    const chain=segments.map(k=>k+side)
    const socket=[x+s*width,y+height,z+depth]
    const spar=[[0,0,0],[.34,.38,-.29],[.726,.97,-.028],[1.473,.928,-.135]]
    for(const [i,id] of chain.entries()){
      l.points[id]=bat?socket.map((a,j)=>a+size*spar[i][j]*(j===0?s:1)):
        placeVane(l.wingFit,s,socket,base.points[root],base.points[id])
      l.names[id]=base.names[id]
      l.moves[id]=base.moves[id]
      for(const [key] of base.moves[id])l.words[key]=base.words[key]
    }
    l.chains.push(['body','chest',...chain])
    l.mounts[root]=['chest',root,'wing']
    l.handles['wingTip'+side]=root
    for(let i=1;i<edits.length;i++){
      const pose=i===3&&s<0?{wing:[9,4,-5],wingElbow:[-8,4],wingWrist:[6,7],wingTip:[-2,8]}:edits[i]
      for(const [name,angles] of Object.entries(pose))l.poses[i].e[name+side]=angles.slice()
    }
  }
  if(bat)l.words.quills=['翼の先を払う','前へ','後ろへ']
}

function placeVane({size,flare,sweep},side,to,from,v){
  const x=side*(v[0]-from[0]),y=v[1]-from[1],z=v[2]-from[2]
  const a=x*Math.cos(flare)-y*Math.sin(flare)
  return [to[0]+side*size*(a*Math.cos(sweep)+z*Math.sin(sweep)),
    to[1]+size*(x*Math.sin(flare)+y*Math.cos(flare)),
    to[2]+size*(z*Math.cos(sweep)-a*Math.sin(sweep))]
}

Object.assign(exports, { extend, placeVane })
}
__m['fusion-head-plan.js'] = exports => {
const heads = {
  bird:  {scale:1.34,y:-.049,z:.117,open:33,breadth:.143,neck:.115,drop:.116},
  wolf:  {scale:1,   y:-.048,z:.055,open:40,breadth:.158,neck:.129,drop:.146},
  snake: {scale:1,   y:-.046,z:.071,open:44,breadth:.193,neck:.117,drop:.159},
  wyrm:  {scale:1.19,y:-.046,z:.071,open:43,breadth:.215,neck:.118,drop:.159},
  fish:  {scale:.50, y:-.063,z:.158,open:38,breadth:.354,neck:.281,drop:.364},
  human: {scale:1.32,y: .025,z:.015,open:18,breadth:.176,neck:.064},
  deer:  {scale:1.41,y:-.006,z:.089,open:30,breadth:.183,neck:.071,drop:.184},
  bull:  {scale:1.52,y:-.009,z:.081,open:30,breadth:.309,neck:.089,drop:.207},
  mandrill:{scale:1.36,y:.009,z:.058,open:60,breadth:.115,neck:.081,drop:.122},
  baboon:  {scale:1.38,y:.012,z:.053,open:60,breadth:.119,neck:.081,drop:.109},
  gorilla: {scale:1.46,y:.009,z:.068,open:50,breadth:.124,neck:.095,drop:.129},
  mammoth: {scale:1.18,y:-.037,z:.067,open:25,breadth:.258,neck:.108,drop:.188},
  triceratops:{scale:.54,y:-.11,z:.12,open:35,breadth:.58,neck:.238,drop:.411}
}
const plus=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z]
function donor(w,s){
  if(!s)return w.face
  const selected=s==='L'?w.leftFace:w.rightFace
  if(Object.hasOwn(heads,selected))return selected
  return w.face==='human'?'snake':w.face
}
function sizeOf(w,face,s) {
  const upright=w.frame==='human',dino=w.frame==='trike'
  if(face==='human')return w.headScale*(upright?1:dino?1.83:heads.human.scale)*(s?.79:1)
  if(face==='triceratops'&&dino)return w.headScale*(s?.81:1)
  return heads[face].scale*w.headScale*(upright?.618:dino?1.48:1)*(s?.81:1)
}

function placeHead(l,s) {
  const {w,points:p}=l, upright=w.frame==='human',dino=w.frame==='trike'
  const face=donor(w,s), {y,z,open,breadth,neck,drop}=heads[face]
  const size=sizeOf(w,face,s)
  const mammal=['deer','bull','mandrill','baboon','gorilla','mammoth'].includes(face)
  const h=s?'skull'+s:'head',j=s?'bite'+s:'jaw'
  const side=s==='L'?1:s==='R'?-1:0
  const yaw=side*(face==='human'?.31:.38)
  if(s) {
    const n='nape'+s, prefix=side>0?'左の':'右の'
    const host=dino?.568:upright?.292:.403
    const central=heads[w.face].breadth*sizeOf(w,w.face,'')
    const wide=Math.max(host*Math.sqrt(w.girth),central+breadth*size+host*.145)
    const lift=upright?.114:dino?.22:.113
    const setback=upright?.071:dino?-.205:-.128
    p[n]=plus(p.chest,side*wide*.32,upright?.21*w.span:dino?.165:.123,upright?-.019:.35*w.span)
    p[h]=plus(p.head,side*wide,lift-(face==='human'?.06*size:0),setback)
    l.chains.push(['body','chest',n,h,j])
    l.names[n]=prefix+'追加の首';l.names[h]=prefix+'頭';l.names[j]=prefix+(face==='bird'?'下のくちばし':'下あご')
    l.moves[n]=[['neckBend','x',-27,26],['neckTurn',side>0?'y':'-y',-18,44],['neckLean',side>0?'z':'-z',-17,17]]
    l.moves[h]=[['neckBend','x',-31,34],['neckTurn',side>0?'y':'-y',-22,46],['neckLean',side>0?'z':'-z',-21,21]]
    l.mounts[n]=['chest',n,'neck'];l.handles[h]=n
    for(let i=1;i<6;i++){
      const e=l.poses[i].e
      e[n]=[[-9,8,-10,3,12][i-1],6+2*side]
      e[h]=[side*(i+3),i===3?side*18:10]
      e[j]=[i===1?open-4:i===4?open-10:4]
    }
  }else{
    if(face==='human'&&upright)return
    if(face==='human'&&l.beast) {
      l.beast.headScale=.081*size/(dino?.26:.14)
      p.head[1]+=.043*size
    }
    if(mammal&&l.beast){
      l.beast.headScale=neck*size/(dino?.26:.14)
    }
    if(face==='bird')l.names.jaw='下のくちばし'
    if(upright) {
      p.head[1]=Math.max(p.head[1],p.neck[1]+drop*size+(mammal?.052:.083)*w.span)
      p.head[2]+=face==='fish'?.024:.012
    }
    for(let i=1;i<6;i++){
      const e=l.poses[i].e
      if(upright)e.head=[-6,i===3?18:-5]
      e.jaw=[i===1?open-2:i===4?Math.round(open*.56):i===5?0:8]
    }
  }
  const origin=face==='human'?plus(p[h],Math.sin(yaw)*.073*size,.012*size,Math.cos(yaw)*.073*size):p[h]
  p[j]=plus(origin,Math.sin(yaw)*z*size,y*size,Math.cos(yaw)*z*size)
  l.moves[j]=[['jaw',s?[Math.cos(yaw),0,-Math.sin(yaw)]:'x',0,open]]
  l.faces.push({s,face,size,h,j,origin,yaw,mammal,hinge:[0,y*size,z*size],radius:neck*size})
}

Object.assign(exports, { placeHead })
}
__m['fusion-cross-plan.js'] = exports => {
const { extend: torso } = __req('fusion-human-plan.js')
const { controls, quadSolve } = __req('quad-rig.js')

const append=(l,id,p,label,d)=>{
  l.points[id]=p
  l.names[id]=label
  l.moves[id]=controls(id,d).map(m=>[m.key,m.axis.toArray(),m.lo,m.hi,m.weight])
}

function upright(l){
  torso(l)
  const {girth:g,reach:r,tailScale:t,base}=l.w
  const d=base==='saur', foot=d?.084:.063
  const floor=-.128*g-.865*r
  l.footY=foot
  l.pads=['toesL','toesR']
  l.crossFloor=floor
  for(const s of ['L','R']){
    const k=s==='L'?1:-1, side=s==='L'?'左の':'右の'
    const stance=k*(d?.192:.158)*Math.sqrt(g)
    const add=(key,name,v)=>append(l,key+s,v,side+name,d)
    add('hip','股関節',[k*.104*g,-.128*g,-.022*g])
    add('knee','膝',[stance*.92,floor+.512*r,.143*r])
    add('ankle','飛節',[stance,floor+.253*r,-.119*r])
    add('toes','足先',[stance,floor+foot,.012*r])
    l.chains.push(['body','hip'+s,'knee'+s,'ankle'+s,'toes'+s])
    l.handles['toes'+s]='hip'+s
    l.mounts['leg'+s]=['body','hip'+s,'leg']
  }
  append(l,'tail0',[0,-.063*g,-.105*g],'尾の根元',d)
  append(l,'tail1',[0,-.208*g,-.105*g-(d?.37:.275)*t],'尾の中ほど',d)
  append(l,'tail2',[0,-.345*g,-.105*g-(d?.746:.503)*t],'尾の先',d)
  l.tailTip=[0,-.302*g,-.105*g-(d?1.133:.767)*t]
  l.mounts.tail=['body','tail0','tail']
  l.handles.tail2='tail0'
  l.chains.push(['body','tail0','tail1','tail2'])
  const actions=[
    null,
    [[14,25,10],[-5,13,12],[7,14,-6]],
    [[31,33,7],[-26,6,8],[16,-9,3]],
    [[8,10,2],[11,16,8],[11,-18,-22]],
    [[7,19,12],[7,19,12],[19,9,-13]],
    [[31,58,26],[31,58,26],[-9,23,9]]
  ]
  for(let i=1;i<actions.length;i++){
    const e=l.poses[i].e
    for(const [index,s] of ['L','R'].entries()){
      const [a,b,c]=actions[i][index]
      e['hip'+s]=[a,0];e['knee'+s]=[b];e['ankle'+s]=[c];e['toes'+s]=[a-b+c]
    }
    const rig={...l,ids:l.pads,chains:l.chains.filter(c=>l.pads.includes(c.at(-1)))}
    const low=Math.min(...quadSolve(rig,{e}).dots.map(d=>d.at[1]-foot))
    const [lift,t1,t2]=actions[i][2]
    e.tail0=[lift,t1];e.tail1=[-4,t2];e.tail2=[-8,5]
    e.root=[0,Math.round((floor-low)*1000)/1000,0]
  }
}

function crawling(l,beast) {
  const w=l.w, d=w.frame==='trike', snake=w.base==='snake'
  l.w={...w,base:d?'saur':'paws'}
  beast(l)
  l.w=w
  const p=l.points, b=l.beast
  b.foreOnly=true
  l.pads=['fingersL','fingersR']
  const hind=/^(hip|knee|ankle|toes)[LR]$/
  for(const key of Object.keys(p))if(hind.test(key)){
    delete p[key];delete l.moves[key];delete l.names[key];delete l.handles[key]
  }
  delete l.mounts.legL;delete l.mounts.legR
  l.chains=l.chains.filter(path=>!path.includes('tail0')&&!path.some(id=>hind.test(id)))
  const t=w.tailScale,g=w.girth
  const unit=(d?1.32:1)*t
  const r=(d?.293:.173)*Math.sqrt(g)
  const [x,y,z]=p.tail0
  const line=['tail0','tail1','tail2']
  if(snake){
    const pts=[[0,.18,-.31],[.02,.54,-.604],[.149,.84,-.863],[.353,.98,-1.124],
      [.477,1,-1.46],[.397,1,-1.802],[.092,1,-1.971],[-.268,1,-2.062],[-.562,1,-2.259],[-.6,.98,-2.509],[-.455,.88,-2.718],[-.223,.78,-2.828]]
    const point=i=>{
      const [u,v,a]=pts[i]
      const radius=r*(1-.947*((i+1)/12)**1.55)
      return [x+u*unit,y*(1-v)+radius*v,z+a*unit]
    }
    p.tail1=point(0);p.tail2=point(1)
    for(let i=0;i<9;i++){
      const id='spine'+i
      p[id]=point(i+2);l.names[id]='蛇尾 '+(i+1)
      l.moves[id]=[['tailUp','x',-18,28],['tailSide','-y',-31,31]]
      line.push(id)
    }
    l.tailTip=point(11)
    l.handles.spine3='tail2';l.handles.spine8='spine4'
    l.mounts.coil=['tail2','spine0','tail']
  }else{
    p.tail1=[0,y-.09,z-.391*unit]
    p.tail2=[0,y-.13,z-.822*unit]
    p.caudal=[0,y-.059,z-1.161*unit]
    l.tailTip=[0,y-.026,z-1.339*unit]
    l.moves.caudal=[['tailUp','x',-27,27],['tailSide','-y',-34,34]]
    l.names.caudal='尾びれ';l.handles.caudal='tail1'
    l.mounts.caudal=['tail2','caudal','caudal']
    line.push('caudal')
  }
  l.tailLine=line
  b.ids=Object.keys(p)
  l.chains.push(['body',...line])
  for(let i=1;i<6;i++){
    const e=l.poses[i].e
    for(const key of Object.keys(e))if(hind.test(key))delete e[key]
    if(snake){
      e.tail0=[0,4-i];e.tail1=[0,i];e.tail2=[1,-2*i]
      for(let j=0;j<9;j++)e['spine'+j]=[j<6?0:i,Math.round(Math.sin(i+j*.6)*(j<5?5:12))]
    }else e.caudal=[i%2?8:-6,i%2?-17:24]
  }
}

function crossPlan(l,beast) {
  if(l.w.frame==='human')upright(l)
  else crawling(l,beast)
}

Object.assign(exports, { crossPlan })
}
__m['fusion-legs-plan.js'] = exports => {
const { controls } = __req('quad-rig.js')

function humanLegPlan(l) {
  const {w,points:p,poses}=l, upright=w.frame==='human', d=w.frame==='trike'
  const g=w.girth, r=w.reach, unit=Math.sqrt(r*g)*(d?1.37:upright?1:1.12)
  const ground=upright?-.106*g-.884*r:0
  l.humanLeg={unit,ground}
  if(upright) {
    l.pads=['toesL','toesR']
    l.footY=.032*unit
    if(w.fin&&w.fin!=='plain'){
      const len=w.tailScale
      p.tail0=[0,-.065*g,-.075*g]
      p.tail1=[0,-.29*r,-.32*len]
      p.tail2=[0,-.31*r,-.68*len]
      l.tailTip=[0,-.17*r,-.89*len]
      l.chains.push(['body','tail0','tail1','tail2'])
      for(const [i,key] of ['tail0','tail1','tail2'].entries()){
        l.names[key]=['尾の付け根','尾の中ほど','尾の先'][i]
        l.moves[key]=controls(key,false).map(m=>[m.key,m.axis.toArray(),m.lo,m.hi,m.weight])
      }
      l.handles.tail2='tail0';l.mounts.tail=['body','tail0','tail']
    }
  }else{
    l.beast.hindless=true
    l.pads=['fingersL','fingersR','toesL','toesR']
    l.hindFootY=.032*unit
  }
  for(const s of ['L','R']){
    const side=s==='L'?1:-1, prefix=side>0?'左の':'右の'
    const a='hip'+s,b='knee'+s,c='ankle'+s,f='toes'+s
    const x=side*(upright?.095:d?.27:.167)*g, z=p.body[2]
    p[a]=[x,upright?-.104*g:p.body[1]-.041*unit,z]
    p[c]=[x*1.26,ground+.077*unit,z-(upright?.025:.089)*unit]
    p[b]=[x*1.14,.48*p[a][1]+.52*p[c][1],z+(upright?.04:.109)*unit]
    p[f]=[x*1.26+side*.013*unit,ground+.032*unit,p[c][2]+.135*unit]
    l.names[a]=prefix+'股関節';l.names[b]=prefix+'膝';l.names[c]=prefix+'足首';l.names[f]=prefix+'足の指'
    const turn=side>0?'y':'-y', out=side>0?'z':'-z'
    l.moves[a]=[['legFlex','-x',-32,114],['legSide',out,-19,64],['legTwist',turn,-44,45,.21]]
    l.moves[b]=[['knee','x',-8,128]]
    l.moves[c]=[['ankle','x',-31,47],['eversion',out,-19,21,.29]]
    l.moves[f]=[['toes','-x',-26,58]]
    if(upright)l.chains.push(['body',a,b,c,f])
    l.handles[f]=a
    l.mounts['leg'+s]=['body',a,'leg']
    const swings=side>0?[[18,22,10],[57,53,5],[7,9,7],[25,27,3],[35,61,9]]:
                         [[9,19,12],[-21,35,14],[12,15,3],[-11,11,3],[35,61,9]]
    for(let i=1;i<6;i++){
      const e=poses[i].e, [hip,knee,abduct]=swings[i-1]
      e[a]=[hip,abduct];e[b]=[knee];e[c]=[Math.max(-29,hip-knee)]
      delete e[f]
    }
  }
}

Object.assign(exports, { humanLegPlan })
}
__m['fusion-talons-plan.js'] = exports => {
const { controls, quadSolve } = __req('quad-rig.js')

function talonPlan(l) {
  const {points:p,w,poses}=l,up=w.frame==='human',d=w.frame==='trike'
  const g=w.girth,r=w.reach,u=Math.sqrt(g)*(up?1:d?1.39:1.12)
  const ground=up?-.139*g-.895*r:0,sole=.059*u
  l.raptor={u,ground}
  l.words.clawCurl=['鉤爪を握る','開く','握る']
  if(up){
    l.pads=['toesL','toesR']
    l.footY=sole
    const t=w.tailScale
    p.tail0=[0,-.063*g,-.09*g]
    p.tail1=[0,-.142*g,-.09*g-.175*t]
    p.tail2=[0,-.165*g,-.09*g-.389*t]
    l.tailTip=[0,-.073*g,-.09*g-.626*t]
    l.chains.push(['body','tail0','tail1','tail2'])
    for(const [i,k] of ['tail0','tail1','tail2'].entries()){
      l.moves[k]=controls(k,false).map(m=>[m.key,m.axis.toArray(),m.lo,m.hi,m.weight])
      l.names[k]=['尾の付け根','尾の中ほど','尾羽の先'][i]
    }
    l.handles.tail2='tail0'
    l.mounts.tail=['body','tail0','tail']
  }else{
    l.beast.hindless=true
    l.pads=['fingersL','fingersR','toesL','toesR']
    l.hindFootY=sole
    l.chains=l.chains.filter(path=>!path.some(k=>/^hip[LR]$/.test(k)))
  }
  for(const s of ['L','R']){
    const k=s==='L'?1:-1,label=k>0?'左の':'右の'
    const [a,b,c,f,n]=['hip','knee','ankle','toes','talon'].map(j=>j+s)
    const z=p.body[2],x=k*(up?.104:d?.246:.15)*g,y=up?-.139*g:p.body[1]-.048*u
    const spread=k*(up?.177:d?.233:.181)*u,span=(y-ground)
    p[a]=[x,y,z]
    p[b]=[spread*.91,ground+.63*span,z+.159*span]
    p[c]=[spread,ground+.345*span,z-.126*span]
    p[f]=[spread,ground+sole,z+(up?.024:-.01)*span]
    p[n]=[spread+k*.006*u,ground+.044*u,p[f][2]+.093*u]
    l.names[a]=label+'股関節';l.names[b]=label+'膝';l.names[c]=label+'飛節'
    l.names[f]=label+'足先';l.names[n]=label+'鉤爪'
    for(const id of [a,b,c,f])l.moves[id]=controls(id,false).map(m=>[m.key,m.axis.toArray(),m.lo,m.hi,m.weight])
    l.moves[n]=[['clawCurl','x',-21,65]]
    l.chains.push(['body',a,b,c,f,n])
    l.mounts['leg'+s]=['body',a,'leg'];l.handles[f]=a
    const steps=k===1?[[15,26,12,0],[56,32,3,18],[7,13,4,0],[26,27,6,5],[28,55,22,0]]:
                       [[-5,13,8,0],[-24,12,23,27],[12,15,5,0],[-14,9,6,0],[28,55,22,0]]
    for(let i=1;i<6;i++){
      const e=poses[i].e
      const [hip,knee,hock,curl]=steps[i-1]
      e[a]=[hip,3];e[b]=[knee];e[c]=[hock];e[f]=[Math.round(hip-knee+hock-curl*.24)]
      e[n]=[curl]
    }
  }
  if(up)for(let i=1;i<6;i++){
    const {e}=poses[i]
    const rig={...l,ids:l.pads,chains:l.chains.filter(path=>path.some(id=>l.pads.includes(id)))}
    const low=Math.min(...quadSolve(rig,{e}).dots.map(dot=>dot.at[1]-sole))
    e.root=[0,Math.round((ground-low)*1000)/1000,0]
    e.tail0=[[9,18,8,11,-7][i-1],i===3?-20:0]
    e.tail1=[-5];e.tail2=[8]
  }
}

Object.assign(exports, { talonPlan })
}
__m['fusion-horse-plan.js'] = exports => {
const { controls, quadSolve } = __req('quad-rig.js')

const jointKeys=['hip','knee','ankle','toes']
const legKeys=(rear,s)=>jointKeys.map(k=>k+s+(rear?'':'~1'))
const rest={
  front:[[.142,.771,.026],[.127,.616,-.128],[.124,.357,-.040],[.125,.137,-.064]],
  hind:[[.142,.776,-1.073],[.137,.625,-.928],[.143,.377,-1.152],[.144,.143,-1.133]]
}
function horsePoint(h,x,y,z){
  return [h.width*x,h.floor+h.height*y,h.z+z*h.length]
}
function register(l,id,pt,name,model){
  l.points[id]=pt
  l.names[id]=name
  l.moves[id]=controls(model,false).map(m=>[m.key,m.axis.toArray(),m.lo,m.hi,m.weight])
}

function stride(l,h) {
  const steps=[null,[.08,-.04,-.07,.04],[.28,-.14,-.21,.19],[.04,-.05,.03,-.03],
    [-.14,.19,.12,-.16],[.12,.12,-.09,-.09]]
  const rig={...l,ids:l.pads.filter(k=>k.startsWith('toes')),chains:l.chains.filter(c=>c.at(-1).startsWith('toes'))}
  for(let i=1;i<6;i++){
    let e=l.poses[i].e
    for(const k of Object.keys(e))if(/^(hip|knee|ankle|toes)/.test(k))delete e[k]
    let index=0
    for(const rear of [false,true])for(const side of ['L','R']){
      const [a,b,c,id]=legKeys(rear,side), [x,y,z]=l.points[id]
      const f=steps[i][index++],lift=f>.15?.067:0
      e=quadSolve(rig,{e,drag:{id,to:[x,y+lift*h.height,z+f*h.length],limits:true}}).edit
      const pitch=e[a][0]+(rear?-1:1)*(e[b][0]-e[c][0])
      e[id]=[Math.max(-55,Math.min(75,Math.round(10*pitch)/10))]
    }
    Object.assign(e,{tail0:[i===2?24:6,6],tail1:[10,i===3?-23:6],tail2:[6,8]})
    l.poses[i].e=e
  }
}

function horsePlan(l) {
  const {w,points:p,beast:b}=l, human=!b, d=w.frame==='trike'
  if(b){
    b.foreOnly=true
    b.points={...p}
    l.chains=l.chains.filter(path=>!path.includes('tail0')&&!path[1].startsWith('hip'))
  }
  const height=human?1.16*w.reach:p.body[1]/.827
  const h=l.horse={
    height, width:(human?1.15:d?1.82:1.03)*w.girth,
    length:(human?1.15:d?1.36:1.025)*w.tailScale,
    floor:human?-height-.078*w.girth:0, z:p.body[2]-(human?0:d?.156:.117)
  }
  l.pads=human?[]:['fingersL','fingersR']
  l.hindFootY=.143*height
  l.foreHoofY=.137*height
  l.footY=l.hindFootY
  for(const rear of [false,true])for(const s of ['L','R']){
    const ids=legKeys(rear,s),sign=s==='L'?1:-1
    const label=(sign>0?'左':'右')+(rear?'後脚':'前脚')
    const names=rear?['股関節','膝','飛節','球節']:['肩','肘','手根','球節']
    const models=rear?jointKeys:['shoulder','elbow','wrist','fingers']
    for(const [i,id] of ids.entries()){
      const [x,y,z]=rest[rear?'hind':'front'][i]
      register(l,id,horsePoint(h,x*sign,y,z),'馬の'+label+'・'+names[i],models[i]+s)
    }
    l.chains.push(['body',...ids])
    l.mounts[(rear?'leg':'horseFore')+s]=['body',ids[0],'leg']
    l.handles[ids[3]]=ids[0]
    l.pads.push(ids[3])
  }
  const tail=[[0,.925,-1.21],[.024,.869,-1.462],[.031,.569,-1.56]]
  for(const [i,pt] of tail.entries()){
    const id='tail'+i
    register(l,id,horsePoint(h,...pt),['馬の尾の付け根','馬の尾の中ほど','馬の尾先'][i],id)
  }
  l.chains.push(['body','tail0','tail1','tail2'])
  l.handles.tail2='tail0'
  l.mounts.tail=['body','tail0','tail']
  l.tailTip=horsePoint(h,-.047,.216,-1.601)
  stride(l,h)
}

Object.assign(exports, { horsePlan, horsePoint })
}
__m['fusion-plan.js'] = exports => {
const { horsePlan } = __req('fusion-horse-plan.js')
const { planFore } = __req('fusion-fore-plan.js')
const { adjustFrame } = __req('fusion-spine.js')
const { quadLayout } = __req('quad-layout.js')
const { quadChains, controls } = __req('quad-rig.js')
const { quadPoses } = __req('quad-poses.js')
const { extend: torso } = __req('fusion-human-plan.js')
const { extend: lower } = __req('fusion-tail-plan.js')
const { extend: wing } = __req('fusion-wing-plan.js')
const { readFusion } = __req('fusion.js')

const { placeHead: head } = __req('fusion-head-plan.js')
const { crossPlan } = __req('fusion-cross-plan.js')
const { talonPlan } = __req('fusion-talons-plan.js')
const { humanLegPlan } = __req('fusion-legs-plan.js')

const plus=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z]
const label={body:'骨盤と全身',chest:'背骨と胸',neck:'首の付け根',head:'頭',jaw:'下あご',shoulder:'前脚の肩',elbow:'前脚の肘',wrist:'手根',fingers:'前足先',hip:'後脚の股関節',knee:'後脚の膝',ankle:'後脚の飛節',toes:'後ろ足先',tail0:'尾の根元',tail1:'尾の中ほど',tail2:'尾の先'}
function beast(l) {
  const {w}=l,d=w.frame==='trike',heavy=w.base==='saur'||(d&&['human','talons','horse'].includes(w.base))
  const cfg={...w,id:w.frame,leg:w.reach,neckScale:w.face==='bird'?1.13:1,ridge:w.wings==='none'?.86:.31}
  const b=quadLayout(cfg)
  b.heavy=heavy
  if(heavy!==d) {
    const alt=quadLayout({...cfg,id:heavy?'trike':'wolf'})
    b.footY=alt.footY
    for(const s of ['L','R'])for(const [key,parent] of [['wrist','shoulder'],['fingers','shoulder'],['ankle','hip'],['toes','hip'],['elbow','shoulder'],['knee','hip']]){
      const a=b.points[key+s],f=alt.points[key+s]
      a[0]=(s==='L'?1:-1)*Math.max(Math.abs(a[0]),(heavy?.258:.145)*Math.sqrt(w.girth))
      a[1]=f[1]; a[2]=b.points[parent+s][2]+f[2]-alt.points[parent+s][2]
    }
  }
  const p=b.points
  l.beast=b;l.points=p
  l.chains=quadChains.slice()
  for(const id of b.ids){
    l.names[id]=(id.endsWith('L')?'左の':id.endsWith('R')?'右の':'')+label[id.replace(/[LR]$/,'')]
    l.moves[id]=controls(id,d).map(m=>[m.key,m.axis.toArray(),m.lo,m.hi,m.weight])
  }
  l.handles={head:'neck',tail2:'tail0'}
  l.mounts={head:['neck','head','head'],tail:['body','tail0','tail']}
  for(const s of ['L','R']){
    l.handles['fingers'+s]='shoulder'+s;l.handles['toes'+s]='hip'+s
    l.mounts['fore'+s]=['chest','shoulder'+s,'leg']
    l.mounts['leg'+s]=['body','hip'+s,'leg']
  }
  const stock=quadPoses(d,cfg)
  l.poses=[0,4,2,5,1,3].map(i=>stock[i])
  l.poses[2].name='飛びかかる'
  l.poses[4].name='歩く'
  if(w.face==='bird') {
    p.head[1]+=.085
    if(w.wings!=='none')l.poses[1].name='翼を掲げる'
  }
}
function auxiliary(l,pair='') {
  const {w,points:p}=l,leg=w.limbs==='legs',human=w.frame==='human',d=w.frame==='trike'
  const four=w.limbs==='arms4',arms=w.limbs==='arms'||four
  const scale=human?.81:d?1.16:1
  if(arms)l.armSize=Math.sqrt(w.girth)*(d?1.32:human?.9:1.12)*(four?.89:1)
  for(const side of ['L','R']){
    const suffix=pair+side
    const k=side==='L'?1:-1,h='auxRoot'+suffix,b='auxBend'+suffix,t='auxTip'+suffix
    const root=leg?[k*(d?.33:.21)*w.girth,p.chest[1]-.11,-.045]:
      plus(p.chest,k*(human?.124:d?.282:.163)*w.girth,human?.008:.024,human?.008:.185*w.span)
    p[h]=root
    p[b]=leg?[root[0]*1.38,root[1]*.55,-.182]:plus(root,k*.321*scale,-.147*scale,.14*scale)
    p[t]=leg?[root[0]*1.46,.067,.045]:plus(p[b],k*.118*scale,.119*scale,.299*scale)
    if(leg&&human){
      const r=.88*w.reach
      p[h]=[k*.121*w.girth,.055*w.span,-.062]
      p[b]=plus(p[h],k*.216*r,-.228*r,-.121*r)
      p[t]=plus(p[b],k*.084*r,-.292*r,.131*r)
    }else if(four){
      const f=l.armSize
      if(human){
        p[h]=plus(p.chest,k*(pair?.121:.144)*w.girth,(pair?-.135:.051)*w.span,(pair?.022:.062)*w.girth)
      }else{
        p[h]=plus(p.chest,k*(d?.306:.171)*w.girth,pair?-.019:.025,(pair?-.109:.19)*w.span)
      }
      p[b]=pair?plus(p[h],k*.213*f,-.228*f,(human?.119:-.077)*f):plus(p[h],k*.293*f,-.076*f,.151*f)
      p[t]=pair?plus(p[b],k*.099*f,-.211*f,.172*f):plus(p[b],k*.185*f,-.031*f,.235*f)
    }else if(arms){
      const f=(d?1.36:human?.94:1.13)*Math.sqrt(w.girth)
      p[h]=plus(p.chest,k*(human?.135:d?.306:.171)*w.girth,human?.035:.059,human?-.031:.245*w.span)
      p[b]=plus(p[h],k*.255*f,-.165*f,.112*f)
      p[t]=plus(p[b],k*.147*f,-.136*f,.208*f)
    }
    const tier=human?(pair?'下':'上'):(pair?'後':'前')
    const prefix=(k>0?'左':'右')+(leg?'の中脚':'の追加腕')+(four?'（'+tier+'）':'')
    l.names[h]=prefix+'の付け根';l.names[b]=prefix+(leg?'の膝':'の肘');l.names[t]=prefix+(leg?'の足先':arms?'の手首':'の爪')
    l.moves[h]=[[leg?'legFlex':'armFlex','-x',-39,62],['armSide',k>0?'z':'-z',-19,44]]
    l.moves[b]=[[leg?'knee':'elbow',leg?'x':'-x',-26,64]]
    l.moves[t]=[['auxBend','x',-41,52]]
    l.words.auxBend=['先を曲げる','上へ','下へ']
    l.chains.push(['body','chest',h,b,t])
    l.handles[t]=h;l.mounts[h]=['chest',h,leg?'leg':'arm']
    for(let i=1;i<6;i++){
      const e=l.poses[i].e
      e[h]=leg?[(i===2?22:i===4?13:0)*k]:[i===1?34:i===5?-22:i*k*4,6]
      e[b]=[leg?i===2?14:0:i*6]
      e[t]=[leg?0:25-i*6]
      if(pair){
        e[h]=[[0,18,-12,7*k,21,-8][i],-3]
        e[b]=[8+4*i]
        e[t]=[i*4-16]
      }
    }
  }
}
function plan(raw){
  const w=readFusion(raw), human=w.frame==='human'
  const l={w,points:{body:[0,0,0]},chains:[],names:{body:'全身'},words:{},handles:{},mounts:{},faces:[],
    moves:{body:[['bodyPitch','x',-45,45],['bodyYaw','y',-180,180],['bodyRoll','z',-48,48]]},
    poses:['基本姿勢','身構える','突進','振り向く','呼び寄せる','休む'].map(name=>({name,e:{}}))}
  if(w.base==='horse'){
    if(human)torso(l)
    else beast(l)
    horsePlan(l)
  }else if(w.base==='human'||w.base==='talons'){
    if(human)torso(l)
    else beast(l)
    if(w.base==='talons')talonPlan(l)
    else humanLegPlan(l)
  }else if(human!==['snake','fish'].includes(w.base)){
    l.cross=true
    crossPlan(l,beast)
  }else if(human){torso(l);lower(l)}
  else beast(l)
  head(l,'')
  if(w.heads==='three'){head(l,'L');head(l,'R')}
  if(w.limbs!=='none')auxiliary(l)
  if(w.limbs==='arms4')auxiliary(l,'2')
  if(w.wings!=='none')wing(l)
  adjustFrame(l)
  planFore(l)
  return l
}

Object.assign(exports, { plan })
}
__m['fusion-spine.js'] = exports => {
function adjustFrame(l){
  const {w,points:p,beast}=l
  if(beast)Object.assign(beast,{clavicle:w.clavicle,back:w.back,ribs:w.ribs})
  if(w.clavicle!==1)for(const s of ['L','R']){
    const dx=p['shoulder'+s][0]*(w.clavicle-1)
    for(const key of ['shoulder','elbow','wrist','fingers']){
      const v=p[key+s]
      v[0]+=dx
      if(beast&&['wrist','fingers'].includes(key)){
        const min=(beast.heavy?.225:.115)*Math.sqrt(w.girth)
        v[0]=(s==='L'?1:-1)*Math.max(min,Math.abs(v[0]))
      }
    }
  }
  if(!w.back)return
  const joints=[]
  const limit=Math.min(10,Math.floor(36/w.back))
  for(let i=0;i<w.back;i++){
    const id='spine'+(30+i),f=(i+1)/(w.back+1)
    p[id]=p.body.map((v,k)=>v+(p.chest[k]-v)*f)
    l.names[id]='追加の背骨 '+(i+1)
    l.moves[id]=[['chestBend','x',-limit,limit],['chestTurn','y',-limit,limit],['chestLean','z',-limit,limit]]
    joints.push(id)
  }
  l.chains=l.chains.map(path=>path[1]==='chest'?['body',...joints,...path.slice(1)]:path)
  l.axial=['body',...joints,'chest']
}

function bindSpine(l,kit){
  if(!l.axial)return
  const ids=l.axial.map(id=>l.ids.indexOf(id)),last=ids.length-1
  const axis=l.beast?2:1,from=l.points.body[axis],length=l.points.chest[axis]-from
  for(const name of ['bones','skin','paint']){
    const {P,J,W}=kit[name]
    for(let i=0,j=0;i<P.length;i+=3,j+=4){
      const t=(P[i+axis]-from)/length
      if(t<=0||t>=1)continue
      let ok=true
      for(let k=j;k<j+4;k++)if(W[k]&&J[k]!==ids[0]&&J[k]!==ids[last]){ok=false;break}
      if(!ok)continue
      const q=t*last,b=Math.floor(q),weight=Math.round((q-b)*255)
      J[j]=ids[b];J[j+1]=ids[b+1]
      W[j]=255-weight;W[j+1]=weight;W[j+2]=W[j+3]=0
    }
  }
}

Object.assign(exports, { adjustFrame, bindSpine })
}
__m['fusion-fore-plan.js'] = exports => {
const { plan: fish } = __req('fish-plan.js')
const { plan: eagle } = __req('bird-plan.js')
const { placeVane } = __req('fusion-wing-plan.js')

const leg=['shoulder','elbow','wrist','fingers']
const wing=['wing','wingElbow','wingWrist','wingTip']

function planFore(l){
  const {w,beast:b,points:p}=l
  if(!b||!['fins','feathers','none'].includes(w.fore))return
  b.omitFront=w.fore
  b.points={...b.points}
  l.pads=(l.pads??['toesL','toesR']).filter(id=>!id.startsWith('fingers'))
  const fins=w.fore==='fins', d=b.dino, twin=w.wings!=='none'
  if(fins&&!d&&w.face==='fish'){
    const dy=p.chest[1]-.033-p.head[1]
    p.head[1]+=dy
    p.jaw[1]+=dy
    p.neck[1]=p.chest[1]-.023
    b.headScale*=1.13
  }
  const size=w.reach*(d?1.33:1)*(fins?.86:twin?.78:1)
  const donor=fins?fish({}):w.fore==='feathers'?eagle({}):null
  if(donor){
    l.foreFit={size,flare:twin?-.16:.15,sweep:twin?.12:.23}
    for(const [key,value] of Object.entries(donor.words))l.words[key]??=value
    if(!fins)l.words.foreQuills=donor.words.quills
  }
  for(const side of ['L','R']){
    const root='shoulder'+side
    const path=l.chains.find(chain=>chain.includes(root))
    const trunk=path.slice(0,path.indexOf(root))
    l.chains=l.chains.filter(chain=>chain!==path)
    delete l.mounts['fore'+side]
    delete l.handles['fingers'+side]
    const a=p[root],s=side==='L'?1:-1
    for(const part of leg){
      const id=part+side
      delete p[id];delete l.names[id];delete l.moves[id]
      for(const pose of l.poses)delete pose.e[id]
    }
    if(!donor)continue
    const socket=[a[0]*.92,a[1]+(fins?.015:.055),a[2]-.076*w.span]
    const chain=(fins?['pecFin','pecTip']:leg).map(k=>k+side)
    l.chains.push([...trunk,...chain])
    l.handles[chain.at(-1)]=chain[0]
    l.mounts['fore'+side]=['chest',chain[0],fins?'fin':'wing']
    for(const [i,id] of chain.entries()){
      const src=fins?id:wing[i]+side
      if(fins){
        p[id]=i?[socket[0]+s*.41*size,socket[1]-.115*size,socket[2]-.322*size]:socket
      }else p[id]=placeVane(l.foreFit,s,socket,donor.points['wing'+side],donor.points[src])
      l.names[id]=donor.names[src].replace('の翼','の前翼')
      l.moves[id]=donor.moves[src].map(([key,...axes])=>[key==='quills'?'foreQuills':key,...axes])
      for(let n=1;n<6;n++){
        const angles=donor.poses[n].e[src]
        if(angles)l.poses[n].e[id]=angles.slice()
      }
    }
  }
}

Object.assign(exports, { planFore })
}
__m['fauna.js'] = exports => {
const { isFusion, knobs, readFusion } = __req('fusion.js')
const { plan: fusion } = __req('fusion-plan.js')
const { isQuad } = __req('quad-layout.js')
const { plan: bird } = __req('bird-plan.js')
const { plan: snake } = __req('snake-plan.js')
const { plan: fish } = __req('fish-plan.js')

const types = {
  bird:{plan:bird, title:'鳥型',name:'ワシ',seed:74291,c:'stone',t:'fur',
    knobs:{span:'翼の長さ',girth:'胸の厚み',headScale:'頭の大きさ',tailScale:'尾羽の長さ',leg:'脚の長さ',beak:'くちばし'},
    hint:'翼の左右を別々に動かせます。大きな点を引くと、付け根から連動します。', action:'翼をつかんで動かす'},
  snake:{plan:snake,title:'蛇型',name:'コブラ',seed:37452,c:'moss',
    knobs:{span:'胴の長さ',girth:'胴の太さ',headScale:'頭の大きさ',tailScale:'尾の長さ',hood:'首の広がり',fang:'牙の長さ'},
    hint:'頭や胴の大きな点を引くと、背骨が連動して曲がります。上からも見てみましょう。',action:'胴をつかんで曲げる'},
  fish:{plan:fish,title:'魚型',name:'サメ',seed:86991,c:'deep',t:'smooth',
    knobs:{span:'胴の長さ',girth:'体の厚み',headScale:'頭の大きさ',tailScale:'尾びれ',fin:'胸びれ',crest:'背びれ'},
    hint:'大きな点を引いて尾や胸びれを動かせます。下あごや背びれも個別に調整できます。',action:'ひれと尾を動かす'}
}
const isSpecies = w=>Object.hasOwn(types,w?.id)
const isAnimal = w=>isQuad(w)||isSpecies(w)
function dimensions(w) {
  if(isFusion(w))return readFusion(w)
  const out={}
  for (const k of Object.keys(types[w.id].knobs))
    out[k]=Number.isFinite(w[k])?Math.max(.75,Math.min(1.25,w[k])):1
  return out
}
const animals=Object.fromEntries(Object.entries(types).map(([id,{seed,c,t}])=>
  [id,{r:{},w:{id,seed,generation:0,ridge:1,...dimensions({id})},c,...(t?{t}:{}),k:'hide'}]))
types.fusion={plan:fusion,title:'キメラ',knobs,hint:'大きな点を引くと、付け根から連動します。重なる点は関節の一覧からも選べます。',action:'合体した体を動かす'}
let recent, latest
const defaults=new Map()
function reference(id,w){
  if(id==='fusion'){
    if(w!==recent){recent=w;latest=fusion(w)}
    return latest
  }
  if(!defaults.has(id))defaults.set(id,types[id].plan(animals[id].w))
  return defaults.get(id)
}
function variations(w){
  return [...Object.values(types[w.id].knobs), '細身','重厚','混合']
}
function variant(parent,slot,nonce){
  const s=structuredClone(parent),w=s.w
  w.seed=1+((Math.imul(nonce,1664525)+Math.imul(slot+1,1013904223))>>>0)%2147483646
  w.generation=Math.min(Number.MAX_SAFE_INTEGER,1+(w.generation||0))
  let seed=w.seed
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  Object.keys(types[w.id].knobs).forEach((k,i)=>{
    const z=slot===i ? 1.21+.04*rand() : i===1 && slot===6 ? .75 : i===1 && slot===7 ? 1.25 :
      slot===8 ? .75+.5*rand() : w[k]+.32*(rand()-.5)
    w[k]=Math.max(.75,Math.min(1.25,Math.round(z*100)/100))
  })
  return s
}

Object.assign(exports, { animals, dimensions, isAnimal, isSpecies, reference, types, variant, variations })
}
__m['quad-controls.js'] = exports => {
const { isFusion, stations } = __req('fusion.js')
const { animals, types, isSpecies, isAnimal, dimensions } = __req('fauna.js')
const { QUADS, quadLabels, quadRanges, quadTraits, isQuad, natural, natureTypes, natureRanges, hasRelief } = __req('quad-layout.js')
const { quadPoses, quadPoseNames } = __req('quad-poses.js')
const { W } = __req('words.js')

function fourControls({$,el,press,get,change,begin,commit,ask,show,select,pose}) {
  const shapes = $('quadForms'), pick=$('quadPoses')
  const forms=Object.keys({...QUADS,...animals})
  for(const id of forms) {
    const button=el('button',{type:'button',onclick:()=>select(id)},el('b',{textContent:W.races[id]}),
      el('small',{textContent:types[id]?.name??(id==='wolf'?'オオカミ':'トリケラトプス')}))
    button.dataset.quad=id; shapes.append(button)
  }
  const toHuman=$('showHumans')
  toHuman.onclick=()=>{
    $('species').hidden=!$('species').hidden
    toHuman.setAttribute('aria-expanded',!$('species').hidden)
  }
  $('goJoints').onclick=()=>pose()
  $('quadReset').onclick=()=>change(()=>{
    const s=get()
    if(isFusion(s.w)){
      if(!s.w.locks.includes('frame')){delete s.w.back;delete s.w.ribs;trimBack(s)}
      for(const [key,part] of Object.entries(stations)){
        if(!s.w.locks.includes(key))for(const k of part.knobs)s.w[k]=1
      }
      fitPose()
      return
    }
    s.w=isSpecies(s.w)?{...structuredClone(animals[s.w.id].w),...natural(s.w)}:{...structuredClone(QUADS[s.w.id].w),...natural(s.w)}; fitPose()
  })
  const items=$('quadNature')
  for (const [key,label] of Object.entries(natureTypes)) {
    const b=el('button',{type:'button',textContent:label,onclick:()=>change(()=>{
      const s=get(),w=s.w
      if(w.locks?.includes('skin'))return
      s.k='hide'
      if(key==='none') {delete w.nature;delete w.density;delete w.growth}
      else {
        const coat=natural({...w,nature:key})
        delete w.density;delete w.growth
        Object.assign(w,coat)
      }
    })})
    b.dataset.nature=key; (['none','rock','crystal','roots'].includes(key)?items:$('otherCoats')).append(b)
  }
  function trimBack(s){
    for(let i=s.w.back||0;i<6;i++)if(s.e)delete s.e['spine'+(30+i)]
  }
  const boneSliders=['back','ribs'].map(key=>{
    const input=$('shape-'+key),out=input.nextElementSibling
    const update=()=>{out.textContent='＋'+input.value+(key==='back'?'個':'対');input.setAttribute('aria-valuetext',out.textContent)}
    input.oninput=()=>{
      const s=get()
      if(!isFusion(s.w)||s.w.locks.includes('frame'))return
      begin()
      if(+input.value)s.w[key]=+input.value
      else delete s.w[key]
      update();ask(true)
    }
    input.onchange=()=>{trimBack(get());commit();show();ask(false)}
    return w=>{input.disabled=w.locks.includes('frame');input.value=w[key]||0;update()}
  })
  const inputs=[]
  function createSliders(kind){
    inputs.length=0
    $('quadSliders').replaceChildren()
    $('natureKnobs').replaceChildren()
    const names={...(kind?.knobs??quadLabels),density:'密度',growth:'大きさ'}
    const ranges={...(kind?Object.fromEntries(Object.keys(kind.knobs).map(k=>[k,[.75,1.25]])):quadRanges),...natureRanges}
    for(const [key,[lo,hi]] of Object.entries(ranges)){
      const id='shape-'+key
      const input=el('input',{id,type:'range',min:Math.round(lo*100),max:Math.round(hi*100),step:1})
      const out=el('output');out.setAttribute('for',id)
      const update=()=>{ out.textContent=input.value+'%';input.setAttribute('aria-valuetext',out.textContent) }
      input.oninput=()=>{
        const s=get()
        if(!isAnimal(s.w))return
        begin();s.w[key]=+input.value/100;update();ask(true)
      }
      input.onchange=()=>{fitPose();commit();show();ask(false)}
      $(key in natureRanges?'natureKnobs':'quadSliders').append(el('div',{},el('label',{htmlFor:id,textContent:names[key]}),input,out))
      inputs.push(v=>{
        if(isFusion(v)){
          if(key==='wingScale')input.parentElement.hidden=v.wings==='none'
          if(key==='tailScale')input.parentElement.hidden=v.frame==='human'&&v.base==='human'&&!v.fin
          if(key==='reach')input.previousElementSibling.textContent=v.frame==='human'?['fish','snake'].includes(v.base)?'腕の長さ':'手足の長さ':v.fore==='fins'?'脚・胸びれ':v.fore==='feathers'?'脚・前翼':'脚の長さ'
        }
        if(key==='ridge')input.parentElement.hidden=!!v.nature; if(!(key in v))return; input.value=Math.round(v[key]*100);update()})
    }
  }
  let poseKey='', options
  const poses=w=>{
    const key=JSON.stringify([w.id,isSpecies(w)?dimensions(w):quadTraits(w)])
    if(key!==poseKey) {options=isSpecies(w)?types[w.id].plan(w).poses:quadPoses(w.id==='trike',w);poseKey=key}
    return options
  }
  const buttons=quadPoseNames.map((name,i)=>{
    const b=el('button',{type:'button',textContent:name,onclick:()=>change(()=>{
      const s=get(), entry=poses(s.w)[i]
      if(i)s.e=structuredClone(entry.e);else delete s.e
      s.p='pose/stand'
    })})
    b.dataset.quadPose=i;return b
  })
  function fitPose() {
    const i=buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')
    const s=get()
    if(i>0&&isAnimal(s.w))s.e=structuredClone(poses(s.w)[i].e)
  }
  pick.replaceChildren(...buttons)
  let current
  return ()=>{
    const s=get(),id=s.w?.id,quad=isAnimal(s.w),kind=types[id]
    for(const b of shapes.children) press(b,b.dataset.quad===id)
    if(current!==id) {
      $('species').hidden=quad;toHuman.setAttribute('aria-expanded',false)
      if(quad) {
        createSliders(kind)
        $('animalBodyTitle').textContent=(kind?.title??'四足')+'の体形'
        $('animalPoseTitle').textContent=(kind?.title??'四足')+'のポーズ'
        $('animalHint').textContent=kind?.hint??'前脚と後脚を別々に動かせます。横から見ると肘と膝の曲がり方が分かります。'
        $('goJoints').textContent=kind?.action??'足先をつかんで動かす'
      }
      current=id
    }
    for(const k of ['quadPanel','quadPick','showHumans']) $(k).hidden=!quad
    for(const k of ['sex','support','humanBody','humanPick','how']) $(k).hidden=quad||k==='how'&&!$('detail').hidden
    $('quadCoat').hidden=!quad
    $('extraBones').hidden=!isFusion(s.w)
    if(isFusion(s.w))boneSliders.forEach(f=>f(s.w))
    if(!quad)return
    const v=kind?{...dimensions(s.w),...natural(s.w)}:{...quadTraits(s.w), ...natural(s.w)}
    $('natureKnobs').hidden=!hasRelief(v.nature)
    $('coatMore').hidden=!kind
    for(const b of $('quadCoat').querySelectorAll('[data-nature]'))press(b,b.dataset.nature===(v.nature||'none'))
    const extra=$('otherCoats').querySelector('[aria-pressed=true]')
    $('extraFinish').textContent=extra?'その他の素材　'+extra.textContent:'その他の素材'
    inputs.forEach(f=>f(v))
    const changed=isFusion(s.w)?Object.keys(kind.knobs).some(k=>v[k]!==1):Object.keys(kind?.knobs??quadRanges).some(k=>v[k]!== (animals[id]??QUADS[id]).w[k])
    $('quadReset').disabled=!changed
    const now=JSON.stringify(s.e??{})
    if(pick.dataset.state!==now || pick.dataset.shape!==JSON.stringify(v) || pick.dataset.id!==id) {
      pick.dataset.state=now;pick.dataset.shape=JSON.stringify(v);pick.dataset.id=id
      const options=poses(s.w)
      buttons.forEach((b,i)=>{
        b.textContent=options[i].name
        press(b,i===0?now==='{}':JSON.stringify(options[i].e)===now)
      })
    }
  }
}

Object.assign(exports, { fourControls })
}
__m['fusion-controls.js'] = exports => {
const { natureTypes } = __req('quad-layout.js')
const { isFusion, slots: stations, valueAt, options, exchange, retainPose, readFusion, presetFusion, locks, mutationModes, unlocked, breedId } = __req('fusion.js')

function fusionControls({$,el,press,get,set,change,announce}) {
  const box=$('assembly'),fields=$('partChoices'),drawers=$('moreForms'),original=$('baseForms')
  const toggle=(b,wrap,open)=>{wrap.hidden=!open;b.setAttribute('aria-expanded',String(open))}
  const more=$('moreChimeras')
  if (matchMedia('(min-width:1050px) and (min-height:700px)').matches) toggle(more,drawers,true)
  more.onclick=()=>toggle(more,drawers,drawers.hidden)
  const other=$('otherForms')
  other.onclick=()=>toggle(other,original,original.hidden)
  for(const b of document.querySelectorAll('[data-fusion]')){
    const id=b.dataset.fusion
    b.onclick=()=>change(()=>{
      const current=get()
      set({x:current.x,s:current.s,o:1,p:'pose/stand',...presetFusion(id)})
      if(isFusion(current.w)&&current.w.locks.length)announce('原型を選び直したので、固定を解除しました。')
      toggle(other,original,false)
    })
  }
  const fixed=(k)=>el('button',{type:'button',className:'pin',onclick:()=>change(()=>{
    const w=get().w
    w.locks=w.locks.includes(k)?w.locks.filter(x=>x!==k):[...w.locks,k]
    get().w=readFusion(w)
  })})
  const controls=[]
  for(const [key,label] of Object.entries(locks)){
    const pin=fixed(key)
    pin.dataset.lock=key
    const row=el('div',{className:'choosePart'})
    const name='pick-'+key
    const input=key==='skin'?el('button',{type:'button',id:name,onclick:()=>{
      $('t-coat').click()
      $('t-coat').focus({preventScroll:true})
    }}):el('select',{id:name,onchange:ev=>{
      const current=get(),w=exchange(current.w,key,ev.target.value)
      if(!w)return
      change(()=>set(retainPose(current,w)))
      announce('')
      if(key==='heads'&&valueAt(w,key)==='three')announce('左右の頭を別々に選べます。')
    }})
    input.dataset.slot=key
    row.append(el('label',{htmlFor:name,textContent:label}),input,pin)
    fields.append(row)
    controls.push((s,words)=>{
      const w=s.w,locked=w.locks.includes(key)
      press(pin,locked)
      pin.textContent=locked?'固定中':'固定'
      pin.title=locked?'固定を解除':'この部位を残して混ぜる'
      pin.setAttribute('aria-label',label+(locked?'の固定を解除':'を固定'))
      if(key==='skin'){
        input.textContent=words.hides[s.c]+'・'+(natureTypes[w.nature]??words.surfaces[s.t??'scales'])
        input.disabled=locked
        return
      }
      const choices=options(w,key)
      if(key==='face')row.firstChild.textContent=w.heads==='three'?'中央の頭':'頭'
      if(input.dataset.choices!==choices.join()){
        input.dataset.choices=choices.join()
        input.replaceChildren(...choices.map(v=>el('option',{value:v,textContent:stations[key].choices[v]})))
      }
      row.hidden=!choices.length;input.value=valueAt(w,key)
      input.disabled=locked
      for(const op of input.options)op.disabled=!locked&&op.value!==valueAt(w,key)&&!exchange(w,key,op.value)
      for(const k of stations[key].knobs){
        const slider=$('shape-'+k)
        if(slider)slider.disabled=locked
      }
    })
  }
  const faceRow=$('pick-face').parentElement
  faceRow.after($('pick-leftFace').parentElement,$('pick-rightFace').parentElement)
  faceRow.before($('pick-heads').parentElement)
  $('releasePins').onclick=()=>change(()=>{get().w={...get().w,locks:[]}})
  const mode=$('mutationMode')
  mode.replaceChildren(...Object.entries(mutationModes).map(([value,textContent])=>el('option',{value,textContent})))
  mode.onchange=()=>change(()=>{get().w={...get().w,mode:mode.value}})
  const hints={
    all:'頭・胴・下半身・翼・尾の先・腕や脚・外皮を混ぜます。',
    size:'同じ部位を保って長さや太さを変えます。',
    parts:'頭、胴体、下半身、翼の組み合わせを変えます。',
    bones:'頭の数、追加の腕や脚、翼の組み合わせを変えます。',
    skin:'姿勢と形を保って外皮の色や質感を変えます。'
  }
  let prior=false
  return words=>{
    const s=get(),w=s.w,on=isFusion(w)
    if(on!==prior)toggle(other,original,!on)
    prior=on
    other.hidden=box.hidden=$('mutationNote').hidden=$('mutationTools').hidden=!on
    $('mutate').querySelector('small').textContent=on?'最大9体':'× 9'
    for(const b of document.querySelectorAll('[data-fusion]'))press(b,on&&b.dataset.fusion===breedId(w))
    const skinLocked=on&&w.locks.includes('skin')
    for(const node of $('quadCoat').querySelectorAll('button,input'))node.disabled=skinLocked
    for(const id of ['surface','hides'])for(const button of $(id).children)button.disabled=skinLocked
    $('unlockCoat').hidden=!skinLocked
    $('coatHint').textContent=skinLocked?'「色と外皮」を固定中です。':'頭から翼、手足、尾の先まで一緒に変わります。'
    $('mixAll').disabled=on&&!unlocked(w,'all').ready
    $('mixLabel').textContent=on&&w.locks.length?'固定以外を混ぜる':'全部混ぜる'
    if(!on){
      $('t-parts').classList.remove('pinned')
      $('t-parts').removeAttribute('aria-label')
      $('surprise').disabled=false
      return
    }
    controls.forEach(f=>f(s,words))
    const count=w.locks.length
    $('mixPinned').hidden=$('releasePins').hidden=!count
    $('mixPinned').disabled=$('mixAll').disabled
    $('partHeading').textContent=count?count+'か所固定':'部位の交換'
    $('releasePins').textContent='全解除'
    $('releasePins').setAttribute('aria-label','部位の固定をすべて解除')
    $('t-parts').classList.toggle('pinned',!!count)
    $('t-parts').setAttribute('aria-label',count?'部位、'+count+'か所を固定中':'部位')
    const extra=!w.locks.includes('frame')&&(w.back||w.ribs)
    $('quadReset').disabled=!extra&&Object.entries(stations).every(([k,v])=>w.locks.includes(k)||v.knobs.every(d=>w[d]===1))
    mode.value=w.mode
    const ready=unlocked(w).ready
    $('mutationNote').textContent=ready?hints[w.mode]+' 固定した部位はそのままです。':'変更できる部位がありません。固定を外すか変異の種類を変えてください。'
    $('mutationNote').classList.toggle('warning',!ready)
    $('surprise').disabled=!ready
    $('mutate').disabled=!ready
  }
}

Object.assign(exports, { fusionControls })
}
__m['accents.js'] = exports => {
const { exchange, isFusion, options, readFusion, retainPose, slots, valueAt } = __req('fusion.js')
const { natureTypes } = __req('quad-layout.js')

function accentChoices(s, nonce) {
  const w = s.w
  if (!isFusion(w)) return []

  let seed = Math.imul(nonce ^ w.seed, 0x9e3779b1) >>> 0
  function shuffled(list) {
    for (let i = list.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const j = Math.floor(seed / 4294967296 * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }

  function swaps(key, prefix = '') {
    const group = []
    for (const value of options(w, key)) {
      if (value === 'none' || value === 'plain' || value === valueAt(w, key)) continue
      const next = exchange(w, key, value)
      if (next) group.push({w:next, label:prefix + slots[key].choices[value]})
    }
    return group
  }

  function heads() {
    if (w.heads === 'three') {
      return [...swaps('leftFace', '左に'), ...swaps('rightFace', '右に')]
    }
    const three = exchange(w, 'heads', 'three')
    if (!three) return []
    return options(w, 'face').map(face => ({
      w:readFusion({...three, leftFace:face, rightFace:face}),
      label:face === w.face ? '同じ頭で三つ首' : '左右に' + slots.face.choices[face]
    }))
  }

  const coats = w.locks.includes('skin') ? [] : Object.entries(natureTypes)
    .filter(([key]) => key !== 'none' && key !== w.nature)
    .map(([nature, name]) => ({w:readFusion({...w, nature}), label:'全身を' + name + 'に', reveal:true}))

  const groups = [swaps('wings'), swaps('fin'), swaps('limbs'), heads(), coats].map(shuffled)
  const results = []
  for (let i = 0; groups.some(group => group.length > i); i++) {
    for (const group of groups) {
      if (!group[i]) continue
      const {w:next, label, reveal} = group[i]
      const child = retainPose(s, next)
      if (reveal) child.k = 'hide'
      results.push({s:child, label})
      if (results.length === 9) return results
    }
    shuffled(groups)
  }
  return results
}

Object.assign(exports, { accentChoices })
}
__m['pairing.js'] = exports => {
const { adaptable, uppers, front, slots, exchange, readFusion, retainPose, valueAt } = __req('fusion.js')


const bodies={
  human:['人','human'],paws:['四足獣','wolf'],saur:['四足恐竜','trike'],
  horse:['馬の四脚','human'],talons:['鳥の脚','wolf'],snake:['蛇の胴','wolf'],fish:['魚の尾','wolf']
}
function pairChange(s,mode,key,value){
  const parent=adaptable(s)
  let w=parent.w
  if(!Object.hasOwn(slots[key].choices,value))return
  const changes={[key]:value}
  if(mode==='upper'&&key==='face')changes.frame=uppers[value]
  if(mode==='head'&&key==='base')changes.frame=bodies[value][1]
  for(const [k,v] of Object.entries(changes)){
    if(valueAt(w,k)===v)continue
    w=exchange(w,k,v)
    if(!w)return
  }
  if((mode==='upper'&&key==='face'||mode==='head'&&key==='base')&&w.frame!=='human'){
    const fore=front[value]??'legs'
    if(fore!==valueAt(w,'fore')){
      w=exchange(w,'fore',fore)
      if(!w)return
    }
  }
  return retainPose(parent,w)
}
const frameWord={wolf:'獣',trike:'恐竜',human:'人'}
function pairText(w,mode,key){
  const {face,base,frame}=w
  const head=slots.face.choices[face],legs=slots.base.choices[base]
  if(key==='face')return mode==='upper'&&uppers[face]!==frame?head+'・'+frameWord[frame]+'胴':head
  if(mode==='upper')return legs
  return bodies[base][1]===frame?bodies[base][0]:frameWord[frame]+'胴・'+legs
}

function inheritPart(s,mode,key,donor){
  const parent=adaptable(s),w=parent.w,other=adaptable(donor),d=other.w
  const head=key==='face',trunk=head===(mode==='upper')
  const raw={...w}
  const fixed=k=>w.locks.includes(k)
  if(fixed(key))return
  if(head){
    raw.face=d.face;raw.headScale=d.headScale
    if(!fixed('heads')&&!fixed('leftFace')&&!fixed('rightFace')){
      raw.heads=d.heads;raw.leftFace=d.leftFace;raw.rightFace=d.rightFace
    }else if(w.heads==='three'){
      raw.leftFace=valueAt(w,'leftFace');raw.rightFace=valueAt(w,'rightFace')
    }
  }else{
    raw.base=d.base;raw.reach=d.reach;raw.tailScale=d.tailScale
    if(!fixed('fin'))raw.fin=d.fin
  }
  if(trunk){
    if(!fixed('frame'))for(const k of ['frame','clavicle','girth','span','back','ribs'])raw[k]=d[k]
    if(!fixed('fore'))raw.fore=d.fore
    if(!fixed('limbs'))raw.limbs=d.limbs
    if(!fixed('wings')){raw.wings=d.wings;raw.wingScale=d.wingScale}
    if(!fixed('skin'))for(const k of ['nature','growth','density','enamel'])raw[k]=d[k]
  }
  const next=readFusion(raw)
  if(w.locks.some(k=>!next.locks.includes(k)||valueAt(w,k)!==valueAt(next,k)))return
  const result=retainPose(parent,next)
  if(trunk&&!fixed('skin')){
    result.c=other.c
    if(other.t)result.t=other.t
    else delete result.t
  }
  return result
}

Object.assign(exports, { adaptable, bodies, frameWord, inheritPart, pairChange, pairText, uppers })
}
__m['pair-controls.js'] = exports => {
const { isFusion, slots, valueAt, breeds, presetFusion, front } = __req('fusion.js')

const { SPECIES } = __req('lineage.js')
const { QUADS } = __req('quad-layout.js')
const { animals } = __req('fauna.js')
const { W } = __req('words.js')
const { inheritPart, adaptable, pairChange, pairText, uppers, bodies, frameWord } = __req('pairing.js')

const details = {
  frame:{wolf:'獣の胴',trike:'恐竜の胴',human:'人の胴'},
  wings:{none:'翼',bird:'羽の翼',bat:'竜の翼'},
  fin:{plain:'尾の先',fish:'尾びれ',bird:'尾羽',sting:'毒針'},
  limbs:{none:'腕・脚',arms:'腕＋2本',arms4:'腕＋4本',claws:'鉤爪',legs:'獣脚'},
  heads:{one:'頭の数',three:'三つ首'}
}
const defaults = { wings:'none', fin:'plain', limbs:'none', heads:'one' }
const titles = {face:'頭',base:'下半身',frame:'胴体',wings:'翼',fin:'尾の先',limbs:'追加の肢',heads:'頭の数'}

function pairControls({$,el,press,get,set,change,announce,art}) {
  const pane=$('pairBuilder'),picker=$('pairPicker'),grid=$('pairGrid')
  let mode='upper'
  const title=(w,key)=>key==='face'?(mode==='upper'?'上半身':w.heads==='three'?'中央の頭':'頭'):mode==='upper'?'下半身':'体'
  function swap(key,value){
    const current=get(),next=pairChange(current,mode,key,value)
    if(!next)return
    change(()=>set(next))
    if(key==='heads' && next.w.heads==='three')announce('左右の頭は「部位」で選べます。')
    else if(!isFusion(current.w))announce('共通の骨格に合わせました。取り消しで元の姿勢に戻れます。')
    else announce('')
  }
  const donors={...QUADS,...animals,...SPECIES,...Object.fromEntries(Object.keys(breeds).map(id=>[id,presetFusion(id)]))}
  const artKey=key=>key==='face'?(mode==='upper'?'upper':'face'):(mode==='upper'?'base':'body')
  function pick(key,fromSource=false){
    const s=adaptable(get()),w=s.w
    if(w.locks.includes(key))return
    const whole=mode==='upper'?key==='face':key==='base'
    $('pairTitle').textContent=title(w,key)+'を選ぶ'
    $('pairHint').textContent=whole?(w.locks.includes('frame')?'胴体を固定中です。変更するには「部位」で固定を解除してください。':key==='face'?'頭と一緒に胸と前脚・腕が変わります。':'頭を残して、胴体と下半身を替えます。'):''
    $('pairHint').hidden=!whole
    press($('simplePair'),!fromSource);press($('sourcePair'),fromSource)
    $('simplePair').onclick=()=>pick(key)
    $('sourcePair').onclick=()=>pick(key,true)
    if(fromSource){
      $('pairHint').hidden=false
      $('pairHint').textContent=whole?'原型の体格・翼・外皮を共通の骨格に合わせます。固定した部位は残ります。':
        key==='face'?'原型から頭の種類・大きさ・数を引き継ぎます。':'原型から脚や尾の種類と長さを引き継ぎます。'
    }
    const keys=Object.keys(fromSource?donors:key==='face'?uppers:bodies)
    grid.replaceChildren(...keys.map(v=>{
      if(fromSource){
        const donor=donors[v],d=adaptable(donor).w,child=inheritPart(s,mode,key,donor)
        const label=W.races[v]??breeds[v][0]
        const hint=key==='face'?slots.face.choices[d.face]+(d.heads==='three'?' ×3':''):slots.base.choices[d.base]
        const button=el('button',{type:'button',disabled:!child,onclick:()=>{
          picker.close()
          change(()=>set(child))
          announce(label+'から'+title(w,key)+'を引き継ぎました。')
        }},el('img',{alt:'',width:120,height:120,src:art.donor[v]}),el('span',{textContent:label}),el('small',{textContent:hint}))
        button.dataset.source=v
        return button
      }
      const name=key==='base'&&whole?bodies[v][0]:slots[key].choices[v]
      const frame=key==='face'?uppers[v]:bodies[v][1]
      const subtitle=({feathers:'前翼',fins:'胸びれ',none:'前脚なし'})[front[v]]??frameWord[frame]+'の胴'
      const b=el('button',{type:'button',disabled:!pairChange(s,mode,key,v),onclick:()=>{
        picker.close()
        swap(key,v)
      }},el('img',{alt:'',width:128,height:128,src:art[artKey(key)][v]}),el('span',{textContent:name}))
      if(whole)b.append(el('small',{textContent:subtitle}))
      b.dataset.choice=v
      press(b,w[key]===v&&(!whole||w.frame===frame&&w.fore===front[v]))
      return b
    }))
    const opening=!picker.open
    if(opening)picker.showModal()
    const selected=grid.querySelector('[aria-pressed=true]')
    if(opening)selected?.focus({preventScroll:true})
    picker.scrollTop=0
    if(selected&&selected.getBoundingClientRect().bottom>picker.getBoundingClientRect().bottom)selected.scrollIntoView({block:'nearest'})
  }
  $('closePair').onclick=()=>picker.close()
  picker.onclick=e=>{
    if(e.target!==picker)return
    const r=picker.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)picker.close()
  }
  const pair=['face','base'].map(key=>{
    const button=$('pair-'+key)
    button.onclick=()=>pick(key)
    return w=>{
      const v=w[key],locked=w.locks.includes(key),name=pairText(w,mode,key)
      const icon=artKey(key)
      if(button.dataset.value!==icon+v){
        button.dataset.value=icon+v
        button.querySelector('img').src=art[icon][v]
      }
      button.querySelector('strong').textContent=name
      button.classList.toggle('longName',name.length>5)
      const label=title(w,key)
      button.disabled=locked
      button.querySelector('small').textContent=label+(locked?' · 固定':'')
      button.setAttribute('aria-label',label+'、'+name+(locked?'、部位で固定を解除':'を変更'))
    }
  })
  const extras=Object.keys(details).map(key=>{
    const select=$('accent-'+key),tile=select.parentElement
    const labels=key==='heads'?{one:'一つ首',three:'三つ首'}:slots[key].choices
    select.replaceChildren(...Object.entries(labels).map(([value,textContent])=>el('option',{value,textContent})))
    select.onchange=()=>swap(key,select.value)
    return w=>{
      const value=valueAt(w,key)
      select.value=value
      const constrained=key==='heads'&&(w.locks.includes('leftFace')||w.locks.includes('rightFace'))
      select.disabled=w.locks.includes(key)||constrained
      tile.classList.toggle('added',key!=='frame'&&value!==defaults[key])
      tile.querySelector('span').textContent=details[key][value]
      tile.title=titles[key]+'　'+labels[value]+(select.disabled?'（部位で固定を解除）':'')
    }
  })
  function update(){
    const s=get(),w=adaptable(s).w
    pane.hidden=false
    $('conversion').hidden=isFusion(s.w)
    if(isFusion(s.w)){
      const label=$('lineName')
      label.replaceChildren(el('span',{textContent:pairText(w,mode,'face')}),' × ',el('span',{textContent:pairText(w,mode,'base')}))
    }
    press($('headMode'),mode==='head')
    press($('upperMode'),mode==='upper')
    pair.forEach(f=>f(w))
    extras.forEach(f=>f(w))
  }
  $('headMode').onclick=()=>{mode='head';update()}
  $('upperMode').onclick=()=>{mode='upper';update()}
  $('boneEdit').onclick=()=>{
    if(!isFusion(get().w))change(()=>set(adaptable(get())))
    $('t-parts').click()
    $('shape-clavicle').scrollIntoView({block:'center'})
    $('shape-clavicle').focus({preventScroll:true})
  }
  return update
}

Object.assign(exports, { pairControls })
}
__m['roulette-audio.js'] = exports => {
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

function rouletteAudio(button) {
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

Object.assign(exports, { rouletteAudio })
}
__m['roulette.js'] = exports => {
const { rouletteAudio } = __req('roulette-audio.js')
const { labelChild } = __req('fusion.js')
const { isQuad, quadVariants } = __req('quad-layout.js')
const { isSpecies, variations } = __req('fauna.js')
const { HIDES } = __req('hide.js')
const { W } = __req('words.js')

function sectors(parent, result, pool, slot, art) {
  if (pool) {
    const showLegs = pool.every(s => s.w.face === pool[0].w.face) && pool.some(s => s.w.base !== pool[0].w.base)
    return pool.map(s => {
      const {face,base} = s.w
      return {
        image:showLegs ? art.base[base] : art.face[face],
        tint:HIDES[s.c][0],
        label:labelChild(parent,s,W)
      }
    })
  }
  const w = parent.w
  if (isQuad(w) || isSpecies(w)) {
    const traits = isQuad(w) ? quadVariants : variations(w)
    const face = w.id==='trike' ? 'triceratops' : w.id
    return traits.map(label => ({image:art.face[face],label,trait:true}))
  }
  const head = result.r.head?.kind ?? 'human'
  const heads = Object.keys(W.heads)
  const win = slot % heads.length, origin = heads.indexOf(head)
  ;[heads[win],heads[origin]] = [heads[origin],heads[win]]
  return heads.map(key => {
    return {image:art.face[key],label:W.heads[key]+' × '+W.footKinds[result.r.feet?.kind ?? 'human']}
  })
}

function createRoulette({$,el,art}) {
  const overlay = $('roulette'), wheel = overlay.querySelector('.wheel')
  const hub = overlay.querySelector('.hub'), button = $('surprise').querySelector('span')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const sound = rouletteAudio($('rouletteSound'))
  let frame = 0
  const active = () => !overlay.hidden
  function close() {
    if (!active()) return
    cancelAnimationFrame(frame)
    overlay.hidden = true
    overlay.classList.remove('landed','reveal')
    wheel.replaceChildren()
    button.textContent = W.surprise
  }
  function skip() {
    if (active() && !overlay.classList.contains('landed')) sound.finish()
    close()
  }
  overlay.onclick = skip
  function spin(parent,result,pool,slot) {
    if (reduce.matches) return
    sound.begin()
    const items = sectors(parent,result,pool,slot,art)
    const n = items.length, winner = slot % n, arc = 360 / n
    wheel.style.setProperty('--arc',arc+'deg')
    wheel.replaceChildren(...items.map(({image,tint,label,trait},i)=>{
      const tile = el('div', {className:'sector'}, el('img',{src:image,alt:''}))
      tile.style.transform = 'rotate('+i*arc+'deg)'
      if (tint) tile.style.setProperty('--tint',tint)
      if (trait) tile.append(el('small',{textContent:label}))
      return tile
    }))
    let last = -1, landed = false, fading = false, boundary = 0
    function select(i) {
      if (last === i) return
      const item = items[i]
      const [name,base] = item.label.split(' × ')
      hub.querySelector('img').src = item.image
      hub.querySelector('strong').textContent = name
      hub.querySelector('span').textContent = base ? '× '+base : ''
      last = i
    }
    button.textContent = 'スキップ'
    overlay.hidden = false
    const end = 720 - winner * arc
    const start = performance.now()
    function tick(now) {
      const elapsed = Math.max(0,now-start)
      if (reduce.matches || elapsed >= 1720) return close()
      const progress = Math.min(1,elapsed / 1250)
      const angle = end * (1 - (1-progress)**2.45)
      wheel.style.transform = 'rotate('+angle+'deg)'
      const step = Math.round(angle / arc)
      select((2*n-step)%n)
      if (step !== boundary && progress < 1) sound.click(step)
      boundary = step
      if (!landed && progress===1) {
        overlay.classList.add('landed')
        landed = true
        sound.finish()
      }
      if (!fading && elapsed>=1560) { overlay.classList.add('reveal'); fading = true }
      frame = requestAnimationFrame(tick)
    }
    tick(start)
  }
  return {spin,close,skip,active}
}

Object.assign(exports, { createRoulette })
}
__m['spotlight.js'] = exports => {
function spotlight(card, readTarget) {
  const spot = document.createElement('div')
  spot.id = 'tourSpot'
  spot.hidden = true
  spot.setAttribute('aria-hidden', 'true')
  document.body.appendChild(spot)
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
  const px = n => Math.round(n) + 'px'
  const viewport = window.visualViewport
  let frame = 0, active = false, topic
  const resize = new ResizeObserver(refresh)

  function layout() {
    frame = 0
    if (card.hidden || !active) return
    const x = Math.max(0, viewport?.offsetLeft || 0), y = Math.max(0, viewport?.offsetTop || 0)
    const w = Math.min(innerWidth, viewport?.width || innerWidth)
    const h = Math.min(innerHeight, viewport?.height || innerHeight)
    const bounds = getComputedStyle(spot)
    const l = x + Math.max(10, parseFloat(bounds.paddingLeft))
    const r = x + w - Math.max(10, parseFloat(bounds.paddingRight))
    const t = y + Math.max(10, parseFloat(bounds.paddingTop))
    const b = y + h - Math.max(10, parseFloat(bounds.paddingBottom))
    const targets = [readTarget()].flat().filter(Boolean)
    const rects = targets.map(el => el.getBoundingClientRect?.() || el)
      .filter(a => a.right > a.left && a.bottom > a.top && a.left < x+w && a.top < y+h && a.right > x && a.bottom > y)
    const gap = 17
    let left = clamp(Math.min(...rects.map(a => a.left)) - 5, x+4, x+w-24)
    let top = clamp(Math.min(...rects.map(a => a.top)) - 5, y+4, y+h-24)
    let right = clamp(Math.max(...rects.map(a => a.right)) + 5, left+20, x+w-4)
    let bottom = clamp(Math.max(...rects.map(a => a.bottom)) + 5, top+20, y+h-4)
    if (!rects.length) {
      spot.hidden = true
      delete card.dataset.side
      Object.assign(card.style, { width:px(Math.min(348,r-l)), left:px((l+r-Math.min(348,r-l))/2), top:px(t) })
      return
    }
    const above = top-t-gap, below = b-bottom-gap
    const side = Math.max(left-l, r-right) - gap
    const sideways = side >= 270 && (w >= 700 || Math.max(above, below) < 198)
    const width = Math.min(348, sideways ? side : r-l)
    card.style.width = px(width)
    card.style.maxHeight = px(b-t)
    const height = card.offsetHeight
    let cx, cy, edge, point
    if (sideways) {
      const onRight = r-right >= left-l
      edge = onRight ? 'left' : 'right'
      cx = onRight ? right+gap : left-gap-width
      cy = clamp((top+bottom-height)/2, t, b-height)
      point = clamp((top+bottom)/2-cy, 23, height-23)
    } else {
      const onTop = above >= below
      const room = Math.max(48, b-t-gap-46)
      if (height > room) card.style.maxHeight = px(room)
      const ch = card.offsetHeight
      if (onTop) top = Math.max(top, t+ch+gap)
      else bottom = Math.min(bottom, b-ch-gap)
      edge = onTop ? 'bottom' : 'top'
      cx = clamp((left+right-width)/2, l, r-width)
      cy = onTop ? top-gap-ch : bottom+gap
      point = clamp((left+right)/2-cx, 23, width-23)
    }
    Object.assign(spot.style, {left:px(left), top:px(top), width:px(right-left), height:px(bottom-top)})
    Object.assign(card.style, {left:px(cx), top:px(cy)})
    card.style.setProperty('--tip-position', px(point))
    card.dataset.side = edge
    spot.hidden = false
    if (topic !== card.dataset.topic) {
      topic = card.dataset.topic
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        card.animate?.([{opacity:.45,transform:'scale(.975)'},{opacity:1,transform:'scale(1)'}], {duration:145,easing:'ease-out'})
        spot.animate?.([{outlineOffset:'7px'},{outlineOffset:'0px'}], {duration:185,easing:'ease-out'})
      }
    }
  }

  function refresh() {
    if (card.hidden) return
    if (!active) {
      active = true
      for (const el of [card, document.body, document.getElementById('stage')]) if (el) resize.observe(el)
      window.addEventListener('resize', refresh)
      document.addEventListener('scroll', refresh, true)
      viewport?.addEventListener('resize', refresh)
      viewport?.addEventListener('scroll', refresh)
    }
    if (!frame) frame = requestAnimationFrame(layout)
  }

  function clear() {
    active = false
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    topic = undefined
    spot.hidden = true
    delete card.dataset.side
    resize.disconnect()
    window.removeEventListener('resize', refresh)
    document.removeEventListener('scroll', refresh, true)
    viewport?.removeEventListener('resize', refresh)
    viewport?.removeEventListener('scroll', refresh)
  }
  return { refresh, clear }
}

Object.assign(exports, { spotlight })
}
__m['tutorial.js'] = exports => {
const { spotlight } = __req('spotlight.js')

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

function editorURL() {
  const url = new URL(location.href)
  if (url.searchParams.has('tutorial')) url.searchParams.delete('tutorial')
  return url
}

function createTutorial({ $, tab, roulette, shared, resize }) {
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

Object.assign(exports, { createTutorial, editorURL })
}
__m['OrbitControls.js'] = exports => {
const {
	EventDispatcher,
	MOUSE,
	Quaternion,
	Spherical,
	TOUCH,
	Vector2,
	Vector3,
	Plane,
	Ray,
	MathUtils
} = __req('three')


const _changeEvent = { type: 'change' };
const _startEvent = { type: 'start' };
const _endEvent = { type: 'end' };
const _ray = new Ray();
const _plane = new Plane();
const TILT_LIMIT = Math.cos( 70 * MathUtils.DEG2RAD );

class OrbitControls extends EventDispatcher {

	constructor( object, domElement ) {

		super();

		this.object = object;
		this.domElement = domElement;
		this.domElement.style.touchAction = 'none'; // disable touch scroll

		this.enabled = true;

		this.target = new Vector3();

		this.cursor = new Vector3();

		this.minDistance = 0;
		this.maxDistance = Infinity;

		this.minZoom = 0;
		this.maxZoom = Infinity;

		this.minTargetRadius = 0;
		this.maxTargetRadius = Infinity;

		this.minPolarAngle = 0; // radians
		this.maxPolarAngle = Math.PI; // radians

		this.minAzimuthAngle = - Infinity; // radians
		this.maxAzimuthAngle = Infinity; // radians

		this.enableDamping = false;
		this.dampingFactor = 0.05;

		this.enableZoom = true;
		this.zoomSpeed = 1.0;

		this.enableRotate = true;
		this.rotateSpeed = 1.0;

		this.enablePan = true;
		this.panSpeed = 1.0;
		this.screenSpacePanning = true; // if false, pan orthogonal to world-space direction camera.up
		this.keyPanSpeed = 7.0;	// pixels moved per arrow key push
		this.zoomToCursor = false;

		this.autoRotate = false;
		this.autoRotateSpeed = 2.0; // 30 seconds per orbit when fps is 60

		this.keys = { LEFT: 'ArrowLeft', UP: 'ArrowUp', RIGHT: 'ArrowRight', BOTTOM: 'ArrowDown' };

		this.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN };

		this.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };

		this.target0 = this.target.clone();
		this.position0 = this.object.position.clone();
		this.zoom0 = this.object.zoom;

		this._domElementKeyEvents = null;


		this.getPolarAngle = function () {

			return spherical.phi;

		};

		this.getAzimuthalAngle = function () {

			return spherical.theta;

		};

		this.getDistance = function () {

			return this.object.position.distanceTo( this.target );

		};

		this.listenToKeyEvents = function ( domElement ) {

			domElement.addEventListener( 'keydown', onKeyDown );
			this._domElementKeyEvents = domElement;

		};

		this.stopListenToKeyEvents = function () {

			this._domElementKeyEvents.removeEventListener( 'keydown', onKeyDown );
			this._domElementKeyEvents = null;

		};

		this.saveState = function () {

			scope.target0.copy( scope.target );
			scope.position0.copy( scope.object.position );
			scope.zoom0 = scope.object.zoom;

		};

		this.reset = function () {

			scope.target.copy( scope.target0 );
			scope.object.position.copy( scope.position0 );
			scope.object.zoom = scope.zoom0;

			scope.object.updateProjectionMatrix();
			scope.dispatchEvent( _changeEvent );

			scope.update();

			state = STATE.NONE;

		};

		this.update = function () {

			const offset = new Vector3();

			const quat = new Quaternion().setFromUnitVectors( object.up, new Vector3( 0, 1, 0 ) );
			const quatInverse = quat.clone().invert();

			const lastPosition = new Vector3();
			const lastQuaternion = new Quaternion();
			const lastTargetPosition = new Vector3();

			const twoPI = 2 * Math.PI;

			return function update( deltaTime = null ) {

				const position = scope.object.position;

				offset.copy( position ).sub( scope.target );

				offset.applyQuaternion( quat );

				spherical.setFromVector3( offset );

				if ( scope.autoRotate && state === STATE.NONE ) {

					rotateLeft( getAutoRotationAngle( deltaTime ) );

				}

				if ( scope.enableDamping ) {

					spherical.theta += sphericalDelta.theta * scope.dampingFactor;
					spherical.phi += sphericalDelta.phi * scope.dampingFactor;

				} else {

					spherical.theta += sphericalDelta.theta;
					spherical.phi += sphericalDelta.phi;

				}


				let min = scope.minAzimuthAngle;
				let max = scope.maxAzimuthAngle;

				if ( isFinite( min ) && isFinite( max ) ) {

					if ( min < - Math.PI ) min += twoPI; else if ( min > Math.PI ) min -= twoPI;

					if ( max < - Math.PI ) max += twoPI; else if ( max > Math.PI ) max -= twoPI;

					if ( min <= max ) {

						spherical.theta = Math.max( min, Math.min( max, spherical.theta ) );

					} else {

						spherical.theta = ( spherical.theta > ( min + max ) / 2 ) ?
							Math.max( min, spherical.theta ) :
							Math.min( max, spherical.theta );

					}

				}

				spherical.phi = Math.max( scope.minPolarAngle, Math.min( scope.maxPolarAngle, spherical.phi ) );

				spherical.makeSafe();



				if ( scope.enableDamping === true ) {

					scope.target.addScaledVector( panOffset, scope.dampingFactor );

				} else {

					scope.target.add( panOffset );

				}

				scope.target.sub( scope.cursor );
				scope.target.clampLength( scope.minTargetRadius, scope.maxTargetRadius );
				scope.target.add( scope.cursor );

				if ( scope.zoomToCursor && performCursorZoom || scope.object.isOrthographicCamera ) {

					spherical.radius = clampDistance( spherical.radius );

				} else {

					spherical.radius = clampDistance( spherical.radius * scale );

				}

				offset.setFromSpherical( spherical );

				offset.applyQuaternion( quatInverse );

				position.copy( scope.target ).add( offset );

				scope.object.lookAt( scope.target );

				if ( scope.enableDamping === true ) {

					sphericalDelta.theta *= ( 1 - scope.dampingFactor );
					sphericalDelta.phi *= ( 1 - scope.dampingFactor );

					panOffset.multiplyScalar( 1 - scope.dampingFactor );

				} else {

					sphericalDelta.set( 0, 0, 0 );

					panOffset.set( 0, 0, 0 );

				}

				let zoomChanged = false;
				if ( scope.zoomToCursor && performCursorZoom ) {

					let newRadius = null;
					if ( scope.object.isPerspectiveCamera ) {

						const prevRadius = offset.length();
						newRadius = clampDistance( prevRadius * scale );

						const radiusDelta = prevRadius - newRadius;
						scope.object.position.addScaledVector( dollyDirection, radiusDelta );
						scope.object.updateMatrixWorld();

					} else if ( scope.object.isOrthographicCamera ) {

						const mouseBefore = new Vector3( mouse.x, mouse.y, 0 );
						mouseBefore.unproject( scope.object );

						scope.object.zoom = Math.max( scope.minZoom, Math.min( scope.maxZoom, scope.object.zoom / scale ) );
						scope.object.updateProjectionMatrix();
						zoomChanged = true;

						const mouseAfter = new Vector3( mouse.x, mouse.y, 0 );
						mouseAfter.unproject( scope.object );

						scope.object.position.sub( mouseAfter ).add( mouseBefore );
						scope.object.updateMatrixWorld();

						newRadius = offset.length();

					} else {

						console.warn( 'WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled.' );
						scope.zoomToCursor = false;

					}

					if ( newRadius !== null ) {

						if ( this.screenSpacePanning ) {

							scope.target.set( 0, 0, - 1 )
								.transformDirection( scope.object.matrix )
								.multiplyScalar( newRadius )
								.add( scope.object.position );

						} else {

							_ray.origin.copy( scope.object.position );
							_ray.direction.set( 0, 0, - 1 ).transformDirection( scope.object.matrix );

							if ( Math.abs( scope.object.up.dot( _ray.direction ) ) < TILT_LIMIT ) {

								object.lookAt( scope.target );

							} else {

								_plane.setFromNormalAndCoplanarPoint( scope.object.up, scope.target );
								_ray.intersectPlane( _plane, scope.target );

							}

						}

					}

				} else if ( scope.object.isOrthographicCamera ) {

					scope.object.zoom = Math.max( scope.minZoom, Math.min( scope.maxZoom, scope.object.zoom / scale ) );
					scope.object.updateProjectionMatrix();
					zoomChanged = true;

				}

				scale = 1;
				performCursorZoom = false;


				if ( zoomChanged ||
					lastPosition.distanceToSquared( scope.object.position ) > EPS ||
					8 * ( 1 - lastQuaternion.dot( scope.object.quaternion ) ) > EPS ||
					lastTargetPosition.distanceToSquared( scope.target ) > 0 ) {

					scope.dispatchEvent( _changeEvent );

					lastPosition.copy( scope.object.position );
					lastQuaternion.copy( scope.object.quaternion );
					lastTargetPosition.copy( scope.target );

					return true;

				}

				return false;

			};

		}();

		this.dispose = function () {

			scope.domElement.removeEventListener( 'contextmenu', onContextMenu );

			scope.domElement.removeEventListener( 'pointerdown', onPointerDown );
			scope.domElement.removeEventListener( 'pointercancel', onPointerUp );
			scope.domElement.removeEventListener( 'wheel', onMouseWheel );

			scope.domElement.removeEventListener( 'pointermove', onPointerMove );
			scope.domElement.removeEventListener( 'pointerup', onPointerUp );


			if ( scope._domElementKeyEvents !== null ) {

				scope._domElementKeyEvents.removeEventListener( 'keydown', onKeyDown );
				scope._domElementKeyEvents = null;

			}


		};


		const scope = this;

		const STATE = {
			NONE: - 1,
			ROTATE: 0,
			DOLLY: 1,
			PAN: 2,
			TOUCH_ROTATE: 3,
			TOUCH_PAN: 4,
			TOUCH_DOLLY_PAN: 5,
			TOUCH_DOLLY_ROTATE: 6
		};

		let state = STATE.NONE;

		const EPS = 0.000001;

		const spherical = new Spherical();
		const sphericalDelta = new Spherical();

		let scale = 1;
		const panOffset = new Vector3();

		const rotateStart = new Vector2();
		const rotateEnd = new Vector2();
		const rotateDelta = new Vector2();

		const panStart = new Vector2();
		const panEnd = new Vector2();
		const panDelta = new Vector2();

		const dollyStart = new Vector2();
		const dollyEnd = new Vector2();
		const dollyDelta = new Vector2();

		const dollyDirection = new Vector3();
		const mouse = new Vector2();
		let performCursorZoom = false;

		const pointers = [];
		const pointerPositions = {};

		function getAutoRotationAngle( deltaTime ) {

			if ( deltaTime !== null ) {

				return ( 2 * Math.PI / 60 * scope.autoRotateSpeed ) * deltaTime;

			} else {

				return 2 * Math.PI / 60 / 60 * scope.autoRotateSpeed;

			}

		}

		function getZoomScale() {

			return Math.pow( 0.95, scope.zoomSpeed );

		}

		function rotateLeft( angle ) {

			sphericalDelta.theta -= angle;

		}

		function rotateUp( angle ) {

			sphericalDelta.phi -= angle;

		}

		const panLeft = function () {

			const v = new Vector3();

			return function panLeft( distance, objectMatrix ) {

				v.setFromMatrixColumn( objectMatrix, 0 ); // get X column of objectMatrix
				v.multiplyScalar( - distance );

				panOffset.add( v );

			};

		}();

		const panUp = function () {

			const v = new Vector3();

			return function panUp( distance, objectMatrix ) {

				if ( scope.screenSpacePanning === true ) {

					v.setFromMatrixColumn( objectMatrix, 1 );

				} else {

					v.setFromMatrixColumn( objectMatrix, 0 );
					v.crossVectors( scope.object.up, v );

				}

				v.multiplyScalar( distance );

				panOffset.add( v );

			};

		}();

		const pan = function () {

			const offset = new Vector3();

			return function pan( deltaX, deltaY ) {

				const element = scope.domElement;

				if ( scope.object.isPerspectiveCamera ) {

					const position = scope.object.position;
					offset.copy( position ).sub( scope.target );
					let targetDistance = offset.length();

					targetDistance *= Math.tan( ( scope.object.fov / 2 ) * Math.PI / 180.0 );

					panLeft( 2 * deltaX * targetDistance / element.clientHeight, scope.object.matrix );
					panUp( 2 * deltaY * targetDistance / element.clientHeight, scope.object.matrix );

				} else if ( scope.object.isOrthographicCamera ) {

					panLeft( deltaX * ( scope.object.right - scope.object.left ) / scope.object.zoom / element.clientWidth, scope.object.matrix );
					panUp( deltaY * ( scope.object.top - scope.object.bottom ) / scope.object.zoom / element.clientHeight, scope.object.matrix );

				} else {

					console.warn( 'WARNING: OrbitControls.js encountered an unknown camera type - pan disabled.' );
					scope.enablePan = false;

				}

			};

		}();

		function dollyOut( dollyScale ) {

			if ( scope.object.isPerspectiveCamera || scope.object.isOrthographicCamera ) {

				scale /= dollyScale;

			} else {

				console.warn( 'WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.' );
				scope.enableZoom = false;

			}

		}

		function dollyIn( dollyScale ) {

			if ( scope.object.isPerspectiveCamera || scope.object.isOrthographicCamera ) {

				scale *= dollyScale;

			} else {

				console.warn( 'WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.' );
				scope.enableZoom = false;

			}

		}

		function updateMouseParameters( event ) {

			if ( ! scope.zoomToCursor ) {

				return;

			}

			performCursorZoom = true;

			const rect = scope.domElement.getBoundingClientRect();
			const x = event.clientX - rect.left;
			const y = event.clientY - rect.top;
			const w = rect.width;
			const h = rect.height;

			mouse.x = ( x / w ) * 2 - 1;
			mouse.y = - ( y / h ) * 2 + 1;

			dollyDirection.set( mouse.x, mouse.y, 1 ).unproject( scope.object ).sub( scope.object.position ).normalize();

		}

		function clampDistance( dist ) {

			return Math.max( scope.minDistance, Math.min( scope.maxDistance, dist ) );

		}


		function handleMouseDownRotate( event ) {

			rotateStart.set( event.clientX, event.clientY );

		}

		function handleMouseDownDolly( event ) {

			updateMouseParameters( event );
			dollyStart.set( event.clientX, event.clientY );

		}

		function handleMouseDownPan( event ) {

			panStart.set( event.clientX, event.clientY );

		}

		function handleMouseMoveRotate( event ) {

			rotateEnd.set( event.clientX, event.clientY );

			rotateDelta.subVectors( rotateEnd, rotateStart ).multiplyScalar( scope.rotateSpeed );

			const element = scope.domElement;

			rotateLeft( 2 * Math.PI * rotateDelta.x / element.clientHeight ); // yes, height

			rotateUp( 2 * Math.PI * rotateDelta.y / element.clientHeight );

			rotateStart.copy( rotateEnd );

			scope.update();

		}

		function handleMouseMoveDolly( event ) {

			dollyEnd.set( event.clientX, event.clientY );

			dollyDelta.subVectors( dollyEnd, dollyStart );

			if ( dollyDelta.y > 0 ) {

				dollyOut( getZoomScale() );

			} else if ( dollyDelta.y < 0 ) {

				dollyIn( getZoomScale() );

			}

			dollyStart.copy( dollyEnd );

			scope.update();

		}

		function handleMouseMovePan( event ) {

			panEnd.set( event.clientX, event.clientY );

			panDelta.subVectors( panEnd, panStart ).multiplyScalar( scope.panSpeed );

			pan( panDelta.x, panDelta.y );

			panStart.copy( panEnd );

			scope.update();

		}

		function handleMouseWheel( event ) {

			updateMouseParameters( event );

			if ( event.deltaY < 0 ) {

				dollyIn( getZoomScale() );

			} else if ( event.deltaY > 0 ) {

				dollyOut( getZoomScale() );

			}

			scope.update();

		}

		function handleKeyDown( event ) {

			let needsUpdate = false;

			switch ( event.code ) {

				case scope.keys.UP:

					if ( event.ctrlKey || event.metaKey || event.shiftKey ) {

						rotateUp( 2 * Math.PI * scope.rotateSpeed / scope.domElement.clientHeight );

					} else {

						pan( 0, scope.keyPanSpeed );

					}

					needsUpdate = true;
					break;

				case scope.keys.BOTTOM:

					if ( event.ctrlKey || event.metaKey || event.shiftKey ) {

						rotateUp( - 2 * Math.PI * scope.rotateSpeed / scope.domElement.clientHeight );

					} else {

						pan( 0, - scope.keyPanSpeed );

					}

					needsUpdate = true;
					break;

				case scope.keys.LEFT:

					if ( event.ctrlKey || event.metaKey || event.shiftKey ) {

						rotateLeft( 2 * Math.PI * scope.rotateSpeed / scope.domElement.clientHeight );

					} else {

						pan( scope.keyPanSpeed, 0 );

					}

					needsUpdate = true;
					break;

				case scope.keys.RIGHT:

					if ( event.ctrlKey || event.metaKey || event.shiftKey ) {

						rotateLeft( - 2 * Math.PI * scope.rotateSpeed / scope.domElement.clientHeight );

					} else {

						pan( - scope.keyPanSpeed, 0 );

					}

					needsUpdate = true;
					break;

			}

			if ( needsUpdate ) {

				event.preventDefault();

				scope.update();

			}


		}

		function handleTouchStartRotate() {

			if ( pointers.length === 1 ) {

				rotateStart.set( pointers[ 0 ].pageX, pointers[ 0 ].pageY );

			} else {

				const x = 0.5 * ( pointers[ 0 ].pageX + pointers[ 1 ].pageX );
				const y = 0.5 * ( pointers[ 0 ].pageY + pointers[ 1 ].pageY );

				rotateStart.set( x, y );

			}

		}

		function handleTouchStartPan() {

			if ( pointers.length === 1 ) {

				panStart.set( pointers[ 0 ].pageX, pointers[ 0 ].pageY );

			} else {

				const x = 0.5 * ( pointers[ 0 ].pageX + pointers[ 1 ].pageX );
				const y = 0.5 * ( pointers[ 0 ].pageY + pointers[ 1 ].pageY );

				panStart.set( x, y );

			}

		}

		function handleTouchStartDolly() {

			const dx = pointers[ 0 ].pageX - pointers[ 1 ].pageX;
			const dy = pointers[ 0 ].pageY - pointers[ 1 ].pageY;

			const distance = Math.sqrt( dx * dx + dy * dy );

			dollyStart.set( 0, distance );

		}

		function handleTouchStartDollyPan() {

			if ( scope.enableZoom ) handleTouchStartDolly();

			if ( scope.enablePan ) handleTouchStartPan();

		}

		function handleTouchStartDollyRotate() {

			if ( scope.enableZoom ) handleTouchStartDolly();

			if ( scope.enableRotate ) handleTouchStartRotate();

		}

		function handleTouchMoveRotate( event ) {

			if ( pointers.length == 1 ) {

				rotateEnd.set( event.pageX, event.pageY );

			} else {

				const position = getSecondPointerPosition( event );

				const x = 0.5 * ( event.pageX + position.x );
				const y = 0.5 * ( event.pageY + position.y );

				rotateEnd.set( x, y );

			}

			rotateDelta.subVectors( rotateEnd, rotateStart ).multiplyScalar( scope.rotateSpeed );

			const element = scope.domElement;

			rotateLeft( 2 * Math.PI * rotateDelta.x / element.clientHeight ); // yes, height

			rotateUp( 2 * Math.PI * rotateDelta.y / element.clientHeight );

			rotateStart.copy( rotateEnd );

		}

		function handleTouchMovePan( event ) {

			if ( pointers.length === 1 ) {

				panEnd.set( event.pageX, event.pageY );

			} else {

				const position = getSecondPointerPosition( event );

				const x = 0.5 * ( event.pageX + position.x );
				const y = 0.5 * ( event.pageY + position.y );

				panEnd.set( x, y );

			}

			panDelta.subVectors( panEnd, panStart ).multiplyScalar( scope.panSpeed );

			pan( panDelta.x, panDelta.y );

			panStart.copy( panEnd );

		}

		function handleTouchMoveDolly( event ) {

			const position = getSecondPointerPosition( event );

			const dx = event.pageX - position.x;
			const dy = event.pageY - position.y;

			const distance = Math.sqrt( dx * dx + dy * dy );

			dollyEnd.set( 0, distance );

			dollyDelta.set( 0, Math.pow( dollyEnd.y / dollyStart.y, scope.zoomSpeed ) );

			dollyOut( dollyDelta.y );

			dollyStart.copy( dollyEnd );

		}

		function handleTouchMoveDollyPan( event ) {

			if ( scope.enableZoom ) handleTouchMoveDolly( event );

			if ( scope.enablePan ) handleTouchMovePan( event );

		}

		function handleTouchMoveDollyRotate( event ) {

			if ( scope.enableZoom ) handleTouchMoveDolly( event );

			if ( scope.enableRotate ) handleTouchMoveRotate( event );

		}


		function onPointerDown( event ) {

			if ( scope.enabled === false ) return;

			if ( pointers.length === 0 ) {

				scope.domElement.setPointerCapture( event.pointerId );

				scope.domElement.addEventListener( 'pointermove', onPointerMove );
				scope.domElement.addEventListener( 'pointerup', onPointerUp );

			}


			addPointer( event );

			if ( event.pointerType === 'touch' ) {

				onTouchStart( event );

			} else {

				onMouseDown( event );

			}

		}

		function onPointerMove( event ) {

			if ( scope.enabled === false ) return;

			if ( event.pointerType === 'touch' ) {

				onTouchMove( event );

			} else {

				onMouseMove( event );

			}

		}

		function onPointerUp( event ) {

			removePointer( event );

			if ( pointers.length === 0 ) {

				scope.domElement.releasePointerCapture( event.pointerId );

				scope.domElement.removeEventListener( 'pointermove', onPointerMove );
				scope.domElement.removeEventListener( 'pointerup', onPointerUp );

			}

			scope.dispatchEvent( _endEvent );

			state = STATE.NONE;

		}

		function onMouseDown( event ) {

			let mouseAction;

			switch ( event.button ) {

				case 0:

					mouseAction = scope.mouseButtons.LEFT;
					break;

				case 1:

					mouseAction = scope.mouseButtons.MIDDLE;
					break;

				case 2:

					mouseAction = scope.mouseButtons.RIGHT;
					break;

				default:

					mouseAction = - 1;

			}

			switch ( mouseAction ) {

				case MOUSE.DOLLY:

					if ( scope.enableZoom === false ) return;

					handleMouseDownDolly( event );

					state = STATE.DOLLY;

					break;

				case MOUSE.ROTATE:

					if ( event.ctrlKey || event.metaKey || event.shiftKey ) {

						if ( scope.enablePan === false ) return;

						handleMouseDownPan( event );

						state = STATE.PAN;

					} else {

						if ( scope.enableRotate === false ) return;

						handleMouseDownRotate( event );

						state = STATE.ROTATE;

					}

					break;

				case MOUSE.PAN:

					if ( event.ctrlKey || event.metaKey || event.shiftKey ) {

						if ( scope.enableRotate === false ) return;

						handleMouseDownRotate( event );

						state = STATE.ROTATE;

					} else {

						if ( scope.enablePan === false ) return;

						handleMouseDownPan( event );

						state = STATE.PAN;

					}

					break;

				default:

					state = STATE.NONE;

			}

			if ( state !== STATE.NONE ) {

				scope.dispatchEvent( _startEvent );

			}

		}

		function onMouseMove( event ) {

			switch ( state ) {

				case STATE.ROTATE:

					if ( scope.enableRotate === false ) return;

					handleMouseMoveRotate( event );

					break;

				case STATE.DOLLY:

					if ( scope.enableZoom === false ) return;

					handleMouseMoveDolly( event );

					break;

				case STATE.PAN:

					if ( scope.enablePan === false ) return;

					handleMouseMovePan( event );

					break;

			}

		}

		function onMouseWheel( event ) {

			if ( scope.enabled === false || scope.enableZoom === false || state !== STATE.NONE ) return;

			event.preventDefault();

			scope.dispatchEvent( _startEvent );

			handleMouseWheel( event );

			scope.dispatchEvent( _endEvent );

		}

		function onKeyDown( event ) {

			if ( scope.enabled === false || scope.enablePan === false ) return;

			handleKeyDown( event );

		}

		function onTouchStart( event ) {

			trackPointer( event );

			switch ( pointers.length ) {

				case 1:

					switch ( scope.touches.ONE ) {

						case TOUCH.ROTATE:

							if ( scope.enableRotate === false ) return;

							handleTouchStartRotate();

							state = STATE.TOUCH_ROTATE;

							break;

						case TOUCH.PAN:

							if ( scope.enablePan === false ) return;

							handleTouchStartPan();

							state = STATE.TOUCH_PAN;

							break;

						default:

							state = STATE.NONE;

					}

					break;

				case 2:

					switch ( scope.touches.TWO ) {

						case TOUCH.DOLLY_PAN:

							if ( scope.enableZoom === false && scope.enablePan === false ) return;

							handleTouchStartDollyPan();

							state = STATE.TOUCH_DOLLY_PAN;

							break;

						case TOUCH.DOLLY_ROTATE:

							if ( scope.enableZoom === false && scope.enableRotate === false ) return;

							handleTouchStartDollyRotate();

							state = STATE.TOUCH_DOLLY_ROTATE;

							break;

						default:

							state = STATE.NONE;

					}

					break;

				default:

					state = STATE.NONE;

			}

			if ( state !== STATE.NONE ) {

				scope.dispatchEvent( _startEvent );

			}

		}

		function onTouchMove( event ) {

			trackPointer( event );

			switch ( state ) {

				case STATE.TOUCH_ROTATE:

					if ( scope.enableRotate === false ) return;

					handleTouchMoveRotate( event );

					scope.update();

					break;

				case STATE.TOUCH_PAN:

					if ( scope.enablePan === false ) return;

					handleTouchMovePan( event );

					scope.update();

					break;

				case STATE.TOUCH_DOLLY_PAN:

					if ( scope.enableZoom === false && scope.enablePan === false ) return;

					handleTouchMoveDollyPan( event );

					scope.update();

					break;

				case STATE.TOUCH_DOLLY_ROTATE:

					if ( scope.enableZoom === false && scope.enableRotate === false ) return;

					handleTouchMoveDollyRotate( event );

					scope.update();

					break;

				default:

					state = STATE.NONE;

			}

		}

		function onContextMenu( event ) {

			if ( scope.enabled === false ) return;

			event.preventDefault();

		}

		function addPointer( event ) {

			pointers.push( event );

		}

		function removePointer( event ) {

			delete pointerPositions[ event.pointerId ];

			for ( let i = 0; i < pointers.length; i ++ ) {

				if ( pointers[ i ].pointerId == event.pointerId ) {

					pointers.splice( i, 1 );
					return;

				}

			}

		}

		function trackPointer( event ) {

			let position = pointerPositions[ event.pointerId ];

			if ( position === undefined ) {

				position = new Vector2();
				pointerPositions[ event.pointerId ] = position;

			}

			position.set( event.pageX, event.pageY );

		}

		function getSecondPointerPosition( event ) {

			const pointer = ( event.pointerId === pointers[ 0 ].pointerId ) ? pointers[ 1 ] : pointers[ 0 ];

			return pointerPositions[ pointer.pointerId ];

		}


		scope.domElement.addEventListener( 'contextmenu', onContextMenu );

		scope.domElement.addEventListener( 'pointerdown', onPointerDown );
		scope.domElement.addEventListener( 'pointercancel', onPointerUp );
		scope.domElement.addEventListener( 'wheel', onMouseWheel, { passive: false } );


		this.update();

	}

}



Object.assign(exports, { OrbitControls })
}

;(async () => {
const { createTutorial, editorURL } = __req('tutorial.js')
const { createRoulette } = __req('roulette.js')
const { adaptable } = __req('pairing.js')
const { pairControls } = __req('pair-controls.js')
const { accentChoices } = __req('accents.js')
const { fusionControls } = __req('fusion-controls.js')
const { isFusion, presetFusion, slots, sharkWalker, mixSource, children, labelChild, title: fusionTitle, unlocked } = __req('fusion.js')
const { animals, isAnimal, isSpecies, variations } = __req('fauna.js')
const { isQuad, QUADS, quadVariants, natureTypes } = __req('quad-layout.js')
const { fourControls } = __req('quad-controls.js')
const { guideMap } = __req('maps.js')
const { SPECIES, readWild, offspring, scaleOf, hybrid } = __req('lineage.js')
const T = __req('three')
const { OrbitControls } = __req('OrbitControls.js')
const { SCHEMA, FORMAT, SAMPLES, randomRecipe, parseRecipe } = __req('make.js')
const { W } = __req('words.js')
const { HEAD_THUMBS } = __req('thumbs.js')
const { EYE_SCHEMA, IRIS, PUPILS } = __req('eyes.js')
const { HIDES, HIDE_IDS } = __req('hide.js')
const { hideMaterial, eyeMaterial, hornMaterial, growthMaterial } = __req('hide-material.js')
const { parseEdit } = __req('pose-format.js')
const { createPoseEdit } = __req('pose-edit.js')

const $ = id => document.getElementById(id), V = T.Vector3
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }
const press = (e, on) => e.setAttribute('aria-pressed', !!on)
const host = globalThis.monsterHost // how this build reads its data and starts its worker, see build-page.mjs

for (const e of document.querySelectorAll('[data-t]')) e.textContent = W[e.dataset.t]
$('marks').replaceChildren(...W.legendMarks.map(t => el('span', { textContent: t })))
document.title = W.title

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

const encode = s => btoa(JSON.stringify(s)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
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

const snap = () => JSON.stringify(state)
const begin = () => { roulette.close(); before ??= snap() }
function commit() {
  if (before && before !== snap()) { past.push(before); if (past.length > 80) past.shift(); future = []; keep() }
  before = null; buttons()
  if (isAnimal(state.w)) showFour()
}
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

const canvas = $('view'), stage = $('stage')
let gl
try { gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }) } catch (e) { $('loading').textContent = W.noGL; throw e }
const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .05, 80), sun = new T.DirectionalLight(0xfff0db, 2.73), back = new T.DirectionalLight(0xb3d5ff, 2.66)
sun.position.set(-1, 4, 3); back.position.set(2.5, 2.2, -3)
scene.add(new T.HemisphereLight(0xe5e9ff, 0x483947, 1.44), sun, back)
const floor = new T.Mesh(new T.CircleGeometry(1, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x262a34, transparent: true, opacity: .8 }))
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

let geoHide = false, geoSocket = false, eyesNow = []
let engine, busy = null, wanted = null, jobId = 0, haveKey = '', lastResult = null, fitted = '', busyTimer = 0
const loaded = {}, poses = new Map()
const stats = { jobs: [], drafts: [], engine: [], handed: [], drawing: 0 } // times of the last updates, for measuring

function ask(draft, live = false) { // live: only the pose changes while a finger drags, the figure stays where it stands
  if(draft)movingView()
  wanted = { draft, live, at: wanted?.at ?? performance.now() } // the oldest change not yet in the picture
  send()
}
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
  if (m.geo || m.report.animal && wasHidden && m.hide===false) { paintBones(); readout() }
  if (turn || !(live || job.drag || poseEdit.mode)) { poseEdit.unzoom(); fit(job.draft, turn ? (state.w ? angleOf(state) : turn.view ?? 0) : null) }
  poseEdit.result(m, job)
  $('loading').hidden = true; $('mutate').disabled = isFusion(state.w)&&!unlocked(state.w).ready
  pending = { draft: job.draft, at: job.at, ms: m.ms }
  if (wanted) send(); else idle()
}
let pending = null
function painted() {
  if (!pending) return
  const { draft, at, ms } = pending, list = draft ? stats.drafts : stats.jobs
  pending = null; stats.drawing++
  stats.handed.push(performance.now() - at); if (stats.handed.length > 200) stats.handed.shift()
  requestAnimationFrame(() => { list.push(performance.now() - at); if (list.length > 200) list.shift(); stats.engine.push(ms); if (stats.engine.length > 200) stats.engine.shift(); stats.drawing-- })
}

const space = () => ({ top: Math.max(56, $('notes').offsetHeight ? $('over').offsetTop + $('notes').offsetTop + $('notes').offsetHeight + 4 : $('over').offsetTop + $('top').offsetHeight + 4), bottom: 76 })
const offsetView = () => { const w = stage.clientWidth, h = stage.clientHeight, { top, bottom } = space(); if (w && h) cam.setViewOffset(w, h, 0, (bottom - top) / 2, w, h) }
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
  if(queued)cancelAnimationFrame(queued)
  drawStage()
}
new ResizeObserver(() => resizeStage()).observe(stage)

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
for (const event of ['selectstart', 'contextmenu', 'dragstart']) {
  stage.addEventListener(event, e => e.preventDefault(), true)
}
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

function headButton(b, kind) { b.className = 'head'; b.dataset.head = kind; b.append(el('img', { src: HEAD_THUMBS[kind], alt: '' }), el('span', { textContent: W.heads[kind] })) }
const TAILS = { none: 0, short: .8, middle: 1.6, long: 2.8 }
let animalTab = 'head', picks = []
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
const brood = $('breed'), trial = rig()
trial.group.visible = false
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

let rows = [], found = [], shown = 0
const fold = s => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96))
function poseButton(id, name) {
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

let floorY = 0 // the lowest point of the body as last measured: where the floor is in the body's own space
poseEdit = createPoseEdit({ $, stage, canvas, cam, orbit, state: () => state, change, begin, commit, ask, card, refresh,
  lift: () => boneRig.group.position.y, sheetUp: () => { if (low()) sheet(45) } })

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
grip.addEventListener('touchend', e => e.preventDefault(), { passive: false })
grip.addEventListener('pointerdown', e => { pull = { id: e.pointerId, y: e.clientY, h: aside.offsetHeight, moved: false }; grip.setPointerCapture(e.pointerId) })
grip.addEventListener('pointermove', e => { if (pull?.id !== e.pointerId) return; const d = pull.y - e.clientY; if (Math.abs(d) > 6) pull.moved = true; if (pull.moved) sheet(100 * (pull.h + d) / main.clientHeight) })
grip.addEventListener('pointerup', () => { if (pull && !pull.moved) sheet(low() ? 45 : aside.offsetHeight > main.clientHeight * .5 ? 45 : 70); pull = null })
grip.onpointercancel=()=>{pull=null}
grip.onkeydown = e => { const d = { ArrowUp: 8, ArrowDown: -8 }[e.key]; if (d) { e.preventDefault(); sheet(100 * aside.offsetHeight / main.clientHeight + d) } }

function frame(c,dir,p,lift,w,h,pad) {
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

})()
})()
