import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import fs from 'node:fs'
import sharp from 'sharp'
import * as T from 'three'
globalThis.self = globalThis
globalThis.createImageBitmap = async (blob) => {
  const { width, height } = await sharp(Buffer.from(await blob.arrayBuffer())).metadata()
  return { width, height }
}
const data = fs.readFileSync('../dist/Bedroom.glb')
const model = await new GLTFLoader().parseAsync(
  data.buffer.slice(data.byteOffset, data.byteOffset + data.length),
  '',
)
for (const group of model.scene.children) {
  const size = new T.Box3().setFromObject(group).getSize(new T.Vector3())
  console.log(group.name, ...size.toArray().map((n) => n.toFixed(3)))
}

// Check in local space so moving, turning or resizing the desk does not affect this test.
const desk = model.scene.children.find((o) => o.name === 'Desk_&_hutch')
if (desk) {
  desk.removeFromParent()
  desk.rotation.set(0, 0, 0)
  desk.position.set(0, 0, 0)
  desk.scale.setScalar(1)
  desk.updateMatrixWorld(true)
  const parts = desk.children.map((o) => new T.Box3().setFromObject(o))
  const recess = new T.Box3(new T.Vector3(0.249, 0, 0.045), new T.Vector3(0.67, 0.78, 0.31))
  if (parts.some((box) => box.intersectsBox(recess))) throw new Error('Right desk corner protrudes')
  const cover = parts.find((box) => box.containsPoint(new T.Vector3(0.446, 0.385, 0.025)))
  if (
    !cover ||
    Math.abs(cover.max.z - 0.035) > 0.001 ||
    !cover.containsPoint(new T.Vector3(0.27, 0.055, 0.025)) ||
    !cover.containsPoint(new T.Vector3(0.62, 0.715, 0.025))
  ) {
    throw new Error('Missing or misaligned lower desk cover')
  }
  for (const point of [
    [0.644, 0.3, -0.1],
    [0.45, 0.748, -0.1],
    [0.45, 1.229, -0.1],
    [0.2, 0.748, 0.26],
    [-0.2, 0.656, 0.17],
  ]) {
    if (!parts.some((box) => box.containsPoint(new T.Vector3(...point)))) {
      throw new Error('Missing desk geometry at ' + point)
    }
  }
  console.log('Flush lower cover, desk recess, support, shelves, work surface and tray checked')
}

const standaloneData = fs.readFileSync('../dist/FlatDesk.glb')
const standalone = await new GLTFLoader().parseAsync(
  standaloneData.buffer.slice(
    standaloneData.byteOffset,
    standaloneData.byteOffset + standaloneData.length,
  ),
  '',
)
const screen = standalone.scene.getObjectByName('Screen')
const size = new T.Box3().setFromObject(screen).getSize(new T.Vector3())
if (Math.abs(size.length() / 0.0254 - 22) > 0.0001 || Math.abs(size.x / size.y - 16 / 9) > 0.0001)
  throw new Error('Incorrect screen dimensions')
console.log('Standalone desk screen verified', size.x.toFixed(4), size.y.toFixed(4))
