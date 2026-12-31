// recipes: what is out of range or unknown is refused, the same seed gives the same body
import test from 'node:test'
import assert from 'node:assert/strict'
import { parseRecipe, randomRecipe, withSupport, SAMPLES } from '../out/page/make.js'
test('recipes', () => {
  for (const bad of [{ format: 'x' }, { wings: {} }, { tail: { length: 3.1 } }, { head: { horns: 2 } }, { head: { size: 4.1 } }, { cervical: { count: 7.5 } }, { cervical: { count: 0 } }, { clavicle: { length: { X: 1 } } }, { thick: { ribs: .5 } }, { jaw: { open: NaN } }]) assert.throws(() => parseRecipe(bad), JSON.stringify(bad))
  for (let n = 0; n < 200; n++) { assert.deepEqual(randomRecipe(n), randomRecipe(n)); parseRecipe(randomRecipe(n)) }
  for (const s of SAMPLES) parseRecipe(s.recipe)
  const r = withSupport({ head: { size: 3 } }, { pelvis: { size: 2, width: 1.2 }, footLength: 1.1, skullBase: 9, 'clavicle': { L: 1.5, R: 1 }, skin: { trunk: 2, thigh: { L: 2, R: 2 } } })
  parseRecipe(r); assert.equal(r.thick.skullBase, 6); assert.equal(r.thick.pelvis, 2)
})
