import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')
const site = file => read('../out/site/' + file)

test('both builds carry CC0 for original work and the separate Three.js notice', () => {
  const cc0 = read('../../../LICENSE')
  const mit = read('../../../docs/three-LICENSE.txt')
  const single = read('../out/chimera-pose.html')
  assert.match(cc0, /CC0 1\.0 Universal/)
  assert.equal(site('LICENSE.txt'), cc0)
  assert.equal(site('vendor/three-LICENSE.txt').trim(), mit.trim())
  assert.ok(single.includes(cc0))
  assert.ok(single.includes(mit.trim()))
  for (const page of ['lp/index.html', 'lp/en.html']) {
    const html = site(page)
    assert.ok(html.includes('href="../LICENSE.txt"'))
    assert.ok(html.includes('href="../vendor/three-LICENSE.txt"'))
    assert.match(html, /紹介動画と音楽は対象外|trailer and music are excluded/)
  }
})

test('the distribution ledger keeps provenance separate from the license', () => {
  const entries = JSON.parse(site('sources.json'))
  const poses = entries.find(item => item.what.startsWith('poses ('))
  assert.equal(poses.provenance['CC0-1.0'], 477)
  assert.equal(poses.provenance['own work'] + poses.provenance['自作（JINTAI 3D）'], 1495)
  for (const item of entries) {
    assert.equal(item.license, item.what.includes('OrbitControls') ? 'MIT' : 'CC0-1.0')
  }
  assert.ok(entries.some(item => item.file === 'LICENSE.txt'))
  assert.ok(entries.some(item => item.file === 'vendor/three-LICENSE.txt'))
})
