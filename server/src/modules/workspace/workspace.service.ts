import { prisma } from '../../config/database.js'
import { scopeTo } from '../../services/workspace-scope.js'
import { notFound } from '../../utils/errors.js'

const workspaceSelect = { id: true, name: true, createdAt: true, updatedAt: true } as const

export async function getWorkspace(workspaceId: string) {
  const workspace = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: workspaceSelect })
  if (!workspace) throw notFound('Workspace not found')
  return workspace
}

export async function updateWorkspace(workspaceId: string, name: string) {
  return prisma.workspace.update({ where: { id: workspaceId }, data: { name }, select: workspaceSelect })
}

export async function listMembers(workspaceId: string) {
  const members = await prisma.workspaceMember.findMany({
    where: scopeTo(workspaceId),
    orderBy: { createdAt: 'asc' },
    select: {
      role: true,
      createdAt: true,
      user: { select: { id: true, name: true, email: true } },
    },
  })
  return members.map((m) => ({ ...m.user, role: m.role, joinedAt: m.createdAt }))
}
