import type { Request, Response } from 'express'
import { idOf } from '../../utils/request.js'
import { ok } from '../../utils/response.js'
import * as pipelineService from './pipeline.service.js'

export const pipelineController = {
  async list(req: Request, res: Response) {
    res.json(ok(await pipelineService.listStages(req.auth!.workspaceId)))
  },

  async create(req: Request, res: Response) {
    res.status(201).json(ok(await pipelineService.createStage(req.auth!.workspaceId, req.body)))
  },

  async update(req: Request, res: Response) {
    res.json(ok(await pipelineService.updateStage(req.auth!.workspaceId, idOf(req), req.body)))
  },

  async remove(req: Request, res: Response) {
    await pipelineService.deleteStage(req.auth!.workspaceId, idOf(req))
    res.status(204).end()
  },

  async reorder(req: Request, res: Response) {
    res.json(ok(await pipelineService.reorderStages(req.auth!.workspaceId, req.body.stageIds)))
  },
}
