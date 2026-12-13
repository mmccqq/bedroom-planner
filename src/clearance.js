import { names, ensuite } from './model.js'
export function footprint(it) {
  return it.a % 180 ? [it.d / 2, it.w / 2] : [it.w / 2, it.d / 2]
}

export function clearanceReports(state, swingRisk) {
  let { W, D, E, C, items } = state
  let reports = []
  items.forEach((it, i) => {
    if (!it.show) return
    let [u, v] = footprint(it),
      x = it.x,
      z = it.z
    for (let j = 0; j < i; j++) {
      let other = items[j],
        [a, b] = footprint(other)
      if (other.show && Math.abs(other.x - x) < u + a - 0.005 && Math.abs(other.z - z) < v + b - 0.005)
        reports.push(names[i] + ' overlaps ' + names[j].toLowerCase())
    }
    if (swingRisk(x, z, u, v)) reports.unshift(names[i] + ' is in the entry door’s path')
    else if (x - u + z - v < 1.28) reports.push(names[i] + ' may block the entry')
    if (x + u > W - 0.53 && z - v < ensuite.start + ensuite.width && z + v > ensuite.start)
      reports.push(names[i] + ' may block the ensuite')
    if (x + u > W + E - 0.34 && z + v > D - C && z - v < D)
      reports.push(names[i] + ' may block the closet')
  })
  return reports
}
