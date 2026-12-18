import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createApp } from '../src/app.js'
import records from '../src/data/entities.json' with { type: 'json' }

async function api(t, findMany = async () => []) {
  const server = createApp(undefined, { name: 'test', findMany }).listen(0,'127.0.0.1')
  t.after(() => server.close())
  await once(server,'listening')
  const url = 'http://127.0.0.1:' + server.address().port + '/api/'
  return {
    get: path => fetch(url+path),
    post: (body, type='application/json') => fetch(url+'analyze', {
      method:'POST', headers:{'Content-Type':type},
      body: typeof body === 'string' ? body : JSON.stringify(body)
    })
  }
}

test('analysis returns ordered mixed results and summary', async t => {
  const {post} = await api(t,async ids => records.filter(r=>ids.includes(r.identifier)))
  const response = await post({ids:'aab8737, AAB-8737,AAA1234,bad,L85110KA1981PLC013115,AAA0000'})
  assert.equal(response.status,200)
  assert.equal(response.headers.get('cache-control'),'no-store')
  const batch = await response.json()
  assert.equal(batch.duplicates,1)
  assert.deepEqual(batch.summary,{total:5,valid:3,invalid:2,companies:1,llps:3,unknown:1,matched:2,notFound:1,skipped:2})
  assert.deepEqual(batch.results.map(r=>r.verification),['Matched','Not Found','Skipped','Matched','Skipped'])
  assert.equal(batch.results[3].entity.name,'INFOSYS LIMITED')
})

test('500 unique entries accepted, 501 rejected before lookup', async t => {
  const find = t.mock.fn(async () => [])
  const {post} = await api(t, find)
  const ids = Array.from({length:500},(_,i)=>'AAA'+String(i+1).padStart(4,'0'))
  assert.equal((await post({ids:[...ids,'AAA-0001']})).status,200)
  assert.equal((await post({ids:[...ids,'AAA0501']})).status,400)
  assert.equal(find.mock.callCount(),1)
})

test('invalid payloads have safe JSON errors', async t => {
  const {post} = await api(t)
  for (const input of ['{',{}, {ids:[]},{ids:' , '},{ids:[null]},{ids:[123]},{ids:{}}]) {
    const response = await post(input)
    assert.equal(response.status,400)
    assert.ok((await response.json()).error)
  }
  assert.equal((await post('file','multipart/form-data')).status,415)
  assert.equal((await post({ids:'x'.repeat(65536)})).status,413)
})

test('provider errors return 503 without leaking details', async t => {
  const {post} = await api(t,async () => { throw new RangeError('private details') })
  const response = await post({ids:['AAB8737']})
  assert.equal(response.status,503)
  assert.doesNotMatch(await response.text(),/private|Not Found/)
})

test('reference metadata points to the full testing PDF', async t => {
  const {get} = await api(t)
  const ref = await (await get('reference')).json()
  assert.equal(ref.batchLimit,500)
  assert.equal(ref.states.MH,'Maharashtra')
  assert.equal(ref.industryCount,2187)
  assert.equal(ref.datasetUrl,'/api/dataset')
  const pdf = await get('dataset')
  assert.equal(pdf.headers.get('content-type'),'application/pdf')
  assert.match(pdf.headers.get('content-disposition'),/^attachment/)
  assert.ok(Buffer.from(await pdf.arrayBuffer()).equals(await readFile(new URL('../../client/public/entitylens-reference.pdf',import.meta.url))))
})
