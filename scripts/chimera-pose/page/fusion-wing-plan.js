// The shoulders of the host are left intact. A second, dorsal girdle
// branches directly from the chest, with the same four controls on each side.
import { plan as bird } from './bird-plan.js'

const segments=['wing','wingElbow','wingWrist','wingTip']
export function extend(l){
  const {frame,wings,span=1,girth=1,wingScale=1}=l.w
  if(wings==='none')return
  const human=frame==='human',trike=frame==='trike',bat=wings==='bat'
  const size=wingScale*(human ? .84 : trike ? 1.26 : 1.04)*(bat?.93:1)
  const width=(human ? .123 : trike ? .27 : .143)*girth
  const height=human ? .164*span : (trike ? .264 : .058)*Math.sqrt(girth)
  const depth=human?-.082*girth:(trike ? .335 : .298)*span
  const [x,y,z]=l.points.chest
  const base=bird({})
  const flare=human ? .47 : .36,sweep=human ? .33 : .185
  // The same orientation maps both the reference raptor joints and vanes.
  l.wingFit={size,flare,sweep}
  const edits=[
    null,
    {wing:[21,6,-7],wingElbow:[8,-6],wingWrist:[7,-4],wingTip:[4,-8]},
    bat ? {wing:[-30,9,-5],wingElbow:[-13,7,6],wingWrist:[5,4,2],wingTip:[-6,5]}
        : {wing:[-18,-12,-2],wingElbow:[-7,3,1],wingWrist:[7,3,2],wingTip:[-5,6]},
    bat ? {wing:[-20,17,-7],wingElbow:[22,-5,4],wingWrist:[26,-2,1],wingTip:[4,-13]}
        : {wing:[-10,-6,-9],wingElbow:[19,-7,1],wingWrist:[24,-8,1],wingTip:[6,-11]},
    bat ? {wing:[15,10,-10],wingElbow:[17,-16,2],wingWrist:[18,-13],wingTip:[4,-5]}
        : {wing:[17,14,-11],wingElbow:[13,-19,-1],wingWrist:[21,-23,1],wingTip:[8,-5]},
    bat ? {wing:[-10,35,-14],wingElbow:[57,12,21],wingWrist:[100,4,-9],wingTip:[24,-16]}
        : {wing:[9,14,-29],wingElbow:[61,-35,-47],wingWrist:[117,-32,28],wingTip:[14,-16]}
  ]
  for(const side of ['L','R']){
    const s=side==='L'?1:-1,root='wing'+side
    const chain=segments.map(k=>k+side)
    const socket=[x+s*width,y+height,z+depth]
    const spar=[[0,0,0],[.34,.38,-.29],[.726,.97,-.028],[1.473,.928,-.135]]
    for(const [i,id] of chain.entries()){
      l.points[id]=bat?socket.map((a,j)=>a+size*spar[i][j]*(j===0?s:1)):
        placeVane(l.wingFit,s,socket,base.points[root],base.points[id])
      l.names[id]=base.names[id]
      l.moves[id]=base.moves[id]
      for(const [key] of base.moves[id])l.words[key]=base.words[key]
    }
    l.chains.push(['body','chest',...chain])
    l.mounts[root]=['chest',root,'wing']
    l.handles['wingTip'+side]=root
    for(let i=1;i<edits.length;i++){
      const pose=i===3&&s<0?{wing:[9,4,-5],wingElbow:[-8,4],wingWrist:[6,7],wingTip:[-2,8]}:edits[i]
      for(const [name,angles] of Object.entries(pose))l.poses[i].e[name+side]=angles.slice()
    }
  }
  if(bat)l.words.quills=['翼の先を払う','前へ','後ろへ']
}

export function placeVane({size,flare,sweep},side,to,from,v){
  const x=side*(v[0]-from[0]),y=v[1]-from[1],z=v[2]-from[2]
  const a=x*Math.cos(flare)-y*Math.sin(flare)
  return [to[0]+side*size*(a*Math.cos(sweep)+z*Math.sin(sweep)),
    to[1]+size*(x*Math.sin(flare)+y*Math.cos(flare)),
    to[2]+size*(z*Math.cos(sweep)-a*Math.sin(sweep))]
}
