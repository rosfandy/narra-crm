import { z } from 'zod'
import { paginationSchema } from '../../utils/pagination.js'

export const listActivitiesQuerySchema = paginationSchema.extend({
  entityType: z.enum(['company', 'contact', 'deal', 'task', 'note']).optional(),
})

export type ListActivitiesQuery = z.infer<typeof listActivitiesQuerySchema>
