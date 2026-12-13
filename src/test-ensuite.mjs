import './glb.mjs'
import { planEdges, snapPlan } from './measure.js'
import * as T from 'three'
import assert from 'node:assert/strict'
const { initial, ensuite, ready, names, room, place, furniture } = await import('./model.js')
await ready
let scene = new T.Scene()
let { walls, hinge, segments } = room(scene, initial)
let objects = furniture(scene)
place(objects, initial)
scene.updateMatrixWorld()
let wall = walls.find((o) => o.name === 'Ensuite')
const wallParts = wall.children.map((o) => new T.Box3().setFromObject(o))
console.log(
  'trim and wall z extents:',
  wallParts.map((b) => [b.min.z.toFixed(3), b.max.z.toFixed(3)]),
)
const trim = wallParts.filter((b) => b.max.y > 2 && b.max.z - b.min.z < 0.07)
assert.equal(trim.length, 2)
assert.ok(Math.abs(trim[0].min.z - 0.1115) < 0.001)
assert.ok(Math.abs((trim[0].min.z + trim[1].max.z) / 2 - ensuite.center) < 0.001)
assert.ok(hinge.name === 'Entry door hinge')

const { clearanceReports, sections } = await import('./clearance.js')
const state = structuredClone(initial)
Object.assign(state, { W: 4.12, D: 3.7, E: 1.16, C: 1.62 })
for (const item of state.items) item.show = false
const warnings = () => clearanceReports(state, () => false)
Object.assign(state.items[1], { x: 3.47, z: 0.28, w: 0.56, d: 0.48, a: 0, show: true })
assert.match(warnings()[0], /Nightstand.*ensuite/)
state.items[1].show = false
Object.assign(state.items[5], { x: 3.75, z: 1.64, w: 0.64, d: 0.66, a: 270, show: true })
assert.deepEqual(warnings(), [])
state.items[5].z = 0.55
assert.match(warnings()[0], /Office chair.*ensuite/)
console.log('Doorway position and clearance checks passed')

// A small item fits inside the cutout, but still collides with the desktop to its left.
for (const item of state.items) item.show = false
const desk = state.items[4]
const chair = state.items[5]
Object.assign(desk, { x: 2, z: 2, w: 1.32, d: 0.58, show: true })
Object.assign(chair, { w: 0.25, d: 0.25, show: true })
for (const angle of [0, 90, 180, 270]) {
  desk.a = angle
  const c = Math.cos((angle * Math.PI) / 180)
  const s = Math.sin((angle * Math.PI) / 180)
  // The ruler follows the recessed corner and ignores the seam between desk sections.
  const at = (x, z) => new T.Vector3(2 + c * x + s * z, 0, 2 - s * x + c * z)
  const edges = planEdges(segments, [sections(4, desk)], [at(-2, -1), at(-1, -2)], ensuite, state.W)
  const near = at(0.25, -0.12)
  assert.deepEqual(snapPlan(near, edges, 0.05), near)
  assert.ok(snapPlan(at(0.25, 0.04), edges, 0.05).distanceTo(at(0.248, 0.035)) < 1e-6)
  chair.x = 2 + c * 0.45 + s * 0.163
  chair.z = 2 - s * 0.45 + c * 0.163
  assert.deepEqual(warnings(), [])
  chair.x -= c * 0.3
  chair.z += s * 0.3
  assert.match(warnings()[0], /overlaps desk/)
}
console.log('Desk corner clearance checked at all four rotations')

const workspace = structuredClone(initial)
const monitor = objects[6].getObjectByName('Screen')
const screenSize = new T.Vector3()
for (const [w, d, a] of [
  [1.2, 0.6, 180],
  [0.52, 0.25, 90],
  [1.8, 0.8, 0],
]) {
  Object.assign(workspace.items[6], { w, d, a })
  place(objects, workspace)
  new T.Box3().setFromObject(monitor).getSize(screenSize)
  assert.ok(Math.abs(screenSize.length() / 0.0254 - 22) < 0.0001)
}
console.log('22-inch diagonal preserved during desk resizing and rotation')
