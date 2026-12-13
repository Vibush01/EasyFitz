import { z } from 'zod'

const revision = z.number().int().positive()
export const details = z.strictObject({
  name: z.string().trim().min(2).max(80),
  area: z.string().trim().min(2).max(80),
  description: z.string().trim().min(10).max(600),
})
export const changes = details.partial().extend({ revision }).refine(data => Object.keys(data).length > 1)
export const planInput = z.strictObject({
  revision,
  title: z.string().trim().min(2).max(60),
  durationValue: z.number().int().positive(),
  durationUnit: z.enum(['days', 'months']),
  pricePaise: z.number().int().min(0).max(100000000),
}).refine(({ durationUnit, durationValue }) => durationUnit === 'days'
  ? durationValue >= 3 && durationValue <= 365 : durationValue <= 12)
export const submission = z.strictObject({
  revision,
  evidenceType: z.enum(['reference', 'siteCheck']),
  evidence: z.string().trim().max(400),
}).refine(data => data.evidenceType === 'reference'
  ? /^DEMO-[A-Z0-9-]{2,40}$/.test(data.evidence) : data.evidence.length >= 10)
export const decision = z.strictObject({
  revision,
  decision: z.enum(['approve', 'reject']),
  reason: z.string().trim().min(1).max(400).optional(),
}).refine(data => data.decision === 'approve' || !!data.reason)

export type Plan = z.infer<typeof planInput> & { id: string }
export type Listing = z.infer<typeof details> & { revision: number, plans: Plan[] }
export type Gym = Listing & {
  id: string
  status: 'draft' | 'pending' | 'approved' | 'rejected'
  publishedRevision?: number
  reason?: string
}
export type ReviewSummary = {
  id: string, gymId: string, name: string, revision: number, submittedAt: string,
  status: 'pending' | 'approved' | 'rejected'
}
export type Review = ReviewSummary & z.infer<typeof submission> & { snapshot: Listing, reason?: string }

export const membershipStates = ['requested', 'awaitingPayment', 'active', 'expired', 'rejected'] as const
export const paymentMethods = ['cash', 'upi', 'card', 'bankTransfer'] as const
export const membershipRequest = z.strictObject({
  planId: z.string().regex(/^[a-f0-9]{24}$/i).toLowerCase(), planRevision: revision,
})
export const membershipDecision = z.strictObject({ decision: z.enum(['approve', 'reject']) })
export const paymentInput = z.strictObject({
  amountPaise: planInput.shape.pricePaise.positive(), method: z.enum(paymentMethods), paymentId: z.uuid(),
})
export type MembershipView = {
  id: string, gymId: string, gymName: string, memberName?: string, plan: Plan,
  status: typeof membershipStates[number], requestedAt: string, decidedAt?: string,
  startsAt?: string, endsAt?: string, access: boolean,
  payment?: z.infer<typeof paymentInput> & { paidAt: string },
}
