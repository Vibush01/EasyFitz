import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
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

// The API runs from either src/config or dist/config, with different working directories.
export function loadServerConfig(env: NodeJS.ProcessEnv, file = new URL('../../../../.env', import.meta.url)) {
  if (env.NODE_ENV === 'test') return loadConfig(env)
  let local: ReturnType<typeof parseEnv> = {}
  try {
    local = parseEnv(readFileSync(file, 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw new Error('Cannot load the project .env file. Check its format and permissions.')
    }
  }
  return loadConfig({
    DATABASE_MODE: env.DATABASE_MODE ?? local.DATABASE_MODE,
    MONGODB_URI: env.MONGODB_URI ?? local.MONGODB_URI,
    // PORT stays in the shell so the Vite proxy and API agree.
    PORT: env.PORT,
  })
}
