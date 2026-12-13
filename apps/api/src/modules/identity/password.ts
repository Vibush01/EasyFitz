import { argon2, randomBytes, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const derive = promisify(argon2)
const parameters = { memory: 19456, passes: 2, parallelism: 1, tagLength: 32 }
const prefix = '$argon2id$v=19$m=19456,t=2,p=1$'

export async function hashPassword(password: string, salt = randomBytes(16)) {
  const key = await derive('argon2id', { ...parameters, message: password, nonce: salt })
  return prefix + salt.toString('base64') + '$' + key.toString('base64')
}

// Run the same derivation for unknown accounts to avoid a fast rejection path.
export async function verifyPassword(password: string, stored?: string) {
  const salt = stored?.startsWith(prefix) && stored.slice(prefix.length).split('$')[0]
  const candidate = await hashPassword(password, salt ? Buffer.from(salt, 'base64') : undefined)
  return !!stored && stored.length === candidate.length &&
    timingSafeEqual(Buffer.from(candidate), Buffer.from(stored))
}
