// The heavy work, away from the screen: recipe -> support() -> withSupport() -> make() -> Body -> pose.
// Runs in a Web Worker (or, where none can start, on the page itself). Messages in, plain typed arrays out.
import { quadEngine } from './quad-engine.js'
import { isQuad } from './quad-layout.js'
import { mythForm } from './myth.js'
import { crest } from './crest.js'
import { make, withSupport, reweight } from './make.js'
import { support, measure } from './support.js'
import { Body, Pose } from './pose.js'
import { unpack } from './codec.js'
import { girdleWithin } from './limits.js'
import { prepare } from './hide.js'
import { eyeLayout, eyeballs, lids, faceRoom, skullRoom } from './eyes.js'
import { growSkin } from './limbs.js'
import { solvePose, jawBone, jawSkin, drag, dots, gizmo, followValues } from './joints.js'
import { headSurface, animalLids, neck, withHead, tailHide, hornRims, bareParts, hoofLegs } from './animal-hide.js'

const inflate = async bytes => JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text())
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0))

/** Which part of the screen (`part`) and of the support calculation (`load`) a piece of bone belongs to. */
function partOf(m) {
  const s = m.side, level = m.level?.[0]
  switch (m.kind) {
    case 'horn': return ['horns', null]
    case 'tail': return ['tail', null]
    case 'fingerclaw': return ['hand', 'hand.' + s]
    case 'skull': return ['head', 'skullBase']
    case 'uptooth': return ['head', null]
    case 'jaw': case 'lowtooth': return ['jaw', null]
    case 'vertebra': case 'facet': return level === 'C' ? ['cervical', 'cervical'] : level === 'L' ? ['lumbar', 'lumbar'] : ['ribs', 'thoracic']
    case 'rib': case 'sternum': return ['ribs', 'ribs']
    case 'pelvis': return ['pelvis', 'pelvis']
    case 'collarbone': return ['clavicle', 'clavicle.' + s]
    case 'bladebone': return ['clavicle', 'scapula.' + s]
    case 'armbone': return ['upperArm', 'humerus.' + s]
    case 'ulnabone': case 'radiusbone': return ['forearm', 'forearm.' + s]
    case 'wrist': return ['hand', 'hand.' + s]
    case 'finger': return ['fingers', 'hand.' + s]
    case 'thighbone': return ['thigh', 'femur.' + s]
    case 'tibia': case 'fibula': case 'kneecap': return ['shank', 'shank.' + s]
    default: return ['foot', 'foot.' + s]
  }
}

function normals(P, F) {
  const N = new Float32Array(P.length)
  for (let i = 0; i < F.length; i += 3) {
    const a = F[i] * 3, b = F[i + 1] * 3, c = F[i + 2] * 3
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
    N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.sqrt(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l }
  return N
}

/** Every `step`-th corner as posed: its place, and the lowest and highest values. */
function posed(M, P, J, W, step, box, sample = step) {
  // The skin needs an exact bounding box, but only a subset of positions
  // for framing. A zero sample stride means bounds only.
  const out = new Float32Array(sample ? Math.ceil(P.length / (3 * sample)) * 3 : 0)
  for (let v = 0, o = 0; v < P.length / 3; v += step) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; let a = 0, b = 0, c = 0, t = 0
    for (let k = v * 4; k < v * 4 + 4; k++) {
      const w = W[k]; if (!w) continue
      const m = J[k] * 16; t += w
      a += w * (M[m] * x + M[m + 4] * y + M[m + 8] * z + M[m + 12]); b += w * (M[m + 1] * x + M[m + 5] * y + M[m + 9] * z + M[m + 13]); c += w * (M[m + 2] * x + M[m + 6] * y + M[m + 10] * z + M[m + 14])
    }
    a /= t; b /= t; c /= t
    if (sample && v % sample === 0) { out[o++] = a; out[o++] = b; out[o++] = c }
    if (a < box[0]) box[0] = a; if (b < box[1]) box[1] = b; if (c < box[2]) box[2] = c; if (a > box[3]) box[3] = a; if (b > box[4]) box[4] = b; if (c > box[5]) box[5] = c
  }
  return out
}

export function createEngine(post) {
  const sources = {}
  const four = quadEngine(normals,posed)
  let last = null // the body made last: a new pose alone does not make it again

  let animals = null // the animal skulls, one set for both bodies
  async function load(sex, gz, more) {
    const o = await inflate(gz), { data, bones, rig } = o
    if (more) animals = await inflate(more)
    if (animals) data.animals = animals
    // Which skin follows which bone is worked out once, on the standard body; every made body keeps it (about 250 ms saved each time).
    const std = make(data, bones, rig, {}), body = new Body(std.data, std.rig), skins = std.data.parts.map((p, i) => {
      if (p.name !== 'skin') return null
      const J = p.J.slice(), W = p.W.slice(); body.ease(J, W, p.P, p.F)
      return { i, J, W, names: body.bones.map(b => b.name) } // names: the spine bones differ from body to body
    })
    const low = Math.min(...std.info.pieces.filter(m => m.kind === 'uptooth').flatMap(m => Array.from({ length: m.count }, (_, i) => std.bones.P[(m.start + i) * 3 + 1])))
    sources[sex] = { data, bones, rig, teeth: low, measured: measure(data, rig), eased: skins.find(Boolean) }
  }

  /** The eased weights of the standard skin, with the bone numbers of this body. Where the count of vertebrae differs,
   *  the skin of neck and loins goes to the vertebra bones, as make() does it. */
  function weights(eased, made, body) {
    const J = new Uint8Array(eased.J.length), W = eased.W.slice(), to = eased.names.map(n => body.ix[n])
    for (let i = 0; i < J.length; i++) {
      if (!W[i]) continue
      const j = to[eased.J[i]]
      if (j === undefined) { W[i - i % 4] += W[i]; W[i] = 0 } else J[i] = j // a bone that this body has not got: the first one takes its share
    }
    if (made.info.levels) reweight(made.data, made.info.levels, J, W, made.data.parts[eased.i].P)
    return [J, W]
  }

  /** The hide look: every corner of the unmade skin, and the triangles with the seams of the file closed. */
  function hidden(src) {
    if (src.hide) return src.hide
    const h = prepare(src.data), skin = h.data.parts.find(p => p.name === 'skin'), first = []
    h.weld.forEach((a, i) => { first[a] ??= i })
    const q = new Uint16Array(bytes(skin.p).buffer), rest = Float64Array.from(q, (v, i) => skin.lo[i % 3] + v / 65535 * skin.size[i % 3])
    h.data.animals = src.data.animals
    return src.hide = { ...h, rest, weld: i => i < h.weld.length ? first[h.weld[i]] : i }
  }

  /** Open jaw: the hide that is pulled out between the lips is the inside of the mouth. Colours it so.
   *  `scale`: how much bigger the head is than the one of the file. */
  function gape(P, S, F, extra, scale) {
    const long = (Q, a, b) => Math.hypot(Q[a * 3] - Q[b * 3], Q[a * 3 + 1] - Q[b * 3 + 1], Q[a * 3 + 2] - Q[b * 3 + 2])
    let lo = Infinity, hi = -Infinity // the inside of the mouth of the file says where the mouth is
    for (let i = 0; i < extra.length / 3; i++) if (extra[i * 3 + 1] === 2) { lo = Math.min(lo, S[i * 3 + 1]); hi = Math.max(hi, S[i * 3 + 1]) }
    const n = extra.length / 3, now = new Float64Array(n), was = new Float64Array(n)
    for (let k = 0; k < F.length; k += 3) {
      const a = F[k], b = F[k + 1], c = F[k + 2]
      if (![a, b, c].every(i => S[i * 3 + 1] > lo - .012 && S[i * 3 + 1] < hi + .012 && Math.abs(S[i * 3]) < .036 && S[i * 3 + 2] > S[a * 3 + 2] - .05)) continue
      const x = long(P, a, b) + long(P, b, c) + long(P, c, a), y = long(S, a, b) + long(S, b, c) + long(S, c, a)
      for (const i of [a, b, c]) { now[i] += x; was[i] += y * scale }
    }
    // how far pulled out each corner is, softened at the sides of the mouth
    for (let i = 0; i < n; i++) {
      if (!was[i] || extra[i * 3 + 1] === 2) continue
      const step = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
      const m = 2 * step(now[i] / was[i], 1.2, 2.1) * (1 - step(Math.abs(S[i * 3]), .02, .034))
      if (m > extra[i * 3 + 1]) extra[i * 3 + 1] = m
    }
  }

  /** Upper teeth: in a face where they sit above the line of the lips they are set lower, or the upper lip would hide them. */
  function showTeeth(T, pieces, data, low, scale) {
    const eyes = data.parts.find(p => p.name === 'eyes'), line = eyes.lo[1] + eyes.size[1] / 2 - .071, upper = pieces.filter(m => m.kind === 'uptooth')
    const drop = Math.max(0, low - line + .007) * scale // low: the lower edge of these teeth on the standard body
    for (const m of upper) for (let i = m.start * 3; i < (m.start + m.count) * 3; i += 3) T[i + 1] -= drop
  }

  /** The unmade skin of the file, for finding where to cut it. */
  function unmade(src) {
    if (src.rest) return src.rest
    const skin = src.data.parts.find(p => p.name === 'skin' && p.face), q = new Uint16Array(bytes(skin.p).buffer)
    return src.rest = Float64Array.from(q, (v, i) => skin.lo[i % 3] + v / 65535 * skin.size[i % 3])
  }

  /** The hide of the animal parts (animal-hide.js): neck and head in place of the human head, the tail, rims round the
   *  horns; the leg drawn on into a hoof. Returns the mesh and the corners that take the body's own normals. */
  function beast(skin, src, made, body, rest, base, eyes, jawRow, seed, species) {
    let fixed = []
    const A = made.info.animal, head = body.ix.head, hide = A && src.data.animals[A.kind].hide
    if (made.info.recipe.feet.kind === 'hoof') skin = hoofLegs(skin, { base, made, names: body.bones.map(b => b.name) })
    if (hide) {
      const c = src.rig.spine.C5
      const surface = headSurface(hide, A, eyes, seed, species)
      skin = neck(skin, { base, rest, at: { y: c[1], z: c[2] }, made, head, hide, surface })
      skin = withHead(skin, surface, head, jawRow)
    }
    if (made.info.tail) ({ skin, fixed } = tailHide(skin, { made, root: body.ix.root, names: body.bones.map(b => b.name) }))
    if (skin.extra) skin = hornRims(skin, { made, head })
    return { skin, fixed }
  }

  function build(job) {
    const src = sources[job.sex], hide = job.look === 'hide' ? hidden(src) : null
    // the pose's own jaw: the skin and the teeth are only made for it once it is used
    const jaw = job.e?.jaw?.[0] ?? 0, gaping = !!jaw, teeth = (job.recipe.jaw?.open ?? 0) + jaw >= 6
    // Keep the original head bindings until a joint moves. Angle changes then only need matrices.
    const looking = !!(job.e?.eyes?.[0] || job.e?.eyes?.[1])
    const key = JSON.stringify([job.sex, job.recipe, job.on, job.s, !!hide, gaping, teeth, looking, job.w])
    if (last?.key === key && (last.skin || !job.skin)) return last
    const full = support(job.recipe, src.measured, { s: job.s }), shown = job.on ? full : support(job.recipe, src.measured, { s: job.s, support: false })
    const made = make(hide?.data ?? src.data, src.bones, src.rig, job.on ? withSupport(job.recipe, full.sizes) : job.recipe, { skin: job.skin, seed: job.w?.seed, species:job.w?.id })
    if (gaping) jawBone(made)
    const body = new Body(made.data, made.rig), B = made.bones
    const eyes = eyeLayout(made, src.data.parts.find(p => p.name === 'eyes')), shut = !made.info.recipe.eyes.show
    skullRoom(eyes, B.P, made.info.pieces)
    // parts and burdens, per corner of the bones
    const count = B.P.length / 3, part = new Uint8Array(count), side = new Uint8Array(count), loadId = new Int16Array(count).fill(-1), parts = [], loadKeys = []
    const atlas = made.rig.spine.skull, size = made.info.recipe.head.size
    for (const m of made.info.pieces) {
      const [p, l] = partOf(m)
      let pi = parts.indexOf(p); if (pi < 0) pi = parts.push(p) - 1
      let li = -1; if (l) { li = loadKeys.indexOf(l); if (li < 0) li = loadKeys.push(l) - 1 }
      part.fill(pi, m.start, m.start + m.count); side.fill(m.side === 'L' ? 0 : 1, m.start, m.start + m.count)
      // only the base of the skull, where it sits on the neck, carries the head
      for (let v = m.start; v < m.start + m.count; v++) if (l !== 'skullBase' || Math.hypot(B.P[v * 3] - atlas[0], B.P[v * 3 + 1] - atlas[1], B.P[v * 3 + 2] - atlas[2]) < .042 * Math.max(1, size)) loadId[v] = li
    }
    const get = (o, k) => { const [a, s] = k.split('.'); const v = s ? o?.[a]?.[s] : o?.[a]; return typeof v === 'number' ? v : v?.size ?? 1 }
    const loads = loadKeys.map(k => ({ key: k, load: get(shown.loads, k), thick: get(full.sizes, k), over: full.over.includes(k), short: shown.short.includes(k) || get(shown.loads, k) > job.s * 1.001 }))
    const headBone = body.ix.head
    const geo = { bones: { P: B.P, N: normals(B.P, B.F), J: B.J, W: B.W, F: B.F, part, side, loadId }, eyes: eyeballs(eyes, headBone) }
    // each eye turns on a bone of its own (joints.js)
    if (looking) geo.eyes.J = Uint16Array.from(geo.eyes.J, (x, i) => i % 4 ? x : made.info.names.length + 1 + Math.floor(i / 4 / (geo.eyes.J.length / 8)))
    const animal = !!made.info.animal
    geo.hide = !!hide; geo.socket = animal
    if (hide) { const shown = bareParts(made, animal && src.data.animals[made.info.animal.kind].hide, geo.bones.N, job.w?.seed, job.w?.id); if (shown) geo.shown = shown }
    if (hide) geo.lids = (animal ? animalLids : lids)(eyes, headBone, !shut)
    if (hide && !animal && teeth) { // an open mouth shows its teeth
      const F = []
      for (const m of made.info.pieces) if (m.kind === 'uptooth' || m.kind === 'lowtooth') for (let k = m.tri; k < m.tri + m.tris * 3; k++) F.push(B.F[k])
      geo.teeth = { P: B.P.slice(), N: geo.bones.N, J: B.J, W: B.W, F: Uint32Array.from(F) }
    }
    let crestBase
    if (job.skin) {
      const skin = made.data.parts.find(p => p.name === 'skin')
      const [J, W] = weights(src.eased, made, body)
      let F = Uint32Array.from(skin.F), extra
      if (hide) {
        if (!animal) faceRoom(eyes, skin.P, hide.rest, shut)
        F = F.map(hide.weld)
        extra = new Float32Array(skin.P.length); extra.set(hide.attr.subarray(0, extra.length))
        const j = made.info.recipe.jaw
        if (!animal && teeth) gape(gaping ? opened(made, skin.P) : skin.P, hide.rest, F, extra, eyes[0].base / .0135 * Math.max(1, j.size * Math.sqrt(j.long)) ** .8)
      }
      const grown = growSkin({ P: skin.P, J, W, F }, made) // hands and added arms
      if (gaping && !animal) Object.assign(grown, jawSkin(made, grown.J, grown.W))
      if (extra && grown.from) { // new corners take the colours of the corner they were made from
        const more = new Float32Array(grown.P.length); more.set(extra)
        for (let i = skin.P.length / 3; i < more.length / 3; i++) { const a = grown.from[i]; if (a >= 0) for (let c = 0; c < 3; c++) more[i * 3 + c] = more[a * 3 + c]; if (grown.claw[i]) more[i * 3 + 1] = grown.claw[i] }
        extra = more
      }
      const { skin: done, fixed } = beast({ P: grown.P, J: grown.J, W: grown.W, F: grown.F, extra }, src, made, body, hide?.rest ?? unmade(src), skin.P.length / 3, eyes, gaping ? made.info.names.length : null, job.w?.seed, job.w?.id)
      const N = normals(done.P, done.F)
      for (const [i, n] of fixed) N.set(n, i * 3)
      geo.skin = { P: done.P, N, J: done.J, W: done.W, F: done.F, extra: done.extra }
      // Preserve the original arrays before mythForm replaces or extends the
      // surface. A change of finish can reuse this body and all its bindings.
      if (hide && job.w) crestBase = { ...geo.skin }
      if (geo.teeth) showTeeth(geo.teeth.P, made.info.pieces, src.data, src.teeth, eyes[0].base / .0135)
    }
    if(job.w) mythForm(geo,body,made,job.w,parts,normals)
    return last = {
      key, skin: job.skin, made, body, geo, crestBase, eyes, headBone,
      report: { parts, loads, status: full.status, over: full.over, neck: { lift: made.info.neck.lift, stretch: made.info.neck.stretch }, mass: shown.mass.total }
    }
  }

  /** The skin of the face with the mouth a little open, for finding what becomes its inside. */
  function opened(made, P) {
    const share = made.info.jawSkin, out = Float32Array.from(P), [, y, z] = made.info.jaw.axis, c = Math.cos(.4), s = Math.sin(.4)
    for (let i = 0; share && i < share.length; i++) if (share[i]) {
      const dy = P[i * 3 + 1] - y, dz = P[i * 3 + 2] - z
      out[i * 3 + 1] += share[i] * (dy * c - dz * s - dy); out[i * 3 + 2] += share[i] * (dy * s + dz * c - dz)
    }
    return out
  }

  /** The chosen pose as the studio's numbers give it, before the fine changes. */
  function chosen(m, sex, row) {
    const b = m.body; b.anchor = null; b.hits = []
    let pose
    if (row.key) pose = b.preset(row.key)
    else if (row.angles) pose = unpack({ source: row.id, angles: row.angles, fist: row.fist, handShape: row.handShape }, sex)
    else { pose = Pose.from(row.frame); for (const s of 'LR') pose.girdle[s] = girdleWithin(pose.girdle[s]) }
    return pose
  }

  let held = null // the drag under way: from the press to the release

  let queue = Promise.resolve()
  async function handle(job) {
    if (job.type === 'load') {
      if(job.sex==='animals') animals ??= await inflate(job.animals)
      else await load(job.sex, job.gz, job.animals)
      return post({ type: 'loaded', sex: job.sex })
    }
    if (isQuad(job.w)) {
      const start=performance.now(), out=four(job,animals)
      out.ms=performance.now()-start
      return post(out,[out.matrices,out.samples,out.part,out.side,out.load].map(a=>a.buffer))
    }
    const hybrid = job.w?.id === 'ghost' || job.w?.id === 'centaur'
    if(hybrid) {
      // Never apply a human lower limb recipe to the proxy below the join.
      job.recipe = {...job.recipe}
      for (const k of ['feet','tail','foot','shank','thigh']) delete job.recipe[k]
    }
    const t0 = performance.now(), m = build(job), base = chosen(m, job.sex, job.row)
    let edit = job.e ?? {}
    const hiddenJoint = id => /^(ankle|hip|toes|knee|tail)/.test(id)
    if(hybrid) {
      // A horse has its own stance. Upper body angles come from the selected pose.
      const stand = m.body.preset('stand')
      base.root.copy(stand.root)
      for(const k of Object.keys(stand.q)) if(/^(pelvis|thigh|shin|foot|toes)/.test(k)) base.q[k].copy(stand.q[k])
      edit = Object.fromEntries(Object.entries(edit).filter(([id])=>!hiddenJoint(id)))
      if(job.w.id==='centaur') edit.body=[0,edit.body?.[1]??0,0]
    }
    if (job.drag) { // `to` is where the finger is, in the body's own space
      const d = job.drag, now = held?.serial === d.serial && held.made === m.made ? held.state : null
      const got = drag(m.body, m.made, base, edit, m.eyes, now, d)
      held = { serial: d.serial, made: m.made, state: got.state }; edit = got.edit
    }
    const solved = solvePose(m.body, m.made, base, edit, m.eyes), M = solved.M
    const box = [9, 9, 9, -9, -9, -9], B = m.geo.bones
    // while a finger drags a joint or a slider, only the matrices are wanted: the figure stays where it stands
    let samples = job.live ? new Float32Array(0) : posed(M, B.P, B.J, B.W, 7, box)
    const proxyCount=samples.length/3
    // The ghost train has no bones. Add the exposed surface to the framing probes.
    if (!job.live && m.geo.skin) {
      const frameSkin = ['centaur','ghost','dwarf','titan','minotaur','zombie','alien','burrow'].includes(job.w?.id)
      const g = m.geo.skin, a = posed(M, g.P, g.J, g.W, 1, box, frameSkin ? 6 : 0)
      if (a.length) {
        const b = new Float32Array(samples.length + a.length)
        b.set(samples); b.set(a, samples.length); samples = b
      }
    }
    const n = samples.length / 3, part = new Uint8Array(n), side = new Uint8Array(n), lid = new Int16Array(n)
    for(let i=proxyCount;i<n;i++){part[i]=m.report.parts.indexOf('pelvis');lid[i]=-1}
    for (let i = 0; i < proxyCount; i++) { part[i] = B.part[i * 7]; side[i] = B.side[i * 7]; lid[i] = B.loadId[i * 7] }
    const out = { type: 'result', id: job.id, proxyCount, matrices: M, box: job.live ? null : box, air: (job.w?.id==='ghost' ? .16 : hybrid ? 0 : job.row.air ? .15 : 0) + (edit.height?.[0] ?? 0) / 100, samples, part, side, load: lid, report: m.report, ms: performance.now() - t0 }
    if (job.drag) out.edit = edit
    if (job.joints) { // for the joint points, the sliders and the axes on the screen
      out.dots = dots(m.body, m.made, solved, m.eyes)
      if(hybrid) out.dots=out.dots.filter(d=>!hiddenJoint(d.id) && !(job.w.id==='centaur' && d.id==='body'))
      out.sel = job.sel ? gizmo(m.body, m.made, solved, base, edit, m.eyes, job.sel) : null
      out.pairs = m.made.info.recipe.arms.pairs
      out.follow = {}; for (let p = 1; p < out.pairs; p++) if (!edit['free' + p]?.[0]) Object.assign(out.follow, followValues(m.body, m.made, solved, p))
      out.ms = performance.now() - t0
    }
    // the geometry is sent only when it is new to the page
    const layer = m.crestBase && ['plate','mane','pebble'].includes(job.layer) ? job.layer : ''
    out.key = m.key + layer + (m.skin ? '+' : '')
    const give = job.have !== out.key
    // where the eyes are now, for the finger: place, radius and the way they look
    const h = M.subarray(m.headBone * 16, m.headBone * 16 + 16)
    out.eyes = m.eyes.map(e => {
      const x = Math.sin(e.yaw ?? 0), z = Math.cos(e.yaw ?? 0), front = [e.C[0] + x * e.c, e.C[1], e.C[2] + z * e.c] // an animal eye looks to the side
      return { at: [0, 1, 2].map(d => h[d] * front[0] + h[4 + d] * front[1] + h[8 + d] * front[2] + h[12 + d]), look: [0, 1, 2].map(d => h[d] * x + h[8 + d] * z), r: Math.max(e.a, e.b) }
    })
    if (give) {
      out.geo = m.crestBase
        ? { ...m.geo, ...crest(m.crestBase, m.body, m.made.info.recipe, job.w, normals, layer) }
        : m.geo
      if (job.thumbnail && job.look === 'hide') {
        out.geo = { ...out.geo }
        delete out.geo.bones
      }
    }
    out.ms = performance.now() - t0
    post(out, [out.matrices.buffer, samples.buffer, part.buffer, side.buffer, lid.buffer])
  }
  return job => { queue = queue.then(() => handle(job)).catch(e => post({ type: 'error', id: job.id, sex: job.sex, message: String(e?.stack || e) })) }
}
