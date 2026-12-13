import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Mesh, Vector3 } from 'three'
import { lengthText, planEdges, snapPlan, snapSurface } from './measure.js'

const ensuite = { start: 0.155, width: 0.79 }

const origin = new Vector3()
const at = (x, z) => new Vector3(x, 0, z)
const edgesFor = (parts) =>
  planEdges(
    [
      { x: 0, z: 0 },
      { x: 4, z: 0 },
      { x: 4, z: 4 },
      { x: 0, z: 4 },
    ],
    [parts],
    [at(0, 0.8), at(0.7, 0.57)],
    ensuite,
    4,
  )

test('3D distances use all axes and round imperial values across foot boundaries', () => {
  assert.equal(lengthText(origin, new Vector3(0.3, 0.4, 0)), '50 cm  ·  1′ 7.7″')
  assert.equal(lengthText(origin, at(0, 1.2)), '120 cm  ·  3′ 11.2″')
  assert.equal(lengthText(origin, at(0.30479, 0)), '30.5 cm  ·  1′ 0″')
  assert.equal(lengthText(origin, at(0.0254, 0)), '2.5 cm  ·  1″')
})

test('snapping picks furniture corners, aligns perpendicular gaps and respects the radius', () => {
  const edges = edgesFor([[2, 2, 0.6, 0.3]])
  const start = snapPlan(at(1.41, 1.72), edges, 0.05)
  assert.deepEqual(start, at(1.4, 1.7))
  const end = snapPlan(at(1.42, 0.01), edges, 0.05, start)
  assert.deepEqual(end, at(1.4, 0))
  assert.deepEqual(snapPlan(at(0.68, 0.58), edges, 0.05), at(0.7, 0.57))
  assert.deepEqual(snapPlan(at(3.99, 0.17), edges, 0.05), at(4, ensuite.start))
  assert.deepEqual(snapPlan(at(1.8, 1.4), edges, 0.05), at(1.8, 1.4))
})

test('surface snapping uses world distance on a rotated, resized mesh', () => {
  const object = new Mesh(new BoxGeometry(1, 1, 1))
  object.position.set(2, 1, 3)
  object.rotation.y = Math.PI / 2
  object.scale.set(2, 1, 1)
  const face = { normal: new Vector3(0, 1, 0) }
  const point = object.localToWorld(new Vector3(0.46, 0.5, 0.46))
  const p = snapSurface({ point, object, face }, 0.05)
  assert.ok(object.worldToLocal(p).distanceTo(new Vector3(0.46, 0.5, 0.5)) < 1e-6)
})
