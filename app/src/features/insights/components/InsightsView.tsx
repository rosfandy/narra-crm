import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkle, Trash } from '@phosphor-icons/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { deleteInsight, INSIGHT_LABELS, listInsights, type InsightCategory } from '@/features/insights/services/insightsService'

const CATEGORIES: (InsightCategory | 'all')[] = ['all', 'buying_signals', 'customer_concerns', 'sales_opportunities', 'follow_up_recommendations']

function badgeTone(category: InsightCategory) {
  switch (category) {
    case 'buying_signals':
      return 'bg-emerald-50 text-emerald-700'
    case 'customer_concerns':
      return 'bg-rose-50 text-rose-700'
    case 'sales_opportunities':
      return 'bg-amber-50 text-amber-700'
    case 'follow_up_recommendations':
      return 'bg-blue-50 text-blue-700'
  }
}

// Lists insights generated from customer analyses, filterable by category and linked to the contact.
export function InsightsView() {
  const queryClient = useQueryClient()
  const [category, setCategory] = useState<InsightCategory | 'all'>('all')
  const insights = useQuery({
    queryKey: ['insights', category],
    queryFn: () => listInsights(category === 'all' ? undefined : category),
  })
  const remove = useMutation({
    mutationFn: deleteInsight,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['insights'] }),
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto bg-[#f8f9fb] p-6">
      <div className="flex items-center gap-1.5">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            aria-pressed={category === c}
            className={`rounded-full px-3 py-1 text-xs font-medium ${category === c ? 'bg-[#111827] text-white' : 'bg-white text-gray-600 border border-[#ebecef] hover:bg-[#efeff1]'}`}
          >
            {c === 'all' ? 'All' : INSIGHT_LABELS[c]}
          </button>
        ))}
      </div>

      {insights.isPending && <p className="text-xs text-gray-500">Loading insights…</p>}
      {insights.isError && (
        <p role="alert" className="text-xs text-rose-700">
          Could not load insights.
        </p>
      )}

      {insights.data && insights.data.length === 0 && (
        <EmptyState
          icon={Sparkle}
          title="No insights yet"
          description="Analyze a contact to generate insights grounded in their CRM records."
        />
      )}

      {insights.data && insights.data.length > 0 && (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {insights.data.map((insight) => (
            <li key={insight.id}>
              <Card
                title={insight.title}
                action={
                  <button
                    type="button"
                    aria-label="Delete insight"
                    onClick={() => remove.mutate(insight.id)}
                    className="cursor-pointer rounded p-1 text-gray-400 hover:text-rose-600"
                  >
                    <Trash size={14} />
                  </button>
                }
              >
                <div className="flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${badgeTone(insight.category)}`}>
                      {INSIGHT_LABELS[insight.category]}
                    </span>
                    <Link to={`/contacts/${insight.contactId}`} className="text-blue-600 hover:underline">
                      {insight.contact.fullName}
                    </Link>
                  </div>
                  <p className="whitespace-pre-wrap text-gray-900">{insight.description}</p>
                  {insight.suggestedAction && (
                    <div className="rounded border border-[#ebecef] bg-[#fbfbfb] px-2 py-1.5 text-gray-700">
                      <span className="font-semibold text-gray-500">Suggested action: </span>
                      {insight.suggestedAction}
                    </div>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {insights.data && insights.data.length > 0 && (
        <p className="text-[11px] text-gray-400">
          Insights come from customer analyses. Re-analyzing a contact replaces its insights, so there are no duplicates.
        </p>
      )}
    </div>
  )
}
