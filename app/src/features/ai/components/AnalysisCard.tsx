import { Sparkle, WarningCircle } from '@phosphor-icons/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ApiError } from '@/lib/api'
import { analyzeContact, listAnalyses } from '@/features/ai/services/aiService'

// The API stores failed analyses too, so the history shows both outcomes.
function errorText(err: unknown) {
  if (err instanceof ApiError) {
    if (err.code === 'AI_NOT_CONFIGURED') return 'AI is not configured on the server.'
    if (err.code === 'AI_INVALID_RESPONSE') return 'The AI returned an unexpected result. Try again.'
    if (err.status === 503) return 'The AI service is unavailable right now. Try again.'
  }
  return 'Could not analyze this contact.'
}

function ListBlock({ label, items }: { label: string; items: string[] }) {
  if (items.length === 0) return null
  return (
    <div>
      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{label}</h3>
      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-gray-900">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

// Runs the customer analysis and shows the latest completed result with a retry on failure.
export function AnalysisCard({ contactId, hasNotes }: { contactId: string; hasNotes: boolean }) {
  const queryClient = useQueryClient()
  const analyses = useQuery({ queryKey: ['ai', 'analyses', contactId], queryFn: () => listAnalyses(contactId) })
  const run = useMutation({
    mutationFn: () => analyzeContact(contactId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['ai', 'analyses', contactId] }),
  })

  const latest = analyses.data?.find((a) => a.status === 'completed')
  const result = latest?.result

  return (
    <Card
      title="AI Analysis"
      action={
        <Button
          variant="outline"
          icon={<Sparkle size={12} aria-hidden="true" />}
          onClick={() => run.mutate()}
          disabled={run.isPending || !hasNotes}
        >
          {run.isPending ? 'Analyzing…' : latest ? 'Re-analyze' : 'Analyze'}
        </Button>
      }
    >
      {!hasNotes && <p className="text-xs text-gray-500">Add a note first. Analysis reads this contact's records.</p>}

      {analyses.isPending && <p className="text-xs text-gray-500">Loading analysis…</p>}
      {analyses.isError && (
        <p role="alert" className="text-xs text-rose-700">
          Could not load analysis history.
        </p>
      )}

      {hasNotes && !latest && !analyses.isPending && !run.isPending && (
        <p className="text-xs text-gray-500">No analysis yet. Run one to summarize this customer.</p>
      )}

      {run.isPending && <p role="status" className="text-xs text-gray-500">Reading notes and records…</p>}

      {run.isError && (
        <p role="alert" className="flex items-center gap-1.5 text-xs text-rose-700">
          <WarningCircle size={14} aria-hidden="true" />
          {errorText(run.error)}
        </p>
      )}

      {result && !run.isPending && (
        <div className="space-y-3 text-xs">
          <p className="text-gray-900">{result.summary}</p>
          <ListBlock label="Needs" items={result.needs} />
          <ListBlock label="Pain points" items={result.painPoints} />
          <ListBlock label="Buying signals" items={result.buyingSignals} />
          <ListBlock label="Concerns" items={result.concerns} />
          {result.recommendedNextAction && (
            <div className="rounded border border-[#ebecef] bg-[#fbfbfb] px-2.5 py-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Next action</span>
              <p className="mt-0.5 text-gray-900">{result.recommendedNextAction}</p>
            </div>
          )}
        </div>
      )}
    </Card>
  )
}
