import { createAlbum } from './album'
import { ornaments } from './ornaments'
import { legs, updateGait } from './gait'
import './style.css'
import * as T from 'three'
import { paintSky } from './sky'
import { makeTree } from './tree'
import './music'
import { greeting } from './greeting'

const $ = (s) => document.querySelector(s)
const canvas = $('#scene')
const lines = [
  '// Christmas Eve',
  'const tree = new Pine();',
  '',
  'const wind = dust.drift();',
  'await wind.rise();',
  'silver.grow(tree);',
  'gold.weave(garland);',
  '',
  'blue.light(bulbs);',
  'ruby.hang(ornaments);',
  'copper.grow(trunk);',
  'tree.tip = star();',
  'sky.wake(aurora);',
  'dust.write(greeting);',
]
$('pre').innerHTML = lines
  .map(
    (line) =>
      '<div>' +
      line
        .replace(/(const|new|await|\/\/.*)/g, '<em>$1</em>')
        .replace(/(Pine|silver|gold|ruby|blue|copper)/g, '<b>$1</b>') +
      '</div>',
  )
  .join('')
const rows = document.querySelectorAll('pre div')
if (!canvas.getContext('webgl2', { alpha: true, antialias: false })) $('p').hidden = false
const renderer = new T.WebGLRenderer({ canvas, alpha: true })
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(38, 1, 0.1, 80)
camera.position.z = 16
const uniforms = {
  bones: { value: Array.from({ length: 3 * legs.length }, () => new T.Vector4()) },
  rideZoom: { value: 1 },
  flight: { value: 0 },
  yaw: { value: 0 },
  time: { value: 0 },
  age: { value: 0 },
  wish: { value: 0 },
  ratio: { value: 1 },
}
const tree = await makeTree(uniforms)
const drawGreeting = greeting(scene, uniforms)
scene.add(tree)
const dust = new T.BufferGeometry()
const flakes = Float32Array.from({ length: 3600 }, () => Math.random() * 2 - 1)
dust.setAttribute('position', new T.BufferAttribute(flakes, 3))
const snow = new T.Points(
  dust,
  new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
    uniform float time,ratio;
    varying float alpha;
    void main(){
      vec3 p=position;
      p.y=mod(p.y-time*(.018+.012*p.z)+1.,2.)-1.;
      p.x+=.02*sin(time*.5+position.y*35.);
      gl_Position=vec4(p.xy,0.,1.);
      gl_PointSize=(1.9+p.z*1.4)*ratio;
      alpha=.42+.29*sin(time*1.4+p.z*400.);
    }`,
    fragmentShader: `
    varying float alpha;
    void main(){vec2 d=gl_PointCoord-.5;gl_FragColor=vec4(.8,.9,1.,alpha*exp(-12.*dot(d,d)));}
  `,
  }),
)
snow.frustumCulled = false
scene.add(snow)
let mobile,
  scale,
  zoom = 1,
  targetZoom = 1,
  yaw = 0,
  tilt = 0
function resize() {
  const w = innerWidth,
    h = innerHeight
  mobile = w / h <= 1.2
  const pixel = Math.min(2, devicePixelRatio, Math.max(1, Math.sqrt(2900000 / (w * h))))
  renderer.setPixelRatio(pixel)
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  scale = mobile ? Math.min(0.73, (w / h) * 1.45) : Math.min(0.94, (w / h) * 0.59)
  tree.position.y = mobile ? 0.86 : -0.14
  uniforms.ratio.value = pixel * Math.max(0.68, Math.min(1.45, (h * scale) / 710))
  paintSky($('#sky'), Math.round(w * pixel), Math.round(h * pixel))
}
resize()
addEventListener('resize', resize)
const pointers = new Map()
let tap,
  lastPinch = 0,
  elapsed = 0,
  age = 0,
  wishStart = -20,
  rideYaw = 0,
  rideTilt = 0,
  rideHold = 0,
  last = performance.now()
const clamp = T.MathUtils.clamp
function magnify(factor) {
  targetZoom = clamp(targetZoom * factor, 0.54, 2.4)
}
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const photos = ornaments({ scene, tree, camera, uniforms, reduced })
const album = createAlbum({
  reduced,
  locate: photos.locate,
  async apply(items, added) {
    await photos.apply(items, added)
    if (added) {
      yaw = tilt = 0
      zoom = targetZoom = 1
      age = Math.max(age, 12)
      wishStart = -20
      canvas.style.cursor = ''
    }
  },
  select(i) {
    clearHover()
    yaw = photos.face(i)
    zoom = targetZoom = 1
    wishStart = -20
    age = Math.max(age, 12)
    photos.replay()
    tilt = 0
  },
})
function clearHover() {
  photos.hover(-1)
  canvas.style.cursor = ''
}
canvas.onpointerleave = clearHover
canvas.onwheel = (e) => {
  e.preventDefault()
  magnify(Math.exp(-e.deltaY * 0.001))
}
canvas.onpointerdown = (e) => {
  clearHover()
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, e)
  tap = pointers.size === 1 ? e : null
}
canvas.onpointermove = (e) => {
  const prev = pointers.get(e.pointerId)
  if (!prev) {
    if (!pointers.size && e.pointerType === 'mouse') {
      const idx = photos.hit(e.clientX, e.clientY)
      photos.hover(idx)
      canvas.style.cursor = idx >= 0 ? 'pointer' : ''
    }
    return
  }
  pointers.set(e.pointerId, e)
  if (tap && Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > 6) tap = null
  if (pointers.size === 2) {
    const [a, b] = pointers.values(),
      dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    if (lastPinch && dist) magnify(dist / lastPinch)
    lastPinch = dist
  } else {
    if (elapsed - wishStart < 11.6) {
      rideYaw += (e.clientX - prev.clientX) * 0.011
      rideTilt = clamp(rideTilt + (e.clientY - prev.clientY) * 0.007, -0.88, 0.88)
      rideHold = 3
      return
    }
    yaw += (e.clientX - prev.clientX) * 0.009
    tilt = clamp(tilt + (e.clientY - prev.clientY) * 0.005, -0.56, 0.56)
  }
}
canvas.onpointerup = canvas.onpointercancel = (e) => {
  pointers.delete(e.pointerId)
  lastPinch = 0
  if (tap && e.type === 'pointerup' && age > 3.3) {
    const idx = photos.hit(e.clientX, e.clientY)
    if (idx >= 0) {
      tap = null
      clearHover()
      album.show(idx)
      return
    }
    if (elapsed - wishStart <= 11.6) {
      tap = null
      return
    }
    const star = tree.localToWorld(new T.Vector3(0, 4.48, 0)).project(camera)
    if (
      Math.hypot(
        ((1 + star.x) * innerWidth) / 2 - e.clientX,
        ((1 - star.y) * innerHeight) / 2 - e.clientY,
      ) < Math.max(34, innerHeight * 0.065 * zoom)
    ) {
      rideYaw = rideTilt = rideHold = 0
      wishStart = elapsed
      targetZoom = 1
      age = Math.max(age, 12)
    }
  }
  tap = null
}
$('#replay').onclick = () => {
  photos.replay()
  clearHover()
  age = 0
  wishStart = -20
  rideHold = 0
  yaw = tilt = 0
  targetZoom = 1
}
if (reduced) age = 12
const smooth = T.MathUtils.smoothstep
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const tip = new T.Vector3()
function frame(now) {
  const delta = album.paused ? 0 : Math.min(0.25, (now - last) * 0.001)
  last = now
  elapsed += delta
  age += delta
  if (elapsed - wishStart > 1.45 && elapsed - wishStart < 10 && (rideHold > 0 || pointers.size)) {
    wishStart += delta
    rideHold = Math.max(0, rideHold - delta)
  }
  const w = elapsed - wishStart
  const wish = smooth(w, 0, 1.45) - smooth(w, 10, 11.6)
  if (!pointers.size && !photos.hovering && !reduced && wish === 0) yaw += delta * photos.speed(yaw)
  zoom += (targetZoom - zoom) * (1 - Math.exp(-delta * 9))
  tree.scale.setScalar(scale * zoom * (1 + (mobile ? -0.26 : 0.04) * wish))
  const viewAngle = rideYaw + (reduced ? 0.08 : 0.1 + 0.34 * Math.sin((w - 1.5) * 0.68))
  tree.rotation.set(
    tilt * (1 - wish) + (rideTilt + 0.09) * wish,
    yaw + wrap(viewAngle - yaw) * wish,
    0,
  )
  const solid = wish > 0.75
  tree.material.depthWrite = solid
  tree.material.blending = solid ? T.NormalBlending : T.AdditiveBlending
  if (wish > 0) updateGait(elapsed, uniforms.bones.value)
  uniforms.rideZoom.value = Math.max(1, zoom)
  uniforms.flight.value = (0.5 - smooth(w, 1, 10)) * (mobile ? 0.64 : 2.45)
  uniforms.yaw.value = tree.rotation.y
  uniforms.age.value = age
  uniforms.time.value = elapsed
  uniforms.wish.value = wish
  rows.forEach((row, i) => (row.style.opacity = age > i * 0.48 ? 1 : 0))
  $('section').style.opacity = zoom > 1.21 || wish > 0.22 ? 0 : 1
  $('aside').style.opacity = zoom > 1.21 || wish > 0.22 ? 0 : 0.36
  tree.localToWorld(tip.set(0, 4.48, 0)).project(camera)
  drawGreeting(tip, (1 - smooth(zoom, 1, 1.21)) * (1 - smooth(wish, 0, 0.25)))
  $('section div').style.opacity = age > 10.1 ? 1 : 0
  photos.update(w, album.selected)
  renderer.render(scene, camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
