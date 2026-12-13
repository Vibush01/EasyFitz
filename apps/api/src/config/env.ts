import { z } from 'zod'

const schemaUri = z.string().regex(/^mongodb(?:\+srv)?:\/\/[^\s]+$/).optional()

const schema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  DATABASE_MODE: z.enum(['demo', 'external']).default('demo'),
  MONGODB_URI: z.preprocess(value => value === '' ? undefined : value, schemaUri),
})

export function loadConfig(env: NodeJS.ProcessEnv) {
  const result = schema.safeParse(env)
  if (!result.success) {
    const fields = result.error.issues.map(issue => issue.path.join('.'))
    throw new Error('Invalid configuration for ' + fields.join(', '))
  }
  const { PORT: port, DATABASE_MODE: mode, MONGODB_URI: uri } = result.data
  if (mode === 'external' && !uri) throw new Error('External mode requires MONGODB_URI')
  if (mode === 'demo' && uri) throw new Error('Set DATABASE_MODE=external to use MONGODB_URI')
  return { port, mode, uri }
}
