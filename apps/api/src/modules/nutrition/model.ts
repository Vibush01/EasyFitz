import { Schema } from 'mongoose'

const userId = { type: Schema.Types.ObjectId, required: true, immutable: true } as const
const requestKey = { type: String, immutable: true } as const
const amount = { type: Number, required: true, min: 0 } as const
export const targetSchema = new Schema({
  userId, calories: amount, protein: amount, carbs: amount, fat: amount,
})
targetSchema.index({ userId: 1 }, { unique: true })

export const weightSchema = new Schema({
  userId, requestKey, measuredAt: { type: Date, required: true }, kg: amount,
})

// The server snapshots the catalogue entry and its calculated nutrients at log time.
export const mealSchema = new Schema({
  userId, requestKey, eatenAt: { type: Date, required: true }, quantity: amount,
  category: { type: String, required: true }, unit: { type: String, required: true },
  foodId: { type: String, required: true },
  food: { type: Schema.Types.Mixed, required: true },
  values: { type: Schema.Types.Mixed, required: true },
})
weightSchema.index({ userId: 1, measuredAt: -1, _id: -1 })
mealSchema.index({ userId: 1, eatenAt: -1, _id: -1 })
for (const schema of [weightSchema, mealSchema]) {
  schema.index({ userId: 1, requestKey: 1 }, {
    unique: true, partialFilterExpression: { requestKey: { $exists: true } },
  })
}
