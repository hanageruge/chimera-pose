// The 'covered with skin' look: a creature hide made in code (our own work, CC0). Pure, no DOM, no three.
// prepare(data) reshapes a copy of the standard skin once per body type, before make() moves it:
//   the trunk (upper chest to upper thighs) becomes a smooth thick shell without any human surface detail,
//   the face gets a creature's brow, nose, mouth and ears, a ridge runs down the back, fingers and toes end in claws.
// It also gives, per corner of the skin, the values the hide shader reads: cover, claw, tone.

export const HIDES = { stone: ['#85858c', '#6c6c78', '#aaa69c'], moss: ['#6f7446', '#585f3a', '#a9a878'], deep: ['#44618a', '#364d72', '#8c9fae'],
  violet: ['#735787', '#5d4876', '#a592a8'], rust: ['#9a553c', '#7b4332', '#bd9272'], bone: ['#cfc7b2', '#a79f8c', '#e6e1d2'] } // main, cover, belly
export const HIDE_IDS = Object.keys(HIDES)

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const gauss = x => Math.exp(-x * x)
const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer }
const base64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s) }

/** Corners at the same place count as one (the mesh is split along its seams). */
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
/** `rounds` of smoothing with strength w per corner. back > 0 gives the volume back each round (Taubin). */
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

/** A smooth radius round a standing axis, per height: a few waves only, so no surface detail can survive in it. */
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
    // least squares of r(a) = c0 + c1 cos a + c2 cos 2a  (a = 0 in front)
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
export function prepare(data) {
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

  // ---- where the thick cover lies
  const cover = new Float64Array(n)
  for (let a = 0; a < n; a++) {
    const x = Math.abs(Q[a * 3]), y = Q[a * 3 + 1]
    // reaches further down outside than inside the thigh, so that the edge does not lie level
    const low = yLow - .55 * clamp(x - .09, -.06, .08)
    const height = smooth(y, low - .08, low + .06) * (1 - smooth(y, yTop - .045, yTop + .03))
    cover[a] = height * (1 - smooth(arm[a], .25, .8)) * (1 - head[a])
    if (y > neck[1] - .2) cover[a] *= 1 - smooth(x, bone['upperarm01.L'].head[0] - .045, bone['upperarm01.L'].head[0] + .005)
  }

  // ---- trunk: smooth envelope, then even out what is left
  const trunk = []; for (let a = 0; a < n; a++) if (arm[a] < .3 && head[a] < .5 && Q[a * 3 + 1] > hip[1] - .02 && Q[a * 3 + 1] < yTop + .05 && Math.abs(Q[a * 3]) < .24) trunk.push(a)
  const shell = envelope(Q, trunk.filter(a => Q[a * 3 + 1] < neck[1] - .09 ? true : Math.abs(Q[a * 3]) < .13), hip[1] - .03, yTop + .06)
  for (const a of trunk) {
    const x = Q[a * 3], y = Q[a * 3 + 1], z = Q[a * 3 + 2], [sx, sz] = shell(x, y, z)
    const t = smooth(cover[a], .05, .9) * smooth(y, hip[1] - .02, hip[1] + .06) * (1 - smooth(y, yTop - .07, yTop + .02))
    Q[a * 3] = x + (sx - x) * t; Q[a * 3 + 2] = z + (sz - z) * t
  }
  relax(Q, top, cover.map(c => Math.min(1, c * 1.5)), 40, .62)
  // between the legs and between the buttocks: plain smoothing until nothing is left to see
  const under = new Float64Array(n)
  for (let a = 0; a < n; a++) under[a] = (1 - smooth(Math.abs(Q[a * 3]), .045, .1)) * smooth(Q[a * 3 + 1], hip[1] - .17, hip[1] - .09) * (1 - smooth(Q[a * 3 + 1], hip[1] + .09, hip[1] + .15)) * (arm[a] < .3 ? 1 : 0)
  relax(Q, top, under, 90)
  relax(Q, top, under, 30, .62)

  // ---- thickness of the hide, the ridge down the back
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

  // ---- the face of a creature
  const claw = new Float64Array(n)
  for (let a = 0; a < n; a++) {
    if (head[a] < .02) continue
    const k = head[a], x = Q[a * 3], y = Q[a * 3 + 1] - eye[1], z = Q[a * 3 + 2], ax = Math.abs(x), side = Math.sign(x)
    const front = smooth(z, eye[2] - .045, eye[2] - .012)
    // heavy brow, higher at the outer end
    const brow = gauss((y - .025 - .25 * (ax - .02)) / .012) * gauss((ax - .028) / .026) * front
    Q[a * 3 + 2] += .011 * brow * k; Q[a * 3 + 1] += .002 * brow * k
    // a flat nose with a broad bridge
    const nose = gauss(ax / .022) * smooth(y, -.058, -.044) * (1 - smooth(y, -.014, .008)) * front
    Q[a * 3 + 2] -= Math.max(0, z - (eye[2] + .004)) * .85 * nose * k
    // no lips: a plain wide mouth
    const lips = gauss((y + .071) / .013) * (1 - smooth(ax, .026, .042)) * front
    Q[a * 3 + 2] += (eye[2] + .012 - z) * .45 * lips * k
    const slit = gauss((y + .071) / .0045) * (1 - smooth(ax, .032, .046)) * front
    Q[a * 3 + 2] -= .003 * slit * k; crest[a] = Math.max(crest[a], slit * 1.4 * k, brow * .55 * k)
    // strong jaw and cheek bones
    const cheek = gauss((y + .022) / .016) * gauss((ax - .052) / .018) * front
    Q[a * 3] += side * .006 * cheek * k; Q[a * 3 + 2] += .004 * cheek * k
    // ears laid flat and drawn out into short points
    const out = smooth(ax, .07, .084) * (1 - smooth(z, eye[2] - .06, eye[2] - .035)) * smooth(y, -.07, -.045) * (1 - smooth(y, .045, .065))
    Q[a * 3] -= side * Math.max(0, ax - .072) * .55 * out * k
    const ear = smooth(ax, .07, .082) * (1 - smooth(z, eye[2] - .075, eye[2] - .05)) * smooth(y, -.05, -.03) * (1 - smooth(y, .035, .055))
    if (ear) { const up = smooth(y, -.005, .03) * ear; Q[a * 3 + 1] += .042 * up * up * k; Q[a * 3 + 2] -= .03 * up * up * k; Q[a * 3] += side * .008 * up * k }
    // a low crest over the skull
    const top_ = gauss(x / .012) * smooth(y, .045, .08), wave = .5 + .5 * Math.cos((Q[a * 3 + 2] - y) / .03 * 6.283)
    Q[a * 3 + 1] += .008 * top_ * wave * k; crest[a] = Math.max(crest[a], top_ * k)
  }

  // ---- the inside of the mouth: dark, so that an open jaw shows a mouth and not stretched hide
  for (let a = 0; a < n; a++) {
    const i = top.first[a], y = P[i * 3 + 1] - eye[1], z = P[i * 3 + 2] - eye[2]
    if (head[a] < .5 || Math.abs(P[i * 3]) > .027 || y < -.084 || y > -.056 || z > -.002 || z < -.035) continue
    // inside only: the face lies in front of it (the underside of the chin has nothing in front)
    for (let b = 0; b < n; b++) { const k = top.first[b]; if (Math.abs(P[k * 3] - P[i * 3]) < .006 && Math.abs(P[k * 3 + 1] - P[i * 3 + 1]) < .004 && P[k * 3 + 2] > P[i * 3 + 2] + .008) { claw[a] = 2; break } }
  }

  // ---- claws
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

  // ---- tone: darker on the back and in folds, lighter in front
  N = normalsOf(Q, top)
  let tone = new Float64Array(n)
  for (let a = 0; a < n; a++) {
    const l = top.link[a]; let dip = 0
    for (const b of l) dip += (Q[b * 3] - Q[a * 3]) * N[a * 3] + (Q[b * 3 + 1] - Q[a * 3 + 1]) * N[a * 3 + 1] + (Q[b * 3 + 2] - Q[a * 3 + 2]) * N[a * 3 + 2]
    tone[a] = clamp(N[a * 3 + 2] * .75 - clamp(dip / (l.length || 1) / .0016, 0, 1) * 1.2 - crest[a], -1, 1)
  }
  for (let r = 0; r < 3; r++) { const was = tone.slice(); for (let a = 0; a < n; a++) { let s = was[a]; for (const b of top.link[a]) s += was[b]; tone[a] = s / (top.link[a].length + 1) } }

  // ---- the darker plates also lie over the shoulders and down the outside of the thighs, so that no hem shows (colour only)
  const mantle = new Float64Array(n)
  for (let a = 0; a < n; a++) {
    const ax = Math.abs(Q[a * 3]), y = Q[a * 3 + 1], out = smooth(N[a * 3 + 1] - N[a * 3 + 2] * .7, -.25, .6)
    mantle[a] = .85 * out * smooth(y, neck[1] - .15, neck[1] - .05) * (1 - smooth(y, neck[1] + .01, neck[1] + .05)) * (1 - smooth(ax, .2, .3)) * (1 - head[a])
    mantle[a] = Math.max(mantle[a], .75 * smooth(Math.abs(N[a * 3]) - N[a * 3 + 2] * .5, .2, .9) * smooth(y, knee[1], yLow + .02) * (1 - smooth(y, yLow + .05, hip[1])) * (1 - arm[a]))
  }

  // ---- back into the file's form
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
