// Let Vite choose a separate URL for web builds and a data URL offline.
const tracks = import.meta.glob('./Merry Christmas Mr. Lawrence.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
})
const button = document.querySelector('#music')
const recording = Object.values(tracks)[0]
const audio = new Audio()
audio.preload = 'metadata'
audio.loop = true
audio.volume = 0.52
const title = 'Merry Christmas Mr. Lawrence'
let original, current

function status(text, playing = false) {
  button.setAttribute('aria-pressed', String(playing))
  button.querySelector('span').textContent = text
}

// A denied autoplay request can only be retried inside a user gesture.
// Disarm all retries when playback starts or the user explicitly pauses.
const gestures = ['pointerdown', 'pointerup', 'keydown', 'click']
function listen(enabled) {
  for (const event of gestures) {
    if (enabled) document.addEventListener(event, unlock, true)
    else document.removeEventListener(event, unlock, true)
  }
}
function unlock(event) {
  if (button.contains(event.target) || event.repeat || event.key === 'Escape') return
  if (audio.paused) play()
}
async function play() {
  listen(false)
  if (audio.error) audio.load()
  try {
    await audio.play()
  } catch (error) {
    if (error.name === 'AbortError') return
    if (error.name === 'NotAllowedError') {
      status('开启音乐')
      listen(true)
    } else status('音频加载失败')
  }
}
audio.onplay = () => status('暂停音乐', true)
audio.onpause = () => status('开启音乐')
audio.onerror = () => status('音频加载失败')
button.onclick = () => {

  if (audio.paused) play()
  else {
    listen(false)
    audio.pause()
  }
}

function switchTrack(track, name) {
  current = track
  button.title = name
  if (!track.src) return status('请选择音乐')
  audio.src = track.src
  play()
}

export function initMusic(embedded) {
  original = embedded || { src: recording, custom: false }
  switchTrack(original, original.custom ? '专属配乐' : title)
}

// Probe a private local URL before replacing the playing track or saving a copy.
async function encodeMusic(blob) {
  if (!blob.size) throw Error()
  const probe = new Audio()
  const url = URL.createObjectURL(blob)
  try {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(reject, 15000)
      probe.oncanplay = () => { clearTimeout(timeout); resolve() }
      probe.onerror = () => { clearTimeout(timeout); reject() }
      probe.preload = 'auto'
      probe.src = url
    })
    return await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function chooseMusic(file) {
  const track = file ? { src: await encodeMusic(file), custom: true } : original
  const name = file?.name || (track.custom ? '专属配乐' : title)
  switchTrack(track, name)
  return name
}

export async function exportMusic() {
  try {
    if (current.src.startsWith('data:')) {
      // The standalone build already carries its original recording in the script.
      return current.src === recording ? undefined : current
    }
    const response = await fetch(current.src, { cache: 'no-store', signal: AbortSignal.timeout(90000) })
    if (response.status !== 200) throw Error()
    const blob = await response.blob()
    const size = Number(response.headers.get('content-length'))
    if (size && !response.headers.has('content-encoding') && size !== blob.size) throw Error()
    return { src: await encodeMusic(blob), custom: false }
  } catch {
    throw Error('未能完整读取配乐。请检查网络后重试，或选择本地 MP3 再导出。')
  }
}
