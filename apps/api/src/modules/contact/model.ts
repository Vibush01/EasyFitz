import { Schema } from 'mongoose'
import { contactInput, topics } from '@easyfittrack/profiles/contact'

export const contactSchema = new Schema({
  submissionId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  category: { type: String, required: true, enum: topics },
  subject: { type: String, required: true },
  message: { type: String, required: true },
  source: { type: String, required: true, enum: contactInput.shape.source.options },
  createdAt: { type: Date, required: true },
  resolvedAt: { type: Date, default: null },
  resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
})
contactSchema.index({ resolvedAt: 1, _id: -1 })
