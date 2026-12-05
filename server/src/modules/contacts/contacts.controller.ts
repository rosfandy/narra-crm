import type { Request, Response } from 'express'
import type { PaginationParams } from '../../utils/pagination.js'
import { idOf, queryOf } from '../../utils/request.js'
import { ok } from '../../utils/response.js'
import type { ListContactsQuery } from './contacts.schemas.js'
import * as contactsService from './contacts.service.js'

export const contactsController = {
  async list(req: Request, res: Response) {
    const { items, meta } = await contactsService.listContacts(req.auth!.workspaceId, queryOf<ListContactsQuery>(res))
    res.json(ok(items, meta))
  },

  async get(req: Request, res: Response) {
    res.json(ok(await contactsService.getContact(req.auth!.workspaceId, idOf(req))))
  },

  async create(req: Request, res: Response) {
    res.status(201).json(ok(await contactsService.createContact(req.auth!.workspaceId, req.auth!.userId, req.body)))
  },

  async update(req: Request, res: Response) {
    res.json(ok(await contactsService.updateContact(req.auth!.workspaceId, req.auth!.userId, idOf(req), req.body)))
  },

  async remove(req: Request, res: Response) {
    await contactsService.deleteContact(req.auth!.workspaceId, req.auth!.userId, idOf(req))
    res.status(204).end()
  },

  async activities(req: Request, res: Response) {
    const { items, meta } = await contactsService.listContactActivities(
      req.auth!.workspaceId,
      idOf(req),
      queryOf<PaginationParams>(res),
    )
    res.json(ok(items, meta))
  },

  async deals(req: Request, res: Response) {
    const { items, meta } = await contactsService.listContactDeals(
      req.auth!.workspaceId,
      idOf(req),
      queryOf<PaginationParams>(res),
    )
    res.json(ok(items, meta))
  },

  async tasks(req: Request, res: Response) {
    const { items, meta } = await contactsService.listContactTasks(
      req.auth!.workspaceId,
      idOf(req),
      queryOf<PaginationParams>(res),
    )
    res.json(ok(items, meta))
  },
}
