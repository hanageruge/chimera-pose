import { isFusion, readFusion, children } from './fusion.js'
import { isSpecies, isAnimal, dimensions, variant } from './fauna.js'
// Each preset is a normal, editable recipe plus a joint pose. No special pose solver.
import { isQuad, quadTraits, quadChild, natural } from './quad-layout.js'
import { SCHEMA, parseRecipe } from './make.js'

const wild = (id, seed, ridge, generation = 0) => ({ id, seed, ridge, generation })
const stock = (kind, size, horns, length, thick, width, arms, reach, legs, claws = true) => ({
  head: { kind, size }, horns, eyes: { size: .77, shape: .42, pupil: .74 },
  hands: { kind: claws ? 'claws' : 'human' }, feet: { kind: claws ? 'claws' : 'hoof' },
  cervical: { length }, clavicle: { length: width }, ribs: { width: Math.min(1.55, width), depth: thick },
  upperArm: { length: reach, thick: arms }, forearm: { length: reach * 1.05, thick: arms * .9 },
  thigh: { length: legs, thick }, shank: { length: legs, thick }, hand: { size: 1.26 }, fingers: { length: 1.28 },
  tail: { length: 1.6 }
})
const stalk = (bend, reach, side, elbow, jaw, turn = 0) => ({
  chest: [Math.round(bend * .11765), turn, 0], loin: [Math.round(bend * .88235), 0, 0], neck: [-Math.round(bend * .83), -turn || 0, 0],
  girdleL: [9, 12], girdleR: [7, 9], shoulderL: [reach, side, 12], shoulderR: [reach - 16, side + 8, 8],
  elbowL: [elbow], elbowR: [elbow + 12], gripL: [27], gripR: [36], jaw: [jaw]
})
// Scaling is a drawing reference only. Never feed fantasy world sizes to the human load estimate.
export const scaleOf = w => w?.id === 'titan' ? 2.12 : w?.id === 'dwarf' ? .59 : 1
export const hybrid = w => ['centaur','ghost'].includes(w?.id)
export const SPECIES = {
  alien: { w:wild('alien',39181,.16), c:'deep', t:'smooth',
    e:{neck:[6,-7,4],chest:[1,6,0],shoulderL:[28,19,4],shoulderR:[14,42,53],
       elbowL:[19],elbowR:[108],forearmR:[-21],forearmL:[-34],wristR:[-16,5],gripL:[7],hipL:[4,6,3],hipR:[-4,4,2]},
    r:{head:{size:1.39,wide:1.12,tall:1.06,deep:1.22}, jaw:{size:.85,wide:.82,long:.9},
       eyes:{size:2.07,shape:.35,gap:1.17,bulge:.05,iris:'black',kind:'round',pupil:1.37},
       cervical:{count:9,length:1.13},clavicle:{length:.92},ribs:{width:.78,depth:.81,pairs:11},
       upperArm:{length:1.22,thick:.64},forearm:{length:1.3,thick:.59},hand:{size:1.07},fingers:{count:3,length:1.74},
       pelvis:{width:.83},thigh:{length:1.21,thick:.68},shank:{length:1.32,thick:.63},foot:{size:.88}} },
  burrow: { w:wild('burrow',41736,1.07), c:'rust',
    e:{...stalk(37,47,40,36,5,-6),neck:[-24,6,2],shoulderR:[19,32,4],elbowR:[36],forearmR:[-47],forearmL:[-49],
       wristL:[11,0],wristR:[10,1],hipL:[27,17,17],hipR:[23,16,13],kneeL:[40],kneeR:[44],ankleL:[-11,0],ankleR:[-14,0]},
    r:{head:{size:1.19,wide:1.29,tall:.86,deep:1.11},jaw:{size:1.08,wide:1.18},eyes:{iris:'amber',size:.69,gap:1.08,shape:.5},
       cervical:{length:.78},ribs:{width:1.33,depth:1.26},clavicle:{length:1.47},lumbar:{count:5,length:.8},
       upperArm:{length:.94,thick:1.45},forearm:{length:1.13,thick:1.93},hands:{kind:'claws'},hand:{size:1.52},fingers:{count:4,length:1.01},
       pelvis:{width:1.09},thigh:{length:.82,thick:1.36},shank:{length:.81,thick:1.23},feet:{kind:'claws'},foot:{size:1.21}} },
  centaur: { w: { ...wild('centaur',45126,.38), stride:.35, barrel:1 }, c:'rust', t:'fur',
    e: { neck:[-3,-17,0], chest:[3,-9,0], shoulderL:[26,31,6], shoulderR:[-12,23,4], elbowL:[40], elbowR:[36], gripR:[53], gripL:[24] },
    r: { head:{size:1.09}, ribs:{width:1.16,depth:1.09}, clavicle:{length:1.19}, upperArm:{thick:1.19}, forearm:{thick:1.14}, eyes:{iris:'ice',kind:'round'} } },
  minotaur: { w: wild('minotaur',60617,.49), c:'rust', t:'fur',
    e: {...stalk(21,33,30,18,1,-6),gripL:[26],gripR:[15],fingersL:[17,27,32,36,36],fingersR:[17,22,27,33,34],hipL:[6,10,6],hipR:[-4,12,6]},
    r: {...stock('deer',1.32,{kind:'straight',size:1.23,spread:1.17},.9,1.27,1.47,1.58,1.12,1.08,false),
      head:{kind:'deer',size:1.32,wide:1.38,deep:.78,tall:1.12},eyes:{size:1.05,iris:'amber',kind:'round',shape:.28},hand:{size:1.39},fingers:{length:1.07}, tail:{length:1.39,thick:.66},foot:{size:1.23} } },
  titan: { w:wild('titan',8013,.92), c:'stone',
    e:{ ...stalk(10,20,27,14,0,-4),gripL:[43],gripR:[32],fingersL:[18,34,38,41,40],fingersR:[21,29,33,36,37],hipL:[3,9,7],hipR:[-3,11,4]},
    r:{head:{size:.86,wide:1.12},eyes:{iris:'ice',size:.88},cervical:{length:.88},clavicle:{length:1.6},ribs:{pairs:14,width:1.46,depth:1.32},
       upperArm:{length:1.28,thick:1.61},forearm:{length:1.24,thick:1.7},hand:{size:1.52},pelvis:{width:1.23},thigh:{length:1.19,thick:1.45}, shank:{length:1.21,thick:1.31},foot:{size:1.38} } },
  dwarf: { w:wild('dwarf',5634,.29), c:'moss', t:'fur',
    e:{ neck:[-7,-11,1],shoulderL:[18,32,10],shoulderR:[-9,27,-8],elbowL:[41],elbowR:[39],gripL:[26],gripR:[45],hipL:[1,8,8],hipR:[-2,6,4] },
    r:{head:{size:1.16,wide:1.06},eyes:{iris:'amber',size:1.04,kind:'slit'},cervical:{length:.88},ribs:{pairs:10,width:1.13},lumbar:{count:4},clavicle:{length:1.15},
       upperArm:{length:.84,thick:1.1},forearm:{length:.84,thick:1.17},thigh:{length:.71,thick:1.12}, shank:{length:.71,thick:1.1},foot:{size:1.07} } },
  zombie: { w:wild('zombie',73764,.19), c:'moss',
    e:{chest:[4,-8,4],loin:[22,0,4],neck:[-4,16,23],jaw:[21], shoulderL:[98,18,7],shoulderR:[62,39,14],elbowL:[24],elbowR:[36],
       wristL:[-41,6],wristR:[-43,8],gripL:[25],gripR:[37], hipL:[27,6,8],kneeL:[33],hipR:[-7,6,1],kneeR:[11]},
    r:{head:{wide:.94,deep:1.05},eyes:{size:{L:.8,R:1.1},iris:'ice',kind:'round',pupil:.5},jaw:{long:1.05},cervical:{length:1.16},clavicle:{length:1.05},
       ribs:{width:.87,depth:.86},pelvis:{width:.92},fingers:{length:1.25},upperArm:{length:1.11,thick:.75},forearm:{length:1.13,thick:.68},thigh:{thick:.77},shank:{thick:.75}}},
  ghost: { w: wild('ghost',32845,.18), c:'deep',t:'smooth',
    e:{neck:[11,-12,-8],chest:[4,-6,0],jaw:[8],shoulderR:[32,54,16], shoulderL:[61,47,11], elbowR:[36],elbowL:[40],wristL:[-35,0],wristR:[-29,8],gripL:[21],gripR:[17]},
    r:{eyes:{iris:'ice',size:1.25,shape:.35},head:{tall:1.09},cervical:{length:1.18},lumbar:{count:6},pelvis:{width:.85},ribs:{width:.88,depth:.89},
       upperArm:{length:1.16,thick:.81},forearm:{length:1.14,thick:.71},fingers:{length:1.5},hands:{kind:'claws'}} },
  fiend: { w: wild('fiend', 2357, 1.1), c: 'deep', e: stalk(41, 55, 36, 28, 2, -9),
    r: { ...stock('deer', 1.21, { kind: 'antlers', size: .94, spread: 1.22 }, 1.24, 1.22, 1.34, 1.42, 1.21, .94),
      head: { kind: 'deer', size: 1.21, wide: 1.13, deep: 1.1 }, fingers: { count: 4, length: 1.54 } } },
  holy: { w: wild('holy', 4544, .38), c: 'bone', t: 'fur', e: { neck: [-6, -16, 4], shoulderR: [14, 23, 0], elbowR: [32] },
    r: { ...stock('deer', .97, { kind: 'antlers', size: 1.58, spread: 1.54 }, 1.03, .94, .98, .87, .94, 1.27, false),
      cervical: { count: 14, length: 1.15 }, eyes: { iris: 'ice', kind: 'bar', size: .87 }, hand: {size: .91}, tail: {length: .68} } },
  dragon: { w: wild('dragon', 14938, 1.87), c: 'moss', e: stalk(32, 49, 51, 24, 12, 10),
    r: { ...stock('triceratops', .94, { kind: 'straight', size: 1.16, spread: 1.18 }, 1.22, 1.14, 1.23, 1.13, 1.18, 1.12),
      cervical: { count: 10, length: 1.04 }, tail: { length: 2.91, thick: 1.84 }, lumbar: { count: 7 }, fingers: { count: 3, length: 1.7 } } },
  giant: { w: wild('giant', 8494, .8), c: 'rust', t: 'smooth', e: stalk(19, 28, 28, 17, 6),
    r: { ...stock('gorilla', .73, { kind: 'curled', size: 1.25 }, .73, 1.5, 1.59, 1.81, 1.11, .83),
      ribs: { width: 1.72, depth: 1.58, pairs: 14 }, hand: { size: 1.71 }, pelvis: { width: 1.33 }, tail: {length: 0}, feet: { kind: 'hoof' } } },
  beast: { w: wild('beast', 3956, .76), c: 'stone', t: 'fur', e: stalk(31, 42, 32, 22, 17, -14),
    r: { ...stock('mandrill', 1.32, { kind: 'none' }, 1.16, 1.09, 1.3, 1.2, 1.49, 1.08),
      feet: { kind: 'hoof' }, forearm: { length: 1.56, thick: 1.2 }, fingers: { length: 1.39, count: 4 } } },
  mutant: { w: wild('mutant', 7153, 1.27), c: 'violet', t: 'smooth', e: { ...stalk(25, 52, 55, 36, 11),
    free1: [1], 'shoulderL~1': [18, 20, 8], 'shoulderR~1': [23, 21, 17], 'elbowL~1': [23], 'elbowR~1': [41] },
    r: { ...stock('baboon', 1.05, { kind: 'straight', spread: 1.6 }, 1.27, 1.16, 1.25, 1.18, 1.2, 1.14),
      eyes: { size: { L: 1.36, R: .71 }, iris: 'red' }, arms: { pairs: 2 }, forearm: { length: { L: 1.49, R: .89 }, thick: { L: 1.23, R: .87 } },
      fingers: { count: 3, length: 1.63 }, lumbar: { count: 8 }, tail: { length: 2.57, thick: .7 } } }
}
export function readWild(w) {
  if (!w || !Number.isInteger(w.seed) || w.seed < 1 || w.seed > 2147483647 || (!isSpecies(w)&&!Number.isFinite(w.ridge))) return
  if(isFusion(w))return readFusion(w)
  const safe = wild(isAnimal(w) || Object.hasOwn(SPECIES, w.id) ? w.id : '', w.seed, Math.max(0, Math.min(2, isSpecies(w)?1:w.ridge)), Number.isSafeInteger(w.generation) && w.generation > 0 ? w.generation : 0)
  if (isSpecies(w)) Object.assign(safe,dimensions(w),natural(w))
  if (isQuad(w)) Object.assign(safe,quadTraits(w),natural(w))
  if (safe.id==='centaur') {
    safe.stride = Number.isFinite(w.stride) ? Math.min(1,Math.max(-1,w.stride)) : 0
    safe.barrel = Number.isFinite(w.barrel) ? Math.min(1.4,Math.max(.8,w.barrel)) : 1
  }
  return safe
}
// Vary a few related traits at a time. Retain the parent's pose, finish, skin colour and all unselected traits.
export function offspring(parent, slot, nonce) {
  if (isFusion(parent.w)) {const pool=children(parent,nonce);return pool[slot%pool.length]??parent}
  if (isSpecies(parent.w)) return variant(parent,slot,nonce)
  if (isQuad(parent.w)) return quadChild(parent,slot,nonce)
  const child = JSON.parse(JSON.stringify(parent)), q = parseRecipe(child.r)
  let n = (nonce ^ (parent.w?.seed || 0) ^ Math.imul(slot + 1, 0x45d9f3b)) >>> 0
  const random = () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296)
  const scale = (part, key, by, one = '') => {
    const spec = SCHEMA[part][key], v = q[part][key], a = by * (.86 + random() * .28)
    const adjust = x => Math.max(spec.lo, Math.min(spec.hi, Math.round(x * a * 100) / 100))
    q[part][key] = spec.sides ? { L: one === 'R' ? v.L : adjust(v.L), R: one === 'L' ? v.R : adjust(v.R) } : adjust(v)
  }
  const w = child.w = wild(parent.w?.id || '', Math.floor(random() * 2147483646) + 1, parent.w?.ridge ?? 1, (parent.w?.generation || 0) + 1)
  if (w.id==='centaur') { w.stride=parent.w.stride??0; w.barrel=parent.w.barrel??1 }
  const side = random() < .5 ? 'L' : 'R'
  const grow = (p, k, add) => { const s = SCHEMA[p][k]; q[p][k] = q[p][k] + add <= s.hi ? q[p][k] + add : Math.max(s.lo, q[p][k] - add) }
  switch (slot) {
    case 0: grow('cervical', 'count', 3 + Math.floor(random() * 4)); scale('cervical', 'length', 1.23); scale('head', 'wide', .8); break
    case 1: scale('ribs', 'width', 1.29); scale('clavicle', 'length', 1.4); scale('upperArm', 'thick', 1.58); scale('head', 'size', .75); break
    case 2: q.horns.kind = ['antlers','curled','straight'].filter(k => k !== q.horns.kind)[Math.floor(random()*2)]; scale('horns','size',1.6); scale('horns','spread',1.32); break
    case 3: scale('upperArm','length',1.43,side); scale('forearm','length',1.7,side); scale('forearm','thick',1.46,side); scale('hand','size',1.18); break
    case 4: scale('head','size',1.36); scale('head','deep',1.35); scale('head','tall',.83); scale('eyes','size',.81); break
    case 5: q.arms.pairs = q.arms.pairs === 3 ? 2 : q.arms.pairs + 1; q.hands.kind = 'claws'; grow('fingers','count',1); scale('forearm','length',.89); break
    case 6:
      if(w.id==='centaur'){w.stride=w.stride>0?-.84:.84;scale('pelvis','width',1.18);break}
      if(w.id==='ghost'){scale('fingers','length',1.55);scale('hand','size',1.28);break}
      q.feet.kind = q.feet.kind === 'hoof' ? 'claws' : 'hoof'; scale('thigh','length',1.34); scale('shank','length',1.55); scale('pelvis','width',.86); break
    case 7: grow('lumbar','count',3); grow('ribs','pairs',3); scale('ribs','width',.77); w.ridge = 1.85; break
    case 8:
      if(w.id==='centaur'){w.barrel=w.barrel>1.17?.84:1.28+random()*.12;scale('ribs','depth',1.18);break}
      if(w.id==='ghost'){scale('head','wide',.77);scale('cervical','length',1.6);scale('eyes','size',1.55);break}
      q.tail.length = 2.45 + random() * .55; q.tail.thick = 1.6 + random() * .86; scale('shank','length',.73); scale('thigh','length',.76); scale('head','wide',1.26); break
  }
  child.r = q
  return child
}
