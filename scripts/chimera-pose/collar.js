// The human head is taken off the skin at the neck, where an animal head comes (animal-hide.js draws the neck on from
// the cut), and the toes under a hoof. Pure, no DOM, no three.
// Where to cut is decided on the unmade skin (`rest`), the same cut is then made on the posed-rest skin.

/** Height above the cut of a point of the unmade skin (positive = head). `at`: { y, z } of the third neck vertebra. */
export const aboveNeck = (rest, i, at) => Math.abs(rest[i * 3]) < .13 ? rest[i * 3 + 1] - (at.y - .7 * Math.max(0, rest[i * 3 + 2] - at.z)) : -1

/** `mesh` = { P, J, W, F, extra? }; `above(i)` for the first `base` corners. Returns a new mesh without what is above. */
export function cutHead(mesh, base, above) {
  const size = mesh.extra ? mesh.extra.length / (mesh.P.length / 3) : 0
  const P = Array.from(mesh.P), J = Array.from(mesh.J), W = Array.from(mesh.W), extra = mesh.extra ? Array.from(mesh.extra) : null, F = []
  const made = new Map()
  const add = (p, weights, more) => {
    P.push(...p)
    const top = Object.entries(weights).sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((s, x) => s + x[1], 0) || 1
    let left = 255
    for (let k = 0; k < 4; k++) { const w = k === 0 ? 0 : top[k] ? Math.round(top[k][1] / all * 255) : 0; J.push(top[k] ? +top[k][0] : 0); W.push(w); left -= w }
    W[W.length - 4] = left
    if (extra) extra.push(...more)
    return P.length / 3 - 1
  }
  const weightsOf = (a, share, out = {}) => { for (let k = 0; k < 4; k++) if (W[a * 4 + k]) out[J[a * 4 + k]] = (out[J[a * 4 + k]] ?? 0) + W[a * 4 + k] * share; return out }
  const moreOf = a => extra ? extra.slice(a * size, a * size + size) : []
  const corner = a => [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]]
  const between = (a, b, ha, hb) => { // the point of the edge a-b on the cut; a is below, b above
    const key = a + '_' + b; let v = made.get(key)
    if (v === undefined) {
      const t = ha / (ha - hb), pa = corner(a), pb = corner(b)
      v = add(pa.map((x, c) => x + (pb[c] - x) * t), weightsOf(b, t, weightsOf(a, 1 - t)), moreOf(t < .5 ? a : b))
      made.set(key, v)
    }
    return v
  }
  for (let i = 0; i < mesh.F.length; i += 3) {
    const t = [mesh.F[i], mesh.F[i + 1], mesh.F[i + 2]]
    const h = t.map(v => v < base ? above(v) : -1), n = h.filter(x => x > 0).length
    if (!n) { F.push(...t); continue }
    if (n === 3) continue
    // turn the triangle so that the corner alone on its side comes first
    const k = h.findIndex(x => (x > 0) === (n === 1)), [a, b, c] = [0, 1, 2].map(j => t[(k + j) % 3]), [ha, hb, hc] = [0, 1, 2].map(j => h[(k + j) % 3])
    if (n === 1) { const ab = between(b, a, hb, ha), ca = between(c, a, hc, ha); F.push(ab, b, c, ab, c, ca) }
    else { const ab = between(a, b, ha, hb), ac = between(a, c, ha, hc); F.push(a, ab, ac) }
  }
  return { ...mesh, P: Float32Array.from(P), J: mesh.J.constructor.from(J), W: Uint8Array.from(W), F: Uint32Array.from(F), ...(extra && { extra: Float32Array.from(extra) }) }
}
