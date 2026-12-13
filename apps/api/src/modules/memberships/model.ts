import { Schema, type InferSchemaType, type Types } from 'mongoose'
import { membershipStates, paymentMethods, type Plan } from '@easyfittrack/profiles/gyms'
import { plan } from '../gyms/models.js'

const payment = new Schema({
  paymentId: { type: String, required: true },
  amountPaise: { type: Number, required: true },
  method: { type: String, enum: paymentMethods, required: true },
  paidAt: { type: Date, required: true },
  confirmedBy: { type: Schema.Types.ObjectId, required: true },
}, { _id: false })

export const membershipSchema = new Schema({
  demoId: { type: String, unique: true, sparse: true, immutable: true },
  gymId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  userId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  memberName: { type: String, required: true, immutable: true },
  gymName: { type: String, required: true, immutable: true },
  plan: { type: plan, required: true, immutable: true },
  requestedAt: { type: Date, required: true, immutable: true },
  status: { type: String, enum: membershipStates, required: true },
  decidedBy: Schema.Types.ObjectId,
  decidedAt: Date,
  startsAt: Date,
  endsAt: Date,
  payment,
})
membershipSchema.index({ gymId: 1, userId: 1 }, {
  unique: true, partialFilterExpression: { status: { $in: ['requested', 'awaitingPayment', 'active'] } },
})
membershipSchema.index({ 'payment.paymentId': 1 }, { unique: true, sparse: true })
membershipSchema.index({ userId: 1, _id: 1 })
membershipSchema.index({ gymId: 1, _id: 1 })

export type Membership = InferSchemaType<typeof membershipSchema> & { _id: Types.ObjectId }

export const day = 86_400_000
const ist = 330 * 60_000

export function term(startsAt: Date, offer: Pick<Plan, 'durationUnit' | 'durationValue'>) {
  if (offer.durationUnit === 'days') {
    return { startsAt, endsAt: new Date(startsAt.getTime() + day * offer.durationValue) }
  }
  // Work in IST without inheriting the host timezone. Clamp before restoring the day.
  const local = new Date(startsAt.getTime() + ist)
  const date = local.getUTCDate()
  local.setUTCMonth(local.getUTCMonth() + offer.durationValue + 1, 0)
  local.setUTCDate(Math.min(date, local.getUTCDate()))
  return { startsAt, endsAt: new Date(local.getTime() - ist) }
}

export function hasAccess(row: Pick<Membership, 'status' | 'startsAt' | 'endsAt'>, now: Date) {
  return row.status === 'active' && !!row.startsAt && !!row.endsAt && row.startsAt <= now && now < row.endsAt
}
