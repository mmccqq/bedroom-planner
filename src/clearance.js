import { names, ensuite, deskIndex, deskSections, originalSizes } from './model.js'
export function footprint(it) {
  return it.a % 180 ? [it.d / 2, it.w / 2] : [it.w / 2, it.d / 2]
}

// In desk coordinates the positive z direction points toward the chair.
export function sections(i, it) {
  if (i !== deskIndex) return [[it.x, it.z, ...footprint(it)]]
  const [w, d] = originalSizes[i]
  const c = Math.round(Math.cos((it.a * Math.PI) / 180))
  const s = Math.round(Math.sin((it.a * Math.PI) / 180))
  return deskSections.map(({ left, right, front }) => {
    const dx = ((left + right) / 2) * (it.w / w)
    const dz = ((front - d / 2) / 2) * (it.d / d)
    const u = ((right - left) / 2) * (it.w / w)
    const v = ((front + d / 2) / 2) * (it.d / d)
    return [it.x + c * dx + s * dz, it.z - s * dx + c * dz, s ? v : u, s ? u : v]
  })
}

export function clearanceReports(state, swingRisk) {
  const { W, D, E, C, items } = state
  const reports = []
  const parts = items.map((it, i) => (it.show ? sections(i, it) : []))
  parts.forEach((pieces, i) => {
    if (!pieces.length) return
    for (let j = 0; j < i; j++) {
      const overlaps = pieces.some(([x, z, u, v]) =>
        parts[j].some(
          ([xx, zz, a, b]) => Math.abs(xx - x) < u + a - 0.005 && Math.abs(zz - z) < v + b - 0.005,
        ),
      )
      if (overlaps) reports.push(names[i] + ' overlaps ' + names[j].toLowerCase())
    }
    if (pieces.some((part) => swingRisk(...part)))
      reports.unshift(names[i] + ' is in the entry door’s path')
    else if (pieces.some(([x, z, u, v]) => x - u + z - v < 1.28))
      reports.push(names[i] + ' may block the entry')
    if (
      pieces.some(
        ([x, z, u, v]) =>
          x + u > W - 0.53 && z - v < ensuite.start + ensuite.width && z + v > ensuite.start,
      )
    )
      reports.push(names[i] + ' may block the ensuite')
    if (pieces.some(([x, z, u, v]) => x + u > W + E - 0.34 && z + v > D - C && z - v < D))
      reports.push(names[i] + ' may block the closet')
  })
  return reports
}
