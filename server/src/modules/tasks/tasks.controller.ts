import type { Request, Response } from 'express'
import { idOf, queryOf } from '../../utils/request.js'
import { ok } from '../../utils/response.js'
import type { ListTasksQuery } from './tasks.schemas.js'
import * as tasksService from './tasks.service.js'

export const tasksController = {
  async list(req: Request, res: Response) {
    const { items, meta } = await tasksService.listTasks(req.auth!.workspaceId, queryOf<ListTasksQuery>(res))
    res.json(ok(items, meta))
  },

  async get(req: Request, res: Response) {
    res.json(ok(await tasksService.getTask(req.auth!.workspaceId, idOf(req))))
  },

  async create(req: Request, res: Response) {
    res.status(201).json(ok(await tasksService.createTask(req.auth!.workspaceId, req.auth!.userId, req.body)))
  },

  async update(req: Request, res: Response) {
    res.json(ok(await tasksService.updateTask(req.auth!.workspaceId, req.auth!.userId, idOf(req), req.body)))
  },

  async remove(req: Request, res: Response) {
    await tasksService.deleteTask(req.auth!.workspaceId, req.auth!.userId, idOf(req))
    res.status(204).end()
  },

  async complete(req: Request, res: Response) {
    res.json(ok(await tasksService.setTaskCompletion(req.auth!.workspaceId, req.auth!.userId, idOf(req), true)))
  },

  async reopen(req: Request, res: Response) {
    res.json(ok(await tasksService.setTaskCompletion(req.auth!.workspaceId, req.auth!.userId, idOf(req), false)))
  },
}
