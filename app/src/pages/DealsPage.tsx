import { useState } from 'react'
import { CurrencyDollarSimple, Plus, WarningCircle } from '@phosphor-icons/react'
import { clsx } from 'clsx'
import { AppShell } from '@/components/layout/AppShell'
import { PageHeader } from '@/components/layout/PageHeader'
import { ViewToolbar } from '@/components/layout/ViewToolbar'
import { Button } from '@/components/ui/Button'
import { DealForm } from '@/features/deals/components/DealForm'
import { DealsTable } from '@/features/deals/components/DealsTable'
import { PipelineBoard } from '@/features/deals/components/PipelineBoard'
import { useChangeDealStage, useDeals, useStages } from '@/features/deals/hooks/useDeals'
import { ApiError } from '@/lib/api'

type View = 'board' | 'table'

export function DealsPage() {
  const [view, setView] = useState<View>('board')
  const [creating, setCreating] = useState(false)
  const deals = useDeals()
  const stages = useStages()
  const move = useChangeDealStage()

  const loading = deals.isPending || stages.isPending
  const failed = deals.isError || stages.isError
  // 409 means the deal is in a terminal stage (Won or Lost). Show the API message for that case.
  const moveError = move.error instanceof ApiError ? move.error.message : move.error ? 'Could not move this deal.' : null

  return (
    <AppShell>
      <PageHeader title="Deals" icon={CurrencyDollarSimple} iconClassName="text-amber-500" />
      <ViewToolbar
        actions={
          <div className="flex items-center gap-2">
            <div className="flex overflow-hidden rounded border border-[#ebecef] text-xs">
              {(['board', 'table'] as View[]).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className={clsx('px-2.5 py-1 capitalize', view === v ? 'bg-gray-100 font-semibold text-gray-900' : 'text-gray-600')}
                >
                  {v}
                </button>
              ))}
            </div>
            <Button variant="outline" icon={<Plus size={12} />} onClick={() => setCreating(true)}>
              New deal
            </Button>
          </div>
        }
      />
      {loading && <p className="p-4 text-xs text-gray-500">Loading deals…</p>}
      {failed && (
        <p role="alert" className="m-4 flex items-center gap-2 text-xs text-rose-700">
          <WarningCircle size={14} aria-hidden="true" />
          Could not load deals.
        </p>
      )}
      {moveError && (
        <p role="alert" className="flex items-center gap-2 border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700">
          <WarningCircle size={14} aria-hidden="true" />
          {moveError}
        </p>
      )}
      {deals.data && stages.data && view === 'board' && (
        <PipelineBoard
          stages={stages.data}
          deals={deals.data}
          onMove={(dealId, stageId) => {
            move.reset()
            move.mutate({ dealId, stageId })
          }}
        />
      )}
      {deals.data && view === 'table' && <DealsTable deals={deals.data} />}
      {creating && <DealForm onClose={() => setCreating(false)} />}
    </AppShell>
  )
}
