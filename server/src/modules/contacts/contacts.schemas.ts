import { z } from 'zod'
import { paginationSchema } from '../../utils/pagination.js'

const optionalText = (max: number) => z.string().trim().max(max).nullish()

const contactFields = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(255),
  email: z.string().trim().email().max(255).nullish(),
  phone: optionalText(64),
  jobTitle: optionalText(255),
  leadSource: optionalText(255),
  status: z.enum(['lead', 'prospect', 'customer', 'inactive']).default('lead'),
  companyId: z.string().uuid().nullish(),
})

export const createContactSchema = contactFields

export const updateContactSchema = contactFields
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'At least one field is required')

export const listContactsQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(255).optional(),
  status: z.enum(['lead', 'prospect', 'customer', 'inactive']).optional(),
  ownerId: z.string().uuid().optional(),
  companyId: z.string().uuid().optional(),
  sortBy: z.enum(['fullName', 'createdAt', 'lastInteractionAt']).default('fullName'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
})

export const contactIdParamsSchema = z.object({ id: z.string().uuid() })

export type CreateContactInput = z.infer<typeof createContactSchema>
export type UpdateContactInput = z.infer<typeof updateContactSchema>
export type ListContactsQuery = z.infer<typeof listContactsQuerySchema>
