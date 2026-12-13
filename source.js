import html from './index.html?raw'

// Render the authored HTML as text. Bundled audio and private album data
// only exist in the built document and never enter this decorative layer.
export function showSource(reduced) {
  const pre = document.querySelector('aside pre')
  const code = document.createElement('code')
  const lines = html.trimEnd().split(/\r?\n/)
  for (const line of lines) {
    const row = document.createElement('div')
    for (const text of line.split(/(<\/?[\w-]+|"[^"]*"|\/?>)/g)) {
      if (!text) continue
      if (/^[<>/"]/.test(text)) {
        const token = document.createElement(text.startsWith('"') ? 'b' : 'em')
        token.textContent = text
        row.append(token)
      } else row.append(text)
    }
    code.append(row)
  }
  pre.append(code)
  if (reduced) return
  let motion
  const observer = new ResizeObserver(() => {
    const travel = code.offsetHeight - pre.clientHeight
    motion?.cancel()
    if (travel > 0) {
      motion = code.animate(
        [{ transform: 'translateY(0)' }, { transform: 'translateY(-' + travel + 'px)' }],
        {
          duration: travel * 105,
          iterations: Infinity,
          direction: 'alternate',
          easing: 'linear',
          delay: 2000,
        },
      )
    }
  })
  observer.observe(pre)
  observer.observe(code)
}
