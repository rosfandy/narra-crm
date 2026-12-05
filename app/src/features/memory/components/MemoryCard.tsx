import { useState, type FormEvent } from 'react'
import { WarningCircle } from '@phosphor-icons/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ApiError } from '@/lib/api'
import { getMemoryStatus, recallMemory, reflectMemory } from '@/features/memory/services/memoryService'

function errorText(err: unknown) {
  if (err instanceof ApiError) {
    if (err.code === 'HINDSIGHT_NOT_CONFIGURED') return 'Memory is not configured on the server.'
    if (err.status === 503) return 'Memory is unavailable right now. Try again.'
  }
  return 'Could not query memory.'
}

// Asks Hindsight about the customer. Retention is triggered from the note list, so this panel only
// recalls and reflects; the status line shows whether Hindsight is reachable.
export function MemoryCard({ contactId }: { contactId: string }) {
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const [answer, setAnswer] = useState<string | null>(null)
  const [recallResults, setRecallResults] = useState<string[] | null>(null)

  const status = useQuery({ queryKey: ['memory', 'status'], queryFn: getMemoryStatus })
  const connected = status.data?.status === 'connected'

  const recall = useMutation({
    mutationFn: () => recallMemory(contactId, query.trim()),
    onSuccess: (res) => {
      setRecallResults(res.results.map((r) => r.text))
      setAnswer(null)
      void queryClient.invalidateQueries({ queryKey: ['memory', 'history', contactId] })
    },
  })

  const reflect = useMutation({
    mutationFn: () => reflectMemory(contactId, query.trim()),
    onSuccess: (res) => {
      setAnswer(res.text)
      setRecallResults(null)
    },
  })

  const onSubmit = (mode: 'recall' | 'reflect') => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!query.trim()) return
    if (mode === 'recall') recall.mutate()
    else reflect.mutate()
  }

  return (
    <Card
      title="Customer Memory"
      action={
        <span className={`text-[11px] font-medium ${connected ? 'text-emerald-600' : 'text-gray-400'}`}>
          {connected ? 'Connected' : status.data?.status === 'unavailable' ? 'Unavailable' : 'Not configured'}
        </span>
      }
    >
      {!connected && (
        <p className="mb-3 flex items-center gap-1.5 text-xs text-gray-500">
          <WarningCircle size={14} aria-hidden="true" />
          Memory is off. Retained notes are unavailable until Hindsight is running.
        </p>
      )}

      <form onSubmit={onSubmit('recall')} className="mb-2 flex flex-col gap-2">
        <textarea
          aria-label="Memory question"
          value={query}
          maxLength={1000}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask what you remember about this customer…"
          rows={2}
          className="rounded-lg border border-[#c3c6d7]/60 px-3 py-2 text-xs text-[#0b1c30] outline-none focus:border-blue-600"
        />
        <div className="flex gap-2">
          <Button type="submit" variant="primary" disabled={recall.isPending || !query.trim() || !connected}>
            {recall.isPending ? 'Recalling…' : 'Recall'}
          </Button>
          <Button type="button" variant="outline" onClick={() => reflect.mutate()} disabled={reflect.isPending || !query.trim() || !connected}>
            {reflect.isPending ? 'Reflecting…' : 'Reflect'}
          </Button>
        </div>
      </form>

      {(recall.isError || reflect.isError) && (
        <p role="alert" className="mb-2 flex items-center gap-1.5 text-xs text-rose-700">
          <WarningCircle size={14} aria-hidden="true" />
          {errorText(recall.isError ? recall.error : reflect.error)}
        </p>
      )}

      {recallResults && (
        <div className="space-y-1.5">
          {recallResults.length === 0 ? (
            <p className="text-xs text-gray-500">Nothing found in memory for that question.</p>
          ) : (
            <ul className="space-y-1 text-xs">
              {recallResults.map((text) => (
                <li key={text} className="rounded border border-[#ebecef] bg-[#fbfbfb] px-2.5 py-1.5 text-gray-900">
                  {text}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {answer && <p className="whitespace-pre-wrap rounded border border-[#ebecef] bg-[#fbfbfb] px-2.5 py-1.5 text-xs text-gray-900">{answer}</p>}
    </Card>
  )
}
