import frogUrl from './frog.webp'

// Paint a sampling mask only. The visible sleigh consists of individual tree particles.
export async function sleigh(count) {
  const frog = new Image()
  frog.src = frogUrl
  await frog.decode()
  const mask = document.createElement('canvas')
  mask.width = 1000
  mask.height = 580
  const c = mask.getContext('2d', { willReadFrequently: true })
  c.lineCap = c.lineJoin = 'round'
  const gold = '#ffb842',
    bright = '#fff0af',
    red = '#e61238',
    fur = '#ba5928',
    cream = '#ffda91'
  function shape(d, fill, stroke = gold, width = 4) {
    const path = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(path)
    }
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = width
      c.stroke(path)
    }
  }
  function dot(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  // Runners, gilded trim and passenger
  shape('M530 445L562 513M811 450L842 514M680 464V514', null, gold, 10)
  shape('M491 469C486 427 426 457 467 498Q489 523 519 521H904Q949 522 963 496', null, bright, 10)
  shape('M495 383Q596 344 825 274Q888 226 913 282L866 446H573Z', '#76122b')
  c.drawImage(frog, 559, 42, 291, 384)
  shape(
    'M486 346C470 315 441 328 457 355C485 422 516 475 596 475L832 475Q876 470 888 405L916 302Q947 280 927 261Q892 236 874 290C843 387 640 429 486 346Z',
    red,
    gold,
    9,
  )
  shape('M505 382Q725 478 885 338M564 451L847 451', null, bright, 5)
  for (let x = 616; x <= 816; x += 50) {
    const y = 429
    shape(`M${x} ${y - 14}l5 10 10 4 -10 4 -5 10 -5 -10 -10 -4 10 -4Z`, bright, null)
  }
  // Two reins reach the collar. Near and far legs have separate depth groups.
  shape('M228 245Q455 425 629 333 M221 253Q380 399 621 339', null, gold, 3)
  shape(
    'M199 285L151 356L85 384L60 408L91 405L170 376L239 321M298 330L348 415L401 452L391 425L375 398L351 319',
    '#914022',
  )
  shape('M352 286Q389 280 399 249Q409 292 373 316', cream)
  shape(
    'M136 189Q163 202 169 269C170 329 207 359 269 342Q306 328 329 343Q397 356 367 293Q355 265 299 276Q230 294 201 202L185 164Z',
    fur,
  )
  shape('M172 243Q187 305 241 329Q192 349 177 300Z', cream, cream)
  shape(
    'M213 304L127 324L120 402L134 414L149 344L239 331M324 309L307 367L391 395L426 413L414 390L345 357L367 320',
    fur,
    gold,
    6,
  )
  shape('M122 398L134 415M411 391L427 413M61 408L78 391M391 430L401 451', null, bright, 10)
  // Branching antlers, ears and a red nose
  shape(
    'M159 157Q122 123 113 67M124 108L92 86L81 57M113 73L131 43M177 153Q222 125 242 48M214 111L264 94L278 68M230 81L210 55L208 23M181 148L182 94',
    null,
    bright,
    9,
  )
  shape('M175 152Q209 127 239 149Q222 181 184 177M124 145Q91 111 75 128Q76 154 112 165', fur)
  shape('M164 134Q117 120 97 167L54 196Q49 233 96 235Q166 238 192 186Q211 153 164 134Z', fur)
  shape('M59 202Q110 187 123 213Q103 244 70 228Z', cream, cream)
  dot(135, 169, 14, bright)
  dot(134, 170, 11, '#100911')
  dot(130, 166, 4, 'white')
  dot(53, 200, 18, red)
  dot(48, 194, 5, '#ffeaea')
  shape('M164 245Q194 244 216 213', null, red, 17)
  for (let i = 0; i < 4; i++) dot(172 + i * 15, 247 - i * i * 3, 5, bright)
  dot(171, 263, 10, gold)
  const pixels = c.getImageData(0, 0, 1000, 580).data
  const samples = []
  for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3] > 145) samples.push(i / 4)
  const ride = new Float32Array(count * 3),
    paint = new Float32Array(count * 3)
  // Shuffle a stratified sample to preserve silhouettes at modest point counts.
  for (let i = 0; i < count; i++) {
    const j = Math.floor(((i + Math.random()) * samples.length) / count)
    const k = samples[j],
      x = k % 1000,
      y = Math.floor(k / 1000)
    const index = Math.floor(Math.random() * (i + 1)) * 3
    for (let n = 0; n < 3; n++) {
      ride[i * 3 + n] = ride[index + n]
      paint[i * 3 + n] = paint[index + n]
      paint[index + n] = (pixels[k * 4 + n] / 255) ** 1.6
    }
    ride[index] = (x - 500) * 0.009
    ride[index + 1] = (290 - y) * 0.009
    ride[index + 2] = Math.random() * 0.065
  }
  return { ride, paint }
}
