import { legs } from './gait'
import { passenger } from './passenger'
import * as T from 'three'

// Sample 3D surfaces in model space. Each point keeps its outward normal
// for view-dependent lighting, and a joint ID for the galloping legs.
export async function sleigh(count) {
  const { sin, cos, PI, random: r, sqrt } = Math
  const parts = []
  const V = (...args) => new T.Vector3(...args)
  const gold = 0xffb834,
    cream = 0xffe7a1,
    red = 0xd70c31,
    fur = 0xba5423,
    brown = 0x512415
  const black = 0x130e14
  let joint = 0
  function part(area, color, sample) {
    parts.push({ area, color: new T.Color(color).convertLinearToSRGB(), sample, joint })
  }
  function oval(color, center, radii, angle = 0, weight = 1) {
    const [a, b, c] = radii,
      axis = V(0, 0, 1),
      o = V(...center)
    part((weight * 4 * PI * (a * b + b * c + c * a)) / 3, color, (u, i) => {
      // Golden-angle spacing keeps the surface covered as it turns.
      const t = 2.39996323 * i,
        y = u * 2 - 1,
        h = sqrt(1 - y * y),
        x = h * cos(t),
        z = h * sin(t)
      const p = V(a * x, b * y, c * z)
        .applyAxisAngle(axis, angle)
        .add(o)
      const n = V(x / a, y / b, z / c)
        .applyAxisAngle(axis, angle)
        .normalize()
      return [p, n]
    })
  }
  function tube(color, width, coords, weight = 1) {
    const path = new T.CatmullRomCurve3(coords.map((v) => V(...v)))
    const frames = path.computeFrenetFrames(80, false)
    part(2 * PI * width * path.getLength() * weight, color, (u, k) => {
      const i = Math.floor(u * 80),
        a = 2.39996323 * k
      const n = frames.normals[i]
        .clone()
        .multiplyScalar(cos(a))
        .addScaledVector(frames.binormals[i], sin(a))
      return [path.getPointAt(u).addScaledVector(n, width), n]
    })
  }
  joint = 4
  await passenger({ part, oval, tube })
  joint = 0

  // Two curved side panels, seat, back, twin runners, crossbars and piping.
  oval(0x8b1022, [1.86, -1.14, 0], [1.79, 0.34, 1.05])
  oval(red, [3.28, -0.69, 0], [0.32, 0.85, 1.04], -0.28)
  function edge(t, top, s) {
    const x = 0.06 + 3.56 * t
    return [
      x,
      top ? -0.34 - 0.43 * sin(t * PI) + 0.65 * t ** 5 : -0.57 - 0.96 * sin(t * PI) ** 0.42,
      0.99 * s,
    ]
  }
  for (const s of [-1, 1]) {
    part(4.5, red, (t, i) => {
      return [
        V(...edge(t, false, s)).lerp(V(...edge(t, true, s)), (i * 0.61803399) % 1),
        V(0, 0, s),
      ]
    })
    for (const top of [true, false])
      tube(
        gold,
        0.054,
        Array.from({ length: 25 }, (_, i) => edge(i / 24, top, s)),
        1.4,
      )
    tube(
      cream,
      0.042,
      [
        [0.25, -0.65, s],
        [1.3, -1.02, s],
        [2.4, -1, s],
        [3.42, -0.34, s],
      ],
      1.7,
    )
    for (const x of [1.08, 1.65, 2.22, 2.79]) {
      oval(gold, [x, -1.22, s], [0.061, 0.14, 0.058], 0, 2)
      oval(gold, [x, -1.22, s], [0.128, 0.052, 0.058], 0, 2)
    }
    for (const x of [0.86, 2.94])
      tube(gold, 0.062, [
        [x, -1.33, s * 0.83],
        [x + 0.16, -1.97, s * 0.83],
      ])
    tube(
      cream,
      0.058,
      [
        [0.1, -1.58, 0.83 * s],
        [-0.04, -1.42, 0.83 * s],
        [-0.25, -1.57, 0.83 * s],
        [0.02, -1.92, 0.83 * s],
        [0.7, -2, 0.83 * s],
        [3.77, -2, 0.83 * s],
        [4.05, -1.86, 0.83 * s],
      ],
      1.6,
    )
    tube(
      gold,
      0.024,
      [
        [0.72, -0.12, 0.5 * s],
        [-0.35, -0.38, 0.63 * s],
        [-1.68, -0.18, 0.48 * s],
        [-2.72, 0.46, 0.33 * s],
      ],
      2,
    )
  }
  for (const x of [1.02, 3.1])
    tube(gold, 0.052, [
      [x, -1.97, -0.83],
      [x, -1.97, 0.83],
    ])

  // Reindeer with a chest, raised muzzle, branching antlers and four legs.
  oval(fur, [-2.11, 0.02, 0], [1.02, 0.49, 0.43])
  oval(fur, [-2.74, 0.52, 0], [0.37, 0.8, 0.346], 0.46)
  oval(cream, [-2.96, 0.44, 0], [0.211, 0.54, 0.26], 0.46)
  oval(red, [-2.84, 0.67, 0], [0.431, 0.095, 0.397], 0.46, 1.6)
  oval(gold, [-3.23, 0.41, 0], [0.109, 0.13, 0.116])
  oval(fur, [-3.07, 1.19, 0], [0.515, 0.49, 0.46], 0.16)
  oval(cream, [-3.53, 1.066, 0], [0.396, 0.235, 0.31])
  oval(0xff1036, [-3.86, 1.144, 0], [0.185, 0.17, 0.195], 0, 2)
  oval(0xffffff, [-3.96, 1.229, 0.084], [0.044, 0.041, 0.043])
  oval(cream, [-1.138, 0.32, 0], [0.31, 0.132, 0.14], 0.69)
  for (const s of [-1, 1]) {
    oval(fur, [-2.68, 1.485, 0.38 * s], [0.28, 0.102, 0.128], 0.37)
    oval(cream, [-3.25, 1.276, 0.412 * s], [0.139, 0.164, 0.092])
    oval(black, [-3.284, 1.276, 0.462 * s], [0.104, 0.133, 0.073], 0, 2)
    oval(0xffffff, [-3.327, 1.333, 0.505 * s], [0.036, 0.036, 0.036], 0, 3)
    const antler = (points) =>
      tube(
        cream,
        0.039,
        points.map(([x, y, z]) => [x, y, s * z]),
        2.4,
      )
    antler([
      [-3.04, 1.52, 0.22],
      [-2.98, 1.82, 0.36],
      [-2.76, 2.14, 0.61],
      [-2.76, 2.42, 0.74],
    ])
    antler([
      [-2.99, 1.821, 0.36],
      [-3.21, 2, 0.52],
      [-3.31, 2.32, 0.62],
    ])
    antler([
      [-2.816, 2.057, 0.56],
      [-2.51, 2.23, 0.73],
      [-2.41, 2.42, 0.77],
    ])
  }
  // Each segment hangs along local -Y, with its pivot at the proximal end.
  // Round overlapping joints keep the contour continuous through flexion.
  legs.forEach(({ z, lengths }, i) => {
    const [upper, lower, cannon] = lengths
    joint = 5 + 3 * i
    oval(fur, [0, -0.13, z], [i % 2 ? 0.218 : 0.177, 0.313, 0.171])
    tube(fur, 0.118, [
      [0, -0.16, z],
      [0, -upper, z],
    ])
    oval(fur, [0, -upper, z], [0.12, 0.12, 0.12])
    joint++
    tube(fur, 0.094, [
      [0, 0, z],
      [0, -lower, z],
    ])
    oval(fur, [0, -lower, z], [0.098, 0.105, 0.098])
    joint++
    tube(
      fur,
      0.072,
      [
        [0, 0, z],
        [0, -cannon, z],
      ],
      1.3,
    )
    oval(brown, [-0.022, -cannon, z], [0.099, 0.127, 0.09], -0.25, 1.6)
  })
  const ride = new Float32Array(count * 3),
    paint = new Float32Array(count * 3),
    surface = new Float32Array(count * 4)
  const total = parts.reduce((sum, p) => sum + p.area, 0)
  let sum = 0,
    index = 0
  for (const item of parts) {
    sum += item.area
    const end = Math.round((sum / total) * count)
    const start = index
    while (index < end) {
      const [p, n, albedo = item.color] = item.sample(
        (index - start + 0.5) / (end - start),
        index - start,
      )
      // Randomize correspondence with the tree to avoid stripes during morphing.
      const j = Math.floor(r() * (index + 1))
      ride.copyWithin(index * 3, j * 3, j * 3 + 3)
      paint.copyWithin(index * 3, j * 3, j * 3 + 3)
      surface.copyWithin(index * 4, j * 4, j * 4 + 4)
      p.toArray(ride, j * 3)
      albedo.toArray(paint, j * 3)
      n.toArray(surface, j * 4)
      surface[j * 4 + 3] = item.joint
      index++
    }
  }
  return { ride, paint, surface }
}
