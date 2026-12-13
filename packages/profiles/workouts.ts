import { z } from 'zod'

export type Exercise = { id: string, name: string, tracking: 'reps' | 'duration' }

// Stable IDs keep completed sessions readable as the catalogue grows.
export const exercises: readonly Exercise[] = [
  { id: 'bench-press', name: 'Bench press', tracking: 'reps' },
  { id: 'biceps-curl', name: 'Biceps curl', tracking: 'reps' },
  { id: 'calf-raise', name: 'Calf raise', tracking: 'reps' },
  { id: 'cycling', name: 'Cycling', tracking: 'duration' },
  { id: 'deadlift', name: 'Deadlift', tracking: 'reps' },
  { id: 'dumbbell-row', name: 'Dumbbell row', tracking: 'reps' },
  { id: 'glute-bridge', name: 'Glute bridge', tracking: 'reps' },
  { id: 'jump-rope', name: 'Jump rope', tracking: 'duration' },
  { id: 'lat-pulldown', name: 'Lat pulldown', tracking: 'reps' },
  { id: 'lunge', name: 'Lunge', tracking: 'reps' },
  { id: 'overhead-press', name: 'Overhead press', tracking: 'reps' },
  { id: 'plank', name: 'Plank', tracking: 'duration' },
  { id: 'pull-up', name: 'Pull-up', tracking: 'reps' },
  { id: 'push-up', name: 'Push-up', tracking: 'reps' },
  { id: 'running', name: 'Running', tracking: 'duration' },
  { id: 'squat', name: 'Squat', tracking: 'reps' },
  { id: 'walking', name: 'Walking', tracking: 'duration' },
  { id: 'wall-sit', name: 'Wall sit', tracking: 'duration' },
]

export const maxExercises = 12
export const maxSets = 20
const repetitions = z.strictObject({
  reps: z.number().int().positive().max(10000),
  kg: z.number().nonnegative().max(10000).optional(),
})
const timed = z.strictObject({ seconds: z.number().int().positive().max(86400) })
const entry = z.strictObject({
  exerciseId: z.string().min(1).max(64),
  sets: z.array(z.union([repetitions, timed])).min(1).max(maxSets),
}).refine(item => {
  const exercise = exercises.find(e => e.id === item.exerciseId)
  return exercise && item.sets.every(set => exercise.tracking === 'reps' ? 'reps' in set : 'seconds' in set)
})

export const workoutInput = z.strictObject({
  performedAt: z.iso.datetime({ offset: true }).transform(value => new Date(value)).pipe(z.date()),
  exercises: z.array(entry).min(1).max(maxExercises)
    .refine(items => new Set(items.map(item => item.exerciseId)).size === items.length)
    .refine(items => items.reduce((n, item) => n + item.sets.length, 0) <= 60),
})

export type WorkoutSet = z.infer<typeof repetitions> | z.infer<typeof timed>
export type Workout = {
  id: string
  performedAt: string
  exercises: (Exercise & { sets: WorkoutSet[] })[]
}
