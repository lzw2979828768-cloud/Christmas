// Sample once at a fixed resolution so thin strokes survive on small screens.
async function sample(title) {
  const font = '240px "Great Vibes"'
  await document.fonts.load(font, title)
  const mask = document.createElement('canvas')
  const ctx = mask.getContext('2d', { willReadFrequently: true })
  ctx.font = font
  const w = (mask.width = Math.ceil(ctx.measureText(title).width) + 60)
  const h = (mask.height = 370)
  ctx.font = font
  ctx.lineWidth = 1.6
  ctx.strokeText(title, 30, 235)
  ctx.fillText(title, 30, 235)
  const pixels = ctx.getImageData(0, 0, w, h).data
  const dots = []
  const r = Math.random
  // Stratified samples leave gaps between the glints without losing hairlines.
  for (let x = 0; x < w - 4; x += 4)
    for (let y = 0; y < h - 4; y += 4) {
      const u = x + r() * 4,
        v = y + r() * 4
      if (pixels[(Math.floor(v) * w + Math.floor(u)) * 4 + 3] < 96) continue
      dots.push({
        u: u / w,
        v: (v - h / 2) / w,
        delay: (u / w) * 2.85 + r() * 0.27,
        phase: r() * Math.PI * 2,
        size: 0.65 + r() ** 3 * 1.2,
        sparkle: r() < 0.038,
      })
    }
  dots.sort((a, b) => a.delay - b.delay)
  return { dots, aspect: w / 240 }
}

export function greeting() {
  const layer = document.createElement('canvas')
  layer.style.pointerEvents = 'none'
  layer.setAttribute('aria-hidden', 'true')
  const title = document.querySelector('h1')
  const ctx = layer.getContext('2d')
  document.querySelector('section').before(layer)
  let cloud, box
  function resize() {
    const dpr = Math.min(2, devicePixelRatio)
    layer.width = innerWidth * dpr
    layer.height = innerHeight * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.globalCompositeOperation = 'lighter'
    const rect = title.getBoundingClientRect()
    box = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      width: Math.min(rect.width, parseFloat(getComputedStyle(title).fontSize) * cloud.aspect),
    }
  }
  sample(title.textContent)
    .then((result) => {
      cloud = result
      resize()
      addEventListener('resize', resize)
      title.style.opacity = '0'
    })
    .catch(() => (title.style.opacity = 1))
  return (time, age, fade, origin) => {
    if (!cloud) return
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    if (age < 6.35 || fade <= 0) return
    const { x, y, width } = box
    const unit = Math.min(1.8, Math.max(0.75, width / 397))
    for (const dot of cloud.dots) {
      const t = Math.min(1, (age - 6.35 - dot.delay) / 1.25)
      if (t <= 0) break
      const a = dot.phase
      const drift = (1 - t) * (1 - t)
      const s = 1 - drift
      const arc = Math.sin(Math.PI * t)
      const px = origin.x * drift + (x + (dot.u - 0.5) * width) * s + arc * Math.sin(a + 6 * t) * 26
      const py = origin.y * drift + (y + dot.v * width) * s + arc * (Math.cos(a + 6 * t) * 32 - 48)
      const pulse = (0.5 + 0.5 * Math.cos(time * 2.4 + a)) ** 10
      const radius = dot.size * unit * (1 + 0.45 * pulse)
      ctx.globalAlpha = fade * Math.min(1, t * 4) * (0.42 + 0.35 * t + 0.22 * pulse)
      ctx.fillStyle = a > 4 ? '#fff5ce' : '#ffc87b'
      ctx.beginPath()
      ctx.arc(px, py, radius * 0.59, 0, Math.PI * 2)
      ctx.fill()
      if ((dot.sparkle && pulse > 0.18) || (t < 1 && a < 0.35)) {
        const l = unit * (3 + 6 * pulse)
        ctx.globalAlpha *= 0.64
        ctx.shadowColor = '#ffbe58'
        ctx.shadowBlur = 6
        ctx.fillRect(px - l, py - 0.42, 2 * l, 0.84)
        ctx.fillRect(px - 0.42, py - l, 0.84, 2 * l)
        ctx.shadowBlur = 0
      }
    }
  }
}
