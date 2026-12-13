import { Vector3, Vector2, Plane } from 'three'
import { planEdges, snapPlan, snapSurface, lengthText } from './measure.js'
import { sections } from './clearance.js'
import { ensuite } from './model.js'

export function createRuler({ canvas, camera, root, sceneData, cast, ray }) {
  const $ = (id) => document.getElementById(id)
  const toggle = $('measure'),
    controls = $('rulerControls'),
    layer = $('marks'),
    snap = $('snap')
  const level = new Plane(new Vector3(0, 1, 0), 0)
  let enabled = false,
    points = [],
    preview = null,
    edges = [],
    surfaces = [],
    gesture = null
  const project = (p) => {
    const q = p.clone().project(camera)
    return new Vector2(((1 + q.x) * canvas.clientWidth) / 2, ((1 - q.y) * canvas.clientHeight) / 2)
  }
  const pointer = (e) => {
    const bounds = canvas.getBoundingClientRect()
    return new Vector2(e.clientX - bounds.left, e.clientY - bounds.top)
  }
  const snapOn = () => snap.getAttribute('aria-pressed') === 'true'
  function sample(e, anchor) {
    cast(e)
    const radius = Math.min(
      0.09,
      ((e.pointerType === 'touch' ? 13 : 8) * 2 * camera.top) / canvas.clientHeight,
    )
    if (sceneData().plan) {
      const p = ray.ray.intersectPlane(level, new Vector3())
      if (!p) return null
      return snapOn() ? snapPlan(p, edges, radius, anchor) : p
    }
    const hit = ray.intersectObjects(surfaces, false)[0]
    if (!hit) return null
    return snapOn() ? snapSurface(hit, Math.min(radius, 0.055)) : hit.point
  }
  function render() {
    if (!enabled) return
    const a = points[0] || preview,
      b = points[1] || (points.length ? preview : null)
    const line = $('measureLine'),
      label = $('reading')
    const start = a && project(a),
      end = b && project(b)
    const show = !!(b && a.distanceTo(b) > 0.0005)
    const plan = sceneData().plan
    $('measureHint').textContent =
      (plan ? 'Floor' : '3D') + ' · ' + ['Pick start', 'Pick end', 'Drag ends'][points.length]
    $('clearMeasure').disabled = !points.length
    layer.toggleAttribute('hidden', !start)
    label.hidden = !show
    if (!start) return
    for (const [i, pos] of [start, end].entries()) {
      const mark = $(i ? 'endDot' : 'startDot')
      mark.style.display = pos ? '' : 'none'
      if (pos) {
        mark.setAttribute('cx', pos.x)
        mark.setAttribute('cy', pos.y)
      }
    }
    line.style.display = show ? '' : 'none'
    if (!show) return
    line.setAttribute('d', 'M' + start.x + ' ' + start.y + 'L' + end.x + ' ' + end.y)
    line.setAttribute('stroke-dasharray', points.length === 1 ? '6 4' : 'none')
    label.textContent = lengthText(a, b)
    const half = label.offsetWidth / 2 + 6
    const x = (start.x + end.x) / 2,
      y = (start.y + end.y) / 2
    // Leave room for the line and both handles even on short diagonals.
    const dx = Math.abs(start.x - end.x),
      dy = Math.abs(start.y - end.y)
    const side = dy > dx
    const offset = side ? half + 10 + Math.min(dx / 2, (20 * dx) / dy) : 0
    const lift = side ? 0 : 25 + Math.min(dy / 2, (half * dy) / (dx || 1))
    const left = x + offset + half > canvas.clientWidth ? x - offset : x + offset
    const top = y - lift < 70 ? y + lift : y - lift
    label.style.left = Math.max(half, Math.min(canvas.clientWidth - half, left)) + 'px'
    label.style.top = Math.max(18, Math.min(canvas.clientHeight - 18, top)) + 'px'
  }
  function sync() {
    if (!enabled) return
    preview = null
    const { plan, state, space, door } = sceneData()
    surfaces = []
    if (plan) {
      const shapes = state.items.map((it, i) => (it.show ? sections(i, it) : []))
      edges = planEdges(space.segments, shapes, door, ensuite, state.W)
    } else
      root.traverseVisible((o) => {
        if (o.isMesh) surfaces.push(o)
      })
    render()
  }
  function clear() {
    points = []
    preview = null
    gesture = null
    render()
  }
  function setEnabled(on) {
    enabled = on
    toggle.setAttribute('aria-pressed', String(on))
    $('stage').classList.toggle('measuring', on)
    controls.hidden = !on
    layer.setAttribute('hidden', '')
    $('reading').hidden = true
    canvas.style.cursor = on ? 'crosshair' : 'grab'
    clear()
    if (on) sync()
  }
  function handle(e) {
    if (points.length < 2) return -1
    const p = pointer(e)
    let index = -1,
      limit = e.pointerType === 'touch' ? 19 : 10
    points.forEach((q, i) => {
      const d = p.distanceTo(project(q))
      if (d < limit) {
        index = i
        limit = d
      }
    })
    return index
  }
  function begin(e) {
    const index = handle(e)
    const start = sample(e)
    if (index === -1 && !start) return false // Drag empty background to orbit.
    gesture = { index, previous: points.slice() }
    preview = null
    if (index === -1 && points.length !== 1) points = [start]
    canvas.style.cursor = index < 0 ? 'crosshair' : 'grabbing'
    render()
    return true
  }
  function move(e) {
    if (!enabled) return
    if (!gesture) {
      canvas.style.cursor = handle(e) < 0 ? 'crosshair' : 'grab'
      preview = points.length < 2 ? sample(e, points[0]) : null
    } else if (gesture.index >= 0) {
      const i = gesture.index
      const p = sample(e, points[1 - i])
      if (p) points[i] = p
    } else if (points.length === 1) preview = sample(e, points[0])
    render()
  }
  function cancel() {
    if (gesture) points = gesture.previous
    gesture = null
    preview = null
    render()
  }
  function finish(e, moved) {
    if (!gesture) return
    if (e.type === 'pointercancel') return cancel()
    if (gesture.index >= 0) {
      if (moved) move(e)
    } else if (points.length === 1 && (moved || gesture.previous.length === 1)) {
      const end = sample(e, points[0])
      if (end && end.distanceTo(points[0]) > 0.0005) points.push(end)
    }
    preview = null
    gesture = null
    canvas.style.cursor = 'crosshair'
    render()
  }
  snap.onclick = () => snap.setAttribute('aria-pressed', String(!snapOn()))
  $('clearMeasure').onclick = clear
  $('doneMeasure').onclick = () => setEnabled(false)
  canvas.addEventListener('pointerleave', () => {
    if (!gesture) {
      preview = null
      render()
    }
  })
  return {
    get enabled() {
      return enabled
    },
    begin,
    move,
    finish,
    cancel,
    clear,
    sync,
    setEnabled,
  }
}
