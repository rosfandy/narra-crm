import { z } from 'zod'
import { paginationSchema } from '../../utils/pagination.js'

const optionalUuid = z.string().uuid().nullish()

// Decimal(15,2): cap at 13 integer digits so the value always fits the column.
const money = z.number().min(0).max(9_999_999_999_999.99)

const dealFields = z.object({
  name: z.string().trim().min(1, 'Name is required').max(255),
  description: z.string().max(10_000).nullish(),
  value: money.default(0),
  currency: z.string().trim().toUpperCase().length(3).default('IDR'),
  expectedCloseDate: z.coerce.date().nullish(),
  pipelineStageId: z.string().uuid(),
  contactId: optionalUuid,
  companyId: optionalUuid,
})

export const createDealSchema = dealFields

export const updateDealSchema = dealFields
  .omit({ pipelineStageId: true })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'At least one field is required')

export const changeStageSchema = z.object({
  pipelineStageId: z.string().uuid(),
})

export const listDealsQuerySchema = paginationSchema.extend({
  pipelineStageId: z.string().uuid().optional(),
})

export const dealIdParamsSchema = z.object({ id: z.string().uuid() })

export type CreateDealInput = z.infer<typeof createDealSchema>
export type UpdateDealInput = z.infer<typeof updateDealSchema>
export type ListDealsQuery = z.infer<typeof listDealsQuerySchema>
