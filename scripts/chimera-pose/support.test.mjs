// node --test scripts/chimera-pose/support.test.mjs   (pass lines 1-7 of BRIEF-MO1-SUPPORT.md)
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { support, measure, KEYS } from './support.js'

const J = f => JSON.parse(fs.readFileSync(new URL('../pose-studio/page/' + f, import.meta.url)))
const rig = J('rig.json'), bodies = Object.fromEntries(['man', 'woman'].map(s => [s, measure(J(`body-${s}.json`), rig[s])]))
const S = [1, 2, 3]
const at = (o, key) => { const [a, s] = key.split('.'); return s ? o[a][s] : a === 'pelvis' && typeof o[a] === 'object' ? o[a].size : o[a] }
const numbers = o => typeof o === 'number' ? [o] : Object.values(o).flatMap(numbers)

test('line 1: standard body has thickness 1 and burden 1', () => {
  for (const b of Object.values(bodies)) for (const s of S) for (const r of [{}, { head: { size: 1 }, clavicle: { length: 1 }, ribs: { pairs: 12 } }]) {
    const o = support(r, b, { s })
    for (const v of numbers(o.sizes)) assert.ok(Math.abs(v - 1) <= 1e-6, `size ${v}`)
    for (const v of [...numbers(o.loads), ...numbers(o.stress)]) assert.ok(Math.abs(v - 1) <= 1e-6, `load ${v}`)
    assert.equal(o.status, 'ok')
    assert.ok(Math.abs(o.mass.total - 70) < 1e-9)
  }
})

test('weight follows volume: head x3 is 27 times as heavy', () => {
  const a = support({}, bodies.man), b = support({ head: { size: 3 } }, bodies.man)
  assert.ok(Math.abs(b.mass.parts.head / a.mass.parts.head - 27) < 1e-9)
})

test('line 2: what reaches the soles is the body weight', () => {
  for (const b of Object.values(bodies)) for (let n = 0; n < 200; n++) {
    const o = support(full(n), b), sum = Object.values(o.mass.parts).reduce((x, y) => x + y)
    assert.ok(Math.abs((o.sole.L + o.sole.R) / sum - 1) < .001)
    assert.ok(Math.abs(o.mass.total / sum - 1) < .001)
  }
})

test('line 3: head 1 to 4 only adds thickness, without steps', () => {
  for (const b of Object.values(bodies)) for (const s of S) {
    const row = size => {
      const o = support({ head: { size } }, b, { s }), z = o.sizes
      // the foot may grow longer too: its absolute thickness is what must not shrink
      return [z.cervical, z.thoracic, z.lumbar, z.skin.trunk, z.femur.L, z.shank.L, z.foot.L * z.footLength, z.pelvis.size, z.pelvis.width]
    }
    let was = row(1)
    for (let i = 101; i <= 400; i++) {
      const now = row(i / 100)
      now.forEach((v, k) => {
        assert.ok(v >= was[k] - 2e-5, `s=${s} head ${i / 100} column ${k} went down ${was[k]} -> ${v}`)
        assert.ok(v - was[k] < .06, `s=${s} head ${i / 100} column ${k} jumped ${was[k]} -> ${v}`)
      })
      was = now
    }
    assert.ok(was[0] > 1 && was[1] > 1 && was[4] > 1)
    for (const size of [.3, .5, .8]) for (const v of numbers(support({ head: { size } }, b, { s }).sizes)) assert.ok(v >= 1)
  }
})

test('line 4: clavicle x2 thickens the clavicle, neck and legs within 1 %', t => {
  for (const [sex, b] of Object.entries(bodies)) for (const s of S) for (const length of [2, { L: 2 }]) {
    const z = support({ clavicle: { length } }, b, { s }).sizes
    assert.ok(z.clavicle.L > 1.01)
    const others = { cervical: z.cervical, femurL: z.femur.L, femurR: z.femur.R, shankL: z.shank.L, shankR: z.shank.R }
    for (const [k, v] of Object.entries(others)) assert.ok(Math.abs(v - 1) <= .01, `${sex} s=${s} ${k} ${v}`)
    if (length === 2) t.diagnostic(`${sex} s=${s}: clavicle ${z.clavicle.L.toFixed(3)}, largest of neck/legs ${Math.max(...Object.values(others)).toFixed(4)}`)
  }
})

test('line 5: calculating again changes nothing', () => {
  for (const b of Object.values(bodies)) for (let n = 0; n < 200; n++) for (const r of [some(n), full(n)]) {
    const o = support(r, b)
    const start = {}; for (const key of KEYS) start[key] = at(o.sizes, key)
    const again = support(r, b, { start })
    for (const [i, v] of numbers(again.sizes).entries()) assert.ok(Math.abs(v / numbers(o.sizes)[i] - 1) < .001, `recipe ${n}`)
    assert.equal(again.status, o.status)
    // and the result really is in balance: nothing is left above the allowed stress unless it is reported
    for (const key of KEYS) if (!o.over.includes(key) && !o.short.includes(key)) assert.ok(at(o.stress, key) <= 2 * 1.002, `recipe ${n} ${key} ${at(o.stress, key)}`)
  }
})

test('line 6: 200 random bodies all end; count of cannot', t => {
  for (const [name, make] of [['2-4 knobs', some], ['all knobs', full]]) for (const [sex, b] of Object.entries(bodies)) for (const s of S) {
    const cannot = [], short = []
    for (let n = 0; n < 200; n++) {
      const o = support(make(n), b, { s })
      assert.ok(!o.notes.includes('not settled'), `${name} ${n} not settled`)
      for (const v of [...numbers(o.sizes), ...numbers(o.loads), ...numbers(o.stress), o.mass.total]) assert.ok(Number.isFinite(v), `${name} ${n}`)
      if (o.status === 'cannot') cannot.push(n)
      if (o.short.length) short.push(n)
    }
    t.diagnostic(`${name} ${sex} s=${s}: cannot ${cannot.length}/200, hand-set thickness too small ${short.length}/200`)
    if (s === 2 && (sex === 'man' || name === '2-4 knobs')) t.diagnostic(`  cannot list: ${cannot.join(' ')}`)
  }
})

test('line 7: one calculation within 2 ms', t => {
  const b = bodies.man, list = [...Array(200).keys()].flatMap(n => [some(n), full(n)])
  for (const r of list) support(r, b) // warm up
  const ms = list.map(r => { let best = Infinity; for (let i = 0; i < 3; i++) { const a = performance.now(); support(r, b, { s: 1 }); best = Math.min(best, performance.now() - a) } return best }).sort((x, y) => x - y)
  t.diagnostic(`median ${ms[200].toFixed(3)} ms, slowest ${ms.at(-1).toFixed(3)} ms`)
  assert.ok(ms.at(-1) < 2)
})

test('hand-set thickness is kept and reported; support off leaves the shape alone', () => {
  const r = { clavicle: { length: 3 } }
  const o = support(r, bodies.man, { fixed: { 'clavicle.L': 1.1 } })
  assert.equal(o.sizes.clavicle.L, 1.1); assert.deepEqual(o.short, ['clavicle.L']); assert.ok(o.sizes.clavicle.R > 1.1)
  const thin = support({ head: { size: 3 }, thigh: { thick: .5 } }, bodies.man)
  assert.equal(thin.sizes.femur.L, 1); assert.ok(thin.short.includes('femur.L'))
  const off = support({ head: { size: 3 } }, bodies.man, { support: false })
  for (const v of numbers(off.sizes)) assert.equal(v, 1)
  assert.ok(off.loads.cervical > 10 && off.status === 'ok')
})

// ---- seeded random recipes inside the ranges of the table in BRIEF-MO1.md
function seeded(seed) { let a = seed + 0x9e3779b9; return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x ^= x + Math.imul(x ^ x >>> 7, 61 | x); return ((x ^ x >>> 14) >>> 0) / 4294967296 } }
function knobs(R) {
  const f = (a, b) => a + (b - a) * R(), n = (a, b) => Math.floor(f(a, b + 1)), pair = (a, b) => ({ L: f(a, b), R: f(a, b) }), limb = () => ({ length: pair(.3, 3), thick: pair(.3, 3) })
  return [
    ['head', () => ({ size: f(.3, 4) })], ['head', () => ({ tall: f(.5, 2.5), wide: f(.5, 2.5), deep: f(.5, 2.5) })],
    ['jaw', () => ({ size: f(.4, 3), long: f(.4, 3), wide: f(.4, 3), open: f(0, 60) })],
    ['cervical', () => ({ count: n(1, 30), length: f(.5, 3) })], ['clavicle', () => ({ length: pair(.3, 3) })],
    ['ribs', () => ({ pairs: n(0, 24), mode: R() < .5 ? 'pack' : 'extend', width: f(.5, 2), depth: f(.5, 2) })],
    ['lumbar', () => ({ count: n(1, 15), length: f(.5, 3) })], ['upperArm', limb], ['forearm', limb], ['thigh', limb], ['shank', limb],
    ['hand', () => ({ size: pair(.3, 4) })], ['foot', () => ({ size: pair(.3, 4) })], ['fingers', () => ({ length: pair(.3, 4) })], ['pelvis', () => ({ width: f(.5, 2) })]
  ]
}
/** Every knob at once: far wilder than the screen's random button, a stress test. */
function full(seed) { const r = {}; for (const [k, v] of knobs(seeded(seed))) r[k] = { ...r[k], ...v() }; return r }
/** 2 to 4 knobs changed, as the random button of the brief does. */
function some(seed) {
  const R = seeded(seed + 1000), list = knobs(R), r = {}
  for (let i = 2 + Math.floor(R() * 3); i > 0; i--) { const [k, v] = list.splice(Math.floor(R() * list.length), 1)[0]; r[k] = { ...r[k], ...v() } }
  return r
}
