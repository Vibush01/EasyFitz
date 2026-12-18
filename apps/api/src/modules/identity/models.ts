import { staffSchema, threadSchema, messageSchema } from '../chat/models.js'
import { contactSchema } from '../contact/model.js'
import { vacancySchema, applicationSchema } from '../recruitment/models.js'
import { mealSchema, targetSchema, weightSchema } from '../nutrition/model.js'
import { workoutSchema } from '../workouts/model.js'
import { membershipSchema } from '../memberships/model.js'
import { gymModels } from '../gyms/models.js'
import { Schema, type Connection, type InferSchemaType, type Types } from 'mongoose'

const fitnessFields = new Schema({
  goals: [String], primaryGoal: String, experience: String, setting: String,
  equipment: { type: [String], default: undefined },
  gymIntent: String, area: String, radiusKm: Number,
}, { _id: false })

const trainerSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, immutable: true },
  summary: { type: String, required: true },
  yearsExperience: { type: Number, required: true },
  specializations: { type: [String], required: true },
  seekingGymWork: { type: Boolean, default: false },
  verified: { type: Boolean, default: false },
}, { timestamps: true })

const userSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true },
  passwordHash: { type: String, required: true, select: false },
  disabled: { type: Boolean, default: false },
  reviewer: { type: Boolean, default: false },
  authVersion: { type: Number, default: 0 },
  fitness: fitnessFields,
  demoId: { type: String, unique: true, sparse: true, immutable: true },
}, { timestamps: true })

const grantSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
  gymId: { type: Schema.Types.ObjectId, required: true },
  active: { type: Boolean, required: true },
})
grantSchema.index({ userId: 1, gymId: 1 }, { unique: true })

const auditSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, unique: true },
  event: { type: String, required: true, enum: ['demo-reviewer-created'] },
  at: { type: Date, default: Date.now },
})

export type Actor = InferSchemaType<typeof userSchema> & { _id: Types.ObjectId }

export async function prepareIdentity(connection: Connection) {
  const models = {
    ...gymModels(connection),
    GymTrainer: connection.model('GymTrainer', staffSchema),
    Thread: connection.model('Conversation', threadSchema),
    Message: connection.model('ChatMessage', messageSchema),
    Contact: connection.model('ContactMessage', contactSchema),
    Vacancy: connection.model('Vacancy', vacancySchema),
    Application: connection.model('Application', applicationSchema),
    Weight: connection.model('Weight', weightSchema),
    Meal: connection.model('Meal', mealSchema),
    Target: connection.model('NutritionTarget', targetSchema),
    Workout: connection.model('Workout', workoutSchema),
    Membership: connection.model('Membership', membershipSchema),
    User: connection.model('User', userSchema),
    Trainer: connection.model('TrainerProfile', trainerSchema, 'trainerProfiles'),
    Grant: connection.model('GymAccess', grantSchema, 'gymAccess'),
    Audit: connection.model('ProvisionEvent', auditSchema),
  }
  await Promise.all([
    ...Object.values(models).map(model => model.init()),
    connection.collection('sessions').createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
  ])
  return models
}

export type Models = Awaited<ReturnType<typeof prepareIdentity>>

// Use for operator changes, including disable/restore. Old sessions stay invalid after restoration.
export async function changeAccess(models: Models, userId: string,
  changes: { disabled?: boolean, reviewer?: false, passwordHash?: string }) {
  return models.User.updateOne({ _id: userId }, { $set: changes, $inc: { authVersion: 1 } })
}
