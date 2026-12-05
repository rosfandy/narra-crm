import { z } from 'zod'

// Follow-up drafts are suggestions the user reviews and edits. Nothing is sent automatically.
export const followUpSchema = z.object({
  message: z.string().min(1).max(4000),
  angle: z.string().max(1000),
  nextAction: z.string().max(1000),
})

export type FollowUp = z.infer<typeof followUpSchema>

export const followUpJsonSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['message', 'angle', 'nextAction'],
  properties: {
    message: { type: 'string' },
    angle: { type: 'string' },
    nextAction: { type: 'string' },
  },
}
