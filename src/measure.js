import { Box3, Line3, Vector3 } from 'three'

export function lengthText(a, b) {
  const metres = a.distanceTo(b)
  const cm = Number((metres * 100).toFixed(1))
  const tenths = Math.round(metres / 0.00254)
  const feet = Math.floor(tenths / 120)
  return cm + ' cm  ·  ' + (feet ? feet + '′ ' : '') + (tenths % 120) / 10 + '″'
}

// Interior wall lines and the true plan outlines of visible furniture.
export function planEdges(segments, footprints, door, ensuite, wallX) {
  const edges = []
  function edge(x, z, x2, z2) {
    edges.push(new Line3(new Vector3(x, 0, z), new Vector3(x2, 0, z2)))
  }
  segments.forEach(({ x, z }, i) => {
    const end = segments[(i + 1) % segments.length]
    edge(x, z, end.x, end.z)
  })
  edge(wallX, ensuite.start, wallX, ensuite.start + ensuite.width)
  edges.push(new Line3(door[0].clone().setY(0), door[1].clone().setY(0)))
  for (const parts of footprints) {
    for (const [x, z, u, v] of parts) {
      // Omit internal seams where two desk sections meet.
      for (const sign of [-1, 1]) {
        const side = x + sign * u,
          back = z + sign * v
        const neighbors = parts.filter(
          (p) => Math.abs(p[0] - x) > 1e-7 && Math.abs(p[0] - sign * p[2] - side) < 1e-7,
        )
        const across = parts.filter(
          (p) => Math.abs(p[1] - z) > 1e-7 && Math.abs(p[1] - sign * p[3] - back) < 1e-7,
        )
        let lo = z - v,
          hi = z + v,
          left = x - u,
          right = x + u
        for (const [, cz, , half] of neighbors) {
          if (cz - half <= lo + 1e-7) lo = Math.max(lo, cz + half)
          else hi = Math.min(hi, cz - half)
        }
        for (const [cx, , half] of across) {
          if (cx - half <= left + 1e-7) left = Math.max(left, cx + half)
          else right = Math.min(right, cx - half)
        }
        if (hi - lo > 1e-7) edge(side, lo, side, hi)
        if (right - left > 1e-7) edge(left, back, right, back)
      }
    }
  }
  return edges
}

export function snapPlan(point, edges, radius, anchor) {
  let closest,
    best = radius
  for (const edge of edges) {
    for (const corner of [edge.start, edge.end]) {
      const distance = corner.distanceTo(point)
      if (distance < best) {
        closest = corner
        best = distance
      }
    }
  }
  if (closest) return closest.clone()
  let nearest
  for (const edge of edges) {
    const q = edge.closestPointToPoint(point, true, new Vector3())
    const distance = q.distanceTo(point)
    if (distance < best) {
      closest = q
      best = distance
      nearest = edge
    }
  }
  const result = closest || point.clone()
  // Align to the other endpoint along an edge without leaving that edge.
  if (anchor) {
    for (const key of ['x', 'z']) {
      if (Math.abs(result[key] - anchor[key]) > radius * 0.65) continue
      const aligned = result.clone()
      aligned[key] = anchor[key]
      if (
        !nearest ||
        nearest.closestPointToPoint(aligned, true, new Vector3()).distanceTo(aligned) < 1e-7
      )
        result.copy(aligned)
    }
  }
  return result
}

// Snap only on the face the user hit. Never select an edge behind that face.
export function snapSurface({ point, object, face }, radius) {
  const geo = object.geometry
  if (!['BoxGeometry', 'RoundedBoxGeometry', 'PlaneGeometry'].includes(geo.type)) return point.clone()
  const box = geo.boundingBox || new Box3().setFromBufferAttribute(geo.attributes.position)
  if (!geo.boundingBox) geo.boundingBox = box
  const local = object.worldToLocal(point.clone())
  const scale = object.getWorldScale(new Vector3())
  const axes = ['x', 'y', 'z']
  const normal = axes.reduce((a, b) => (Math.abs(face.normal[a]) > Math.abs(face.normal[b]) ? a : b))
  for (const key of axes) {
    const min = box.min[key],
      max = box.max[key]
    const bound = Math.abs(local[key] - min) < Math.abs(local[key] - max) ? min : max
    if (key !== normal && Math.abs(local[key] - bound) * scale[key] < radius) local[key] = bound
  }
  return object.localToWorld(local)
}
