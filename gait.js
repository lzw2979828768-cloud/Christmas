// Each row describes a pose in a flying bound. Angles are measured from
// vertical, in degrees. The deer faces -X. The hock folds opposite the carpus.
const fore = [
  [-36, -71, -58],
  [-13, -48, -37],
  [18, -13, 1],
  [30, -9, 17],
  [26, -31, 52],
  [10, -59, 63],
  [-19, -82, 31],
  [-37, -85, -31],
]
const hind = [
  [14, 66, 42],
  [-13, 51, 15],
  [-46, 21, -24],
  [-55, 18, -28],
  [-49, 23, -23],
  [-31, 30, -5],
  [-6, 54, 26],
  [13, 70, 46],
]
export const legs = [-1, 1].flatMap((side) => [
  {
    x: -2.61,
    y: -0.07,
    z: 0.255 * side,
    lengths: [0.4, 0.43, 0.405],
    poses: fore,
    offset: side * 0.54,
  },
  {
    x: -1.55,
    y: -0.065,
    z: 0.255 * side,
    lengths: [0.425, 0.43, 0.38],
    poses: hind,
    offset: side * 0.49 - 0.52,
  },
])

// Periodic Catmull-Rom avoids velocity jumps at the loop boundary.
function angle(poses, t, k) {
  const i = Math.floor(t),
    f = t - i,
    count = poses.length
  const a = poses[(i + count - 1) % count][k],
    b = poses[i % count][k]
  const c = poses[(i + 1) % count][k],
    d = poses[(i + 2) % count][k]
  return (
    ((b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))) *
      Math.PI) /
    180
  )
}

export const period = 1.12
export function updateGait(time, bones) {
  let index = 0
  for (const leg of legs) {
    let { x, y } = leg
    const t = ((time % period) / period + 1) * leg.poses.length + leg.offset
    for (let k = 0; k < 3; k++) {
      const rotation = angle(leg.poses, t, k),
        c = Math.cos(rotation),
        s = Math.sin(rotation)
      bones[index++].set(x, y, c, s)
      x += leg.lengths[k] * s
      y -= leg.lengths[k] * c
    }
  }
}
