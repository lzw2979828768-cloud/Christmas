import * as T from 'three'
import photo from './frog.webp'

// Recover the photographed profile from the alpha mask. Width and center
// vary independently along the spine; unseen depth is inferred from width.
export async function passenger() {
  const image = new Image()
  image.src = photo
  await image.decode()
  const canvas = document.createElement('canvas')
  const width = (canvas.width = image.naturalWidth)
  const height = (canvas.height = image.naturalHeight)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const rgba = ctx.getImageData(0, 0, width, height).data
  const rows = []
  for (let y = 0; y < height; y++) {
    const start = y * width
    let left = 0,
      right = width - 1
    while (left < width && rgba[(start + left) * 4 + 3] < 170) left++
    while (right > left && rgba[(start + right) * 4 + 3] < 170) right--
    if (right - left < 3) continue
    rows.push({ left, right, y })
  }
  const unit = 0.0083
  return (u, i) => {
    const j = Math.min(rows.length - 1, Math.floor(u * rows.length))
    const { left, right, y } = rows[j]
    const theta = i * 2.39996323
    const x = left + (right - left) * (0.5 + 0.5 * Math.cos(theta))
    const px = Math.floor(x)
    const offset = (y * width + px) * 4
    const color = new T.Color(rgba[offset] / 255, rgba[offset + 1] / 255, rgba[offset + 2] / 255)
    // Keep details of the near iris and the hand in relief. Hide the sliver
    // of the distant eye where the two halves meet on the nose.
    const eye = ((x - 135) / 21) ** 2 + ((y - 42) / 19) ** 2
    if (y < 65 && x < 92 && color.b < 0.2 && color.r < 0.5) color.setRGB(0.96, 0.76, 0.24)
    const hand = ((x - 93) / 56) ** 2 + ((y - 312) / 42) ** 2
    const lift = 0.085 * Math.max(0, 1 - eye) + 0.081 * Math.max(0, 1 - hand)
    const z =
      Math.sin(theta) * 0.5 * (right - left) * unit * 0.77 + Math.sign(Math.sin(theta)) * lift
    const p = new T.Vector3(
      1.81 + (x - width * 0.5) * unit,
      2.49 - (rows[0].y + u * rows.length) * unit,
      z,
    )
    const n = new T.Vector3(Math.cos(theta) * 0.77, 0.08, Math.sin(theta)).normalize()
    return [p, n, color]
  }
}
