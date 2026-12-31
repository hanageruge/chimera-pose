// A waist-local torso shared by both aquatic and serpentine bodies.
// The skull starts at the occipital joint. Hair and jewellery belong to
// its branch so that the entire head can be exchanged in one operation.
export function extend(l) {
  const {points:p,moves,names,chains,mounts,handles,poses}=l
  const {span:s,girth:g,headScale:h,reach:r}=l.w
  p.chest=[0,.318*s,0]
  p.neck=[0,.588*s,-.013*g]
  p.head=[0,.738*s,.018*g]
  p.jaw=[0,p.head[1]+.025*h,p.head[2]+.015*h]
  Object.assign(names,{chest:'胸と背骨',neck:'首',head:'頭',jaw:'下あご'})
  moves.chest=[['chestBend','x',-27,35],['chestTurn','y',-44,44],['chestLean','z',-28,28]]
  moves.neck=[['neckBend','x',-32,32],['neckTurn','y',-45,45],['neckLean','z',-25,25]]
  moves.head=[['neckBend','x',-26,22],['neckTurn','y',-31,31],['neckLean','z',-17,17]]
  moves.jaw=[['jaw','x',0,18]]
  chains.push(['body','chest','neck','head','jaw'])
  mounts.head=['neck','head','head']
  handles.head='neck'
  const add=(a,x,y,z)=>[a[0]+x*r,a[1]+y*r,a[2]+z*r]
  for(const side of ['L','R']){
    const left=side==='L', sign=left?1:-1, label=left?'左の':'右の'
    const shoulder='shoulder'+side, elbow='elbow'+side, wrist='wrist'+side, fingers='fingers'+side
    p[shoulder]=[sign*.207*g,.531*s,0]
    p[elbow]=add(p[shoulder],sign*.123,-.274,-.022)
    p[wrist]=add(p[elbow],sign*.087,-.224,.105)
    p[fingers]=add(p[wrist],sign*.028,-.077,.026)
    names[shoulder]=label+'肩';names[elbow]=label+'肘'
    names[wrist]=label+'手首';names[fingers]=label+'指'
    const out=left?'z':'-z', twist=left?'y':'-y'
    moves[shoulder]=[['armFlex','-x',-42,145],['armSide',out,-28,128],['armTwist',twist,-72,72,.23]]
    moves[elbow]=[['elbow','-x',-23,112],['forearm',twist,-75,75,.14]]
    moves[wrist]=[['wristFlex','-x',-58,65],['ulnar',left?'-z':'z',-24,31]]
    moves[fingers]=[['grip','-x',-12,83]]
    chains.push(['body','chest',shoulder,elbow,wrist,fingers])
    mounts['arm'+side]=['chest',shoulder,'arm']
    handles[fingers]=shoulder
  }
  const addPose=(i,e,head,jaw)=>{
    Object.assign(poses[i].e,e)
    if(l.w.face==='human')Object.assign(poses[i].e,{head,jaw:[jaw]})
  }
  addPose(1,{chest:[14,17],neck:[-7,-9],shoulderL:[49,8,-21],elbowL:[8],wristL:[-26],fingersL:[-9],
    shoulderR:[-17,28,-10],elbowR:[75],fingersR:[71]},[3,-11],10)
  addPose(2,{chest:[24,-8],neck:[-19,12],shoulderL:[-34,30,15],elbowL:[-17],
    shoulderR:[106,14,-12],elbowR:[-18],wristR:[-13],fingersR:[-9]},[-13,5],0)
  addPose(3,{chest:[0,30,14],neck:[-6,26],shoulderL:[-20,57,-12],elbowL:[7],wristL:[-20],
    shoulderR:[32,50,4],elbowR:[22],wristR:[-21]},[-8,14,-5],0)
  addPose(4,{chest:[-8],neck:[-13,6],shoulderL:[43,42,14],elbowL:[40],wristL:[-18],
    shoulderR:[40,33,13],elbowR:[46],wristR:[-22]},[-9,-7],14)
  addPose(5,{chest:[6,-7,-5],neck:[10,13],shoulderL:[8,-20,-19],elbowL:[56],fingersL:[24],
    shoulderR:[9,-15,-14],elbowR:[34],fingersR:[27]},[9,7,9],0)
}
