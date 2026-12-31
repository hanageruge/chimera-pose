// A raptor's forewings and a shark's paired pectoral fins use the same
// hinges, contours and proportions as the original animal editors.
import { sculpt as wings } from './fusion-wing.js'
import { quadKit } from './quad-kit.js'
import { sail } from './fish-mesh.js'

function pectorals(l,kit){
  const f=l.foreFit.size
  for(const side of ['L','R']){
    const s=side==='L'?1:-1,base='pecFin'+side,tip='pecTip'+side
    const a=l.points[base],anchor=[a[0]*.46,a[1]+.02,a[2]-.071]
    const rod=[[...anchor,.026*f],[...a,.024*f]]
    kit.bones.tube(rod,'chest',null,8)
    kit.skin.tube([[...anchor,.061*f],[...a,.069*f],[a[0]+s*.09*f,a[1]-.015*f,a[2]-.02*f,.044*f]],
      i=>i===0?'chest':i===1?{chest:.5,[base]:.5}:base,[.35,0,-.09],14)
    sail(kit,[[-.122,.213,-.269,.024,.016],[.012,.211,-.243,.068,0],[.174,.111,-.349,.056,-.045],
      [.392,-.043,-.524,.041,-.104],[.562,-.215,-.677,.033,-.169],[.76,-.491,-.759,.02,-.201],
      [.92,-.782,-.782,0,-.167]],(x,z,r)=>[a[0]+x*s*f,a[1]+r*f,a[2]+z*f],
      x=>{
        const t=Math.max(0,Math.min(1,(x-.241)/.348)),v=t*t*(3-2*t)
        return {[base]:1-v,[tip]:v}
      },s<0)
  }
}

function forewings(l,kit){
  const points={},ids=['chest'],to=[l.ids.indexOf('chest')]
  for(const side of ['L','R']){
    const host=['shoulder','elbow','wrist','fingers']
    for(const [index,part] of ['wing','wingElbow','wingWrist','wingTip'].entries()){
      const key=host[index]+side
      points[part+side]=l.points[key]
      ids.push(part+side)
      to.push(l.ids.indexOf(key))
    }
  }
  const ref=quadKit({ids,preview:l.preview})
  wings({w:{...l.w,wings:'bird'},points,wingFit:l.foreFit},ref)
  // Preserve quantized weights exactly. The wing and its dorsal counterpart
  // can fold independently even when using the same feather generator.
  for(const name of ['skin','bones','paint']){
    const src=ref[name],dst=kit[name],offset=dst.P.length/3
    for(const attr of ['P','W','extra'])for(const x of src[attr])dst[attr].push(x)
    for(const i of src.J)dst.J.push(to[i])
    for(const i of src.F)dst.F.push(offset+i)
  }
}

export function sculptFore(l,kit){
  if(!l.foreFit)return
  if(l.w.fore==='fins')pectorals(l,kit)
  else forewings(l,kit)
}
