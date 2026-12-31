// The fine changes on top of a chosen pose, as kept in the state and the link. No imports: the screen uses it too.
// `edit` = { <id>: [numbers] }, only what was changed. Angles in degrees, signed per side, so that the same numbers on
// the other side give the mirrored movement. `~1`, `~2` = the second and third arm pair, `free1` = that pair on its own.

const SIDED = /^(girdle|shoulder|elbow|forearm|wrist|grip|fingers|hip|knee|ankle|toes|wing|wingElbow|wingWrist|wingTip|talon|pecFin|pecTip|ventFin|nape|skull|bite|aux(?:Root|Bend|Tip)2?)([LR])(~[12])?$/
const MID = /^(head|neck|chest|loin|body|height|root|jaw|eyes|tail[0-2]|dorsal|dorsalTip|caudal|spine(?:[0-9]|[12][0-9]|3[0-6])|free[12]|mirror)$/
// which numbers of a middle joint change sign in a mirror
const FLIP = { head: [1, 2], neck: [1, 2], chest: [1, 2], loin: [1, 2], body: [1, 2], root: [0], eyes: [1], tail0: [1], tail1: [1], tail2: [1] }

const round = (x, id) => id === 'root' ? Math.round(x * 1000) / 1000 : Math.round(x * 10) / 10

/** A clean copy of an edit from a link or the device, or undefined if nothing is left of it. */
export function parseEdit(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return
  const out = {}
  for (const [id, v] of Object.entries(o)) {
    if (!(SIDED.test(id) || MID.test(id)) || !Array.isArray(v) || !v.length || v.length > 9) continue
    if (!v.every(x => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= 360)) continue
    out[id] = v.map(x => round(x, id))
  }
  return Object.keys(out).length ? out : undefined
}
export const otherSide = id => id.replace(SIDED, (_, j, s, p) => j + (s === 'L' ? 'R' : 'L') + (p ?? ''))
export const flipped = (id, v) => v.map((x, i) => (/^(spine|dorsal|caudal)/.test(id) ? i>0 : FLIP[id]?.includes(i)) && x ? -x : x)

/** The whole picture seen in a mirror: the sides change places. */
export function mirrorEdit(edit = {}) {
  const out = {}
  for (const [id, v] of Object.entries(edit)) if (id !== 'mirror') out[otherSide(id)] = flipped(id, v)
  if (!edit.mirror?.[0]) out.mirror = [1]
  return Object.keys(out).length ? out : undefined
}
