import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import * as T from 'three'
import fs from 'node:fs'
import sharp from 'sharp'

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
globalThis.OffscreenCanvas = class {
  constructor(w, h, png) {
    this.width = w
    this.height = h
    this.png = png
  }
  getContext() {
    return { translate() {}, scale() {}, drawImage: (i) => (this.png = i.png) }
  }
  async convertToBlob() {
    return new Blob([await sharp(Buffer.from(this.png, 'base64')).flip().png().toBuffer()], {
      type: 'image/png',
    })
  }
}
const { room, place, ready, furniture, flatDeskIndex, initial } = await import('./model.js')
await ready
let g = new T.Scene()
room(g, initial)
const pieces = furniture(g)
const standalone = new T.Scene()
standalone.add(pieces[flatDeskIndex].clone())
fs.writeFileSync(
  '../dist/FlatDesk.glb',
  new Uint8Array(await new GLTFExporter().parseAsync(standalone, { binary: true })),
)
place(pieces, initial)
fs.writeFileSync(
  '../dist/Bedroom.glb',
  new Uint8Array(await new GLTFExporter().parseAsync(g, { binary: true })),
)
