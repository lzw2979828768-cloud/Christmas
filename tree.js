import * as T from 'three'

export function makeTree(uniforms) {
  const { sin, cos, random: r, sqrt, PI } = Math,
    tau = 2 * PI
  const pos = [],
    tint = [],
    data = []
  const jitter = () => r() + r() - 1
  function point(x, y, z, color, size, light = 1, kind = 0) {
    pos.push(x, y, z)
    tint.push(...color.map((v) => v * light))
    data.push(size, r(), kind)
  }
  const ice = [0.72, 0.86, 1],
    blue = [0.27, 0.49, 1],
    snow = [1, 0.98, 0.92],
    gold = [1, 0.62, 0.21],
    red = [1, 0.055, 0.14]
  function lamp(x, y, z, c, s) {
    point(x, y, z, c, s, 1, 1)
    point(x, y, z, c, s * 5, 0.14, 2)
  }
  // Each bough has a bent spine with two fans of smaller, tapered sprays.
  for (let level = 0; level < 16; level++) {
    const f = level / 15,
      n = 7 + Math.floor(10 * f)
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n + level * 2.4 + 0.13 * jitter()
      const len = (0.16 + 2.76 * f ** 0.82) * (0.98 + 0.13 * jitter())
      const base = 3.96 - f * 6.94 + 0.1 * jitter()
      const bend = jitter() * 0.3
      const u = cos(a),
        v = sin(a)
      function branch(t, side, dy, scatter, c, s, l) {
        const d = t * len,
          offset = side + bend * sin(t * 3)
        const y = base + len * (0.21 * t - 0.54 * t * t) + 0.19 * t ** 8 + dy
        point(
          u * d - v * offset + scatter * jitter(),
          y + scatter * jitter(),
          v * d + u * offset + scatter * jitter(),
          c,
          s,
          l,
        )
      }
      for (let i = 0; i < 62; i++) branch(r(), 0, 0, 0.038, ice, 1.45, 0.26 + 0.23 * f)
      for (let k = 0; k < 15; k++) {
        const root = k / 17,
          scale = (1 - root) * (0.12 + len * 0.27)
        for (const sign of [-1, 1]) {
          const rise = jitter() * 0.42
          for (let i = 0; i < 9 + 11 * f; i++) {
            const t = r(),
              dy = scale * t * (rise - 0.26 * t)
            const fuzz = 0.018 + 0.12 * scale * (1 - t)
            const color = i % 5 === 0 ? snow : i % 3 === 0 ? blue : ice
            branch(
              root + t * (1 - root) * 0.5,
              sign * scale * t * 0.66,
              dy,
              fuzz,
              color,
              0.8 + 1.6 * r() ** 3,
              (0.14 + 0.56 * r() ** 2) * (0.52 + 0.55 * f),
            )
          }
        }
      }
      if (j % 2 === 0) branch(1, 0, 0, 0.02, ice, 6, 1)
    }
  }
  for (let i = 0; i < 2900; i++) {
    const a = r() * tau,
      y = r() * 7 - 4.54,
      d = 0.17 + 0.025 * jitter() - 0.012 * y
    point(d * cos(a), y, d * sin(a), gold, 1.75, 0.3 + 0.55 * r())
  }
  // Gold ribbon with two strands, bulbs and isolated sparkles.
  for (let i = 0; i < 6500; i++) {
    const f = r(),
      a = f * tau * 5.25 + 0.5,
      d = 0.23 + 2.92 * f ** 0.84 + 0.04 * jitter()
    const x = d * cos(a),
      y = 3.8 - 7.22 * f + 0.11 * sin(a * 3) + (i % 2) * 0.065 + 0.04 * jitter(),
      z = d * sin(a)
    if (i % 49 === 0) lamp(x, y, z, i % 3 ? gold : blue, 4 + r() * 4)
    else point(x, y, z, gold, 1 + r() * 1.1, 0.32 + r() * 0.42)
  }
  for (let i = 0; i < 60; i++) {
    const f = 0.1 + i / 67,
      a = i * 2.4,
      d = 0.08 + 2.86 * f ** 0.84
    const x = d * cos(a),
      z = d * sin(a),
      y = 3.86 - 7.61 * f
    const rad = 0.082 + 0.088 * sqrt(f) * r(),
      c = i % 4 ? red : gold
    for (let j = 0; j < 245; j++) {
      const h = 2 * r() - 1,
        b = r() * tau,
        m = sqrt(1 - h * h)
      point(
        x + rad * cos(b) * m,
        y + rad * h,
        z + rad * sin(b) * m,
        c,
        1.68,
        0.32 + 0.44 * h * h + 0.23 * r(),
      )
    }
    for (let j = 0; j < 28; j++)
      point(x + 0.016 * jitter(), y + rad + r() * 0.09, z, gold, 1.3, 0.8)
    lamp(x - 0.35 * rad, y + rad * 0.55, z + 0.78 * rad, snow, 3)
  }
  // Give the star a little depth so it still shines edge-on.
  for (let i = 0; i < 2100; i++) {
    const k = i % 10,
      a = (k * PI) / 5,
      b = a + PI / 5,
      t = r(),
      scale = i % 4 ? 1 : r()
    const A = (k % 2 ? 0.212 : 0.49) * (1 - t),
      B = (k % 2 ? 0.49 : 0.212) * t
    point(
      (sin(a) * A + sin(b) * B) * scale,
      4.48 + (cos(a) * A + cos(b) * B) * scale,
      0.045 * jitter(),
      gold,
      1.8,
      0.72,
      3,
    )
  }
  lamp(0, 4.48, 0, gold, 21)
  for (let i = 0; i < 200; i++) {
    const a = r() * tau,
      f = r(),
      d = (0.3 + 2.9 * f ** 0.8) * (0.72 + r() * 0.44)
    lamp(d * cos(a), 3.95 - 7.76 * f, d * sin(a), i % 2 ? blue : ice, 2 + r() ** 3 * 7)
  }
  const geo = new T.BufferGeometry()
  for (const [name, arr] of Object.entries({ position: pos, tint, data }))
    geo.setAttribute(name, new T.Float32BufferAttribute(arr, 3))
  return new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      attribute vec3 tint,data;
      varying vec3 color;
      varying float kind;
      uniform float time,age,ratio,wish,yaw;
      void main(){
        float seed=data.y, a=seed*6.283185, f=(5.-position.y)*.1;
        float t=smoothstep(0.,1.,(age-1.03-2.1*f-.42*seed)/1.6);
        float p=a*19.+t*5.+f*8.;
        float d=(.35+3.*f)*(.25+fract(seed*47.));
        vec3 start=vec3(cos(p)*d,4.-f*7.+sin(a*5.)*1.8,sin(p)*d);
        vec3 endPos=position;
        if(data.z>2.5)endPos.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*endPos.xz;
        float fly=clamp(age*.7-seed*.51,0.,1.);
        float spin=fly*10.;
        vec3 trail=vec3(1.7*sin(spin),fly*7.6-3.7,cos(spin))+(start-vec3(0.,4.-f*7.,0.))*.21;
        vec3 q=mix(mix(trail,start,smoothstep(.9,2.6,age)),endPos,t);
        q.y+=sin(time*1.4+position.x*2.)*.012;
        float spread=sin(wish*3.14159);
        vec3 heart=vec3(16.*pow(abs(sin(a)),3.)*sign(sin(a)),
          13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a)+2.,0.)*.204;
        heart*=.96+.07*fract(seed*15321.);
        q=mix(q,heart,wish)+spread*vec3(cos(p),sin(a*51.),sin(p))*2.;
        vec4 view=modelViewMatrix*vec4(q,1.);
        gl_Position=projectionMatrix*view;
        kind=data.z;
        float flash=pow(.5+.5*sin(time*(1.9+seed*2.)+seed*1803.),8.);
        gl_PointSize=max(1.,data.x*ratio*16./(-view.z)*(1.+.42*flash));
        color=mix(tint,vec3(.09,.023,.034),wish)*(.72+.82*flash)*(.13+.87*t);
        if(kind>0.)color*=1.4;
        float comet=(1.-smoothstep(.88,1.8,age))*(1.-seed);
        color+=comet*vec3(.1,.17,.28);
      }`,
      fragmentShader: `
      varying vec3 color;
      varying float kind;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float d=dot(p,p);
        if(d>1.)discard;
        float v=exp(-3.4*d);
        if(kind>.5 && kind<1.5) v+=exp(-abs(p.x*p.y)*38.)*(1.-d);
        if(kind>1.5 && kind<2.5)v=exp(-4.*d)*(1.-d);
        gl_FragColor=vec4(color,v);
      }`,
    }),
  )
}
