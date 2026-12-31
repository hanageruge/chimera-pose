// Bind frames, in metres. All creatures use +Y up and +Z forward.
// A socket is anchored to the host bone. The guest keeps its local rest
// orientation, articulated descendants and their weights. No skin welding here.
import { Vector3, Matrix4, Quaternion } from 'three'
const vec=p=>new Vector3(...p)
const side=id=>id.endsWith('L')?'L':id.endsWith('R')?'R':''
function ensure(ok,id){if(!ok)throw Error('Invalid attachment graph: '+id)}
export function describeRig(plan) {
  const {points,chains,mounts}=plan, parent=new Map(), ports={}
  for(const path of chains) {
    ensure(path[0]==='body','root')
    path.forEach((id,i)=>{
      const p=i?path[i-1]:null, at=points[id]
      ensure(at?.length===3 && at.every(Number.isFinite),id)
      ensure(!parent.has(id)||parent.get(id)===p,id)
      if(p)ensure(vec(at).distanceTo(vec(points[p]))>1e-6,id)
      parent.set(id,p)
    })
  }
  ensure(parent.size===Object.keys(points).length,'unreachable joint')
  const branch=root=>[root,...Array.from(parent).flatMap(([k,v])=>v===root?branch(k):[])]
  for(const [key,[owner,root,type]] of Object.entries(mounts)) {
    ensure(parent.get(root)===owner && type,key)
    const offset=vec(points[root]).sub(vec(points[owner]))
    ports[key]={owner,root,type,side:side(root),at:points[root].slice(),offset:offset.toArray(),members:branch(root)}
  }
  for(const [handle,base] of Object.entries(plan.handles??{})){
    ensure(parent.has(base)&&handle!==base&&branch(base).includes(handle),handle)
  }
  return ports
}
// Transform the rest point of a donor to a moving surface on the host.
// Explicit unit quaternion avoids guessing a turn from a single normal.
export function fitAttachment(host,source,{types,scale=1,rotation=[0,0,0,1],matrix=new Matrix4()}={}) {
  ensure(host && source && (types??[host.type]).includes(source.type),'type')
  ensure(host.side===source.side,'side')
  ensure(Number.isFinite(scale)&&scale>0 && rotation.length===4 && rotation.every(Number.isFinite),'scale or rotation')
  const q=new Quaternion(...rotation)
  ensure(q.length()>1e-6,'orientation')
  const target=new Matrix4().compose(vec(host.at),q.normalize(),new Vector3(scale,scale,scale))
  return matrix.clone().multiply(target).multiply(new Matrix4().makeTranslation(...source.at.map(x=>-x)))
}
// Enumerate faces completely owned by the part and faces that require
// reweighting at its seam. Never split a triangle on a dominant-weight guess.
export function partitionPart(mesh,ids,port) {
  const members=new Set(port.members), mask=ids.map(k=>members.has(k)?1:2)
  const counts={inside:0,seam:0,outside:0}
  for(let j=0;j<mesh.F.length;j+=3){
    let bits=0
    for(let k=j;k<j+3;k++)for(let i=4*mesh.F[k];i<4*mesh.F[k]+4;i++)
      if(mesh.W[i])bits|=mask[mesh.J[i]]
    counts[bits===1?'inside':bits===3?'seam':'outside']++
  }
  return counts
}
