// A music box arrangement of the traditional Silent Night melody.
const notes =
  'G4:3 A4:1 G4:2 E4:6 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 B4:6 C5:4 C5:2 G4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 F5:3 D5:1 B4:2 C5:6 E5:6 C5:2 G4:2 E4:2 G4:3 F4:1 D4:2 C4:12'.split(
    ' ',
  )
let audio,
  next,
  index = 0
function schedule() {
  while (next < audio.currentTime + 0.5) {
    const [key, duration] = notes[index++ % notes.length].split(':')
    const midi = 12 * (Number(key[1]) + 1) + 'C D EF G A B'.indexOf(key[0])
    for (const harmonic of [1, 2, 3]) {
      const osc = audio.createOscillator(),
        gain = audio.createGain()
      osc.frequency.value = 440 * 2 ** ((midi - 69) / 12) * harmonic
      gain.gain.setValueAtTime(0, next)
      gain.gain.linearRampToValueAtTime(0.095 / harmonic ** 2, next + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, next + 3 / harmonic)
      osc.connect(gain).connect(audio.destination)
      osc.start(next)
      osc.stop(next + 3)
    }
    next += duration * 0.28
  }
}
const button = document.querySelector('#music')
button.onclick = async () => {
  if (!audio) {
    audio = new AudioContext()
    next = audio.currentTime + 0.04
    schedule()
    setInterval(schedule, 200)
  }
  const playing = button.getAttribute('aria-pressed') === 'true'
  if (playing) await audio.suspend()
  else await audio.resume()
  button.setAttribute('aria-pressed', String(!playing))
  button.querySelector('span').textContent = playing ? '开启音乐' : '暂停音乐'
}
