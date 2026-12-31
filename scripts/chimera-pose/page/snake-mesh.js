// Continuous skin from the terminal scale to the nape. The same transported
// cross sections place the ribs, ventral shields and paired hood markings.
import { Vector3 as V } from 'three'
import { sockets } from './quad-head.js'

const tau=Math.PI*2
const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const dark=[.018,.012,.009], bronze=[.48,.204,.041], straw=[.79,.49,.155]
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)

function serpent(l,{skin,paint,bones}) {
  const {aft,fore,points,w,radius}=l
  const ids=[aft.at(-1),...aft.slice(1).reverse(),...fore]
  const centers=ids.map(id=>new V(...points[id]))
  centers[0].fromArray(l.tip)
  const count=ids.length-1, start=aft.length
  const get=i=>centers[Math.max(0,Math.min(count,i))]
  const cache=new Map()
  function frame(u) {
    if(cache.has(u))return cache.get(u)
    const i=Math.min(count-1,Math.floor(u)), t=u-i
    const p=get(i), q=get(i+1), d=q.clone().sub(p)
    const m=q.clone().sub(get(i-1)).multiplyScalar(.5)
    const n=get(i+2).clone().sub(p).multiplyScalar(.5)
    const c=p.clone().addScaledVector(d,t*t*(3-2*t))
      .addScaledVector(m,t*(1-t)*(1-t)).addScaledVector(n,t*t*(t-1))
    const axis=d.multiplyScalar(6*t*(1-t)).addScaledVector(m,1-4*t+3*t*t)
      .addScaledVector(n,3*t*t-2*t).normalize()
    const x=u<start?new V(axis.z,0,-axis.x).normalize():new V(1,0,0)
    x.addScaledVector(axis,-axis.dot(x)).normalize()
    const up=new V().crossVectors(axis,x).normalize()
    const at=(a,b,h=0)=>c.clone().addScaledVector(x,a).addScaledVector(up,b).addScaledVector(axis,h).toArray()
    // Bone i rotates the interval i..i+1. Blend across the hinge.
    const j=Math.floor(u+.5), f=ramp(-.42,.42,u-j)
    // The tail chain points towards smaller u. Its parent is the next
    // station, while the rearing neck points towards larger u.
    const before=ids[j<=start?j:j-1],after=ids[j<start?j+1:j]
    let bind=before===after?before:{[before]:1-f,[after]:f}
    // A single turn of the wide hood moves its rim much farther than
    // its spine. Broaden that turn across the neighbouring ribs.
    if(u>start+2&&u<count-1) {
      const fade=ramp(start+2,start+4,u)*ramp(count-1,count-2,u)
      const q=u-j+.5, b=1-q
      bind={
        [ids[j-2]]:fade*b*b*b/6,
        [before]:(1-fade)*(1-f)+fade*(4-6*q*q+3*q*q*q)/6,
        [after]:(1-fade)*f+fade*(4-6*b*b+3*b*b*b)/6,
        [ids[j+1]]:fade*q*q*q/6
      }
    }
    const a=u-start
    const hood=ramp(3,8.45,a)*ramp(11.8,9,a)
    const tail=Math.max(0,-a/start)
    const girth=(1-.94*tail**3.6)*(1-.125*ramp(1,6,a))
    const r=radius*girth*(1-ramp(11,12,a))+.115*w.headScale*ramp(11,12,a)
    const fan=hood*.408*w.hood*Math.sqrt(w.span)
    const width=r+fan*(1+.014*Math.cos(11*a))
    const rib=Math.cos(2*tau*u)
    function surface(theta,offset=0) {
      const h=Math.cos(theta),v=Math.sin(theta),edge=Math.abs(h)
      const breadth=width+offset
      const back=r*(v<0?.858:1.03)*(1+.026*rib)
      const depth=back*(1-hood*.47*ramp(.16,.88,edge))
      return at(breadth*h,v*(depth+offset)+fan*(.225*edge**2+.019*rib))
    }
    const ret={a,r,at,bind,width,hood,surface}
    cache.set(u,ret)
    return ret
  }

  const sides=40,rows=count*6
  let prev
  for(let i=0;i<=rows;i++){
    const u=i/6,F=frame(u), row=[]
    for(let j=0;j<sides;j++){
      const angle=tau*j/sides, front=-Math.sin(angle), side=Math.cos(angle)
      const band=Math.cos((u+.43*side**2)*Math.PI*1.25)
      const ink=ramp(.39,.92,band)*ramp(.83,-.5,front)*(1-.7*F.hood)
      const belly=ramp(.6,.94,front)
      const tone=.88*belly-.9*ink-.7*F.hood*ramp(.67,.94,Math.abs(side))
      row.push(skin.vertex(F.surface(angle),F.bind,[.22+.61*ink+.38*F.hood,0,tone]))
    }
    if(prev)for(let j=0;j<sides;j++){
      const k=(j+1)%sides
      skin.tri(prev[j],prev[k],row[j]);skin.tri(prev[k],row[k],row[j])
    }
    if(i===0||i===rows){
      const tip=skin.vertex(F.at(0,0,i===0?-.02:0),F.bind,[.38,0,-.32])
      for(let j=0;j<sides;j++){
        const k=(j+1)%sides
        if(i===0)skin.tri(row[k],row[j],tip);else skin.tri(row[j],row[k],tip)
      }
    }
    prev=row
  }

  // Inlaid warm ocelli, dark borders and tapered cheek streaks on both
  // faces of the hood. Each sample lies on the skin with matching weights.
  for(const s of [-1,1])for(const face of [-1,1]){
    const draw=(from,to,rows,cols,band)=>{
      let prev
      for(let i=0;i<=rows;i++){
        const t=i/rows, F=frame(start+from+t*(to-from)), row=[]
        for(let j=0;j<=cols;j++){
          const [x,color]=band(t,2*j/cols-1)
          const a=face*Math.PI*.5-s*face*Math.asin(x)
          row.push(paint.vertex(F.surface(a,.0047),F.bind,color))
        }
        if(prev)for(let j=0;j<cols;j++){
          const a=s*face>0?j+1:j,b=j+j+1-a
          paint.tri(prev[a],prev[b],row[a]);paint.tri(prev[b],row[b],row[a])
        }
        prev=row
      }
    }
    draw(4.3,10.92,48,7,(t,v)=>{
      const width=.059*Math.max(.003,Math.sin(Math.PI*t))**.52
      return [.893+v*width,Math.abs(v)<.6?bronze:dark]
    })
    draw(6.58,9.93,30,20,(t,v)=>{
      const q=2*t-1, f=Math.sqrt(Math.max(.001,1-q*q))
      const x=.56+.06*q+.194*v*f
      const d=Math.hypot(q,f*v)
      const gold=ramp(.4,.52,d)*ramp(.8,.68,d)
      return [x,mix(dark,mix(bronze,straw,.6+.4*q),gold)]
    })
    // A short broken chevron follows the front edge of each belly scale.
    if(face<0)for(let i=0;i<10;i++){
      const u=4.25+.5*i
      draw(u,u+.29,6,4,(t,v)=>{
        const x=.034+t*.238+v*.052*Math.max(.1,Math.sin(Math.PI*t))
        return [x,Math.abs(v)>.92?dark:mix(bronze,straw,.6*(1-t))]
      })
    }
    for(let stripe=0;stripe<3;stripe++){
      draw(3.91+stripe*.68,5.39+stripe*.68,12,4,(t,v)=>{
        const x=.25+t*.5+v*.056*Math.max(.04,Math.sin(Math.PI*t))
        return [x,Math.abs(v)>.8?dark:straw]
      })
    }
  }

  // The backbone contains more vertebrae than the editor exposes controls.
  // Shorter ribs follow the tube, long spreading ribs support the hood.
  for(let i=0;i<2*count;i++){
    const u=i*.5, f=frame(u), q=frame(u+.5), a=f.at(0,.27*f.r), b=q.at(0,.27*q.r)
    const r=.246*f.r
    bones.tube([[...a,r*1.21],[...mix(a,b,.34),r*.8],[...mix(a,b,.82),r],[...b,r*1.13]],
      j=>j<2?f.bind:q.bind,null,7)
    bones.tube([[...a,.76*r],[...f.at(0,f.r*.69,-r),r*.5],[...f.at(0,f.r*.86,-r*1.7),0]],f.bind,null,6)
    if(i<6||u>=count-1)continue
    for(const s of [-1,1]){
      const rib=(x,y,h,k)=>[...f.at(s*x*f.width,y*f.r,h*f.r),k*r]
      bones.tube([rib(.11,.32,0,.48),rib(.47,.5,-.04,.37),rib(.77,.28,-.11,.31),
        rib(.85+.12*f.hood,-.13+.54*f.hood,-.23,.23),
        rib(.57+.38*f.hood,-.57+.82*f.hood,-.36,.085)],f.bind,null,6)
    }
  }
}

export function crown(l,kit){
  const {bones,skin,paint,teeth}=kit, s=l.w.headScale
  const at=(x,y,z)=>l.points.head.map((v,i)=>v+s*[x,y,z][i])
  const row=([x,y,z,r,b=r])=>[...at(x,y,z),s*r,s*b]
  const tube=(m,path,id,extra,n=12)=>m.tube(path.map(row),id,extra,n)
  const ball=(m,p,r,id,extra)=>m.ball(at(...p),r.map(x=>s*x),id,extra)
  // Broad venom glands behind the orbit narrow into a blunt, low snout.
  const skull=[
    [0,0,-.119,.021],[0,.002,-.066,.095,.092],[0,.007,0,.156,.133],
    [0,.028,.065,.192,.127],[0,.035,.116,.197,.119],[0,.035,.165,.183,.114],
    [0,.039,.228,.155,.091],[0,.024,.306,.137,.067],[0,.021,.354,.123,.062],
    [0,.015,.395,.092,.054],[0,.009,.414,.043,.039],[0,.004,.417,0]]
  tube(skin,skull,'head',i=>[.63,0,i<5?-.18:.04],28)
  tube(bones,skull.map(([x,y,z,r,b])=>[x,y,z,.72*r,.77*(b??r)]),'head',null,14)
  const lower=[
    [0,-.04,.022,.076,.045],[0,-.057,.079,.146,.06],
    [0,-.09,.144,.141,.053],[0,-.121,.24,.088,.041],
    [0,-.14,.319,.075,.033],[0,-.146,.38,.066,.028],[0,-.147,.405,.031,.02],[0,-.145,.411,0]]
  tube(skin,lower,'jaw',[.32,0,.75],22)
  // Soft corners of the mouth bridge the hinge when the jaw opens.
  tube(skin,[[0,-.004,-.051,.086,.055],[0,-.053,.031,.145,.071],[0,-.067,.106,.143,.059],
    [0,-.081,.145,.128,.042]],j=>({head:1-.28*j,jaw:.28*j}),[.31,0,.25],18)
  const flesh=[.136,.013,.019]
  tube(paint,[[0,-.036,.108,.146,.043],[0,-.035,.235,.121,.033],[0,-.035,.342,.098,.022],
    [0,-.031,.385,.066,.013],[0,-.029,.401,0]],'head',flesh,20)
  tube(paint,[[0,-.068,.082,.12,.051],[0,-.077,.161,.109,.043],[0,-.098,.24,.083,.024],
    [0,-.122,.329,.067,.021],[0,-.13,.389,.046,.017],[0,-.134,.401,0]],'jaw',flesh,20)
  tube(paint,[[0,-.088,.194,.027,.013],[0,-.078,.295,.024,.01],[0,-.085,.396,.018,.009],
    [0,-.112,.462,.013,.006],[0,-.119,.489,.009,.004]],'jaw',[.41,.031,.048])
  sockets(kit,at(.159,.063,.224),s*.041,.93,.86)
  for(const side of [-1,1]) {
    const path=points=>points.map(([x,...rest])=>[x*side,...rest])
    const face=(m,points,extra,id='head',n=10)=>tube(m,path(points),id,extra,n)
    const tooth=(points,id='head')=>{
      face(teeth,points,null,id)
      face(bones,points,null,id,7)
    }
    face(paint,[[.004,-.119,.478,.006],[.013,-.115,.51,.006],[.042,-.096,.555,.004],[.047,-.087,.593,0]],
      [.47,.034,.047],'jaw')
    // Lower mandibles taper towards a flexible symphysis.
    face(bones,[[.11,-.036,.046,.03],[.119,-.077,.106,.031],[.077,-.115,.223,.019],
      [.051,-.135,.33,.014],[.007,-.143,.394,.012]],null,'jaw')
    face(bones,[[.092,.051,.082,.045],[.127,.074,.164,.027],[.134,.092,.227,.018],
      [.081,.047,.31,.017],[.032,.006,.393,.014]],null)
    face(bones,[[.122,.062,.141,.026],[.14,-.022,.17,.022],[.095,-.031,.339,.017]],null)
    // Slanted supraciliary ridge and dark temporal stripe, narrowing to the snout.
    face(paint,[[.143,.015,-.012,.006],[.192,.021,.073,.017],[.19,.039,.124,.022],
      [.175,.051,.176,.017],[.149,.045,.238,.016],[.136,.022,.312,.006]],dark)
    face(skin,[[.164,.079,.044,.032],[.178,.1,.123,.032],[.153,.113,.184,.036],
      [.125,.094,.245,.027],[.099,.069,.295,.019],[.081,.064,.354,.004]],[.76,0,-.29])
    face(paint,[[.185,.108,.085,.005],[.18,.133,.153,.011],[.147,.143,.194,.008],
      [.117,.115,.24,.002]],bronze)
    ball(paint,[.086*side,.042,.377],[.017,.011,.018],'head',dark)
    for(let j=0;j<5;j++){
      const z=.174+j*.042
      ball(paint,[side*(.151-j*.011),-.006,z],[.012,.007,.008],'head',dark)
    }
    // A backwards hook leaves room for the narrower lower jaw to rotate.
    const f=l.w.fang
    tooth([[.097,-.01,.338,.026],[.105,-.048,.344,.022],
      [.112,-.044-.047*f,.352,.017],[.113,-.044-.095*f,.339,.01],[.108,-.044-.123*f,.309,0]])
    for(let i=0;i<5;i++){
      const z=.17+.029*i, x=.128-.006*i
      tooth([[x,-.019,z,.011],[x,-.047,z,.009],[x,-.067-.008*(i%2),z-.013,0]])
      tooth([[x-.029,-.093-.009*i,z,.009],[x-.031,-.058-.009*i,z-.008,0]],'jaw')
    }
  }
}

export function sculpt(l,kit) {
  serpent(l,kit)
  crown(l,kit)
}
