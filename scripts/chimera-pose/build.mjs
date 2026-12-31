// Copies the studio files the monster page needs into out/page/ and patches the copies. scripts/pose-studio/ is only read.
//   node scripts/chimera-pose/build.mjs            stops if a source file or a patched line has changed
//   node scripts/chimera-pose/build.mjs --record   writes the present source hashes to sources.json
import { readFileSync, writeFileSync, mkdirSync, existsSync, symlinkSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('./', import.meta.url)), from = here + '../pose-studio/page/', out = here + 'out/page/'
const FILES = ['pose.js', 'spine.js', 'foot.js', 'touch.js', 'muscle.js', 'limits.js', 'hold.js', 'grip.js', 'body-man.json', 'body-woman.json', 'bones-man.json', 'bones-woman.json', 'rig.json']
const sha = b => createHash('sha256').update(b).digest('hex')

const read = Object.fromEntries(FILES.map(f => [f, readFileSync(from + f)]))
const hashes = Object.fromEntries(FILES.map(f => [f, sha(read[f])])), list = here + 'sources.json'
if (process.argv.includes('--record')) writeFileSync(list, JSON.stringify(hashes, null, 1) + '\n')
const known = JSON.parse(readFileSync(list))
const changed = FILES.filter(f => known[f] !== hashes[f])
if (changed.length) throw Error('source files of pose-studio have changed: ' + changed.join(', ') + '\nCheck the patches, then run with --record.')

/** Replaces `old` by `now`; stops unless it is found exactly `times` times. */
function patch(text, file, old, now, times = 1) {
  const found = text.split(old).length - 1
  if (found !== times) throw Error(`patch of ${file}: expected ${times}, found ${found}: ${old.slice(0, 80)}`)
  return text.split(old).join(now)
}

const PATCHES = {
  // a spine table per body, and rig values per side; with neither, every number stays as before
  'pose.js': [
    ["const shares = t => Object.fromEntries(Object.entries(t).map(([k, row]) => [k, spine.upTo(row)])), TRUNK = shares(spine.TRUNK), NECK = shares(spine.NECK), LUMBAR = 4, LOWER_NECK = 5 // the last joint of the lower part",
      "const shares = t => Object.fromEntries(Object.entries(t).map(([k, row]) => [k, spine.upTo(row)]))"],
    ["const FOLLOW = { spine05: null, spine04: 'L4', spine03: 'L2', spine02: 'T10', neck01: 'C7', neck02: 'C5', neck03: 'C3' }",
      "const STD = { TRUNK_BONES: spine.TRUNK_BONES, NECK_BONES: spine.NECK_BONES, TRUNK: shares(spine.TRUNK), NECK: shares(spine.NECK), LUMBAR: 4, LOWER_NECK: 5, FOLLOW: { spine05: null, spine04: 'L4', spine03: 'L2', spine02: 'T10', neck01: 'C7', neck02: 'C5', neck03: 'C3' }, LIFT: ['T11', 'T10', 'T9', 'T8', 'T7'], BOW: ['C6', 'C5', 'C4', 'C3'] }\nexport const tableOf = t => t ? { ...t, TRUNK: shares(t.TRUNK), NECK: shares(t.NECK) } : STD"],
    ["export function parts(pose) {", "export function parts(pose, T = STD) {\n  const { TRUNK, LUMBAR } = T\n  if (pose.rules.lock.lumbar && pose.rules.lock.thorax) return { low: [...pose.rules.lock.lumbar], high: [...pose.rules.lock.thorax] } // both set by hand (joints.js)"],
    ["const bentNeck = bend => { const f", "const bentNeck = (bend, { NECK, LOWER_NECK }) => { const f"],
    ["this.limits = false; this.hits = [] // joint limits on or off; what was in the way since the caller emptied the list",
      "this.limits = false; this.hits = [] // joint limits on or off; what was in the way since the caller emptied the list\n    this.tab = tableOf(rig?.spineTable)"],
    ["(el.distanceTo(sh) / .27)", "((rig?.sides?.[s]?.ac ?? el.distanceTo(sh)) / .27)"],
    ["size = this.len.armL[0] / .27", "size = (this.rig?.sides?.L.ac ?? this.len.armL[0]) / .27", 2],
    ["  stack(pose) {\n    const { arms,", "  rigOf(s) { return this.rig.sides?.[s] ?? this.rig }\n  stack(pose) {\n    const { TRUNK, NECK, LUMBAR, LOWER_NECK, TRUNK_BONES, NECK_BONES, LIFT, BOW } = this.tab\n    const { arms,"],
    ["set = bentNeck(a[0])", "set = bentNeck(a[0], this.tab)"],
    ["const lift = Object.fromEntries(['T11', 'T10', 'T9', 'T8', 'T7'].map(n => [n, -arms / 5])), left = (net - low + nod) / 2, bow = { C6: low / 4, C5: low / 4, C4: low / 4, C3: low / 4, C2: left, C1: left, skull: -nod }",
      "const lift = Object.fromEntries(LIFT.map(n => [n, -arms / LIFT.length])), left = (net - (BOW.length ? low : 0) + nod) / (NECK_BONES.includes('C2') ? 2 : 1), bow = { ...Object.fromEntries(BOW.map(n => [n, low / BOW.length])), C2: left, C1: left, skull: -nod }"],
    ["const { low, high } = parts(pose), at", "const { low, high } = parts(pose, this.tab), at"],
    ["trunk = spine.TRUNK_BONES.map", "trunk = TRUNK_BONES.map"],
    ["return { trunk: trunk ?? rows(pose.q.chest, -arms, TRUNK, spine.TRUNK_BONES, lift), neck: rows(pose.q.head, net, NECK, spine.NECK_BONES, bow) }",
      "return { trunk: trunk ?? rows(pose.q.chest, -arms, TRUNK, TRUNK_BONES, lift), neck: rows(pose.q.head, net, NECK, NECK_BONES, bow) }"],
    ["at = new V().fromArray(P.L5).sub", "at = new V().fromArray(P[this.tab.TRUNK_BONES[0]]).sub"],
    ["spine.TRUNK_BONES.forEach((n, i) => add(n, w.pelvis.clone().multiply(trunk[i]))); spine.NECK_BONES.forEach",
      "const { TRUNK_BONES, NECK_BONES, FOLLOW } = this.tab\n    TRUNK_BONES.forEach((n, i) => add(n, w.pelvis.clone().multiply(trunk[i]))); NECK_BONES.forEach"],
    ["return [...row(spine.TRUNK_BONES, trunk), ...row(spine.NECK_BONES, neck)]", "return [...row(this.tab.TRUNK_BONES, trunk), ...row(this.tab.NECK_BONES, neck)]"],
    ["const k = this['side' + s], [corner, root, tip] = this.rig.marks.map", "const k = this['side' + s], [corner, root, tip] = this.rigOf(s).marks.map"],
    ["const { rig, ix, H, m } = this, k = this['side' + s], h = new V(k * this.rig.socket[0], this.rig.socket[1], this.rig.socket[2])",
      "const { ix, H, m } = this, rig = this.rigOf(s), k = this['side' + s], h = new V(k * rig.socket[0], rig.socket[1], rig.socket[2])"],
    ["[a, b] = this.rig.radius.map", "[a, b] = this.rigOf(s).radius.map"],
    ["c = this.rig.cap, far", "c = this.rigOf(s).cap, far"],
    ["if (j === 'chest' && (lock.lumbar || lock.thorax)) {", "const { TRUNK, LUMBAR } = this.tab\n    if (j === 'chest' && (lock.lumbar || lock.thorax)) {"],
    ["  report(pose, id) {\n", "  report(pose, id) {\n    const { LUMBAR, LOWER_NECK } = this.tab\n"]
  ],
  // the closed hands are fitted to two hand sizes (81 and 106 mm from wrist to knuckle): a made hand takes the nearer one
  'hold.js': [
    ["const span = Math.round(1000*b.H[b.ix['wrist.'+s]].distanceTo(b.H[b.ix['finger3-1.'+s]]))",
      "const span = 1000*b.H[b.ix['wrist.'+s]].distanceTo(b.H[b.ix['finger3-1.'+s]]) < 93.5 ? 81 : 106"]
  ],
  'foot.js': [
    ["const [x, y, z] = rig.foot[n].at", "const [x, y, z] = (rig.sides?.[s] ?? rig).foot[n].at"],
    ["f = body.rig.foot, yaw", "f = (body.rig.sides?.[s] ?? body.rig).foot, yaw"]
  ]
}

mkdirSync(out, { recursive: true }); mkdirSync(here + 'out/std', { recursive: true })
for (const f of FILES) writeFileSync(here + 'out/std/' + f, read[f]) // unchanged copies, to compare with
for (const f of FILES) {
  let text = read[f]
  if (PATCHES[f]) { text = text.toString(); for (const [a, b, n] of PATCHES[f]) text = patch(text, f, a, b, n) }
  writeFileSync(out + f, text)
}
for (const f of ['eyes.js', 'hide.js', 'limbs.js', 'limbs-pose.js', 'support.js', 'made-parts.js', 'animal.js', 'tail-pose.js', 'collar.js', 'animal-hide.js', 'hoof-foot.js', 'joints.js', 'pose-format.js']) writeFileSync(out + f, readFileSync(here + f))
writeFileSync(out + 'make.js', readFileSync(here + 'make.js', 'utf8').replace("'../pose-studio/page/spine.js'", "'./spine.js'"))
writeFileSync(here + 'out/package.json', '{"type":"module"}\n')

// three: the repository's, or the folder named in THREE_DIR
const three = [process.env.THREE_DIR, here + '../../node_modules/three'].find(d => d && existsSync(d + '/package.json'))
if (!existsSync(here + 'out/node_modules/three')) {
  if (!three) throw Error('three not found: set THREE_DIR to a three 0.159 folder')
  mkdirSync(here + 'out/node_modules', { recursive: true }); symlinkSync(three, here + 'out/node_modules/three')
}
// one plain module file for the pictures in the browser
const module = ['build/three.module.js', 'three.module.js'].map(f => here + 'out/node_modules/three/' + f).find(existsSync)
writeFileSync(here + 'out/three.module.js', readFileSync(module))
writeFileSync(out + 'three.js', "export * from 'three'\n")
console.log('built', out)
