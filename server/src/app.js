import express from 'express'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { pingDatabase } from './config/database.js'
import { createApi } from './routes/api.js'

export function createApp(checkDatabase = pingDatabase, provider, { serveClient = false } = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.use((_req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff')
    res.set('Referrer-Policy', 'no-referrer')
    next()
  })

  app.get('/api/health', async (_req, res) => {
    res.set('Cache-Control', 'no-store')
    try {
      if (provider?.name === 'bundled-snapshot') return res.json({status:'ok',database:'bundled-snapshot'})
      await checkDatabase()
      res.json({ status: 'ok', database: 'connected' })
    } catch {
      res.status(503).json({ status: 'unavailable', database: 'unreachable' })
    }
  })

  const dist = new URL('../../client/dist/', import.meta.url)
  app.use('/api', createApi(provider, serveClient ? dist : undefined))
  if (serveClient) {
    if (!existsSync(new URL('index.html', dist))) throw new Error('Missing client build. Run npm run build first.')
    app.use('/assets', express.static(fileURLToPath(new URL('assets/',dist)), { immutable: true, maxAge: '1y' }))
    app.use(express.static(fileURLToPath(dist), { maxAge: 0 }))
  }
  app.use((_req, res) => res.status(404).json({ error: 'Route not found' }))
  app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err)
    if (err.status === 413) return res.status(413).json({ error: 'Request exceeds 64 KiB.' })
    if (err.status === 415) return res.status(415).json({ error: 'Unsupported encoding.' })
    if (err.status === 400) return res.status(400).json({ error: 'Invalid JSON request.' })
    res.status(500).json({ error: 'Unexpected server error.' })
  })
  return app
}

