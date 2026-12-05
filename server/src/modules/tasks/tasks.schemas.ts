import { z } from 'zod'
import { paginationSchema } from '../../utils/pagination.js'

const priority = z.enum(['low', 'medium', 'high'])
const status = z.enum(['pending', 'in_progress', 'completed'])

const taskFields = z.object({
  title: z.string().trim().min(1, 'Title is required').max(255),
  description: z.string().max(10_000).nullish(),
  dueDate: z.coerce.date().nullish(),
  priority: priority.default('medium'),
  status: status.default('pending'),
  contactId: z.string().uuid().nullish(),
  dealId: z.string().uuid().nullish(),
})

export const createTaskSchema = taskFields

export const updateTaskSchema = taskFields
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'At least one field is required')

export const listTasksQuerySchema = paginationSchema.extend({
  status: status.optional(),
  priority: priority.optional(),
  ownerId: z.string().uuid().optional(),
  contactId: z.string().uuid().optional(),
  dealId: z.string().uuid().optional(),
  dueBefore: z.coerce.date().optional(),
  dueAfter: z.coerce.date().optional(),
  // Only `true` is meaningful: due date has passed and the task is not completed.
  overdue: z.literal('true').optional(),
})

export const taskIdParamsSchema = z.object({ id: z.string().uuid() })

export type CreateTaskInput = z.infer<typeof createTaskSchema>
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>
