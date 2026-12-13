// Prepaint the curtains and the mountain silhouettes at screen resolution.
export function paintSky(canvas, w, h) {
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')
  const curtain = document.querySelector('#aurora')
  curtain.width = w
  curtain.height = h
  const light = curtain.getContext('2d')
  light.globalCompositeOperation = 'lighter'
  const { sin, cos, exp, random } = Math
  const gradient = c.createLinearGradient(0, 0, 0, h)
  ;['#020617', '#081735', '#11274d', '#080e24', '#030717', '#030718', '#01040d'].forEach(
    (color, i) => gradient.addColorStop(i / 6, color),
  )
  c.fillStyle = gradient
  c.fillRect(0, 0, w, h)
  c.globalCompositeOperation = 'lighter'
  for (let layer = 0; layer < 2; layer++) {
    let noise = 0
    for (let x = 0; x < w; x++) {
      const t = (x / w) * 10 + layer * 3
      noise = noise * 0.86 + (random() - 0.5) * 0.18
      const fold = sin(t * 4 + cos(t * 3) * 2)
      const y =
        h *
        (0.245 +
          0.048 * sin(t * 0.92 - 1.7) +
          0.026 * fold +
          0.006 * sin(18 * t) +
          0.002 * noise -
          layer * 0.075)
      const length = h * (0.25 + 0.09 * cos(3 * t) + 0.06 * noise)
      const g = light.createLinearGradient(0, y - length, 0, y + 0.03 * h)
      g.addColorStop(0, '#000000')
      g.addColorStop(0.52, '#124080')
      g.addColorStop(0.8, '#0eaaac')
      g.addColorStop(0.89, '#36ffbc')
      g.addColorStop(0.93, '#126d92')
      g.addColorStop(1, '#000000')
      light.globalAlpha = Math.max(
        0,
        (0.26 + 0.16 * sin(t * 1.6) + 0.052 * fold + noise * 0.44 + 0.1 * random()) *
          (layer ? 0.48 : 1),
      )
      light.fillStyle = g
      light.fillRect(x, 0, 1, h)
    }
  }
  for (let i = 0; i < w * 1.8; i++) {
    c.fillStyle = '#c1e5ff'
    c.globalAlpha = random() ** 3 * 0.86
    c.beginPath()
    c.arc(random() * w, random() * h * 0.55, random() * 0.95, 0, 7)
    c.fill()
  }
  c.globalCompositeOperation = 'source-over'
  c.globalAlpha = 1
  for (let k = 0; k < 3; k++) {
    let jitter = 0
    for (let x = 0; x < w; x++) {
      const t = (x / w) * 12 + k * 5
      jitter = 0.94 * jitter + random() - 0.5
      const y =
        h *
          (0.345 +
            k * 0.046 +
            0.028 * cos(t) +
            0.012 * cos(t * 3) +
            0.004 * sin(13 * t) +
            0.056 * sin((x / w) * 3.14)) +
        jitter
      c.fillStyle = ['#101e3c', '#09132c', '#04091b'][k]
      c.fillRect(x, y, 1, h * 0.44)
      if (k === 2) {
        c.fillStyle = '#030817'
        c.fillRect(x, y + 10 - random() ** 3 * h * 0.024, 1, h)
      }
    }
  }
  const mobile = w / h <= 1.2
  const ground = mobile ? 0.74 : 0.895
  c.translate(w / 2, h * ground)
  c.scale(Math.min(w, h) * 0.55, h * 0.09)
  const pool = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  pool.addColorStop(0, '#7999d655')
  pool.addColorStop(0.5, '#354e922c')
  pool.addColorStop(1, '#00000000')
  c.fillStyle = pool
  c.fillRect(-1, -1, 2, 2)
  for (let i = 0; i < 3500; i++) {
    const x = random() * 2 - 1,
      y = random() * 2 - 1
    c.globalAlpha = exp(-5 * (x * x + y * y)) * random() ** 3 * 0.86
    c.fillStyle = i % 3 ? '#abcfff' : '#ffda96'
    c.fillRect(x, y, random() * 0.009, 0.01)
  }
}
