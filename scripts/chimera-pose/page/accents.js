import { exchange, isFusion, options, readFusion, retainPose, slots, valueAt } from './fusion.js'
import { natureTypes } from './quad-layout.js'

// Each tile starts from the same parent. One change per tile makes the
// difference visible without turning the chosen pair into permanent locks.
export function accentChoices(s, nonce) {
  const w = s.w
  if (!isFusion(w)) return []

  let seed = Math.imul(nonce ^ w.seed, 0x9e3779b1) >>> 0
  function shuffled(list) {
    for (let i = list.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const j = Math.floor(seed / 4294967296 * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }

  function swaps(key, prefix = '') {
    const group = []
    for (const value of options(w, key)) {
      if (value === 'none' || value === 'plain' || value === valueAt(w, key)) continue
      const next = exchange(w, key, value)
      if (next) group.push({w:next, label:prefix + slots[key].choices[value]})
    }
    return group
  }

  function heads() {
    if (w.heads === 'three') {
      // Only change one side, keeping the other jaw and neck pose intact.
      return [...swaps('leftFace', '左に'), ...swaps('rightFace', '右に')]
    }
    const three = exchange(w, 'heads', 'three')
    if (!three) return []
    return options(w, 'face').map(face => ({
      w:readFusion({...three, leftFace:face, rightFace:face}),
      label:face === w.face ? '同じ頭で三つ首' : '左右に' + slots.face.choices[face]
    }))
  }

  const coats = w.locks.includes('skin') ? [] : Object.entries(natureTypes)
    .filter(([key]) => key !== 'none' && key !== w.nature)
    .map(([nature, name]) => ({w:readFusion({...w, nature}), label:'全身を' + name + 'に', reveal:true}))

  // Deal one choice per group before taking any seconds. A locked or
  // exhausted group contributes no tile, even if fewer than nine remain.
  const groups = [swaps('wings'), swaps('fin'), swaps('limbs'), heads(), coats].map(shuffled)
  const results = []
  for (let i = 0; groups.some(group => group.length > i); i++) {
    for (const group of groups) {
      if (!group[i]) continue
      const {w:next, label, reveal} = group[i]
      const child = retainPose(s, next)
      if (reveal) child.k = 'hide'
      results.push({s:child, label})
      if (results.length === 9) return results
    }
    shuffled(groups)
  }
  return results
}
