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
