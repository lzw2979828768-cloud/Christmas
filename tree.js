import { period } from './gait'
import { sleigh } from './sleigh'
import * as T from 'three'

export async function makeTree(uniforms) {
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
  const tips = []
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
      tips.push({
        level,
        point: new T.Vector3(
          u * len + v * bend * Math.sin(3),
          base - 0.33 * len + 0.19,
          v * len - u * bend * Math.sin(3),
        ),
      })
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
  for (const [name, arr] of Object.entries({
    position: pos,
    tint,
    data,
    ...(await sleigh(pos.length / 3)),
  }))
    geo.setAttribute(name, new T.Float32BufferAttribute(arr, name === 'surface' ? 4 : 3))
  const tree = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      attribute vec3 tint,data,ride,paint;
      attribute vec4 surface;
      varying vec3 color;
      varying float kind;
      uniform vec4 bones[12];
      uniform float time,age,ratio,wish,yaw,flight,rideZoom;
      void main(){
        float seed=data.y, a=seed*6.283185, f=(5.-position.y)*.1;
        vec3 endPos=position;
        if(data.z>2.5)endPos.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*endPos.xz;

        float noise=fract(seed*7843.31);
        float p=noise*6.283185+time*1.85;
        float t=1.;
        vec3 q=endPos;
        if(age<9.){
          // A single rising comet leaves a widening tail. The tail unfolds into
          // a travelling front, landing at the tips of successively lower boughs.

          float lag=seed*seed;
          float fly=clamp((age-1.15*lag)/2.75,0.,1.);
          float spin=fly*10.5-.6;
          float radius=(.12+1.98*sin(fly*3.14159))*(1.-fly*.42);

          vec3 trail=vec3(radius*sin(spin),mix(-4.48,4.48,fly),radius*cos(spin));
          trail+=vec3(cos(p),sin(a*27.),sin(p))*(.038+lag*.87)*fract(seed*239.);
          float arrival=2.65+f*3.43+seed*.63+length(position.xz)*.15;
          t=smoothstep(arrival,arrival+1.26,age);
          float front=clamp((age-2.8-seed*.56)/3.7,0.,1.);
          float angle=front*19.+a+noise*2.5;
          float d=(.14+front*3.12)*(.67+noise*.5);
          vec3 plume=vec3(cos(angle)*d,4.48-front*8.53+.43*sin(a*8.)+.32*(noise-.5),sin(angle)*d);
          q=mix(mix(trail,plume,smoothstep(2.55,3.82,age)),endPos,t);
        }
        q.y+=sin(time*1.4+position.x*2.)*.012;

        float flash=pow(.5+.5*sin(time*(1.9+seed*2.)+seed*1803.),8.);
        kind=data.z;
        color=tint*(.72+.82*flash)*(.13+.87*t);
        if(kind>0.)color*=1.4;
        float size=data.x*(1.+.42*flash);
        if(wish>0.){
          vec3 target=ride;
          float phase=time*${(2 * Math.PI) / period};
          float joint=surface.w;
          vec3 localNormal=surface.xyz;
          if(joint>=5.){
            vec4 bone=bones[int(joint)-5];
            mat2 turn=mat2(bone.z,bone.w,-bone.w,bone.z);
            target.xy=bone.xy+turn*ride.xy;
            localNormal.xy=turn*localNormal.xy;
          }
          // Rigid pitch and lift preserve leg lengths and keep reins attached.
          mat2 pitch=mat2(.99452,-.10453,.10453,.99452);
          target.xy=pitch*target.xy+vec2(flight,.082*cos(phase)-.13*flight);
          localNormal.xy=pitch*localNormal.xy;
          vec3 normal=normalize(normalMatrix*localNormal);
          float diffuse=max(0.,dot(normal,vec3(-.36,.73,.58)));
          float rim=pow(1.-abs(normal.z),3.);
          vec3 lit=paint*(.59+.47*diffuse+.24*flash)+vec3(.38,.24,.10)*rim;
          float grain=2.55+.57*noise;
          if(joint==4.){
            lit=paint*(.78+.24*diffuse+.12*flash+.065*max(normal.z,0.));
            grain=2.4+.36*noise;
          }
          if(seed<.012 && joint!=4.){
            float wake=fract(time*.66+noise);
            target=vec3(3.34+3.9*wake+flight,-2.36-.51*wake+.39*sin(a*490.)+.13*sin(7.*wake+time),sin(a*729.));
            lit=vec3(1.,.68,.24)*(1.-wake)*(.24+.58*flash);
            grain=1.+3.2*flash;
          }
          color=mix(color,lit,wish);
          size=mix(size,grain*rideZoom,wish);
          q=mix(q,target,wish)+sin(wish*3.14159)*vec3(cos(p),sin(a*51.),sin(p))*1.8;
        }
        vec4 view=modelViewMatrix*vec4(q,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=max(1.,size*ratio*16./(-view.z));
        if(t<1.){
          float head=1.-smoothstep(.0,.75,seed);
          float light=(.045+.056*head)*smoothstep(0.,.6,age);
          vec3 dustColor=mix(vec3(.52,.74,1.),vec3(1.,.79,.46),step(.89,noise));
          color=mix(dustColor*light*(.5+flash),color,smoothstep(.04,.96,t));
          gl_PointSize*=mix(.58+.34*noise,1.,t);
          color*=mix(step(seed,.54+.15*smoothstep(3.,6.,age))+.075,1.,t);
        }
      }`,
      fragmentShader: `
      varying vec3 color;
      varying float kind;
      uniform float wish;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float d=dot(p,p);
        if(d>1.)discard;
        if(wish>.75){
          gl_FragColor=vec4(color,mix(exp(-3.4*d)*.75,1.-.23*d,smoothstep(.75,.99,wish)));
          return;
        }
        float v=exp(-3.4*d);
        if(kind>.5 && kind<1.5) v+=exp(-abs(p.x*p.y)*38.)*(1.-d);
        if(kind>1.5 && kind<2.5)v=exp(-4.*d)*(1.-d);
        gl_FragColor=vec4(color,v*(1.-.32*wish));
      }`,
    }),
  )
  tree.userData.tips = tips
  return tree
}
