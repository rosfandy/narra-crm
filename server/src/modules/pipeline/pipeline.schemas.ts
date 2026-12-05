import { z } from 'zod'

export const createStageSchema = z.object({
  name: z.string().trim().min(1).max(255),
  isWon: z.boolean().default(false),
  isLost: z.boolean().default(false),
})

export const updateStageSchema = z
  .object({
    name: z.string().trim().min(1).max(255).optional(),
    isWon: z.boolean().optional(),
    isLost: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'At least one field is required')

export const reorderSchema = z.object({
  stageIds: z.array(z.string().uuid()).min(1),
})

export const stageIdParamsSchema = z.object({ id: z.string().uuid() })

export type CreateStageInput = z.infer<typeof createStageSchema>
export type UpdateStageInput = z.infer<typeof updateStageSchema>
