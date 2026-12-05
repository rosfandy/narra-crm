import { z } from 'zod'

export const updateWorkspaceSchema = z.object({
  name: z.string().trim().min(1).max(255),
})
