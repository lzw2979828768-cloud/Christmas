import './album.css'
import { initMusic, exportMusic, chooseMusic } from './music'
import markup from './album.html?raw'

// Save only the original app shell. Never serialize the editor, its draft,
// file names or thumbnails when creating a standalone copy.
const embedded = document.querySelector('#memories')
const payload = embedded.textContent.trim() ? JSON.parse(embedded.textContent) : null
embedded.textContent = ''
const shell = document.body.innerHTML
initMusic(payload?.music)
const key = location.pathname + ':' + (payload?.id || 'local')
const $ = (sel) => document.querySelector(sel)
const limit = 10
const pad = (n) => String(n).padStart(2, '0')

function localAlbum(value) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('noel-photos', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('albums')
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('blocked'))
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('albums', value ? 'readwrite' : 'readonly')
      const store = tx.objectStore('albums')
      const op = value ? store.put(value, key) : store.get(key)
      tx.oncomplete = () => resolve(op.result)
      tx.onabort = () => reject(tx.error)
      db.close()
    }
  })
}

async function photo(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw Error()
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1920 / Math.max(img.naturalWidth, img.naturalHeight))
    const w = (canvas.width = Math.max(1, Math.round(img.naturalWidth * scale)))
    const h = (canvas.height = Math.max(1, Math.round(img.naturalHeight * scale)))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff9ef'
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(img, 0, 0, w, h)
    return { w, h, src: canvas.toDataURL('image/jpeg', 0.9) }
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function download(items) {
  const script = document.querySelector('head script[type=module]:not([src])')
  if (!script) throw Error('请在打包后的 dist/index.html 中导出')
  const music = await exportMusic()
  const data = JSON.stringify({ id: crypto.randomUUID(), items, music }).replaceAll('<', '\\u003c')
  const html = shell.replace(
    '<div hidden="" id="memories"></div>',
    () => '<div hidden="" id="memories">' + data + '</div>',
  )
  if (html === shell) throw Error('无法写入照片，请重新打开文件')
  const url = URL.createObjectURL(
    new Blob(
      [
        '<!doctype html><html lang="zh-CN"><head>',
        document.head.innerHTML,
        '</head><body>',
        html,
        '</body></html>',
      ],
      { type: 'text/html;charset=utf-8' },
    ),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = '我的圣诞回忆.html'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

export function createAlbum({ apply, locate, select, reduced }) {
  document.body.insertAdjacentHTML('beforeend', markup)
  const editor = $('#album'),
    viewer = $('#viewer'),
    prints = $('#prints'),
    picker = $('#picker')
  const open = $('#memories-open'),
    add = $('#add'),
    hang = $('#hang'),
    save = $('#save-file')
  const picture = $('#picture'),
    image = $('#picture img')
  let items = [],
    draft = [],
    replace = -1,
    busy = false,
    index = 0,
    closing = false,
    noticeTimer
  function notify(text) {
    clearTimeout(noticeTimer)
    $('#notice').textContent = text
    noticeTimer = setTimeout(() => ($('#notice').textContent = ''), 5000)
  }
  function label() {
    open.querySelector('span').textContent = items.length ? '管理回忆' : '添加回忆'
    $('#photo-tip').hidden = !items.length
    $('#photo-tip').textContent = '浏览照片 (' + items.length + ')'
  }
  open.disabled = true
  async function restore() {
    let photos
    try {
      photos = await localAlbum()
    } catch {
      notify('当前浏览器无法保存照片，可导出网页留存。')
    }
    items = photos ?? payload?.items ?? []
    try {
      await apply(items, false)
      label()
    } catch {
      items = []
      notify('照片读取失败，请重新添加。')
    } finally {
      open.disabled = false
    }
  }
  function choose(i = -1) {
    replace = i
    picker.multiple = i < 0
    picker.value = ''
    picker.click()
  }
  function render() {
    prints.replaceChildren()
    if (!draft.length) {
      prints.innerHTML = `<button class="empty"><svg viewBox="0 0 108 82"><g transform="rotate(-12 42 42)"><rect x="18" y="13" width="46" height="57" rx="2" fill="#16243b"/><path d="M24 20h34v37H24z"/></g><g transform="rotate(9 63 42)"><rect x="41" y="17" width="49" height="57" rx="2" fill="#15253e"/><path d="M47 23h37v37H47zM47 51l11-13 9 11 6-6 11 12"/><circle cx="73" cy="32" r="3"/></g><path d="M91 2v16M83 10h16M12 41v10M7 46h10"/></svg>选择照片<small>也可以把照片拖到这里</small></button>`
      prints.firstChild.onclick = () => choose()
    }
    draft.forEach((item, i) => {
      const cell = document.createElement('div')
      cell.className = 'print'
      cell.innerHTML = `<button class="replace" aria-label="替换第 ${i + 1} 张"><img alt=""></button><button class="remove" aria-label="删除第 ${i + 1} 张">×</button><div class="order"><button aria-label="前移第 ${i + 1} 张">‹</button>${pad(i + 1)}<button aria-label="后移第 ${i + 1} 张">›</button></div>`
      cell.querySelector('img').src = item.src
      const [swap, del, prev, next] = cell.querySelectorAll('button')
      swap.onclick = () => choose(i)
      del.onclick = () => {
        draft.splice(i, 1)
        render()
      }
      prev.disabled = i === 0
      next.disabled = i === draft.length - 1
      function move(to) {
        draft.splice(to, 0, ...draft.splice(i, 1))
        render()
      }
      prev.onclick = () => move(i - 1)
      next.onclick = () => move(i + 1)
      prints.append(cell)
    })
    add.hidden = !draft.length
    add.disabled = draft.length === limit
    $('#total').textContent = draft.length + ' / 10'
    hang.textContent = draft.length || !items.length ? '挂到圣诞树上' : '清空圣诞树'
    hang.disabled = !draft.length && !items.length
    save.disabled = !draft.length
    $('#message').textContent = draft.length
      ? '点照片替换，用左右箭头排序。导出会包含当前照片和所选音乐。'
      : ''
  }
  function lock(on) {
    busy = on
    editor.inert = on
  }
  async function upload(files, slot) {
    if (busy || !files.length) return
    lock(true)
    const room = slot < 0 ? limit - draft.length : 1
    let failed = 0
    try {
      for (const f of [...files].slice(0, room)) {
        $('#message').textContent = '正在处理照片…'
        try {
          const item = await photo(f)
          if (slot < 0) draft.push(item)
          else draft[slot] = item
        } catch {
          failed++
        }
      }
      render()
      if (files.length > room || failed)
        $('#message').textContent =
          (files.length > room ? '最多 10 张，已跳过超出部分。' : '') +
          (failed ? failed + ' 张无法读取，请使用 JPG、PNG 或 WebP。' : '')
    } finally {
      lock(false)
    }
  }
  open.onclick = () => {
    draft = items.slice()
    render()
    editor.showModal()
  }
  add.onclick = () => choose()
  picker.onchange = () => upload(picker.files, replace)
  editor.ondragover = (e) => e.preventDefault()
  editor.ondrop = (e) => {
    e.preventDefault()
    upload(e.dataTransfer.files, -1)
  }
  editor.onclose = () => {
    draft = []
    prints.replaceChildren()
    picker.value = ''
  }
  editor.oncancel = (e) => {
    if (busy) e.preventDefault()
  }
  editor.querySelector('.dismiss').onclick = () => editor.close()
  const songFile = $('#song-file')
  function showSong(name, changed) {
    $('#song').textContent = '♫ ' + name
    $('#song').title = name
    $('#reset-song').hidden = !changed
  }
  showSong(payload?.music?.custom ? '专属配乐' : 'Merry Christmas Mr. Lawrence', false)
  $('#change-song').onclick = () => songFile.click()
  $('#reset-song').onclick = () => changeSong(null)
  songFile.onchange = () => {
    const file = songFile.files[0]
    songFile.value = ''
    if (file) changeSong(file)
  }
  async function changeSong(file) {
    lock(true)
    $('#message').textContent = '正在检查音乐…'
    try {
      const name = await chooseMusic(file)
      showSong(name, !!file)
      $('#message').textContent = '配乐已切换，本次打开有效。导出网页可永久保留。'
    } catch {
      $('#message').textContent = '无法读取这首音乐，请选择可播放的 MP3。'
    } finally {
      lock(false)
    }
  }
  save.onclick = async () => {
    lock(true)
    $('#message').textContent = '正在读取并嵌入配乐，请稍候…'
    try {
      await download(draft)
      $('#message').textContent = '已生成独立网页。要同步更新当前树，请点击「挂到圣诞树上」。'
    } catch (error) {
      $('#message').textContent = error.message
    } finally {
      lock(false)
    }
  }
  hang.onclick = async () => {
    lock(true)
    try {
      await apply(draft, true)
      items = draft.slice()
      label()
      try {
        await localAlbum(items)
      } catch {
        notify('本机存储不可用，请导出网页保存照片。')
      }
      editor.close()
    } catch {
      $('#message').textContent = '无法生成相框，请更换照片重试。'
    } finally {
      lock(false)
    }
  }

  const [prev, next] = viewer.querySelectorAll('.paging button')
  for (let i = 0; i < 74; i++) {
    const dot = document.createElement('i')
    const x = Math.random() * 100,
      y = Math.random() * 100
    dot.style.cssText = `left:${i % 2 ? x : i % 4 ? 100 : 0}%;top:${i % 2 ? (i % 4 === 1 ? 0 : 100) : y}%;animation-delay:-${Math.random() * 4}s`
    $('.glints').append(dot)
  }
  function fit() {
    const item = items[index]
    if (!item) return
    const padX = parseFloat(getComputedStyle(picture).paddingLeft)
    const padY = parseFloat(getComputedStyle(picture).paddingBottom)
    const scale = Math.min(
      (innerWidth * 0.9 - padX * 2) / item.w,
      (innerHeight * 0.74 - padX - padY) / item.h,
    )
    picture.style.width = item.w * scale + 2 * padX + 'px'
    picture.style.height = item.h * scale + padY + padX + 'px'
  }
  function display() {
    image.src = items[index].src
    image.alt = '圣诞回忆 ' + (index + 1)
    viewer.querySelector('output').textContent = pad(index + 1) + ' / ' + pad(items.length)
    prev.hidden = next.hidden = items.length === 1
    fit()
  }
  function fly() {
    const target = locate(index)
    const dx = target.x - innerWidth / 2,
      dy = target.y - innerHeight / 2
    const small = `translate(${dx}px,${dy}px) rotate(${target.angle}rad) scale(${target.width / picture.offsetWidth})`
    const keyframes = [
      { transform: small, opacity: 0.25 },
      {
        transform: `translate(${dx * 0.44}px,${dy * 0.44 - 50}px) scale(.49) rotate(-5deg)`,
        opacity: 0.98,
      },
      { transform: 'none', opacity: 1 },
    ]
    const options = {
      duration: reduced ? 1 : 650,
      easing: 'cubic-bezier(.4,0,.15,1)',
    }
    const width = picture.offsetWidth,
      height = picture.offsetHeight
    if (!reduced)
      for (let i = 0; i < 65; i++) {
        const dot = document.createElement('i')
        dot.className = 'trail'
        viewer.append(dot)
        const a = i * 2.4,
          r = 25 + Math.random() * 76
        const move = dot.animate(
          [
            { transform: `translate(${dx}px,${dy}px)`, opacity: 0 },
            {
              transform: `translate(${dx * 0.5 + r * Math.cos(a)}px,${dy * 0.5 - 50 + r * Math.sin(a)}px)`,
              opacity: 1,
            },
            {
              transform: `translate(${Math.cos(a) * width * 0.65}px,${Math.sin(a) * height * 0.65}px)`,
              opacity: 0,
            },
          ],
          { ...options, delay: Math.random() * 100 },
        )
        move.onfinish = () => dot.remove()
      }
    return picture.animate(keyframes, options)
  }
  function change(step) {
    if (closing || items.length < 2) return
    index = (index + step + items.length) % items.length
    select(index)
    display()
    picture.animate(
      [
        { transform: 'translateX(' + step * 50 + 'px)', opacity: 0.2 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: reduced ? 1 : 300 },
    )
  }
  function close() {
    if (closing) return
    closing = true
    // Keep the viewer at its current transform if the user closes it mid-flight.
    const initial = getComputedStyle(picture).transform
    const start = initial === 'none' ? new DOMMatrix() : new DOMMatrix(initial)
    for (const animation of picture.getAnimations()) animation.cancel()
    const target = locate(index)
    const dx = target.x - innerWidth / 2,
      dy = target.y - innerHeight / 2
    const width = picture.offsetWidth,
      height = picture.offsetHeight
    const endWidth = Math.min(width, (height * 320) / 358)
    const endHeight = (endWidth * 358) / 320
    const frame = target.horizontal
    const side = target.vertical
    const pad = parseFloat(getComputedStyle(picture).paddingLeft)
    const foot = parseFloat(getComputedStyle(picture).paddingBottom)
    const crop = image.parentElement
    const innerW = width - 2 * pad
    const innerH = height - pad - foot
    const frames = [],
      cropFrames = [],
      imageFrames = []
    // Fixed layout: project the paper, clip its aperture, then compensate
    // the image scale so portrait and landscape photos crop without stretching.
    for (let k = 0; k <= 36; k++) {
      const t = k / 36
      const s = t * t * (3 - 2 * t),
        arc = Math.sin(Math.PI * s)
      const mix = (a, b) => a + (b - a) * s
      const x = mix(start.e, dx),
        y = mix(start.f, dy) - arc * Math.min(40, Math.hypot(dx, dy) * 0.18)
      const a = mix(start.a, frame.x / endWidth),
        b = mix(start.b, frame.y / endWidth)
      const c = mix(start.c, side.x / endHeight),
        d = mix(start.d, side.y / endHeight)
      const w = mix(width, endWidth),
        h = mix(height, endHeight)
      const margin = mix(pad, (endWidth * 12) / 320)
      const bottom = mix(foot, (endWidth * 50) / 320)
      const sx = w / width,
        sy = h / height
      const cx = (w - 2 * margin) / innerW
      const cy = (h - margin - bottom) / innerH
      const cover = Math.max(cx, cy)
      const offset = ((margin - bottom) / sy - (pad - foot)) / 2
      frames.push({ transform: 'matrix(' + [a * sx, b * sx, c * sy, d * sy, x, y].join(',') + ')' })
      cropFrames.push({ transform: `translateY(${offset}px) scale(${cx / sx},${cy / sy})` })
      imageFrames.push({ transform: `scale(${cover / cx},${cover / cy})` })
    }
    viewer.classList.add('returning')
    const options = { duration: reduced ? 1 : 820, fill: 'forwards' }
    const flight = picture.animate(frames, options)
    const clip = crop.animate(cropFrames, options)
    const content = image.animate(imageFrames, options)
    flight.onfinish = () => {
      viewer.close()
      flight.cancel()
      clip.cancel()
      content.cancel()
      viewer.classList.remove('returning')
      image.removeAttribute('src')
      closing = false
    }
  }
  viewer.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  viewer.querySelector('.dismiss').onclick = close
  viewer.onclick = (e) => {
    if (e.target === viewer) close()
  }
  viewer.onkeydown = (e) => {
    if (e.key === 'ArrowLeft') change(-1)
    if (e.key === 'ArrowRight') change(1)
  }
  prev.onclick = () => change(-1)
  next.onclick = () => change(1)
  let startX
  picture.onpointerdown = (e) => {
    startX = e.clientX
    picture.setPointerCapture(e.pointerId)
  }
  image.draggable = false
  picture.onpointerup = (e) => {
    if (Math.abs(e.clientX - startX) > 48) change(Math.sign(startX - e.clientX))
  }
  addEventListener('resize', () => {
    if (viewer.open) fit()
  })
  restore()
  const controls = {
    get paused() {
      return viewer.open || editor.open
    },
    get selected() {
      return viewer.open ? index : -1
    },
    show(i) {
      if (!items[i] || viewer.open) return
      index = i
      viewer.showModal()
      display()
      fly()
    },
  }
  $('#photo-tip').onclick = () => {
    select(0)
    requestAnimationFrame(() => controls.show(0))
  }
  return controls
}
