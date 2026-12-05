import type { Request, Response } from 'express'
import type { PaginationParams } from '../../utils/pagination.js'
import { idOf, queryOf } from '../../utils/request.js'
import { ok } from '../../utils/response.js'
import type { ListDealsQuery } from './deals.schemas.js'
import * as dealsService from './deals.service.js'

export const dealsController = {
  async list(req: Request, res: Response) {
    const { items, meta } = await dealsService.listDeals(req.auth!.workspaceId, queryOf<ListDealsQuery>(res))
    res.json(ok(items, meta))
  },

  async get(req: Request, res: Response) {
    res.json(ok(await dealsService.getDeal(req.auth!.workspaceId, idOf(req))))
  },

  async create(req: Request, res: Response) {
    res.status(201).json(ok(await dealsService.createDeal(req.auth!.workspaceId, req.auth!.userId, req.body)))
  },

  async update(req: Request, res: Response) {
    res.json(ok(await dealsService.updateDeal(req.auth!.workspaceId, req.auth!.userId, idOf(req), req.body)))
  },

  async remove(req: Request, res: Response) {
    await dealsService.deleteDeal(req.auth!.workspaceId, req.auth!.userId, idOf(req))
    res.status(204).end()
  },

  async changeStage(req: Request, res: Response) {
    const deal = await dealsService.changeDealStage(
      req.auth!.workspaceId,
      req.auth!.userId,
      idOf(req),
      req.body.pipelineStageId,
    )
    res.json(ok(deal))
  },

  async activities(req: Request, res: Response) {
    const { items, meta } = await dealsService.listDealActivities(
      req.auth!.workspaceId,
      idOf(req),
      queryOf<PaginationParams>(res),
    )
    res.json(ok(items, meta))
  },
}
