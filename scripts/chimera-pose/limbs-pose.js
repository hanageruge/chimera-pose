// How the added parts move: worked out from the matrices Body.solve gave for the standard bones. See limbs.js.
import { Matrix4, Quaternion, Vector3 } from 'three'
import { ARM_BONES, HELPS, fingerBones, fingerBone } from './limbs.js'

const D = Math.PI / 180, V = (a = [0, 0, 0]) => new Vector3(...a), I = new Quaternion()
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const rotation = m => new Quaternion().setFromRotationMatrix(m)
const move = v => new Matrix4().makeTranslation(v.x, v.y, v.z)
const about = (at, q) => move(at).multiply(new Matrix4().makeRotationFromQuaternion(q)).multiply(move(at.clone().negate()))

/** Per count of pairs, from the top: how far each pair lifts its arms compared with the pose, and how far it holds them out when they hang. */
const SWING = { 2: [[1, 32], [.6, 6]], 3: [[1, 44], [.68, 24], [.36, 5]] }
const GIRDLE = /^(clavicle|shoulder01|bladebone|collarbone)/

/** World matrices (16 numbers each) of all bones of the made body, the added ones too, for the pose `body` has just solved. */
/** `own[pair]` = { m: the bone matrices of a second solve } where that pair is posed on its own (joints.js). */
export function poseArms(body, made, own = {}) {
  const L = made.info.limbs, base = body.m.length, out = new Float32Array((L ? L.names.length : base) * 16)
  const m = body.m.map(x => x.clone())
  if (!L) { m.forEach((x, i) => out.set(x.elements, i * 16)); return out }
  const ix = L.ix

  // ---- other counts of fingers: each new finger bends as the one or two standard fingers it is made from
  if (L.fingers !== 5) for (const s of 'LR') {
    const wrist = body.m[ix['wrist.' + s]]
    const bend = (f, j) => rotation(j === 1 ? wrist : body.m[ix[`finger${f}-${j - 1}.${s}`]]).invert().multiply(rotation(body.m[ix[`finger${f}-${j}.${s}`]]))
    for (const f of L.fingersAt[s]) {
      let at = wrist.clone()
      for (let j = 1; j <= 3; j++) {
        at = at.multiply(about(V(f.joints[j - 1]), bend(f.a, j).slerp(bend(f.b, j), f.t)))
        m[ix[fingerBone(f, j, s)]] = at.clone()
      }
    }
  }

  // ---- added arms
  if (L.pairs > 1) {
    const chest = body.m[ix.spine01], back = chest.clone().invert()
    body.turns = {} // per pair and side, how its upper arm is turned from where the pose has it
    // the lowest the body reaches in this pose: no added hand goes below it
    let ground = Infinity; for (let i = 0; i < base; i++) if (/^(foot|toe|wrist|lowerleg01|root)/.test(body.bones[i].name)) ground = Math.min(ground, body.H[i].clone().applyMatrix4(body.m[i]).y - .03)
    for (const s of 'LR') {
      const k = s === 'L' ? 1 : -1, side = L.sides[s], S = V(side.socketAt), E = V(side.elbowAt), W = V(side.wristAt)
      const names = [...ARM_BONES.map(n => n + '.' + s), ...(L.fingers === 5 ? [] : fingerBones(L.fingers, s))]
      const rel = Object.fromEntries(names.map(n => [n, back.clone().multiply(m[ix[n]])]))
      const upper = rel['upperarm01.' + s], socket = S.clone().applyMatrix4(upper)
      const dir = E.clone().applyMatrix4(rel['lowerarm01.' + s]).sub(socket).normalize()
      const up = Math.acos(clamp(-dir.y, -1, 1))
      const flat = V([dir.x, 0, dir.z]).normalize().multiplyScalar(1 - smooth(up, 120 * D, 175 * D)).add(V([k * (smooth(up, 120 * D, 175 * D) + 1e-3), 0, 0])).normalize()
      const swing = ([share, apart], lift = 0) => {
        const e = up * share + lift, to = flat.clone().multiplyScalar(Math.sin(e)).add(V([0, -Math.cos(e), 0]))
        to.applyAxisAngle(V([0, 0, 1]), k * apart * D * (1 - smooth(up, 40 * D, 115 * D)))
        return new Quaternion().setFromUnitVectors(dir, to.normalize())
      }
      const armMatrix = (n, turn) => {
        const q = n.startsWith('midarm') ? I.clone().slerp(turn, .5) : turn
        return move(socket).multiply(new Matrix4().makeRotationFromQuaternion(q)).multiply(move(socket.clone().negate())).multiply(rel[n])
      }
      for (let pair = 1; pair < L.pairs; pair++) if (own[pair]) {
        const d = V(L.shift[s][pair]), trunk = body.m[ix[L.trunkBone[pair]]], away = move(d.clone().negate())
        const place = x => trunk.clone().multiply(move(d)).multiply(x).multiply(away)
        const theirs = own[pair].m, undo = theirs[ix.spine01].clone().invert(), wrist = ix['wrist.' + s]
        // fingers of another count are not in that solve: they keep their bend and go with its wrist
        const raw = n => undo.clone().multiply(theirs[ix[n]] ?? theirs[wrist].clone().multiply(m[wrist].clone().invert()).multiply(m[ix[n]]))
        // the arm turns about the socket it follows from: the blade and collar bone stay with the first pair
        const stay = move(socket.clone().sub(S.clone().applyMatrix4(raw('upperarm01.' + s))))
        const arm = n => GIRDLE.test(n) ? rel[n] : stay.clone().multiply(raw(n))
        for (const n of names) m[L.copy[pair][ix[n]]] = place(arm(n))
        const whole = rotation(arm('upperarm01.' + s))
        HELPS.forEach((t, h) => {
          m[ix[`help${pair}-${h}.${s}`]] = trunk.clone().multiply(move(socket.clone().add(d))).multiply(new Matrix4().makeRotationFromQuaternion(I.clone().slerp(whole, t))).multiply(move(S.clone().add(d).negate()))
        })
      } else {
        const d = V(L.shift[s][pair]), trunk = body.m[ix[L.trunkBone[pair]]], away = move(d.clone().negate())
        const place = x => trunk.clone().multiply(move(d)).multiply(x).multiply(away)
        // a hand that would reach under the floor is lifted
        const lowest = turn => Math.min(...L.tips[s].map(t => V(t.p).add(d).applyMatrix4(place(armMatrix(t.bone, turn))).y), W.clone().add(d).applyMatrix4(place(armMatrix('wrist.' + s, turn))).y, E.clone().add(d).applyMatrix4(place(armMatrix('lowerarm01.' + s, turn))).y)
        let turn, best = -Infinity
        for (let lift = 0; up * SWING[L.pairs][pair][0] + lift <= Math.max(150 * D, up * SWING[L.pairs][pair][0]); lift += 9 * D) {
          const next = swing(SWING[L.pairs][pair], lift), y = lowest(next)
          if (y > best) { best = y; turn = next }
          if (y > ground) break
        }
        for (const n of names) m[L.copy[pair][ix[n]]] = place(GIRDLE.test(n) ? rel[n] : armMatrix(n, turn))
        ;(body.turns[pair] ??= {})[s] = turn
        const whole = turn.clone().multiply(rotation(upper))
        HELPS.forEach((t, h) => {
          m[ix[`help${pair}-${h}.${s}`]] = trunk.clone().multiply(move(socket.clone().add(d))).multiply(new Matrix4().makeRotationFromQuaternion(I.clone().slerp(whole, t))).multiply(move(S.clone().add(d).negate()))
        })
      }
      // the first pair makes room: held further out while it hangs
      const first = swing(SWING[L.pairs][0])
      ;(body.turns[0] ??= {})[s] = first
      for (const n of names) if (!GIRDLE.test(n)) m[ix[n]] = chest.clone().multiply(armMatrix(n, first))
    }
  }
  m.forEach((x, i) => x && out.set(x.elements, i * 16))
  return out
}
