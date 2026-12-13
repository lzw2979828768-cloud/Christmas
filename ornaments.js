import * as T from 'three'

const smooth = T.MathUtils.smoothstep

const samples = 1350
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const angleOf = (p) => Math.atan2(p.x, p.z)

// Keep the first few pictures on the near side. Full trees use 1/2/3/4
// distinct branch tips, with a gap between hanging tiers.
function slots(n) {
  if (n === 1) return [[7, 0]]
  if (n === 2)
    return [
      [6, -0.64],
      [11, 0.58],
    ]
  if (n === 3)
    return [
      [4, 0.06],
      [8, -0.78],
      [12, 0.66],
    ]
  const plan = [
    [4, 0],
    [7, -0.98],
    [10, 0.9],
    [13, -0.6],
    [13, 1.03],
    [10, -1.23],
    [7, 1.93],
    [13, -2.18],
    [10, 2.94],
    [13, 2.62],
  ]
  return plan.slice(0, n)
}

async function makeCard(item, anchor, i, uniforms) {
  const img = new Image()
  img.src = item.src
  await img.decode()
  const paper = document.createElement('canvas')
  const w = (paper.width = 320),
    h = (paper.height = 358)
  const ctx = paper.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = '#fff8e8'
  ctx.fillRect(0, 0, w, h)
  const crop = Math.min(item.w, item.h)
  ctx.drawImage(img, (item.w - crop) / 2, (item.h - crop) / 2, crop, crop, 12, 12, 296, 296)
  ctx.fillStyle = '#90602d'
  ctx.textAlign = 'center'
  ctx.font = '24px Georgia'
  ctx.fillText('✦', w / 2, 342)
  const pixels = ctx.getImageData(0, 0, w, h).data
  const map = new T.CanvasTexture(paper)
  map.colorSpace = T.SRGBColorSpace
  const board = new T.Mesh(
    new T.PlaneGeometry(1, h / w),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false }),
  )
  board.renderOrder = 5
  const pos = [],
    tint = [],
    style = []
  const r = Math.random
  function point(x, y, c, kind, order) {
    pos.push(x, y, 0)
    tint.push(...c)
    style.push(kind, order, r())
  }
  for (let k = 0; k < samples; k++) {
    const x = r(),
      y = r(),
      p = 4 * (Math.floor(y * h) * w + Math.floor(x * w))
    point(
      x - 0.5,
      ((0.5 - y) * h) / w,
      [pixels[p] / 255, pixels[p + 1] / 255, pixels[p + 2] / 255],
      0,
      r(),
    )
  }
  const corners = [
    [0, h / w / 2],
    [0.5, h / w / 2],
    [0.5, -h / w / 2],
    [-0.5, -h / w / 2],
    [-0.5, h / w / 2],
    [0, h / w / 2],
  ]
  for (let k = 0; k < 350; k++) {
    const p = k / 70,
      j = Math.floor(p),
      t = p - j
    const [x, y] = corners[j],
      [a, b] = corners[j + 1]
    point(
      x + (a - x) * t + (r() - 0.5) * 0.043,
      y + (b - y) * t + (r() - 0.5) * 0.043,
      [1, 0.69, 0.25],
      1,
      k / 350,
    )
  }
  for (let k = 0; k < 54; k++)
    point((r() - 0.5) * 0.011, h / w / 2 + (0.29 * k) / 54, [1, 0.75, 0.36], 2, k / 54)
  point(0, h / w / 2, [1, 0.82, 0.43], 3, 0)
  point(0, h / w / 2 + 0.29, [1, 0.91, 0.59], 3, 0.5)
  const geo = new T.BufferGeometry()
  for (const [name, data] of Object.entries({ position: pos, tint, styleData: style }))
    geo.setAttribute(name, new T.Float32BufferAttribute(data, 3))
  const params = {
    time: uniforms.time,
    ratio: uniforms.ratio,
    source: { value: new T.Vector3() },
    progress: { value: 0 },
    strength: { value: 1 },
    hover: { value: 0 },
  }
  const dust = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms: params,
      transparent: true,
      blending: T.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
      attribute vec3 tint,styleData;
      varying vec3 light;
      uniform vec3 source;
      uniform float progress,strength,time,ratio,hover;
      void main(){
        float kind=styleData.x, order=styleData.y, seed=styleData.z;
        bool photo=kind<.5;
        float delay=photo?.18*seed:(kind<1.5?.34*order:.02*seed);
        float travel=smoothstep(0.,1.,(progress-delay)/.46);
        float arc=sin(3.14159*travel);
        vec3 end=(modelMatrix*vec4(position,1.)).xyz;
        vec3 p=mix(source,end,travel);
        float angle=travel*6.+seed*6.28319;
        p+=arc*vec3(cos(angle)*.48+sin(travel*6.)*1.35,sin(angle)*.62,cos(2.*angle)*.35);
        float settle=photo?smoothstep(.34,.82,progress-.13*order):travel;
        p.xy+=vec2(cos(seed*184.),sin(seed*184.))*(1.-settle)*travel*(photo?.92:.14);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        float sparkle=pow(.5+.5*cos(time*3.+seed*84.),10.);
        float glint=pow(.5+.5*cos(time*2.7-order*6.28319),16.);
        float lum=photo?(1.-smoothstep(.72,.97,progress)):(.32+.33*hover+.64*glint);
        if(kind>1.5)lum=.92;
        gl_PointSize=ratio*(kind>2.5?8.:2.+1.65*sparkle+hover);
        light=mix(vec3(1.,.71,.35),tint,settle)*strength*lum*(.66+sparkle)*smoothstep(.0,.18,travel);
      }`,
      fragmentShader: `
      varying vec3 light;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(light,exp(-3.8*dot(p,p)));
      }`,
    }),
  )
  dust.frustumCulled = false
  dust.renderOrder = 6
  return { board, dust, params, anchor, i, hover: 0, opacity: 0 }
}

export function ornaments({ scene, tree, camera, uniforms, reduced }) {
  let cards = [],
    start = 0,
    over = -1
  const ray = new T.Raycaster(),
    cursor = new T.Vector2()
  const top = new T.Vector3(),
    world = new T.Vector3(),
    projected = new T.Vector3()
  async function apply(items, added) {
    const used = new Set()
    const next = await Promise.all(
      slots(items.length).map(([level, angle], i) => {
        const choices = tree.userData.tips.filter((t) => t.level === level && !used.has(t))
        const distance = (t) => Math.abs(wrap(angleOf(t.point) - angle))
        const anchor = choices.sort((a, b) => distance(a) - distance(b))[0]
        used.add(anchor)
        return makeCard(items[i], anchor, i, uniforms)
      }),
    )
    for (const { board, dust } of cards) {
      scene.remove(board, dust)
      board.material.map.dispose()
      for (const obj of [board, dust]) {
        obj.geometry.dispose()
        obj.material.dispose()
      }
    }
    cards = next
    over = -1
    for (const { board, dust } of cards) scene.add(board, dust)
    start = added ? uniforms.time.value : 0
  }
  function locate(i) {
    const { board } = cards[i]
    projected.copy(board.position).project(camera)
    return {
      x: ((1 + projected.x) * innerWidth) / 2,
      y: ((1 - projected.y) * innerHeight) / 2,
      angle: -board.rotation.z,
      width:
        (board.scale.x * camera.projectionMatrix.elements[0] * innerWidth) /
        (2 * (16 - board.position.z)),
    }
  }
  function hit(x, y) {
    if (!cards.length) return -1
    cursor.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight)
    ray.setFromCamera(cursor, camera)
    const picks = cards.filter((c) => c.board.visible && c.opacity > 0.45).map((c) => c.board)
    const found = ray.intersectObjects(picks, false)[0]
    return found ? cards.findIndex((c) => c.board === found.object) : -1
  }
  function update(w, selected) {
    if (!cards.length) return
    const {
      time: { value: time },
      age: { value: age },
      wish: { value: wish },
    } = uniforms
    top.set(0, 4.48, 0).applyMatrix4(tree.matrixWorld)
    for (const card of cards) {
      const { board, dust, params, anchor, i } = card
      const angle = angleOf(anchor.point) + tree.rotation.y
      const front = smooth(Math.cos(angle), -0.09, 0.35)
      const stagger = i * 0.18
      const arrival = reduced
        ? 1
        : Math.min((age - 6.5 - stagger) / 2.35, (time - start - stagger) / 2.35)
      let progress = Math.max(0, Math.min(1, arrival, 1 - wish * 1.25))
      let opacity = front,
        roll = (i % 2 ? 1 : -1) * 0.075 + 0.038 * Math.sin(time * 1.3 + i * 7)
      card.hover += (Number(i === over) - card.hover) * 0.15
      const size = (0.77 + 0.015 * anchor.level) * (1 + card.hover * 0.14)
      const scale = size * tree.scale.x
      world.copy(anchor.point).applyMatrix4(tree.matrixWorld)
      world.x += Math.sin(roll) * 0.85 * scale
      world.y -= Math.cos(roll) * 0.85 * scale
      // When the tree turns into a sleigh, let each print pass through its wake.
      if (wish > 0.8) {
        const interval = 8.4 / cards.length
        const t = (w - 1.45) / interval - i
        opacity = smooth(t, -0.14, 0.12) * (1 - smooth(t, 0.83, 1.12))
        progress = smooth(t, -0.15, 0.09) * (1 - smooth(t, 0.87, 1.14))
        world
          .set((t - 0.5) * -2.8, -3.25, 0.75)
          .multiplyScalar(tree.scale.x)
          .add(tree.position)
        roll = (t - 0.5) * 0.28
        params.source.value.set(3.4 * tree.scale.x, -2 * tree.scale.x + tree.position.y, 0)
      } else params.source.value.copy(top)
      const f = wish > 0.8 ? 1.24 * tree.scale.x : scale
      board.position.copy(world)
      board.scale.setScalar(f)
      board.rotation.z = roll
      dust.position.copy(world)
      dust.scale.copy(board.scale)
      dust.rotation.copy(board.rotation)
      card.opacity = opacity * smooth(progress, 0.69, 1)
      board.visible = card.opacity > 0.002 && selected !== i
      board.material.opacity = card.opacity
      params.progress.value = progress
      params.strength.value = opacity
      params.hover.value = card.hover
      dust.visible = opacity > 0.002 && progress > 0.001 && selected !== i
      if (progress === 1) dust.geometry.setDrawRange(samples, Infinity)
      else dust.geometry.setDrawRange(0, Infinity)
    }
  }
  return {
    apply,
    locate,
    hit,
    update,
    face: (i) => -angleOf(cards[i].anchor.point),
    speed(yaw) {
      if (!cards.length || cards.length > 4) return 0.055
      const near = cards.some((c) => Math.cos(angleOf(c.anchor.point) + yaw) > 0.3)
      return near ? 0.038 : 0.23
    },
    hover: (i) => {
      over = i
    },
    get hovering() {
      return over !== -1
    },
    replay: () => {
      start = 0
      over = -1
    },
  }
}
