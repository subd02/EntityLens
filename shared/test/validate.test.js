import test from 'node:test'
import assert from 'node:assert/strict'
import { validateId, analyzeBatch, editions, alternatives } from '../index.js'

test('decodes a company while retaining leading zeros', () => {
  const r = validateId(' u01111mh2020ptc000123 ')
  assert.ok(r.valid)
  assert.equal(r.fields.stateName,'Maharashtra')
  assert.equal(r.fields.serial,'000123')
  assert.equal(r.fields.industries.length,2)
})
test('industry coverage and format are independent',()=>{
  for (const id of ['L17110MH1973PLC019786','U99999MH2020PTC000123']) {
    const r=validateId(id)
    assert.equal(r.valid,true)
    assert.equal(r.warnings.length,1)
  }
  assert.equal(validateId('U12X45MH2020PTC000123').errors[0].field,'industry')
})
test('accepts every published exact industry code', () => {
  for (const table of Object.values(editions)) {
    for (const code of Object.keys(table)) assert.ok(validateId('U'+code+'DL2020PLC000123').valid,code)
  }
})
test('reports all six independent errors', () => {
  assert.deepEqual(validateId('X99X99ZZ1857XYZ000000').errors.map(e=>e.field),
    ['listing','industry','state','year','companyType','serial'])
})
test('suggests a correction without rewriting the state', () => {
  for (const [alias,code] of Object.entries(alternatives)) {
    const r = validateId('U72900'+alias+'2020PTC123456')
    assert.equal(r.fields.state,alias)
    assert.ok(r.errors[0].message.includes(code))
  }
})
test('year boundaries', () => {
  const year = new Date().getFullYear()
  for (const y of [1858,year,year+1]) assert.equal(validateId('U72900MH'+y+'PTC000123').valid,y<=year)
})
test('LLPIN segments and routing', () => {
  for (const code of ['abc0001','AAA-9999']) assert.ok(validateId(code).valid)
  for (const code of ['AAA-0000','AAA0000','AA-1234','AAA_1234','AAA-1A34','AA1-1234','AAA12345']) assert.ok(!validateId(code).valid)
  assert.equal(validateId('ABC').errors[0].field,'length')
})
test('bulk entries preserve the first original and normalize duplicates', () => {
  const batch = analyzeBatch([' aaa1234 ,\r\nAAA-1234','bbb-1234\n ,'])
  assert.equal(batch.duplicates,1)
  assert.equal(batch.results[0].original,' aaa1234 ')
  assert.deepEqual(batch.results.map(r=>r.normalized),['AAA-1234','BBB-1234'])
})
test('tab-separated spreadsheet pastes work through the API parser too', () => {
  const {results,duplicates} = analyzeBatch('AAA1234\tABC-1234\taaa-1234')
  assert.deepEqual(results.map(r=>r.normalized),['AAA-1234','ABC-1234'])
  assert.equal(duplicates,1)
})
test('limit is applied after deduplication and never truncates', () => {
  const rows = Array.from({length:500},(_,i)=>'AAA'+String(i+1).padStart(4,'0'))
  assert.equal(analyzeBatch([...rows,'aaa-0001']).results.length,500)
  assert.throws(()=>analyzeBatch([...rows,'AAA0501']),/501/)
  assert.throws(()=>analyzeBatch(' ,\n '),RangeError)
})
