import { z } from 'zod'

export const nutrients = ['calories', 'protein', 'carbs', 'fat'] as const
export const categories = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Pre-workout', 'Post-workout'] as const
const units = ['g', 'kg', 'serving', 'mL', 'L'] as const
export type Unit = typeof units[number]
export type Nutrition = Record<typeof nutrients[number], number | null>
export type Food = {
  id: string
  name: string
  category: string
  source: string
  url: string
  per100g: Nutrition
  serving: string
  servingGrams: number
  gramsPerMl?: number
  units: Unit[]
}

const instant = z.iso.datetime({ offset: true }).transform(value => new Date(value)).pipe(z.date())
const amount = z.number().nonnegative().max(Number.MAX_SAFE_INTEGER)
export const targetsInput = z.strictObject({ calories: amount, protein: amount, carbs: amount, fat: amount })
export type Targets = z.infer<typeof targetsInput>
export const weightInput = z.strictObject({ measuredAt: instant, kg: amount.positive() })
export const mealInput = z.strictObject({
  foodId: z.string().max(64), quantity: amount.positive(), unit: z.enum(units),
  category: z.enum(categories), eatenAt: instant,
})
export type Meal = z.input<typeof mealInput> & { id: string, food: Food, values: Nutrition }
export type Weight = z.input<typeof weightInput> & { id: string }
export type Day = { entries: Meal[], totals: Nutrition, targets: Targets | null }

function calculate(value: (key: keyof Nutrition) => number | null): Nutrition {
  return { calories: value('calories'), protein: value('protein'), carbs: value('carbs'), fat: value('fat') }
}

export function portion(food: Food, quantity: number, unit: Unit) {
  if (!food.units.includes(unit)) return null
  const grams = { g: 1, kg: 1000, serving: food.servingGrams, mL: food.gramsPerMl, L: food.gramsPerMl && food.gramsPerMl * 1000 }[unit]
  if (!grams) return null
  const factor = quantity * grams / 100
  return calculate(key => food.per100g[key] === null ? null : food.per100g[key] * factor)
}

export function total(entries: { values: Nutrition }[]) {
  return calculate(key => {
    let sum = 0
    for (const { values } of entries) {
      const value = values[key]
      if (value == null) return null
      sum += value
    }
    return sum
  })
}
