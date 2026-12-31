// The hide of the animal parts (node build-page.mjs first): closed surfaces, no NaN, no bone through the hide,
// human heads drawn as before, knobs and random seeds, and the size of what was added.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { run } from './engine-run.mjs'
import { unpackHide, inside } from '../out/page/animal-hide.js'
import { JAW } from '../out/page/joints.js'
import { HEADS } from '../out/page/animal.js'
import { randomRecipe } from '../out/page/make.js'

const ANIMAL = HEADS.slice(1), read = f => readFileSync(new URL('../animals/' + f, import.meta.url))
const part = k => JSON.parse(read(`parts/${k}.json`)), hide = k => JSON.parse(read(`hide-parts/${k}.json`))
const ledger = JSON.parse(read('sources.json'))
const sha = x => createHash('sha256').update(x).digest('hex')

/** Edges that no edge runs back along, corners at one place counted as one. */
function openEdges(P, F, from = 0) {
  const key = i => Math.round(P[i * 3] * 2e4) + ',' + Math.round(P[i * 3 + 1] * 2e4) + ',' + Math.round(P[i * 3 + 2] * 2e4), edges = new Map()
  for (let i = 0; i < F.length; i += 3) for (let c = 0; c < 3; c++) {
    const a = F[i + c], b = F[i + (c + 1) % 3]; if (a < from || b < from) continue
    const x = key(a), y = key(b); if (x === y) continue
    edges.set(x + '>' + y, (edges.get(x + '>' + y) ?? 0) + 1); edges.set(y + '>' + x, (edges.get(y + '>' + x) ?? 0) - 1)
  }
  let n = 0; for (const v of edges.values()) if (v > 0) n += v
  return n
}
/** The points as the page's skinned mesh shows them. */
function posed(M, { P, J, W }) {
  const o = new Float64Array(P.length)
  for (let i = 0; i < P.length / 3; i++) {
    let a = 0, b = 0, c = 0, t = 0
    for (let k = i * 4; k < i * 4 + 4; k++) {
      if (!W[k]) continue
      const m = J[k] * 16, w = W[k], x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; t += w
      a += w * (M[m] * x + M[m + 4] * y + M[m + 8] * z + M[m + 12]); b += w * (M[m + 1] * x + M[m + 5] * y + M[m + 9] * z + M[m + 13]); c += w * (M[m + 2] * x + M[m + 6] * y + M[m + 10] * z + M[m + 14])
    }
    o[i * 3] = a / t; o[i * 3 + 1] = b / t; o[i * 3 + 2] = c / t
  }
  return o
}
/** Distance from p to the triangles, stopping once within `near`. */
function away(p, P, F, near) {
  let best = 9
  const sub = (i, q) => [P[i * 3] - q[0], P[i * 3 + 1] - q[1], P[i * 3 + 2] - q[2]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2]
  for (let f = 0; f < F.length && best > near; f += 3) {
    const [i, j, k] = [F[f], F[f + 1], F[f + 2]]
    if (Math.abs(P[i * 3] - p[0]) > .05 || Math.abs(P[i * 3 + 1] - p[1]) > .05 || Math.abs(P[i * 3 + 2] - p[2]) > .05) continue
    const a = sub(i, [0, 0, 0]), ab = sub(j, a), ac = sub(k, a), ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]]
    const d00 = dot(ab, ab), d01 = dot(ab, ac), d11 = dot(ac, ac), d20 = dot(ap, ab), d21 = dot(ap, ac), den = d00 * d11 - d01 * d01 || 1e-20
    let v = (d11 * d20 - d01 * d21) / den, w = (d00 * d21 - d01 * d20) / den
    v = Math.max(0, v); w = Math.max(0, w); if (v + w > 1) { const s = v + w; v /= s; w /= s }
    best = Math.min(best, Math.hypot(ap[0] - v * ab[0] - w * ac[0], ap[1] - v * ab[1] - w * ac[1], ap[2] - v * ab[2] - w * ac[2]))
  }
  return best
}

test('each head surface is closed, of the size asked for, and in the ledger with the part it was made from', () => {
  let packed = 0
  for (const k of ANIMAL) {
    const text = read(`hide-parts/${k}.json`), h = unpackHide(hide(k))
    assert.equal(sha(text), ledger.hides[k], k)
    assert.equal(hide(k).from, sha(read(`parts/${k}.json`)), k)
    assert.ok(h.P.every(Number.isFinite))
    assert.ok(h.F.length / 3 >= 6000 && h.F.length / 3 <= 10000, `${k}: ${h.F.length / 3} triangles`)
    assert.equal(openEdges(h.P, h.F), 0, k + ' has a hole')
    packed += gzipSync(text, { level: 9 }).length
  }
  assert.ok(packed < .6e6, `${packed} bytes gzipped`)
})

test('standard pose: the neck has no open rim and no bone comes through the hide', t => checkCover(t, () => 0))
test('animal jaws stay under the hide at 20 degrees and at each estimated limit', async t => {
  await checkCover(t, () => 20)
  await checkCover(t, k => JAW[k])
})

async function checkCover(t, angle) {
  const said = []
  for (const k of ANIMAL) {
    const degrees = angle(k)
    const m = await run({ head: { kind: k } }, 'hide', 'man', 'pose/stand', degrees ? { jaw: [degrees] } : undefined)
    const skin = m.geo.skin, B = m.geo.bones
    assert.ok(skin.P.every(Number.isFinite) && skin.N.every(Number.isFinite), k)
    // the corners added to the made skin (neck and head) close up
    const human = await run({}, 'hide'), first = human.geo.skin.P.length / 3
    assert.equal(openEdges(skin.P, skin.F, first), 0, k + ': open rim at the neck or head')
    const P = posed(m.matrices, skin), Q = posed(m.matrices, B), h = hide(k), hard = unpackHide(h).hard, p = part(k)
    // which corners of the made bones to check: the neck, and the skull and jaw without teeth, tusks, horns and what stands in the mouth
    const { made } = await made_(k)
    let worst = 0, checked = 0
    for (const piece of made.info.pieces) {
      const own = piece.animal && (piece.kind === 'skull' || piece.kind === 'jaw'), neck = /^(vertebra|facet)$/.test(piece.kind) && piece.level?.[0] === 'C'
      if (!own && !neck) continue
      const skip = new Set()
      if (own) for (let n = 0; n < piece.tris; n++) if (hard[piece.kind][n >> 3] & 1 << (n & 7)) for (let c = 0; c < 3; c++) skip.add(made.bones.F[piece.tri + n * 3 + c])
      // At an opening, check every eligible skull and jaw corner, not just the resting sample.
      const stride = degrees && own ? 1 : 3
      for (let i = piece.start; i < piece.start + piece.count; i += stride) {
        if (skip.has(i)) continue
        const q = [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]]
        // the walls of the eye sockets are behind the eyeballs
        if (own && m.eyes.some(e => Math.hypot(q[0] - e.at[0], q[1] - e.at[1], q[2] - e.at[2]) < p.eyes.r * 2.4)) continue
        checked++
        if (inside(q, P, skin.F)) continue
        const d = away(q, P, skin.F, .001)
        if (d > .001) worst = Math.max(worst, d)
      }
    }
    said.push(`${k} ${degrees}° ${checked} corners, worst ${(worst * 1000).toFixed(1)} mm`)
    assert.ok(worst <= .001, `${k} ${degrees}°: bone ${(worst * 1000).toFixed(1)} mm through the hide`)
  }
  t.diagnostic(said.join('; '))
}

async function made_(kind) {
  const { build } = await import('../load.mjs')
  return { made: build('man', { head: { kind } }) }
}

test('human heads are drawn exactly as before the hides came', async () => {
  const cases = { std: {}, big: { head: { size: 1.6 }, jaw: { open: 25 }, eyes: { size: 2 } }, arms: { arms: { pairs: 2 }, fingers: { count: 3 }, cervical: { count: 10 } }, seed: randomRecipe(4242) }
  const before = { 'std:bones': 'e97916981bfa8977', 'std:hide': '122a6db1ca13732b', 'big:bones': '1d2467259930f46f', 'big:hide': 'a3519b9d211823b9', 'arms:bones': 'b58613ce5992d7cd', 'arms:hide': '9b700fe33f1b01e8', 'seed:bones': '1aca5ddd1faae203', 'seed:hide': '4d8c860341298977' }
  for (const [name, r] of Object.entries(cases)) for (const look of ['bones', 'hide']) {
    const m = await run(r, look), h = createHash('sha256')
    for (const k of ['bones', 'skin', 'lids', 'teeth', 'eyes', 'shown']) if (m.geo[k]) for (const a of ['P', 'N', 'J', 'W', 'F', 'extra']) if (m.geo[k][a]) h.update(k + a).update(new Uint8Array(m.geo[k][a].buffer, m.geo[k][a].byteOffset, m.geo[k][a].byteLength))
    assert.equal(h.digest('hex').slice(0, 16), before[`${name}:${look}`], `${name} ${look}`)
  }
})

test('knobs at their ends and random seeds: no NaN', async () => {
  const fine = (m, what) => { for (const g of ['skin', 'lids', 'shown', 'eyes']) if (m.geo[g]) assert.ok(m.geo[g].P.every(Number.isFinite) && m.geo[g].N.every(Number.isFinite), `${what}: ${g}`); assert.ok(m.matrices.every(Number.isFinite), what) }
  for (const k of ANIMAL) {
    fine(await run({ head: { kind: k, size: 1.8, tall: 1.5, wide: .7, deep: 1.5 }, jaw: { open: 40, long: 1.6, wide: 1.5, size: 1.4 }, eyes: { size: 3, gap: 1.8, bulge: 1, shape: -1 } }), k + ' big')
    fine(await run({ head: { kind: k, size: .7 }, eyes: { size: .3, gap: .7, shape: 1, show: 0 }, cervical: { count: 2 }, tail: { length: 3, thick: 2.5 }, feet: { kind: 'hoof' }, horns: { kind: 'antlers' } }, 'both'), k + ' small')
  }
  const rows = ['pose/stand', 'pose/1', 'pose/23', 'pose/25']
  for (let n = 0; n < 16; n++) {
    const seed = 100000 + n * 7919
    fine(await run(randomRecipe(seed), n % 2 ? 'both' : 'hide', n % 3 ? 'man' : 'woman', rows[n % 4]), 'seed ' + seed)
  }
})

test('the pose moves the lower lip and blends the cheeks while the upper face stays on the skull', async t => {
  for (const kind of ANIMAL) {
    // The shape control has already opened the jaws a little. Posing must not apply it twice.
    const recipe = { head: { kind }, jaw: { open: 6 } }
    const rest = await run(recipe), bent = await run(recipe, 'hide', 'man', 'pose/stand', { jaw: [18] })
    const a = rest.geo.skin, b = bent.geo.skin, jaw = bent.matrices.length / 16 - 3
    assert.deepEqual(b.P, a.P, kind + ': pose changes bindings, not the rest shape')
    assert(!a.J.includes(jaw))
    const P = posed(rest.matrices, a), Q = posed(bent.matrices, b), h = unpackHide(hide(kind))
    // With no tail or horn rims, the head is the last mesh appended.
    const first = b.P.length / 3 - h.w.length
    let mixed = 0, fixed = 0, moved = 0
    for (let i = 0; i < h.w.length; i++) {
      const v = first + i
      let total = 0, share = 0
      for (let k = 4 * v; k < 4 * v + 4; k++) {
        total += b.W[k]
        if (b.J[k] === jaw) share += b.W[k]
      }
      assert.equal(total, 255, kind)
      // No independent motion in the upper skull. Every other vertex must be
      // on the segment between the rigid head and the rotated lower jaw.
      if (h.P[i * 3 + 1] > .03) assert.equal(share, 0, kind + ': high skull weight')
      const j = 3 * v, delta = Math.hypot(Q[j] - P[j], Q[j + 1] - P[j + 1], Q[j + 2] - P[j + 2])
      for (let d = 0; d < 3; d++) {
        const k = 16 * jaw + d, M = bent.matrices
        const turned = M[k] * b.P[j] + M[k + 4] * b.P[j + 1] + M[k + 8] * b.P[j + 2] + M[k + 12]
        assert(Math.abs(P[j + d] + (turned - P[j + d]) * share / 255 - Q[j + d]) < 1e-6, kind)
      }
      if (!share) { assert(delta < 1e-6, kind + ': upper face moved'); fixed++ }
      else if (share < 255) mixed++
      else moved = Math.max(moved, delta)
    }
    assert(fixed && mixed && moved > .01, kind)
    t.diagnostic(kind + ': ' + fixed + ' fixed, ' + mixed + ' blended, lower jaw max ' + (moved * 1000).toFixed(1) + ' mm')
  }
})
