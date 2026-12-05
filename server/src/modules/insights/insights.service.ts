import { prisma } from '../../config/database.js'
import { scopeTo } from '../../services/workspace-scope.js'
import { notFound } from '../../utils/errors.js'
import type { CustomerAnalysis } from '../../services/ai/schemas/customer-analysis.schema.js'

export const INSIGHT_CATEGORIES = ['buying_signals', 'customer_concerns', 'sales_opportunities', 'follow_up_recommendations'] as const
export type InsightCategory = (typeof INSIGHT_CATEGORIES)[number]

const insightSelect = {
  id: true,
  workspaceId: true,
  contactId: true,
  analysisId: true,
  category: true,
  title: true,
  description: true,
  suggestedAction: true,
  sourceReferences: true,
  createdAt: true,
} as const

// One insight per non-empty category. Descriptions are the analysis's own list items,
// so insights stay grounded and never add facts the analysis did not produce.
function derive(result: CustomerAnalysis) {
  const rows: { category: InsightCategory; title: string; description: string; suggestedAction: string | null }[] = []
  const groups: [InsightCategory, string, string[]][] = [
    ['buying_signals', 'Buying signals', result.buyingSignals],
    ['customer_concerns', 'Customer concerns', result.concerns],
    ['sales_opportunities', 'Sales opportunities', [...result.needs, ...result.painPoints]],
  ]
  for (const [category, title, items] of groups) {
    if (items.length === 0) continue
    rows.push({ category, title, description: items.join('\n'), suggestedAction: null })
  }
  if (result.recommendedNextAction) {
    rows.push({
      category: 'follow_up_recommendations',
      title: 'Follow-up',
      description: result.recommendedNextAction,
      suggestedAction: result.recommendedNextAction,
    })
  }
  return rows
}

// Replaces a contact's insights with those from its latest analysis, so repeated analysis
// never accumulates duplicates (PRD 6.4). Called after the analysis is committed.
export async function refreshContactInsights(
  workspaceId: string,
  contactId: string,
  analysisId: string,
  result: CustomerAnalysis,
  sourceNoteIds: string[],
) {
  const rows = derive(result)
  const sourceReferences = { analysisId, contactId, noteIds: sourceNoteIds }
  await prisma.$transaction([
    prisma.aiInsight.deleteMany({ where: { contactId, ...scopeTo(workspaceId) } }),
    prisma.aiInsight.createMany({
      data: rows.map((r) => ({ workspaceId, contactId, analysisId, ...r, sourceReferences })),
    }),
  ])
  return listInsights(workspaceId, { contactId })
}

export function listInsights(workspaceId: string, filters: { category?: string; contactId?: string } = {}) {
  return prisma.aiInsight.findMany({
    where: {
      ...scopeTo(workspaceId),
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.contactId ? { contactId: filters.contactId } : {}),
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    take: 100,
    select: {
      ...insightSelect,
      contact: { select: { id: true, fullName: true } },
    },
  })
}

export async function getInsight(workspaceId: string, id: string) {
  const row = await prisma.aiInsight.findFirst({
    where: { id, ...scopeTo(workspaceId) },
    select: { ...insightSelect, contact: { select: { id: true, fullName: true } } },
  })
  if (!row) throw notFound('Insight not found')
  return row
}

export async function deleteInsight(workspaceId: string, id: string) {
  const row = await prisma.aiInsight.findFirst({ where: { id, ...scopeTo(workspaceId) }, select: { id: true } })
  if (!row) throw notFound('Insight not found')
  await prisma.aiInsight.delete({ where: { id } })
}
