// The supplied recording stays local and is inlined into the offline build.
const tracks = import.meta.glob('./Merry Christmas Mr. Lawrence.mp3', {
  eager: true,
  query: '?inline',
  import: 'default',
})
const button = document.querySelector('#music')
const recording = Object.values(tracks)[0]
const audio = new Audio()
audio.preload = 'none'
audio.loop = true
audio.volume = 0.52
if (recording) audio.src = recording
button.title = 'Merry Christmas Mr. Lawrence · 坂本龙一'
function status(text, playing = false) {
  button.setAttribute('aria-pressed', String(playing))
  button.querySelector('span').textContent = text
}
audio.onplaying = () => status('暂停音乐', true)
audio.onpause = () => status('开启音乐')
audio.onerror = () => status('音频加载失败')
button.onclick = async () => {
  if (!recording) {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'audio/*'
    input.onchange = () => {
      if (!input.files.length) return
      audio.src = URL.createObjectURL(input.files[0])
      audio.play().catch(() => status('请重新播放'))
      button.onclick = toggle
    }
    input.click()
  } else await toggle()
}
async function toggle() {
  if (!audio.paused) audio.pause()
  else await audio.play().catch(() => status('请重新播放'))
}
if (!recording) status('选择音乐')
