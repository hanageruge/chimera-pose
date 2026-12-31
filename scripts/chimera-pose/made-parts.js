// Horns, claws and hooves made by our own code (CC0). Pure numbers. Metres, +Y up, +Z front, +X the person's left.

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = a => Math.sqrt(dot(a, a)), unit = a => mul(a, 1 / (len(a) || 1))

export const HORNS = ['none', 'straight', 'curled', 'antlers']

/** Smooth curve through the points (Catmull-Rom), `steps` pieces between two of them. */
function smoothed(points, steps) {
  const at = i => points[Math.max(0, Math.min(points.length - 1, i))], out = []
  for (let i = 0; i + 1 < points.length; i++) for (let s = 0; s < steps; s++) {
    const t = s / steps, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    out.push([0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)))
  }
  out.push(points.at(-1))
  return out
}

/** A closed tube along `path` with a radius per point; flat < 1 makes it narrower one way; ridges: growth rings. */
export function tube(path, radius, sides = 10, { flat = 1, ridges = 0 } = {}) {
  const P = [], F = [], n = path.length
  let side = null
  for (let i = 0; i < n; i++) {
    const t = unit(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)]))
    // the cross section turns as little as it can along the way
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

export function joined(list) {
  const P = [], F = []
  for (const m of list) { const k = P.length / 3; for (const x of m.P) P.push(x); for (const i of m.F) F.push(i + k) }
  return { P, F }
}
const mirrored = m => ({ P: m.P.map((x, i) => i % 3 ? x : -x), F: m.F.map((v, i) => i % 3 === 1 ? m.F[i + 1] : i % 3 === 2 ? m.F[i - 1] : v) })

/** The left horn, its root at the origin (a little of it below, inside the skull). `spread` turns it outward. */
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
  // antlers: a main beam with four tines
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

/** Both horns about their roots: [left, right]. size scales each horn as a whole. */
export function horns(kind, size = 1, spread = 1) {
  if (kind === 'none') return []
  const L = leftHorn(kind, spread), grown = m => ({ P: m.P.map(x => x * size), F: m.F })
  const left = grown(L)
  return [left, mirrored(left)]
}

/** A hooked claw from a finger tip: along `dir`, bending towards `down`. */
export function claw(tip, dir, down, long, radius) {
  const d = unit(dir), side = unit(sub(down, mul(d, dot(down, d))))
  const path = [-.25, 0, .25, .5, .75, 1].map(t => add(tip, add(mul(d, long * (t < 0 ? t * .5 : t)), mul(side, long * .55 * Math.max(0, t) ** 2))))
  return tube(path, t => radius * Math.max(0, 1 - Math.max(0, t - .2) / .8) ** .8 + .0004, 8, { flat: .7 })
}

/** A cloven hoof over the front of a foot: `box` = { lo, hi } of the toes and balls of the foot. */
export function hoof(box, { lo, hi } = box) {
  const cx = (lo[0] + hi[0]) / 2, w = (hi[0] - lo[0]) / 2 + .006, floor = lo[1], tall = Math.max(.07, (hi[1] - lo[1]) * 1.35), back = lo[2] - .012, front = hi[2] + .012
  const half = k => {
    const sides = 22, rows = [[0, 1], [.16, 1], [.36, .95], [.58, .86], [.77, .74], [.91, .6], [1, .4]], P = [], F = [] // height share, size share
    for (const [h, s] of rows) for (let j = 0; j < sides; j++) {
      const a = j / sides * 2 * Math.PI, c = Math.cos(a), sn = Math.sin(a)
      const zc = (back + front) / 2 - h * (front - back) * .2, depth = (front - back) / 2 * s
      // the inner side of each claw is flat; the toe end is a blunt point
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

/** Volume of a closed mesh, m3. */
export function volume(m) {
  let v = 0
  for (let i = 0; i < m.F.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => m.P.slice(m.F[i + k] * 3, m.F[i + k] * 3 + 3))
    v += dot(a, cross(b, c)) / 6
  }
  return Math.abs(v)
}
