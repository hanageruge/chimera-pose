// Connect a 24-point opening at each hip to a shaped thigh, knee, calf
// and heel. A separate metatarsal joint carries the five rounded toes.
import * as T from 'three'
import { pelvis } from './fusion-cross.js'
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const bind=(a,b,t)=>t<=0?a:t>=1?b:{[a]:1-t,[b]:t}
const shade=(s,d)=>s.map(v=>v*d)
const gold=[.62,.297,.076],iron=[.028,.046,.077],hide=[.69,.34,.212]
const coat=[.46,0,-.07]
function stitch(m,a,b){
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length
    m.tri(a[i],a[j],b[i]);m.tri(a[j],b[j],b[i])
  }
}
export function humanLegMesh(l,kit){
  const {points:p,w,humanLeg:{unit:u,ground:y}}=l
  const up=w.frame==='human',seam=up?pelvis(l,kit):null
  const {bones,skin,paint}=kit
  const dye=w.enamel==='jade'?[.026,.145,.164]:[.19,.027,.05]
  const bodySuit=up?mix(iron,dye,.23):null
  for(const s of ['L','R']){
    const a='hip'+s,b='knee'+s,c='ankle'+s,d='toes'+s,side=s==='L'?1:-1
    const A=p[a],B=p[b],C=p[c],D=p[d],stride=up?1:1.16
    const point=(pt,x=0,h=0,z=0)=>[pt[0]+side*x*u,pt[1]+h*u,pt[2]+z*u]
    const levels=[
      // fraction of femur / shin, transverse width, sagittal depth, sagittal offset
      [.22,.089,.103,-.006],[.32,.085,.093,.002],[.45,.078,.085,.007],
      [.63,.068,.073,.009],[.79,.057,.066,.007],[.91,.051,.056,.003],
      [.98,.049,.055,.004],[1.037,.048,.051,.003],[1.13,.048,.054,-.005],
      [1.25,.054,.065,-.015],[1.37,.053,.064,-.017],[1.51,.047,.056,-.014],
      [1.66,.038,.045,-.009],[1.82,.029,.034,-.005],[1.92,.031,.035,-.005],
      [2,.034,.04,-.002],[2.08,.031,.037,-.007]]
    if(!up)levels.unshift([-.17,.071,.084,-.012],[0,.107,.118,-.021],[.12,.103,.111,-.012])
    const rows=levels.map(([t,x,z,dz])=>{
      const center=t<=1?mix(A,B,t):mix(B,C,t-1)
      const bone=t<.34?bind('body',a,(t+.145)/.47):t<1.2?bind(a,b,(t-.86)/.28):bind(b,c,(t-1.87)/.2)
      return {t,center:point(center,0,0,dz),x:x*u*stride,z:z*u*stride,bone}
    })
    function draw(m,scale,opening){
      let last=opening
      const turn=side===1?-2*Math.PI/3:Math.PI/3
      for(const [i,r] of rows.entries()){
        const loop=[]
        for(let k=0;k<24;k++){
          const angle=turn+k*Math.PI/12
          const x=Math.cos(angle),z=Math.sin(angle),v=r.center
          const muscle=1+.034*Math.cos(angle*3+.7)*Math.sin(r.t*Math.PI)
          loop.push(m.vertex([v[0]+scale*x*r.x*muscle,v[1],v[2]+scale*z*r.z*muscle],r.bone,
            m===skin?coat:shade(bodySuit,1+.19*z+.15*x*side)))
        }
        if(last)stitch(m,last,loop)
        else{
          const center=m.vertex([r.center[0],r.center[1]+(up?.102:.004)*u,r.center[2]],up?'body':r.bone,m===skin?coat:bodySuit)
          for(let j=0;j<24;j++)m.tri(loop[(j+1)%24],loop[j],center)
        }
        last=loop
      }
      const end=m.vertex(rows.at(-1).center,c,m===skin?coat:bodySuit)
      for(let i=0;i<24;i++)m.tri(last[i],last[(i+1)%24],end)
    }
    draw(skin,1,seam?.[s])
    if(up) {
      // Trousers run under the hip belt. Bridge the waist in the paint layer too.
      const opening=seam[s].map(j=>paint.vertex(skin.P.slice(3*j,3*j+3).map((v,k)=>k===1?v:v*1.025),'body',bodySuit))
      draw(paint,1.025,opening)
      if(side===1)paint.tube([[-.012,.156,.116],[-.043,.173,.127],[-.074,.188,.133],[-.103,.199,.133],
        [-.151,.205,.124],[-.163,.207,.124],[-.17,.208,.123]].map(([h,x,z])=>[0,h*w.girth,-.006*w.girth,x*w.girth,z*w.girth]),
        'body',i=>[gold,iron,dye,dye,iron,gold,iron][i],28)
      const band=(pt,h,rx,rz,binder,col)=>paint.tube([[-h,.985],[-.8*h,1],[.72*h,1],[h,.96]].map(([dy,f])=>[...point(pt,0,dy),rx*u*f,rz*u*f]),binder,i=>i===0||i===3?gold:col,18)
      band(rows[3].center,.018,.074,.079,a,iron)
      band(rows[9].center,.021,.058,.072,b,dye)
      band(rows[14].center,.022,.036,.041,b,iron)
      const cap=point(B,0,0,.046)
      paint.ball(cap,[.044*u,.049*u,.022*u],bind(a,b,.5),gold,14)
      paint.ball(point(cap,0,0,.006),[.04*u,.043*u,.021*u],bind(a,b,.5),iron,14)
      paint.ball(point(cap,0,.002,.023),[.015*u,.02*u,.008*u],bind(a,b,.5),dye,10)
    }
    // Femur, patella and both lower-leg bones follow the same moving hinges.
    bones.ball(A,[.031,.03,.03].map(x=>x*u),a)
    bones.tube([[...A,.026*u],[...point(mix(A,B,.09),.023),.026*u],[...point(mix(A,B,.46),.009),.014*u],
      [...mix(A,B,.88),.019*u],[...B,.033*u]],a,null,10)
    bones.ball(point(B,0,.004,.041),[.018*u,.022*u,.01*u],bind(a,b,.5))
    for(const k of [-1,1]){
      const r=k>0?.006:.014
      bones.tube([[...point(B,.016*k,-.008),r*1.39*u],[...point(mix(B,C,.15),.013*k),r*u],
        [...point(mix(B,C,.79),.013*k),r*.72*u],[...point(C,.017*k),r*1.22*u]],b,null,8)
    }
    // Distinct Achilles, heel, instep, ball of the foot and tapered toes.
    const foot=(z,h,x=0)=>[C[0]+side*(x+.096*z)*u,y+h*u,C[2]+z*u]
    const outline=[[-.064,.039,0,0],[-.055,.041,.024,.025],[-.032,.05,.034,.048],
      [.001,.047,.036,.047],[.027,.047,.035,.044],[.058,.043,.034,.032],
      [.094,.035,.043,.029],[.126,.032,.049,.032],[.147,.028,.048,.028],[.161,.026,.037,.022],[.17,.027,0,0]]
    for(const m of up?[skin,paint]:[skin]){
      const f=m===paint?1.019:1
      m.tube(outline.map(([z,h,rx,ry])=>[...foot(z,h),rx*u*f,ry*u*f]),i=>bind(c,d,i<7?0:(i-7)*.18),m===paint?hide:coat,18)
    }
    bones.ball(foot(-.019,.042),[.023*u,.025*u,.036*u],c)
    for(let i=0;i<5;i++){
      const x=[-.033,-.01,.009,.026,.041][i],r=[.013,.0105,.0093,.0083,.0076][i],end=[.197,.2,.194,.185,.174][i]
      const path=[[.129,.025,.76],[.149,.021,1],[end-.012,.02,.98],[end-.004,.019,.72],[end,.019,0]]
      for(const m of up?[paint,skin,bones]:[skin,bones]){
        const size=r*u*(m===bones?.47:m===paint?1.03:1)
        m.tube(path.map(([z,h,f])=>[...foot(z,h,x*(.88+.12*(z-.129)/.06)),size*f]),j=>j<1?c:d,m===paint?hide:coat,9)
      }
      bones.tube([[...foot(.008,.055,x*.31),.007*u],[...foot(.079,.044,x*.69),.004*u],[...foot(.135,.024,x),.006*u]],c,null,6)
    }
  }
  if(up&&l.tailTip){
    const chain=[p.tail0,p.tail1,p.tail2,l.tailTip]
    const curve=new T.CatmullRomCurve3(chain.map(x=>new T.Vector3(...x)))
    const line=curve.getPoints(18),joints=['body','tail0','tail1','tail2']
    for(const m of [skin,bones])m.tube(line.map((pt,i)=>[...pt.toArray(),(.063-.046*i/18)*u*(m===bones?.38:1)]),
      i=>{const x=Math.min(2.999,i/6+.48),j=Math.floor(x);return bind(joints[j],joints[j+1],x-j)},coat,14)
  }
}
