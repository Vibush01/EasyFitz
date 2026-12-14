import { z } from 'zod'

export const topics = ['General question', 'Account access', 'Fitness tracking', 'Membership',
  'Trainer jobs', 'Gym registration', 'Technical issue', 'Complaint', 'Feedback', 'Other'] as const
export const sources = { home: 'Home', member: 'Member', trainer: 'Trainer', owner: 'Gym owner' }
const line = z.string().trim().min(2).regex(/^[^\p{Cc}]+$/u)

export const contactInput = z.strictObject({
  name: line.max(60),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()).refine(email => email.endsWith('.test')),
  category: z.enum(topics),
  subject: line.max(100),
  message: z.string().trim().min(5).max(1500),
  source: z.enum(['home', 'member', 'trainer', 'owner']),
  submissionId: z.uuid(),
})

export type ContactSource = keyof typeof sources
export type ContactMessage = Omit<z.infer<typeof contactInput>, 'submissionId'> & {
  id: string
  createdAt: string
  resolvedAt: string | null
}
export type InboxPage = { items: ContactMessage[], nextCursor: string | null }
