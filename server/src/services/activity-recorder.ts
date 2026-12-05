import type { Prisma } from '@prisma/client'

export interface ActivityInput {
  workspaceId: string
  actorId: string | null
  entityType: 'company' | 'contact' | 'deal' | 'task' | 'note'
  entityId: string
  activityType: string
  description: string
  metadata?: Prisma.InputJsonValue
}

// Must be called with the same transaction as the change it describes, so both commit or neither does.
export function recordActivity(tx: Prisma.TransactionClient, input: ActivityInput) {
  return tx.activity.create({ data: input })
}
