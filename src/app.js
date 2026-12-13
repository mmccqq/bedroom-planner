import { createRuler } from './ruler.js'
import { footprint, clearanceReports, sections } from './clearance.js'
import { encodeLayout, decodeLayout } from './share.js'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import {
  ready,
  room,
  names,
  initial,
  originalSizes,
  flatDeskIndex,
  furniture,
  place,
  ensuite,
} from './model.js'
const $ = (id) => document.getElementById(id),
  paths = {
    share: 'M9 15 15 9M11 6 14 3A5 5 0 0 1 21 10L18 13M13 18 10 21A5 5 0 0 1 3 14L6 11',
    cube: 'M12 2 22 7.5V17L12 22 2 17V7.5ZM2 7.5 12 13 22 7.5M12 13V22M7 5 17 10.3',
    plan: 'M3 3H21V21H3ZM3 13H9M13 13H16V3M16 13V16',
    undo: 'M9 4 3 10 9 16M3 10H15A6 6 0 0 1 21 16V19',
    redo: 'M15 4 21 10 15 16M21 10H9A6 6 0 0 0 3 16V19',
    download: 'M12 3V15M7 10 12 15 17 10M4 15V20H20V15',
    save: 'M4 3H16L21 8V21H3V3ZM8 3V9H16V3M8 21V14H16V21',
    minus: 'M5 12H19',
    plus: 'M5 12H19M12 5V19',
    fit: 'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
    view: 'M3 4H21V20H3ZM12 4V20M3 11H21',
    move: 'M12 2V22M2 12H22M8 6 12 2 16 6M8 18 12 22 16 18M6 8 2 12 6 16M18 8 22 12 18 16',
    mouse: 'M5 9A7 7 0 0 1 19 9V15A7 7 0 0 1 5 15ZM12 6V10',
    orbit: 'M5 8C-5 15 12 21 20 15C26 10 15 6 8 8M11 4 7 8 11 11',
    reset: 'M3 4V10H9M3 10A9 9 0 1 1 5 18',
    rotate: 'M21 4V10H15M21 10A9 9 0 1 0 19 18',
    ruler: 'M2 16 16 2 22 8 8 22ZM6 12 9 15M10 8 12 10M14 4 17 7',
    eye: 'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12 3 3 0 1 1 15 12',
    off: 'M3 3 21 21M5 8 2 12Q8 20 15 18M10 6Q17 4 22 12L19 16',
  }
const icon = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[k] + '"/></svg>'
const dataTag = $('layout'),
  template = '<!doctype html>' + document.documentElement.outerHTML
document.querySelectorAll('[data-i]').forEach((o) => {
  o.insertAdjacentHTML('afterbegin', icon(o.dataset.i))
  if (o.title) o.setAttribute('aria-label', o.title)
})
let state = decodeLayout(location.hash) || JSON.parse(dataTag.textContent) || structuredClone(initial),
  sel = -1,
  undo = [],
  redo = [],
  mode = 'orbit',
  yaw = 0.52,
  el = 0.67,
  zoom = 1,
  pan = new T.Vector3(),
  drag = null,
  active = new Map()
const V = T.Vector3,
  PI = Math.PI,
  round = (n) => Math.round(n * 100) / 100,
  cm = (n) => Math.round(n * 100),
  clamp = (v, l, h) => Math.min(Math.max(l, v), h)
const scene = new T.Scene(),
  root = new T.Group(),
  camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 80),
  canvas = $('scene'),
  stage = $('stage')
scene.add(root)
let render,
  space,
  goods,
  light,
  shade,
  indicator,
  ambient = [],
  frame = 0,
  oldDims = ''
const DOOR = -2,
  rad = PI / 180
const guide = new T.Group(),
  pull = new T.Group()
const arc = new T.Line(
  new T.BufferGeometry(),
  new T.LineDashedMaterial({
    color: 0x207662,
    dashSize: 0.052,
    gapSize: 0.033,
    depthTest: false,
    transparent: true,
    opacity: 0.85,
  }),
)
arc.renderOrder = 90
const grip = new T.Mesh(
  new T.CylinderGeometry(0.075, 0.075, 0.025, 32),
  new T.MeshBasicMaterial({ color: 0x126353, depthTest: false, transparent: true }),
)
const dot = new T.Mesh(
  new T.CylinderGeometry(0.033, 0.033, 0.026, 32),
  new T.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true }),
)
grip.renderOrder = 91
dot.renderOrder = 92
pull.add(grip, dot)
guide.add(arc, pull)
scene.add(guide)
const pivot = new V()
function swingPoint(degrees, r) {
  const a = (degrees - 45) * rad
  return new V(pivot.x + r * Math.cos(a), 0.035, pivot.z + r * Math.sin(a))
}
function setDoor(degrees) {
  state.door = clamp(Math.round(degrees), 0, 135)
  space.hinge.rotation.y = -state.door * rad
  pull.position.copy(swingPoint(state.door, space.hinge.userData.length))
  $('angle').value = state.door
  $('degrees').textContent = state.door + '°'
  $('angle').setAttribute('aria-valuetext', state.door + ' degrees')
  $('closeDoor').disabled = state.door === 0
  $('openDoor').disabled = state.door === 135
}
function swingRisk(x, z, u, v) {
  // Separating axes for the door leaf and an axis-aligned furniture footprint.
  const h = space.hinge.userData.length / 2,
    t = 0.021
  for (let deg = state.door; deg >= 0; deg--) {
    const a = (deg - 45) * rad,
      c = Math.cos(a),
      s = Math.sin(a)
    const dx = x - pivot.x - h * c - t * s,
      dz = z - pivot.z - h * s + t * c
    const C = Math.abs(c),
      S = Math.abs(s)
    if (
      Math.abs(dx) <= u + h * C + t * S &&
      Math.abs(dz) <= v + h * S + t * C &&
      Math.abs(dx * c + dz * s) <= h + u * C + v * S &&
      Math.abs(dz * c - dx * s) <= t + u * S + v * C
    )
      return true
  }
  return false
}
function lights(s) {
  const sky = new T.HemisphereLight(0xfffaf7, 0xe9dcdf, 1.66)
  s.add(sky)
  let sun = new T.DirectionalLight(0xfff5e5, 1.85)
  sun.position.set(3, 7, 5)
  s.add(sun)
  let fill = new T.DirectionalLight(0xe3f2ff, 0.63)
  fill.position.set(-5, 3, -4)
  s.add(fill)
  return sun
}
function soft(w, d, a, c = '#371d12', blur = 17, parts = [[0, 0, w / 2, d / 2]]) {
  const can = document.createElement('canvas')
  can.width = can.height = 256
  let ct = can.getContext('2d')
  ct.filter = 'blur(' + blur + 'px)'
  ct.fillStyle = c
  ct.beginPath()
  for (const [x, z, u, v] of parts) {
    ct.rect(128 + ((x - u) * 144) / w, 128 + ((z - v) * 144) / d, (288 * u) / w, (288 * v) / d)
  }
  ct.fill()
  const t = new T.CanvasTexture(can)
  t.colorSpace = T.SRGBColorSpace
  let o = new T.Mesh(
    new T.PlaneGeometry((w * 256) / 144, (d * 256) / 144),
    new T.MeshBasicMaterial({ transparent: true, opacity: a, map: t, depthWrite: false }),
  )
  o.rotation.x = -PI / 2
  return o
}
function thumb(obj, i) {
  let sc = new T.Scene(),
    cam = camera.clone(),
    o = obj.clone()
  sc.add(o)
  lights(sc)
  let b = new T.Box3().setFromObject(o),
    p = b.getCenter(new V()),
    r = [1.51, 0.895, 0.93, 1.08, 1.12, 0.716, 0.8][i]
  cam.position.copy(p).add(new V(5, 3.4, 8))
  cam.lookAt(p)
  Object.assign(cam, { left: -r * 1.13, right: r * 1.13, top: r, bottom: -r })
  cam.updateProjectionMatrix()
  render.render(sc, cam)
  return canvas.toDataURL()
}
function setup() {
  render = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true })
  render.setSize(176, 156, false)
  goods = furniture(root)
  goods.forEach((o, i) => {
    let row = document.createElement('div')
    row.className = 'row'
    row.innerHTML =
      '<button class="obj"><img alt="" src="' +
      thumb(o, i) +
      '"><span>' +
      names[i] +
      '<small></small></span></button><button class="square eye"></button>'
    $('list').append(row)
    row.firstChild.onclick = () => {
      if (ruler.enabled) ruler.setEnabled(false)
      sel = sel === i ? -1 : i
      update()
    }
    row.lastChild.onclick = () => {
      let it = state.items[i]
      change(() => (it.show = !it.show))
    }
    let [w, d] = originalSizes[i],
      sh = soft(w, d, 0.46, '#371d12', 17, sections(i, { x: 0, z: 0, a: 0, w, d }))
    sh.position.y = 0.007
    scene.add(sh)
    ambient.push(sh)
  })
  render.setPixelRatio(Math.min(devicePixelRatio, 2))
  render.shadowMap.enabled = true
  render.shadowMap.type = T.PCFSoftShadowMap
  let key = lights(scene)
  key.position.set(5.5, 9, 5.5)
  key.target.position.set(2.5, 0, 1.8)
  scene.add(key.target)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, {
    left: -4.9,
    right: 4.9,
    top: 4.9,
    bottom: -4.9,
    near: 0.5,
    far: 18,
  })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias = -0.00027
  key.shadow.normalBias = 0.018
  light = new T.PointLight(0xffb657, 0.99, 1.42, 1.72)
  scene.add(light)
  indicator = new T.Group()
  scene.add(indicator)
  const m = new T.MeshBasicMaterial({
    color: 0x148c78,
    depthTest: false,
    transparent: true,
    opacity: 0.94,
  })
  for (let a of [-1, 1])
    for (let b of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        let strip = new T.Mesh(new T.BoxGeometry(k ? 0.021 : 0.16, 0.012, k ? 0.16 : 0.021), m)
        strip.position.set(a * (k ? 0.5 : 0.43), 0.026, b * (k ? 0.43 : 0.5))
        strip.renderOrder = 99
        indicator.add(strip)
      }
    }
  new ResizeObserver(() => {
    render.setSize(stage.clientWidth, stage.clientHeight, false)
    schedule()
  }).observe(stage)
  $('loading').hidden = true
  update()
  const params = new URLSearchParams(location.search)
  const initialView = params.get('view')
  if (['window', 'plan'].includes(initialView)) view(initialView)
  if (params.get('measure') === '1') ruler.setEnabled(true)
}
function rebuild() {
  let dims = [state.W, state.D, state.E, state.C].join(',')
  if (dims === oldDims) return
  oldDims = dims
  if (space) {
    space.shell.traverse((o) => {
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose()
    })
    root.remove(space.shell)
    scene.remove(shade)
    shade.traverse((o) => {
      if (o.material) {
        o.material.map?.dispose()
        o.material.dispose()
        o.geometry.dispose()
      }
    })
  }
  space = room(root, state)
  space.hinge.getWorldPosition(pivot)
  arc.geometry.dispose()
  arc.geometry = new T.BufferGeometry().setFromPoints(
    Array.from({ length: 136 }, (_, i) => swingPoint(i, space.hinge.userData.length)),
  )
  arc.computeLineDistances()
  shade = new T.Group()
  scene.add(shade)
  let { W, D, E, C } = state
  for (let [x, z, w, d] of [
    [W / 2, D / 2, W, D],
    [W + E / 2, D - C / 2, E, C],
  ]) {
    let o = soft(w + 0.2, d + 0.2, 0.27, '#423321', 9)
    o.position.set(x, -0.146, z + 0.065)
    shade.add(o)
  }
  space.segments.forEach(({ x, z, r, l }) => {
    let o = soft(l, 0.18, 0.205, '#482320', 21)
    o.position.set(x + (Math.cos(r) * l) / 2, 0.005, z - (Math.sin(r) * l) / 2)
    o.rotation.order = 'YXZ'
    o.rotation.y = r
    shade.add(o)
  })
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(draw)
}
function draw() {
  frame = 0
  let { W, D, E, C } = state,
    L = W + E,
    asp = stage.clientWidth / stage.clientHeight
  let top = mode === 'plan',
    phi = top ? PI / 2 - 0.0001 : el,
    t = top ? 0 : yaw
  let vec = new V(Math.sin(t) * Math.cos(phi), Math.sin(phi), Math.cos(t) * Math.cos(phi))
  const center = new V(L / 2, top ? 0 : 0.92, D / 2)
  camera.position.copy(center).addScaledVector(vec, 23)
  camera.lookAt(center)
  camera.updateMatrixWorld()
  const corners = []
  space.segments.forEach(({ x, z, r, l }, i) => {
    const visible =
      !top &&
      Math.cos(t - r) > 0.035 &&
      !(i === 2 && Math.sin(t) > 0.05) &&
      !(i === 1 && Math.cos(t) < -0.7)
    space.walls[i].visible = visible
    for (let h of [0, visible ? 2.48 : 0])
      for (let u of [0, l]) {
        let inset = visible && i === 3 ? 0.68 : visible && i === 4 ? 0.26 : 0
        corners.push(
          new V(
            x + Math.cos(r) * u - inset * Math.sin(r),
            h,
            z - Math.sin(r) * u - inset * Math.cos(r),
          ).applyMatrix4(camera.matrixWorldInverse),
        )
      }
  })
  let b = new T.Box3().setFromPoints(corners),
    size = b.getSize(new V()),
    mid = b.getCenter(new V()),
    k =
      Math.max(
        (size.x * (top ? 1.33 : 1.14)) / asp,
        size.y * (stage.clientHeight < 480 ? 1.55 : top ? 1.52 : 1.31),
      ) / zoom
  camera.translateX(mid.x)
  camera.translateY(mid.y - 0.012 * k)
  camera.position.add(pan)
  Object.assign(camera, { left: (-k * asp) / 2, right: (k * asp) / 2, top: k / 2, bottom: -k / 2 })
  camera.updateProjectionMatrix()
  guide.visible = top
  render.render(scene, camera)
  ruler.sync()
  const labels = $('labels')
  labels.hidden = !top
  if (top) {
    const pts = [
      [0.2, 0.2, 'Entry'],
      [W, ensuite.center, 'Ensuite'],
      [L, D - C / 2, 'Closet'],
      [L / 2, D, 'Bay window'],
      [L / 2, -0.27, cm(L) + ' cm'],
      [-0.28, D / 2, cm(D) + ' cm'],
    ]
    pts.forEach(([x, z, text], i) => {
      const p = new V(x, 0.02, z).project(camera),
        el = labels.children[i]
      el.textContent = text
      el.style.left = (p.x + 1) * 50 + '%'
      el.style.top = (1 - p.y) * 50 + '%'
    })
  }
}
function bound(it) {
  let [u, v] = footprint(it),
    { W, D, E, C } = state
  it.x = clamp(it.x, u, W + E - u)
  it.z = clamp(it.z, v, D - v)
  if (it.x + u > W && it.z - v < D - C) {
    if (it.x + u - W < D - C - it.z + v || 2 * v > C) it.x = W - u
    else it.z = D - C + v
  }
  if (it.x - u + it.z - v < 0.8) {
    let delta = 0.8 - it.x + u - it.z + v
    it.x += Math.min(delta / 2, W - it.x - u)
    it.z = clamp(0.8 + u + v - it.x, v, D - v)
    it.x = Math.max(it.x, 0.8 + u + v - it.z)
  }
  it.x = Math.round(it.x * 1000) / 1000
  it.z = Math.round(it.z * 1000) / 1000
}
function problems() {
  const reports = clearanceReports(state, swingRisk)
  $('warning').hidden = !reports.length
  $('warning').textContent = reports[0] || ''
}
function refresh() {
  if (ruler.enabled) ruler.clear()
  setDoor(state.door ?? 21)
  place(goods, state)
  goods.forEach((obj, i) => {
    let sh = ambient[i]
    sh.position.set(obj.position.x, 0.008, obj.position.z)
    sh.rotation.order = 'YXZ'
    sh.rotation.y = obj.rotation.y
    sh.scale.set(obj.scale.x, obj.scale.z, 1)
    sh.visible = obj.visible
  })
  light.position.copy(goods[1].position)
  light.position.y = 1.24
  light.visible = goods[1].visible
  let it = state.items[sel]
  indicator.visible = !!it?.show
  if (it) {
    let [u, v] = footprint(it)
    indicator.position.set(it.x, 0, it.z)
    indicator.scale.set(u * 2 + 0.09, 1, v * 2 + 0.09)
  }
  problems()
  schedule()
}
function update() {
  rebuild()
  refresh()
  $('undo').disabled = !undo.length
  $('redo').disabled = !redo.length
  let { W, D, E, C, items } = state
  $('size').textContent =
    (W * D + E * C - 0.32).toFixed(1) +
    ' m²  ·  ' +
    Math.round((W * D + E * C - 0.32) * 10.764) +
    ' sq ft'
  items.forEach(({ w, d, show }, i) => {
    let row = $('list').children[i]
    row.className = 'row' + (sel === i ? ' active' : '') + (show ? '' : ' off')
    row.querySelector('small').textContent = cm(w) + ' × ' + cm(d) + ' cm'
    let eye = row.lastChild
    eye.innerHTML = icon(show ? 'eye' : 'off')
    eye.title = (show ? 'Hide ' : 'Show ') + names[i]
    eye.setAttribute('aria-label', eye.title)
  })
  $('edit').hidden = sel < 0
  if (sel >= 0) {
    $('which').textContent = names[sel]
    $('width').min = sel === flatDeskIndex ? 52 : 25
    $('width').value = cm(items[sel].w)
    $('depth').value = cm(items[sel].d)
  }
}
function record(last) {
  if (JSON.stringify(last) !== JSON.stringify(state)) {
    undo.push(last)
    if (undo.length > 120) undo.shift()
    redo = []
  }
  update()
}
function change(f) {
  let last = structuredClone(state)
  f()
  record(last)
}
function history(from, to) {
  if (!from.length) return
  to.push(state)
  state = from.pop()
  update()
}
let priorAngle = null
$('angle').oninput = (e) => {
  priorAngle ??= structuredClone(state)
  setDoor(+e.target.value)
  problems()
  schedule()
}
$('angle').onchange = () => {
  if (priorAngle) {
    let before = priorAngle
    priorAngle = null
    record(before)
  }
}
$('openDoor').onclick = () => change(() => (state.door = 135))
$('closeDoor').onclick = () => change(() => (state.door = 0))
$('undo').onclick = () => history(undo, redo)
$('redo').onclick = () => history(redo, undo)
$('reset').onclick = () =>
  change(() => {
    state = structuredClone(initial)
    sel = -1
    view('orbit')
  })
function edit(f) {
  if (sel >= 0)
    change(() => {
      let item = state.items[sel]
      f(item)
      bound(item)
    })
}
$('rotate').onclick = () => edit((it) => (it.a = (it.a + 270) % 360))
for (let [key, id] of [
  ['w', 'width'],
  ['d', 'depth'],
])
  $(id).onchange = () =>
    edit((it) => {
      if ($(id).checkValidity() && $(id).value) it[key] = Math.min(+$(id).value / 100, state.D, state.W)
    })
$('dimensions').onclick = () => {
  for (let id of 'WDEC') $(id).value = cm(state[id])
  $('D').oninput()
  $('dialog').showModal()
}
$('D').oninput = () => ($('C').max = Math.min(500, +$('D').value - 120))
$('cancel').onclick = () => $('dialog').close()
$('roomform').onsubmit = (e) => {
  e.preventDefault()
  $('dialog').close()
  change(() => {
    let prev = { ...state }
    for (let id of 'WDEC') state[id] = +$(id).value / 100
    for (let it of state.items) {
      if (it.z > prev.D / 2) it.z += state.D - prev.D
      if (it.x > prev.W / 2) it.x += state.W - prev.W + (it.x > prev.W ? state.E - prev.E : 0)
      it.w = Math.min(it.w, state.W, state.D)
      it.d = Math.min(it.d, state.W, state.D)
      bound(it)
    }
    zoom = 1
    pan.set(0, 0, 0)
  })
}
function view(key) {
  if ((mode === 'plan') !== (key === 'plan')) ruler.clear()
  mode = key
  zoom = 1
  pan.set(0, 0, 0)
  yaw = key === 'window' ? -PI + 0.51 : 0.52
  el = key === 'window' ? 0.67 : 0.67
  for (let id of ['orbit', 'plan', 'window']) $(id).classList.toggle('on', key === id)
  $('dragtip').innerHTML =
    icon(key === 'plan' ? 'move' : 'orbit') +
    (key === 'plan' ? 'Drag floor to pan' : 'Drag floor to orbit')
  schedule()
}
for (let id of ['orbit', 'plan', 'window']) $(id).onclick = () => view(id)
function magnify(k) {
  zoom = clamp(k, 0.58, 4)
  schedule()
}
$('in').onclick = () => magnify(zoom * 1.17)
$('out').onclick = () => magnify(zoom / 1.17)
$('fit').onclick = () => view(mode)
canvas.onwheel = (e) => {
  e.preventDefault()
  magnify(zoom * Math.exp(-e.deltaY * 0.0015))
}
let ray = new T.Raycaster()
const ruler = createRuler({
  canvas,
  camera,
  root,
  ray,
  cast,
  sceneData: () => ({
    plan: mode === 'plan',
    state,
    space,
    door: [pivot, pull.position],
  }),
})
$('measure').onclick = () => {
  if (drag || !space) return
  if (!ruler.enabled && sel >= 0) {
    sel = -1
    update()
  }
  ruler.setEnabled(!ruler.enabled)
}

function cast(e) {
  let r = canvas.getBoundingClientRect()
  ray.setFromCamera(
    { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((e.clientY - r.top) / r.height) * 2 },
    camera,
  )
}
let doorHit
function pick(e) {
  cast(e)
  let targets = goods.filter((o) => o.visible).concat(space.hinge)
  if (mode === 'plan') {
    const handle = ray.intersectObjects([pull], true)[0]
    if (handle) {
      doorHit = handle.point
      return DOOR
    }
  }
  let hit = ray.intersectObjects(targets, true)[0]
  if (!hit) return -1
  let node = hit.object
  while (node && node.parent !== root) {
    if (node === space.hinge || node === pull) {
      doorHit = hit.point
      return DOOR
    }
    node = node.parent
  }
  return goods.indexOf(node)
}
function bearing(p) {
  return Math.atan2(p.z - pivot.z, p.x - pivot.x) / rad
}
function floor(e) {
  cast(e)
  return ray.ray.intersectPlane(new T.Plane(new V(0, 1, 0), 0), new V())
}
function dist() {
  let [a, b] = [...active.values()]
  return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
}
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onpointerdown = (e) => {
  canvas.focus()
  canvas.setPointerCapture(e.pointerId)
  active.set(e.pointerId, e)
  if (active.size > 1) {
    if (drag?.measure) ruler.cancel()
    if (drag?.i >= 0 || drag?.i === DOOR) record(drag.last)
    drag = { pinch: dist(), z: zoom }
    return
  }
  if (ruler.enabled && !e.shiftKey && e.button === 0 && ruler.begin(e)) {
    drag = { measure: true, x: e.clientX, y: e.clientY }
    return
  }
  let move = e.shiftKey || e.button !== 0,
    i = move || ruler.enabled ? -1 : pick(e)
  drag = {
    i,
    last: structuredClone(state),
    x: e.clientX,
    y: e.clientY,
    p: floor(e),
    pan: pan.clone(),
    yaw,
    el,
    move,
  }
  if (i === DOOR) {
    drag.plane = new T.Plane(new V(0, 1, 0), -doorHit.y)
    drag.bearing = bearing(doorHit)
  }
  if (i >= 0) {
    sel = i
    update()
    let row = $('list').children[i]
    if (innerWidth <= 760) $('list').scrollLeft = Math.max(0, row.offsetLeft - 24)
  }
  canvas.style.cursor = 'grabbing'
}
canvas.onpointermove = (e) => {
  if (!drag) {
    if (ruler.enabled) return ruler.move(e)
    let i = pick(e)
    canvas.style.cursor = i === DOOR ? 'pointer' : i >= 0 ? 'move' : 'grab'
    return
  }
  active.set(e.pointerId, e)
  if (drag.pinch) {
    if (active.size >= 2) magnify((drag.z * dist()) / drag.pinch)
    return
  }
  let dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  if (!drag.moved && Math.hypot(dx, dy) < 3) return
  drag.moved = true
  if (drag.measure) return ruler.move(e)
  if (drag.i === DOOR) {
    cast(e)
    const p = ray.ray.intersectPlane(drag.plane, new V())
    if (!p || Math.hypot(p.x - pivot.x, p.z - pivot.z) < 0.04) return
    let change = ((bearing(p) - drag.bearing + 540) % 360) - 180
    setDoor(drag.last.door + change)
    problems()
    schedule()
  } else if (drag.i >= 0) {
    let delta = floor(e).sub(drag.p),
      it = state.items[drag.i],
      prev = drag.last.items[drag.i]
    it.x = round(prev.x + delta.x)
    it.z = round(prev.z + delta.z)
    bound(it)
    refresh()
  } else if (mode === 'plan' || drag.move) {
    let k = (2 * camera.top) / stage.clientHeight
    pan.copy(drag.pan).add(new V(-dx * k, dy * k, 0).applyQuaternion(camera.quaternion))
    schedule()
  } else {
    yaw = drag.yaw - dx * 0.008
    el = clamp(drag.el + dy * 0.006, 0.19, 1.45)
    schedule()
  }
}
function finish(e) {
  active.delete(e.pointerId)
  if (!drag) return
  if (drag.pinch && active.size) return
  if (drag.measure) ruler.finish(e, drag.moved)
  else if (drag.i === DOOR) {
    if (e.type === 'pointercancel') state.door = drag.last.door
    else if (!drag.moved) state.door = state.door >= 90 ? 0 : 135
    record(drag.last)
  } else if (drag.i >= 0) record(drag.last)
  else if (!drag.moved && !drag.pinch && !ruler.enabled) {
    sel = -1
    update()
  }
  drag = null
  canvas.style.cursor = ruler.enabled ? 'crosshair' : 'grab'
}
canvas.onpointerup = canvas.onpointercancel = finish
window.addEventListener('keydown', (e) => {
  if (
    $('sharing').open ||
    $('dialog').open ||
    (e.target.tagName === 'INPUT' && e.target.id !== 'angle') ||
    drag
  )
    return
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    $(e.shiftKey ? 'redo' : 'undo').click()
    return
  }
  if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'm') {
    $('measure').click()
    return
  }
  if (ruler.enabled && e.key === 'Escape') return ruler.setEnabled(false)
  if (e.target.id === 'angle') return
  if (e.key === 'Escape') {
    sel = -1
    update()
  }
  if (sel < 0) return
  if (e.key.toLowerCase() === 'r') $('rotate').click()
  const dir = { ArrowUp: [0, -1], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowRight: [1, 0] }[e.key]
  if (dir) {
    e.preventDefault()
    let n = e.shiftKey ? 0.1 : 0.01,
      t = mode === 'plan' ? 0 : (Math.round(yaw / (PI / 2)) * PI) / 2
    edit((it) => {
      it.x = round(it.x + n * (dir[0] * Math.cos(t) + dir[1] * Math.sin(t)))
      it.z = round(it.z + n * (dir[1] * Math.cos(t) - dir[0] * Math.sin(t)))
    })
  }
})
const hosted = 'https://mmccqq.github.io/bedroom-planner/'
$('share').onclick = () => {
  const base = location.protocol === 'file:' ? hosted : location.origin + location.pathname
  $('link').value = base + encodeLayout(state)
  $('copyLink').textContent = 'Copy link'
  $('sharing').showModal()
  $('link').select()
}
$('link').onclick = () => $('link').select()
$('copyLink').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('link').value)
    $('copyLink').textContent = 'Copied!'
  } catch {
    $('link').select()
    $('copyLink').textContent = 'Copy manually'
  }
}
window.addEventListener('hashchange', () => {
  const shared = decodeLayout(location.hash)
  if (shared && !drag)
    change(() => {
      state = shared
      sel = -1
      view('orbit')
    })
})
function download(data, type, name) {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
$('save').onclick = () =>
  download(
    template.replace(
      dataTag.outerHTML,
      () => '<script id="layout" type="application/json">' + JSON.stringify(state) + '</scr' + 'ipt>',
    ),
    'text/html;charset=utf-8',
    'My bedroom.html',
  )
$('export').onclick = async () => {
  $('export').disabled = true
  try {
    let model = root.clone()
    model.children.find((o) => o.name === 'Bedroom').children.forEach((o) => (o.visible = true))
    download(
      await new GLTFExporter().parseAsync(model, { binary: true }),
      'model/gltf-binary',
      'My bedroom.glb',
    )
  } catch (e) {
    $('loading').hidden = false
    $('loading').textContent = 'Export failed. ' + e.message
  } finally {
    $('export').disabled = false
  }
}
ready.then(setup).catch((e) => {
  $('loading').textContent = 'Open this file in a browser with WebGL 2 enabled. ' + e.message
  console.error(e)
})
