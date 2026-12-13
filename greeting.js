import * as T from 'three'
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

// Project a single batch directly into screen space, independent of tree rotation.
export function greeting(scene, uniforms) {
  const title = document.querySelector('h1')
  const params = {
    time: uniforms.time,
    age: uniforms.age,
    origin: { value: new T.Vector2() },
    screenSize: { value: new T.Vector2() },
    box: { value: new T.Vector3() },
    fade: { value: 1 },
    pixel: { value: 1 },
  }
  let points
  sample(title.textContent)
    .then(({ dots, aspect }) => {
      const geo = new T.BufferGeometry()
      const positions = [],
        styles = []
      for (const dot of dots) {
        positions.push(dot.u - 0.5, dot.v, dot.delay)
        styles.push(dot.phase, dot.size, +dot.sparkle)
      }
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      geo.setAttribute('styleData', new T.Float32BufferAttribute(styles, 3))
      points = new T.Points(
        geo,
        new T.ShaderMaterial({
          uniforms: params,
          depthTest: false,
          depthWrite: false,
          transparent: true,
          blending: T.AdditiveBlending,
          vertexShader: `
        attribute vec3 styleData;
        uniform float time,age,fade,pixel;
        uniform vec2 origin,screenSize;
        uniform vec3 box;
        varying vec3 light;
        varying float sparkle;
        void main(){
          float t=clamp((age-6.35-position.z)/1.25,0.,1.);
          float a=styleData.x;
          vec2 end=box.xy+position.xy*box.z;
          vec2 pos=mix(end,origin,(1.-t)*(1.-t));
          pos+=sin(t*3.14159)*vec2(26.*sin(a+6.*t),32.*cos(a+6.*t)-48.);
          gl_Position=vec4((2.*pos/screenSize-1.)*vec2(1.,-1.),0.,1.);
          float pulse=pow(.5+.5*cos(time*2.4+a),10.);
          float unit=pixel*clamp(box.z/397.,.75,1.8);
          sparkle=styleData.z*pulse;
          gl_PointSize=max(1.,unit*styleData.y*(1.85+.9*pulse)+sparkle*unit*14.);
          light=mix(vec3(1.,.72,.37),vec3(1.,.95,.8),step(4.,a))*fade*min(1.,4.*t)*(.48+.35*t+.22*pulse);
        }`,
          fragmentShader: `
        varying vec3 light;
        varying float sparkle;
        void main(){
          vec2 q=abs(gl_PointCoord*2.-1.);
          float d=dot(q,q);
          float glow=exp(-d*(3.+sparkle*27.));
          glow+=sparkle*exp(-min(q.x,q.y)*20.)*max(0.,1.-d);
          gl_FragColor=vec4(light,glow);
        }`,
        }),
      )
      points.frustumCulled = false
      points.renderOrder = 2
      scene.add(points)
      function layout() {
        const rect = title.getBoundingClientRect()
        params.screenSize.value.set(innerWidth, innerHeight)
        params.pixel.value = document.querySelector('#scene').width / innerWidth
        params.box.value.set(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
          Math.min(rect.width, parseFloat(getComputedStyle(title).fontSize) * aspect),
        )
      }
      layout()
      addEventListener('resize', layout)
    })
    .catch(() => (title.style.opacity = 1))
  return (tip, fade) => {
    if (!points) return
    points.visible = uniforms.age.value >= 6.35 && fade > 0
    params.fade.value = fade
    params.origin.value.set(((1 + tip.x) * innerWidth) / 2, ((1 - tip.y) * innerHeight) / 2)
  }
}
