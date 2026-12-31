// The foot above a hoof (our own work, CC0): drawn narrow and short, the heel pulled up, so that it runs into the
// hoof like an animal's. Changes the shape only, in the standard space: joints and floor contacts stay where they are.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }

/** `ankle`: the ankle joint of one foot, `floor`: the height of its sole. */
export function hoofFoot(ankle, floor) {
  const f = p => {
    if (Math.abs(p[0] - ankle[0]) > .12 || p[1] > ankle[1] + .035) return p
    const m = smooth(ankle[1] + .035 - p[1], 0, .05), dz = p[2] - ankle[2]
    const lift = .045 * smooth(.05 - dz, 0, .085) * clamp((ankle[1] - p[1]) / (ankle[1] - floor), 0, 1)
    return [p[0] + m * (ankle[0] + (p[0] - ankle[0]) * .62 - p[0]), p[1] + lift, p[2] + m * (dz * (dz > 0 ? .5 : .6) - dz)]
  }
  /** The box the hoof is made about: under the front of the drawn-up foot. */
  f.box = { lo: [ankle[0] - .025, floor, ankle[2] + .012], hi: [ankle[0] + .025, floor + .05, ankle[2] + .098] }
  return f
}
