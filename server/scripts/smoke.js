// Read-only integration check against the configured MongoDB database.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../src/app.js'
import { connectDatabase, disconnectDatabase } from '../src/config/database.js'

const app = createApp(undefined, undefined, { serveClient:true })
let server
try {
  await connectDatabase()
  server = app.listen(0,'127.0.0.1')
  await once(server,'listening')
  const base = 'http://127.0.0.1:'+server.address().port
  const get = async path => {
    const response = await fetch(base+path)
    assert.equal(response.status,200,path)
    return response
  }
  const html = await (await get('/')).text()
  assert.match(html, /id="root"/)
  const assets = Array.from(html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g),m=>m[1])
  assert.ok(assets.some(name=>name.endsWith('.js')))
  for (const path of assets) {
    const response = await get(path)
    assert.match(response.headers.get('cache-control'),/immutable/)
    await response.arrayBuffer()
  }
  assert.equal((await (await get('/api/health')).json()).database,'connected')
  const {examples,batchLimit,datasetUrl} = await (await get('/api/reference')).json()
  const pdf = await get(datasetUrl)
  assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0,5).toString(),'%PDF-')
  const analyze = ids => fetch(base+'/api/analyze',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids})
  })
  assert.equal(batchLimit,500)
  assert.ok(examples.length)
  for (let i=0;i<examples.length;i+=batchLimit) {
    const chunk = examples.slice(i,i+batchLimit)
    const reply = await (await analyze(chunk.map(r=>r.identifier))).json()
    assert.equal(reply.summary?.matched,chunk.length,'Missing snapshots. Run npm run seed first.')
    assert.deepEqual(reply.results.map(r=>r.entity.name),chunk.map(r=>r.name))
  }
  console.log('Built page, assets, health, PDF and '+examples.length+' MongoDB matches verified.')
  const ids = examples.slice(0,70).map(r=>r.identifier)
  for (let n=1;ids.length<batchLimit-10;n++) {
    const candidate = 'ZZZ-'+String(n).padStart(4,'0')
    if (!ids.includes(candidate)) ids.push(candidate)
  }
  while (ids.length<batchLimit) ids.push('BAD'+ids.length)
  const payload = [...ids,ids[0].toLowerCase()]
  const times = []
  for (let n=0;n<21;n++) {
    const start = performance.now()
    const response = await analyze(payload)
    const result = await response.json()
    if (n>0) times.push(performance.now()-start)
    assert.equal(response.status,200)
    assert.equal(result.duplicates,1)
    assert.equal(result.summary.valid,batchLimit-10)
    assert.equal(result.summary.skipped,10)
    assert.deepEqual(result.results.map(r=>r.normalized),ids)
  }
  const overflow = await analyze([...ids,'EXTRA'])
  assert.equal(overflow.status,400)
  assert.match((await overflow.json()).error,/501/)
  times.sort((a,b)=>a-b)
  console.log('500 unique IDs, 20 warm local HTTP requests, median '+((times[9]+times[10])/2).toFixed(1)+' ms, p95 '+times[18].toFixed(1)+' ms. 501 IDs rejected.')
} finally {
  if (server?.listening) await new Promise(resolve=>server.close(resolve))
  await disconnectDatabase()
}
