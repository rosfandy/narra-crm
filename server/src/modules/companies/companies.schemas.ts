import { z } from 'zod'
import { paginationSchema } from '../../utils/pagination.js'

const optionalText = (max: number) => z.string().trim().max(max).nullish()

const companyFields = z.object({
  name: z.string().trim().min(1, 'Name is required').max(255),
  website: optionalText(255),
  industry: optionalText(255),
  description: z.string().max(10_000).nullish(),
  phone: optionalText(64),
  address: z.string().max(2_000).nullish(),
})

export const createCompanySchema = companyFields

export const updateCompanySchema = companyFields
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'At least one field is required')

export const listCompaniesQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(255).optional(),
  sortBy: z.enum(['name', 'createdAt', 'updatedAt']).default('name'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
})

export const companyIdParamsSchema = z.object({ id: z.string().uuid() })

export type CreateCompanyInput = z.infer<typeof createCompanySchema>
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>
export type ListCompaniesQuery = z.infer<typeof listCompaniesQuerySchema>
