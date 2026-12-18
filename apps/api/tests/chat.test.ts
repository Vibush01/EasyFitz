import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { connectDatabase } from '../src/db/connection.js'
import { demoAccounts, provisionDemo } from '../src/db/demo.js'
import { createApi } from '../src/modules/identity/routes.js'
import { day } from '../src/modules/memberships/model.js'

let db: Awaited<ReturnType<typeof connectDatabase>>
let app: ReturnType<typeof createApp>
let directory: string
let a: string, b: string
let now: Date
const root = '/api/v1'
const origin = 'http://127.0.0.1:3001'

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'eft-chat-'))
  db = await connectDatabase(undefined, directory, true)
  const { api } = createApi(db.models, 3001, false, () => now)
  app = createApp(db.ready, undefined, () => api)
  a = (await db.models.Gym.findOne({ demoId: 'A' }).orFail()).id
  b = (await db.models.Gym.findOne({ demoId: 'B' }).orFail()).id
  now = new Date()
}, 180_000)
afterAll(async () => {
  await db?.close()
  if (directory) await rm(directory, { recursive: true, force: true })
})

async function login(id: string) {
  const agent = request.agent(app)
  const { email, password } = (await demoAccounts(directory)).find(row => row.id === id)!
  const csrf = await agent.get(root + '/auth/csrf')
  const response = await agent.post(root + '/auth/login').set('Origin', origin)
    .set('X-CSRF-Token', csrf.body.csrfToken).send({ email, password }).expect(200)
  const { body } = response
  const headers = { Origin: origin, 'X-CSRF-Token': body.csrfToken }
  return {
    id: String(body.id),
    streamHeaders: { ...headers, cookie: response.get('set-cookie')![0]!.split(';')[0]! },
    get: (path: string) => agent.get(root + path).set(headers),
    post: (path: string, data: object) => agent.post(root + path).set(headers).send(data),
  }
}

const path = (view: string, gym: string, route = 'threads') => '/chat/' + route + '?view=' + view + '&gym=' + gym
const message = (version: string, text = 'Meet at seven?') => ({ text, version, requestId: randomUUID() })

it('does not roll the session on passive reads and closes the live connection on logout', async () => {
  const member = await login('member4')
  const inbox = await member.get(path('member', a)).expect(200)
  expect(inbox.get('set-cookie')).toBeUndefined()
  const server = app.listen(0, '127.0.0.1')
  try {
    await new Promise<void>(resolve => server.once('listening', resolve))
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Missing local test server')
    const url = 'http://127.0.0.1:' + address.port + root + path('member', a, 'events')
    const response = await fetch(url, { headers: member.streamHeaders, signal: AbortSignal.timeout(4000) })
    expect(response.status).toBe(200)
    expect(response.headers.has('set-cookie')).toBe(false)
    const stream = response.body!.pipeThrough(new TextDecoderStream()).getReader()
    let events = (await stream.read()).value ?? ''
    expect(events).toContain('data: ready')
    await member.post('/auth/logout', {}).expect(204)
    while (true) {
      const { done, value } = await stream.read()
      if (done) break
      events += value
    }
    expect(events.split('\n').filter(line => line.startsWith('data:'))).toEqual(['data: ready', 'data: session'])
    await member.get(path('member', a)).expect(401)
  } finally {
    server.close()
    server.closeAllConnections()
  }
})

it('requires owner invitation and trainer confirmation and revokes only the chosen employment', async () => {
  const [owner, trainer, other, stranger] = await Promise.all(['owner1','trainer3','owner2','trainer2'].map(login)) as
    [Client, Client, Client, Client]
  const appId = (await trainer.get('/me/applications')).body.items[0].id
  const base = '/owner/gyms/' + a + '/applications/' + appId
  const my = '/me/applications/' + appId + '/staff'
  const invite = { action: 'invite', previous: null }
  await owner.post(base + '/staff', invite).expect(404)
  await owner.post(base + '/decision', { decision: 'accepted' }).expect(200)
  await trainer.get(path('trainer', a)).expect(404)
  await other.post(base + '/staff', invite).expect(404)
  const invitations = await Promise.all([owner.post(base + '/staff', invite), owner.post(base + '/staff', invite)])
  expect(invitations.map(r => r.status).sort()).toEqual([201,409])
  const id = invitations.find(r => r.status === 201)!.body.id
  await stranger.post(my, { action: 'confirm', id }).expect(404)
  await trainer.get(path('trainer', a)).expect(404)
  await trainer.post(my, { action: 'confirm', id }).expect(200)
  await trainer.post(my, { action: 'confirm', id }).expect(409)
  await trainer.get('/auth/workspaces/owner').expect(403)
  await trainer.get(path('trainer', b)).expect(404)
  const member = await login('member4')
  const contact = (await member.get(path('member', a, 'contacts'))).body.items.find((c: {id: string}) => c.id === trainer.id)
  const target = (await trainer.get(path('trainer', a, 'contacts'))).body.items.find((c: {id: string}) => c.id === member.id)
  const results = await Promise.all([
    member.post(path('member', a), { ...message(contact.version), recipient: trainer.id, role: 'trainer' }),
    trainer.post(path('trainer', a), { ...message(target.version, 'Welcome'), recipient: member.id, role: 'member' }),
  ])
  expect(results.map(r => r.status)).toEqual([201,201])
  expect(results[0].body.thread).toEqual(results[1].body.thread)
  const link = path('member', a, 'threads/' + results[0].body.thread + '/messages')
  await member.get(link + '&version=' + contact.version).expect(200)
  await owner.post(base + '/staff', { action: 'end', id }).expect(200)
  await trainer.get(path('trainer', a)).expect(404)
  await member.get(link + '&version=' + contact.version).expect(404)
  await member.post(link, message(contact.version)).expect(404)
  await owner.post(base + '/staff', invite).expect(409)
  const renewed = await owner.post(base + '/staff', { action: 'invite', previous: id }).expect(201)
  await trainer.post(my, { action: 'confirm', id }).expect(409)
  await trainer.post(my, { action: 'decline', id: renewed.body.id }).expect(200)
  await member.get(path('member', b)).expect(200)
})

type Client = Awaited<ReturnType<typeof login>>

it('isolates work chat, gym histories, account types, stale sessions and inactive memberships', async () => {
  const member = await login('member4')
  const owner = await login('owner1')
  const trainer = await login('trainer1')
  const first = (await member.get(path('member', a)).expect(200)).body.items[0]
  const second = (await member.get(path('member', b)).expect(200)).body.items[0]
  expect(first.id).toBe(second.id)
  expect(first.thread).not.toBe(second.thread)
  expect(first.preview).not.toBe(second.preview)
  const read = 'threads/' + first.thread + '/messages'
  await member.get(path('member', b, read) + '&version=' + first.version).expect(404)
  await owner.get(path('owner', a, read) + '&version=' + first.version).expect(404)
  await member.get(path('member', a)).set('X-CSRF-Token','stale').expect(403)
  await (await login('admin1')).get(path('member', a)).expect(403)
  for (const id of ['member1','member2','member3']) {
    await (await login(id)).get(path('member', a, 'contacts')).expect(404)
  }
  const ownerContacts = await owner.get(path('owner', a, 'contacts')).expect(200)
  expect(ownerContacts.text).not.toMatch(/email|fitness|member4|@|Rohan/)
  const staff = ownerContacts.body.items[0]
  const work = await owner.post(path('owner', a), { ...message(staff.version), recipient: staff.id, role: 'trainer' }).expect(201)
  const workLink = 'threads/' + work.body.thread + '/messages'
  await trainer.get(path('trainer', a, workLink) + '&version=' + staff.version).expect(200)
  await member.get(path('member', a, workLink) + '&version=' + staff.version).expect(404)
  await owner.post(path('owner', a), { ...message(staff.version), recipient: member.id, role: 'member' }).expect(404)
  await trainer.post(path('member', b), { ...message(second.version), recipient: trainer.id, role: 'trainer' }).expect(404)
})

it('paginates messages, deduplicates retries and advances only valid read positions', async () => {
  const member = await login('member4')
  const entry = (await member.get(path('member', b))).body.items[0]
  const link = path('member', b, 'threads/' + entry.thread + '/messages')
  const input = message(entry.version, '<p>Plain text</p>')
  for (const bad of [{ ...input, sender: member.id }, { ...input, text: ' ' }, { ...input, text: 'a'.repeat(1001) }]) {
    await member.post(link, bad).expect(422)
  }
  await member.post(link, input).set('Origin','https://example.test').expect(403)
  const attempts = await Promise.all([member.post(link, input), member.post(link, input)])
  expect(attempts.map(r => r.status).sort()).toEqual([200,201])
  expect(attempts[0].body).toEqual(attempts[1].body)
  await member.post(link, { ...input, text: 'Changed' }).expect(409)
  const messages = link + '&version=' + entry.version
  const last = (await member.get(messages + '&limit=1')).body
  expect(last).toMatchObject({ more: true, items: [{ text: input.text, sequence: 3 }] })
  expect((await member.get(messages + '&before=3')).body.items).toHaveLength(2)
  expect((await member.get(messages + '&after=2')).body.items).toEqual(last.items)
  await member.get(messages + '&after=1&before=2').expect(422)
  const read = (sequence: number) => member.post(path('member', b, 'threads/' + entry.thread + '/read'), { version: entry.version, sequence })
  await read(99).expect(422)
  await read(2).expect(200)
  await read(1).expect(200)
  expect((await member.get(path('member', b))).body.items[0].unread).toBe(0)
  await provisionDemo(db.models, directory, true)
  expect((await member.get(messages)).body.items).toHaveLength(3)
})

it('enforces read-only grace and a permanent reset on late rejoin, including exact boundaries', async () => {
  const { Membership } = db.models
  const member = await login('member5')
  const trainer = await login('trainer1')
  const listing = path('member', a)
  const entry = (await member.get(listing)).body.items[0]
  expect(entry.writable).toBe(false)
  await (await login('member6')).get(path('member', b)).expect(404)
  const source = await Membership.findOne({ demoId: 'member5/A30' }).orFail()
  const startClock = now
  const route = 'threads/' + entry.thread + '/messages'
  const history = (version: string) => member.get(path('member', a, route) + '&version=' + version)
  const send = (version: string) => member.post(path('member', a, route), message(version))
  try {
    await Membership.updateOne({ _id: source._id }, { status: 'active' })
    const end = source.endsAt!.getTime()
    now = new Date(end - 1)
    await send(entry.version).expect(201)
    now = new Date(end)
    await send(entry.version).expect(404)
    await trainer.post(path('trainer', a, route), message(entry.version)).expect(404)
    await history(entry.version).expect(200)
    await member.post(listing, { ...message(entry.version), recipient: trainer.id, role: 'trainer' }).expect(404)
    const activate = async (start: Date) => {
      await Membership.updateMany({ gymId: a, userId: member.id, status: 'active' }, { status: 'expired' })
      const row = await Membership.create({
        gymId: a, userId: member.id, gymName: source.gymName, memberName: source.memberName, plan: source.plan,
        requestedAt: start, status: 'active', startsAt: start, endsAt: new Date(start.getTime() + 30 * day),
        payment: { ...source.toObject().payment!, paymentId: randomUUID(), paidAt: start },
      })
      return row.endsAt!.getTime()
    }
    now = new Date(end + 15 * day - 1)
    const renewedEnd = await activate(now)
    const renewed = (await member.get(listing)).body.items[0]
    expect(renewed.thread).toBe(entry.thread)
    expect((await history(renewed.version)).body.items).toHaveLength(3)
    now = new Date(renewedEnd + 15 * day)
    await member.get(listing).expect(404)
    await history(renewed.version).expect(404)
    const next = await activate(now)
    const reset = (await member.get(listing)).body.items[0]
    expect(reset).toMatchObject({ thread: entry.thread, unread: 0, preview: '', writable: true })
    await history(renewed.version).expect(404)
    await send(renewed.version).expect(404)
    expect((await history(reset.version)).body.items).toEqual([])
    await send(reset.version).expect(201)
    expect((await history(reset.version)).body.items).toHaveLength(1)
    now = new Date(next + 15 * day + 1)
    await activate(now)
    const again = (await member.get(listing)).body.items[0]
    expect((await history(again.version)).body.items).toEqual([])
  } finally { now = startClock }
})
