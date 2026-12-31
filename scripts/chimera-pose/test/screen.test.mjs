// What the screen relies on: the engine (page/engine.js) and the longer neck under a big head. Needs node build-page.mjs first.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { build, source, Body, SAMPLES, randomRecipe, parseRecipe, SCHEMA } from '../load.mjs'
import { prepare, HIDE_IDS } from '../out/page/hide.js'
import { createEngine } from '../out/page/engine.js'

const data = new URL('../out/site/data/', import.meta.url), read = f => readFileSync(new URL(f, data))
const rows = JSON.parse(gunzipSync(read('poses.bin'))), row = id => rows.find(r => r.id === id)
let answer
const run = createEngine(m => answer(m)), ask = job => new Promise(done => { answer = done; run(job) })
let id = 0
const job = (sex, recipe, pose, more = {}) => ask({ type: 'job', id: ++id, sex, recipe, on: true, s: 2, row: row(pose), skin: true, have: '', ...more })
const lowest = (M, P, J, W) => { let lo = Infinity; for (let i = 0; i < P.length / 3; i++) { let y = 0, t = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (W[k]) { const m = J[k] * 16; t += W[k]; y += W[k] * (M[m + 1] * P[i * 3] + M[m + 5] * P[i * 3 + 1] + M[m + 9] * P[i * 3 + 2] + M[m + 13]) } lo = Math.min(lo, y / t) } return lo }

for (const sex of ['man', 'woman']) {
  test('engine loads ' + sex, async () => assert.equal((await ask({ type: 'load', sex, gz: read(sex + '.bin'), animals: read('animals.bin') })).type, 'loaded'))
  test('line 5: feet on the floor, ' + sex, async t => {
    let most = 0
    for (const s of SAMPLES) for (const pose of ['pose/stand', 'pose/squat', 'pose/armsup', 'pose/oneleg', 'pose/1']) {
      const r = await job(sex, s.recipe, pose)
      assert.equal(r.type, 'result', r.message)
      most = Math.max(most, Math.abs(lowest(r.matrices, r.geo.skin.P, r.geo.skin.J, r.geo.skin.W) + r.air - r.box[1] - r.air))
    }
    t.diagnostic(`${sex}: lowest skin corner at most ${(most * 1000).toFixed(2)} mm from the floor`)
    assert(most <= .003)
  })
  test('the standard skin keeps the weights the studio code gives it, ' + sex, async () => {
    const r = await job(sex, {}, 'pose/stand'), m = build(sex, {}), body = new Body(m.data, m.rig), p = m.data.parts.find(p => p.name === 'skin' && p.face), J = p.J.slice(), W = p.W.slice()
    body.ease(J, W, p.P, p.F)
    assert.deepEqual(r.geo.skin.W, W)
    for (let i = 0; i < J.length; i++) if (W[i]) assert.equal(r.geo.skin.J[i], J[i])
  })
  test('closed hands on made hands, ' + sex, async () => {
    for (const recipe of [{ hand: { size: .3 } }, { hand: { size: 3 } }, { fingers: { length: 4 } }]) for (const r of rows.filter(r => r.fist).slice(0, 5)) assert.equal((await job(sex, recipe, r.id)).type, 'result')
  })
  test('skin weights stay whole on made bodies, ' + sex, async () => {
    for (const recipe of [...SAMPLES.map(s => s.recipe), ...Array.from({ length: 20 }, (_, i) => randomRecipe(i))]) {
      const r = await job(sex, recipe, 'pose/stand'), { W } = r.geo.skin
      for (let i = 0; i < W.length; i += 4) assert(Math.abs(W[i] + W[i + 1] + W[i + 2] + W[i + 3] - 255) <= 2, JSON.stringify(recipe))
    }
  })
  test('the chin clears the collar bones, ' + sex, t => {
    for (const recipe of [...SAMPLES.map(s => s.recipe), { head: { size: 3 } }, { head: { size: 4 } }, { jaw: { size: 3 } }]) {
      const m = build(sex, recipe), P = m.bones.P
      let chin = Infinity, collar = -Infinity, front = -Infinity
      for (const p of m.info.pieces) if (p.kind === 'collarbone') for (let i = p.start; i < p.start + p.count; i++) front = Math.max(front, P[i * 3 + 2])
      // an animal's long snout or tusks may hang lower well in front of the chest or out to the side (the rule of make.js)
      const clear = i => m.info.animal && (P[i * 3 + 2] > front + .03 || Math.abs(P[i * 3]) > .2)
      for (const p of m.info.pieces) for (let i = p.start; i < p.start + p.count; i++) {
        if (/^(skull|jaw|lowtooth|uptooth)$/.test(p.kind) && !clear(i)) chin = Math.min(chin, P[i * 3 + 1])
        if (p.kind === 'collarbone') collar = Math.max(collar, P[i * 3 + 1])
      }
      assert(chin - collar > .005 || m.info.neck.short > 0, `${JSON.stringify(recipe)}: ${(chin - collar) * 1000} mm`)
    }
    const big = build(sex, { head: { size: 3 } }).info.neck
    t.diagnostic(`${sex}: head 3x, neck factor ${big.stretch.toFixed(2)}, head ${(big.lift * 100).toFixed(1)} cm higher`)
    assert.equal(build(sex, {}).info.neck.stretch, 1)
  })
}

test('eyes: recipes, and old seeds keep their skeleton', () => {
  for (const bad of [{ eyes: { size: 3.1 } }, { eyes: { size: .2 } }, { eyes: { shape: 1.5 } }, { eyes: { bulge: -.1 } }, { eyes: { kind: 'star' } }, { eyes: { iris: 'gold' } }, { eyes: { show: 2 } }, { eyes: { lashes: 1 } }, { eyes: { size: { X: 1 } } }]) assert.throws(() => parseRecipe(bad), JSON.stringify(bad))
  const old = parseRecipe({ head: { size: 2 } })
  assert.deepEqual(old.eyes, { show: 1, size: { L: 1, R: 1 }, shape: { L: 0, R: 0 }, bulge: { L: 0, R: 0 }, gap: 1, pupil: { L: 1, R: 1 }, kind: 'slit', iris: 'amber' })
  const full = { eyes: { show: 0, size: { L: 2, R: .5 }, shape: -1, bulge: 1, gap: 1.8, pupil: .4, kind: 'bar', iris: 'ice' } }
  assert.deepEqual(parseRecipe(parseRecipe(full)), parseRecipe(full))
  // the eyes are drawn after the body: without them a seed gives what it gave before they existed
  const before = JSON.parse(readFileSync(new URL('seeds.json', import.meta.url)))
  before.forEach((recipe, n) => { const r = randomRecipe(n); delete r.eyes; assert.deepEqual(r, recipe, 'seed ' + n) })
})

test('a link carries body, look and colour; old links stay valid', () => {
  const ui = readFileSync(new URL('../page/ui.js', import.meta.url), 'utf8'), from = ui.indexOf('function tidy('), to = ui.indexOf('const store = {')
  const { encode, decode, tidy } = new Function('SCHEMA', 'SAMPLES', 'parseRecipe', 'HIDE_IDS', ui.slice(from, to) + 'return { encode, decode, tidy }')(SCHEMA, SAMPLES, parseRecipe, HIDE_IDS)
  const state = { r: tidy({ head: { size: 2 }, eyes: { size: { L: 2, R: .5 }, kind: 'round', iris: 'red', show: 0 } }), x: 'woman', p: 'pose/squat', o: 0, s: 2.5, k: 'hide', c: 'rust' }
  assert.deepEqual(decode(encode(state)), state)
  assert.deepEqual(tidy(parseRecipe(state.r)), state.r)
  const old = decode(encode({ r: { head: { size: 2 } }, x: 'man', p: 'pose/stand', o: 1, s: 2 }))
  assert.deepEqual(old, { r: { head: { size: 2 } }, x: 'man', p: 'pose/stand', o: 1, s: 2, k: 'both', c: 'stone' })
  assert.equal(decode(encode({ ...state, k: 'skin', c: 'pink' })).k, 'both')
  assert.equal(decode(encode({ ...state, r: { eyes: { size: 9 } } })), null)
})

for (const sex of ['man', 'woman']) test('the hide look: builds on made bodies with whole numbers, ' + sex, async () => {
  for (const recipe of [{}, { eyes: { size: 3 } }, { eyes: { size: .3, shape: 1 } }, { eyes: { size: 3, shape: -1, bulge: 1 } }, { eyes: { show: 0 } }, { jaw: { open: 60 } }, ...SAMPLES.map(s => s.recipe)]) {
    const r = await job(sex, recipe, 'pose/stand', { look: 'hide' })
    assert.equal(r.type, 'result', r.message)
    // an animal head has lids over its own sockets and no human teeth; its teeth and horns stay in sight
    const animal = !!recipe.head?.kind && recipe.head.kind !== 'human'
    for (const g of [r.geo.skin, r.geo.eyes, r.geo.lids, ...(animal ? [r.geo.shown] : [])]) for (const x of g.P) assert(Number.isFinite(x), JSON.stringify(recipe))
    assert.ok(r.geo.lids)
    assert.equal(r.geo.skin.extra.length, r.geo.skin.P.length)
    assert.equal(!!r.geo.teeth, !animal && (recipe.jaw?.open ?? 0) >= 6)
    assert.equal(r.eyes.length, 2)
  }
})

test('the cover of the hide look: trunk always covered, and no detail left on it', () => {
  for (const sex of ['man', 'woman']) {
    const s = source(sex), h = prepare(s.data), part = h.data.parts.find(p => p.name === 'skin' && p.face)
    const q = new Uint16Array(Uint8Array.from(atob(part.p), c => c.charCodeAt(0)).buffer), P = Float64Array.from(q, (v, i) => part.lo[i % 3] + v / 65535 * part.size[i % 3])
    const bone = n => s.data.bones.find(b => b.name === n).head, hip = bone('upperleg01.L'), neck = bone('neck01')
    let seen = 0
    for (let i = 0; i < part.count; i++) {
      const x = Math.abs(P[i * 3]), y = P[i * 3 + 1]
      if (x < .09 && y > hip[1] - .08 && y < neck[1] - .08) { assert(h.attr[i * 3] > .9, `${sex}: bare corner at ${x.toFixed(3)} ${y.toFixed(3)}`); seen++ }
    }
    assert(seen > 500)
  }
})
