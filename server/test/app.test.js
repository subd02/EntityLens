import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../src/app.js'

async function request(t, check, path = '/api/health') {
  const server = createApp(check).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  return fetch('http://127.0.0.1:' + server.address().port + path)
}

test('health checks the database and prevents stale responses', async t => {
  const check = t.mock.fn(async () => {})
  const response = await request(t, check)
  assert.equal(check.mock.callCount(), 1)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), { status: 'ok', database: 'connected' })
})

test('database failures return 503 without exposing connection details', async t => {
  const response = await request(t, async () => { throw new Error('private connection details') })
  assert.equal(response.status, 503)
  assert.deepEqual(await response.json(), { status: 'unavailable', database: 'unreachable' })
})

test('unknown routes return JSON', async t => {
  const response = await request(t, undefined, '/api/missing')
  assert.equal(response.status, 404)
  assert.deepEqual(await response.json(), { error: 'Route not found' })
})
