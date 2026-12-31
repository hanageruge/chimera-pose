// The editable joints are inserted between the pelvis and thorax. Reserve
// the last six spine channels so the snake's independently editable tail
// (spine0..21) can still be mirrored, saved and replayed.
export function adjustFrame(l){
  const {w,points:p,beast}=l
  if(beast)Object.assign(beast,{clavicle:w.clavicle,back:w.back,ribs:w.ribs})
  if(w.clavicle!==1)for(const s of ['L','R']){
    const dx=p['shoulder'+s][0]*(w.clavicle-1)
    for(const key of ['shoulder','elbow','wrist','fingers']){
      const v=p[key+s]
      v[0]+=dx
      if(beast&&['wrist','fingers'].includes(key)){
        const min=(beast.heavy?.225:.115)*Math.sqrt(w.girth)
        v[0]=(s==='L'?1:-1)*Math.max(min,Math.abs(v[0]))
      }
    }
  }
  if(!w.back)return
  const joints=[]
  const limit=Math.min(10,Math.floor(36/w.back))
  for(let i=0;i<w.back;i++){
    const id='spine'+(30+i),f=(i+1)/(w.back+1)
    p[id]=p.body.map((v,k)=>v+(p.chest[k]-v)*f)
    l.names[id]='追加の背骨 '+(i+1)
    l.moves[id]=[['chestBend','x',-limit,limit],['chestTurn','y',-limit,limit],['chestLean','z',-limit,limit]]
    joints.push(id)
  }
  // Never splice the original quadruped's shared chain arrays.
  l.chains=l.chains.map(path=>path[1]==='chest'?['body',...joints,...path.slice(1)]:path)
  l.axial=['body',...joints,'chest']
}

// Reassign the trunk, vertebrae and attached armour to the two nearest
// hinges. Leave girdles, appendages, collars and the waist seam intact.
export function bindSpine(l,kit){
  if(!l.axial)return
  const ids=l.axial.map(id=>l.ids.indexOf(id)),last=ids.length-1
  const axis=l.beast?2:1,from=l.points.body[axis],length=l.points.chest[axis]-from
  for(const name of ['bones','skin','paint']){
    const {P,J,W}=kit[name]
    for(let i=0,j=0;i<P.length;i+=3,j+=4){
      const t=(P[i+axis]-from)/length
      if(t<=0||t>=1)continue
      let ok=true
      for(let k=j;k<j+4;k++)if(W[k]&&J[k]!==ids[0]&&J[k]!==ids[last]){ok=false;break}
      if(!ok)continue
      const q=t*last,b=Math.floor(q),weight=Math.round((q-b)*255)
      J[j]=ids[b];J[j+1]=ids[b+1]
      W[j]=255-weight;W[j+1]=weight;W[j+2]=W[j+3]=0
    }
  }
}
