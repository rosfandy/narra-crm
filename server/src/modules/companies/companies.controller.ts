import type { Request, Response } from 'express'
import { idOf, queryOf } from '../../utils/request.js'
import { ok } from '../../utils/response.js'
import type { PaginationParams } from '../../utils/pagination.js'
import type { ListCompaniesQuery } from './companies.schemas.js'
import * as companiesService from './companies.service.js'


export const companiesController = {
  async list(req: Request, res: Response) {
    const { items, meta } = await companiesService.listCompanies(req.auth!.workspaceId, queryOf<ListCompaniesQuery>(res))
    res.json(ok(items, meta))
  },

  async get(req: Request, res: Response) {
    res.json(ok(await companiesService.getCompany(req.auth!.workspaceId, idOf(req))))
  },

  async create(req: Request, res: Response) {
    const company = await companiesService.createCompany(req.auth!.workspaceId, req.auth!.userId, req.body)
    res.status(201).json(ok(company))
  },

  async update(req: Request, res: Response) {
    const company = await companiesService.updateCompany(req.auth!.workspaceId, req.auth!.userId, idOf(req), req.body)
    res.json(ok(company))
  },

  async remove(req: Request, res: Response) {
    await companiesService.deleteCompany(req.auth!.workspaceId, req.auth!.userId, idOf(req))
    res.status(204).end()
  },

  async contacts(req: Request, res: Response) {
    const { items, meta } = await companiesService.listCompanyContacts(
      req.auth!.workspaceId,
      idOf(req),
      queryOf<PaginationParams>(res),
    )
    res.json(ok(items, meta))
  },

  async deals(req: Request, res: Response) {
    const { items, meta } = await companiesService.listCompanyDeals(
      req.auth!.workspaceId,
      idOf(req),
      queryOf<PaginationParams>(res),
    )
    res.json(ok(items, meta))
  },

  async activities(req: Request, res: Response) {
    const { items, meta } = await companiesService.listCompanyActivities(
      req.auth!.workspaceId,
      idOf(req),
      queryOf<PaginationParams>(res),
    )
    res.json(ok(items, meta))
  },
}
