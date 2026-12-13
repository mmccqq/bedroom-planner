import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import maps from './maps.json' with { type: 'json' }
const V = T.Vector3,
  PI = Math.PI,
  web = typeof window !== 'undefined',
  cache = {},
  textures = {}
export const ready = Promise.all(
  Object.entries(maps).map(async ([id, png]) => {
    let image
    if (web) {
      image = new Image()
      image.src = 'data:image/png;base64,' + png
      await image.decode()
    } else image = new globalThis.OffscreenCanvas(1, 1, png)
    let tex = (textures[id] = new T.Texture(image))
    tex.colorSpace = T.SRGBColorSpace
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.anisotropy = 8
    tex.needsUpdate = true
    if (id === 'floor') tex.repeat.set(1 / 2.8, 1 / 2.8)
    if (id === 'linen') tex.repeat.set(4, 4)
  }),
)
function mat(c) {
  if (c.isMaterial) return c
  if (!cache[c]) {
    const [color, id] = c.split(':')
    cache[c] = new T.MeshStandardMaterial({
      color,
      map: textures[id] || null,
      roughness: id === 'metal' ? 0.35 : 0.81,
      metalness: id === 'metal' ? 0.28 : 0,
    })
  }
  return cache[c]
}
function add(g, o, x = 0, y = 0, z = 0) {
  g.add(o)
  o.position.set(x, y, z)
  return o
}
function group(g, x, y, z, r = 0) {
  const o = add(g, new T.Group(), x, y, z)
  o.rotation.y = r
  return o
}
function mesh(g, geo, c, x, y, z) {
  let o = add(g, new T.Mesh(geo, mat(c)), x, y, z)
  o.castShadow = o.receiveShadow = true
  return o
}
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 20, 14)
cube.userData.shared = true
ball.userData.shared = true
function box(g, c, x, y, z, w, h, d, r = 0) {
  let o = mesh(g, r ? new RoundedBoxGeometry(w, h, d, 2, r) : cube, c, x, y, z)
  if (!r) o.scale.set(w, h, d)
  return o
}
function orb(g, c, x, y, z, w, h = w, d = w) {
  let o = mesh(g, ball, c, x, y, z)
  o.scale.set(w, h, d)
  return o
}
function cyl(g, c, x, y, z, r, h, b = r, n = 24) {
  return mesh(g, new T.CylinderGeometry(r, b, h, n), c, x, y, z)
}
function bar(g, c, a, b, r) {
  let p = new V(...a),
    q = new V(...b),
    m = p.clone().lerp(q, 0.5),
    o = cyl(g, c, ...m.toArray(), r, p.distanceTo(q), r, 10)
  o.quaternion.setFromUnitVectors(new V(0, 1, 0), q.sub(p).normalize())
  return o
}
function wire(g, c, points, r) {
  return mesh(
    g,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((p) => new V(...p))),
      Math.max(16, points.length * 2),
      r,
      8,
      false,
    ),
    c,
  )
}
const oak = '#d6965d:wood',
  cherry = '#ae603c:wood',
  walnut = '#733b2c:wood',
  maple = '#e7b77f:wood',
  brass = '#c89a50:metal',
  white = '#fbf9f2',
  black = '#272a2b',
  cream = '#ffedcd:linen',
  pink = '#efc4d6',
  teal = '#11605a:linen'
export const names = [
  'Iron bed',
  'Nightstand & lamp',
  'Loveseat',
  'Dresser & TV',
  'Desk & hutch',
  'Office chair',
  'Flat desk + 22″ monitor',
]
import initial from './layout.json' with { type: 'json' }
export { initial }
// Keep geometry reference sizes independent of the editable starting layout.
export const originalSizes = [
  [1.46, 2.04],
  [0.56, 0.48],
  [1.35, 0.77],
  [1.54, 0.48],
  [1.32, 0.58],
  [0.64, 0.66],
  [1.2, 0.6],
]
function bed(g) {
  const ir = '#f8f6ee:metal'
  box(g, white, 0, 0.372, 0, 1.38, 0.218, 1.91, 0.075)
  box(g, ir, 0, 0.265, 0, 1.38, 0.09, 1.96, 0.025)
  let sheet = new RoundedBoxGeometry(1.43, 0.3, 1.94, 16, 0.081),
    p = sheet.attributes.position
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      z = p.getZ(i),
      y = p.getY(i),
      f = Math.sin(z * 17 + 2 * x) + 0.56 * Math.cos(27 * z - 5 * x) + 0.4 * Math.sin(z * 43 + x * 2)
    let edge = Math.pow(Math.abs(x) / 0.715, 8)
    p.setXYZ(
      i,
      x + 0.007 * edge * f,
      y + 0.006 * f + 0.004 * Math.sin(x * 12 + z * 4) - edge * 0.08 * (1 - y / 0.15),
      z + 0.006 * Math.sin(x * 21) * z * z,
    )
  }
  sheet.computeVertexNormals()
  mesh(g, sheet, teal, 0, 0.398, 0)
  for (let j = 0; j < 2; j++) {
    let o = box(g, j ? '#185850:linen' : teal, 0, 0.59 + j * 0.094, -0.664, 0.784, 0.134, 0.472, 0.066)
    o.rotation.x = 0.075 + j * 0.02
    o.rotation.y = 0.012 * j
  }
  for (let side of [-1, 1]) {
    let back = side < 0,
      z = side * 0.985,
      h = back ? 1.21 : 0.86
    for (let s of [-1, 1]) {
      let x = s * 0.704
      cyl(g, ir, x, h / 2, z, 0.019, h)
      for (let y of [0.042, h - 0.053, h + 0.004]) cyl(g, ir, x, y, z, 0.026, 0.026)
      orb(g, ir, x, h + 0.045, z, 0.037)
      orb(g, ir, x, h + 0.085, z, 0.012)
    }
    box(g, ir, 0, 0.255, z, 1.405, 0.114, 0.033, 0.009)
    for (let y of [0.305, back ? 0.782 : h - 0.043]) bar(g, ir, [-0.71, y, z], [0.71, y, z], 0.014)
    for (let i = -4; i <= 4; i++)
      bar(g, ir, [i * 0.147, 0.31, z], [i * 0.147, back ? 0.78 : h - 0.04, z], 0.008)
    if (back) {
      wire(
        g,
        ir,
        [
          [-0.7, 1.14, z],
          [-0.55, 1.18, z],
          [-0.4, 1.36, z],
          [0, 1.4, z],
          [0.4, 1.36, z],
          [0.55, 1.18, z],
          [0.7, 1.14, z],
        ],
        0.014,
      )
      for (let s of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const a = [],
            cx = [0.205, 0.51, 0.145][k],
            cy = [1, 0.98, 1.266][k]
          for (let n = 0; n <= 32; n++) {
            let t = n / 32,
              r = (1 - t) * [0.208, 0.15, 0.129][k] + 0.006,
              b = t * PI * 2.7 + (k === 0 ? PI : 0)
            a.push([s * (cx + r * Math.cos(b)), cy + r * Math.sin(b), z])
          }
          wire(g, ir, a, 0.008)
        }
        wire(
          g,
          ir,
          [
            [0, 0.785, z],
            [s * 0.29, 0.914, z],
            [s * 0.367, 1.149, z],
            [s * 0.29, 1.36, z],
          ],
          0.008,
        )
      }
      bar(g, ir, [0, 0.78, z], [0, 1.39, z], 0.01)
    }
  }
}
function drawer(g, c, x, y, z, w, h) {
  box(g, c, x, y, z, w, h, 0.031, 0.009)
  for (let s of w > 0.66 ? [-1, 1] : [0]) {
    const k = x + s * w * 0.3
    orb(g, brass, k, y, z + 0.031, 0.019, 0.018, 0.017)
  }
}
function cabinet(g, small) {
  const w = small ? 0.56 : 1.54,
    h = small ? 0.66 : 0.872,
    c = small ? walnut : cherry
  for (let s of [-1, 1])
    for (let t of [-1, 1]) box(g, c, s * (w / 2 - 0.065), 0.075, t * 0.18, 0.059, 0.15, 0.057, 0.007)
  box(g, c, 0, (h + 0.095) / 2, -0.014, w - 0.048, h - 0.126, 0.425, 0.013)
  box(g, c, 0, h - 0.02, 0, w, 0.04, 0.48, 0.011)
  box(g, c, 0, 0.124, 0, w - 0.017, 0.038, 0.467, 0.008)
  let dh = (h - 0.19) / 3
  for (let i = 0; i < 3; i++)
    for (let s of small ? [0] : [-1, 1])
      drawer(
        g,
        c,
        (s * (w - 0.067)) / 4,
        0.147 + dh * (i + 0.5),
        0.214,
        (w - 0.068) / (small ? 1 : 2) - 0.008,
        dh - 0.009,
      )
  if (small) {
    const dark = '#4a3025:metal'
    cyl(g, dark, 0, 0.697, 0, 0.092, 0.055, 0.116)
    cyl(g, brass, 0, 0.948, 0, 0.026, 0.484)
    orb(g, dark, 0, 0.919, 0, 0.114, 0.16, 0.114)
    for (let [y, r] of [
      [0.767, 0.067],
      [0.795, 0.082],
      [1.004, 0.103],
      [1.034, 0.095],
      [1.1, 0.052],
    ])
      cyl(g, brass, 0, y, 0, r, 0.014)
    for (let i = 0; i < 18; i++) {
      let a = (i * PI) / 9
      for (let k = -2; k <= 2; k++) {
        let r = 0.114 * Math.sqrt(1 - (k * 0.218) ** 2)
        orb(g, brass, r * Math.sin(a), 0.92 + k * 0.035, r * Math.cos(a), 0.006)
      }
    }
    let shade = new T.MeshStandardMaterial({
      color: '#fff1ce',
      emissive: '#ffca72',
      emissiveIntensity: 0.4,
      side: T.DoubleSide,
    })
    cyl(g, shade, 0, 1.287, 0, 0.133, 0.234, 0.234, 48)
    for (let [y, r] of [
      [1.17, 0.236],
      [1.4, 0.137],
    ])
      cyl(g, brass, 0, y, 0, r, 0.009, r, 48)
    cyl(g, shade, 0, 1.405, 0, 0.127, 0.004, 0.127, 48)
    orb(g, brass, 0, 1.424, 0, 0.014)
  } else {
    cyl(g, black, 0, h + 0.015, 0, 0.24, 0.03).scale.z = 0.58
    box(g, black, 0, h + 0.08, 0, 0.12, 0.106, 0.064)
    box(g, '#191b22', 0, h + 0.435, 0, 1.066, 0.648, 0.065, 0.022)
    box(g, '#313640:metal', 0, h + 0.44, 0.034, 1.02, 0.59, 0.008, 0.004)
    box(g, '#a9aaad', 0, h + 0.13, 0.034, 0.04, 0.005, 0.002)
  }
}
function couch(g) {
  for (let s of [-1, 1]) {
    for (let t of [-1, 1]) box(g, oak, 0.634 * s, 0.302, 0.339 * t, 0.068, 0.604, 0.068, 0.008)
    box(g, oak, 0.634 * s, 0.62, 0, 0.082, 0.045, 0.77, 0.013)
    box(g, oak, 0.63 * s, 0.21, 0, 0.065, 0.115, 0.755, 0.008)
    box(g, cream, s * 0.299, 0.336, 0.062, 0.59, 0.156, 0.611, 0.056)
    box(g, cream, s * 0.299, 0.575, -0.231, 0.59, 0.435, 0.15, 0.067).rotation.x = -0.195
  }
  box(g, oak, 0, 0.196, 0.332, 1.26, 0.121, 0.072, 0.009)
  box(g, oak, 0, 0.47, -0.345, 1.24, 0.472, 0.057, 0.012)
}
// Only the writing area projects forward of the shelving on the right.
export const deskIndex = 4
const [deskWidth, deskDepth] = originalSizes[deskIndex]
const dividerX = 0.248
const hutchFront = 0.035
export const deskSections = [
  { left: -deskWidth / 2, right: dividerX, front: deskDepth / 2 },
  { left: dividerX, right: deskWidth / 2, front: hutchFront },
]

function desk(g) {
  const c = '#bf854a:wood'
  const top = 0.748 + 0.048 / 2
  for (const x of [-0.644, dividerX, 0.644]) {
    box(g, c, x, (top + 1.81) / 2, -0.124, 0.031, 1.81 - top, 0.318)
  }
  box(g, c, -0.644, 0.371, 0, 0.031, 0.742, 0.555)
  // Enclose the lower bay at shelf depth, behind the projecting writing surface.
  const right = 0.644
  const center = (dividerX + right) / 2
  const inside = right - dividerX - 0.031
  for (const x of [dividerX, right]) box(g, c, x, 0.362, -0.124, 0.031, 0.724, 0.318)
  box(g, c, center, 0.385, hutchFront - 0.011, inside - 0.006, 0.67, 0.022, 0.003)
  box(g, c, center, 0.025, -0.135, inside, 0.05, 0.29)
  box(g, '#99653c:wood', center, 0.291, -0.277, inside, 0.482, 0.023)
  for (const { left, right, front } of deskSections) {
    const back = -deskDepth / 2
    box(g, c, (left + right) / 2, 0.748, (back + front) / 2, right - left, 0.048, front - back, 0.005)
  }
  box(g, c, 0, 1.808, -0.123, 1.32, 0.032, 0.332, 0.006)
  box(g, '#99653c:wood', 0, 1.157, -0.277, 1.294, 1.25, 0.023)
  for (let y of [1.264, 1.577]) box(g, c, -0.2, y, -0.119, 0.894, 0.028, 0.322)
  for (let y of [1.037, 1.229, 1.425]) box(g, c, 0.45, y, -0.119, 0.384, 0.024, 0.322)
  box(g, c, -0.2, 0.656, 0.169, 0.847, 0.038, 0.224, 0.007)
}
export const flatDeskIndex = 6
function flatDesk(g) {
  // 75 cm work height, with two powder-coated steel frames.
  const metal = '#343b3d:metal'
  box(g, '#f4cc91:wood', 0, 0.733, 0, 1.2, 0.034, 0.6, 0.008)
  for (const x of [-0.533, 0.533]) {
    for (const z of [-0.226, 0.226]) {
      box(g, metal, x, 0.361, z, 0.042, 0.708, 0.04, 0.004)
      cyl(g, black, x, 0.005, z, 0.018, 0.01)
    }
    for (const y of [0.026, 0.697]) box(g, metal, x, y, 0, 0.042, 0.038, 0.454, 0.004)
  }
  box(g, metal, 0, 0.688, -0.217, 1.062, 0.052, 0.032, 0.004)

  // The visible panel diagonal excludes its bezel and stand.
  const unit = (22 * 0.0254) / Math.hypot(16, 9)
  const w = 16 * unit,
    h = 9 * unit
  const display = group(g, 0, 0.75, -0.156)
  display.name = 'Monitor'
  const graphite = '#242a31:metal'
  box(display, graphite, 0, 0.008, 0, 0.232, 0.016, 0.177, 0.008)
  box(display, metal, 0, 0.13, -0.048, 0.048, 0.24, 0.031, 0.006)
  box(display, graphite, 0, 0.249, -0.024, 0.132, 0.113, 0.044, 0.012)
  box(display, '#191d24', 0, 0.246, 0.008, w + 0.016, h + 0.026, 0.027, 0.006)
  box(display, metal, 0, 0.106, 0.022, w + 0.009, 0.016, 0.003, 0.001)
  orb(display, '#95fae7', w / 2 - 0.016, 0.106, 0.024, 0.0016)
  const surface = new T.MeshBasicMaterial({ map: textures.wallpaper })
  const screen = mesh(display, new T.PlaneGeometry(w, h), surface, 0, 0.251, 0.022)
  screen.name = 'Screen'
  screen.castShadow = screen.receiveShadow = false
}

function chair(g) {
  const graphite = '#34393d',
    pad = '#23272b:linen'
  for (let i = 0; i < 5; i++) {
    let leg = group(g, 0, 0, 0, (i * 2 * PI) / 5)
    bar(leg, graphite, [0, 0.159, 0], [0, 0.079, 0.284], 0.024)
    cyl(leg, black, 0, 0.041, 0.284, 0.039, 0.049).rotation.z = PI / 2
  }
  cyl(g, black, 0, 0.297, 0, 0.044, 0.322)
  box(g, pad, 0, 0.472, 0.037, 0.506, 0.112, 0.476, 0.054)
  box(g, graphite, 0, 0.78, -0.218, 0.471, 0.55, 0.082, 0.041).rotation.x = -0.13
  box(g, '#494f51:linen', 0, 0.795, -0.183, 0.403, 0.46, 0.057, 0.028).rotation.x = -0.13
  box(g, pad, 0, 1.137, -0.235, 0.285, 0.165, 0.097, 0.047)
  bar(g, black, [0, 0.48, -0.144], [0, 1.142, -0.298], 0.025)
  for (let s of [-1, 1]) {
    wire(
      g,
      graphite,
      [
        [0, 0.536, -0.27],
        [s * 0.053, 0.694, -0.288],
        [s * 0.203, 0.875, -0.283],
        [s * 0.177, 1.014, -0.274],
      ],
      0.023,
    )
    bar(g, black, [s * 0.225, 0.438, 0], [s * 0.294, 0.67, 0.013], 0.021)
    box(g, black, s * 0.286, 0.684, 0.018, 0.068, 0.04, 0.257, 0.018)
  }
}
export function furniture(root) {
  return [bed, (g) => cabinet(g, true), couch, (g) => cabinet(g, false), desk, chair, flatDesk].map(
    (build, i) => {
      let obj = group(root)
      obj.name = names[i]
      build(obj)
      return obj
    },
  )
}
function pleat(g, c, x, y, z, w, h, n, depth, drop = 0) {
  let geo = new T.PlaneGeometry(w, h, n * 10, 14),
    p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    let u = p.getX(i) / w + 0.5,
      v = 0.5 - p.getY(i) / h,
      t = u * n * 2 * PI
    p.setXYZ(
      i,
      (u - 0.5) * w * (1 + v * 0.042),
      p.getY(i) - v * (drop * Math.sin(u * PI) + 0.009 * Math.sin(t)),
      depth * (Math.sin(t + 0.45 * v) + 0.24 * Math.cos(t * 2)),
    )
  }
  geo.computeVertexNormals()
  let m = mat(c)
  m.side = T.DoubleSide
  return mesh(g, geo, m, x, y, z)
}
function windowBay(g, L, H) {
  const a = 0.43,
    b = L - 0.94,
    w = b - a,
    x = a + w / 2,
    y = 0.57,
    h = 1.57
  box(g, pink, L / 2, y / 2, -0.06, L, y, 0.12)
  box(g, pink, L / 2, (H + h + y) / 2, -0.06, L, H - h - y, 0.12)
  for (let [m, d] of [
    [a / 2, a],
    [(b + L) / 2, L - b],
  ])
    box(g, pink, m, y + h / 2, -0.06, d, h, 0.12)
  const pts = [
    [a, 0],
    [a + 0.46, -0.39],
    [b - 0.46, -0.39],
    [b, 0],
  ]
  let shape = new T.Shape(pts.map(([u, z]) => new T.Vector2(u, -z)))
  for (let v of [y, h + y + 0.041]) {
    let ledge = mesh(
      g,
      new T.ExtrudeGeometry(shape, { depth: 0.047, bevelEnabled: false }),
      '#f2dec9',
      0,
      v - 0.047,
      0,
    )
    ledge.rotation.x = -PI / 2
  }
  const pane = new T.MeshStandardMaterial({
    color: '#e2f1f5',
    emissive: '#cfeaff',
    emissiveIntensity: 0.6,
  })
  const lace = new T.MeshStandardMaterial({
    color: '#fffaf5',
    emissive: '#ffece1',
    emissiveIntensity: 0.33,
    transparent: true,
    opacity: 0.69,
    side: T.DoubleSide,
  })
  for (let i = 0; i < 3; i++) {
    let [u, z] = pts[i],
      [u2, z2] = pts[i + 1],
      l = Math.hypot(u2 - u, z2 - z),
      seg = group(g, u, y, z, -Math.atan2(z2 - z, u2 - u))
    box(seg, pane, l / 2, h / 2, -0.02, l, h, 0.029).castShadow = false
    for (let q = 0; q <= (i === 1 ? 3 : 1); q++)
      box(seg, white, (l * q) / (i === 1 ? 3 : 1), h / 2, 0, 0.038, h, 0.06)
    box(seg, white, l / 2, 0.51, 0, l, 0.034, 0.06)
    pleat(seg, lace, l / 2, h * 0.51, 0.082, l, h * 0.989, Math.round(l * 9), 0.034).castShadow = false
  }
  box(g, '#fff1d9', x, y - 0.015, 0.01, w + 0.117, 0.054, 0.144, 0.012)
  for (let u of [a, b]) {
    pleat(g, '#fff5f6:floral', u, 1.18, 0.112, 0.405, 2.226, 7, 0.047)
    box(g, '#c28d78', u, 1.028, 0.13, 0.424, 0.075, 0.112, 0.023)
  }
  const blush = '#de99aa:linen'
  for (let u of [a + w / 4, b - w / 4]) {
    for (let i = 0; i < 4; i++)
      pleat(
        g,
        blush,
        u,
        2.21 + i * 0.033,
        0.132 + i * 0.022,
        w * 0.5,
        0.139,
        14,
        0.01,
        0.245 - i * 0.021,
      )
  }
  pleat(g, blush, L / 2, 2.266, 0.243, L - 0.04, 0.266, 42, 0.029)
  pleat(g, '#ffeff0:floral', L / 2, 2.294, 0.261, L - 0.08, 0.157, 42, 0.029)
  box(g, blush, L / 2, 2.399, 0.12, L, 0.042, 0.294, 0.01)
}
function door(g, l, H, c, w, entrance, base, angle) {
  const h = 2.05
  for (let [x, d] of [
    [0, c - w / 2],
    [c + w / 2, l - c - w / 2],
  ]) {
    box(g, pink, x + d / 2, H / 2, -0.06, d, H, 0.12)
    box(g, maple, x + d / 2, 0.048, 0.013, d, 0.096, 0.026)
  }
  box(g, pink, c, h + (H - h) / 2, -0.06, w, H - h, 0.12)
  for (let s of [-1, 1])
    box(g, maple, c + s * (w / 2 + 0.012), h / 2, entrance ? -0.03 : 0.004, 0.063, h, 0.172, 0.005)
  box(g, maple, c, h + 0.022, entrance ? -0.03 : 0.004, w + 0.091, 0.069, 0.171, 0.006)
  box(g, '#cfb698', c, 0.009, -0.055, w, 0.018, 0.146)
  if (entrance) {
    let hinge = group(base, c - w / 2 + 0.028, 0, 0.06, (-angle * PI) / 180)
    hinge.name = 'Entry door hinge'
    hinge.userData.length = w - 0.055
    let slab = group(hinge, 0, 0, -0.021)
    slab.name = 'Entry door'
    box(slab, maple, (w - 0.055) / 2, 1.034, 0, w - 0.055, 2.022, 0.041, 0.007)
    for (let s of [-1, 1]) orb(slab, brass, w - 0.121, 0.938, 0.056 * s, 0.037)
    box(slab, walnut, w / 2 - 0.028, 1.586, 0.024, 0.155, 0.051, 0.01)
    for (let y of [0.24, 1.02, 1.82]) cyl(hinge, brass, 0, y, 0, 0.011, 0.09)
    return hinge
  }
}
function art(g, x) {
  box(g, walnut, x, 1.66, 0.031, 0.94, 0.795, 0.059)
  box(g, brass, x, 1.66, 0.062, 0.928, 0.78, 0.021)
  box(g, '#fff4dc', x, 1.66, 0.074, 0.875, 0.73, 0.008)
  box(g, '#ffffff:rose', x, 1.66, 0.08, 0.757, 0.624, 0.008)
}
// Estimated from the strip of wall between the headboard wall and the door trim.
export const ensuite = {
  start: 0.155,
  width: 0.79,
  get center() {
    return this.start + this.width / 2
  },
}
export function room(root, { W, D, E, C, door: angle = 21 }) {
  const H = 2.45,
    K = D - C,
    L = W + E,
    A = 0.8
  let shell = group(root),
    walls = [],
    segments = [],
    hinge
  shell.name = 'Bedroom'
  const poly = [
    [A, 0],
    [W, 0],
    [W, K],
    [L, K],
    [L, D],
    [0, D],
    [0, A],
  ]
  const shape = new T.Shape(poly.map(([u, z]) => new T.Vector2(u, -z)))
  let floor = mesh(
    shell,
    new T.ExtrudeGeometry(shape, { depth: 0.123, bevelEnabled: false }),
    '#fcf7f2:floor',
    0,
    -0.123,
    0,
  )
  floor.rotation.x = -PI / 2
  floor.castShadow = false
  poly.forEach(([x, z], i) => {
    const [a, b] = poly[(i + 1) % poly.length],
      r = -Math.atan2(b - z, a - x),
      l = Math.hypot(a - x, b - z)
    let g = group(shell, x, 0, z, r),
      base = group(shell, x, 0, z, r)
    g.name = ['Headboard wall', 'Ensuite', 'Alcove', 'Closet', 'Bay window', 'Desk wall', 'Entry'][i]
    walls.push(g)
    segments.push({ x, z, r, l })
    if (i === 1 || i === 6) {
      let entry = i === 6,
        c = entry ? l / 2 : ensuite.center,
        w = entry ? 0.885 : ensuite.width
      const leaf = door(g, l, H, c, w, entry, base, angle)
      if (entry) hinge = leaf
      for (let [q, d] of [
        [0, c - w / 2],
        [c + w / 2, l - c - w / 2],
      ])
        box(base, pink, q + d / 2, 0.055, -0.06, d, 0.11, 0.12)
      box(base, maple, c, 0.009, -0.059, w, 0.018, 0.144)
    } else {
      box(base, pink, l / 2, 0.055, -0.06, l, 0.11, 0.12)
      if (i === 4) windowBay(g, l, H)
      else if (i === 3) {
        box(g, pink, l / 2, 2.251, -0.069, l, 0.398, 0.14)
        box(g, '#d8afbd', l / 2, 1.106, -0.65, l, 2.212, 0.095)
        box(g, '#d7baa1', l / 2, -0.047, -0.316, l, 0.094, 0.64)
        for (let s of [-1, 1]) {
          box(g, pink, l / 2 + s * (l / 2 - 0.04), 1.139, -0.334, 0.08, 2.278, 0.67)
          let door = group(g, l / 2 + s * (l / 2 - 0.06), 0, 0, s * 0.98)
          box(door, maple, -s * 0.165, 1.016, 0, 0.33, 2.021, 0.033, 0.006)
          box(door, maple, -s * 0.182, 1.016, -0.045, 0.338, 2.021, 0.031, 0.005)
          orb(door, brass, -s * 0.28, 0.942, 0.029, 0.019)
        }
        box(g, maple, l / 2, 0.958, -0.353, l - 0.14, 0.036, 0.49)
        box(g, maple, l * 0.77, 0.48, -0.353, 0.028, 0.958, 0.49)
        for (let y of [0.891, 1.966]) {
          bar(g, brass, [0.06, y, -0.293], [y > 1 ? l - 0.06 : l * 0.77, y, -0.293], 0.017)
          for (let t of [0.33, 0.65, 0.68]) {
            let x = t * l
            wire(
              g,
              walnut,
              [
                [x - 0.017, y - 0.062, -0.27],
                [x, y + 0.022, -0.292],
                [x, y - 0.085, -0.295],
                [x, y - 0.193, -0.491],
                [x, y - 0.203, -0.297],
                [x, y - 0.193, -0.096],
                [x, y - 0.085, -0.295],
              ],
              0.007,
            )
          }
        }
      } else box(g, pink, l / 2, H / 2, -0.06, l, H, 0.12)
      if (i !== 3) box(g, maple, l / 2, 0.05, 0.012, l, 0.1, 0.024, 0.006)
      if (i === 0) {
        art(g, l * 0.45)
        box(g, '#e6d5c1', 0.261, 1.144, 0.025, 0.155, 0.167, 0.041, 0.013)
        box(g, '#887f71', 0.261, 1.167, 0.049, 0.105, 0.053, 0.016)
      }
    }
    if (i !== 3) box(g, '#fff4ed', l / 2, H + 0.009, -0.06, l + 0.018, 0.018, 0.13)
  })
  return { shell, walls, segments, hinge }
}
export function place(objects, state) {
  objects.forEach((obj, i) => {
    let { x, z, a, w, d, show } = state.items[i],
      [baseW, baseD] = originalSizes[i]
    obj.position.set(x, 0, z)
    obj.rotation.y = (a * PI) / 180
    obj.scale.set(w / baseW, 1, d / baseD)
    if (i === flatDeskIndex) {
      // Counter the parent's scale to keep the monitor at its physical size.
      const display = obj.getObjectByName('Monitor')
      display.scale.set(baseW / w, 1, baseD / d)
      display.position.z = -Math.min(0.26 * d, d / 2 - 0.105) / obj.scale.z
    }
    obj.visible = show
  })
}
