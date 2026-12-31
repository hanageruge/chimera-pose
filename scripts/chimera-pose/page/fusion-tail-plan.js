// The first hinge is below the shared, rigid waist ring. Positive X
// rotation carries a descending spine back, and a trailing tail upward.
const curve=(a,b)=>[['flukeRise','x',-a,a],['flukeBend','-y',-b,b]]
const bend=(a,b)=>[['lowerPitch','x',-a,a],['lowerSide','z',-b,b]]

function mermaid(l){
  const {w:{girth:g,tailScale:t},points,names,moves,handles,mounts}=l
  const size=Math.sqrt(g),len=.34+.66*t
  const line=['body','spine0','spine1','spine2','spine3','tail0','tail1','tail2','caudal']
  const guide=[[-.103,-.004],[-.237,.006],[-.399,.031],[-.581,.008],
    [-.773,-.079],[-.931,-.252],[-1.015,-.464],[-.995,-.705]]
  for(const [i,[y,z]] of guide.entries()) {
    const id=line[i+1]
    points[id]=[0,y*len,z*t]
    moves[id]=i<4?bend(i<2?15:24,18):curve(i===7?45:29,26)
    names[id]=['腰の下','腰びれの付け根','魚体の上部','魚体の下部','尾の付け根','尾の中ほど','尾びれの手前','尾びれ'][i]
  }
  l.chains.push(line)
  mounts.lower=['body','spine0','tail']
  mounts.caudal=['tail2','caudal','caudal']
  const base=points.spine1
  for(const side of ['L','R']){
    const sign=side==='L'?1:-1,label=sign>0?'左の':'右の'
    const a='pecFin'+side,b='pecTip'+side
    points[a]=[sign*.152*g,base[1],base[2]-.031]
    points[b]=[sign*(.152*g+.139*size),base[1]-.157*len,base[2]-.182*len]
    names[a]=label+'腰びれ';names[b]=label+'腰びれの先'
    const fin=(x,z)=>[['finStream','x',-x,x],['finFan',sign>0?'z':'-z',-z,z]]
    moves[a]=fin(28,34);moves[b]=fin(36,36)
    l.chains.push([...line.slice(0,3),a,b])
    mounts[a]=['spine1',a,'fin']
    handles[b]=a
  }
  Object.assign(handles,{spine3:'spine0',tail1:'spine2',caudal:'tail0'})
  l.lower={line,tip:[0,-.928*len,-.828*t]}
  const edits=[{},
    {spine2:[-9,4],spine3:[16,7],tail0:[12],tail1:[12,-18],tail2:[16,-21],caudal:[-13],pecFinL:[-7,30],pecFinR:[-8,26]},
    {spine1:[10],spine2:[19],spine3:[10],tail0:[-12,8],tail1:[-22,7],tail2:[-19,9],caudal:[-29],pecFinL:[8,-13],pecFinR:[10,-16]},
    {spine1:[-3,-14],spine2:[-8,-13],tail0:[0,-19],tail1:[7,-23],tail2:[14,-23],caudal:[25,-17],pecFinL:[-8,28],pecFinR:[18,-15]},
    {spine1:[-11,6],spine2:[-8,6],tail0:[12,16],tail1:[17,13],tail2:[14],caudal:[19,-14],pecFinR:[-22,18],pecFinL:[-24,17]},
    {spine0:[-12],spine1:[-11],spine2:[-11],spine3:[-10],tail0:[-24],tail1:[-18],tail2:[4],caudal:[11],pecFinL:[8,-11],pecFinR:[8,-11]}
  ]
  edits.forEach((e,i)=>Object.assign(l.poses[i].e,e))
}

function lamia(l){
  const {points,moves,names,w:{girth:g,tailScale:t}}=l
  const line=['body'],length=.9+.1*t,scale=g*(.93+.07*t)
  const rise=.949*length, floor=-rise-.144*g
  const guide=[[-.129,-.008],[-.311,.043],[-.496,.133],[-.692,.144],[-.864,.055]]
  const turns=11.46+(t-1)*3.06
  function point(i){
    if(i<5)return [0,guide[i][0]*length,guide[i][1]*scale]
    const f=(i-5)/17,a=turns*f,r=(.374+.071*a)*scale
    const up=Math.max(0,(f-.806)/.194)
    return [r*Math.cos(a)-.374*scale,floor+.144*g*(1-.951*f**3.8)+.237*up*up,
      (-.148*scale-r*Math.sin(a))]
  }
  for(let i=0;i<22;i++){
    const id='spine'+i
    line.push(id);points[id]=point(i)
    names[id]=i<5?'蛇の胴 '+(i+1):i<18?'とぐろ '+(i-4):'尾 '+(i-17)
    if(i<5)moves[id]=bend(14,14)
    else{
      const a=points[id],b=point(i+1),x=b[0]-a[0],z=b[2]-a[2],d=Math.hypot(x,z)
      moves[id]=[['tailUp',[-z/d,0,x/d],-19,34],['uncoil','-y',-16,48]]
    }
  }
  l.lower={line,tip:point(22),floor}
  l.chains.push(line)
  l.mounts.lower=['body','spine0','tail']
  Object.assign(l.handles,{spine4:'spine0',spine9:'spine5',spine13:'spine9',spine17:'spine13',spine21:'spine17'})
  // The load-bearing turn stays put as the free end unfurls.
  const edits=[{},
    {spine17:[3,7],spine18:[8,5],spine19:[12,6],spine20:[9,-3],spine21:[7,-4]},
    {spine11:[0,4],spine12:[0,5],spine13:[0,3],spine14:[0,6],spine15:[0,7],spine17:[0,10],spine18:[0,11],spine19:[2,14],spine20:[7,17]},
    {spine8:[0,9],spine9:[0,7],spine10:[0,5],spine14:[0,7],spine15:[0,5],spine19:[8,18],spine20:[12,20]},
    {spine15:[2,6],spine16:[3,6],spine17:[5,9],spine18:[6,12],spine19:[6,8],spine20:[-4,-6]},
    {spine18:[0,3],spine19:[0,2],spine20:[-3,0],spine21:[-7,0]}
  ]
  edits.forEach((e,i)=>Object.assign(l.poses[i].e,e))
}

export function extend(l){
  Object.assign(l.words,{
    lowerPitch:['下半身を曲げる','前へ','後ろへ'],lowerSide:['左右に振る','右へ','左へ'],
    flukeRise:['尾を上下に振る','下へ','上へ'],flukeBend:['尾を横に振る','右へ','左へ'],
    finStream:['ひれを流す','前へ','後ろへ'],finFan:['ひれを広げる','閉じる','広げる'],
    uncoil:['とぐろを調整する','巻く','ほどく']
  })
  if(l.w.base==='snake')lamia(l)
  else mermaid(l)
}
