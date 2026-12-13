import { Schema } from 'mongoose'

const set = new Schema({ reps: Number, kg: Number, seconds: Number }, { _id: false })
const exercise = new Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  tracking: { type: String, enum: ['reps', 'duration'], required: true },
  sets: [set],
}, { _id: false, id: false })

export const workoutSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  performedAt: { type: Date, required: true, immutable: true },
  exercises: [exercise],
  requestKey: { type: String, immutable: true },
})
workoutSchema.index({ userId: 1, performedAt: -1, _id: -1 })
workoutSchema.index({ userId: 1, requestKey: 1 }, {
  unique: true, partialFilterExpression: { requestKey: { $exists: true } },
})
