import { pelvis } from './fusion-cross.js'
import { feather } from './bird-mesh.js'
import { strut } from './quad-body.js'

const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const bind=(a,b,t)=>t<=0?a:t>=1?b:{[a]:1-t,[b]:t}
const umber=[.19,.056,.014],ochre=[.72,.29,.032],ivory=[.89,.69,.32]
const slate=[.029,.046,.075],ink=[.012,.009,.014],highlight=[.36,.27,.18]

function leg(l,{skin,paint,bones},side,seam){
  const {u,ground}=l.raptor,k=side==='L'?1:-1,up=!!seam
  const [a,b,c,d,t]=['hip','knee','ankle','toes','talon'].map(id=>id+side)
  const [A,B,C,D]=[a,b,c,d].map(id=>l.points[id])
  const pt=(p,x,y,z)=>[p[0]+k*x*u,p[1]+y*u,p[2]+z*u]
  const at=(x,y,z)=>[D[0]+k*x*u,ground+y*u,D[2]+z*u]
  // Each ring is continuous with the waist saddle. In a horizontal
  // torso the rounded femoral head reaches inside the host pelvis.
  let prev=seam
  const levels=[
    [.31,.089,.111,-.02],[.45,.092,.106,-.011],[.64,.086,.092,-.009],
    [.83,.077,.082,-.011],[1,.069,.075,.001],[1.15,.067,.079,-.003],
    [1.35,.061,.076,-.006],[1.58,.055,.064,-.006],[1.78,.038,.047,0],
    [1.92,.035,.045,-.002],[2,.035,.042,-.007],[2.18,.031,.036,0],
    [2.44,.025,.032,0],[2.66,.026,.027,0],[2.87,.033,.037,0],
    [3,.056,.054,.009]
  ]
  if(!up)levels.unshift([-.32,.022,.03,-.014],[-.24,.069,.089,-.017],
    [-.11,.094,.124,-.014],[.08,.105,.132,-.017],[.2,.099,.118,-.022])
  for(const [q,rx,rz,shift] of levels){
    const center=q<1?mix(A,B,q):q<2?mix(B,C,q-1):mix(C,D,q-2)
    const weight=q<.41?bind('body',a,(q+.14)/.53):q<1.33?bind(a,b,(q-.79)/.4):q<2.4?bind(b,c,(q-1.8)/.4):bind(c,d,(q-2.85)/.23)
    const row=[]
    for(let j=0;j<24;j++){
      const angle=Math.PI*(j/12+(k>0?-2/3:1/3))
      const scale=up||q>1.4?1:1.21
      const x=Math.cos(angle),z=Math.sin(angle)
      row.push(skin.vertex(pt(center,k*x*rx*scale,0,z*rz*scale+shift),weight,[.5,0,-.15+.19*z]))
    }
    if(!prev){
      const top=skin.vertex(pt(center,0,.014,0),'body',[.41,0,-.16])
      for(let j=0;j<24;j++)skin.tri(row[(j+1)%24],row[j],top)
    }else for(let j=0;j<24;j++){
      const n=(j+1)%24
      skin.tri(prev[j],prev[n],row[j]);skin.tri(prev[n],row[n],row[j])
    }
    prev=row
  }
  const center=skin.vertex(D,d,[.54,0,.14])
  for(let j=0;j<24;j++)skin.tri(prev[j],prev[(j+1)%24],center)
  strut(bones,l.points.body,A,.027*u,'body')
  strut(bones,A,B,.026*u,a)
  strut(bones,B,C,.018*u,b)
  strut(bones,pt(B,.021,0,0),pt(mix(B,C,.74),.019,0,0),.008*u,b)
  strut(bones,C,D,.015*u,c)
  bones.ball(pt(B,0,.003,.042),[.021*u,.024*u,.01*u],bind(a,b,.5))
  // Distinct overlapping feather tracts. The tips sweep back from the
  // knee and overlap the proximal end of the bare tarsometatarsus.
  const count=l.preview?7:12
  if(!up)for(let j=0;j<=count;j++){
    const angle=3.6*j/count-1.8,x=Math.cos(angle),z=Math.sin(angle)
    const root=pt(A,.088*x,.037,.098*z-.023)
    const tip=pt(mix(A,B,.51),.161*x,-.013,.169*z-.024)
    feather(paint,root,tip,.045*u,bind('body',a,.74),mix(slate,umber,.48+.28*Math.sin(j*1.8)),
      [k*x,0,z],null,.034*u)
  }
  for(let layer=0;layer<3;layer++){
    const q=[.29,.65,1.16][layer]
    const root=layer===2?mix(B,C,.16):mix(A,B,q)
    const end=layer===0?mix(A,B,.98):mix(B,C,layer===1?.46:.93)
    for(let j=0;j<count;j++){
      const ang=(j+.45*layer)*2*Math.PI/count,x=Math.cos(ang),z=Math.sin(ang)
      if(x<-.57&&up)continue
      const w=(layer===2?.057:.078)*(up?1:1.22)
      const r=pt(root,w*x,.017,w*z-.008)
      const tip=pt(end,w*1.41*x+.01,-.019-.017*Math.sin(j*4),w*1.38*z-.031)
      const wt=layer===0?a:layer===1?bind(a,b,.48):b
      const col=mix(slate,layer===2?ivory:umber,.08+.37*(.5+.5*Math.cos(j*2.165)))
      feather(paint,r,tip,.046*u,wt,col,[k*x,0,z],layer===2?umber:null,.024*u)
    }
  }
  // Ochre tarsal scutes, wide above the toe pads and along the hock.
  paint.tube([[0,.039],[.22,.036],[.54,.031],[.82,.036],[1,.044]].map(([f,r])=>[...mix(C,D,f),r*u]),
    i=>i===4?bind(c,d,.6):c,umber,13)
  const plates=l.preview?5:9
  for(let j=0;j<plates;j++){
    const f=(j+.6)/plates, r=(.035+.029*(f-.51)**2)*u
    const h=.41/plates
    const nodes=[-.95,-.45,.9,1].map((off,i)=>[...mix(C,D,f+h*off),r*[.9,1,1.04,.98][i]])
    paint.tube(nodes,c,i=>i===3?umber:mix(ochre,ivory,.09+.14*f),10)
  }
  paint.ball(at(.001,.051,.009),[.066*u,.051*u,.079*u],d,ochre,14)
  bones.ball(D,[.036*u,.025*u,.035*u],d)
  // Three long forward digits curl on the terminal hinge. The opposed
  // hallux stays on the foot, so the claw can close around an object.
  for(const j of [-1,0,1,2]){
    const back=j===2,dx=back?-.043:.115*j,dz=back?-.155:j===0?.211:.178
    const f=back?d:t
    const digit=(v,h)=>at(dx*v,h,dz*v)
    const rows=[[0,.052,.033],[.19,.041,.035],[.35,.033,.031],[.48,.032,.026],[.59,.031,.031],
      [.72,.028,.025],[.84,.029,.028],[.96,.037,.028],[1,.042,.022]]
    const weight=q=>back?d:bind(d,t,(q-.27)/.41)
    paint.tube(rows.map(([v,h,r])=>[...digit(v,h),r*u]),i=>weight(rows[i][0]),
      i=>mix(umber,ochre,[.8,.85,.71,.42,.95,.53,.85,.96,.51][i]),11)
    for(let n=0;n<3;n++){
      const v=n/3
      strut(bones,digit(v,n?.035:.052),digit(v+1/3,.036),.012*u,weight(v+.17))
    }
    const dir=Math.hypot(dx,dz)
    const hook=(v,h,r)=>[...digit(1+v/dir,h),r*u]
    const claw=[hook(-.024,.046,.019),hook(-.008,.057,.024),hook(.018,.068,.023),
      hook(.043,.07,.02),hook(.071,.059,.015),hook(.086,.041,.011),
      hook(.091,.019,.006),hook(.087,.001,0)]
    paint.tube(claw,f,i=>mix(ink,highlight,[.32,.23,.18,.29,.39,.58,.86,1][i]),12)
    bones.tube(claw.map(([x,y,z,r])=>[x,y,z,r*.59]),f,null,7)
    // A narrow keratin ridge follows the highest part of each curved claw.
    paint.tube(claw.slice(1,6).map(([x,y,z,r],i)=>[x,y+r*.99,z,[0,.0021,.0027,.0016,0][i]*u]),f,highlight,5)
  }
}

export function talonMesh(l,kit){
  const seam=l.beast?null:pelvis(l,kit)
  for(const side of ['L','R'])leg(l,kit,side,seam?.[side])
  if(!seam)return
  const {skin,bones,paint}=kit,{points:p,w}=l
  const line=[p.tail0,p.tail1,p.tail2,l.tailTip],s=Math.sqrt(w.girth)
  for(const m of [skin,bones])m.tube(line.map((q,i)=>[...q,[.072,.069,.044,.022][i]*s*(m===bones?.34:1)]),
    i=>['body','tail0','tail1','tail2'][i],[.55,0,-.12],13)
  const fan=!w.fin||w.fin==='plain'
  for(let i=-6;i<=6;i++){
    const a=i/6,span=fan?.61:.36
    const start=mix(p.tail0,p.tail1,.45)
    const tip=[a*span*.54,-(.106+.085*a*a)*s,p.tail1[2]-span*(1-.29*a*a)*w.tailScale]
    feather(paint,start,tip,.057*s,f=>f<.18?'tail0':f<.67?'tail1':'tail2',
      mix(slate,umber,.21+.27*Math.abs(a)),[0,1,0],ivory,.052*s)
  }
}
