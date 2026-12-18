import express from 'express'
import { fileURLToPath } from 'node:url'
import { companyTypes, editions, formats, listings, minYear, states } from '@entitylens/shared'
import { analyze } from '../controllers/analyze.js'
import snapshots from '../data/entities.json' with { type: 'json' }

const industryCount = new Set(Object.values(editions).flatMap(Object.keys)).size
const examples = snapshots.map(({identifier, name, entityType}) => ({identifier, name, entityType}))
  .sort((a,b) => a.name.localeCompare(b.name))

export function createApi(provider, publicDir = new URL('../../../client/public/',import.meta.url)) {
  const pdf = fileURLToPath(new URL('entitylens-reference.pdf', publicDir))
  const router = express.Router()
  router.get('/reference', (_req, res) => {
    res.json({
      states, companyTypes, listings, industryCount, industryEditions: Object.keys(editions),
      minYear, maxYear: new Date().getFullYear(), batchLimit: formats.batchLimit,
      cinLength: formats.cinLength, llpinLengths: formats.llpinLengths,
      datasetUrl: '/api/dataset', examples
    })
  })
  router.get('/dataset', (_req, res, next) => res.download(pdf, error => {
    if (!error) return
    if (res.headersSent) return next(error)
    res.status(503).json({error:'Testing PDF unavailable.'})
  }))
  router.post('/analyze', express.json({ limit: '64kb' }), analyze(provider))
  return router
}
