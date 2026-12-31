// Added arm pairs and other finger counts.
import test from 'node:test'
import assert from 'node:assert/strict'
import { build, source, solve, skinned, skinOf, parseRecipe, randomRecipe, SAMPLES, Vector3 } from '../load.mjs'
import { run } from './check.mjs'

const at = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const POSES = ['stand', 'armsup', 'squat', 'oneleg', 'lunge']
const CASES = [{ arms: { pairs: 2 } }, { arms: { pairs: 3 } }, { fingers: { count: 2 } }, { fingers: { count: 8 } },
  { arms: { pairs: 3 }, fingers: { count: 7, length: 1.6 }, hand: { size: 1.5 }, upperArm: { length: 1.5, thick: 1.6 } }, { arms: { pairs: 2 }, fingers: { count: 3 }, upperArm: { length: .5 } }]

test('arm and finger recipes', () => {
  for (const bad of [{ arms: { pairs: 0 } }, { arms: { pairs: 4 } }, { arms: { pairs: 1.5 } }, { arms: { count: 2 } }, { fingers: { count: 1 } }, { fingers: { count: 9 } }, { fingers: { count: 5.5 } }]) assert.throws(() => parseRecipe(bad), JSON.stringify(bad))
  const q = parseRecipe({ head: { size: 2 } }); assert.equal(q.arms.pairs, 1); assert.equal(q.fingers.count, 5)
  for (const s of SAMPLES) parseRecipe(s.recipe)
  // seeds shown before arms and fingers existed keep their body; later ones may pick them
  let arms = 0, fingers = 0
  for (let n = 0; n < 10000; n++) { const r = randomRecipe(n); assert(!r.arms && !r.fingers?.count) }
  for (let n = 10000; n < 11000; n++) { const r = parseRecipe(randomRecipe(n)); arms += r.arms.pairs > 1; fingers += r.fingers.count !== 5 }
  assert(arms > 150 && arms < 450 && fingers > 150 && fingers < 450, arms + ' ' + fingers)
})

test('one pair and five fingers give the very same body as leaving them out', () => {
  for (const who of ['man', 'woman']) for (const r of [{}, { head: { size: 2 }, fingers: { length: 2 } }]) {
    const a = build(who, r), b = build(who, { ...r, arms: { pairs: 1 }, fingers: { ...r.fingers, count: 5 } })
    assert.deepEqual(a.bones, b.bones); assert.deepEqual(a.data, b.data); assert.equal(a.info.limbs, null); assert.equal(b.info.limbs, null)
    assert.deepEqual(skinOf(a), skinOf(b)); assert(a.bones.J instanceof Uint8Array)
  }
})

/** Edges used by one triangle only, corners at the same place taken as one. */
function open(P, F) {
  const key = i => Math.round(P[i * 3] * 2e4) + ',' + Math.round(P[i * 3 + 1] * 2e4) + ',' + Math.round(P[i * 3 + 2] * 2e4), edges = new Map()
  for (let f = 0; f < F.length; f += 3) for (let c = 0; c < 3; c++) {
    const i = F[f + c], a = key(i), b = key(F[f + (c + 1) % 3]); if (a === b) continue
    const k = a < b ? a + '|' + b : b + '|' + a, e = edges.get(k); if (e) e.n++; else edges.set(k, { i, n: 1 })
  }
  return [...edges.values()].filter(e => e.n === 1).map(e => e.i)
}

/** The corners of the surfaces that carry finger bones of the new hands. */
function parts(sk, L) {
  const key = i => Math.round(sk.P[i * 3] * 2e4) + ',' + Math.round(sk.P[i * 3 + 1] * 2e4) + ',' + Math.round(sk.P[i * 3 + 2] * 2e4), up = new Map()
  const find = k => { while (up.get(k) !== undefined && up.get(k) !== k) k = up.get(k); return k }
  for (let f = 0; f < sk.F.length; f += 3) for (const c of [1, 2]) { const a = find(key(sk.F[f])), b = find(key(sk.F[f + c])); up.set(a, a); if (a !== b) up.set(b, a) }
  const fingers = new Set(), all = []
  for (let i = 0; i < sk.P.length / 3; i++) if (L.names[sk.J[i * 4]].startsWith('fx')) fingers.add(find(key(i)))
  for (let i = 0; i < sk.P.length / 3; i++) if (fingers.has(find(key(i)))) all.push(i)
  return all
}

for (const who of ['man', 'woman']) test('arms and fingers: ' + who, t => {
  const standard = build(who, {}), before = open(skinOf(standard).P, skinOf(standard).F).length, n = skinOf(standard).P.length / 3
  for (const r of CASES) {
    const name = JSON.stringify(r), m = build(who, r), sk = skinOf(m), L = m.info.limbs, pairs = L.pairs, count = L.fingers
    for (const x of [m.bones.P, sk.P]) assert(x.every(Number.isFinite), 'NaN ' + name)
    for (let v = 0; v < sk.P.length / 3; v++) { let sum = 0; for (let k = 0; k < 4; k++) { sum += sk.W[v * 4 + k]; assert(sk.J[v * 4 + k] < L.names.length) } assert.equal(sum, 255, 'weights ' + name) }
    // every pair has the same bones; each hand has the asked number of fingers
    const list = pair => m.info.pieces.filter(p => (p.pair ?? 0) === pair && /collarbone|bladebone|armbone|ulnabone|radiusbone|wrist|finger/.test(p.kind))
    for (let p = 1; p < pairs; p++) assert.deepEqual(list(p).map(x => [x.kind, x.side, x.count]).sort(), list(0).map(x => [x.kind, x.side, x.count]).sort(), 'bones of pair ' + p)
    for (const s of 'LR') assert.equal(list(0).filter(p => p.kind === 'finger' && p.side === s).length, count * 3, 'finger bones ' + name)
    // the skin has no new holes: the open edges beyond the standard's are the buried ends of the roots and, with new hands, the wrists
    const holes = open(sk.P, sk.F), out = holes.filter(i => i >= n && Math.abs(sk.P[i * 3]) >= .2) // out on an arm or a hand
    if (count === 5) { assert.equal(out.length, 0, 'open edges away from the trunk ' + name); assert(holes.length - before <= (pairs - 1) * 2 * 60, 'open edges ' + (holes.length - before)) }
    else {
      // the only ones there: the forearm's end, which must lie on the skin of the new hand (the separate surface with the finger bones)
      const hand = parts(sk, L), far = out.reduce((a, i) => Math.max(a, hand.reduce((b, v) => Math.min(b, dist(at(sk.P, i), at(sk.P, v))), 9)), 0)
      assert(far < .006, `wrist edge ${(far * 1000).toFixed(1)} mm off the hand ${name}`)
    }
    for (const pose of POSES) {
      solve(m, pose)
      const P = skinned(m.body, m.bones.P, m.bones.J, m.bones.W), S = skinned(m.body, sk.P, sk.J, sk.W)
      assert(P.every(Number.isFinite) && S.every(Number.isFinite), 'NaN posed ' + name + ' ' + pose)
      // added arms move as whole arms: their bones keep the distances the first pair's have, joint by joint
      const centre = (p) => { const c = [0, 0, 0]; for (let i = p.start; i < p.start + p.count; i++) for (let k = 0; k < 3; k++) c[k] += P[i * 3 + k] / p.count; return c }
      for (const s of 'LR') {
        const wrists = []
        for (let pair = 0; pair < pairs; pair++) {
          const own = list(pair).filter(p => p.side === s), one = k => own.find(p => p.kind === k)
          const first = list(0).filter(p => p.side === s), first1 = k => first.find(p => p.kind === k)
          for (const [a, b] of [['armbone', 'ulnabone'], ['ulnabone', 'radiusbone']]) assert(Math.abs(dist(centre(one(a)), centre(one(b))) - dist(centre(first1(a)), centre(first1(b)))) < .012, `elbow ${a} ${pose} ${name}`)
          wrists.push(centre(one('ulnabone')))
        }
        // and they do not lie inside each other
        for (let a = 0; a < pairs; a++) for (let b = a + 1; b < pairs; b++) assert(dist(wrists[a], wrists[b]) > .07, `forearms ${a} ${b} ${s} ${pose}: ${(dist(wrists[a], wrists[b]) * 100).toFixed(1)} cm ${name}`)
      }
      // no added hand under the floor
      let low = Infinity, added = Infinity
      for (const p of m.info.pieces) for (let i = p.start; i < p.start + p.count; i++) if (p.pair) added = Math.min(added, P[i * 3 + 1]); else low = Math.min(low, P[i * 3 + 1])
      if (pairs > 1) assert(added > low - .06, `${pose}: an added hand ${((low - added) * 100).toFixed(1)} cm under the body ${name}`)
    }
    t.diagnostic(`${who} ${name}: ${L.names.length} bones, skin ${sk.P.length / 3} corners`)
  }
})

for (const who of ['man', 'woman']) test('the trunk and first arms of a body with added arms, ' + who, t => run(t, who, [{ arms: { pairs: 2 } }, { arms: { pairs: 3 } }, { arms: { pairs: 3 }, ribs: { pairs: 3 } }, { arms: { pairs: 3 }, ribs: { pairs: 24, mode: 'pack' } }, { arms: { pairs: 3 }, clavicle: { length: 2 } }]))

for (const who of ['man', 'woman']) test('seeds 10000 and up with arms and fingers, ' + who, () => {
  let done = 0
  for (let n = 10000; n < 10400 && done < 25; n++) {
    const r = randomRecipe(n); if (!r.arms && !r.fingers?.count) continue
    done++
    const m = build(who, r), sk = skinOf(m); solve(m, 'squat')
    assert(skinned(m.body, sk.P, sk.J, sk.W).every(Number.isFinite), 'seed ' + n)
    assert(skinned(m.body, m.bones.P, m.bones.J, m.bones.W).every(Number.isFinite), 'seed ' + n)
  }
})
