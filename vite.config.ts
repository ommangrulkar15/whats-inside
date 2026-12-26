import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** GitHub Pages serves the site under /whats-inside/. Paths in the code start at "/", so a build for Pages moves them there. */
const base = process.env.REPO ? `/${process.env.REPO}/` : '/'
const moveRoot: Plugin = {
  name: 'move-root', enforce: 'pre', apply: 'build',
  transform: (code, id) => (base === '/' || !/[\\/]src[\\/].*\.tsx?$/.test(id) ? null : { code: code.replace(/(["'`])\/(?=(?:img|ocr|app)\b|logo|sw\.js|\1)/g, `$1${base}`), map: null }),
}

export default defineConfig({
  base,
  plugins: [moveRoot, react()],
  build: { rollupOptions: { input: { site: 'index.html', app: 'app/index.html' } } },
})
