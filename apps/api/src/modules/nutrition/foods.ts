import type { Food } from '@easyfittrack/profiles/nutrition'

// USDA SR Legacy, April 2018. Nutrient IDs 1008, 1003, 1005 and 1004 per 100 g.
// Portion weights come from food_portion.csv for the same FDC ID.
function food(id: string, name: string, category: string, serving: string, servingGrams: number,
  [calories, protein, carbs, fat]: [number, number, number, number], gramsPerMl?: number): Food {
  return {
    id, name, category, serving, servingGrams, gramsPerMl,
    per100g: { calories, protein, carbs, fat },
    source: 'USDA SR Legacy · April 2018 · FDC ' + id,
    url: 'https://fdc.nal.usda.gov/food-details/' + id + '/nutrients',
    units: gramsPerMl ? ['g', 'kg', 'serving', 'mL', 'L'] : ['g', 'kg', 'serving'],
  }
}

export const foods = [
  food('170567', 'Almonds', 'Nuts', '1 almond', 1.2, [579, 21.15, 21.55, 49.93]),
  food('173944', 'Banana, raw', 'Fruit', '1 medium banana', 118, [89, 1.09, 22.84, 0.33]),
  food('171477', 'Chicken breast, meat only, roasted', 'Poultry', '1 cup diced', 140, [165, 31.02, 0, 3.57]),
  food('173757', 'Chickpeas, boiled without salt', 'Pulses', '1 cup', 164, [164, 8.86, 27.42, 2.59]),
  food('173424', 'Egg, hard-boiled', 'Eggs', '1 large egg', 50, [155, 12.58, 1.12, 10.61]),
  food('172421', 'Lentils, boiled without salt', 'Pulses', '1 cup', 198, [116, 9.02, 20.13, 0.38]),
  // USDA 171265 gives 30.5 g per US fl oz. NIST Handbook 44, Appendix C, gives 29.57353 mL per US fl oz.
  food('171265', 'Milk, whole, 3.25% fat with vitamin D', 'Dairy', '1 cup', 244, [61, 3.15, 4.8, 3.25], 30.5 / 29.57353),
  food('174257', 'Mung beans, boiled without salt', 'Pulses', '1 cup', 202, [105, 7.02, 19.15, 0.38]),
  food('170438', 'Potato, boiled in skin, flesh only, unsalted', 'Vegetables', '½ cup', 78, [87, 1.87, 20.13, 0.1]),
  food('168878', 'Rice, white long-grain, enriched, cooked', 'Grains', '1 cup', 158, [130, 2.69, 28.17, 0.28]),
  food('171284', 'Yogurt, plain whole milk', 'Dairy', '1 cup', 245, [61, 3.47, 4.66, 3.25]),
]
