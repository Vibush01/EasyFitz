import { type ClientSession } from 'mongoose'
import type { z } from 'zod'
import type { ChatMessage, ChatThread, sendInput } from '@easyfittrack/profiles/chat'
import type { Models } from '../identity/models.js'
import { roster, type Access, type Context } from './access.js'
import type { Message } from './models.js'

export function display(row: Message, user: string): ChatMessage {
  return { id: String(row._id), mine: String(row.sender) === user, text: row.text,
    sentAt: row.sentAt.toISOString(), sequence: row.sequence }
}

export async function summary(models: Models, ctx: Context, access: Access): Promise<ChatThread> {
  const thread = access.thread!
  const current = thread.history === access.history
  const read = ctx.view === 'trainer' ? thread.trainerRead : thread.partnerRead
  const filter = { thread: thread._id, history: access.history }
  const [last, unread] = current ? await Promise.all([
    models.Message.findOne({ ...filter, sequence: thread.last }).lean(),
    models.Message.countDocuments({ ...filter, sender: access.contact.id, sequence: { $gt: read, $lte: thread.last } }),
  ]) : [null, 0]
  return {
    ...access.contact, thread: String(thread._id), writable: access.writable, boundary: access.boundary,
    unread, preview: last?.text.slice(0, 100) ?? '', updated: last?.sentAt.toISOString() ?? null,
  }
}

type Input = z.infer<typeof sendInput>
export class ChatConflict extends Error {}

async function save(models: Models, ctx: Context, clock: () => Date, input: Input,
  select: (entry: Access) => boolean, session: ClientSession) {
  const access = (await roster(models, ctx, clock(), session))?.find(select)
  if (!access?.writable || access.contact.version !== input.version) return
  const { key, history } = access
  const duplicate = await models.Message.findOne({ sender: ctx.user, requestId: input.requestId }).session(session).lean()
  if (duplicate) {
    if (!access.thread?._id.equals(duplicate.thread) || duplicate.history !== history || duplicate.text !== input.text) {
      throw new ChatConflict()
    }
    return { thread: String(duplicate.thread), message: display(duplicate, ctx.user), created: false, key }
  }

  // A simultaneous departure writes the same document, forcing a fresh
  // authorization check on transaction retry.
  const guard = await models.GymTrainer.updateOne({ _id: access.staff, status: 'active' },
    { $inc: { revision: 1 } }, { session })
  const sentAt = clock()
  if (!guard.matchedCount || (access.boundary && sentAt.getTime() >= Date.parse(access.boundary))) return
  const thread = await models.Thread.findOneAndUpdate(key, {
    $set: { history, updated: sentAt, ...(access.thread?.history !== history && { trainerRead: 0, partnerRead: 0 }) },
    $inc: { last: 1 },
  }, { upsert: true, session, returnDocument: 'after' }).orFail()
  const row = await new models.Message({
    thread: thread._id, history, sender: ctx.user, requestId: input.requestId,
    text: input.text, sentAt, sequence: thread.last,
  }).save({ session })
  return { thread: String(thread._id), message: display(row.toObject(), ctx.user), created: true, key }
}

export async function send(models: Models, ctx: Context, clock: () => Date, input: Input,
  select: (entry: Access) => boolean) {
  const attempt = () => models.Thread.db.transaction(session => save(models, ctx, clock, input, select, session))
  try {
    return await attempt()
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error
    // A competing first send or request UUID won. Resolve against the committed record.
    return attempt()
  }
}
