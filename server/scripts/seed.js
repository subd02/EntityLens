import records from '../src/data/entities.json' with { type: 'json' }
import { connectDatabase, disconnectDatabase } from '../src/config/database.js'
import { Entity } from '../src/models/entity.js'
import { verifyBatch } from '../src/services/verification.js'
import assert from 'node:assert/strict'

const ids = records.map(record => record.identifier)
assert.equal(new Set(ids).size, records.length)
await Promise.all(records.map(record => new Entity(record).validate()))
try {
  await connectDatabase()
  await Entity.init()
  const result = await Entity.bulkWrite(records.map(record => ({
    updateOne: {
      filter: { identifier: record.identifier },
      update: { $set: record },
      upsert: true
    }
  })))
  const batch = await verifyBatch(ids)
  assert.deepEqual(batch.results.map(row => row.entity),records)
  console.log('Inserted',result.upsertedCount,'Updated',result.modifiedCount,'Confirmed',batch.results.length)
} finally {
  await disconnectDatabase()
}
