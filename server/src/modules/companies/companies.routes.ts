import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateBody, validateParams, validateQuery } from '../../middleware/validate.middleware.js'
import { paginationSchema } from '../../utils/pagination.js'
import { companiesController as c } from './companies.controller.js'
import {
  companyIdParamsSchema,
  createCompanySchema,
  listCompaniesQuerySchema,
  updateCompanySchema,
} from './companies.schemas.js'

export function createCompaniesRouter(jwtSecret: string) {
  const router = Router()
  const byId = validateParams(companyIdParamsSchema)
  const page = validateQuery(paginationSchema)

  router.use(requireAuth(jwtSecret))

  router.get('/', validateQuery(listCompaniesQuerySchema), c.list)
  router.post('/', validateBody(createCompanySchema), c.create)
  router.get('/:id', byId, c.get)
  router.patch('/:id', byId, validateBody(updateCompanySchema), c.update)
  router.delete('/:id', byId, c.remove)
  router.get('/:id/contacts', byId, page, c.contacts)
  router.get('/:id/deals', byId, page, c.deals)
  router.get('/:id/activities', byId, page, c.activities)

  return router
}
