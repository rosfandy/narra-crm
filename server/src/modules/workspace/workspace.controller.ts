import type { Request, Response } from 'express'
import { AppError } from '../../utils/errors.js'
import { ok } from '../../utils/response.js'
import * as workspaceService from './workspace.service.js'

export const workspaceController = {
  async get(req: Request, res: Response) {
    res.json(ok(await workspaceService.getWorkspace(req.auth!.workspaceId)))
  },

  async update(req: Request, res: Response) {
    // Only owners and admins may rename a workspace.
    if (req.auth!.role === 'member') {
      throw new AppError(403, 'FORBIDDEN', 'Only workspace owners or admins can update the workspace')
    }
    res.json(ok(await workspaceService.updateWorkspace(req.auth!.workspaceId, req.body.name)))
  },

  async members(req: Request, res: Response) {
    res.json(ok(await workspaceService.listMembers(req.auth!.workspaceId)))
  },
}
