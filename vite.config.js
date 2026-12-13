import { readFileSync } from 'node:fs'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default ({ mode }) => ({
  base: './',
  build: {
    target: 'esnext',
    // Inlined JS resolves relative audio URLs from the HTML directory.
    assetsDir: '',
    cssCodeSplit: false,
    assetsInlineLimit: (file) => mode === 'offline' || !file.endsWith('.mp3'),
    chunkSizeWarningLimit: mode === 'offline' ? 18000 : 1000,
  },
  plugins: [
    viteSingleFile({ useRecommendedBuildConfig: false }),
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
})
