// Measurements in each donor's local skull frame, shared by both jaw
// placement and skinning. Breadth is the half-width above the hinge.
const heads = {
  bird:  {scale:1.34,y:-.049,z:.117,open:33,breadth:.143},
  wolf:  {scale:1,   y:-.048,z:.055,open:40,breadth:.158},
  snake: {scale:1,   y:-.046,z:.071,open:44,breadth:.193},
  wyrm:  {scale:1.19,y:-.046,z:.071,open:43,breadth:.215},
  fish:  {scale:.50, y:-.063,z:.158,open:38,breadth:.354},
  human: {scale:1.32,y:.025,z:.015,open:18,breadth:.176}
}
const plus=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z]
function donor(w,s){
  if(!s)return w.face
  const selected=s==='L'?w.leftFace:w.rightFace
  if(Object.hasOwn(heads,selected))return selected
  // A pre-mix link with a human centre used two serpent necks.
  return w.face==='human'?'snake':w.face
}
function sizeOf(w,face,s) {
  const upright=w.frame==='human',dino=w.frame==='trike'
  if(face==='human')return w.headScale*(upright?1:dino?1.83:heads.human.scale)*(s?.79:1)
  return heads[face].scale*w.headScale*(upright?.618:dino?1.48:1)*(s?.81:1)
}

export function placeHead(l,s) {
  const {w,points:p}=l, upright=w.frame==='human',dino=w.frame==='trike'
  const face=donor(w,s), {y,z,open,breadth}=heads[face]
  const size=sizeOf(w,face,s)
  const h=s?'skull'+s:'head',j=s?'bite'+s:'jaw'
  const side=s==='L'?1:s==='R'?-1:0
  const yaw=side*(face==='human'?.31:.38)
  if(s) {
    const n='nape'+s, prefix=side>0?'左の':'右の'
    const host=dino?.568:upright?.292:.403
    // Fan the two branches far enough apart for the actual donor skulls.
    // A small head still sits above the shoulder rather than inside it.
    const central=heads[w.face].breadth*sizeOf(w,w.face,'')
    const wide=Math.max(host*Math.sqrt(w.girth),central+breadth*size+host*.145)
    const lift=upright?.114:dino?.22:.113
    const setback=upright?.071:dino?-.205:-.128
    p[n]=plus(p.chest,side*wide*.32,upright?.21*w.span:dino?.165:.123,upright?-.019:.35*w.span)
    p[h]=plus(p.head,side*wide,lift-(face==='human'?.06*size:0),setback)
    l.chains.push(['body','chest',n,h,j])
    l.names[n]=prefix+'追加の首';l.names[h]=prefix+'頭';l.names[j]=prefix+(face==='bird'?'下のくちばし':'下あご')
    l.moves[n]=[['neckBend','x',-27,26],['neckTurn',side>0?'y':'-y',-18,44],['neckLean',side>0?'z':'-z',-17,17]]
    l.moves[h]=[['neckBend','x',-31,34],['neckTurn',side>0?'y':'-y',-22,46],['neckLean',side>0?'z':'-z',-21,21]]
    l.mounts[n]=['chest',n,'neck'];l.handles[h]=n
    for(let i=1;i<6;i++){
      const e=l.poses[i].e
      e[n]=[[-9,8,-10,3,12][i-1],6+2*side]
      e[h]=[side*(i+3),i===3?side*18:10]
      e[j]=[i===1?open-4:i===4?open-10:4]
    }
  }else{
    if(face==='human'&&upright)return
    if(face==='human'&&l.beast) {
      // Taper the host's neck behind the human jaw instead of allowing
      // its full quadrupedal radius to protrude through the face.
      l.beast.headScale=.081*size/(dino?.26:.14)
      p.head[1]+=.043*size
    }
    if(face==='bird')l.names.jaw='下のくちばし'
    if(upright) {
      const drop={fish:.364,wolf:.146,bird:.116,wyrm:.159,snake:.159}[face]
      p.head[1]=Math.max(p.head[1],p.neck[1]+drop*size+.083*w.span)
      p.head[2]+=face==='fish'?.024:.012
    }
    for(let i=1;i<6;i++){
      const e=l.poses[i].e
      if(upright)e.head=[-6,i===3?18:-5]
      e.jaw=[i===1?open-2:i===4?Math.round(open*.56):i===5?0:8]
    }
  }
  // The offset carries a vertical skull forward of a horizontal neck.
  // Rotate the hinge AND its flexion axis with the skull, so an opening
  // jaw stays centred even on a strongly splayed secondary head.
  const origin=face==='human'?plus(p[h],Math.sin(yaw)*.073*size,.012*size,Math.cos(yaw)*.073*size):p[h]
  p[j]=plus(origin,Math.sin(yaw)*z*size,y*size,Math.cos(yaw)*z*size)
  l.moves[j]=[['jaw',s?[Math.cos(yaw),0,-Math.sin(yaw)]:'x',0,open]]
  l.faces.push({s,face,size,h,j,origin,yaw})
}
