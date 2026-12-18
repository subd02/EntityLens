import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath } from 'node:url'

export default defineConfig(({ mode }) => {
  const serverDir = fileURLToPath(new URL('../server/', import.meta.url))
  const port = process.env.PORT || loadEnv(mode, serverDir, 'PORT').PORT || 4000
  return {
    server: {
      host: '127.0.0.1',
      proxy: { '/api': 'http://127.0.0.1:' + port }
    }
  }
})
