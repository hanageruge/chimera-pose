import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Matrix4 } from 'three'
import { quadLayout } from '../page/quad-layout.js'
import { quadSolve } from '../page/quad-rig.js'
import { quadPoses, quadPoseNames } from '../page/quad-poses.js'
import { parseEdit, mirrorEdit, otherSide } from '../pose-format.js'

const pads = ['fingersL','fingersR','toesL','toesR']
const dot = (r, id) => r.dots.find(d => d.id === id).at
const near = (a,b,tol = .00001) => assert.ok(Math.hypot(...a.map((v,i) => v-b[i])) < tol, a+' ≠ '+b)
const matrix = (layout,r,id) => new Matrix4().fromArray(r.matrices,16*layout.ids.indexOf(id))
const point = (layout,r,id,v) => new Vector3(...v).applyMatrix4(matrix(layout,r,id)).toArray()

for (const body of ['wolf', 'trike']) {
  const layout = quadLayout({ id: body }), p = layout.points
  test(body + ' — independent quadruped chains, every selection has axes and a rigid transform', () => {
    const still = quadSolve(layout)
    assert.deepEqual(still.dots.map(d => d.id), layout.ids)
    assert.equal(still.matrices.length, layout.ids.length * 16)
    for (const id of layout.ids) {
      near(matrix(layout,still,id).toArray(), new Matrix4().toArray())
      const { sel } = quadSolve(layout, { sel:id })
      assert.ok(sel.moves.length)
      for (const m of sel.moves) {
        assert.equal(m.v, 0)
        assert.ok(m.lo <= 0 && m.hi > 0)
        assert.ok(Math.abs(Math.hypot(...m.axis)-1) < 1e-6)
        assert.ok(Math.abs(Math.hypot(...m.ref)-1) < 1e-6)
        assert.ok(Math.abs(new Vector3(...m.axis).dot(new Vector3(...m.ref))) < 1e-6)
        const angles = sel.raw[id].slice()
        angles[m.i] = m.hi
        const turned = quadSolve(layout,{ e:{ [id]:angles } })
        assert.ok(Math.abs(matrix(layout,turned,id).determinant()-1) < 1e-5)
        assert.notDeepEqual(matrix(layout,turned,id),matrix(layout,still,id))
        near(point(layout,turned,id,p[id]),dot(turned,id))
      }
    }
    const tail = quadSolve(layout,{e:{tail1:[23,15]}})
    assert.ok(dot(tail,'tail2')[1] > p.tail2[1])
    near(dot(tail,'tail0'), p.tail0)
    near(dot(tail,'head'), p.head)
    const nod = quadSolve(layout,{e:{neck:[12,0,0],head:[5,8,0],jaw:[20]}})
    assert.ok(dot(nod,'head')[1] < p.head[1])
    assert.notDeepEqual(dot(nod,'jaw'),p.jaw)
    for (const key of pads) near(dot(nod,key),p[key])
  })

  test(body + ' — all four pads can be pulled independently, bounded and replayed', () => {
    for (const id of pads) {
      const to = p[id].map((x,i) => x + [id.endsWith('L') ? .04 : -.04,.15,.18][i])
      const r = quadSolve(layout,{drag:{id,to,limits:true,floor:0}})
      near(dot(r,id), to, .002)
      for (const key of pads) if (key !== id) near(dot(r,key),p[key])
      assert.deepEqual(quadSolve(layout,{e:parseEdit(JSON.parse(JSON.stringify(r.edit)))}).matrices,r.matrices)
      const mirror = quadSolve(layout,{e:mirrorEdit(r.edit)})
      near(dot(mirror,otherSide(id)),[-to[0],to[1],to[2]],.002)
      const below = quadSolve(layout,{drag:{id,to:[p[id][0],-2,p[id][2]+.07],floor:0}})
      assert.ok(dot(below,id)[1] > layout.footY-.002)
      const far = quadSolve(layout,{drag:{id,to:[3,4,-2],limits:true,floor:0}})
      assert.ok(far.matrices.every(Number.isFinite))
      for (const key of Object.keys(far.edit)) {
        const { sel } = quadSolve(layout,{e:far.edit,sel:key})
        assert.ok(sel.moves.every(m => m.v >= m.lo && m.v <= m.hi))
      }
    }
  })

  test(body + ' — pelvis drag keeps the four pads planted and limits unreachable targets', () => {
    for (const delta of [[.04,-.15,.14],[0,.9,0]]) {
      const to = p.body.map((x,i) => x + delta[i])
      const r = quadSolve(layout,{drag:{id:'body',to,limits:true,floor:0}})
      if (delta[1] < 0) near(dot(r,'body'),to)
      else assert.ok(dot(r,'body')[1] > p.body[1] && dot(r,'body')[1] < to[1])
      for (const key of pads) near(dot(r,key),p[key],.002)
      assert.deepEqual(quadSolve(layout,{e:parseEdit(r.edit)}).matrices,r.matrices)
    }
  })

  test(body + ' — key poses retain contact through shape changes and saved pose links', () => {
    for (const w of [{id:body}, {id:body,span:1.36,girth:1.27,leg:.78}, {id:body,span:.8,girth:.79,leg:1.24}]) {
      const l = quadLayout(w)
      const poses = quadPoses(l.dino, w)
      assert.deepEqual(poses.map(p => p.name), quadPoseNames)
      assert.equal(poses.length,6)
      for (const [i,{e}] of poses.entries()) {
        const r = quadSolve(l,{e})
        const heights = pads.map(id => dot(r,id)[1]-l.footY)
        assert.ok(heights.every(y=>y > -.002))
        assert.equal(heights.filter(y=>Math.abs(y)<.002).length, [4,3,2,4,4,4][i])
        assert.deepEqual(quadSolve(l,{e:parseEdit(JSON.parse(JSON.stringify(e)))}).matrices,r.matrices)
      }
    }
  })
}
