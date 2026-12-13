import { randomBytes } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Types } from 'mongoose'
import request from 'supertest'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { connectDatabase } from '../src/db/connection.js'
import { demoAccounts, provisionDemo } from '../src/db/demo.js'
import { absolute } from '../src/middleware/security.js'
import { canReview, requireOwner } from '../src/modules/identity/access.js'
import { changeAccess } from '../src/modules/identity/models.js'
import { hashPassword } from '../src/modules/identity/password.js'
import { createApi } from '../src/modules/identity/routes.js'

const origin = 'http://127.0.0.1:3001'
const base = '/api/v1'
const auth = base + '/auth/'
let directory: string
let db: Awaited<ReturnType<typeof connectDatabase>>
let app: ReturnType<typeof createApp>
let accounts: Awaited<ReturnType<typeof demoAccounts>>
const fixtures = new Map<string, string>()

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'eft-identity-'))
  db = await connectDatabase(undefined, directory)
  accounts = await demoAccounts(directory)
  const { api, signedIn } = createApi(db.models, 3001)
  // Private records and endpoints exist only inside this isolated test app.
  api.route('/fixtures/:gym').all(signedIn, requireOwner(db.models))
    .get((_req, res) => { res.json({ value: fixtures.get(res.locals.gymId) }) })
    .patch((_req, res) => { fixtures.set(res.locals.gymId, 'edited'); res.sendStatus(204) })
  app = createApp(db.ready, undefined, () => api)
}, 180_000)

afterAll(async () => {
  await db?.close()
  if (directory) await rm(directory, { recursive: true, force: true })
})

function errorCode(code: string) {
  return (response: request.Response) => {
    expect(response.headers['cache-control']).toBe('no-store')
    expect(response.body).toEqual({ error: {
      code, message: expect.any(String), requestId: expect.stringMatching(/^[a-f0-9-]{36}$/),
    } })
  }
}

async function browser() {
  const agent = request.agent(app)
  const result = await agent.get(auth + 'csrf').expect(200).expect('Cache-Control', 'no-store')
  const csrf = result.body.csrfToken
  const post = (path: string, token = csrf) =>
    agent.post(auth + path).set('Origin', origin).set('X-CSRF-Token', token)
  return { agent, post, csrf, original: result.headers['set-cookie']?.[0] as string }
}

async function login(id: string) {
  const { email, password } = accounts.find(a => a.id === id)!
  const client = await browser()
  const result = await client.post('login').send({ email, password }).expect(200)
  return { ...client, profile: result.body, cookie: result.headers['set-cookie']?.[0] as string }
}

it('initializes unique accounts, indexes and reviewer audit events once without resetting edits', async () => {
  const { User, Audit } = db.models
  expect(await User.countDocuments()).toBe(15)
  expect(await User.countDocuments({ reviewer: true })).toBe(2)
  expect(await db.connection.collection('sessions').indexes()).toContainEqual(
    expect.objectContaining({ expireAfterSeconds: 0, key: { expires: 1 } }))
  const first = await User.findOne({ demoId: 'member6' }).select('+passwordHash').orFail()
  expect(first.passwordHash.startsWith('$argon2id$')).toBe(true)
  await User.updateOne({ _id: first.id }, { name: 'Updated' })
  await provisionDemo(db.models, directory)
  expect(await User.countDocuments()).toBe(15)
  expect(await Audit.countDocuments()).toBe(2)
  const second = await User.findById(first.id).select('+passwordHash').orFail()
  expect(second.name).toBe('Updated')
  expect(second.passwordHash === first.passwordHash).toBe(true)
  await expect(connectDatabase('mongodb://127.0.0.1:27017/other', directory)).rejects.toThrow(/external/)
})

it('protects login and signup before authentication, rejects malformed JSON and hides internal errors', async () => {
  const { agent, post, csrf } = await browser()
  await agent.get(auth + 'me').expect(401).expect(errorCode('SIGN_IN_REQUIRED'))
  await agent.post(auth + 'login').set('Origin', origin).send({}).expect(403).expect(errorCode('CSRF'))
  await agent.post(auth + 'register').set('Origin', 'https://other.test').set('X-CSRF-Token', csrf).expect(403)
  await agent.post(auth + 'login').set('X-CSRF-Token', csrf).expect(403)
  await post('login').type('json').send('{"password":"sensitive"').expect(400)
    .expect(errorCode('INVALID_BODY')).expect(res => { expect(res.text).not.toContain('sensitive') })
  await post('login').send({ data: 'x'.repeat(8192) }).expect(400).expect(errorCode('INVALID_BODY'))
  await agent.get(auth + 'me?owner=true').expect(422).expect(errorCode('INVALID_QUERY'))
  const other = await browser()
  await other.post('login', csrf).send({}).expect(403)
})

it('checks the five public reads and session requirements for every write in the demo contract', async () => {
  const gym = await db.models.Gym.findOne({ demoId: 'A' }).orFail()
  const scope = '/owner/gyms/' + gym.id
  const record = new Types.ObjectId().toString()
  const { agent, csrf } = await browser()
  for (const url of ['/health/live', '/health/ready', auth + 'csrf', base + '/gyms', base + '/gyms/' + gym.id]) {
    await agent.get(url).expect(200).expect('Cache-Control', 'no-store')
  }

  const writes = [
    ['post', '/auth/login'], ['post', '/auth/register'], ['post', '/auth/logout'],
    ['patch', '/me/profile'], ['put', '/me/trainer'], ['post', '/gyms'],
    ['patch', scope], ['post', scope + '/plans'], ['post', scope + '/reviews'],
    ['post', '/admin/reviews/' + record + '/decision'], ['post', '/gyms/' + gym.id + '/memberships'],
    ['post', scope + '/memberships/' + record + '/decision'], ['post', scope + '/memberships/' + record + '/payment'],
    ['post', '/me/workouts'], ['post', '/me/weights'], ['post', '/me/meals'], ['put', '/me/nutrition/targets'],
    ['post', scope + '/vacancies'], ['post', '/vacancies/' + record + '/applications'],
    ['post', scope + '/applications/' + record + '/decision'],
  ] as const
  for (const [method, path] of writes) {
    const send = () => agent[method](base + path).set('Origin', origin)
    await send().send({}).expect(403).expect(errorCode('CSRF'))
    // Login and registration can validate credentials before sign-in.
    if (path === '/auth/login' || path === '/auth/register') continue
    await send().set('X-CSRF-Token', csrf).send({}).expect(401).expect(errorCode('SIGN_IN_REQUIRED'))
  }
})

it('registers only synthetic personal identities and normalizes email under concurrent requests', async () => {
  const { agent, post } = await browser()
  const body = { email: ' New@Example.test ', name: 'New Demo', password: randomBytes(18).toString('hex') }
  for (const fields of [{ role: 'admin' }, { reviewer: true }, { verified: true }, { name: ' ' },
    { password: 'tiny' }, { email: 'example@example.com' }]) {
    await post('register').send({ ...body, ...fields }).expect(422)
  }
  await post('register').send({ ...body, email: 'Admin1@easyfit.test' }).expect(409).expect(errorCode('EMAIL_TAKEN'))
  const results = await Promise.all([post('register').send(body), post('register').send(body)])
  expect(results.map(r => r.status).sort()).toEqual([201, 409])
  await agent.get(auth + 'me').expect(401)
  const { password } = body
  const response = await post('login').send({ email: 'new@example.test', password }).expect(200)
  expect(response.body.views).toEqual(['member'])
  await agent.get(auth + 'workspaces/admin').expect(403)
})

it('rotates session and CSRF token, rejects replay and destroys the signed-in session at logout', async () => {
  const { original, agent, post, csrf, profile, cookie } = await login('member1')
  expect(cookie.includes('HttpOnly') && cookie.includes('SameSite=Lax') && !cookie.includes('Domain=')).toBe(true)
  expect(cookie.split(';')[0] !== original.split(';')[0]).toBe(true)
  expect(profile.csrfToken !== csrf).toBe(true)
  await request(app).get(auth + 'me').set('Cookie', original.split(';')[0]!).expect(401)
  const me = await agent.get(auth + 'me').expect(200)
  expect(Object.keys(me.body).sort()).toEqual(['gymIds', 'id', 'name', 'views'])
  expect(me.headers['x-csrf-token'] === profile.csrfToken).toBe(true)
  const workspace = await agent.get(auth + 'workspaces/member').expect(200)
  expect(workspace.headers['x-csrf-token'] === profile.csrfToken).toBe(true)
  await agent.get(base + '/me/profile').expect(200).expect(response => {
    expect(response.headers['x-csrf-token']).toBeUndefined()
  })
  await post('logout').expect(403)
  await post('logout', profile.csrfToken).expect(204).expect('Set-Cookie', /Expires=Thu, 01 Jan 1970/)
  await request(app).get(auth + 'me').set('Cookie', cookie.split(';')[0]!).expect(401)
})

it('rejects idle and absolute expiry even before MongoDB deletes a session', async () => {
  const sessions = db.connection.collection<{ _id: string, session: string, expires: Date }>('sessions')
  for (const kind of ['idle', 'absolute']) {
    const { agent, profile } = await login('trainer1')
    const record = await sessions.findOne({ session: { $regex: profile.csrfToken } })
    if (!record) throw new Error('Expected a persisted session.')
    const data = JSON.parse(record.session)
    data.identity.started = Date.now() - absolute
    const fields = kind === 'idle' ? { expires: new Date(0) } : { session: JSON.stringify(data) }
    await sessions.updateOne({ _id: record._id }, { $set: fields })
    await agent.get(auth + 'me').expect(401)
  }
})

it('rejects existing sessions after disable/restore, password changes or reviewer removal', async () => {
  const { agent, profile } = await login('admin2')
  await agent.get(auth + 'workspaces/admin').expect(200)
  await agent.get(auth + 'workspaces/member').expect(403)
  const reviewer = await db.models.User.findById(profile.id).orFail()
  expect(canReview(reviewer, profile.id)).toBe(false)
  expect(canReview(reviewer, new Types.ObjectId().toString())).toBe(true)
  await changeAccess(db.models, profile.id, { reviewer: false })
  await agent.get(auth + 'workspaces/admin').expect(401)
  const member = await login('member3')
  await changeAccess(db.models, member.profile.id, { disabled: true })
  await changeAccess(db.models, member.profile.id, { disabled: false })
  await member.agent.get(auth + 'me').expect(401)
  const trainer = await login('trainer4')
  await changeAccess(db.models, trainer.profile.id, { passwordHash: await hashPassword(randomBytes(16).toString('hex')) })
  await trainer.agent.get(auth + 'me').expect(401)
})

it('checks live grants on reads and writes across two gyms, including revocation', async () => {
  const a = new Types.ObjectId().toString()
  const b = new Types.ObjectId().toString()
  fixtures.set(a, 'A')
  fixtures.set(b, 'B')
  const left = await login('member1')
  const right = await login('member5')
  expect(left.profile.gymIds).toEqual([])
  await db.models.Grant.create([
    { userId: left.profile.id, gymId: a, active: true },
    { userId: right.profile.id, gymId: b, active: true },
  ])
  const path = base + '/fixtures/'
  const edit = (id: string) => right.agent.patch(path + id).set('Origin', origin)
    .set('X-CSRF-Token', right.profile.csrfToken)
  await left.agent.get(path + a).expect(200, { value: 'A' })
  await right.agent.get(path + a).expect(404)
  await edit(a).expect(404)
  expect(fixtures.get(a)).toBe('A')
  await edit(b).expect(204)
  await right.agent.get(path + b).expect(200, { value: 'edited' })
  await right.agent.get(auth + 'me').expect(res => { expect(res.body.gymIds).toEqual([b]) })
  for (const id of ['admin1', 'trainer2', 'member2']) {
    const client = await login(id)
    await client.agent.get(path + b).expect(404)
  }
  await db.models.Grant.updateOne({ gymId: b }, { active: false })
  await right.agent.get(path + b).expect(404)
  await edit(b).expect(404)
  await right.agent.get(auth + 'me').expect(res => { expect(res.body.gymIds).toEqual([]) })
})

it('returns generic credential errors and limits repeated attempts', async () => {
  const { post } = await browser()
  const attempt = (email: string) => post('login').send({ email, password: 'wrong' })
  const first = await attempt('trainer3@easyfit.test').expect(401)
  for (let i = 0; i < 8; i++) {
    const result = await attempt('unknown@example.test').expect(401)
    expect(result.body.error.message).toBe(first.body.error.message)
  }
  await attempt('UNKNOWN@example.test').expect(429).expect(errorCode('RATE_LIMIT')).expect('Retry-After', /\d+/)
})

const fitnessPath = base + '/me/profile'
const trainerPath = base + '/me/trainer'
const home = {
  goals: ['Gain muscle', 'Build strength'], primaryGoal: 'Build strength', experience: 'Beginner',
  setting: 'Home', gymIntent: 'No gym needed', equipment: ['Dumbbells'],
}
const coaching = {
  summary: 'Helping new runners build endurance.', specializations: ['Cardio'],
  yearsExperience: 0, seekingGymWork: true,
}

async function personal(id: string) {
  const { agent, profile } = await login(id)
  const headers = { Origin: origin, 'X-CSRF-Token': profile.csrfToken }
  return {
    agent, id: profile.id,
    patch: (input: object) => agent.patch(fitnessPath).set(headers).send(input),
    put: (input: object) => agent.put(trainerPath).set(headers).send(input),
  }
}

it('saves home preferences, validates partial changes and clears location when discovery stops', async () => {
  const member = await personal('member4')
  await member.patch({ experience: 'Advanced' }).expect(422)
  await member.patch(home).expect(200, home)
  await member.patch({ goals: ['Gain muscle'] }).expect(422)
  await member.patch({ goals: ['Build strength', 'Build strength'] }).expect(422)
  await member.patch({ gymIntent: 'Find a gym' }).expect(422)
  const search = { gymIntent: 'Find a gym', area: 'North Park', radiusKm: 8 }
  for (const radiusKm of [0, 101, 1.5, '5']) await member.patch({ ...search, radiusKm }).expect(422)
  await member.patch(search).expect(200, { ...home, ...search })
  await member.patch({ gymIntent: 'Already a member' }).expect(200, { ...home, gymIntent: 'Already a member' })
  await member.agent.get(fitnessPath).expect('Cache-Control', 'no-store')
    .expect(200, { ...home, gymIntent: 'Already a member' })
})

it('keeps both profiles private and rejects supplied identities, privileges and invalid CSRF', async () => {
  await request(app).get(fitnessPath).expect(401)
  const reviewer = await personal('admin1')
  await reviewer.agent.get(fitnessPath).expect(403)
  await reviewer.agent.get(trainerPath).expect(403)
  await reviewer.put(coaching).expect(403)
  await reviewer.patch(home).expect(403)
  const member = await personal('member5')
  await member.agent.patch(fitnessPath).send(home).expect(403)
  await member.agent.get(fitnessPath + '?userId=member4').expect(422)
  for (const field of [{ userId: reviewer.id }, { reviewer: true }, { verified: true }, { gymIds: [] }]) {
    await member.patch({ ...home, ...field }).expect(422)
    await member.put({ ...coaching, ...field }).expect(422)
  }
  await member.agent.get(fitnessPath).expect(200, 'null')
  await member.agent.get(trainerPath).expect(200, 'null')
  await member.agent.get(auth + 'workspaces/trainer').expect(403)
})

it('adds one trainer profile to a personal identity and retains fitness data across views and logins', async () => {
  const member = await personal('member6')
  await member.patch(home).expect(200)
  await member.put({ ...coaching, specializations: [] }).expect(422)
  await member.put({ ...coaching, yearsExperience: -1 }).expect(422)
  await member.put(coaching).expect(201, { ...coaching, verified: false })
  const revised = { ...coaching, yearsExperience: 1 }
  await member.put(revised).expect(200, { ...revised, verified: false })
  expect(await db.models.Trainer.countDocuments({ userId: member.id })).toBe(1)
  const { agent } = await login('member6')
  for (const view of ['trainer', 'member']) {
    const result = await agent.get(auth + 'workspaces/' + view).expect(200)
    expect(result.body).toMatchObject({ id: member.id, views: ['trainer', 'member'], gymIds: [] })
    await agent.get(fitnessPath).expect(200, home)
  }
  await agent.get(auth + 'workspaces/owner').expect(403)
  await agent.get(auth + 'workspaces/admin').expect(403)
})

it('seeds separate trainer records and preserves read-only verification and edits on reimport', async () => {
  const coach = await personal('trainer1')
  await coach.put({ ...coaching, verified: false }).expect(422)
  await coach.put(coaching).expect(200, { ...coaching, verified: true })
  await provisionDemo(db.models, directory)
  await coach.agent.get(trainerPath).expect(200, { ...coaching, verified: true })
  const other = await personal('trainer2')
  const result = await other.agent.get(trainerPath).expect(200)
  expect(result.body.verified).toBe(false)
  expect(result.body.summary).not.toEqual(coaching.summary)
})
