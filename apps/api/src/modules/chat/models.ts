import { Schema, type InferSchemaType, type Types } from 'mongoose'

const id = { type: Schema.Types.ObjectId, required: true, immutable: true } as const
export const staffSchema = new Schema({
  gymId: id, trainerId: id, userId: id, applicationId: id, invitedBy: id,
  status: { type: String, required: true, enum: ['invited', 'active', 'declined', 'cancelled', 'ended'] as const },
  invitedAt: { type: Date, required: true },
  startedAt: Date, closedAt: Date, closedBy: Schema.Types.ObjectId,
  // Sending updates this field in the same transaction to serialize against departure.
  revision: { type: Number, default: 0 },
})
staffSchema.index({ gymId: 1, trainerId: 1 }, {
  unique: true, partialFilterExpression: { status: { $in: ['invited', 'active'] } },
})
staffSchema.index({ applicationId: 1, _id: -1 })
staffSchema.index({ userId: 1, status: 1 })

export const threadSchema = new Schema({
  gymId: id, trainer: id, partner: id,
  kind: { type: String, enum: ['member', 'owner'] as const, required: true, immutable: true },
  history: { type: String, required: true },
  last: { type: Number, default: 0 }, updated: Date,
  trainerRead: { type: Number, default: 0 }, partnerRead: { type: Number, default: 0 },
})
// The trainer and the other party are independent of who sends first.
threadSchema.index({ gymId: 1, trainer: 1, partner: 1, kind: 1 }, { unique: true })
threadSchema.index({ gymId: 1, partner: 1, kind: 1 })

export const messageSchema = new Schema({
  thread: id, sender: id,
  history: { type: String, required: true },
  requestId: { type: String, required: true },
  sequence: { type: Number, required: true },
  text: { type: String, required: true, maxlength: 1000 },
  sentAt: { type: Date, required: true },
})
messageSchema.index({ thread: 1, history: 1, sequence: 1 }, { unique: true })
messageSchema.index({ sender: 1, requestId: 1 }, { unique: true })
type RecordId = { _id: Types.ObjectId }
export type Thread = InferSchemaType<typeof threadSchema> & RecordId
export type Message = InferSchemaType<typeof messageSchema> & RecordId
