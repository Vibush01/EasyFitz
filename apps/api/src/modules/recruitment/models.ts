import { Schema, type InferSchemaType, type Types } from 'mongoose'
import { decisions, type Applicant } from '@easyfittrack/profiles/recruitment'

const identifier = { type: Schema.Types.ObjectId, required: true, immutable: true } as const
const text = { type: String, required: true, immutable: true } as const
const instant = { type: Date, required: true, immutable: true } as const
export const vacancySchema = new Schema({
  demoId: { type: String, sparse: true, unique: true },
  gymId: identifier, title: text, description: text, verifiedOnly: { type: Boolean, required: true },
  publishedAt: instant, requestKey: String,
})
vacancySchema.index({ gymId: 1, _id: 1 })
vacancySchema.index({ gymId: 1, requestKey: 1 }, {
  unique: true, partialFilterExpression: { requestKey: { $exists: true } },
})

const applicantSchema = new Schema({
  name: text, summary: text, specializations: [String],
  yearsExperience: { type: Number, required: true }, verified: { type: Boolean, required: true },
}, { _id: false })

export const applicationSchema = new Schema({
  vacancyId: identifier, trainerId: identifier, gymId: identifier,
  gymName: text, title: text, message: String,
  applicant: { type: applicantSchema, required: true, immutable: true },
  status: { type: String, required: true, enum: ['submitted', ...decisions] as const },
  submittedAt: instant, decidedAt: Date, decidedBy: Schema.Types.ObjectId,
})
applicationSchema.index({ vacancyId: 1, trainerId: 1 }, { unique: true })
applicationSchema.index({ gymId: 1, _id: 1 })
applicationSchema.index({ gymId: 1, vacancyId: 1, _id: 1 })
applicationSchema.index({ trainerId: 1, _id: 1 })

type RecordId = { _id: Types.ObjectId }
export type Job = InferSchemaType<typeof vacancySchema> & RecordId
export type Submission = InferSchemaType<typeof applicationSchema> & RecordId

// Only this professional snapshot is shared with the hiring gym.
export function applicationFor(job: Job, gymName: string, name: string,
  profile: Omit<Applicant, 'name'> & RecordId, submittedAt: Date) {
  const { _id, summary, specializations, yearsExperience, verified } = profile
  return {
    vacancyId: job._id, trainerId: _id, gymId: job.gymId, gymName, title: job.title,
    applicant: { name, summary, specializations, yearsExperience, verified },
    submittedAt, status: 'submitted' as const,
  }
}
