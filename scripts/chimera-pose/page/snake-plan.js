// Two chains meet at the grounded bend. The head can strike without
// moving the coil and the tail can unwind without moving the hood.
export function plan(w) {
  const {span=1,girth=1,headScale=1,tailScale=1,hood=1,fang=1}=w
  const r=.132*girth, level=.904*r+.0015, bend=.296*girth
  const points={body:[0,level,0]}, names={body:'全身',neck:'首',head:'頭',jaw:'下あご'}
  const words={
    cobraLift:['前後に曲げる','反らす','前に曲げる'],
    cobraYaw:['横を向く','右へ','左へ'], cobraLean:['横に倒す','右へ','左へ'],
    coil:['とぐろを調整する','巻く','ほどく'],
    muzzle:['頭を上下に動かす','上へ','下へ']
  }
  const moves={
    body:[['bodyPitch','x',-38,38],['bodyYaw','y',-180,180],['bodyRoll','z',-38,38]],
    head:[['muzzle','x',-49,39],['cobraYaw','y',-42,42],['cobraLean','-z',-25,25]],
    jaw:[['jaw','x',0,48]]
  }
  const fore=['body'], aft=['body'], step=.177*span
  const pitches=[13,40,73,98,111,108,99,93,88,75,44,16]
  for(const [i,angle] of pitches.entries()) {
    const id=i===11?'head':i===10?'neck':'spine'+i
    const [,y,z]=points[fore.at(-1)], a=angle*Math.PI/180
    points[id]=[0,y+step*Math.sin(a),z+step*Math.cos(a)]
    fore.push(id)
    if(id==='head')continue
    if(id!=='neck')names[id]=(i<5?'胴の前側 '+(i+1):'フード '+(i-4))
    const limit=i<5?30:18
    moves[id]=[['cobraLift','x',-limit,limit],['cobraYaw','y',-23,23],['cobraLean','-z',-18,18]]
  }
  const [,y,z]=points.head
  points.jaw=[0,y-.046*headScale,z+.071*headScale]
  // The pitch axis follows the local tangent, even on the far side of a loop.
  // Increasing girth keeps clearance between neighbouring turns.
  const orbit=10.43*tailScale**.47, count=27
  const taper=t=>1-.94*Math.pow(t,3.6)
  const ground=t=>{
    const a=t*orbit, d=bend+a*.0585*girth*(.72+.28*span)
    return [bend-d*Math.cos(a),level*taper(t)+.0022*t*t,-d*Math.sin(a)]
  }
  for(let i=1;i<=count;i++) {
    const t=i/(count+1),id='spine'+(i+9)
    const p=ground(t),q=ground((i+1)/(count+1))
    const x=q[0]-p[0],z=q[2]-p[2],d=Math.hypot(x,z)
    points[id]=p
    names[id]=i<=20?'とぐろ '+i:'尾 '+(i-20)
    moves[id]=[['tailUp',[-z/d,0,x/d],-25,38],['coil','y',-23,56]]
    aft.push(id)
  }
  // Set the heading of every horizontal segment. Heading changes are
  // measured from the bind pose so short and long tails use the same wave.
  function unroll(scale,waves) {
    const e={}
    let last=0
    for(let i=1;i<aft.length;i++){
      const p=points[aft[i]],q=points[aft[i+1]]??ground(1)
      const a=Math.atan2(q[0]-p[0],q[2]-p[2])*180/Math.PI
      const change=-scale*a+waves*Math.sin(.48*i)
      if(i>1)e[aft[i]]=[0,Math.round(((change-last+540)%360-180)*10)/10]
      last=change
    }
    return e
  }
  const poses=[
    {name:'とぐろ',e:{}},
    {name:'威嚇',e:{spine0:[-11],spine1:[-7],spine3:[12],spine4:[9],neck:[-9],head:[-22],jaw:[43],spine34:[13,11],spine35:[15,14]}},
    {name:'飛びかかる',e:{spine0:[21],spine1:[24],spine2:[20],spine3:[3],spine5:[-14],spine8:[-13],neck:[-9],head:[-35],jaw:[35]}},
    {name:'Ｓ字にうねる',e:{...unroll(1,48),spine0:[21],spine1:[24],spine2:[23],spine3:[21],spine4:[6],spine5:[-11],spine7:[-13],spine8:[-11],spine9:[-16],neck:[-16],head:[-26],jaw:[5]}},
    {name:'振り向く',e:{spine1:[0,-12,-7],spine2:[0,-10],spine3:[0,-10],spine4:[0,-10],spine5:[0,-10],spine6:[0,-9],spine7:[0,-8],spine8:[0,-7],spine9:[0,-7],neck:[0,-15],head:[14,-31],jaw:[9]}},
    {name:'鎌首をもたげる',e:{...unroll(1,16),spine0:[-19],spine1:[-10],spine3:[14],spine4:[18],spine5:[11],spine8:[-4],neck:[-15,15],head:[-24,24],jaw:[27]}}
  ]
  const mounts={head:['neck','head','head'],tail:['body',aft[1],'tail'],hood:['body',fore[1],'neck']}
  const handles={head:'spine3',spine7:'spine1',spine4:'spine0',spine15:'spine10',spine21:'spine15',spine27:'spine21',spine32:'spine27',spine36:'spine32'}
  return {w:{...w,span,girth,headScale,tailScale,hood,fang},points,names,words,moves,
    chains:[[...fore,'jaw'],aft],handles,poses,mounts,fore,aft,tip:ground(1),radius:r}
}
