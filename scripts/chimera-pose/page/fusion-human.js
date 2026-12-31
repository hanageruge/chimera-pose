// Original mantle, cuirass, jewellery and articulated portrait. The lower
// body shares the first 32 indices of the skin, including its joint weights.
const tau=2*Math.PI
const add=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z]
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const shade=(c,f)=>c.map(x=>Math.min(1,f*x))
const bind=(a,b,t)=>t<=0?a:t>=1?b:{[a]:1-t,[b]:t}
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const bell=x=>Math.exp(-x*x)
const gold=[.76,.375,.094], light=[1,.75,.32], brass=[.29,.097,.027]
const ink=[.015,.007,.02], skin=[.76,.407,.28], shadow=[.42,.149,.083]
const iron=[.025,.044,.071], steel=[.105,.17,.215]
function palette(l) {
  return l.w.enamel==='jade'
    ? {gem:[.062,.96,.82],enamel:[.018,.235,.269],hair:[.033,.064,.13],gloss:[.094,.318,.412]}
    : {gem:[.98,.085,.024],enamel:[.27,.029,.065],hair:[.043,.015,.056],gloss:[.236,.041,.097]}
}
function join(mesh,a,b) {
  for(let i=0;i<a.length;i++) {
    const j=(i+1)%a.length
    mesh.tri(a[i],b[i],a[j]);mesh.tri(a[j],b[i],b[j])
  }
}
function ring(mesh,rows,n,vertex) {
  let prev
  for(let j=0;j<rows;j++) {
    const row=Array.from({length:n},(_,i)=>vertex(j,i*tau/n))
    if(prev)join(mesh,prev,row)
    prev=row
  }
  return prev
}
function jewel(mesh,center,x,y,z,id,col) {
  const p=(dx,dy,dz)=>add(center,dx*x,dy*y,dz*z)
  const tip=mesh.vertex(p(-.1,.14,1),id,shade(col,1.6))
  const back=mesh.vertex(p(0,0,-.4),id,col)
  const g=[]
  for(let i=0;i<8;i++){
    const a=tau*i/8
    g.push(mesh.vertex(p(Math.cos(a),Math.sin(a),0),id,shade(col,i===2?1.8:i%2?.68:.35)))
  }
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    mesh.tri(tip,g[i],g[j]); mesh.tri(back,g[j],g[i])
  }
}
function trunk(l,kit,colors) {
  const {girth:g,span:s,clavicle=1,back=0,ribs=0}=l.w,{paint,bones}=kit
  // The breastplate, straps and inner lining use the same taper. Leave
  // the shared waist, throat and the start of the collar untouched.
  const width=y=>1+.68*(clavicle-1)*smooth(.366,.51,y)*smooth(.618,.55,y)
    +.014*ribs*smooth(.17,.38,y)*smooth(.592,.449,y)
  const pt=(x,y,z)=>[g*x*width(y),s*y,g*z], weight=y=>bind('body','chest',smooth(.19,.408,y))
  const waist=l.waist=[]
  // Base volumes also provide a continuous surface in the x-ray view.
  const base=[
    [0,.146,.109],[.027,.147,.11],[.073,.139,.101],[.139,.119,.089],
    [.186,.118,.088],[.247,.127,.093],[.293,.142,.097],[.344,.158,.113],
    [.414,.177,.135],[.48,.184,.113],[.526,.192,.096],[.554,.19,.084],
    [.584,.123,.072],[.602,.076,.064],[.618,.061,.056]
  ]
  ring(kit.skin,base.length,32,(j,a)=>{
    const [y,x,z]=base[j]
    const id=kit.skin.vertex(pt(x*Math.cos(a),y,z*Math.sin(a)),j?weight(y):'body',[.52,0,-.34])
    if(!j)waist.push(id)
    return id
  })
  // An overlapping articulated gorget sits over the top of the cuirass.
  const neck=[[.54,.075,-.008],[.586,.067,-.012],[.633,.055,-.008],[.685,.052,.004],[.738,.057,.018],[.754,.053,.018]]
  const neckBind=y=>bind('chest','neck',smooth(.566,.644,y))
  if(l.w.face==='human')for(const m of [kit.skin,paint]){
    m.tube(neck.map(([y,r,z])=>[...pt(0,y,z),g*r*(m===paint?1.012:.96)]),
      i=>neckBind(neck[i][0]),m===paint?i=>shade(skin,i<4?.87:.72):[.18,0,.3],20)
  }
  // Hand-shaped ridges run down the centre and flare over the upper ribs.
  const shell=[
    [-.015,.15,.114,0,brass],[.001,.16,.12,0,gold],[.015,.161,.121,0,light],
    [.022,.159,.12,0,brass],[.055,.15,.115,0,iron],[.073,.148,.112,0,gold],
    [.083,.148,.112,0,light],[.094,.142,.109,0,iron],[.153,.126,.097,0,steel],
    [.184,.128,.096,0,iron],[.225,.133,.101,.018,iron],[.274,.147,.112,.026,steel],
    [.323,.165,.124,.039,iron],[.367,.179,.139,.041,colors.enamel],[.425,.188,.155,.025,colors.enamel],
    [.474,.192,.135,.018,colors.enamel],[.523,.197,.115,.016,iron],
    [.554,.19,.098,.024,steel],[.584,.146,.088,.024,iron],
    [.603,.091,.076,0,brass],[.612,.092,.077,0,gold],[.621,.09,.075,0,light],
    [.634,.075,.065,0,iron],[.641,.075,.064,0,gold],[.644,.051,.048,0,brass]
  ]
  const on=([y,x,z,d],a,gap=0)=>{
    const sin=Math.sin(a),cos=Math.cos(a),front=Math.max(0,sin)
    const ridge=(.014*bell(cos/.105)+.014*bell((Math.abs(cos)-.44)/.28))*front*d/.04
    return pt((x+gap)*cos,y-d*front**4,(z+gap)*sin+ridge-.009*smooth(.5,.6,y))
  }
  ring(paint,shell.length,48,(j,a)=>{
    const row=shell[j], [y,,,,color]=row
    return paint.vertex(on(row,a),weight(y),shade(color,.72+.22*Math.abs(Math.cos(4*a))+.2*Math.sin(a)))
  })
  for(const j of [10,11,12,13,15,16,18]){
    const row=shell[j]
    const path=[]
    for(let i=0;i<=36;i++){
      const a=tau*i/36
      path.push([...on(row,a,.002),g*(j===13||j===16?.0063:.0037)])
    }
    paint.tube(path,weight(row[0]),j===13||j===16?gold:brass,6)
  }
  for(const k of [-1,1]){
    // Gilt piping follows the same row samples and weights as the breastplate.
    for(const [offset,color] of [[.083,gold],[.19,brass]]){
      const path=shell.slice(4,19).map((row,i)=>{
        const angle=Math.PI/2+k*(offset+.47*Math.sin(i*.42)**2)
        return [...on(row,angle,.005),g*(i<8?.0046:.0065)]
      })
      paint.tube(path,i=>weight(shell[4+i][0]),color,6)
    }
    const trim=[[.0,.372,.174],[.056,.408,.172],[.108,.472,.138],[.145,.526,.09],[.181,.561,.062]]
    paint.tube(trim.map(([x,y,z],i)=>[...pt(k*x,y,z),[.007,.013,.015,.011,.004][i]*g]),'chest',gold,8)
  }
  for(const [y,z,w,id] of [[.042,.122,.038,'body'],[.416,.176,.033,'chest'],[.558,.11,.019,'chest']]){
    paint.ball(pt(0,y,z-.013),[w*.64*g,w*s,.017*g],id,brass,10,5)
    jewel(paint,pt(0,y,z),w*1.37*g,w*1.85*s,w*.47*g,id,gold)
    jewel(paint,pt(0,y,z+w*.21),w*g,w*1.43*s,w*.53*g,id,colors.gem)
  }
  // Sternum, vertebral bodies, shoulder girdle and open costal arches.
  // Subdivide the eight lower bodies in place, keeping the thoracic
  // and cervical landmarks (and therefore the head mount) fixed.
  for(let j=0;j<17+back;j++){
    const low=j<8+back, pitch=low?8/(8+back):1
    const y=.019+.042*(low?(j+.5)*pitch-.5:j-back), r=y<.55?.031:.018, z=-.046*Math.sin(5*y)+.013*y
    const id=y<.57?weight(y):neckBind(y)
    bones.tube([[...pt(0,y-.021*pitch,z),r*g],[...pt(0,y-.012*pitch,z),r*g],
      [...pt(0,y,z),r*g*.81],[...pt(0,y+.017*pitch,z),r*g],[...pt(0,y+.021*pitch,z),r*g*.81]],id,null,8)
    bones.tube([[...pt(0,y,z-r*.4),r*.59*g],[...pt(0,y,z-r*1.22),r*.45*g],
      [...pt(0,y-.014*pitch,z-r*2),r*.14*g]],id,null,6)
    for(const k of [-1,1])bones.tube([[...pt(0,y,z),r*.32*g],[...pt(k*r*1.67,y+.006*pitch,z-r*.69),r*.23*g]],id,null,6)
  }
  const pairs=10+ribs, ribWidth=.0072*g*9/(pairs-1)
  for(let i=0;i<pairs;i++){
    const row=i*9/(pairs-1), y=.525-row*.026, r=.151-.041*((row-4)/6)**2
    for(const k of [-1,1]){
      const arc=[]
      for(let j=0;j<=10;j++){
        const a=Math.PI*j/10
        arc.push([...pt(k*r*Math.sin(a),y-.033*j/10,-.078*Math.cos(a)),ribWidth])
      }
      bones.tube(arc,weight(y),null,6)
    }
  }
  bones.tube([[...pt(0,.306,.08),.01],[...pt(0,.47,.084),.018],[...pt(0,.54,.066),.025]],'chest',null,7)
}

export function arm(l,{paint,bones,skin:veil},side,colors){
  const p=l.points,k=side==='L'?1:-1
  const {girth:g,reach:r}=l.w, size=Math.sqrt(g*r)
  const a='shoulder'+side,b='elbow'+side,c='wrist'+side,d='fingers'+side
  const A=p[a],B=p[b],C=p[c],D=p[d]
  const line=(m,start,end,rows,id,color,n=12)=>{
    m.tube(rows.map(([t,w,h=w])=>[...mix(start,end,t),w*size,h*size]),id,color,n)
  }
  const top=[[0,.058],[.14,.061],[.38,.05],[.59,.049],[.81,.038],[1,.036]]
  const low=[[0,.035],[.17,.046],[.29,.045],[.49,.038],[.84,.026],[1,.024]]
  const upper=i=>bind(a,b,smooth(.8,1.17,top[i][0]))
  const lower=i=>bind(a,b,smooth(-.18,.17,low[i][0]))
  for(const m of [paint,veil]){
    const shell=m===veil?([t,w])=>[t,.97*w]:row=>row
    const dye=m===veil?[.2,0,.1]:skin
    line(m,A,B,top.map(shell),upper,dye,14)
    line(m,B,C,low.map(shell),lower,dye,14)
  }
  paint.ball(B,[.036*size,.036*size,.036*size],bind(a,b,.5),skin)
  // A layered, scalloped spaulder; the lowest plate follows the humerus.
  paint.ball(A,[.087*size,.077*size,.086*size],a,iron,18,10)
  for(let i=0;i<3;i++){
    const t=.25-i*.131,w=.076+i*.007
    line(paint,A,B,[[t-.19,w*.75],[t-.112,w],[t,w*1.1],[t+.022,w*1.11],[t+.036,w]],
      a,j=>[iron,colors.enamel,steel,gold,brass][j],16)
  }
  // Flared upward tips and raised central stone.
  for(let j=0;j<3;j++){
    const tip=add(A,k*(.106-.014*j)*size,(.116-.014*j)*size,(.026-.049*j)*size)
    const start=add(A,.034*k*size,.03*size,(.022-.042*j)*size)
    line(paint,start,tip,[[0,.03],[.34,.025],[.85,.008],[1,0]],a,i=>[iron,brass,gold,light][i],8)
  }
  const badge=add(A,0,.005*size,.099*size)
  jewel(paint,badge,.029*size,.041*size,.012*size,a,gold)
  jewel(paint,add(badge,0,0,.007*size),.018*size,.029*size,.012*size,a,colors.gem)
  line(paint,A,B,[[.38,.051],[.39,.057],[.42,.057],[.45,.053],[.46,.049]],a,
    i=>[brass,gold,light,gold,brass][i])
  line(paint,B,C,[[.035,.033],[.096,.057],[.12,.059],[.16,.058],[.27,.053],[.5,.045],
    [.76,.035],[.81,.036],[.89,.033],[.93,.027]],b,
    i=>[iron,gold,light,brass,colors.enamel,steel,iron,gold,light,brass][i],14)
  const rib=[[.18,.055],[.42,.048],[.73,.035],[.9,.03]]
  paint.tube(rib.map(([t,h],i)=>[...add(mix(B,C,t),0,0,h*size*.91),[.004,.01,.008,.004][i]*size]),
    b,gold,7)
  line(paint,B,C,[[.92,.025],[.945,.029],[.98,.029],[1,.024]],b,i=>i===1?colors.gem:gold)
  const clavicle=l.w.clavicle??1
  if(clavicle!==1){
    // A flexible seat overlaps both the upper chest and shoulder cap
    // throughout an arm raise. The auxiliary arm already owns its seat.
    const seat=[k*.104*g,A[1]-.012,-.006*g]
    for(const m of [paint,veil])m.tube([0,.39,.78,1].map((t,i)=>
      [...mix(seat,A,t),size*[.054,.059,.055,.049][i]]),
      i=>bind('chest',a,[0,0,.19,.53][i]),m===paint?iron:[.23,0,-.14],14)
  }
  bones.tube([[k*.008,A[1],.05,.013],[k*.124*g*clavicle,A[1]+.016,.037,.01],[...A,.017]],'chest',null,8)
  bones.tube([[k*.108*g*clavicle,A[1]-.127,-.063,.005],
    [k*.12*g*clavicle,A[1]-.042,-.063,.044,.011],[k*.15*g*clavicle,A[1],-.031,.036,.014]],'chest',null,8)
  line(bones,A,B,[[0,.024],[.14,.015],[.79,.012],[.96,.022],[1,.015]],a,null,8)
  for(const sign of [-1,1])line(bones,add(B,sign*.01*size,0,0),add(C,sign*.009*size,0,0),
    [[0,.011],[.32,.008],[.81,.006],[1,.009]],b,null,7)
  const hand=(x,y,z)=>add(C,k*(.94*x+.325*y-.103*z)*size,(.342*x-.895*y+.285*z)*size,(.303*y+.951*z)*size)
  const f=(x,y,z)=>add(D,k*(.94*x+.325*y-.103*z)*size,(.342*x-.895*y+.285*z)*size,(.303*y+.951*z)*size)
  paint.ball(C,[.026*size,.025*size,.025*size],bind(b,c,.5),skin)
  line(paint,C,D,[[-.05,.019,.014],[.24,.032,.018],[.63,.042,.016],[.91,.043,.014],[1.06,.035,.011]],
    i=>i===4?bind(c,d,.38):c,skin)
  line(veil,C,D,[[-.01,.017,.012],[.24,.028,.014],[.63,.037,.013],[.98,.033,.009]],c,[.14,0,.24])
  line(bones,C,D,[[0,.014],[.26,.018],[.38,.013]],c,null,8)
  for(let i=0;i<4;i++){
    const x=.03-.019*i, len=[.079,.089,.083,.066][i], curl=[.016,.019,.024,.028][i]
    const path=[[0,.01],[.42,.009],[.7,.008],[.94,.006],[1,0]].map(([u,w])=>
      [...f(x*(1+.42*u),len*u,curl*u*u),w*size])
    paint.tube(path,j=>j?d:bind(c,d,.58),skin,8)
    veil.tube(path.map(([x,y,z,r])=>[x,y,z,.77*r]),j=>j?d:bind(c,d,.58),[.18,0,.12],6)
    bones.tube(path.map(([x,y,z,r])=>[x,y,z,.47*r]),d,null,6)
    bones.tube([[...hand(x*.4,.022,0),.005*size],[...f(x,0,0),.004*size]],c,null,6)
  }
  const thumb=[[.017,.027,.004,.013],[.035,.048,.014,.016],[.051,.066,.022,.012],
    [.061,.094,.033,.009],[.061,.1,.034,0]].map(([x,y,z,w])=>[...hand(x,y,z),w*size])
  paint.tube(thumb,c,skin,9)
  veil.tube(thumb.map(([x,y,z,r])=>[x,y,z,r*.82]),c,[.18,0,.12],6)
  bones.tube(thumb.map(([x,y,z,r])=>[x,y,z,r*.48]),c,null,6)
}

function portrait(l,kit,dye){
  const {paint,bones,eyes}=kit,{headScale:h}=l.w, at=(x,y,z)=>add(l.points.head,x*h,y*h,z*h)
  const H='head',J='jaw'
  const ball=(m,p,r,color,id=H,n=12)=>m.ball(at(...p),r.map(v=>h*v),id,color,n,8)
  const line=(m,rows,color,id=H,n=9)=>m.tube(rows.map(([x,y,z,r,b=r])=>[...at(x,y,z),h*r,h*b]),id,color,n)
  const profile=[
    [-.046,.009,.089,.072],[-.04,.027,.099,.031],[-.028,.047,.103,-.011],[-.01,.063,.106,-.04],
    [.011,.073,.107,-.061],[.036,.084,.108,-.088],[.059,.092,.106,-.098],
    [.08,.094,.102,-.106],[.102,.097,.107,-.11],[.128,.098,.108,-.108],
    [.161,.094,.098,-.094],[.191,.078,.078,-.076],[.211,.053,.055,-.05],[.222,.008,.008,-.012]
  ]
  function section(y) {
    y=Math.min(profile.at(-1)[0],Math.max(profile[0][0],y))
    const i=Math.max(1,profile.findIndex(p=>p[0]>=y)),a=profile[i-1],b=profile[i]
    return mix(a,b,(y-a[0])/(b[0]-a[0]))
  }
  // The nasal bridge, cheekbones, jawline, chin and orbits share one loft.
  const face=(x,y)=>{
    const [,r,front,back]=section(y),a=Math.abs(x)
    const curve=Math.sqrt(Math.max(0,1-(x/r)**2))
    const bridge=.025*bell(x/.012)*bell((y-.05)/.037)
    const nose=.009*bell(x/.016)*bell((y-.034)/.01)
    const cheeks=.007*bell((a-.053)/.031)*bell((y-.049)/.02)
    const eyes=.004*bell((a-.04)/.024)*bell((y-.082)/.014)
    const mouth=.006*bell(x/.028)*bell(y/.008)
    return (front+back)/2+curve*(.5*(front-back)+bridge+nose+cheeks-eyes-mouth)
  }
  const headBind=y=>bind(H,J,smooth(.01,-.01,y))
  const surface=(j,a)=> {
    const y=profile[0][0]+(.222-profile[0][0])*j/44
    const [,r,front,back]=section(y),x=r*Math.cos(a),v=Math.sin(a)
    const z=v>0?face(x,y):(front+back)/2+v*(front-back)/2
    const blush=bell((Math.abs(x)-.051)/.022)*bell((y-.04)/.022)*Math.max(0,v)
    return paint.vertex(at(x,y,z),headBind(y),mix(skin,[.82,.232,.189],.57*blush))
  }
  // The translucent anatomical view omits jewellery and hair. Keep a
  // lighter inner envelope around the skull instead of exposing bare bone.
  ring(kit.skin,23,26,(j,a)=>{
    const y=-.046+.268*j/22
    const [,r,front,back]=section(y),x=r*Math.cos(a),v=Math.sin(a),mid=(front+back)/2
    const z=v>0?face(x,y):mid+v*(front-back)/2
    return kit.skin.vertex(at(.929*x,y,mid+.911*(z-mid)),headBind(y),[.14,0,.1])
  })
  const first=paint.P.length/3
  ring(paint,45,52,surface)
  const chin=paint.vertex(at(0,-.0465,.08),J,skin)
  for(let i=0;i<52;i++)paint.tri(chin,first+i,first+(i+1)%52)
  ball(bones,[0,.127,-.005],[.087,.088,.096],null,H,15)
  ball(bones,[0,.054,.045],[.066,.045,.052],null)
  ball(bones,[0,.035,.093],[.01,.036,.009],null)
  line(bones,[[0,.103,-.026,.051],[0,.034,-.009,.037],[0,.011,-.004,.027]],null)
  // The dark opening stretches between the lip rims. At each commissure
  // both margins have the same joint weights and move together.
  const lipWeight=(u,v)=>bind(H,J,.5+(v-.5)*(1-u*u))
  const lipPoint=(u,v,depth)=>{
    const x=.027*u, y=.002+(1-u*u)*(.001-.004*v)
    return at(x,y,face(x,y)+depth)
  }
  let last
  const topLip=[],lowerLip=[]
  for(let i=0;i<=24;i++){
    const u=(i-12)/12*.997, end=1-u*u, x=u*.027
    const top=.002+end*(.004+.002*bell((Math.abs(u)-.3)/.24)),bot=.002-.005*end
    topLip.push([...at(x,top,face(x,top)+.004),h*(.00061+.0024*end)])
    lowerLip.push([...at(x,bot,face(x,bot)+.004),h*(.0005+.0037*end)])
    const next=[0,.16,.68,1].map((v,j)=>paint.vertex(lipPoint(u,v,.0043),lipWeight(u,v),
      j===1&&Math.abs(u)<.72?[.205,.101,.103]:[.042,.004,.011]))
    if(last)for(let j=0;j<3;j++){
      paint.tri(last[j],last[j+1],next[j]);paint.tri(next[j],last[j+1],next[j+1])
    }
    last=next
  }
  paint.tube(topLip,i=>lipWeight((i-12)/12,0),[.41,.047,.065],8)
  paint.tube(lowerLip,i=>lipWeight((i-12)/12,1),[.66,.109,.119],8)
  for(const k of [-1,1]){
    const side=rows=>rows.map(([x,...rest])=>[k*x,...rest])
    line(bones,side([[.066,.047,.016,.012],[.059,-.018,.037,.013],[.032,-.03,.071,.012],[0,-.028,.086,.012]]),null,J)
    line(bones,side([[.016,.056,.087,.01],[.043,.044,.085,.01],[.074,.055,.055,.011],
      [.064,.099,.067,.009],[.034,.11,.083,.01],[.015,.095,.09,.009]]),null)
    const marker=(rows,color,id=H)=>line(paint,rows.map(([x,y,r,z=.003])=>[k*x,y,face(x,y)+z,r]),color,id,7)
    // Sloped almond-shaped whites with a raised cornea. Iris coordinates
    // follow the shared eye shader; both eyes retain the same vertex count.
    const rim=(u,v)=>{
      const x=.038+.023*u,y=.077+.005*u+v*(1-u*u)*.011
      return [k*x,y,face(x,y)+.002+.006*(1-u*u)*(1-v*v)]
    }
    for(let i=0;i<8;i++){
      const v0=-1+i/4,v1=v0+.25
      const strip=[]
      for(let j=0;j<=16;j++){
        const u=(j-8)/8*.999
        strip.push(...[v0,v1].map(v=>paint.vertex(at(...rim(u,v)),H,mix([.94,.85,.75],[.54,.348,.266],v*v*.5))))
        if(j){
          const a=strip[j*2-2],b=strip[j*2-1],c=strip[j*2],d=strip[j*2+1]
          if(k>0){paint.tri(a,c,b);paint.tri(c,d,b)}
          else {paint.tri(a,b,c);paint.tri(c,b,d)}
        }
      }
    }
    const iris=(u,v)=>{
      const [x,y,z]=rim(.415*u-.07,.815*v)
      return at(x,y,z+.001+.0016*(1-u*u-v*v))
    }
    kit.eyeList.push({at:iris(0,0),look:[.17*k,0,.985],r:.014*h})
    let old
    const middle=eyes.vertex(iris(0,0),H,[0,0,1,1.08])
    for(let i=1;i<=5;i++){
      const row=[]
      for(let j=0;j<22;j++){
        const u=Math.cos(j*tau/22)*i/5,v=Math.sin(j*tau/22)*i/5
        row.push(eyes.vertex(iris(k*u,v),H,[.77*u,.77*v,1,1.08]))
      }
      if(old)join(eyes,old,row)
      else for(let j=0;j<22;j++)eyes.tri(middle,row[j],row[(j+1)%22])
      old=row
    }
    const top=[], bottom=[]
    for(let i=0;i<=12;i++){
      const u=i/6-1
      top.push([...rim(u,1),.0018+.0013*u])
      bottom.push([...rim(u,-1),.00075+.00051*u])
    }
    top.push([.069*k,.089,face(.069,.089)+.003,0])
    line(paint,top,ink,H,7)
    line(paint,bottom,shadow,H,6)
    marker([[.014,.096,.0005],[.021,.099,.0034],[.046,.108,.004],[.058,.109,.0031],[.072,.101,.0004]],ink)
    marker([[.004,.03,.0005],[.009,.029,.0017],[.014,.032,.0006]],shadow)
    // Pointed ears and joint-mounted drop ornaments.
    line(paint,side([[.081,.044,-.003,.015],[.094,.055,0,.018],[.111,.071,-.009,.014],
      [.126,.095,-.031,.01],[.141,.123,-.053,0]]),skin)
    line(paint,side([[.096,.057,.014,.006],[.115,.076,-.002,.005],[.133,.108,-.037,0]]),shadow)
    ball(paint,[.101*k,.043,.012],[.009,.011,.009],gold)
    line(paint,side([[.101,.044,.012,.0025],[.11,.016,.024,.002]]),light)
    jewel(paint,at(.11*k,0,.024),.009*h,.02*h,.01*h,H,dye.gem)
  }
  coiffure(l,paint,dye,at,line)
}

function coiffure(l,m,dye,at,line) {
  const h=l.w.headScale, head='head'
  const {hair,gloss,gem}=dye
  // A swept hairline and ridged cap. Each lock and its matching highlight
  // shares the head frame even after the head has been exchanged.
  ring(m,21,56,(i,a)=>{
    const b=i/20, front=Math.sin(a), q=.5+.5*front
    const u=(1.75-.56*smooth(.25,.79,q)+.73*(1-q))*(1-.986*b)
    const ridge=.004*Math.cos(a*12+b*2)
    const p=at((.118+ridge)*Math.cos(a)*Math.sin(u),.109+.137*Math.cos(u),
      (.135+ridge)*front*Math.sin(u)-.009)
    return m.vertex(p,head,mix(hair,gloss,.2+.2*Math.sin(a*14+b*3)))
  })
  const shorter=l.standalone||l.w.wings!=='none'
  for(const k of [-1,1]){
    const side=rows=>rows.map(([x,...rest])=>[k*x,...rest])
    for(let j=0;j<6;j++){
      const t=j/5,y=shorter?-.12-.07*t:-.27-.16*t
      const path=side([
        [.043*t,.211,-.053,.024],[.047+.043*t,.148,-.069,.041],
        [.053+.043*t,.084,-.106+.038*t,.047],[.049+.055*t,.019,-.131+.035*t,.046],
        [.041+.08*t,-.084,-.151+.035*t,.038],
        [.029+.097*t,y*.73,-.185+.021*t,.031],
        [.04+.09*t,y*.92,-.227+.028*t,.018],
        [.061+.09*t,y,-.222+.031*t,0]
      ])
      line(m,path,mix(hair,gloss,.042+.072*(j%3)),head,9)
    }
    const curl=side([[.016,.215,.043,.025],[.073,.163,.085,.024],[.09,.107,.06,.019],
      [.094,.057,.046,.018],[.087,.012,.058,.014],[.078,-.032,.082,.013],
      [.09,-.072,.092,.009],[.105,-.096,.079,.005],[.103,-.112,.065,0]])
    line(m,curl,mix(hair,gloss,.32),head,12)
    line(m,curl.map(([x,y,z,r])=>[x,y,z+r*.94,r*.109]),gloss,head,6)
    for(let i=0;i<3;i++){
      const t=i*.012
      line(m,side([[.003,.18+t,.092,.016],[.036,.166+t,.111,.019],
        [.073,.138+t,.092,.021],[.095,.109+t,.048,.022],[.113,.073+t,.016,.012],
        [.129,.034+t,-.043,0]]),mix(hair,gloss,.14+.18*i),head,10)
    }
    // Gold brow band with a layered pair of swept crests at the temples.
    line(m,side([[0,.132,.117,.004],[.048,.151,.134,.008],[.085,.145,.11,.009],
      [.111,.124,.053,.008],[.12,.108,-.006,.005]]),gold,head)
    for(let i=0;i<3;i++){
      const j=i*.023
      line(m,side([[.093,.121,.084,.011],[.114,.15-j*.45,.045,.017],
        [.132+j,.178-j,.008,.012],[.143+j,.217-j*1.5,-.036-j,.002]]),
        n=>[brass,gold,light,gold][n],head,7)
    }
  }
  jewel(m,at(0,.153,.12),.034*h,.056*h,.018*h,head,gold)
  jewel(m,at(0,.152,.13),.021*h,.036*h,.013*h,head,gem)
}

// A standalone portrait reuses the same jaw, eyes and crown in the
// two-bone donor frame. Its shorter hair clears the branching necks.
export function portraitHead(l,kit) {
  portrait({...l,standalone:true},kit,palette(l))
}

export function sculpt(l,kit) {
  const colors=palette(l)
  trunk(l,kit,colors)
  arm(l,kit,'L',colors)
  arm(l,kit,'R',colors)
  if(l.w.face==='human'){
    portrait(l,kit,colors)
    kit.primaryEyeVertices=kit.eyes.P.length/3
  }
}
