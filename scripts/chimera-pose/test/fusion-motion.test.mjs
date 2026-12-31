import test from 'node:test'
import assert from 'node:assert/strict'
import { breeds, breedId, presetFusion, signature, exchange, options, stations, knobs } from '../out/page/fusion.js'
import { animalLayout } from '../out/page/quad-engine.js'
import { quadSolve } from '../out/page/quad-rig.js'
import { describeRig } from '../out/page/rig-ports.js'
import { readWild } from '../out/page/lineage.js'
import { parseEdit, mirrorEdit } from '../out/page/pose-format.js'
import { W } from '../out/page/words.js'

// Walk the actual exchange path: torso determines valid faces, bases and limbs.
function* configurations(w, keys = Object.keys(stations)) {
  if (!keys.length) { yield w; return }
  const [key, ...rest] = keys
  for (const choice of options(w, key)) {
    const next = exchange(w, key, choice)
    assert.equal(next?.[key], choice, signature(w) + ' ' + key)
    yield* configurations(next, rest)
  }
}

const layout = w => animalLayout(w, 'plate')
const at = (q, id) => q.dots.find(d => d.id === id).at
const distance = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2])

// Match ui.js's URL fragment. readWild and parseEdit are the two production
// decoders that affect the shape and motion; no DOM or engine load required.
function roundTrip(w, e) {
  const code = Buffer.from(JSON.stringify({r:{}, w, e})).toString('base64url')
  assert.ok(code.length <= 6000)
  const url = new URL('https://example.invalid/#m=' + code)
  const state = JSON.parse(Buffer.from(url.hash.slice(3), 'base64url').toString())
  const body = readWild(state.w), edit = parseEdit(state.e) ?? {}
  assert.deepEqual(body, w)
  assert.deepEqual(Object.keys(edit), Object.keys(e))
  for (const [id, angles] of Object.entries(e)) {
    // Preset selection compares JSON, even after a link is loaded.
    assert.equal(edit[id].length, angles.length)
    assert.equal(JSON.stringify(edit[id]),JSON.stringify(angles),id)
  }
  return {body, edit}
}

function checkAngles(l, e, label) {
  for (const [id, angles] of Object.entries(e)) {
    if (id === 'root') {
      assert.ok(angles.length === 3 && angles.every(v => Number.isFinite(v) && Math.abs(v) <= 2))
      continue
    }
    assert.ok(l.moves[id] && angles.length <= l.moves[id].length, label + ' ' + id)
    angles.forEach((v,i) => {
      const [,,lo,hi] = l.moves[id][i]
      assert.ok(v >= lo && v <= hi, label + ' ' + id + '[' + i + ']=' + v)
    })
  }
}

function checkControls(l, label) {
  const ports = describeRig(l)
  for (const side of ['L','R']) {
    assert.equal(!!ports['wing'+side], l.w.wings !== 'none')
    assert.equal(!!ports['auxRoot'+side], l.w.limbs !== 'none')
    assert.equal(!!ports['nape'+side], l.w.heads === 'three')
  }
  for (const id of l.ids) {
    const axes = l.moves[id]
    assert.ok(l.names[id] && axes.length >= 1 && axes.length <= 3, label + ' ' + id)
    assert.ok(parseEdit({[id]:[1]})?.[id], id)
    for (const [key,axis,lo,hi] of axes) {
      assert.equal((l.words[key] ?? W.moves[key])?.length, 3, key)
      assert.ok(Number.isFinite(lo) && Number.isFinite(hi) && lo <= 0 && hi > 0, label + ' ' + key)
      assert.ok(Array.isArray(axis) ? Math.abs(Math.hypot(...axis)-1)<1e-6 : /^-?[xyz]$/.test(axis), id)
    }
  }
}

function checkPoses(l, label) {
  assert.equal(l.poses.length, 6)
  const distinct = []
  for (const {e,name} of l.poses) {
    assert.ok(name)
    checkAngles(l, e, label + ' ' + name)
    const {body,edit} = roundTrip(l.w, e)
    assert.deepEqual(mirrorEdit(mirrorEdit(edit)) ?? {}, edit)
    const original = quadSolve(l, {e}).matrices
    const replay = quadSolve(layout(body), {e:edit}).matrices
    assert.ok(original.every(Number.isFinite))
    assert.equal(original.length, 16*l.ids.length)
    assert.ok(original.every((x,i) => Math.abs(x-replay[i]) < 1e-6), label + ' ' + name)
    assert.ok(!distinct.some(m => m.every((x,i) => x===original[i])), label + ' duplicate ' + name)
    distinct.push(original)
  }
}

function checkDrags(l, label) {
  const rest = quadSolve(l)
  for (const [id,base] of Object.entries(l.handles)) {
    const start = at(rest,id)
    // A small outward/backward pull on a nearly straight extra claw
    // used to reject the full solver step and leave the whole arm frozen.
    const to = start.map((v,i) => v + [id.endsWith('R') ? -.034 : .034, .027, -.019][i])
    const q = quadSolve(l, {drag:{id,to,limits:true}})
    assert.ok(distance(at(q,id),to) < distance(start,to), label + ' ' + id)
    checkAngles(l, q.edit, label)
    assert.deepEqual(quadSolve(l,{e:parseEdit(q.edit)}).matrices, q.matrices)
    // Even the orientation of an unrelated bone must remain unchanged.
    const branch = new Set(l.chains.filter(path => path.includes(base)).flatMap(path => path.slice(path.indexOf(base))))
    for (let i=0;i<l.ids.length;i++) {
      if (branch.has(l.ids[i])) continue
      for (let j=16*i;j<16*i+16;j++) {
        if (q.matrices[j] !== rest.matrices[j]) assert.fail(label + ' ' + id + ' moved ' + l.ids[i])
      }
    }
  }
}

test('fusion · six presets replay their links on rebuilt rigs', () => {
  assert.equal(Object.keys(breeds).length, 6)
  for (const id of Object.keys(breeds)) {
    const {w} = presetFusion(id)
    assert.equal(breedId(w), id)
    const l = layout(w)
    checkControls(l, id)
    checkPoses(l, id)
    checkDrags(l, id)
  }
})

test('fusion · shape limits and both angle limits survive complete joint links', () => {
  const keys = Object.keys(knobs)
  for (const id of Object.keys(breeds)) {
    for (let mask=0;mask<2**keys.length;mask++) {
      const {w} = presetFusion(id)
      keys.forEach((k,i) => { w[k] = mask & (1 << i) ? 1.25 : .75 })
      const l = layout(w)
      describeRig(l)
      for (const bound of [2,3]) {
        const e = Object.fromEntries(l.ids.map(j => [j,l.moves[j].map(m => m[bound])]))
        const {body,edit} = roundTrip(w,e)
        const matrices = quadSolve(l,{e}).matrices
        assert.ok(matrices.every(Number.isFinite), id)
        assert.deepEqual(quadSolve(layout(body),{e:edit}).matrices, matrices)
      }
    }
  }
})

test('fusion · all exchangeable rigs keep joint ranges, URLs and independent branches', () => {
  const seen = new Set()
  for (const w of configurations(presetFusion('griffin').w)) {
    const label = signature(w), l = layout(w)
    assert.ok(!seen.has(label), label)
    seen.add(label)
    checkControls(l, label)
    checkPoses(l, label)
    checkDrags(l, label)
  }
  // Two four-legged frames, five heads and three limb choices. The human
  // frame has six heads and two limb choices. All share 2 bases × 3 wings × 2 head counts.
  assert.equal(seen.size, (2*5*3+6*2)*2*3*2)
})
