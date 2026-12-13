import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { loadConfig, loadServerConfig } from '../src/config/env.js'
import { connectDatabase } from '../src/db/connection.js'

describe('configuration', () => {
  it('defaults to a disposable local database', () => {
    expect(loadConfig({})).toMatchObject({ mode: 'demo', port: 3001 })
  })

  it('loads an optional private MongoDB config, respects overrides and isolates tests', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'eft-config-'))
    const file = pathToFileURL(join(dir, '.env'))
    try {
      expect(loadServerConfig({}, file).mode).toBe('demo')
      const uri = 'mongodb://127.0.0.1:27017/isolated?replicaSet=rs0'
      await writeFile(file, 'DATABASE_MODE=external\nMONGODB_URI="' + uri + '"\n')
      expect(loadServerConfig({}, file)).toEqual({ mode: 'external', uri, port: 3001 })
      expect(loadServerConfig({ NODE_ENV: 'test' }, file).mode).toBe('demo')
      expect(loadServerConfig({ DATABASE_MODE: 'demo', MONGODB_URI: '', PORT: '3012' }, file))
        .toMatchObject({ mode: 'demo', port: 3012, uri: undefined })
      await writeFile(file, 'DATABASE_MODE=external\nMONGODB_URI=private-value')
      expect(() => loadServerConfig({}, file)).toThrow('Invalid configuration for MONGODB_URI')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('requires an explicit choice for external connections', () => {
    const uri = 'mongodb://127.0.0.1:27017/isolated'
    expect(() => loadConfig({ MONGODB_URI: uri })).toThrow(/DATABASE_MODE/)
    expect(() => loadConfig({ DATABASE_MODE: 'external' })).toThrow(/MONGODB_URI/)
    expect(loadConfig({ DATABASE_MODE: 'external', MONGODB_URI: uri }).uri).toBe(uri)
  })

  it('rejects unsafe or malformed configuration without echoing values', () => {
    expect(() => loadConfig({ PORT: '65536' })).toThrow(/PORT/)
    expect(() => loadConfig({ MONGODB_URI: 'private-value' })).toThrow('Invalid configuration for MONGODB_URI')
  })
})

describe('public endpoints', () => {
  it('keeps liveness separate from readiness and masks database errors', async () => {
    const app = createApp(async () => { throw new Error('private connection details') })
    await request(app).get('/health/live').expect(200, { status: 'live' })
    await request(app).get('/health/ready').expect('Cache-Control', 'no-store')
      .expect(503, { status: 'unavailable' })
  })

  it('serves client navigation while keeping missing API routes JSON', async () => {
    const root = await mkdtemp(join(tmpdir(), 'easyfit-web-'))
    try {
      await writeFile(join(root, 'index.html'), '<h1>Demo</h1>')
      const app = createApp(async () => true, root)
      await request(app).get('/workspaces/member').accept('html').expect(200, '<h1>Demo</h1>')
      const result = await request(app).get('/api/v1/unknown').accept('html').expect(404)
      expect(result.body.error).toMatchObject({ code: 'NOT_FOUND', requestId: expect.any(String) })
      await request(app).get('/health/unknown').expect(404).expect('Content-Type', /json/)
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})

it('becomes ready, commits and rolls back transactions, then shuts down', async () => {
  let db: Awaited<ReturnType<typeof connectDatabase>> | undefined
  const app = createApp(async () => db ? db.ready() : false)
  await request(app).get('/health/ready').expect(503)
  db = await connectDatabase()
  try {
    await request(app).get('/health/ready').expect(200, { status: 'ready' })
    const { connection } = db
    const records = await connection.createCollection('probes')
    await connection.transaction(async session => {
      await records.insertOne({ value: 'keep' }, { session })
    })
    await expect(connection.transaction(async session => {
      await records.insertOne({ value: 'rollback' }, { session })
      throw new Error('abort')
    })).rejects.toThrow('abort')
    expect(await records.distinct('value')).toEqual(['keep'])
  } finally {
    await db.close()
  }
  await request(app).get('/health/ready').expect(503)
}, 180_000)
