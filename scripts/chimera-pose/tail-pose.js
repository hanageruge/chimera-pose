// The tail hangs from the end of the sacrum: its bones are laid along a curve worked out after Body.solve, so that it
// follows the lean of the trunk, lies on the floor where it reaches it and keeps behind the legs.
import { Matrix4, Quaternion, Vector3 } from 'three'

const V = a => new Vector3(...a), DOWN = new Vector3(0, -1, 0), X = new Vector3(1, 0, 0)
// joint, how far the body reaches under it (m)
const LOWEST = [['root', .11], ['lowerleg01', .045], ['foot', .068], ['toe1-3', .014], ['toe3-3', .014], ['wrist', .022], ['lowerarm01', .03], ['head', .03], ['spine01', .1]]
const LEGS = [['upperleg01', 'lowerleg01', .085], ['lowerleg01', 'foot', .06], ['foot', 'toe3-1', .05]]

/** Distance vector from the segment a-b to p. */
function off(p, a, b) {
  const d = b.clone().sub(a), t = Math.min(1, Math.max(0, p.clone().sub(a).dot(d) / (d.lengthSq() || 1)))
  return p.clone().sub(a.clone().addScaledVector(d, t))
}

/** Writes the matrices of the tail bones into `out` (16 numbers per bone). `tail` = made.info.tail. */
export function poseTail(body, made, out, bends = []) {
  const tail = made.info.tail
  if (!tail) return out
  const ix = body.ix, root = body.m[ix.root], at = V(tail.root).applyMatrix4(root)
  const joint = n => body.H[ix[n]].clone().applyMatrix4(body.m[ix[n]])
  const legs = [...'LR'].flatMap(s => LEGS.map(([a, b, r]) => [joint(`${a}.${s}`), joint(`${b}.${s}`), r]))
  // straight behind the pelvis, along the floor; lying on the back it goes towards the feet
  const back = new Vector3(0, 0, -1).transformDirection(root), flat = V([back.x, 0, back.z])
  if (flat.length() < .35) flat.copy(new Vector3(0, -1, 0).transformDirection(root)).setY(0)
  flat.normalize()
  // The floor of this pose: the page stands the body on its lowest point, so that is found from the joints and the
  // thickness of the body about each of them.
  let floor = Infinity
  for (const [n, under] of LOWEST) for (const name of ix[n] === undefined ? [n + '.L', n + '.R'] : [n]) if (ix[name] !== undefined) floor = Math.min(floor, joint(name).y - under)
  const points = [at.clone()], n = tail.radius.length
  const dir = flat.clone().multiplyScalar(.8).addScaledVector(DOWN, .6).normalize()
  for (let i = 0; i < n; i++) {
    const h = tail.step, r = tail.fat?.[i] ?? tail.radius[i], along = (i + .5) / n
    // it falls, and the last third turns back and a little up
    const want = along < .62 ? DOWN : flat.clone().multiplyScalar(.9).add(new Vector3(0, .35, 0)).normalize()
    dir.lerp(want, Math.min(.5, h * (along < .62 ? 2.6 : 5))).normalize()
    const prev = points[i], p = prev.clone().addScaledVector(dir, h)
    for (let round = 0; round < 3; round++) {
      let moved = false
      if (p.y < floor + r) { p.y = floor + r; moved = true }
      if (i > 0) for (const [a, b, lr] of legs) {
        const d = off(p, a, b), gap = lr + r - d.length()
        if (gap > 0) { p.addScaledVector(flat, gap + .004); moved = true }
      }
      if (!moved) break
      // same length again
      p.sub(prev).setLength(h).add(prev)
    }
    if (p.y < floor + r) { // turn along the floor
      const y = floor + r - prev.y, run = Math.sqrt(Math.max(0, h * h - y * y))
      p.copy(prev).addScaledVector(flat, run); p.y = floor + r
    }
    dir.copy(p).sub(prev).normalize()
    points.push(p)
  }
  const side = X.clone().transformDirection(root), M = new Matrix4(), B = new Matrix4()
  // the pose's own bends (joints.js), in degrees: [up, to the left] for root, middle and tip; all beyond a joint turns with it
  bends.forEach((bend, g) => {
    if (!bend?.some(x => x)) return
    const from = Math.floor(n * g / 3), top = new Vector3(0, 1, 0).transformDirection(root)
    const q = new Quaternion().setFromAxisAngle(top, -bend[1] * Math.PI / 180).multiply(new Quaternion().setFromAxisAngle(side, bend[0] * Math.PI / 180))
    for (let i = from + 1; i <= n; i++) points[i].sub(points[from]).applyQuaternion(q).add(points[from])
    for (let i = from + 1; i <= n; i++) points[i].y = Math.max(points[i].y, floor + tail.radius[i - 1])
  })
  body.tailPoints = points
  for (let i = 0; i < n; i++) {
    const a = points[i], b = points[i + 1], up = a.clone().sub(b).normalize(), mid = a.clone().add(b).multiplyScalar(.5)
    const x = side.clone().addScaledVector(up, -side.dot(up)).normalize(), z = x.clone().cross(up)
    // at rest each piece stands upright at tail.at[i]
    B.makeBasis(x, up, z).setPosition(mid)
    M.copy(B).multiply(new Matrix4().makeTranslation(-tail.root[0], -(tail.root[1] - (i + .5) * tail.step), -tail.root[2]))
    out.set(M.elements, (tail.first + i) * 16)
  }
  return out
}
