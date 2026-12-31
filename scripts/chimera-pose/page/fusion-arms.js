import { arm } from './fusion-human.js'
import { quadKit } from './quad-kit.js'

// Extra pectoral girdles. The donor's fingers stay in the hand frame
// while the three independently movable graft joints drive the limb.
export function appendArms(l,kit){
  const pairs=l.w.limbs==='arms4'?['','2']:['']
  for(const pair of pairs)for(const s of ['L','R']){
    const suffix=pair+s
    const k=s==='L'?1:-1,root='auxRoot'+suffix,bend='auxBend'+suffix,tip='auxTip'+suffix
    const ids=['chest','shoulder'+s,'elbow'+s,'wrist'+s,'fingers'+s]
    const mapped=['chest',root,bend,tip,tip]
    const q=quadKit({ids,preview:l.preview})
    const a=l.points[root],b=l.points[bend],c=l.points[tip]
    const d=[c[0]+k*.04,c[1]-.062,c[2]+.041], z=a[2]
    const size=l.armSize
    const points=Object.fromEntries([l.points.chest,a,b,c,d].map(([x,y,w],i)=>[ids[i],[x,y,w-z]]))
    arm({points,w:{girth:size,reach:size}},q,s,{gem:[.066,.87,.77],enamel:[.053,.143,.181]})
    for(const name of ['paint','skin','bones']){
      const from=q[name],to=kit[name],offset=to.P.length/3
      for(let i=0;i<from.P.length/3;i++){
        const bind={}
        for(let j=i*4;j<i*4+4;j++)if(from.W[j]){
          const bone=mapped[from.J[j]]
          bind[bone]=(bind[bone]??0)+from.W[j]
        }
        to.vertex([from.P[3*i],from.P[3*i+1],from.P[3*i+2]+z],bind,from.extra.slice(3*i,3*i+3))
      }
      for(const index of from.F)to.F.push(offset+index)
    }
    const seat=[a[0]*.49,a[1]-.036,z]
    kit.skin.tube([[...seat,.076*size],[...a,.067*size],[...a.map((v,i)=>v*.67+b[i]*.33),.053*size]],
      i=>i===0?'chest':i===1?{chest:.3,[root]:.7}:root,[.38,0,-.17],14)
  }
}
