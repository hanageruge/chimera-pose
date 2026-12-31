// A pelagic fantasy predator. Angles are artistic controls, not measurements.
// +Z towards the jaws, X to the animal's left. The peduncle pitches up
// and the two lobes of the vertical caudal fin share a discrete hinge.
export function plan(w) {
  const {span:s=1,girth:g=1,headScale:h=1,tailScale:t=1,fin:f=1,crest:c=1}=w
  const y=1.16, skull=.69*s, radius=Math.sqrt(g)
  const points={
    body:[0,y,-.13*s], chest:[0,y,.146*s], neck:[0,y,.407*s],
    head:[0,y,skull], jaw:[0,y-.063*h,skull+.158*h],
    tail0:[0,y,-.4*s],tail1:[0,y,-.78*s],tail2:[0,y+.024,-1.12*s],
    caudal:[0,y+.065,-1.39*s],dorsal:[0,y+.347*g,.022*s],
    dorsalTip:[0,y+.347*g+.37*c,-.077*s]
  }
  const names={body:'全身',chest:'胸',neck:'えらの後ろ',head:'頭',jaw:'下あご',
    tail0:'尾の付け根',tail1:'尾の中ほど',tail2:'尾びれの手前',caudal:'尾びれ',
    dorsal:'背びれの付け根',dorsalTip:'背びれの先'}
  const words={
    fishPitch:['上を向く／下を向く','上へ','下へ'],fishYaw:['横に曲げる','右へ','左へ'],
    finLift:['ひれを上下に動かす','下へ','上へ'],finSweep:['ひれを前後に動かす','前へ','後ろへ'],
    finTwist:['ひれをひねる','前縁を上げる','前縁を下げる'],
    finRake:['背びれを寝かせる','後ろへ','前へ'],finLean:['背びれを倒す','右へ','左へ']
  }
  const trunk=(a,b)=>[['fishPitch','x',-a,a],['fishYaw','y',-b,b]]
  const tail=(a,b)=>[['tailUp','x',-a,a],['tailSide','-y',-b,b]]
  const crest=(a,b)=>[['finRake','x',-a,12],['finLean','-z',-b,b]]
  const moves={
    body:[['bodyPitch','x',-80,80],['bodyYaw','y',-180,180],['bodyRoll','z',-110,110]],
    chest:trunk(14,22),neck:trunk(11,16),head:trunk(14,17),jaw:[['jaw','x',0,43]],
    tail0:tail(16,33),tail1:tail(20,37),tail2:tail(22,42),caudal:tail(21,48),
    dorsal:crest(25,24),dorsalTip:crest(26,30)
  }
  const chains=[['body','chest','neck','head','jaw'],['body','tail0','tail1','tail2','caudal'],['body','dorsal','dorsalTip']]
  const handles={head:'chest',jaw:'neck',caudal:'tail0',dorsalTip:'dorsal'}
  const mounts={head:['neck','head','head'],tail:['body','tail0','tail'],dorsal:['body','dorsal','dorsal'],caudal:['tail2','caudal','caudal']}
  for(const side of ['L','R']){
    const left=side==='L',sign=left?1:-1, label=left?'左の':'右の'
    const base='pecFin'+side,tip='pecTip'+side,vent='ventFin'+side
    const low=sign*.274*radius
    points[base]=[low,y-.151*g,.287*s]
    points[tip]=[low+sign*.41*f,y-.151*g-.115*f,.287*s-.322*f]
    points[vent]=[sign*.124*radius,y-.173*g,-.61*s]
    names[base]=label+'胸びれの付け根';names[tip]=label+'胸びれの先';names[vent]=label+'腹びれ'
    const fin=(a,b)=>[['finLift',left?'z':'-z',-a,a],['finSweep',left?'y':'-y',-b,b],['finTwist','x',-22,22,.25]]
    moves[base]=fin(48,25); moves[tip]=fin(35,22);moves[vent]=fin(37,20)
    chains.push(['body','chest',base,tip],['body','tail0',vent])
    handles[tip]=base
    mounts[base]=['chest',base,'fin'];mounts[vent]=['tail0',vent,'fin']
  }
  const poses=[
    {name:'基本姿勢',e:{}},
    {name:'獲物に突進',e:{body:[-9,9,-12],head:[-11],jaw:[39],chest:[0,-8],tail0:[3,18],tail1:[-6,14],tail2:[0,-26],caudal:[0,-29],pecFinL:[-27,16],pecFinR:[-17,13],dorsal:[-15]}},
    {name:'急旋回',e:{body:[0,-22,36],chest:[-5,21],neck:[0,14],head:[-5,10],tail0:[0,32],tail1:[1,33],tail2:[-3,26],caudal:[0,-14],pecFinL:[-30,11],pecFinR:[33,-17],jaw:[12]}},
    {name:'海面へ跳ぶ',e:{body:[-51,7,10],chest:[-8],neck:[-5],jaw:[26],tail0:[-12,-17],tail1:[-18,-20],tail2:[-16,15],caudal:[0,32],pecFinL:[-22,-9],pecFinR:[-19,-16]}},
    {name:'深く潜る',e:{body:[39,-16,-17],chest:[9],head:[5],tail0:[11,13],tail1:[15,15],tail2:[11,-22],caudal:[-13,-39],dorsal:[-19],pecFinL:[18,17],pecFinR:[24,19],ventFinL:[16],ventFinR:[16]}},
    {name:'身をよじる',e:{body:[-11,13,-57],chest:[4,-17],neck:[-6,-14],head:[-7,-8],jaw:[19],tail0:[8,27],tail1:[10,30],tail2:[-6,-18],caudal:[11,-35],pecFinL:[32,-12],pecTipL:[18],pecFinR:[-24],dorsalTip:[-9,18]}}
  ]
  return {points,names,words,moves,chains,handles,poses,mounts,w:{...w,span:s,girth:g,headScale:h,tailScale:t,fin:f,crest:c}}
}
