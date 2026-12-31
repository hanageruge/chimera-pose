import test from 'node:test'
import assert from 'node:assert/strict'
import { QUADS } from '../out/page/quad-layout.js'
import { quadPoses } from '../out/page/quad-poses.js'
import { readWild } from '../out/page/lineage.js'
import { run } from './lineage-engine.mjs'

function checkMesh(g, joints) {
  const n = g.P.length / 3
  assert(Number.isInteger(n) && n > 0)
  assert.equal(g.N.length, g.P.length)
  for (const a of [g.P, g.N, g.extra ?? []]) assert(a.every(Number.isFinite))
  assert(g.F.length > 0 && g.F.length % 3 === 0)
  assert(g.F.every(i => Number.isInteger(i) && i >= 0 && i < n))
  assert.equal(g.W.length, n * 4)
  assert.equal(g.J.length, n * 4)
  for (let i = 0; i < g.W.length; i += 4) {
    assert.equal(g.W[i] + g.W[i+1] + g.W[i+2] + g.W[i+3], 255)
    for (let j = i; j < i+4; j++) if (g.W[j]) assert(g.J[j] >= 0 && g.J[j] < joints)
  }
}

function checkCoverage(g, parts, label) {
  // Unreferenced vertices and zero-weight slots cannot provide visible coverage.
  const covered = new Set()
  for (const v of new Set(g.F)) {
    for (let i = 4*v; i < 4*v+4; i++) if (g.W[i] > 0) covered.add(parts[g.J[i]])
  }
  const regions = [['head'], ['neck'], ['body', 'chest'], ['tail1', 'tail2']]
  for (const side of ['L', 'R']) {
    regions.push(['shoulder', 'elbow', 'wrist', 'fingers'].map(k => k + side))
    regions.push(['hip', 'knee', 'ankle', 'toes'].map(k => k + side))
  }
  const missing = regions.filter(region => !region.some(k => covered.has(k)))
  assert.deepEqual(missing, [], label + ' missing weights on ' + missing.map(r => r.join('/')).join(', '))
}

for (const id of ['wolf', 'trike']) test(id + ' – six poses share skin and independent growths survive reload', async () => {
  const { r, w } = QUADS[id]
  const render = (wild, e, have) => run(r, 'hide', 'man', 'pose/stand', e, wild, { have, layer: 'plate' })
  const poses = quadPoses(id === 'trike', w)
  assert.equal(poses.length, 6)
  const base = await render(w, poses[0].e)
  assert(base.report.quad)
  const joints = base.report.parts.length
  checkMesh(base.geo.skin, joints)
  assert.equal(base.geo.nature, undefined)
  const seen = new Set()
  for (const { e } of poses) {
    const m = await render(w, e, base.key)
    assert.equal(m.key, base.key)
    assert.equal(m.geo, undefined)
    assert.equal(m.matrices.length, joints * 16)
    assert(m.matrices.every(Number.isFinite) && m.box.every(Number.isFinite))
    assert(m.samples.length > 0 && m.samples.every(Number.isFinite))
    seen.add(m.matrices.join(','))
  }
  assert.equal(seen.size, poses.length)

  let have = base.key
  const keys = new Set([have])
  for (const nature of ['rock', 'roots', 'crystal']) {
    const wild = { ...w, nature, density: .75, growth: 1 }
    const restored = readWild(JSON.parse(JSON.stringify(wild)))
    assert.deepEqual(restored, wild)
    const m = await render(wild, poses[0].e, have)
    assert(!keys.has(m.key))
    keys.add(m.key)
    assert.deepEqual(m.geo.skin, base.geo.skin)
    assert.deepEqual(m.matrices, base.matrices)
    checkMesh(m.geo.nature, joints)
    checkCoverage(m.geo.nature, m.report.parts, id + ' ' + nature)
    // This is the unadorned base used under each all-over material in the UI.
    const current = await run(r, 'hide', 'man', 'pose/stand', poses[4].e, wild, {layer:'pebble'})
    checkCoverage(current.geo.nature, current.report.parts, id + ' whole ' + nature)
    checkMesh(current.geo.nature,joints)
    const moved = await render(restored, poses[2].e, m.key)
    assert.equal(moved.key, m.key)
    assert.equal(moved.geo, undefined)
    assert.notDeepEqual(moved.matrices, m.matrices)
    // Evict the shape before rebuilding to catch non-deterministic placement.
    const plain = await render(w, poses[0].e, m.key)
    assert.equal(plain.key, base.key)
    assert.equal(plain.geo.nature, undefined)
    const again = await render(restored, poses[2].e, plain.key)
    assert.equal(again.key, m.key)
    assert.deepEqual(again.geo.nature, m.geo.nature)
    have = again.key
  }
})
