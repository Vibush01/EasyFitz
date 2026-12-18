import { z } from 'zod'

export const chatView = z.enum(['member', 'trainer', 'owner'])
export const chatId = z.string().regex(/^[a-f0-9]{24}$/)
export const staffAction = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('invite'), previous: chatId.nullable() }),
  z.strictObject({ action: z.enum(['confirm', 'decline', 'cancel', 'end']), id: chatId }),
])
export type Staff = { id: string, status: 'invited' | 'active' | 'declined' | 'cancelled' | 'ended' }
export type ChatView = z.infer<typeof chatView>
export const chatContext = z.strictObject({ view: chatView, gym: chatId })
const version = z.string().regex(/^[a-f0-9]{64}$/)
export const sendInput = z.strictObject({
  text: z.string().trim().min(1).max(1000),
  requestId: z.uuid(), version,
})
export const startInput = sendInput.extend({ recipient: chatId, role: chatView })
export const readInput = z.strictObject({ sequence: z.number().int().positive(), version })

export type ChatGym = { id: string, name: string, readOnly: boolean, boundary: string | null }
export type ChatContact = { id: string, name: string, role: ChatView, version: string }
export type ChatThread = ChatContact & {
  thread: string, writable: boolean, boundary: string | null,
  unread: number, preview: string, updated: string | null,
}
export type ChatMessage = {
  id: string, mine: boolean, sequence: number, text: string, sentAt: string,
}
export type MessagePage = { items: ChatMessage[], more: boolean }
