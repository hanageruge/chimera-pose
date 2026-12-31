import { sockets } from './quad-head.js'

// Original blue-water predator. Axial stations are shared by the cutaneous
// ridges, countershading, gill openings and the internal drawing armature.
const lerp=(a,b,t)=>a+(b-a)*t
const along=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t))
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const bridge=(a,b,t)=>t<=0?a:t>=1?b:{[a]:1-t,[b]:t}
const dark=[.013,.023,.034],red=[.13,.016,.019]
const TAU=2*Math.PI
const sq=x=>x*x
const power=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e)

// End rings collapse to single poles. Interpolate radii with a limited
// cubic to preserve the sharp waist of the tail and the tips of the fins.
function profile(rows){
  const slopes=rows.map((row,i)=>row.map((x,j)=>{
    if(!i||i===rows.length-1)return 0
    const a=rows[i-1],b=rows[i+1]
    const u=(x-a[j])/(row[0]-a[0]),v=(b[j]-x)/(b[0]-row[0])
    return u*v>0?2*u*v/(u+v):0
  }))
  return x=>{
    let i=0
    while(i<rows.length-2 && rows[i+1][0]<x)i++
    const a=rows[i],b=rows[i+1],d=b[0]-a[0],t=Math.min(1,Math.max(0,(x-a[0])/d))
    return a.map((v,j)=>lerp(v,b[j],t*t*(3-2*t))+d*t*(1-t)*((1-t)*slopes[i][j]-t*slopes[i+1][j]))
  }
}

function loft(mesh,n,sides,make,reverse=false){
  let prev
  const tri=(a,b,c)=>reverse?mesh.tri(b,a,c):mesh.tri(a,b,c)
  for(let i=0;i<=n;i++){
    const row=[],pole=i===0||i===n
    for(let j=0;j<(pole?1:sides);j++)row.push(mesh.vertex(...make(i/n,j*TAU/sides,pole)))
    if(prev)for(let j=0;j<sides;j++){
      const a=prev[j%prev.length],b=prev[(j+1)%prev.length]
      const c=row[j%row.length],d=row[(j+1)%row.length]
      if(a!==b)tri(a,b,c)
      if(c!==d)tri(b,d,c)
    }
    prev=row
  }
}
function rod(m,a,b,r,id) {
  m.tube([[...a,r*.75],[...along(a,b,.13),r],[...along(a,b,.66),r*.65],[...b,r*.78]],id,null,7)
}

function flank(l,kit) {
  const {points:p,w:{span:s,girth:g,headScale:h}}=l
  const {skin,bones,paint}=kit
  const y=p.body[1], z=p.head[2], a=Math.sqrt(g), end=z+.964*h
  const at=(x,v,u)=>[x*h,y+v*h,z+u*h]
  // Z, half breadth, dorsal and ventral heights.
  const rear=[
    [-1.51,0,.08,.08],[-1.411,.079,.16,-.045],[-1.29,.074,.148,-.061],
    [-1.134,.085,.151,-.107],[-.91,.128,.18,-.15],[-.76,.171,.217,-.198],
    [-.51,.234,.3,-.257],[-.166,.306,.386,-.338],[.15,.349,.423,-.393],
    [.384,.357,.404,-.408],[.554,.354,.381,-.391]
  ].map(([u,r,t,b])=>[u*s,r*a,t*g,b*g])
  const face=[
    [0,.354,.371,-.368],[.095,.358,.363,-.339],[.173,.354,.355,-.228],
    [.261,.342,.344,-.132],[.41,.313,.302,-.086],[.552,.275,.246,-.081],
    [.703,.218,.18,-.094],[.782,.186,.141,-.097],[.879,.111,.099,-.054],
    [.938,.066,.048,-.024],[.964,0,.013,.013]
  ].map(([u,r,t,b])=>{
    const mix=smooth(-.06,.27,u)
    return [z+u*h,r*lerp(a,h,mix),t*lerp(g,h,mix),b*lerp(g,h,mix)]
  })
  const section=profile([...rear,...face])
  const weight=u=>{
    for(const [parent,child,t] of [['tail2','caudal',.119],['tail1','tail2',.166],
      ['tail0','tail1',.184],['body','tail0',.186]]){
      const center=p[child][2],w=t*s
      if(u<center+w)return bridge(parent,child,smooth(center+w,center-w,u))
    }
    return u<.285*s?bridge('body','chest',smooth(.007*s,.285*s,u)):
      u<.524*s?bridge('chest','neck',smooth(.29*s,.524*s,u)):bridge('neck','head',smooth(.555*s,.825*s,u))
  }
  function surface(u,q) {
    const [,r,top,bottom]=section(u),v=Math.sin(q),x=Math.cos(q),f=(u-z)/h
    const flat=smooth(.134,.325,f)*smooth(.953,.76,f)
    const dy=v<0?power(v,1-.61*flat):v
    const height=lerp(bottom,top,.5+.5*dy)
    const eye=Math.exp(-sq((f-.482)/.086)-sq((height/h-.092)/.078))
    const chine=Math.exp(-sq(v/.18))*smooth(-.42,-1.08,u/s)
    return [r*x*(1-.112*eye+.34*chine),y+height,u]
  }
  const lo=rear[0][0]
  loft(skin,109,52,(t,q)=>{
    const u=lerp(lo,end,t),v=Math.sin(q),f=(u-z)/h
    const band=.089*Math.sin(31*u)+.044*Math.sin(69*u+.5)
    const pale=smooth(-.09,-.19,v+band*.53)
    const palate=smooth(.19,.36,f)*smooth(.826,.738,f)*smooth(-.28,-.59,v)
    const tiger=sq(Math.max(0,Math.sin(29*u+1.72*v+.4*Math.sin(18*u))))*smooth(-.24,.2,v)*smooth(z+.2,z-.17,u)
    return [surface(u,q),weight(u),[.12+.72*smooth(-.34,.61,v),palate*1.52,pale-.31*tiger-.1-.33*tiger]]
  })
  // Five recurved gill slits on each side. Trace the actual cross-section
  // rather than placing marks in a plane which could float at large girths.
  for(const sign of [-1,1]){
    for(let j=0;j<5;j++){
      const path=[],lip=[]
      for(let k=0;k<=14;k++){
        const t=k/14,v=lerp(-.603+.028*j,.435+.067*j,t)
        const u=s*(.29+.079*j+.045*Math.sin(Math.PI*t)-.081*t)
        const [x,vv]=surface(u,sign>0?v:Math.PI-v)
        const r=Math.pow(Math.sin(t*Math.PI),.59)
        path.push([x+sign*.002,vv,u,.012*r,.016*r])
        lip.push([x+sign*.003,vv,u+.018,.014*r,.013*r])
      }
      paint.tube(path,i=>weight(path[i][2]),i=>along(dark,red,.51*Math.sin(i*Math.PI/14)),6)
      skin.tube(lip,i=>weight(lip[i][2]),i=>[.34,0,i<6?.69:-.08],7)
    }
    // A low lateral keel trails from the gills to the caudal peduncle.
    const keel=[]
    for(let i=0;i<=45;i++){
      const u=s*lerp(-1.377,.196,i/45),r=Math.sin(Math.PI*i/45)
      const pt=surface(u,sign>0?.045:Math.PI-.045)
      keel.push([...pt,.008*r,.011*r])
    }
    skin.tube(keel,i=>weight(keel[i][2]),[.13,0,.48],6)
  }

  // Segmented axial cartilage, neural spines and paired hoops following
  // the taper of the body. All use the same interpolation as the hide.
  const count=39
  for(let i=0;i<count;i++){
    const u=lerp(-1.4,.742,i/count)*s,U=u+2.142*s/count
    const [,w,top,bottom]=section(u),r=.018+w*.09
    const atZ=value=>[0,y+.062*smooth(-.89*s,-1.39*s,value),value]
    const cur=atZ(u),next=atZ(U)
    bones.tube([[...cur,r],[...along(cur,next,.22),r*1.04],[...along(cur,next,.55),r*.78],[...next,.97*r]],t=>weight(t<2?u:U),null,9)
    const anchor=along(cur,next,.5),bone=weight(u)
    bones.tube([[...anchor,.52*r],[0,lerp(anchor[1],y+top,.43),u,.37*r],[0,lerp(anchor[1],y+top,.72),u-.046,.16*r]],bone,null,6)
    if(u<-.63*s)rod(bones,anchor,[0,y+bottom*.65,u-.052],r*.46,bone)
    else if(u<.37*s)for(const sign of [-1,1]){
      const path=[]
      for(let j=0;j<=9;j++){
        const v=j/9
        path.push([sign*w*.8*Math.sin(2.24*v),y+bottom*v**1.41*.72,u-.164*v,r*(.34-.19*v)])
      }
      bones.tube(path,bone,null,6)
    }
  }
  jaws(kit,p,at,h)
}

// Rigid upper jaw and a separate mobile lower arch, joined by a dark
// expandable cheek/web at the gape. Each tooth is an original swept blade.
export function jaws(kit,p,at,h){
  const {skin,paint,teeth,bones}=kit
  const row=profile([[-.057,0,-.199,-.199],[.049,.244,-.08,-.325],[.176,.305,-.092,-.362],
    [.288,.308,-.171,-.368],[.484,.264,-.204,-.36],[.63,.203,-.206,-.337],
    [.751,.105,-.195,-.291],[.794,0,-.23,-.23]])
  loft(skin,41,36,(t,a)=>{
    const z=lerp(-.057,.794,t),[,r,up,down]=row(z)
    const v=Math.sin(a),d=v>0?power(v,.34):v,lip=smooth(.19,.29,z)*smooth(.31,.6,v)
    return [at(r*Math.cos(a),lerp(down,up,.5+.5*d),z),'jaw',[.04,1.54*lip,.91-.82*lip]]
  })
  paint.ball(at(0,-.183,.432),[.169*h,.039*h,.238*h],'jaw',red,18,10)
  loft(paint,14,28,(t,q,pole)=>{
    const u=.5+.5*Math.sin((t-.5)*Math.PI)
    const lip=pole?0:1
    const depth=lerp(-.242,.002,u)
    return [at(.258*Math.cos(q)*lip,depth,.275+.1*lip*Math.sin(q)-.047*Math.sin(t*Math.PI)),
      bridge('jaw','head',u),along(dark,red,.16+.46*Math.abs(Math.cos(q)))]
  },true)
  sockets(kit,at(.303,.105,.483),.053*h,1.04,.79)
  bones.ball(at(0,.13,.193),[.239*h,.146*h,.294*h],'head',null,16,9)
  for(const k of [-1,1]){
    const loc=(x,y,z)=>at(k*x,y,z)
    const pipe=(m,arr,id,extra,sides=10)=>m.tube(arr.map(([x,y,z,r,w=r])=>[...loc(x,y,z),r*h,w*h]),id,extra,sides)
    // Swept brow and dark nostrils.
    pipe(skin,[[.244,.163,.237,0],[.288,.169,.335,.046,.034],[.278,.164,.435,.049,.03],
      [.266,.139,.5,.04,.017],[.238,.109,.606,.031,.014],[.19,.067,.706,0]],'head',[.62,0,-.18])
    pipe(paint,[[.153,-.009,.808,0],[.152,-.004,.822,.012],[.127,-.011,.847,.014],[.101,-.017,.868,0]],'head',dark)
    // Cartilage arc suspended below the eye and a rostral spar.
    pipe(bones,[[.13,.141,.114,.053],[.228,.111,.292,.068],[.25,.035,.443,.031],
      [.214,.024,.628,.036],[.136,.013,.749,.027],[.024,.018,.887,.013]],'head')
    pipe(bones,[[.079,.167,.155,.046],[.149,.206,.353,.036],[.25,.16,.448,.023],
      [.217,.117,.56,.022],[.154,.092,.759,.021],[.017,.018,.889,.013]],'head')
    pipe(bones,[[.173,.122,.087,.061],[.25,-.113,.164,.041],[.263,-.048,.292,.026]],'head')
    bones.ball(loc(.254,-.085,.158),[.051*h,.058*h,.053*h],'jaw')
    // Thin folds at the hinge sit over the continuous pharynx.
    for(let i=0;i<6;i++){
      const u=i/5
      pipe(paint,[[.24,-.08,.175,0],[.265,-.101,.22,.025],
        [.235,lerp(-.041,-.206,u),.361-.039*Math.sin(Math.PI*u),.017,.01],
        [.169,lerp(-.049,-.206,u),.381-.04*Math.sin(Math.PI*u),.019,.012]],bridge('head','jaw',u),along(red,dark,.73),7)
    }
    for(const lower of [false,true]){
      const id=lower?'jaw':'head',dir=lower?1:-1
      const arch=t=>{
        const a=t*Math.PI*.5
        const x=(lower?.24:.277)*Math.cos(a)
        const y=lower?-.213+.056*(1-t)**4:-.044-.049*t
        const z=.27+(lower?.448:.504)*Math.sin(a)
        return [x,y,z]
      }
      const gum=[],bar=[]
      for(let i=0;i<=18;i++){
        const t=i/18,[x,y,z]=arch(t)
        gum.push([x,y,z,.024,.022]);bar.push([x,y-dir*.025,z,lower?.034:.023])
      }
      pipe(paint,gum,id,[.233,.041,.038],7)
      pipe(bones,bar,id,null,8)
      if(lower)rod(bones,loc(.25,-.08,.158),loc(.24,-.19,.27),.034*h,id)
      for(let j=0;j<13;j++){
        const t=(j+.52)/13,[x,y,z]=arch(t)
        const width=(.029-.013*t)*(.96+.09*Math.cos(3*j))
        const len=(lower?.077:.093)*(.57+.53*Math.sin(t*1.93))*(1+.12*Math.cos(4*j))
        const a=t*Math.PI*.5
        const draw=([progress,r])=>{
          const dx=power(Math.cos(progress*TAU),.82)*r*width
          const out=.45*width*Math.sin(progress*TAU)*r
          return [dx,out]
        }
        const blade=(m)=>{
          const tip=loc(x-.011*t,y+dir*len,z-.018)
          const start=loc(x,y-dir*.017,z)
          let prev
          for(const [v,r] of [[0,.87],[.18,1],[.53,.57],[.84,.21]]){
            const center=along(start,tip,v)
            const strip=[]
            for(let n=0;n<6;n++){
              const [dx,out]=draw([n/6,r])
              strip.push(m.vertex([center[0]+k*(out*Math.cos(a)-dx*Math.sin(a)),
                center[1],center[2]+dx*Math.cos(a)+out*Math.sin(a)+.011*v*(1-v)],id))
            }
            if(k*dir<0)strip.reverse()
            if(prev)for(let n=0;n<6;n++){
              const next=(n+1)%6
              m.tri(prev[n],prev[next],strip[n]);m.tri(prev[next],strip[next],strip[n])
            }
            else for(let n=1;n<5;n++)m.tri(strip[0],strip[n+1],strip[n])
            prev=strip
          }
          const end=m.vertex(tip,id)
          for(let n=0;n<6;n++)m.tri(prev[n],prev[(n+1)%6],end)
        }
        blade(teeth);blade(bones)
      }
    }
  }
}

// Closed airfoil sections. Each leading edge is heavy and rounded and
// tapers to a thin trailing lip. The same sections define skeletal rays.
export function sail(kit,rows,map,bind,reverse=false,caudal=false){
  const section=profile(rows),lo=rows[0][0],hi=rows.at(-1)[0]
  const at=(t,u,r=0)=>{
    const v=lerp(lo,hi,t),[,front,back,width,offset=0]=section(v)
    return map(v,lerp(front,back,u),offset+r*width)
  }
  const weight=t=>bind(lerp(lo,hi,t))
  loft(kit.skin,caudal?51:28,18,(t,q)=>{
    const edge=.5+.5*Math.sin(q)
    const r=Math.cos(q)*(1.48-edge)
    return [at(t,edge,r),weight(t),[.43+.37*edge,0,-.11-.5*smooth(.84,.982,t)-.21*smooth(.83,1,edge)]]
  },!reverse)
  const lead=[]
  for(let i=0;i<=18;i++){
    const t=i/18
    lead.push([...at(t,.233),.018*(.24+.76*Math.sin(Math.PI*t)**.5)])
  }
  kit.bones.tube(lead,i=>weight(i/18),null,7)
  const rays=caudal?22:13
  for(let i=1;i<rays;i++){
    const t=i/rays,path=[],ids=[]
    for(let j=0;j<=4;j++){
      const u=j*.25,t0=lerp(caudal?.39:0,t,.71+.29*u)
      path.push([...at(t0,.22+.69*u),(.009-.005*u)*(.6+.4*Math.sin(Math.PI*t))])
      ids.push(weight(t0))
    }
    kit.bones.tube(path,i=>ids[i],null,5)
  }
}
function fins(l,kit){
  const {points:p,w:{girth:g,span:s,fin:f,crest:c,tailScale:t}}=l
  const root=p.caudal
  sail(kit,[[-.521,-.367,-.367,0],[-.442,-.244,-.333,.013],[-.326,-.128,-.27,.021],
    [-.212,-.026,-.221,.028],[-.093,.044,-.177,.041],[0,.106,-.19,.063],
    [.115,.055,-.226,.048],[.235,-.023,-.273,.039],[.402,-.113,-.34,.029],
    [.596,-.252,-.469,.02],[.716,-.371,-.529,.012],[.839,-.558,-.558,0]],
    (y,z,x)=>[x*t,root[1]+y*t,root[2]+z*t],()=>'caudal',true,true)
  const back=p.dorsal
  sail(kit,[[-.067,.233,-.317,.047],[.024,.26,-.332,.081],[.108,.201,-.26,.063],
    [.23,.13,-.198,.053],[.392,.043,-.202,.036],[.548,-.078,-.252,.023],
    [.657,-.208,-.289,.014],[.737,-.339,-.339,0]],
    (y,z,x)=>[x*Math.sqrt(g),back[1]+c*y,back[2]+z*s],
    y=>bridge('dorsal','dorsalTip',smooth(.24,.48,y)),true)
  // Small second dorsal and anal fin just ahead of the narrowing stalk.
  for(const k of [1,-1]){
    const height=k>0?.121:.091
    sail(kit,[[-.042,.085,-.18,.014],[.037,.094,-.158,.026],[.116,.014,-.111,.018],[.187,-.127,-.127,0]],
      (y,z,x)=>[x,p.body[1]+k*(g*height+y),s*(z-(k>0?.868:.975))],()=>'tail1',k===1)
  }
  for(const side of ['L','R']){
    const k=side==='L'?1:-1,base='pecFin'+side,tip='pecTip'+side,vent='ventFin'+side
    const a=p[base],b=p[vent]
    sail(kit,[[-.122,.213,-.269,.024,.016],[.012,.211,-.243,.068,0],[.174,.111,-.349,.056,-.045],
      [.392,-.043,-.524,.041,-.104],[.562,-.215,-.677,.033,-.169],[.76,-.491,-.759,.02,-.201],
      [.92,-.782,-.782,0,-.167]],(x,z,r)=>[a[0]+x*k*f,a[1]+r*f,a[2]+z*f],
      x=>bridge(base,tip,smooth(.241,.589,x)),k<0)
    sail(kit,[[-.067,.118,-.134,.011,0],[.036,.109,-.166,.032,-.044],
      [.138,.009,-.205,.023,-.094],[.253,-.233,-.233,0,-.112]],
      (x,z,r)=>[b[0]+k*x*f,b[1]+r*f,b[2]+z*f],()=>vent,k<0)
    rod(kit.bones,p.chest,a,.034,'chest')
    rod(kit.bones,p.tail0,b,.023,'tail0')
  }
  rod(kit.bones,p.body,back,.026,'body')
  rod(kit.bones,p.tail1,[0,p.body[1]+.14*g,-.868*s],.016,'tail1')
  rod(kit.bones,p.tail1,[0,p.body[1]-.12*g,-.975*s],.016,'tail1')
}
export function sculpt(l,kit){
  flank(l,kit)
  fins(l,kit)
}
