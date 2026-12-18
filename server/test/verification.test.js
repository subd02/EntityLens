import test from 'node:test'
import assert from 'node:assert/strict'
import records from '../src/data/entities.json' with { type: 'json' }
import { Entity } from '../src/models/entity.js'
import { verifyBatch } from '../src/services/verification.js'

test('all distinct public records pass schema and structural checks', async () => {
  assert.equal(new Set(records.map(r=>r.identifier)).size,records.length)
  for (const row of records) await new Entity(row).validate()
})

test('rejects mixed company and LLP data', async () => {
  const llp = records.find(r=>r.entityType === 'LLP')
  await assert.rejects(new Entity({...llp,paidUpCapitalInr:1}).validate())
  await assert.rejects(new Entity({...llp,entityType:'Company'}).validate())
})

test('one normalized query, original order and independent validity', async () => {
  const findMany = async ids => {
    assert.deepEqual(ids,['AAB-8737','AAA-1234','L85110KA1981PLC013115'])
    return records.filter(row=>ids.includes(row.identifier)).reverse()
  }
  const batch = await verifyBatch('aab8737, bad, AAA1234, AAB-8737, L85110KA1981PLC013115',{name:'test',findMany})
  assert.equal(batch.duplicates,1)
  assert.deepEqual(batch.results.map(r=>r.verification),['Matched','Skipped','Not Found','Matched'])
  assert.equal(batch.results[2].valid,true)
  assert.equal(batch.results[2].entity,null)
  assert.equal(batch.results[0].entity.identifier,'AAB-8737')
  assert.equal(batch.results[3].entity.name,'INFOSYS LIMITED')
})

test('skips invalid inputs and propagates database errors', async () => {
  const provider = {findMany: async () => { throw Error('offline') }}
  assert.equal((await verifyBatch('bad',provider)).results[0].verification,'Skipped')
  await assert.rejects(verifyBatch('AAA1234',provider),/offline/)
})
