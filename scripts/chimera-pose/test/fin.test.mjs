import test from 'node:test'
import assert from 'node:assert/strict'
import { presetFusion } from '../out/page/fusion.js'
import { animalLayout } from '../out/page/quad-engine.js'
import { quadKit } from '../out/page/quad-kit.js'
import { addFin } from '../out/page/fusion-fin.js'

// Build just the module on the actual host. Verifying only complete
// creatures would miss a floating tip that happened to fall in the box.
const mesh=(l,fin)=>{
  const kit=quadKit(l)
  addFin({...l,w:{...l.w,fin}},kit)
  return [kit.skin,kit.bones,kit.paint]
}
for(const [id,key] of [['griffin','tail2'],['drake','tail2'],['lamia','spine21'],['mermaid','caudal']]){
  test('tail tip fits and follows the terminal joint · '+id,()=>{
    const {w}=presetFusion(id)
    for(const d of [.75,1,1.25]){
      const l=animalLayout({...w,tailScale:d,girth:2-d})
      const terminal=l.ids.indexOf(key),end=l.lower?.tip??l.beast.tailTip
      assert.ok(terminal>0)
      for(const part of mesh(l,'plain'))assert.equal(part.P.length,0)
      for(const fin of ['fish','bird','sting']){
        const parts=mesh(l,fin)
        for(const {P,F,J,W} of parts){
          assert.ok(P.length>0&&F.length>0&&P.every(Number.isFinite))
          assert.ok(F.every(i=>i>=0&&i<P.length/3))
          for(let i=0;i<J.length;i+=4){
            assert.equal(J[i],terminal)
            assert.equal(W[i],255)
          }
        }
        const points=parts[0].P
        // The collar's middle ring must be centered on the tip, and
        // its root must overlap the preceding length of the host.
        const center=ring=>[0,1,2].map(axis=>{
          let sum=0
          for(let i=0;i<14;i++)sum+=points[(ring*14+i+(ring?1:0))*3+axis]
          return sum/14
        })
        const ref=l.points[key],inside=center(0),middle=center(2)
        assert.ok(Math.hypot(...end.map((x,j)=>middle[j]-x))<1e-6)
        assert.ok(Math.hypot(...ref.map((x,j)=>inside[j]-x))<Math.hypot(...ref.map((x,j)=>end[j]-x)))
        if(id!=='lamia')continue
        const out=mesh({...l,mirrorCoil:true,points:{...l.points,[key]:l.points[key].map((x,i)=>i?x:-x)}},fin)
        for(const [k,m] of parts.entries()){
          for(let i=0;i<m.P.length;i++)assert.ok(out[k].P[i]===(i%3?m.P[i]:-m.P[i]))
          for(let i=0;i<m.F.length;i+=3){
            assert.equal(out[k].F[i+1],m.F[i+2])
            assert.equal(out[k].F[i+2],m.F[i+1])
          }
        }
      }
    }
  })
}
