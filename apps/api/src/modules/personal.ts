import type { RequestHandler, Response } from 'express'
import { z } from 'zod'
import { fail } from '../middleware/security.js'

const limit = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(50)).default(20)
export const history = z.strictObject({ limit, cursor: z.string().regex(/^[a-f0-9]{24}$/i).optional() })
export const library = z.strictObject({
  limit, cursor: z.string().max(64).optional(), q: z.string().trim().min(1).max(64).optional(),
})
export const invalid = (res: Response) => fail(res, 422, 'INVALID_QUERY', 'Check the search and page options.')
export const personal: RequestHandler = (req, res, next) => {
  if (res.locals.actor.reviewer) return fail(res, 403, 'PERSONAL_ONLY', 'Use a personal account.')
  if (req.get('X-CSRF-Token') && req.get('X-CSRF-Token') !== req.session.csrf) {
    return fail(res, 403, 'SESSION_CHANGED', 'Session changed. Reload the page.')
  }
  next()
}
