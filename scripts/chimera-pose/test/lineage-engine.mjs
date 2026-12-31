// Runs the page's engine in node (node build-page.mjs first): run(recipe, look, sex) -> the result message with its geometry.
import { readFileSync } from 'node:fs'
import { createEngine } from '../out/page/engine.js'

const here = new URL('../', import.meta.url), bin = f => new Uint8Array(readFileSync(new URL(`out/site/data/${f}.bin`, here)))
const rows = JSON.parse(await new Response(new Blob([bin('poses')]).stream().pipeThrough(new DecompressionStream('gzip'))).text())
let got = null, n = 0
const engine = createEngine(m => got(m)), loaded = new Set()
const send = job => new Promise((done, fail) => { got = m => m.type === 'error' ? fail(Error(m.message)) : done(m); engine(job) })
export async function run(recipe, look = 'hide', sex = 'man', pose = 'pose/stand', e, w, {layer, have = '', live, thumbnail} = {}) {
  if (!loaded.has(sex)) { await send({ type: 'load', sex, gz: bin(sex), animals: bin('animals') }); loaded.add(sex) }
  return send({ type: 'job', id: ++n, w, sex, recipe: { format: 'karada-monster/1', ...recipe }, on: true, s: 2, row: rows.find(r => r.id === pose), look, e, skin: true, have, layer, live, thumbnail })
}
