// Indexed, weighted geometry in the common bind frame. Axes follow the curve
// by parallel transport to avoid a twist at the knee, horn or tip of a tail.
import * as T from 'three'
const V = T.Vector3
export function quadKit(layout) {
  const index = new Map(layout.ids.map((k,i)=>[k,i]))
  function target(size) {
    const P=[], J=[], W=[], F=[], extra=[]
    // Reuse the short working lists. Most vertices are influenced by one or
    // two bones, and allocating entries, filters and tuples per vertex is costly.
    const keys=[],weights=[]
    function vertex(at,bind,meta) {
      const n = P.length/3
      P.push(at[0], at[1], at[2])
      for(let j=0;j<size;j++) extra.push(meta?.[j] ?? (j===0 && typeof meta==='number'?meta:0))
      if (typeof bind==='string') {
        const b=index.get(bind)
        if (b===undefined) throw Error('Unknown bone '+bind)
        J.push(b,0,0,0); W.push(255,0,0,0)
      } else {
        let count=0,total=0
        for(const key in bind)if(Object.hasOwn(bind,key)&&bind[key]>0){
          const w=bind[key]
          keys[count]=key;weights[count]=w;count++;total+=w
        }
        if(count>4){
          // Preserve tie order for the few vertices that need pruning.
          const list=Object.entries(bind).filter(([,w])=>w>0).sort((a,b)=>b[1]-a[1])
          count=4;total=0
          for(let j=0;j<4;j++){
            keys[j]=list[j][0];weights[j]=list[j][1];total+=weights[j]
          }
        }
        if(!count) throw Error('Missing weight')
        let used=0
        for(let j=0;j<count;j++) {
          const id=index.get(keys[j])
          if(id===undefined) throw Error('Unknown bone '+keys[j])
          const q=j===count-1?255-used:Math.min(255-used,Math.round(255*weights[j]/total))
          J.push(id); W.push(q); used+=q
        }
        for(let j=count;j<4;j++){J.push(0);W.push(0)}
      }
      return n
    }
    const tri=(a,b,c)=>{F.push(a,b,c)}
    function tube(path,bind,meta,sides=12) {
      if(layout.preview && sides>6)sides=Math.max(6,Math.round(sides*.64))
      let prev, u=new V(1,0,0)
      const point=new V(), v=new V(), t=new V(), start=new V(), c=new V()
      const data=(a,i)=>typeof a==='function'?a(i):a
      for(let i=0;i<path.length;i++){
        const row=path[i], rx=row[3], ry=row[4]??rx
        c.fromArray(row)
        t.fromArray(path[Math.min(path.length-1,i+1)]).sub(start.fromArray(path[Math.max(0,i-1)])).normalize()
        if(Math.abs(u.dot(t))>.999) u.set(0,Math.abs(t.y)<.9?1:0,Math.abs(t.y)<.9?0:1)
        u.addScaledVector(t,-u.dot(t)).normalize(); v.crossVectors(t,u)
        const at=data(bind,i), values=data(meta,i), ring=[]
        const pole = !(rx>1e-7&&ry>1e-7)
        if(pole) ring.push(vertex(row,at,values))
        else for(let j=0;j<sides;j++){
          const a=2*Math.PI*j/sides
          point.copy(c).addScaledVector(u,rx*Math.cos(a)).addScaledVector(v,ry*Math.sin(a))
          ring.push(vertex([point.x,point.y,point.z],at,values))
        }
        if(prev)for(let j=0;j<sides;j++){
          const a=prev[j%prev.length], b=prev[(j+1)%prev.length], d=ring[j%ring.length], e=ring[(j+1)%ring.length]
          if(a!==b)tri(a,b,d)
          if(d!==e)tri(b,e,d)
        }
        if(!pole&&(i===0||i===path.length-1)){
          const tip=vertex(row,at,values)
          for(let j=0;j<sides;j++) {
            const a=ring[j],b=ring[(j+1)%sides]
            if(i===0)tri(b,a,tip);else tri(a,b,tip)
          }
        }
        prev=ring
      }
    }
    function ball([x,y,z],[rx,ry,rz],bind,meta,sides=12,rows=8) {
      if(layout.preview&&rows>5)rows=Math.max(5,Math.round(rows*.68))
      const path=[]
      for(let i=0;i<=rows;i++){
        const a=Math.PI*(i/rows-.5)
        path.push([x,y+ry*Math.sin(a),z,rx*Math.cos(a),rz*Math.cos(a)])
      }
      tube(path,bind,meta,sides)
    }
    const finish=normals=>{
      // WebGL reserves index 65535 for primitive restart. Bone IDs are
      // attributes, so all 256 unsigned-byte values are usable there.
      const p=new Float32Array(P), f=P.length/3<=65535?new Uint16Array(F):new Uint32Array(F)
      const joints=index.size<=256?new Uint8Array(J):new Uint16Array(J)
      return {P:p,F:f,J:joints,W:new Uint8Array(W),N:normals(p,f),...(size?{extra:new Float32Array(extra)}:{})}
    }
    return {vertex, tri, tube, ball, finish, P,F,J,W,extra}
  }
  return {skin:target(3),paint:target(3),nature:target(1),bones:target(0),teeth:target(0),shown:target(1),eyes:target(4),eyeList:[]}
}
