// Animal parts on the made skeleton: where the animal skull goes, how its jaw turns, horns, claws, hooves and the tail.
// Pure numbers, called by make.js. Skulls come from data.animals (animals/parts/*.json); everything else is made in code.
import { horns, claw, hoof, volume, tube } from './made-parts.js'
import { handPlan } from './limbs.js'

export const HEADS = ['human', 'deer', 'mandrill', 'baboon', 'gorilla', 'mammoth', 'triceratops']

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

// Where a posed mouth turns, in the part's own numbers, for a part whose `hinge` is not at the jaw joint: the deer's
// was taken from the highest point of the mandible, which is the tip of the coronoid process. The shape knob keeps it.
const CONDYLE = { deer: [0, -.01, .067] }

// Minotaur only. The same transform is used for the skull, mandible, sockets,
// hide and visible teeth. Coordinates here are the original deer's millimetres.
const ease = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
function bullHead(p) {
  const [x, y, z] = mul(p, 1000), a = Math.abs(x)
  // At the corner of the mouth, start the flare ahead of the shared cheek
  // vertices so that opening the jaw does not pull them across the lip.
  const snout = ease(151 + 25 * ease(-78, -123, y), 237, z), front = ease(201, 278, z)
  const nose = ease(-156, -138, y), chin = 1 - nose
  // The tip of the lower jaw comes back under the broad, blunt nose.
  const width = 1 + .71 * snout + .34 * front + .24 * ease(240, 268, z) * nose
  const bridge = 11 * snout + 6 * front
  // A sideways shear flattens the blade of each ear and lets its tip droop.
  const ear = 5.5 * Math.log1p(Math.exp((a - 68) / 5.5)) * ease(92, 60, z)
  return [.001 * (x * width + Math.sign(x) * .25 * ear),
    .001 * (y + bridge - 1.5 * ear), .001 * (z + front * (14 * nose - 13 * chin))]
}

/** The animal head of a recipe, or null for the human one: its meshes and the maps from part to body.
 *  `at` = where the skull sits on the first vertebra of the made body. */
export function animalHead(data, q, at, id) {
  const kind = q.head.kind
  if (kind === 'human') return null
  const part = data.animals?.[kind]
  if (!part) throw Error('no animal part ' + kind)
  const h = q.head, j = q.jaw, k = [h.size * h.wide, h.size * h.tall, h.size * h.deep]
  const bull = kind === 'deer' && id === 'minotaur'
  const scale = p => [at[0] + p[0] * k[0], at[1] + p[1] * k[1], at[2] + p[2] * k[2]]
  const map = bull ? p => scale(bullHead(p)) : scale
  // the lower jaw grows from its own hinge and turns there
  const hinge = part.hinge, axis = map(hinge), open = j.open * Math.PI / 180, g = [j.size * j.wide, j.size, j.size * j.long]
  const jawMap = p => { const x = scale((bull ? bullHead(p) : p).map((v, c) => hinge[c] + (v - hinge[c]) * g[c])); return open ? add(axis, tip(sub(x, axis), open)) : x }
  const e = part.eyes
  return { kind, map, jawMap, axis: CONDYLE[kind] ? jawMap(CONDYLE[kind]) : axis, skull: unpacked(part.skull), jaw: unpacked(part.jaw),
    eyes: { at: map(e.at), r: e.r * h.size * Math.sqrt(h.wide * h.tall), yaw: e.yaw * Math.PI / 180 }, horn: map(bull ? [.034, .043, .085] : part.horn) }
}

// A thick, low beam on either temple. Its centreline sweeps out, then turns
// upward and slightly inward. Keep 12 sides for the hide's root collars.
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

/** Horns about the two roots, as two meshes [left, right] in body space. */
export function placedHorns(q, root, seed = 0, id) {
  const bull = id === 'minotaur' && q.head.kind === 'deer' && q.horns.kind === 'straight'
  const size = q.horns.size * q.head.size
  const grown = bull ? bullHorns(size, q.horns.spread) : horns(q.horns.kind, size, q.horns.spread)
  // Independent growth directions per side. A smooth shear about the root keeps the volume and the attachment.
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

/** A claw on each finger or toe end. `tips`: [{ tip, from, down, long, radius }]. */
export const clawOn = t => claw(t.tip, sub(t.tip, t.from), t.down, t.long, t.radius)
/** Which way the palm of a hand faces in the standard shape. */
export function palm(data, s) { const n = handPlan(data, 5, s).normal; return s === 'L' ? n : mul(n, -1) }
export { hoof, volume }

/** The tail: a chain of vertebrae behind the sacrum, standing straight down at rest; pose time lays it along its curve.
 *  `root`: the end of the sacrum. Returns the pieces in order, the step between them and their half widths. */
export function tailPlan(q, root) {
  const { length, thick } = q.tail, n = Math.round(5 + length * 8), step = length * .38 / n
  const width = Array.from({ length: n }, (_, i) => (.62 - .46 * i / Math.max(1, n - 1)) * thick)
  return { root, step, radius: width.map(w => w * .033), width, at: width.map((w, i) => [root[0], root[1] - (i + .5) * step, root[2]]) }
}
