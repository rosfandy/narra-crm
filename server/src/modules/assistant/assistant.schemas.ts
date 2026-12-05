import { z } from 'zod'

export const conversationParamsSchema = z.object({ id: z.string().uuid() })

export const messageParamsSchema = z.object({ id: z.string().uuid(), messageId: z.string().uuid() })

export const sendMessageSchema = z.object({
  content: z.string().trim().min(1, 'Message is required').max(4000, 'Message must be 4000 characters or fewer'),
  // Optional: when set, the reply is grounded in that contact's records. Otherwise the workspace summary is used.
  contactId: z.string().uuid().nullish(),
})

export type SendMessageInput = z.infer<typeof sendMessageSchema>
