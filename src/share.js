// A numeric, versioned snapshot. Dimensions and positions are in millimetres.
// The item order is bed, nightstand, loveseat, dresser, desk, then chair.
export function encodeLayout({ W, D, E, C, door, items }) {
  const mm = (value) => Math.round(value * 1000)
  const fields = [...[W, D, E, C].map(mm), door]
  for (const { x, z, w, d, a, show } of items) {
    fields.push(...[x, z, w, d].map(mm), a, Number(show))
  }
  return '#v1=' + fields.join('-')
}

export function decodeLayout(hash) {
  if (hash.length > 260 || !/^#v1=\d{1,5}(-\d{1,5}){40}$/.test(hash)) return null
  const [width, depth, extra, alcove, door, ...fields] = hash.slice(4).split('-').map(Number)
  if (
    width < 3000 ||
    width > 8000 ||
    depth < 2800 ||
    depth > 7000 ||
    extra < 400 ||
    extra > 3000 ||
    alcove < 1100 ||
    alcove > Math.min(depth - 1200, 5000) ||
    door > 135
  )
    return null
  const items = []
  for (let i = 0; i < fields.length; i += 6) {
    const [x, z, w, d, a, visible] = fields.slice(i, i + 6)
    if (
      w < 250 ||
      d < 250 ||
      w > 3000 ||
      d > 3000 ||
      a > 270 ||
      a % 90 !== 0 ||
      visible > 1 ||
      x > width + extra ||
      z > depth
    )
      return null
    items.push({ x: x / 1000, z: z / 1000, w: w / 1000, d: d / 1000, a, show: Boolean(visible) })
  }
  return { door, W: width / 1000, D: depth / 1000, E: extra / 1000, C: alcove / 1000, items }
}
