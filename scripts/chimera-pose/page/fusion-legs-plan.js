// Human hind limbs. The hip is local to the pelvis, whatever carries the chest.
import { controls } from './quad-rig.js'

export function humanLegPlan(l) {
  const {w,points:p,poses}=l, upright=w.frame==='human', d=w.frame==='trike'
  const g=w.girth, r=w.reach, unit=Math.sqrt(r*g)*(d?1.37:upright?1:1.12)
  const ground=upright?-.106*g-.884*r:0
  l.humanLeg={unit,ground}
  if(upright) {
    l.pads=['toesL','toesR']
    l.footY=.032*unit
    if(w.fin&&w.fin!=='plain'){
      const len=w.tailScale
      p.tail0=[0,-.065*g,-.075*g]
      p.tail1=[0,-.29*r,-.32*len]
      p.tail2=[0,-.31*r,-.68*len]
      l.tailTip=[0,-.17*r,-.89*len]
      l.chains.push(['body','tail0','tail1','tail2'])
      for(const [i,key] of ['tail0','tail1','tail2'].entries()){
        l.names[key]=['尾の付け根','尾の中ほど','尾の先'][i]
        l.moves[key]=controls(key,false).map(m=>[m.key,m.axis.toArray(),m.lo,m.hi,m.weight])
      }
      l.handles.tail2='tail0';l.mounts.tail=['body','tail0','tail']
    }
  }else{
    l.beast.hindless=true
    l.pads=['fingersL','fingersR','toesL','toesR']
    l.hindFootY=.032*unit
  }
  for(const s of ['L','R']){
    const side=s==='L'?1:-1, prefix=side>0?'左の':'右の'
    const a='hip'+s,b='knee'+s,c='ankle'+s,f='toes'+s
    const x=side*(upright?.095:d?.27:.167)*g, z=p.body[2]
    p[a]=[x,upright?-.104*g:p.body[1]-.041*unit,z]
    p[c]=[x*1.26,ground+.077*unit,z-(upright?.025:.089)*unit]
    p[b]=[x*1.14,.48*p[a][1]+.52*p[c][1],z+(upright?.04:.109)*unit]
    p[f]=[x*1.26+side*.013*unit,ground+.032*unit,p[c][2]+.135*unit]
    l.names[a]=prefix+'股関節';l.names[b]=prefix+'膝';l.names[c]=prefix+'足首';l.names[f]=prefix+'足の指'
    const turn=side>0?'y':'-y', out=side>0?'z':'-z'
    l.moves[a]=[['legFlex','-x',-32,114],['legSide',out,-19,64],['legTwist',turn,-44,45,.21]]
    l.moves[b]=[['knee','x',-8,128]]
    l.moves[c]=[['ankle','x',-31,47],['eversion',out,-19,21,.29]]
    l.moves[f]=[['toes','-x',-26,58]]
    if(upright)l.chains.push(['body',a,b,c,f])
    l.handles[f]=a
    l.mounts['leg'+s]=['body',a,'leg']
    // Re-balance the stride rather than reusing a quadruped's hock rotations.
    const swings=side>0?[[18,22,10],[57,53,5],[7,9,7],[25,27,3],[35,61,9]]:
                         [[9,19,12],[-21,35,14],[12,15,3],[-11,11,3],[35,61,9]]
    for(let i=1;i<6;i++){
      const e=poses[i].e, [hip,knee,abduct]=swings[i-1]
      e[a]=[hip,abduct];e[b]=[knee];e[c]=[Math.max(-29,hip-knee)]
      delete e[f]
    }
  }
}
