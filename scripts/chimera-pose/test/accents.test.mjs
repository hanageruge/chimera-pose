import test from 'node:test'
import assert from 'node:assert/strict'
import { accentChoices } from '../page/accents.js'
import { knobs, locks, presetFusion, readFusion, signature, slots, valueAt } from '../page/fusion.js'

const options = key => Object.keys(slots[key].choices)
const groups = ['wings','fin','limbs','heads','nature']
const identity = w => signature(w) + '/' + w.nature
const changes = (a,b) => groups.filter(key => {
  if (key !== 'heads') return a[key] !== b[key]
  return a.heads !== b.heads || a.leftFace !== b.leftFace || a.rightFace !== b.rightFace
})

test('accents · every head, torso and lower body stays put, each suggestion changes one group', () => {
  for (const frame of options('frame')) for (const face of options('face')) for (const base of options('base')) {
    const parent = presetFusion('lamia')
    parent.w = readFusion({...parent.w, frame, face, base, wingScale:1.14, girth:.87, generation:4, mode:'size'})
    parent.e = {jaw:[7],chest:[9,2],head:[3,-10]}
    const before = structuredClone(parent)
    const choices = accentChoices(parent, 981)
    assert.deepEqual(choices,accentChoices(parent,981))
    assert.equal(choices.length,9)
    assert.equal(new Set(choices.map(item=>item.label)).size,9)
    assert.equal(new Set(choices.map(item=>identity(item.s.w))).size,9)
    assert.deepEqual(choices.slice(0,5).map(item=>changes(parent.w,item.s.w)[0]),groups)
    for(const {s} of choices) {
      assert.equal(changes(parent.w,s.w).length,1)
      for(const key of ['frame','face','base','generation','mode','seed','enamel',...Object.keys(knobs)]) {
        assert.equal(s.w[key],parent.w[key],key)
      }
      assert.deepEqual(s.e,parent.e)
      assert.equal(s.c,parent.c)
      assert.equal(s.t,parent.t)
      assert.deepEqual(readFusion(JSON.parse(JSON.stringify(s.w))),s.w)
    }
    assert.deepEqual(parent,before)
  }
})

test('accents · insufficient choices stay short, locks protect even a single lateral head', () => {
  const s=presetFusion('hydra')
  s.e={biteL:[15],biteR:[18],skullR:[8],head:[3]}
  s.w=readFusion({...s.w,locks:Object.keys(locks),nature:'roots',growth:1.41,density:.93})
  assert.deepEqual(accentChoices(s,81),[])
  assert.deepEqual(accentChoices({w:{id:'bird'}},81),[])
  s.w.locks=Object.keys(locks).filter(k=>k!=='wings')
  assert.deepEqual(new Set(accentChoices(s,81).map(item=>item.s.w.wings)),new Set(['bird','bat']))
  s.w.locks=Object.keys(locks).filter(k=>k!=='rightFace')
  const choices=accentChoices(s,81)
  assert.equal(choices.length,9)
  assert.equal(new Set(choices.map(item=>valueAt(item.s.w,'rightFace'))).size,9)
  const all=new Set()
  for(let i=0;i<12;i++)for(const item of accentChoices(s,i))all.add(valueAt(item.s.w,'rightFace'))
  assert.deepEqual(all,new Set(options('face').filter(face=>face!==valueAt(s.w,'rightFace'))))
  for (const {s:child} of choices) {
    assert.deepEqual(child.w.locks,s.w.locks)
    for(const key of s.w.locks) if (key!=='skin') assert.equal(valueAt(child.w,key),valueAt(s.w,key))
    for(const key of ['nature','density','growth']) assert.equal(child.w[key],s.w[key])
    assert.notEqual(valueAt(child.w,'rightFace'),valueAt(s.w,'rightFace'))
    assert.deepEqual(child.e,{biteL:[15],skullR:[8],head:[3]})
  }
})

test('accents · keep edits compatible with the chosen module, avoid removals and vary suggestions', () => {
  const s=presetFusion('griffin')
  s.w=readFusion({...s.w, fin:'sting',limbs:'arms',nature:'crystal'})
  s.k='bones'
  s.e={jaw:[3],wingL:[4],auxBendL:[9],tail1:[15]}
  const species=new Set(), finishes=new Set()
  for(let nonce=0;nonce<24;nonce++){
    for(const {s:child} of accentChoices(s,nonce)){
      const w=child.w
      const [group]=changes(s.w,w)
      assert.notEqual(w.wings,'none')
      assert.notEqual(w.limbs,'none')
      assert.ok(w.fin)
      assert.equal(child.k,group==='nature'?'hide':'bones')
      if(group==='heads')species.add(valueAt(w,'leftFace'))
      if(group==='nature')finishes.add(w.nature)
      const e=structuredClone(s.e)
      if(group==='limbs' && w.limbs!=='arms4')delete e.auxBendL
      if(group==='wings')delete e.wingL
      assert.deepEqual(child.e,e)
    }
  }
  assert.ok(species.size>1 && finishes.size>1)
})
