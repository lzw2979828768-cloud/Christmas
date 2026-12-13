import * as T from 'three'
import photo from './frog.webp'

// Extract only the silhouette. The side photograph contains BOTH hands,
// so projecting its pixels onto the two sides would duplicate anatomy.
export async function passenger({ part, oval, tube }) {
  const image = new Image()
  image.src = photo
  await image.decode()
  const canvas = document.createElement('canvas')
  const w = (canvas.width = image.naturalWidth),
    h = (canvas.height = image.naturalHeight)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const rgba = ctx.getImageData(0, 0, w, h).data
  const rows = []
  const smooth = T.MathUtils.smoothstep
  for (let row = 0; row < h; row++) {
    let l = 0,
      r = w - 1
    while (l < w && rgba[(row * w + l) * 4 + 3] < 170) l++
    while (r > l && rgba[(row * w + r) * 4 + 3] < 170) r--
    if (r - l < 3) continue
    const y = 2.49 - row * 0.0083
    // The far hand and the far eye project past the belly and forehead.
    const rim = 0.416 + l * 0.0083
    const belly = 0.59 + 0.32 * (y + 0.2) ** 2
    const weight = smooth(y, -0.65, -0.37) * (1 - smooth(y, 0.45, 0.68))
    const left = T.MathUtils.lerp(rim, belly, weight)
    rows.push({ left, right: 0.416 + r * 0.0083, y })
  }
  function section(j) {
    let left = 0,
      right = 0
    for (let k = -3; k <= 3; k++) {
      const row = rows[T.MathUtils.clamp(j + k, 0, rows.length - 1)]
      left += row.left / 7
      right += row.right / 7
    }
    return { x: (right + left) * 0.5, radius: (right - left) * 0.5 }
  }
  const sections = rows.map((_, j) => section(j))
  // The first opaque scanline still has width. Close it with a rounded
  // crown, matching the profile radius and its slope at the join.
  const join = 9
  const step = 0.0083
  const rim = sections[join]
  const rimSlope = (sections[join + 1].radius - sections[join - 1].radius) / (2 * step)
  const height = (join + 2) * step
  // Squared radius is quadratic in distance down from the pole.
  const linear = 2 * rim.radius * (rim.radius / height - rimSlope)
  const quadratic = (rim.radius ** 2 - linear * height) / height ** 2
  const skin = new T.Color().setRGB(1, 0.784, 0.265)
  const cream = new T.Color().setRGB(1, 0.867, 0.595)
  // One closed ring per height. All albedo and normals are continuous at
  // the front (-X) and back (+X); no mirrored image boundary is involved.
  part(37, 0xffc041, (u, i) => {
    const row = u * (rows.length + 2) - 2
    const j = Math.max(join, Math.floor(row))
    const y = rows[0].y - row * step
    const a = i * 2.39996323,
      c = Math.cos(a),
      s = Math.sin(a)
    const prev = sections[Math.max(j - 1, 0)],
      next = sections[Math.min(j + 1, sections.length - 1)]
    let { x, radius } = sections[j]
    let slope = ((next.x - prev.x) * c + next.radius - prev.radius) / (2 * step)
    if (row < join) {
      const depth = (row + 2) * step
      radius = Math.sqrt(depth * (linear + quadratic * depth))
      slope = (linear + 2 * quadratic * depth) / (2 * Math.max(radius, 1e-6))
    }
    const point = new T.Vector3(x + radius * c, y, 0.77 * radius * s)
    const normal = new T.Vector3(c, slope, s / 0.77).normalize()
    const patch = (y - 0.02) ** 2 / 0.87 + (1 + c) * 1.04
    const color = skin.clone().lerp(cream, 1 - smooth(patch, 0.87, 1.04))
    return [point, normal, color]
  })

  // A single short mouth follows the curvature of the muzzle.
  tube(
    0x482416,
    0.012,
    Array.from({ length: 11 }, (_, i) => {
      const z = (i - 5) * 0.067
      return [1.046 + 1.36 * z * z, 1.845 - 0.12 * z * z, z]
    }),
    3,
  )
  for (const side of [-1, 1]) {
    const at = (x, y, z) => [x, y, side * z]
    oval(0x9bbf63, at(1.306, 2.13, 0.318), [0.181, 0.171, 0.162], 0, 2)
    oval(0x111915, at(1.176, 2.122, 0.386), [0.091, 0.096, 0.085], 0, 3)
    oval(0xfffee7, at(1.116, 2.168, 0.432), [0.017, 0.017, 0.017], 0, 3)

    // Seated knees just above the front lip, with short webbed feet below.
    oval(0xffb72f, at(0.48, -0.59, 0.426), [0.386, 0.208, 0.193], -0.21, 1.35)
    tube(
      0xffb72f,
      0.129,
      [at(0.405, -0.59, 0.426), at(0.183, -0.6, 0.436), at(0.106, -0.8, 0.44)],
      1.4,
    )
    oval(0xbd771e, at(0.044, -0.823, 0.44), [0.196, 0.088, 0.148], 0.13, 1.6)
    for (const toe of [-1, 0, 1]) {
      oval(
        0x94531a,
        at(-0.099 - 0.022 * (1 - Math.abs(toe)), -0.846, 0.44 + 0.094 * toe),
        [0.092, 0.059, 0.058],
        0.14,
        2,
      )
    }

    // One shoulder, forearm, palm and four digits per side.
    tube(
      0xffbf38,
      0.177,
      [
        at(2.08, 0.65, 0.68),
        at(2.04, 0.35, 0.86),
        at(1.82, 0.11, 0.969),
        at(1.4, 0.015, 0.944),
        at(0.99, -0.052, 0.772),
        at(0.804, -0.075, 0.59),
      ],
      1.35,
    )
    oval(0x9f641e, at(0.728, -0.077, 0.5), [0.145, 0.173, 0.154], 0, 1.6)
    for (let k = -1; k <= 1; k++) {
      const y = -0.122 + k * 0.102
      tube(
        0x704313,
        0.049,
        [at(0.707, y, 0.481), at(0.597, y - 0.012, 0.348), at(0.56, y, 0.222)],
        2.1,
      )
      oval(0x704313, at(0.56, y, 0.222), [0.049, 0.049, 0.049], 0, 2)
    }
    tube(
      0x975919,
      0.056,
      [at(0.72, 0.001, 0.524), at(0.667, 0.092, 0.463), at(0.622, 0.144, 0.388)],
      2,
    )
    oval(0x975919, at(0.622, 0.144, 0.388), [0.055, 0.055, 0.055], 0, 2)
  }
}
