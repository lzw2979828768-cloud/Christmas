import { readFileSync } from 'node:fs'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default {
  build: { target: 'esnext' },
  plugins: [
    viteSingleFile(),
    {
      name: 'include-licenses',
      transformIndexHtml(html) {
        const licenses = ['three', '@fontsource/great-vibes'].map((pkg) =>
          readFileSync('node_modules/' + pkg + '/LICENSE', 'utf8'),
        )
        return html.replace('</body>', '<!--\n' + licenses.join('\n') + '\n-->\n</body>')
      },
    },
  ],
}
