import { publicSnapshots, verifyBatch } from '../services/verification.js'

function summarize(rows) {
  const count = predicate => rows.filter(predicate).length
  const valid = count(row => row.valid)
  const matched = count(row => row.verification === 'Matched')
  return {
    total: rows.length, valid, invalid: rows.length - valid,
    companies: count(row => row.entityType === 'Company'),
    llps: count(row => row.entityType === 'LLP'),
    unknown: count(row => row.entityType === 'Unknown'),
    matched, notFound: valid - matched, skipped: rows.length - valid
  }
}

export function analyze(provider = publicSnapshots) {
  return async (req, res) => {
    res.set('Cache-Control', 'no-store')
    if (!req.is('application/json')) {
      return res.status(415).json({ error: 'Send IDs as application/json.' })
    }
    const ids = req.body?.ids
    const text = value => typeof value === 'string'
    if (!text(ids) && !(Array.isArray(ids) && ids.every(text))) {
      return res.status(400).json({ error: 'Expected ids as text or an array of strings.' })
    }
    try {
      const batch = await verifyBatch(ids, provider)
      res.json({ ...batch, summary: summarize(batch.results) })
    } catch (error) {
      if (error instanceof RangeError) return res.status(400).json({ error: error.message })
      if (error.name === 'LookupError') {
        return res.status(503).json({ error: 'Entity lookup unavailable. Try again later.' })
      }
      throw error
    }
  }
}
