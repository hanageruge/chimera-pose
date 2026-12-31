// Original quadruped controls. +Z faces forward, +X is the creature's left.
// Ranges are drawing aids measured from this model's rest stance, not zoological data.
import { Vector3 as V, Quaternion as Q, Matrix4 } from 'three'

const D = Math.PI / 180
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const joint = id => id.replace(/[LR]$/, '')
const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1)
const NX = new V(-1, 0, 0), NY = new V(0, -1, 0), NZ = new V(0, 0, -1)
export const quadChains = [
  ['body', 'chest', 'neck', 'head', 'jaw'],
  ['body', 'tail0', 'tail1', 'tail2'],
  ...['L', 'R'].flatMap(s => [
    ['body', 'chest', 'shoulder' + s, 'elbow' + s, 'wrist' + s, 'fingers' + s],
    ['body', 'hip' + s, 'knee' + s, 'ankle' + s, 'toes' + s]
  ])
]

export function controls(id, dino) {
  const j = joint(id), left = id.endsWith('L')
  const turn = left ? Y : NY
  const range = (key, axis, lo, hi, weight = 1) => ({ key, axis, lo, hi, weight })
  switch (j) {
    case 'body':
      return [range('bodyPitch', X, -40, 40), range('bodyYaw', Y, -180, 180), range('bodyRoll', Z, -35, 35)]
    case 'chest':
      return [range('chestBend', X, -20, 23), range('chestTurn', Y, -26, 26), range('chestLean', Z, -22, 22)]
    case 'neck': case 'head': {
      const tilt = (j === 'neck' ? 46 : 38) - (dino ? 10 : 0)
      return [range('neckBend', X, -tilt, tilt), range('neckTurn', Y, -tilt, tilt), range('neckLean', Z, -25, 25, .18)]
    }
    case 'jaw': return [range('jaw', X, 0, dino ? 24 : 40)]
    case 'tail0': case 'tail1': case 'tail2': {
      const limit = dino ? 30 : 48
      return [range('tailUp', X, -limit, limit), range('tailSide', NY, -limit, limit)]
    }
    case 'shoulder': case 'hip':
      return [range('legFlex', NX, dino ? -38 : -56, dino ? 44 : 66),
        range('legSide', left ? Z : NZ, -12, dino ? 28 : 43),
        range('legTwist', turn, -34, 34, .15)]
    case 'elbow': return [range('elbow', NX, -23, dino ? 62 : 90)]
    case 'knee': return [range('knee', X, -27, dino ? 59 : 84)]
    case 'wrist': return [range('quadCarpus', X, -17, dino ? 55 : 78, .65)]
    case 'ankle': return [range('quadHock', NX, -23, dino ? 53 : 72, .65)]
    case 'fingers': case 'toes':
      return [range('ankle', X, -55, 75), range('quadPawTurn', turn, -35, 35)]
    default: return []
  }
}

// A moving centre for the flexion hinges. The distal pivot rolls along the
// sagittal arc with a smaller tangential glide. Keep the bones rigid.
function glide(node) {
  const t = node.a[0] * D, r = node.roll
  const dir = node.moves[0].axis.x
  return new V(0, -r * (1 - Math.cos(t)), -dir * r * (Math.sin(t) - .35 * t))
}

function place(node) {
  const p = node.parent
  if (p) {
    node.at.copy(node.delta)
    if (node.roll) node.at.add(glide(node))
    node.at.applyQuaternion(p.q).add(p.at)
    node.q.copy(p.q)
  } else {
    node.at.copy(node.bind).add(node.shift)
    node.q.identity()
  }
  const spin = new Q()
  node.moves.forEach((m, i) => {
    node.axes[i].copy(m.axis).applyQuaternion(node.q)
    node.q.multiply(spin.setFromAxisAngle(m.axis, node.a[i] * D))
  })
}

const axisNames = {x:X,y:Y,z:Z,'-x':NX,'-y':NY,'-z':NZ}
function motion([key,a,lo,hi,weight=1]) {
  const axis=Array.isArray(a)?new V(...a).normalize():axisNames[a]
  if(!axis||!axis.lengthSq()) throw Error('Axis missing for '+key)
  return {key,axis,lo,hi,weight}
}
function skeleton({ points, dino, chains=quadChains, moves:defs }, e) {
  const nodes = Object.create(null)
  const shift = new V(...[0,1,2].map(i => clamp(e.root?.[i] ?? 0, -2, 2)))
  for (const path of chains) {
    let parent = null
    for (const id of path) {
      if (!nodes[id]) {
        const bind = new V(...points[id]), moves = defs ? defs[id].map(motion) : controls(id, dino)
        const delta = parent ? bind.clone().sub(parent.bind) : new V()
        const roll = /^(knee|elbow|ankle|wrist|auxBend|auxTip)/.test(id) ? Math.min(.013, delta.length() * .032) : 0
        const node = nodes[id] = {
          id, parent, bind, delta, moves, shift, roll, q: new Q(), at: new V(),
          axes: moves.map(() => new V()), a: moves.map((_, i) => e[id]?.[i] ?? 0)
        }
        if (parent && !parent.child) parent.child = node
        place(node)
      }
      parent = nodes[id]
    }
  }
  return nodes
}

function gizmo(n) {
  const along = n.child && n.id !== 'head' ? n.child.at.clone().sub(n.at) :
    new V(0, 0, n.id === 'tail2' ? -.27 : .18).applyQuaternion(n.q)
  const moves = n.moves.map(({ key, lo, hi }, i) => {
    const axis = n.axes[i]
    let ref = along.clone().projectOnPlane(axis)
    if (ref.lengthSq() < .0004) ref = (Math.abs(axis.z) < .8 ? Z : X).clone().projectOnPlane(axis)
    return { id: n.id, i, key, lo, hi, from: 0, v: n.a[i], offset: 0, at: n.at.toArray(),
      axis: axis.toArray(), ref: ref.normalize().toArray(), len: clamp(along.length() * .62, .08, .27) }
  })
  return { id: n.id, moves, raw: { [n.id]: n.a.slice() }, pair: 0, free: true }
}

// Regularized least squares in 3D. Invert only the 3x3 system in target
// space, even for a chain with several angular degrees of freedom.
function increment(cols, miss, damping) {
  let a = damping, b = 0, c = 0, d = damping, f = 0, g = damping
  for (const { j: { x, y, z }, weight } of cols) {
    a += x*x*weight; b += x*y*weight; c += x*z*weight
    d += y*y*weight; f += y*z*weight; g += z*z*weight
  }
  const A = d*g-f*f, B = c*f-b*g, C = b*f-c*d, E = a*g-c*c, F = b*c-a*f, G = a*d-b*b
  const u = new V(A*miss.x+B*miss.y+C*miss.z, B*miss.x+E*miss.y+F*miss.z, C*miss.x+F*miss.y+G*miss.z)
  u.divideScalar(a*A + b*B + c*C)
  for (const col of cols) col.step = col.j.dot(u) * col.weight / D
}

// Only the chain under the finger moves. Root, spine and the three planted
// feet stay put. A drag returns ordinary angles for the same FK on replay.
function pull(nodes, { id, to, limits = true, floor = 0 }, edit, origin) {
  const tip = nodes[id], end = joint(id), paw = !origin && (end === 'fingers' || end === 'toes')
  if (!tip || !to?.every(Number.isFinite)) return
  const stop = origin || (end === 'head' ? 'neck' : end === 'tail2' ? 'tail0' :
    ['elbow','wrist','fingers'].includes(end) ? 'shoulder' : 'hip')
  const chain = []
  for (let n = tip.parent; n; n = n.parent) {
    chain.unshift(n)
    if (origin ? n.id===origin : joint(n.id) === stop) break
  }
  if (!chain.length || (origin ? chain[0].id : joint(chain[0].id)) !== stop) return
  const target = new V(...to)
  if (paw) target.y = Math.max(target.y, Math.min(tip.at.y, floor + tip.bind.y))
  const sole = paw && tip.q.clone().multiply(new Q().setFromAxisAngle(tip.moves[1].axis, -tip.a[1] * D))
  const cols = chain.flatMap(n => n.moves.map((m, i) => ({
    n, i, j: new V(), weight: m.weight,
    lo: limits ? Math.min(m.lo, n.a[i]) : -180, hi: limits ? Math.max(m.hi, n.a[i]) : 180
  })))
  const update = () => { for (const n of chain) place(n); place(tip) }
  const length = tip.delta.length() + chain.slice(1).reduce((v, n) => v + n.delta.length(), 0)
  let best = cols.map(c => c.n.a[c.i]), error = target.distanceToSquared(tip.at)
  for (let it = 0; it < 14 && error > 1e-7; it++) {
    const miss = target.clone().sub(tip.at)
    for (const { n, i, j } of cols) j.copy(tip.at).sub(n.at).cross(n.axes[i]).negate()
    let free = cols
    const damping = (.028 * length) ** 2 + .003 * error
    while (free.length) {
      increment(free, miss, damping)
      const active = free.filter(({ n, i, lo, hi, step }) => step > 0 ? n.a[i] < hi : n.a[i] > lo)
      if (active.length === free.length) break
      free = active
    }
    if (!free.length) break
    // At a nearly straight joint the full linear step can overshoot the
    // target. Backtrack from the same angles, never from the rejected pose.
    let gain = 14 / Math.max(14, ...free.map(c => Math.abs(c.step)))
    let residual=Infinity
    for(const c of free)c.initial=c.n.a[c.i]
    for(let trial=0;trial<(origin?7:1);trial++){
      for(const {n,i,lo,hi,step,initial} of free)n.a[i]=clamp(initial+gain*step,lo,hi)
      update()
      residual=target.distanceToSquared(tip.at)
      if(residual<error)break
      gain*=.5
    }
    if (residual < error) { error = residual; best = cols.map(c => c.n.a[c.i]) }
    else break
  }
  const round = v => Math.round(v * 10) / 10
  cols.forEach(({ n, i }, k) => { n.a[i] = round(best[k]) })
  update()
  if (paw) {
    // Preserve the previous pitch of the sole as closely as its hinge allows.
    const v = Z.clone().applyQuaternion(sole).applyQuaternion(tip.parent.q.clone().invert())
    const { lo, hi } = tip.moves[0]
    tip.a[0] = round(clamp(Math.atan2(-v.y, v.z) / D, limits ? lo : -180, limits ? hi : 180))
    place(tip)
    edit[id] = tip.a.slice()
  }
  for (const n of chain) edit[n.id] = n.a.slice()
}

// Move the pelvis, solving all four legs back to the locations they had at
// the start of this update. Shorten the attempted move when any leg runs
// out of reach instead of stretching that bone or pulling a foot through the ground.
function movePelvis(layout, initial, drag, edit) {
  const root = initial.body
  const to = new V(...drag.to)
  const tips = ['fingersL', 'fingersR', 'toesL', 'toesR']
  const delta = to.sub(root.at).clampLength(0, .52 * layout.leg)
  let lo = 0, hi = 1
  const before = { ...edit }
  for (let it = 0; it < 7; it++) {
    const t = it === 0 ? 1 : (lo + hi) * .5
    const shift = root.shift.clone().addScaledVector(delta, t)
    const attempt = { ...before, root: shift.toArray().map(v => Math.round(v * 1000) / 1000) }
    const nodes = skeleton(layout, attempt)
    const reached = tips.every(id => {
      const goal = initial[id].at
      pull(nodes, { ...drag, id, to: goal.toArray(), floor: goal.y - layout.footY }, attempt)
      return nodes[id].at.distanceTo(goal) < .002
    })
    if (reached) {
      Object.assign(edit, attempt)
      if (t === 1) break
      lo = t
    } else hi = t
  }
}

export function quadSolve(layout, job = {}) {
  const edit = { ...job.e }
  let nodes = skeleton(layout, edit)
  if (job.drag) {
    if(layout.handles){
      const base=layout.handles[job.drag.id]
      if(base)pull(nodes,job.drag,edit,base)
    }
    else if (job.drag.id === 'body') movePelvis(layout, nodes, job.drag, edit)
    else pull(nodes, job.drag, edit)
    nodes = skeleton(layout, edit)
  }
  const matrices = new Float32Array(layout.ids.length * 16)
  const matrix = new Matrix4(), offset = new V()
  const dots = layout.ids.map((id, i) => {
    const n = nodes[id]
    offset.copy(n.bind).applyQuaternion(n.q).negate().add(n.at)
    matrix.makeRotationFromQuaternion(n.q).setPosition(offset).toArray(matrices, i * 16)
    return { id, at: n.at.toArray() }
  })
  const sel = nodes[job.sel] ? gizmo(nodes[job.sel]) : null
  return { matrices, dots, sel, edit }
}
