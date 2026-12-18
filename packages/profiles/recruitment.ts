import { z } from 'zod'

export const vacancyInput = z.strictObject({
  title: z.string().trim().min(2).max(80).regex(/^[^\p{Cc}]+$/u),
  description: z.string().trim().min(10).max(600),
  verifiedOnly: z.boolean(),
})
export const applicationInput = z.strictObject({ message: z.string().trim().max(400).optional() })
export const decisions = ['shortlisted', 'accepted', 'rejected'] as const
export const decisionInput = z.strictObject({ decision: z.enum(decisions) })

export type Vacancy = z.infer<typeof vacancyInput> & {
  id: string, gymId: string, gymName: string, area: string, publishedAt: string
}
export type Application = {
  staff?: import('./chat.js').Staff
  id: string
  vacancyId: string
  gymId: string
  gymName: string
  title: string
  message?: string
  status: 'submitted' | typeof decisions[number]
  submittedAt: string
  decidedAt?: string
}
export type Applicant = {
  name: string, summary: string, specializations: string[], yearsExperience: number, verified: boolean
}
export type OwnerApplication = Application & { applicant: Applicant }
