import { Schema, type Connection } from 'mongoose'

export const plan = new Schema({
  id: { type: String, required: true },
  revision: { type: Number, required: true },
  title: { type: String, required: true },
  durationUnit: { type: String, required: true, enum: ['days', 'months'] },
  durationValue: { type: Number, required: true },
  pricePaise: { type: Number, required: true },
}, { _id: false, id: false })

const listing = new Schema({
  name: { type: String, required: true },
  area: { type: String, required: true },
  description: { type: String, required: true },
  revision: { type: Number, required: true },
  plans: [plan],
}, { _id: false })

const gym = new Schema({
  creationKey: { type: String, sparse: true, unique: true },
  demoId: { type: String, sparse: true, unique: true },
  draft: { type: listing, required: true },
  published: listing,
  status: { type: String, enum: ['draft', 'pending', 'approved', 'rejected'], required: true },
  reason: String,
}, { timestamps: true })

const review = new Schema({
  gymId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  revision: { type: Number, required: true, immutable: true },
  snapshot: { type: listing, required: true, immutable: true },
  evidenceType: { type: String, required: true, immutable: true },
  evidence: { type: String, required: true, immutable: true },
  submittedBy: { type: Schema.Types.ObjectId, required: true, immutable: true },
  submittedAt: { type: Date, default: Date.now, immutable: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], required: true },
  reviewerId: Schema.Types.ObjectId,
  decidedAt: Date,
  reason: String,
})
review.index({ gymId: 1, revision: 1 }, { unique: true })
review.index({ gymId: 1 }, { unique: true, partialFilterExpression: { status: 'pending' } })
review.index({ status: 1, _id: 1 })

export function gymModels(connection: Connection) {
  return {
    Gym: connection.model('Gym', gym),
    Review: connection.model('GymVerification', review, 'gymVerifications'),
  }
}
