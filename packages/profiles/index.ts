import { z } from 'zod'

export const goals = ['Build strength', 'Gain muscle', 'Lose fat', 'Improve endurance', 'Move better', 'Stay consistent'] as const
export const levels = ['Beginner', 'Intermediate', 'Advanced'] as const
export const settings = ['Home', 'Gym', 'Both'] as const
export const intents = ['No gym needed', 'Find a gym', 'Already a member'] as const
export const equipment = ['Dumbbells', 'Resistance bands', 'Barbell', 'Machines', 'Bodyweight'] as const
export const specialties = ['Strength', 'Cardio', 'Mobility', 'Yoga', 'Functional fitness', 'Group training'] as const

function selection<const T extends readonly string[]>(options: T, min = 1) {
  return z.array(z.enum(options)).min(min, 'Choose at least one option.').max(options.length)
    .refine(values => new Set(values).size === values.length, 'Choose each option only once.')
}

const fields = z.strictObject({
  goals: selection(goals),
  primaryGoal: z.enum(goals),
  experience: z.enum(levels),
  setting: z.enum(settings),
  equipment: selection(equipment, 0).optional(),
  gymIntent: z.enum(intents),
  area: z.string().trim().min(2).max(80).optional(),
  radiusKm: z.number().int().min(1).max(100).optional(),
})

export const profilePatch = fields.partial().refine(input => Object.keys(input).length > 0)
export const fitnessSchema = fields.superRefine((data, ctx) => {
  if (!data.goals.includes(data.primaryGoal)) {
    ctx.addIssue({ code: 'custom', path: ['primaryGoal'], message: 'Pick one of your selected goals.' })
  }
  if (data.gymIntent === 'Find a gym') {
    if (!data.area) ctx.addIssue({ code: 'custom', path: ['area'], message: 'Enter a fictional locality.' })
    if (!data.radiusKm) ctx.addIssue({ code: 'custom', path: ['radiusKm'], message: 'Choose a distance.' })
  } else if (data.area !== undefined || data.radiusKm !== undefined) {
    ctx.addIssue({ code: 'custom', path: ['gymIntent'], message: 'Location requires gym search.' })
  }
})

export const trainerSchema = z.strictObject({
  summary: z.string().trim().min(10, 'Write at least 10 characters.').max(400),
  yearsExperience: z.number().int().min(0).max(80),
  specializations: selection(specialties),
  seekingGymWork: z.boolean().default(false),
})

export type Fitness = z.infer<typeof fitnessSchema>
export type Trainer = z.infer<typeof trainerSchema>
export type TrainerProfile = Trainer & { verified: boolean }
