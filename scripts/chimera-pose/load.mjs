// Loads the built copy (node build.mjs first) and poses a made body. Used by the tests and the pictures.
import { readFileSync } from 'node:fs'
import { Vector3 } from './out/page/three.js'
import { Body, Pose } from './out/page/pose.js'
export { Body, Pose, Vector3 }
export * from './out/page/make.js'
import { growSkin } from './out/page/limbs.js'
import { poseArms } from './out/page/limbs-pose.js'
import { Matrix4 } from './out/page/three.js'
export { growSkin, poseArms }
import { make } from './out/page/make.js'

const page = new URL('./out/page/', import.meta.url), json = f => JSON.parse(readFileSync(new URL(f, page)))
const files = {}
import { readdirSync } from 'node:fs'
import { poseTail } from './out/page/tail-pose.js'
export const ANIMALS = Object.fromEntries(readdirSync(new URL('./animals/parts/', import.meta.url)).map(f => [f.replace('.json', ''), { ...JSON.parse(readFileSync(new URL('./animals/parts/' + f, import.meta.url))), hide: JSON.parse(readFileSync(new URL('./animals/hide-parts/' + f, import.meta.url))) }]))
export function source(who) { return files[who] ??= { data: { ...json(`body-${who}.json`), animals: ANIMALS }, bones: json(`bones-${who}.json`), rig: json('rig.json')[who] } }
export function build(who, recipe) {
  const s = source(who), m = make(s.data, s.bones, s.rig, recipe), body = new Body(m.data, m.rig)
  return { ...m, body }
}
/** Linear blend of the points P with bone indices J and weights W (0..255), as the page's skinned mesh does it. */
export function skinned(body, P, J, W) {
  const o = new Float64Array(P.length), M = (body.all ?? body.m).map(m => m.elements)
  for (let i = 0; i < P.length / 3; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let a = 0, b = 0, c = 0, t = 0
    for (let k = 0; k < 4; k++) {
      const w = W[i * 4 + k]; if (!w) continue
      const m = M[J[i * 4 + k]]; t += w
      a += w * (m[0] * x + m[4] * y + m[8] * z + m[12]); b += w * (m[1] * x + m[5] * y + m[9] * z + m[13]); c += w * (m[2] * x + m[6] * y + m[10] * z + m[14])
    }
    o[i * 3] = a / t; o[i * 3 + 1] = b / t; o[i * 3 + 2] = c / t
  }
  return o
}
/** The skin as the page draws it: weights eased the same way. */
export function skinOf(m) {
  return m.skin ??= m.data.parts.filter(p => p.name === 'skin' && p.face).map(p => { const J = p.J.slice(), W = p.W.slice(); m.body.ease(J, W, p.P, p.F); return growSkin({ P: p.P, J, W, F: p.F }, m) })[0]
}
/** Solves a pose; bodies with added arms or fingers get their further bone matrices too (body.all). */
export function solve(m, name) {
  m.body.anchor = null; m.body.solve(typeof name === 'string' ? m.body.preset(name) : name)
  if (!m.info.limbs && !m.info.tail) return
  let M = poseArms(m.body, m)
  if (m.info.tail) { const all = new Float32Array((m.info.tail.first + m.info.tail.radius.length) * 16); all.set(M); M = poseTail(m.body, m, all) }
  m.body.all = Array.from({ length: M.length / 16 }, (_, i) => new Matrix4().fromArray(M, i * 16))
}
export function posed(m, name) {
  solve(m, name)
  const skin = skinOf(m)
  return { bones: skinned(m.body, m.bones.P, m.bones.J, m.bones.W), skin: skinned(m.body, skin.P, skin.J, skin.W), bonesF: m.bones.F, skinF: skin.F }
}
