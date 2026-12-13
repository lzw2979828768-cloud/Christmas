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
button.title = 'Merry Christmas Mr. Lawrence · 坂本龙一'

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
  if (!audio.src) {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'audio/*'
    input.onchange = () => {
      if (!input.files.length) return
      audio.src = URL.createObjectURL(input.files[0])
      play()
    }
    input.click()
  } else if (audio.paused) play()
  else {
    listen(false)
    audio.pause()
  }
}
if (recording) {
  audio.src = recording
  play()
} else status('选择音乐')
