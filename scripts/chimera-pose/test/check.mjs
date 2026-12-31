// What must hold for every made body (pass lines 2, 3, 4). check(who, recipe) -> { bad: [text], max: {...} }
import { build, source, skinned, make, solve, SCHEMA } from '../load.mjs'
import { room } from '../out/page/limbs.js'

const dist = (a, i, b, j) => Math.hypot(a[i * 3] - b[j * 3], a[i * 3 + 1] - b[j * 3 + 1], a[i * 3 + 2] - b[j * 3 + 2])
const gap = (P, a, b) => { let best = 9; for (let i = a.start; i < a.start + a.count; i++) for (let j = b.start; j < b.start + b.count; j++) { const d = (P[i * 3] - P[j * 3]) ** 2 + (P[i * 3 + 1] - P[j * 3 + 1]) ** 2 + (P[i * 3 + 2] - P[j * 3 + 2]) ** 2; if (d < best) best = d } return Math.sqrt(best) }
/** Whether an edge of a goes through a triangle of b. */
function crosses(P, F, a, b) {
  const v = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], sub = (x, y) => [x[0] - y[0], x[1] - y[1], x[2] - y[2]], dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2]
  const cross = (x, y) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
  const box = q => [0, 1, 2].map(c => [Math.min(...q.map(x => x[c])), Math.max(...q.map(x => x[c]))])
  const all = x => { const out = []; for (let f = x.tri; f < x.tri + x.tris * 3; f += 3) { const q = [v(F[f]), v(F[f + 1]), v(F[f + 2])]; out.push({ q, box: box(q) }) } return out }
  const bounds = x => box(Array.from({ length: x.count }, (_, i) => v(x.start + i))), B = bounds(b), overlap = (x, y) => x.every(([lo, hi], c) => hi >= y[c][0] && lo <= y[c][1])
  if (!overlap(bounds(a), B)) return false
  const other = all(b)
  for (const { q } of all(a).filter(t => overlap(t.box, B))) for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) {
    const o = q[i], d = sub(q[j], o), line = box([q[i], q[j]])
    for (const t of other) {
      if (!overlap(line, t.box)) continue
      const e1 = sub(t.q[1], t.q[0]), e2 = sub(t.q[2], t.q[0]), h = cross(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-15) continue
      const s = sub(o, t.q[0]), u = dot(s, h) / det; if (u < 0 || u > 1) continue
      const k = cross(s, e1), w = dot(d, k) / det; if (w < 0 || u + w > 1) continue
      const at = dot(e2, k) / det; if (at >= 0 && at <= 1) return true
    }
  }
  return false
}
/** The same between the surfaces: the nearest corners of one piece against the triangles of the other, both ways. */
function near(P, F, a, b) {
  const corners = gap(P, a, b), sub = (i, j) => [P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2]
  const toTriangle = (p, i, j, k) => { // Ericson, Real-Time Collision Detection 5.1.5
    const ab = sub(j, i), ac = sub(k, i), ap = sub(p, i), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return Math.hypot(...ap)
    const bp = sub(p, j), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return Math.hypot(...bp)
    const off = (s, v, w) => Math.hypot(...ap.map((x, c) => x - s * ab[c] - v * ac[c]))
    const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return off(d1 / (d1 - d3), 0)
    const cp = sub(p, k), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return Math.hypot(...cp)
    const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return off(0, d2 / (d2 - d6))
    const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 >= d3 && d5 >= d6) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return off(1 - w, w) }
    const all = 1 / (va + vb + vc); return off(vb * all, vc * all)
  }
  if (!FULL && corners <= .001) return corners // within the line whatever the standard has
  let best = corners
  const margin = .006
  for (const [x, y] of [[a, b], [b, a]]) {
    const at = new Map(); for (let f = y.tri; f < y.tri + y.tris * 3; f++) (at.get(F[f]) ?? at.set(F[f], []).get(F[f])).push(f - (f - y.tri) % 3)
    for (let i = x.start; i < x.start + x.count; i++) {
      let low = 9; const d = []
      for (let j = y.start; j < y.start + y.count; j++) { const e = (P[i * 3] - P[j * 3]) ** 2 + (P[i * 3 + 1] - P[j * 3 + 1]) ** 2 + (P[i * 3 + 2] - P[j * 3 + 2]) ** 2; d.push(e); if (e < low) low = e }
      low = Math.sqrt(low); if (low > corners + margin) continue
      const seen = new Set()
      d.forEach((e, k) => { if (e <= (low + margin) ** 2) for (const f of at.get(y.start + k) ?? []) if (!seen.has(f)) { seen.add(f); best = Math.min(best, toTriangle(i, F[f], F[f + 1], F[f + 2])) } })
    }
  }
  if (best > .0008 && (crosses(P, F, a, b) || crosses(P, F, b, a))) return 0
  return best
}
const gapAny = (P, a, list) => Math.min(...list.map(b => ({ b, g: gap(P, a, b) })).sort((x, y) => x.g - y.g).slice(0, 3).map(x => near(P, FACES, a, x.b)))
let FACES, FULL = false
const touch = (P, a, b) => near(P, FACES, a, b)
const posed = m => { solve(m, 'stand'); return skinned(m.body, m.bones.P, m.bones.J, m.bones.W) }
const factor = (...x) => Math.max(1, ...x.flat())
const sides = v => [v.L, v.R]

/** Every joint of a made body: [name, gap in metres, how much the things at it have grown]. */
function joints(m, P) {
  FACES = m.bones.F
  const q = m.info.recipe, t = q.thick, all = m.info.pieces.filter(p => !p.pair), of = // added arms are checked in limbs.test.mjs
    (kind, side) => all.filter(p => p.kind === kind && (!side || p.side === side)), one = (kind, side) => of(kind, side)[0], out = []
  const column = m.info.column.map(v => ({ ...v, piece: all.find(p => p.kind === 'vertebra' && p.level === v.name) }))
  const grown = v => factor(v.h, v.size, t[v.src[0] === 'L' ? 'lumbar' : v.src[0] === 'T' ? 'thoracic' : 'cervical'], v.src === 'C1' || v.src === 'C2' ? t.skullBase : 1)
  for (let i = 1; i < column.length; i++) { const a = column[i - 1], b = column[i]; let g = touch(P, a.piece, b.piece)
    for (const f of all.filter(p => p.kind === 'facet' && p.level === b.name)) g = Math.min(g, Math.max(touch(P, a.piece, f), touch(P, f, b.piece)))
    out.push({ key: `spine ${a.src}-${b.src}`, name: `${a.name}-${b.name}`, g, s: factor(grown(a), grown(b)) }) }
  const skull = one('skull'), jaw = one('jaw'), sacrum = of('pelvis').filter(p => p.count > 1000).sort((a, b) => a.count - b.count)[0]
  const head = factor(q.head.size * factor(q.head.tall, q.head.wide, q.head.deep), t.skullBase, t.cervical)
  out.push({ name: 'skull-top vertebra', g: touch(P, column.at(-1).piece, skull), s: head })
  out.push({ name: 'jaw-skull', g: touch(P, jaw, skull), s: factor(q.head.size * factor(q.head.tall, q.head.wide, q.head.deep)) })
  out.push({ name: 'sacrum-lumbar', g: touch(P, sacrum, column[0].piece), s: factor(q.pelvis.width, t.pelvis, t.lumbar, q.lumbar.length) })
  for (const r of of('rib')) out.push({ key: `rib ${r.rib}${r.side}`, name: `rib ${r.level}${r.side}-vertebra`, g: touch(P, r, column.find(v => v.name === r.level).piece), s: factor(q.ribs.width, q.ribs.depth, t.ribs, t.thoracic) })
  for (const s of 'LR') {
    const hand = factor(q.hand.size, t.hand[s], q.fingers.length), arm = factor(q.upperArm.thick[s], q.forearm.thick[s], q.upperArm.length[s], q.forearm.length[s], t.humerus[s], t.forearm[s])
    const leg = factor(q.thigh.thick[s], q.shank.thick[s], q.thigh.length[s], q.shank.length[s], t.femur[s], t.shank[s])
    const clav = one('collarbone', s), blade = one('bladebone', s), hum = one('armbone', s), ulna = one('ulnabone', s), radius = one('radiusbone', s), wrist = of('wrist', s), femur = one('thighbone', s), tibia = one('tibia', s), hip = of('pelvis', s).sort((a, b) => b.count - a.count)[0]
    const add = (name, g, sc) => out.push({ name: name + ' ' + s, key: name + ' ' + s, g, s: sc })
    add('clavicle-breastbone', gapAny(P, clav, of('sternum')), factor(t.clavicle[s], q.clavicle.length[s], q.ribs.depth, q.ribs.width))
    add('clavicle-blade', touch(P, clav, blade), factor(t.clavicle[s], t.scapula[s], q.clavicle.length[s]))
    add('blade-humerus', touch(P, blade, hum), factor(arm, t.scapula[s], q.clavicle.length[s]))
    add('humerus-ulna', touch(P, hum, ulna), arm); add('humerus-radius', touch(P, hum, radius), arm); add('radius-ulna', touch(P, radius, ulna), arm)
    add('radius-wrist', gapAny(P, radius, wrist), factor(arm, hand))
    for (const f of of('finger', s)) {
      const [, n, k] = /finger(\d)-(\d)/.exec(f.own), before = k === '1' ? wrist : of('finger', s).filter(x => x.own.startsWith(`finger${n}-${k - 1}.`))
      add(`finger${n}-${k}`, gapAny(P, f, before), factor(hand, k === '1' ? q.fingers.length : 1))
    }
    add('femur-hipbone', touch(P, femur, hip), factor(q.pelvis.width, t.pelvis, t.femur[s], q.thigh.thick[s], q.thigh.length[s]))
    add('femur-tibia', touch(P, femur, tibia), leg); add('kneecap-femur', touch(P, one('kneecap', s), femur), leg)
    add('tibia-foot', gapAny(P, tibia, of('foot', s)), factor(leg, q.foot.size, t.foot[s]))
  }
  return out
}

const std = {}
function standard(who) {
  return std[who] ??= (() => {
    const m = build(who, {}), P = posed(m), by = {}
    FULL = true; for (const j of joints(m, P)) by[j.key ?? j.name] = j.g; FULL = false
    return { m, P, by }
  })()
}

/** Depth of the standard spine at a height. */
function lineZ(S, y) {
  const n = ['L5', 'L4', 'L3', 'L2', 'L1', 'T12', 'T11', 'T10', 'T9', 'T8', 'T7', 'T6', 'T5', 'T4', 'T3', 'T2', 'T1', 'C7', 'C6', 'C5', 'C4', 'C3', 'C2', 'C1', 'skull']
  if (y <= S.L5[1]) return S.L5[2]
  for (let i = 1; i < n.length; i++) { const a = S[n[i - 1]], b = S[n[i]]; if (y <= b[1]) return a[2] + (b[2] - a[2]) * (y - a[1]) / (b[1] - a[1]) }
  return S.skull[2]
}

export function check(who, recipe) {
  const m = build(who, recipe), q = m.info.recipe, t = q.thick, base = standard(who), bad = [], max = { joint: 0, spacing: 0, tooth: 0, condyle: 0, rib: 0 }
  const note = (kind, v) => { max[kind] = Math.max(max[kind], v) }
  const P = posed(m), rest = m.bones.P
  // numbers
  const finite = (a, what) => { for (const x of a) if (!Number.isFinite(x)) return bad.push('NaN in ' + what) }
  finite(rest, 'bones'); finite(P, 'posed bones'); for (const p of m.data.parts) finite(p.P, 'part ' + p.name)
  finite(m.data.bones.flatMap(b => b.head), 'joints'); finite(Object.values(m.rig.spine).flat(), 'spine'); for (const s of 'LR') finite(Object.values(m.rig.sides[s]).flatMap(v => typeof v === 'number' ? [v] : Array.isArray(v) ? v.flat() : Object.values(v).flatMap(f => f.at)), 'rig side')
  finite([m.data.floor], 'floor'); finite(m.body.m.flatMap(x => x.elements), 'matrices')
  // no bone lost: vertebrae and ribs as asked, everything else once per piece of the standard
  const count = list => list.filter(p => !p.pair).reduce((a, p) => (a[p.kind] = (a[p.kind] ?? 0) + 1, a), {}), want = count(base.m.info.pieces), have = count(m.info.pieces)
  want.finger = 6 * q.fingers.count; want.wrist += 2 * (q.fingers.count - 5) // three bones a finger, one palm bone each but the thumb's
  want.vertebra = q.lumbar.count + Math.max(12, q.ribs.pairs) + q.cervical.count; want.rib = 2 * q.ribs.pairs
  for (const k in want) if (k !== 'facet' && (have[k] ?? 0) !== want[k]) bad.push(`pieces ${k}: ${have[k] ?? 0}, wanted ${want[k]}`)
  // neighbouring vertebrae are the asked distance apart (line 2)
  const S = source(who).rig.spine, order = Object.keys(S).filter(n => n !== 'skull').concat('skull'), rise = n => Math.hypot(...S[order[order.indexOf(n) + 1]].map((x, c) => x - S[n][c]))
  const names = [...m.info.column.map(v => v.name), 'skull'], tho = m.info.column.filter(v => v.src[0] === 'T')
  const squeeze = q.ribs.mode === 'pack' && tho.length > 12 ? order.filter(n => n[0] === 'T').reduce((a, n) => a + rise(n), 0) / tho.reduce((a, v) => a + rise(v.src), 0) : 1
  m.info.column.forEach((v, i) => {
    const grown = m.info.neck.levels.includes(v.name) ? m.info.neck.stretch : 1 // the neck made longer to carry a big head clear of the chest
    const f = grown * (v.src[0] === 'L' ? q.lumbar.length : v.src[0] === 'T' ? squeeze * room(q.arms.pairs) : v.src === 'C1' || v.src === 'C2' ? 1 : q.cervical.length)
    const d = Math.hypot(...m.rig.spine[names[i + 1]].map((x, c) => x - m.rig.spine[v.name][c])), off = Math.abs(d / (rise(v.src) * f) - 1)
    note('spacing', off); if (off > .05) bad.push(`spacing ${v.name}: off by ${(off * 100).toFixed(1)}%`)
  })
  // joints apart (line 2)
  for (const j of joints(m, P)) {
    let was = base.by[j.key ?? j.name]
    if (was === undefined && j.key?.startsWith('spine')) { const [a] = j.key.slice(6).split('-'); was = Math.max(...Object.entries(base.by).filter(([k]) => k.startsWith('spine') && k.includes(a)).map(x => x[1])) }
    const over = j.g - Math.max(was, 0) * j.s
    note('joint', over); if (over > .001) bad.push(`joint ${j.name}: ${(j.g * 1000).toFixed(1)} mm (standard ${(was * 1000).toFixed(1)}, grown ${j.s.toFixed(2)})`)
  }
  // lower teeth go with the jaw, the condyles stay in their sockets (line 3)
  const B = base.m.bones.P, at = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]]
  for (const p of m.info.pieces.filter(p => p.kind === 'lowtooth')) for (let i = p.start; i < p.start + p.count; i++) {
    const s = base.m.info.pieces.find(x => x.piece === p.piece), want = m.info.jaw.map(at(B, s.start + i - p.start)), d = Math.hypot(...want.map((x, c) => x - rest[i * 3 + c]))
    note('tooth', d); if (d > 2e-4) { bad.push('lower tooth does not follow the jaw'); i = 1e9 }
  }
  const jaw = m.info.pieces.find(p => p.kind === 'jaw'), jaw0 = base.m.info.pieces.find(p => p.kind === 'jaw'), skull = m.info.pieces.find(p => p.kind === 'skull'), skull0 = base.m.info.pieces.find(p => p.kind === 'skull')
  for (const s of 'LR') {
    const c = m.info.jaw.condyle[s], src = base.m.info.source
    const mine = c.v.map(v => jaw.start + src.subarray(jaw0.start, jaw0.start + jaw0.count).indexOf(v))
    const now = mine.reduce((a, i) => a.map((x, k) => x + rest[i * 3 + k] / mine.length), [0, 0, 0]), socket = m.info.jaw.head(c.at), d = Math.hypot(...now.map((x, k) => x - socket[k]))
    note('condyle', d); if (d > .002) bad.push(`condyle ${s}: ${(d * 1000).toFixed(2)} mm from its joint`)
    // and against the skull bone itself: the nearest skull point of the standard, followed to the new skull
    let k = 0, best = 9; for (let i = 0; i < skull0.count; i++) { const e = Math.hypot(...c.at.map((x, a) => x - B[(skull0.start + i) * 3 + a])); if (e < best) { best = e; k = i } }
    const e = Math.hypot(...now.map((x, a) => x - rest[(skull.start + k) * 3 + a])), allow = best * factor(q.head.size * factor(q.head.tall, q.head.wide, q.head.deep), t.skullBase) + .002
    if (e > allow) bad.push(`condyle ${s} left the skull: ${(e * 1000).toFixed(1)} mm (allowed ${(allow * 1000).toFixed(1)})`)
  }
  // the back end of every rib keeps its distance to its own vertebra (line 4)
  for (const r of m.info.pieces.filter(p => p.kind === 'rib')) {
    const r0 = base.m.info.pieces.find(p => p.piece === r.piece), head = r.start + (r0.head - r0.start)
    const d = Math.hypot(...at(rest, head).map((x, c) => x - m.rig.spine[r.level][c]))
    // squeezed and thickened vertebrae take the rib's end with them: the distance changes as their factors do
    const e = at(B, r0.head), h = m.info.column.find(v => v.name === r.level).h, k = lineZ(S, e[1]) - S[r.src][2]
    const d0 = Math.hypot((e[0] - S[r.src][0]) * t.thoracic, (e[1] - S[r.src][1]) * h, (e[2] - S[r.src][2] - k) * t.thoracic + k * h), off = Math.abs(d - d0)
    note('rib', off); if (off > .002) bad.push(`rib ${r.level}${r.side}: end ${(off * 1000).toFixed(1)} mm off`)
  }
  return { bad: [...new Set(bad)], max }
}

/** Smallest, middle and largest value of every knob (line 2). */
export function cases(part) {
  const out = []
  for (const [knob, s] of Object.entries(SCHEMA[part])) {
    if (s.list) { for (const v of s.list) out.push({ ribs: { mode: v, pairs: 24 } }); continue }
    const mid = (s.lo + s.hi) / 2
    for (const v of [s.lo, s.int ? Math.round(mid) : mid, s.hi]) {
      out.push({ [part]: { [knob]: v } })
      if (s.sides) out.push({ [part]: { [knob]: { L: v } } })
      if (part === 'ribs' && knob === 'pairs') out.push({ ribs: { pairs: v, mode: 'pack' } })
    }
    if (part === 'cervical' && knob === 'count') for (const v of [1, 2, 3, 8]) out.push({ cervical: { count: v, length: 3 } })
  }
  return out
}

export function run(t, who, list) {
  const failed = [], max = {}
  for (const r of list) {
    let res
    try { res = check(who, r) } catch (e) { res = { bad: ['threw ' + e.stack.split('\n').slice(0, 3).join(' ')], max: {} } }
    for (const k in res.max) max[k] = Math.max(max[k] ?? 0, res.max[k])
    if (res.bad.length) failed.push(`${JSON.stringify(r)}: ${res.bad.slice(0, 5).join('; ')}${res.bad.length > 5 ? ` (+${res.bad.length - 5})` : ''}`)
  }
  t.diagnostic(`${who}: ${list.length - failed.length}/${list.length} pass | worst: joint over ${(max.joint * 1000).toFixed(2)} mm, spacing ${(max.spacing * 100).toFixed(2)} %, tooth ${(max.tooth * 1000).toFixed(3)} mm, condyle ${(max.condyle * 1000).toFixed(2)} mm, rib end ${(max.rib * 1000).toFixed(2)} mm`)
  if (failed.length) throw Error(`${failed.length} of ${list.length} fail\n` + failed.slice(0, 30).join('\n'))
}
