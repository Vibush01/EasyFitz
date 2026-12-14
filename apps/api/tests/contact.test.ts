import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { connectDatabase } from '../src/db/connection.js'
import { demoAccounts } from '../src/db/demo.js'
import { changeAccess } from '../src/modules/identity/models.js'
import { createApi } from '../src/modules/identity/routes.js'

let db: Awaited<ReturnType<typeof connectDatabase>>
let app: ReturnType<typeof createApp>
let directory: string
const root = '/api/v1'
const inbox = root + '/admin/contacts'
const send = root + '/contact'
const origin = 'http://127.0.0.1:3001'
const fields = {
  name: 'Demo Visitor', email: 'visitor@example.test', category: 'Complaint', subject: 'A membership question',
  source: 'member', message: 'Please review my request.', submissionId: randomUUID(),
} as const

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'eft-contact-'))
  db = await connectDatabase(undefined, directory)
  const { api } = createApi(db.models, 3001)
  app = createApp(db.ready, undefined, () => api)
}, 180_000)
afterAll(async () => {
  await db?.close()
  if (directory) await rm(directory, { recursive: true, force: true })
})

async function client(id?: string) {
  const agent = request.agent(app)
  let { body } = await agent.get(root + '/auth/csrf')
  if (id) {
    const { email, password } = (await demoAccounts(directory)).find(row => row.id === id)!
    body = (await agent.post(root + '/auth/login').set('Origin', origin)
      .set('X-CSRF-Token', body.csrfToken).send({ email, password }).expect(200)).body
  }
  return {
    id: body.id, agent,
    post: (path: string, data: object) => agent.post(path).set('Origin', origin)
      .set('X-CSRF-Token', body.csrfToken).send(data),
  }
}

it('validates anonymous submissions, enforces CSRF and deduplicates retries', async () => {
  const visitor = await client()
  await visitor.agent.post(send).send(fields).expect(403)
  for (const change of [{ resolvedBy: 'owner' }, { message: '     ' }, { source: 'admin' },
    { category: 'unknown' }, { email: 'real@example.org' }]) {
    await visitor.post(send, { ...fields, ...change }).expect(422)
  }
  await Promise.all([visitor.post(send, fields).expect(204), visitor.post(send, fields).expect(204)])
  await visitor.post(send, { ...fields, name: 'New visitor' }).expect(409)
  expect(await db.models.Contact.countDocuments({ submissionId: fields.submissionId })).toBe(1)
  await visitor.post(send, fields).expect(204)
  await visitor.post(send, fields).expect(204)
  await visitor.post(send, fields).expect(429)
})

it('requires current platform access for every read and resolution', async () => {
  const row = await db.models.Contact.create({ ...fields, submissionId: randomUUID(), createdAt: new Date() })
  const resolve = inbox + '/' + row.id + '/resolve'
  for (const id of [undefined, 'owner1', 'trainer1', 'member1']) {
    const user = await client(id)
    await user.agent.get(inbox).expect(id ? 403 : 401)
    await user.post(resolve, {}).expect(id ? 403 : 401)
  }
  const admin = await client('admin2')
  await admin.post(resolve, { resolvedBy: 'abc' }).expect(422)
  const results = await Promise.all([admin.post(resolve, {}), admin.post(resolve, {})])
  expect(results.map(r => r.status).sort()).toEqual([204, 409])
  expect((await db.models.Contact.findById(row.id))?.resolvedBy?.toString()).toBe(admin.id)
  const closed = await admin.agent.get(inbox + '?status=resolved').expect(200)
  expect(closed.body.items[0]).toMatchObject({ id: row.id, message: fields.message })
  expect(closed.text).not.toMatch(/submissionId|resolvedBy/)
  await changeAccess(db.models, admin.id, { reviewer: false })
  await admin.agent.get(inbox).expect(401)
  await admin.post(resolve, {}).expect(403)
})

it('filters and pages without losing older messages', async () => {
  await db.models.Contact.insertMany(Array.from({ length: 21 }, () => ({
    ...fields, submissionId: randomUUID(), category: 'Feedback' as const, createdAt: new Date(),
  })))
  const admin = await client('admin1')
  await admin.agent.get(inbox + '?status=illegal').expect(422)
  const url = inbox + '?category=Feedback'
  const first = (await admin.agent.get(url).expect(200)).body
  expect(first.items).toHaveLength(20)
  const last = (await admin.agent.get(url + '&cursor=' + first.nextCursor).expect(200)).body
  expect(last.items).toHaveLength(1)
  expect(last.nextCursor).toBeNull()
  expect(first.items).not.toContainEqual(last.items[0])
})
