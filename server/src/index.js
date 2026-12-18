import { createApp } from './app.js'
import { connectDatabase, disconnectDatabase } from './config/database.js'

const port = Number(process.env.PORT || 4000)
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535')
}

import records from './data/entities.json' with { type: 'json' }

const hosted = process.env.RENDER === 'true'
const bundled = hosted && !process.env.MONGODB_URI
const host = hosted ? '0.0.0.0' : '127.0.0.1'
const snapshot = {
  name: 'bundled-snapshot',
  async findMany(ids) {
    const wanted = new Set(ids)
    return records.filter(record => wanted.has(record.identifier))
  }
}
const app = createApp(undefined, bundled ? snapshot : undefined, { serveClient: process.argv.includes('--serve-client') })
try {
  if (!bundled) await connectDatabase()
} catch {
  console.error('MongoDB connection failed. Check MONGODB_URI and database availability.')
  process.exit(1)
}

const server = app.listen(port, host, async error => {
  if (error) {
    console.error('API startup failed', error.code)
    await disconnectDatabase()
    process.exitCode = 1
    return
  }
  console.log('EntityLens listening at http://' + host + ':' + port)
})

function shutdown() {
  server.close(() => disconnectDatabase())
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)

