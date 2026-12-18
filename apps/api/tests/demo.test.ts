import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import { expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { connectDatabase } from '../src/db/connection.js'
import { demoAccounts, provisionDemo } from '../src/db/demo.js'
import { createApi } from '../src/modules/identity/routes.js'
import type { Models } from '../src/modules/identity/models.js'

async function start(directory: string) {
  const db = await connectDatabase(undefined, directory)
  const { api } = createApi(db.models, 3001)
  return { ...db, app: createApp(db.ready, undefined, () => api) }
}

const baseline = {
  GymTrainer: 0, Thread: 0, Message: 0,
  Contact: 0, User: 15, Trainer: 4, Audit: 2, Gym: 4, Grant: 4, Review: 3, Membership: 7,
  Vacancy: 2, Application: 2, Workout: 0, Weight: 0, Meal: 0, Target: 0,
} satisfies Record<keyof Models, number>

async function counts(models: Models) {
  const result = await Promise.all(Object.entries(models).map(async ([name, model]) =>
    [name, await model.countDocuments()] as const))
  return Object.fromEntries(result)
}

const root = '/api/v1'
const origin = 'http://127.0.0.1:3001'

it('preserves edits on repeat import and resets only a disposable replica while retaining the local logins', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'eft-rehearsal-'))
  let db: Awaited<ReturnType<typeof start>> | undefined
  try {
    db = await start(directory)
    const { models } = db
    expect(await counts(models)).toEqual(baseline)
    const { email, password } = (await demoAccounts(directory)).find(row => row.id === 'trainer4')!
    async function signIn(app: ReturnType<typeof createApp>) {
      const agent = request.agent(app)
      const csrf = await agent.get(root + '/auth/csrf').expect(200)
      const login = await agent.post(root + '/auth/login').set('Origin', origin)
        .set('X-CSRF-Token', csrf.body.csrfToken).send({ email, password }).expect(200)
      return { agent, login }
    }
    const { agent, login } = await signIn(db.app)
    const cookie = login.get('set-cookie')![0]!.split(';')[0]!
    const headers = { Origin: origin, 'X-CSRF-Token': login.body.csrfToken }
    const app = (await agent.get(root + '/me/applications').expect(200)).body.items[0]
    expect(app.status).toBe('shortlisted')
    await agent.post(root + '/me/weights').set(headers).send({ kg: 71, measuredAt: new Date().toISOString() }).expect(201)
    await models.Application.updateOne({ _id: app.id }, { $set: { status: 'accepted' } })
    const member = await models.Membership.findOne({ demoId: 'member4/A30' }).orFail()
    const record = await models.User.findOne({ demoId: 'trainer4' }).orFail()
    await models.User.updateOne({ _id: record._id }, { name: 'Edited Trainer' })
    const before = await counts(models)
    await provisionDemo(models, directory)
    expect(await counts(models)).toEqual(before)
    expect((await agent.get(root + '/auth/me').expect(200)).body.name).toBe('Edited Trainer')
    expect((await agent.get(root + '/me/applications').expect(200)).body.items[0]).toMatchObject({ id: app.id, status: 'accepted' })
    expect((await models.Membership.findById(member._id).orFail()).toObject()).toEqual(member.toObject())
    expect((await agent.get(root + '/me/weights').expect(200)).body.items[0].kg).toBe(71)

    // Restart a process-owned replica. No drop command and no external database URI.
    await db.close()
    db = undefined
    db = await start(directory)
    expect(await counts(db.models)).toEqual(baseline)
    await request(db.app).get(root + '/auth/me').set('Cookie', cookie).expect(401)
    const fresh = await signIn(db.app)
    expect(fresh.login.body.id).not.toBe(login.body.id)
    expect(fresh.login.body.name).toBe(record.name)
    const reset = await fresh.agent.get(root + '/me/applications').expect(200)
    expect(reset.body.items[0].status).toBe('shortlisted')
    const restored = await db.models.Membership.findOne({ demoId: member.demoId }).orFail()
    expect(restored.startsAt!.getTime()).toBeGreaterThan(member.startsAt!.getTime())
    expect(restored.endsAt!.getTime() - restored.startsAt!.getTime()).toBe(30 * 86_400_000)
  } finally {
    await db?.close()
    await rm(directory, { recursive: true, force: true })
  }
}, 180_000)
