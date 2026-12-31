// Joint by joint posing (joints.js, pose-format.js, the engine's part of it). Needs node build-page.mjs first.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { build, solve, parseRecipe, SCHEMA, SAMPLES, Vector3 } from '../load.mjs'
import { solvePose, jointsOf, gizmo, dots, drag, jawBone, followValues } from '../out/page/joints.js'
import { parseEdit, mirrorEdit, otherSide } from '../out/page/pose-format.js'
import { Matrix4 } from '../out/page/three.js'
import { HIDE_IDS } from '../out/page/hide.js'
import { createEngine } from '../out/page/engine.js'

const MONSTER = { head: { kind: 'deer' }, horns: { kind: 'antlers' }, arms: { pairs: 3 }, tail: { length: 1.6, thick: 1.3 }, feet: { kind: 'hoof' }, fingers: { count: 7 }, cervical: { count: 12 } }
const CASES = [['standard', {}], ['monster', MONSTER], ['long', { upperArm: { length: 2.2, thick: 2 }, clavicle: { length: 2 }, lumbar: { count: 9 }, cervical: { count: 20 }, arms: { pairs: 2 } }]]
const made = new Map()
function body(recipe) {
  const key = JSON.stringify(recipe)
  if (!made.has(key)) { const m = build('man', recipe); jawBone(m); made.set(key, m) }
  return made.get(key)
}
const rows = m => m.info.names.length + 3
const matrix = (M, i) => new Matrix4().fromArray(M, i * 16)
const differs = (a, b, i) => { for (let k = i * 16; k < i * 16 + 16; k++) if (Math.abs(a[k] - b[k]) > 2e-5) return true; return false }
/** The bone's name, and which pair of arms it belongs to. */
function names(m) {
  const list = m.info.names.map(x => { const [n, p] = x.split("~"), help = /^help(\d)-/.exec(n); return { n, pair: +(p ?? help?.[1] ?? 0) } })
  return [...list, { n: 'jaw', pair: 0 }, { n: 'eyeL', pair: 0 }, { n: 'eyeR', pair: 0 }]
}
const gizmoOf = (m, base, edit, id) => gizmo(m.body, m, solvePose(m.body, m, base, edit), base, edit, [], id)
/** The edit with one movement of a joint turned by `by` degrees towards the middle of its range. */
function turned(m, base, edit, id, n, by) {
  const g = gizmoOf(m, base, edit, id), move = g.moves[n], out = { ...edit }
  assert(!g.pair || g.free, 'take the pair over first')
  const a = [...(out[move.id] ?? g.raw[move.id])]
  a[move.i] += move.v > (move.lo + move.hi) / 2 ? -by : by
  out[move.id] = a
  return { edit: out, move }
}

/** What the page writes before an added pair is moved on its own: how it stands while following. */
function takeOver(m, base) {
  const solved = solvePose(m.body, m, base, {}), edit = {}
  for (let p = 1; p < m.info.recipe.arms.pairs; p++) Object.assign(edit, followValues(m.body, m, solved, p), { ['free' + p]: [1] })
  return parseEdit(edit) ?? {}
}

for (const [name, recipe] of CASES) test('with nothing moved the pose is the studio one: ' + name, () => {
  const m = body(recipe)
  for (const pose of ['stand', 'squat', 'armsup', 'lunge']) {
    solve(m, pose)
    const was = (m.body.all ?? m.body.m).map(x => x.elements.slice())
    const s = solvePose(m.body, m, m.body.preset(pose), {})
    assert.equal(s.M.length, rows(m) * 16)
    was.slice(0, m.info.names.length).forEach((e, i) => e.forEach((v, k) => assert(Math.abs(v - s.M[i * 16 + k]) < 1e-5, pose + ' bone ' + i)))
  }
})

const ARMBONE = /^(shoulder01|upperarm|lowerarm|radiusbone|wrist|finger|metacarpal|thumb|palm|fx|collarbone|clavicle|scapula|bladebone|deltoid|elbow|armpit|midarm|armbone|ulnabone|radiusbone|help)/i
const LEGBONE = /^(upperleg|lowerleg|foot|toe|knee|buttock|patella|midleg|thighbone|shinbone|calfbone|fibula|tibia|femur|hoof|heel|nav|cub|cun|ray|tip|tal|sesam)/i

test('taking an added pair over moves nothing', () => {
  for (const [name, recipe] of CASES) for (const pose of ['stand', 'squat', 'armsup']) {
    const m = body(recipe), base = m.body.preset(pose)
    const a = dots(m.body, m, solvePose(m.body, m, base, {}), []), b = dots(m.body, m, solvePose(m.body, m, base, takeOver(m, base)), [])
    a.forEach((d, i) => assert(Math.hypot(...d.at.map((x, k) => x - b[i].at[k])) < .012, name + ' ' + pose + ' ' + d.id))
  }
})

test('turning a joint moves only what hangs on it', () => {
  for (const [name, recipe] of CASES) {
    const m = body(recipe), base = m.body.preset('stand'), list = names(m), was = solvePose(m.body, m, base, {}).M
    const taken = takeOver(m, base), own = solvePose(m.body, m, base, taken).M
    for (const id of jointsOf(m)) {
      const pairId = id.includes('~'), start = pairId ? taken : {}, ref = pairId ? own : was
      const g = gizmoOf(m, base, start, id), side = /([LR])(~\d)?$/.exec(id)?.[1], pair = +(/~(\d)$/.exec(id)?.[1] ?? 0), j = id.replace(/~\d$/, '').replace(/[LR]$/, '')
      for (let n = 0; n < g.moves.length; n++) {
        if (g.moves[n].key === 'height') continue
        const { edit } = turned(m, base, start, id, n, 20), now = solvePose(m.body, m, base, edit).M
        const moved = list.filter((b, i) => differs(ref, now, i)), at = `${name} ${id} ${g.moves[n].key}: ${[...new Set(moved.map(b => b.n + (b.pair ? '~' + b.pair : '')))].slice(0, 12)}`
        if (g.moves[n].key !== 'grip' || g.moves[n].v < 100) assert(moved.length || g.moves[n].key === 'grip', 'nothing moved ' + at)
        if (j === 'jaw') assert(moved.every(b => b.n === 'jaw'), at)
        else if (j === 'eyes') assert(moved.every(b => /^eye[LR]$/.test(b.n)), at)
        else if (j.startsWith('tail')) assert(moved.every(b => /tail/i.test(b.n)), at)
        else if (/^(shoulder|elbow|forearm|radiusbone|wrist|fingers|girdle)$/.test(j)) {
          // one arm of one pair: not the trunk, the head, the legs or the other side; an added pair on its own leaves the first
          const wrong = moved.filter(b => !(ARMBONE.test(b.n) && b.n.endsWith('.' + side))).map(b => b.n)
          assert.deepEqual(wrong, [], name + ' ' + id)
          if (pair) assert(moved.every(b => b.pair === pair), at)
          if (j === 'elbow') assert(moved.every(b => !/^(upperarm01|collarbone|bladebone)/.test(b.n)), at)
          if (j === 'wrist' || j === 'fingers') assert(moved.every(b => !/^(upperarm|collarbone|clavicle)/.test(b.n)), at)
          // (the added pairs may follow the first)
        } else if (/^(hip|knee|ankle|toes)$/.test(j)) {
          assert.deepEqual(moved.filter(b => !(LEGBONE.test(b.n) && b.n.endsWith("." + side))).map(b => b.n), [], at)
          if (j === "knee") assert(moved.every(b => !/^(upperleg01|thighbone)/.test(b.n)), at)
          if (j === 'ankle' || j === 'toes') assert.deepEqual(moved.filter(b => !/^(foot|toe|heel|nav|cub|cun|ray|tip|tal|sesam|hoof)/.test(b.n)).map(b => b.n), [], at)
        } else if (j === 'neck' || j === 'chest' || j === 'loin') assert(moved.every(b => !LEGBONE.test(b.n)), at)
        if (j === 'neck') assert(moved.every(b => !ARMBONE.test(b.n)), at)
      }
    }
  }
})

/** How far apart two bones put the place where they meet. */
const gap = (M, m, a, b, at) => new Vector3().copy(at).applyMatrix4(matrix(M, a)).distanceTo(new Vector3().copy(at).applyMatrix4(matrix(M, b)))

function random(seed) { return () => (seed = (seed * 48271) % 2147483647) / 2147483647 }
/** Every movement of every joint somewhere in (or, with `wild`, far outside) its range. */
function scramble(m, base, seed, wild) {
  const r = random(seed), edit = {}
  if (m.info.limbs) for (let p = 1; p < m.info.recipe.arms.pairs; p++) edit['free' + p] = [1]
  const s = solvePose(m.body, m, base, edit)
  for (const id of jointsOf(m)) {
    const g = gizmo(m.body, m, s, base, edit, [], id)
    for (const move of g.moves) {
      if (move.id === 'root') continue
      const a = edit[move.id] ?? [...g.raw[move.id]]
      a[move.i] = wild && !move.unit ? r() * 360 - 180 : move.lo + r() * (move.hi - move.lo) - move.offset
      edit[move.id] = a
    }
  }
  return parseEdit(edit)
}

test('joints stay closed, and nothing is ever NaN', () => {
  for (const [name, recipe] of CASES) {
    const m = body(recipe), base = m.body.preset('stand'), H = n => m.body.H[m.body.ix[n]]
    for (let seed = 1; seed <= 12; seed++) {
      const s = solvePose(m.body, m, base, scramble(m, base, seed * 7919, seed > 6))
      assert(s.M.every(Number.isFinite), 'NaN ' + name + ' ' + seed)
      assert(dots(m.body, m, s, []).every(d => d.at.every(Number.isFinite)), 'dots ' + name)
      for (const side of 'LR') for (const [a, b] of [['upperleg02', 'lowerleg01'], ['lowerleg02', 'foot'], ['upperarm02', 'lowerarm01'], ['lowerarm02', 'wrist']]) {
        if (!m.body.ix[a + '.' + side]) continue
        const d = gap(s.M, m, m.body.ix[a + '.' + side], m.body.ix[b + '.' + side], H(b + '.' + side))
        if (seed <= 6) assert(d < .012, `${name} ${seed} ${b}.${side} open by ${(d * 1000).toFixed(1)} mm`)
      }
      const head = m.info.limbs?.ix.head ?? m.body.ix.head, hinge = new Vector3(...m.info.jaw.axis)
      assert(gap(s.M, m, head, m.info.names.length, hinge) < 1e-4, 'jaw hinge ' + name)
    }
  }
})

// The words under each slider say which way is plus: the figure has to go that way (stand: faces +z, left is +x).
test('plus is the way the words say', () => {
  const m = body({ tail: { length: 1.5 } }), base = m.body.preset('stand')
  const point = (edit, id) => new Vector3(...dots(m.body, m, solvePose(m.body, m, base, edit), []).find(d => d.id === id).at)
  for (const [id, i, watch, axis, way, start] of [['shoulderL', 0, 'wristL', 'z', 1], ['shoulderL', 1, 'wristL', 'x', 1], ['elbowL', 0, 'wristL', 'z', 1],
    ['hipL', 0, 'kneeL', 'z', 1], ['hipL', 1, 'kneeL', 'x', 1], ['kneeL', 0, 'ankleL', 'z', -1], ['ankleL', 0, 'toesL', 'y', -1],
    ['neck', 0, 'head', 'z', 1], ['loin', 0, 'head', 'z', 1], ['loin', 2, 'head', 'x', -1], ['body', 0, 'head', 'z', 1], ['body', 2, 'head', 'x', -1],
    ['tail0', 0, 'tail2', 'y', 1], ['tail0', 1, 'tail2', 'x', 1], ['girdleL', 0, 'shoulderL', 'y', 1], ['girdleL', 1, 'shoulderL', 'z', 1]]) {
    const g = gizmoOf(m, base, {}, id), mv = g.moves[i], a = [...g.raw[mv.id]]
    a[mv.i] += 25
    const d = point({ [mv.id]: a }, watch)[axis] - point({}, watch)[axis]
    assert(d * way > .005, `${id} ${mv.key}: ${watch} ${axis} ${d}`)
  }
})

test('mirroring: twice gives the same, once mirrors the figure', () => {
  const m = body({}), base = m.body.preset('stand')
  const edit = parseEdit({ shoulderL: [40, 30, 10], elbowL: [70], wristL: [20, 5], hipR: [30, 10, 0], kneeR: [60], neck: [10, 25, 5], fingersL: [0, 30, 0, 0, 0] })
  assert.deepEqual(parseEdit(mirrorEdit(mirrorEdit(edit))), edit)
  assert.equal(otherSide('elbowL~2'), 'elbowR~2')
  const a = dots(m.body, m, solvePose(m.body, m, base, edit), []), b = dots(m.body, m, solvePose(m.body, m, base, mirrorEdit(edit)), [])
  for (const d of a) {
    if (/^(eyes|jaw)$/.test(d.id)) continue
    const other = b.find(x => x.id === (/[LR]$/.test(d.id) ? otherSide(d.id) : d.id))
    assert(Math.hypot(d.at[0] + other.at[0], d.at[1] - other.at[1], d.at[2] - other.at[2]) < .012, d.id + ' ' + d.at + ' / ' + other.at)
  }
})

test('links: the fine changes go round, old links read as before', () => {
  const src = readFileSync(new URL('../page/ui.js', import.meta.url), 'utf8')
  const code = src.slice(src.indexOf('function tidy('), src.indexOf('const store = {'))
  const { encode, decode } = new Function('SCHEMA', 'SAMPLES', 'parseRecipe', 'HIDE_IDS', 'parseEdit', 'btoa', 'atob', code + '\nreturn { encode, decode }')(SCHEMA, SAMPLES, parseRecipe, HIDE_IDS, parseEdit, btoa, atob)
  const old = decode(encode({ r: { head: { size: 2 } }, x: 'woman', p: 'squat', o: 1, s: 2, k: 'both', c: HIDE_IDS[0] }))
  assert(!('e' in old) && !('f' in old), JSON.stringify(old))
  const e = parseEdit({ 'shoulderL~2': [40.04, 90, -.2], free2: [1], jaw: [25], root: [.006, -.339, .016], fingersR: [0, 30, 0, 0, 0] })
  const now = decode(encode({ ...old, e, f: 0 }))
  assert.deepEqual(now.e, e); assert.equal(now.f, 0); assert.deepEqual(decode(encode(now)), now)
  assert.equal(parseEdit({ nonsense: [1], elbowL: ['a'], knee: [1] }), undefined)
  assert.equal(parseEdit({ elbowL: [1e9] }), undefined)
  // the link stays short enough to send
  const m = body(MONSTER), all = scramble(m, m.body.preset('stand'), 5)
  assert(encode({ ...old, e: all }).length < 4000, encode({ ...old, e: all }).length)
})

test('dragging keeps inside the ranges while they are on, and not when they are off', () => {
  const m = body({}), base = m.body.preset('stand')
  const at = id => dots(m.body, m, solvePose(m.body, m, base, {}), []).find(d => d.id === id).at
  const outside = (edit, ids) => ids.flatMap(id => gizmoOf(m, base, edit, id).moves.filter(v => !v.unit && (v.v < v.lo - 1 || v.v > v.hi + 1)).map(v => `${id} ${v.key} ${v.v.toFixed(0)}`))
  for (const [id, by, ids] of [['wristL', [.1, .5, -.6], ['shoulderL', 'elbowL', 'wristL', 'forearmL']], ['elbowL', [-.3, .2, -.3], ['shoulderL', 'elbowL']], ['ankleR', [0, .5, -.7], ['hipR', 'kneeR', 'ankleR']], ['head', [0, -.3, -.4], ['neck', 'loin', 'chest']]]) {
    const to = at(id).map((x, i) => x + by[i])
    const got = drag(m.body, m, base, {}, [], null, { id, to, limits: true, floor: -.9 })
    const e = parseEdit(got.edit)
    assert(e, 'drag of ' + id + ' changed nothing')
    assert.deepEqual(outside(e, ids), [], 'limits kept, ' + id)
    const s = solvePose(m.body, m, base, e); assert(s.M.every(Number.isFinite))
    const free = parseEdit(drag(m.body, m, base, {}, [], null, { id, to, limits: false, floor: -.9 }).edit)
    assert(solvePose(m.body, m, base, free).M.every(Number.isFinite))
  }
})

async function engineJobs() {
  const data = new URL('../out/site/data/', import.meta.url), read = f => readFileSync(new URL(f, data))
  const poses = JSON.parse(gunzipSync(read('poses.bin'))), row = poses.find(r => r.id === 'pose/stand')
  let answer, id = 0
  const run = createEngine(x => answer(x)), ask = job => new Promise(done => { answer = done; run(job) })
  await ask({ type: 'load', sex: 'man', gz: read('man.bin'), animals: read('animals.bin') })
  return more => ask({ type: 'job', id: ++id, sex: 'man', recipe: MONSTER, on: true, s: 2, row, skin: false, have: '', ...more })
}

test('engine: an edit is applied, replayed and left out without a trace', async () => {
  const job = await engineJobs()
  const first = await job({}), same = await job({ e: undefined, joints: true, sel: 'elbowL' })
  assert.equal(same.type, 'result', same.message)
  assert.deepEqual(same.matrices, first.matrices); assert.equal(same.sel.id, 'elbowL'); assert(same.dots.length > 40)
  const moved = await job({ e: { elbowL: [90], jaw: [20] } }); assert.notDeepEqual(moved.matrices, first.matrices)
  const back = await job({}); assert.deepEqual(back.matrices, first.matrices)
  const at = same.dots.find(d => d.id === 'wristL').at, pulled = await job({ joints: true, drag: { serial: 1, id: 'wristL', to: [at[0] + .1, at[1] + .2, at[2] + .1], floor: first.box[1], limits: true }, live: true })
  assert(pulled.edit && !pulled.box)
  const again = await job({ e: parseEdit(pulled.edit) })
  again.matrices.forEach((v, i) => assert(Math.abs(v - pulled.matrices[i]) < 2e-3, 'replay ' + (i >> 4)))
})

test('animal hide follows the tail and arms, with independent eye and jaw bindings only while in use', async () => {
  const job = await engineJobs()
  let have = ''
  async function edit(e) {
    const out = await job({ have, skin: true, look: 'hide', joints: true, e })
    assert.equal(out.type, 'result', out.message)
    assert(out.matrices.every(Number.isFinite))
    have = out.key
    return out
  }
  const rest = await edit({}), { skin, bones, eyes } = rest.geo
  assert(rest.geo.socket && rest.geo.hide && skin.extra && rest.geo.lids && rest.geo.shown)
  const jaw = rest.matrices.length / 16 - 3
  assert(!eyes.J.some(j => j > jaw) && !bones.J.includes(jaw))
  for (const e of [{ tail0: [35, 10] }, { elbowL: [90] }]) {
    const bent = await edit(e)
    assert(!bent.geo, 'reuse the same hide while posing')
    const moved = new Set()
    for (let j = 0; j < jaw; j++) if (differs(rest.matrices, bent.matrices, j)) moved.add(j)
    assert(skin.J.some((j, i) => skin.W[i] > 0 && moved.has(j)), 'moving bones carry the hide')
  }
  const look = await edit({ eyes: [0, 10] })
  assert(look.geo.eyes.J.includes(jaw + 1) && look.geo.eyes.J.includes(jaw + 2))
  assert(!look.geo.bones.J.includes(jaw))
  const turn = await edit({ eyes: [-10, 10] })
  assert(!turn.geo && differs(look.matrices, turn.matrices, jaw + 1))
  const open = await edit({ jaw: [15] })
  assert(open.geo.bones.J.includes(jaw) && differs(rest.matrices, open.matrices, jaw))
  assert.deepEqual(open.geo.eyes.J, eyes.J)
  const reset = await edit({ jaw: [0], eyes: [0, 0] })
  assert.equal(reset.key, rest.key)
  assert.deepEqual(reset.geo.bones.J, bones.J)
  assert.deepEqual(reset.matrices, rest.matrices)
})
