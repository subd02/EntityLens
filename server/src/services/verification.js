import { analyzeBatch } from '@entitylens/shared'
import { Entity } from '../models/entity.js'

export const publicSnapshots = {
  name: 'public-snapshot',
  findMany(ids) {
    return Entity.find({ identifier: { $in: ids } }, { _id: 0 }).lean().exec()
  }
}

export async function verifyBatch(input, provider = publicSnapshots) {
  const { results, duplicates } = analyzeBatch(input)
  const ids = results.filter(row => row.valid).map(row => row.normalized)
  // Propagate provider errors so outages never become false negatives.
  let records = []
  if (ids.length) {
    try {
      records = await provider.findMany(ids)
    } catch (cause) {
      const error = new Error('Lookup failed: ' + cause.message, { cause })
      error.name = 'LookupError'
      throw error
    }
  }
  const matches = new Map(records.map(record => [record.identifier, record]))
  return {
    duplicates,
    provider: provider.name,
    results: results.map(row => {
      const entity = matches.get(row.normalized) ?? null
      const verification = !row.valid ? 'Skipped' : entity ? 'Matched' : 'Not Found'
      return { ...row, verification, entity }
    })
  }
}
