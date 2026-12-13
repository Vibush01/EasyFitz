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

let db: Awaited<ReturnType<typeof connectDatabase>>
let app: ReturnType<typeof createApp>
let directory: string
const root = '/api/v1'
const owner = '/owner/gyms/'
const origin = 'http://127.0.0.1:3001'
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'eft-recruitment-'))
  db = await connectDatabase(undefined, directory)
  const { api } = createApi(db.models, 3001)
  app = createApp(db.ready, undefined, () => api)
}, 180_000)
afterAll(async () => {
  await db?.close()
  if (directory) await rm(directory, { recursive: true, force: true })
})

async function login(id: string) {
  const agent = request.agent(app)
  const { email, password } = (await demoAccounts(directory)).find(row => row.id === id)!
  const csrf = await agent.get(root + '/auth/csrf')
  const { body } = await agent.post(root + '/auth/login').set('Origin', origin)
    .set('X-CSRF-Token', csrf.body.csrfToken).send({ email, password }).expect(200)
  const headers = { Origin: origin, 'X-CSRF-Token': body.csrfToken }
  return {
    id: body.id, gyms: body.gymIds as string[],
    get: (path: string) => agent.get(root + path),
    post: (path: string, data: object) => agent.post(root + path).set(headers).send(data),
    patch: (path: string, data: object) => agent.patch(root + path).set(headers).send(data),
  }
}

const role = { title: 'Group Coach', description: 'Lead group exercise classes on Saturdays.', verifiedOnly: false }
const mine = '/me/applications'
const jobPath = (id: string) => '/vacancies/' + id + '/applications'
const queue = (gym: string) => owner + gym + '/applications'
async function job(id: string) {
  const row = await db.models.Vacancy.findOne({ demoId: id }).orFail()
  return { id: String(row._id), gym: String(row.gymId) }
}

it('pages signed-in vacancies, uses only the published gym and restricts publishing to active verified owners', async () => {
  const first = await login('owner1')
  const second = await login('owner2')
  const member = await login('member1')
  const a = await job('coachA')
  const path = owner + a.gym + '/vacancies'
  await request(app).get(root + '/vacancies').expect(401)
  const one = await member.get('/vacancies?limit=1').expect(200)
  expect(one.body.items[0]).toMatchObject({ id: a.id, gymName: 'Lime Yard', verifiedOnly: true })
  const next = await member.get('/vacancies?cursor=' + one.body.nextCursor).expect(200)
  expect(next.body.items).toHaveLength(1)
  expect(next.body.items[0]).toMatchObject({ gymName: 'Summit Loop', verifiedOnly: false })
  await member.get('/vacancies?gym=wrong').expect(422)
  await member.get('/vacancies?limit=51').expect(422)
  await second.post(path, role).expect(404)
  await member.post(path, role).expect(404)
  const pending = await db.models.Gym.findOne({ demoId: 'C' }).orFail()
  await second.post(owner + pending.id + '/vacancies', role).expect(403)
  await second.get(queue(pending.id)).expect(403)
  await first.post(path, { ...role, gymId: pending.id }).expect(422)
  await first.post(path, { ...role, verifiedOnly: 'false' }).expect(422)
  await first.post(path + '?test=1', role).expect(422)
  const key = randomUUID()
  const publish = (title: string) => first.post(path, { ...role, title }).set('Idempotency-Key', key)
  const created = await publish(role.title).expect(201)
  await publish(role.title).expect(200, created.body)
  await publish('Different role').expect(409)
  await first.patch(owner + a.gym, { revision: 1, name: 'Private revision' }).expect(200)
  const board = await member.get('/vacancies?gym=' + a.gym).expect(200)
  expect(board.body.items).toHaveLength(2)
  expect(board.text).not.toMatch(/Private revision|DEMO-|requestKey|demoId/)
})

it('enforces trainer credentials and account identity before insertion, including concurrent duplicates', async () => {
  const a = await job('coachA')
  const b = await job('coachB')
  const member = await login('member2')
  const admin = await login('admin1')
  for (const caller of [member, admin]) {
    await caller.post(jobPath(b.id), {}).expect(403)
    await caller.get(mine).expect(403)
  }
  const trainee = await login('trainer2')
  await trainee.post(jobPath(a.id), {}).expect(403)
  await trainee.post(jobPath(b.id), { verified: true, trainerId: admin.id }).expect(422)
  await trainee.post(jobPath(b.id), { message: 'x'.repeat(401) }).expect(422)
  await trainee.get(mine + '?userId=' + member.id).expect(422)
  await trainee.get(mine).set('X-CSRF-Token', 'stale').expect(403)
  await trainee.get(mine).expect(200, { items: [], nextCursor: null })
  const results = await Promise.all([1, 2].map(() => trainee.post(jobPath(b.id), { message: ' Evening shifts ' })))
  expect(results.map(r => r.status).sort()).toEqual([201, 409])
  const submitted = await trainee.get(mine).expect(200)
  expect(submitted.body.items).toEqual([expect.objectContaining({ vacancyId: b.id, status: 'submitted', message: 'Evening shifts' })])
  expect(submitted.text).not.toMatch(/trainerId|decidedBy|applicant|Anya Roy/)
})

it('shares only professional snapshots with the intended gym and enforces final decisions', async () => {
  const a = await job('coachA')
  const b = await job('coachB')
  const trainer = await login('trainer1')
  const first = await login('owner1')
  const other = await login('owner2')
  const submitted = await trainer.post(jobPath(a.id), { message: 'Morning classes' }).expect(201)
  const id = submitted.body.id
  const suffix = '/' + id + '/decision'
  const path = queue(a.gym) + suffix
  const decide = (decision: string) => first.post(path, { decision })
  await db.models.Trainer.updateOne({ userId: trainer.id }, { summary: 'Edited after applying.' })
  await other.get(queue(a.gym)).expect(404)
  await other.post(queue(b.gym) + suffix, { decision: 'accepted' }).expect(404)
  await other.get(queue(b.gym) + '?vacancy=' + a.id).expect(200, { items: [], nextCursor: null })
  const result = await first.get(queue(a.gym) + '?vacancy=' + a.id + '&limit=1').expect(200)
  const more = await first.get(queue(a.gym) + '?vacancy=' + a.id + '&cursor=' + result.body.nextCursor).expect(200)
  expect(more.body.items[0]).toMatchObject({ id, applicant: { name: 'Ravi Pal', verified: true, yearsExperience: 4 } })
  expect(more.text).not.toMatch(/Edited after|password|demoId|email|fitness|userId|trainerId|seekingGymWork|decidedBy/)
  await decide('hired').expect(422)
  await decide('shortlisted').expect(200)
  await decide('shortlisted').expect(409)
  const results = await Promise.all([decide('accepted'), decide('rejected')])
  expect(results.map(r => r.status).sort()).toEqual([200, 409])
  const status = results.find(r => r.status === 200)!.body.status
  await decide('rejected').expect(409)
  await decide('accepted').expect(409)
  await trainer.post(jobPath(a.id), {}).expect(409)
  expect((await trainer.get(mine)).body.items[0].status).toBe(status)
  await trainer.get('/auth/workspaces/owner').expect(403)
})

it('preserves seeded decisions on reimport and checks revoked grants on the next request', async () => {
  const a = await job('coachA')
  const first = await login('owner1')
  const trainer = await login('trainer3')
  const seeded = (await trainer.get(mine)).body.items[0]
  expect(seeded.status).toBe('submitted')
  const path = queue(a.gym) + '/' + seeded.id + '/decision'
  await first.post(path, { decision: 'accepted' }).expect(200)
  const before = await db.models.Application.countDocuments()
  await provisionDemo(db.models, directory)
  expect(await db.models.Application.countDocuments()).toBe(before)
  expect((await trainer.get(mine)).body.items[0]).toMatchObject({ id: seeded.id, status: 'accepted' })
  await trainer.get('/auth/workspaces/owner').expect(403)
  await db.models.Grant.updateOne({ userId: first.id, gymId: a.gym }, { active: false })
  await first.get(queue(a.gym)).expect(404)
  await first.post(path, { decision: 'rejected' }).expect(404)
  await first.post(owner + a.gym + '/vacancies', role).expect(404)
})
