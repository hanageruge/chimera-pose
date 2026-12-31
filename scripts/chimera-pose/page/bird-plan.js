// Large raptor. +X is anatomical left. All angles are drawing limits in
// degrees. The primary feather fan has its own joint beyond the carpus.
export function plan(w) {
  const { span=1, girth=1, leg=1, headScale=1, tailScale=1, beak=1 }=w
  const lift=.55*(leg-1), y=.72+lift
  const points={
    body:[0,y,-.12], chest:[0,y+.145,.105], neck:[0,y+.26,.26],
    head:[0,y+.425,.37], jaw:[0,y+.425-.049*headScale,.37+.117*headScale],
    tail0:[0,y-.018,-.292], tail1:[0,y-.018-.12*tailScale,-.292-.27*tailScale]
  }
  const chains=[['body','chest','neck','head','jaw'],['body','tail0','tail1']]
  const moves={
    body:[['bodyPitch','x',-38,68],['bodyYaw','y',-180,180],['bodyRoll','z',-72,72]],
    chest:[['chestBend','x',-22,26],['chestTurn','y',-32,32],['chestLean','z',-24,24]],
    neck:[['neckBend','x',-40,46],['neckTurn','y',-52,52],['neckLean','z',-30,30]],
    head:[['neckBend','x',-43,58],['neckTurn','y',-72,72],['neckLean','z',-30,30]],
    jaw:[['jaw','x',0,32]],
    tail0:[['tailUp','x',-28,60],['tailSide','-y',-42,42]],
    tail1:[['tailUp','x',-25,35],['tailSide','-y',-30,30]]
  }
  const words={
    flap:['翼を上下に振る','下げる','上げる'],
    sweep:['翼を前後に振る','前へ','後ろへ'],
    incidence:['翼の角度を変える','前縁を上げる','前縁を下げる'],
    foldElbow:['翼の肘を曲げる','伸ばす','曲げる'],
    foldWrist:['手首で翼を畳む','広げる','畳む'],
    quills:['風切羽を後ろに払う','前へ','後ろへ'],
    clawCurl:['鉤爪を握る','開く','握る']
  }
  const names={body:'全身',chest:'胸',neck:'首',head:'頭',jaw:'下のくちばし',tail0:'尾の付け根',tail1:'尾羽'}
  const mounts={head:['neck','head','head'],tail:['body','tail0','tail']}
  const handles={head:'neck',tail1:'tail0'}
  for(const side of ['L','R']){
    const s=side==='L'?1:-1, label=s>0?'左の':'右の'
    const yz=s>0?'y':'-y',zz=s>0?'z':'-z',ny=s>0?'-y':'y'
    const x=.179*girth
    function joint(id,title,at,opts){
      points[id+side]=at
      names[id+side]=label+title
      moves[id+side]=opts
    }
    const wing=(dx,dy,z)=>[s*(x+dx*span),y+.251+span*dy,z]
    joint('wing','翼の付け根',wing(0,0,.17),
      [['flap',zz,-62,65],['sweep',yz,-32,62],['incidence','x',-44,48]])
    joint('wingElbow','翼の肘',wing(.335,.148,-.012),
      [['foldElbow',ny,-38,105],['flap',zz,-45,35],['incidence','x',-55,36,.35]])
    joint('wingWrist','翼の手首',wing(.7,.242,.205),
      [['foldWrist',yz,-20,138],['flap',zz,-54,43],['incidence','x',-40,45]])
    joint('wingTip','翼の先',wing(.991,.277,.14),
      [['quills',yz,-26,48],['flap',zz,-38,30]])
    const foot=(dx,dy,z)=>[s*dx*girth,.057+leg*(dy-.057),z]
    joint('hip','股関節',foot(.12,.739,-.103),[['legFlex','-x',-74,80],['legSide',zz,-10,42],['legTwist',yz,-35,35]])
    joint('knee','膝',foot(.151,.51,.084),[['knee','x',-41,76]])
    joint('ankle','足首',foot(.155,.294,-.096),[['quadHock','-x',-30,75]])
    joint('toes','足先',foot(.172,.057,.044),[['ankle','x',-65,92],['quadPawTurn',yz,-32,36]])
    joint('talon','鉤爪',foot(.174,.05,.123),[['clawCurl','x',-16,61]])
    chains.push(['body','chest','wing'+side,'wingElbow'+side,'wingWrist'+side,'wingTip'+side],
      ['body','hip'+side,'knee'+side,'ankle'+side,'toes'+side,'talon'+side])
    handles['wingTip'+side]='wing'+side
    handles['toes'+side]='hip'+side
    mounts['wing'+side]=['chest','wing'+side,'wing']
    mounts['leg'+side]=['body','hip'+side,'leg']
  }
  const pair=opts=>Object.fromEntries(Object.entries(opts).flatMap(([id,a])=>[[id+'L',a],[id+'R',a.slice()]]))
  const tuck=pair({hip:[-46,5],knee:[22],ankle:[55],toes:[62],talon:[45]})
  const poses=[
    {name:'翼を広げる',e:{}},
    {name:'飛び立つ',e:{...pair({wing:[42,6,-16],wingElbow:[7,-10],wingWrist:[8,-19],hip:[-15],ankle:[13],toes:[42],talon:[17]}),body:[8],neck:[-16],head:[-6],jaw:[24],tail0:[8]}},
    {name:'滑空',e:{...tuck,...pair({wing:[-15,-4,-14],wingElbow:[-10],wingWrist:[14,-6]}),body:[26],neck:[9],head:[-24],tail0:[-6]}},
    {name:'旋回',e:{...tuck,body:[22,13,36],wingL:[-26,24,-19],wingR:[-1,-8,-16],wingElbowL:[32],wingWristL:[27,-24],neck:[4,-22],head:[-10,-24,-19],tail0:[-4,-20]}},
    {name:'獲物をつかむ',e:{...pair({wing:[27,16,-19],wingElbow:[21,-29],wingWrist:[-7,-26],hip:[58,9],knee:[-26],ankle:[-13],toes:[20],talon:[18]}),neck:[28],head:[4],jaw:[12],tail0:[-17]}},
    {name:'翼を畳む',e:{...pair({wing:[-22,55,-8],wingElbow:[97,-7,-25],wingWrist:[122,-17,21],wingTip:[8,-6]}),neck:[-16,18],head:[12,24],tail0:[-5]}}
  ]
  return {points,chains,moves,words,names,mounts,handles,poses,w,span,girth,leg,headScale,tailScale,beak}
}
