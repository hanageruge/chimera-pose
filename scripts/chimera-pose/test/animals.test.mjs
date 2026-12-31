// Animal parts: the joints are closed, no NaN, the standard body and every seed shown before stay as they were, recipes keep.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { build, source, solve, skinned, parseRecipe, randomRecipe, SAMPLES } from '../load.mjs'
import { HEADS } from '../out/page/animal.js'
import { support, measure } from '../out/page/support.js'

const ANIMAL = HEADS.slice(1), HORNS = ['straight', 'curled', 'antlers'], POSES = ['stand', 'squat', 'armsup', 'oneleg', 'lunge']
const everything = kind => ({ head: { kind }, horns: { kind: 'antlers' }, tail: { length: 2 }, hands: { kind: 'claws' }, feet: { kind: 'claws' } })
/** The corners of the pieces that pass `want`, out of the posed points P. */
const of = (m, P, want) => { const out = []; for (const p of m.info.pieces.filter(want)) for (let i = p.start; i < p.start + p.count; i++) out.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); return out }
function gap(a, b) {
  assert.ok(a.length && b.length, 'a piece is missing')
  let best = Infinity
  for (const p of a) for (const q of b) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < best) best = d }
  return Math.sqrt(best)
}
const posed = (m, pose) => { solve(m, pose); return skinned(m.body, m.bones.P, m.bones.J, m.bones.W) }
const kind = (...k) => p => k.includes(p.kind)

test('the standard body is bit for bit the same with every animal knob at its default', () => {
  for (const who of ['man', 'woman']) {
    const a = build(who, {}), b = build(who, { head: { kind: 'human' }, horns: { kind: 'none', size: 1, spread: 1 }, tail: { length: 0, thick: 1 }, hands: { kind: 'human' }, feet: { kind: 'human' } })
    assert.deepEqual(b.bones.P, a.bones.P); assert.deepEqual(b.bones.J, a.bones.J); assert.deepEqual(b.bones.F, a.bones.F)
    const body = measure(source(who).data, source(who).rig)
    assert.deepEqual(support(b.info.recipe, body), support({}, body))
  }
})

test('seeds below 100000 draw what they drew before animal parts came', () => {
  const sum = createHash('sha256')
  for (let seed = 0; seed < 100000; seed += 97) sum.update(JSON.stringify(randomRecipe(seed)))
  assert.equal(sum.digest('hex'), '707b9eb59c51180e62723d445aa2427407e4e09ffe8a3695bf86f7d15e78ae79') // recorded from the code before this change
})

test('joints closed: neck, jaw, horns, hands, feet and tail, in every pose', t => {
  const worst = {}
  const near = (name, d, most) => { worst[name] = Math.max(worst[name] ?? 0, d); assert.ok(d <= most, `${name}: ${(d * 1000).toFixed(1)} mm apart`) }
  for (const k of ANIMAL) for (const open of [0, 30]) {
    const m = build('man', { ...everything(k), jaw: { open } })
    for (const pose of open ? ['stand'] : POSES) {
      const P = posed(m, pose), skull = of(m, P, p => p.kind === 'skull'), top = of(m, P, p => p.kind === 'vertebra' && p.level === 'C1')
      near(k + ' skull on neck', gap(skull, top), .012)
      near(k + ' jaw at skull', gap(of(m, P, kind('jaw')), skull), .012)
      near(k + ' horn on skull', gap(of(m, P, kind('horn')), skull), .015)
      for (const side of 'LR') {
        const mine = (...k2) => p => k2.includes(p.kind) && p.side === side
        near('finger claws', gap(of(m, P, mine('fingerclaw')), of(m, P, mine('finger'))), .006)
        near('toe claws', gap(of(m, P, mine('toeclaw')), of(m, P, p => p.side === side && !/claw|hoof/.test(p.kind) && /^(tip|ray)/.test(p.own ?? ''))), .006)
      }
      near('tail on pelvis', gap(of(m, P, kind('tail')), of(m, P, kind('pelvis'))), .03)
    }
  }
  const h = build('man', { feet: { kind: 'hoof' } })
  for (const pose of POSES) {
    const P = posed(h, pose)
    for (const side of 'LR') near('hoof on foot', gap(of(h, P, p => p.kind === 'hoof' && p.side === side), of(h, P, p => p.side === side && /^ray/.test(p.own ?? ''))), .015)
  }
  t.diagnostic(Object.entries(worst).map(([n, d]) => `${n} ${(d * 1000).toFixed(1)}`).join(', ') + ' (mm, worst)')
})

test('every horn on the human skull sits on it', () => {
  for (const k of HORNS) {
    const m = build('man', { horns: { kind: k } }), P = posed(m, 'stand')
    assert.ok(gap(of(m, P, kind('horn')), of(m, P, kind('skull'))) < .012, k)
  }
})

test('the tail stays on or above the lowest point of the body', t => {
  const m = build('man', { tail: { length: 3, thick: 2 } })
  let most = 0
  for (const pose of POSES) {
    const P = posed(m, pose), low = list => Math.min(...list.map(p => p[1]))
    most = Math.max(most, low(of(m, P, p => p.kind !== 'tail')) - low(of(m, P, kind('tail'))))
  }
  t.diagnostic(`tail at most ${(most * 1000).toFixed(1)} mm below the rest`)
  assert.ok(most < .025)
})

test('random seeds from 100000: no NaN, every animal part turns up', () => {
  const seen = new Set()
  for (let n = 0; n < 40; n++) {
    const seed = 100000 + n * 7919, r = randomRecipe(seed), who = n % 2 ? 'woman' : 'man'
    for (const x of [r.head?.kind, r.horns?.kind, r.tail && 'tail', r.hands?.kind, r.feet?.kind]) if (x) seen.add(x)
    const m = build(who, r), P = posed(m, POSES[n % POSES.length])
    assert.ok(m.bones.P.every(Number.isFinite) && P.every(Number.isFinite), 'seed ' + seed)
    const body = measure(source(who).data, source(who).rig), s = support(r, body)
    assert.ok(Number.isFinite(s.mass.total) && Object.values(s.mass.parts).every(Number.isFinite), 'support, seed ' + seed)
  }
  for (const x of [...ANIMAL, ...HORNS, 'tail', 'claws', 'hoof']) assert.ok(seen.has(x), x + ' never drawn')
})

test('recipes keep through JSON; a wrong kind is refused', () => {
  const list = [...SAMPLES.map(s => s.recipe), ...ANIMAL.map(everything), ...[100001, 345678, 999999].map(randomRecipe)]
  for (const r of list) assert.deepEqual(parseRecipe(JSON.parse(JSON.stringify({ format: 'karada-monster/1', ...r }))), parseRecipe({ format: 'karada-monster/1', ...r }))
  for (const bad of [{ head: { kind: 'cat' } }, { horns: { kind: 'x' } }, { feet: { kind: 'claw' } }]) assert.throws(() => parseRecipe({ format: 'karada-monster/1', ...bad }))
})

test('every animal part is in the ledger as CC0, with its page and the very file', () => {
  const ledger = JSON.parse(readFileSync(new URL('../animals/sources.json', import.meta.url)))
  for (const k of ANIMAL) {
    assert.equal(createHash('sha256').update(readFileSync(new URL(`../animals/parts/${k}.json`, import.meta.url))).digest('hex'), ledger.parts[k], k)
    for (const a of ledger.heads[k]) assert.ok(a.licence === 'CC0-1.0' && a.page.startsWith('https://3d.si.edu/object/3d/') && a.page.endsWith(a.id) && a.title && a.changes && /^[0-9a-f]{64}$/.test(a.sha256), k)
  }
})

test('animal heads stay off the chest: the neck grows until they do', t => {
  const said = []
  for (const who of ['man', 'woman']) for (const k of ANIMAL) for (const size of [1, 1.4]) {
    const m = build(who, { head: { kind: k, size } }), P = m.bones.P, chest = of(m, P, kind('collarbone'))
    const collar = Math.max(...chest.map(p => p[1])), front = Math.max(...chest.map(p => p[2]))
    // a long snout or tusks may hang lower well in front of the chest or out to the side
    const low = Math.min(...of(m, P, kind('skull', 'jaw')).filter(p => p[2] <= front + .03 && Math.abs(p[0]) <= .2).map(p => p[1]))
    assert.ok(low - collar > .005 || m.info.neck.short > 0, `${who} ${k} ${size}: ${((low - collar) * 1000).toFixed(1)} mm`)
    if (who === 'man' && size === 1 && m.info.neck.stretch > 1) said.push(`${k} x${m.info.neck.stretch.toFixed(2)}`)
  }
  t.diagnostic('necks lengthened: ' + (said.join(', ') || 'none'))
})
