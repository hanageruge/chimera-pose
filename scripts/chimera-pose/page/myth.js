// Fictional forms. Keep the upper rig, its joint solver and the source meshes intact.
// Make a compact, separately indexed copy of the visible faces for the two non-bipedal forms.
import { tube } from './made-parts.js'
import { horse } from './horse.js'
const TAU=Math.PI*2, lower=id=>id==='ghost'||id==='centaur'
function keepFaces(g,keep) {
  const F=[],v=[],map=new Int32Array(g.P.length/3).fill(-1)
  for(let i=0;i<g.F.length;i+=3){
    if (!keep(g.F[i],g.F[i+1],g.F[i+2])) continue
    for(let d=0;d<3;d++){
      const k=g.F[i+d]; if(map[k]<0) map[k]=v.push(k)-1
      F.push(map[k])
    }
  }
  const out={F:Uint32Array.from(F)}
  for(const key of ['P','N','J','W','extra','part','side','loadId']){
    if(!g[key])continue
    const n=g[key].length*3/g.P.length, a=new g[key].constructor(v.length*n)
    for(let i=0;i<v.length;i++) for(let j=0;j<n;j++)a[n*i+j]=g[key][n*v[i]+j]
    out[key]=a
  }
  return out
}
function append(g,patch,part=0) {
  const base=g.P.length/3,n=patch.P.length/3
  for(const key of ['P','N','J','W','extra','part','side','loadId','F']){
    if(!g[key])continue
    const a=g[key],b=patch[key],C=key==='J'?Uint16Array:key==='F'?Uint32Array:a.constructor
    const out=new C(a.length+(b?b.length:n*a.length/base));out.set(a)
    if(key==='F') for(let i=0;i<b.length;i++)out[a.length+i]=b[i]+base
    else if (b)out.set(b,a.length)
    else out.fill(key==='loadId'?-1:key==='part'?part:0,a.length)
    g[key]=out
  }
}
export function mythForm(geo,body,made,w,parts,normals) {
  const id=w.id
  if(!['ghost','centaur','titan','dwarf','zombie','minotaur','burrow'].includes(id))return
  const at=name=>body.H[body.ix[name]], root=body.ix.root, hip=at('upperleg01.L')
  const x=0,y=hip.y,z=hip.z, p=at('head'), head=body.ix.head
  const width=Math.min(.52,Math.max(.25,hip.x*2.98))
  const q=made.info.recipe
  if(lower(id)){
    const excluded=i=>['thigh','shank','foot','tail'].includes(parts[geo.bones.part[i]])
    const remove=i=>!excluded(i)
    if(geo.shown){
      geo.shown=keepFaces(geo.shown,remove)
      if(!geo.shown.F.length)delete geo.shown
    }
    geo.bones=keepFaces(geo.bones,remove)
    if(geo.skin){
      const s=geo.skin
      const retained=i=>{
        if(s.P[i*3+1]>y+(id==='centaur'?.052:-.022))return true
        for(let k=4*i;k<4*i+4;k++) if(s.W[k] && /arm|hand|finger|wrist/.test(body.bones[s.J[k]]?.name)) return true
        return false
      }
      geo.skin=keepFaces(s,(a,b,c)=>retained(a)&&retained(b)&&retained(c))
    }
    if(id==='centaur'){
      const scale=Math.min(1.23,Math.max(.89,(y-made.data.floor)/.88))
      const horseParts=horse({x,y,z,height:1.14*scale,width,length:w.barrel??1,phase:w.stride??0,root,normals})
      append(geo.bones,horseParts.bones,parts.indexOf('pelvis'))
      if(geo.skin)append(geo.skin,horseParts.skin)
    }
  }
  if(!geo.skin || (!geo.hide&&id!=='ghost'))return
  const P=[],F=[],J=[],W=[],extra=[]
  const add=(geo,bone,tone=0,kind=0,cover=0)=>{
    const a=P.length/3
    for(const v of geo.P)P.push(v)
    for(const v of geo.F)F.push(v+a)
    for(let j=0;j<geo.P.length;j+=3){J.push(bone,0,0,0); W.push(255,0,0,0); extra.push(cover,kind,tone)}
  }
  const rings=(bone,n,count,point,tone=0,kind=0,cover=0)=>{
    const m={P:[],F:[]}
    for(let k=0;k<=count;k++)for(let a=0;a<n;a++){
      m.P.push(...point(k/count,TAU*a/n))
      if(!k)continue
      const i=(k-1)*n+a,j=(k-1)*n+(a+1)%n
      m.F.push(i,i+n,j,j,i+n,j+n)
    }
    add(m,bone,tone,kind,cover)
  }
  const taper=(a,b,c,r,bone,tone=-.27,kind=0,flat=1)=>{
    add(tube([a,b,c],t=>r*(1.013-t)**.73,9,{flat}),bone,tone,kind)
  }
  // A spiral of folded fabric leading into a single, swept train. Twenty side
  // streamers have individual tips so the negative spaces survive in a mask.
  if(id==='ghost'){
    const curl=t=>-.39*t*t+.11*Math.sin(6*t)*t, sway=t=>-.167*t*t+.096*t*Math.sin(8.6*t)
    rings(root,64,26,(u,a)=>{
      const t=1-u, c=.12*width+.024, r=Math.max(.001,(.47*width+c*Math.sin(4*t))*(1-t**2)*(1+.095*Math.cos(10*a+6*t)))
      return [sway(t)+r*Math.cos(a), y+.1-.84*t+.022*t*Math.cos(5*a),z+curl(t)+.9*r*Math.sin(a)+.031*(1-t)]
    },.32)
    for(let j=0;j<22;j++) {
      const a=TAU*j/22, v=.47+.53*(.5+.5*Math.sin(11.2*j))
      rings(root,7,19,(u,k)=>{
        const t=1-u, b=a+t*1.33+.25*Math.sin(6*t+a), reach=width*(.4+.32*Math.sin(t*3.1))*(1-.6*t)
        const r=.032*(1.018-t)**.69
        return [sway(t)+reach*Math.cos(b)+r*Math.cos(k), y+.056-t*(.39+.42*v), z+curl(t)*v+reach*Math.sin(b)+r*Math.sin(k)]
      },.37)
    }
    // Peak, rolled edge and rear of a hood, leaving the face visible from the front.
    if(q.head.kind==='human'){
      const f=q.head.size,H=f*q.head.tall,D=f*q.head.deep,A=f*q.head.wide
      rings(head,60,22,(u,a)=>{
        const front=Math.max(0,Math.sin(a)), t=Math.sin(Math.PI*.5*u), radius=Math.cos(Math.PI*.499*u)
        const drape=(1-u)**2
        return [p.x+A*(.125+.087*drape)*radius*Math.cos(a),p.y+H*(.223*t-(.191+.041*Math.cos(7*a))*drape+.318*front**5*drape),p.z+D*((.14+.057*drape)*radius*Math.sin(a)-.018-.066*u*u)]
      },-.55)
    }
  }
  // Crested stone and leaf caps. The head dimensions also drive their fit.
  if((id==='titan'||id==='dwarf') && q.head.kind==='human'){
    const f=q.head.size,A=f*q.head.wide,H=f*q.head.tall,D=f*q.head.deep, little=id==='dwarf'
    const dome=(t,a)=>{
      const r=(1-t**1.44)**.68*(1+.029*Math.cos(9*a)),front=Math.sin(a)
      return [p.x+A*(.103*r*Math.cos(a)-.045*t*t),p.y+H*(.073+(little?.253:.113)*t+.018*front*(1-t)),p.z+D*(.119*r*front-(little?.14:.04)*t*t)]
    }
    rings(head,48,14,dome,-.41,0,.53)
    rings(head,48,7,(t,a)=>{
      const q=dome(.006,a),r=.014*Math.sin(t*Math.PI)
      return [q[0]+A*r*Math.cos(a),q[1]+H*(t-.6)*.039,q[2]+D*r*Math.sin(a)]
    },-.2,1)
    for(const side of [-1,1]){
      if(little) taper([p.x+side*.065*A,p.y,p.z],[p.x+side*.137*A,p.y+.021*H,p.z-.017*D],[p.x+side*.22*A,p.y+.097*H,p.z-.055*D],.055*f,head,.28,0,.47)
      else for(let j=0;j<4;j++) {
        const a=j*.55-.77, x=side*Math.cos(a)*.09
        taper([x*A,p.y+.091*H,p.z+.08*D*Math.sin(a)],[x*A*1.3,p.y+.147*H,p.z+.1*D*Math.sin(a)],[x*A*1.62,p.y+(.19+.044*Math.cos(2*j))*H,p.z+.12*D*Math.sin(a)-.036],.04*f,head,.1)
      }
      if(little) for(let j=0;j<7;j++){
        const a=j/6, X=side*(.06-.056*a)*A
        taper([X,p.y-.044*H,p.z+D*(.052+.027*a)],[X*.91,p.y-.103*H,p.z+D*(.099+.032*a)],[X*.48,p.y-H*(.136+.097*a),p.z+D*(.084+.052*a)],.032*f,head,.62)
      }
    }
  }
  // A segmented waist guard over the thick torso scales. Never changes the rig.
  if(['titan','dwarf','centaur','minotaur','burrow'].includes(id)){
    const horse=id==='centaur', h=horse?.112:.064, scale=width/.306
    // Cut horizontal sections of the finished trunk. Fit the belt and both
    // rolled seams to those contours, including the change of section at the withers.
    const cut=level=>{
      const {P,F}=geo.skin, segments=[]
      for(let j=0;j<F.length;j+=3){
        const a=F[j]*3,b=F[j+1]*3,c=F[j+2]*3
        if(level<Math.min(P[a+1],P[b+1],P[c+1])||level>Math.max(P[a+1],P[b+1],P[c+1]))continue
        const ends=[]
        for(let l=0;l<3;l++){
          const i=F[j+l]*3,k=F[j+(l+1)%3]*3
          if((P[i+1]<level)===(P[k+1]<level))continue
          const f=(level-P[i+1])/(P[k+1]-P[i+1])
          ends.push(P[i]+f*(P[k]-P[i]),P[i+2]+f*(P[k+2]-P[i+2])-z-.024)
        }
        if(ends.length===4)segments.push(ends)
      }
      return segments
    }
    const sections=new Map()
    function trace(u,a,edge) {
      const Y=y+h+(u-.5)*.049, ca=Math.cos(a),sa=Math.sin(a)
      if(!sections.has(u))sections.set(u,cut(Y))
      let r=0
      for(const [X,Z,B,C] of sections.get(u)){
        const dx=B-X,dz=C-Z, den=ca*dz-sa*dx
        if(Math.abs(den)<1e-9)continue
        const t=(sa*X-ca*Z)/den, hit=(X*dz-Z*dx)/den
        if(t>=0&&t<=1&&hit>r&&hit<.204*scale)r=hit
      }
      if(!r)r=.136*scale
      r+=edge
      return [ca*r,Y,z+.024+sa*r]
    }
    const waist=body.ix.spine04??root
    rings(waist,64,6,(u,a)=>trace(u,a,.006+.003*Math.sin(u*Math.PI)), -.32,1)
    for (const edge of [0,1]) rings(waist,64,2,(u,a)=>trace(edge+(u-.5)*.105,a,.006+.003*Math.sin(Math.PI*u)),.18,2.5)
    const buckle=trace(.5,Math.PI*.5,.011)
    rings(waist,8,6,(u,a)=>[buckle[0]+.022*Math.sin(Math.PI*u)*Math.cos(a),buckle[1]+(u-.5)*.053,buckle[2]+.011*Math.sin(Math.PI*u)*Math.sin(a)],.3,2.5)
    if(!horse)for(let j=0;j<15;j++){
      const a=TAU*j/15, tail=.137+.047*Math.cos(2*a)**2
      rings(root,12,6,(u,b)=>{
        const ang=a+.212*Math.cos(b)*(1-.2*(1-u)**4), r=1+.22*(1-u)+.073*Math.sin(b)
        return [.174*scale*r*Math.cos(ang),y+h-.022-tail*(1-u),z+.032+.129*scale*r*Math.sin(ang)]
      },-.43,0,.9)
    }
  }
  if (P.length) append(geo.skin,{P,F,J,W,N:normals(P,F),extra})
}
