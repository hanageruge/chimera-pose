// Original key poses for the quadruped rig. Each one is an ordinary,
// editable set of angles in the same format as a hand-posed creature.
import { quadLayout } from './quad-layout.js'
import { quadSolve } from './quad-rig.js'

export const quadPoseNames = ['立つ', '歩く', '駆ける', '身を低く', '吠える', '振り向く']
const pads = ['fingersL', 'fingersR', 'toesL', 'toesR']

// Desired contacts are offsets from this particular creature's feet.
// The two body plans have different stride lengths and resting angles.
function step(layout, pose, drop, contacts) {
  const { dino, leg, points } = layout
  const stride = leg * (dino ? .8 : 1)
  let e = { ...pose, root: [0, -Math.round(1000 * leg * drop) / 1000, 0] }
  for (const [i, id] of pads.entries()) {
    const [forward, up = 0, pitch = 0] = contacts[i]
    const [x,y,z] = points[id], to = [x, y + up * stride, z + forward * stride]
    e = quadSolve(layout, { e, drag: { id, to, floor: 0, limits: true } }).edit
    // The shoulder chain has already been pitched by the chest. Level
    // each planted pad and give the airborne ones their own toe angle.
    const a = e[id]
    // A preset and the same pose loaded from a link must agree exactly.
    const level = a[0] + pitch - (i < 2 ? pose.chest?.[0] ?? 0 : 0)
    a[0] = Math.min(75, Math.max(-55, Math.round(level * 10) / 10))
  }
  return e
}

export function quadPoses(dino, w = {}) {
  const layout = quadLayout({ ...w, id: dino ? 'trike' : 'wolf' })
  // Reserve space between the forelimbs and the ground, especially
  // for the extended frill and mandible on low, large-headed dinosaurs.
  const clearance = dino ? Math.max(0, Math.round(20 * (1 - layout.leg) +
    12 * (layout.headScale - 1) + 2 * (layout.neckScale - 1))) : 0
  const crouch = dino ? .115 : .16 - .18 * Math.max(0, 1 - layout.leg)
  const poses = [
    {},
    step(layout, {
      neck: [dino ? 4 : 12, 7, 0], head: [-6, -4, 0], tail0: [12, 13], tail1: [10, 8], tail2: [7, -13]
    }, .024, [[.25,.105,dino ? 4 : 12], [-.16], [-.16], [.215]]),
    step(layout, {
      chest: [3, 0, 0], neck: [dino ? 8 - clearance : 30, 0, 0], head: [dino ? -4 : -22, 0, 0],
      jaw: [dino ? 7 : 18], tail0: [dino ? 13 : 40, -8], tail1: [7, 7], tail2: [-12, 9]
    }, .068, [[.125], [.395,.165,-8], [.28,.18,dino ? 12 : 28], [-.37]]),
    step(layout, {
      chest: [dino ? 4 : 7, 0, 0], neck: [dino ? 8 - clearance : 29, 0, 0], head: [dino ? -5 : -21, 0, 0],
      jaw: [6], tail0: [dino ? 9 : 27, 18], tail1: [1, 4], tail2: [10, -17]
    }, crouch, [[.17], [.29], [-.14], [.045]]),
    {
      neck: [dino ? -17 : -26, 0, 0], head: [dino ? -14 : -30, -4, 0],
      jaw: [dino ? 22 : 38], tail0: [dino ? 15 : 31, 7], tail1: [5, 10], tail2: [8, -5]
    },
    {
      neck: [dino ? -3 : -8, dino ? -26 : -42, 0], head: [6, dino ? -23 : -32, -6],
      tail0: [16, -22], tail1: [11, -20], tail2: [2, -8]
    }
  ]
  return poses.map((e, i) => ({ name: quadPoseNames[i], e }))
}
