import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CurrencyDollarSimple, Buildings, CheckCircle, UserCircle, WarningCircle } from '@phosphor-icons/react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { AttributeRow } from '@/components/fragments/AttributeRow'
import { StatusPill } from '@/components/fragments/StatusPill'
import { RecordChip } from '@/components/fragments/RecordChip'
import { DetailHeader } from '@/components/layout/DetailHeader'
import { TwoColumnLayout } from '@/components/layout/TwoColumnLayout'
import { AppShell } from '@/components/layout/AppShell'
import { DealForm } from '@/features/deals/components/DealForm'
import { PipelineProgress } from '@/features/deals/components/PipelineProgress'
import { useDeal, useDealActivities, useDealTasks, useDeleteDeal } from '@/features/deals/hooks/useDeal'
import type { Deal } from '@/features/deals/services/dealsService'
import { ApiError } from '@/lib/api'

// Money uses the deal's own currency; the API returns it per deal.
function formatMoney(value: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(value)
}

function formatDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not set'
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function stageTone(deal: Deal): 'emerald' | 'blue' | 'gray' {
  if (deal.isWon) return 'emerald'
  if (deal.isLost) return 'gray'
  return 'blue'
}

export function DealDetailPage() {
  const { dealId = '' } = useParams()
  const navigate = useNavigate()
  const { data: deal, isPending, error } = useDeal(dealId)
  const activities = useDealActivities(dealId)
  const tasks = useDealTasks(dealId)
  const remove = useDeleteDeal()

  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)

  if (isPending) return <AppShell><div className="p-6 text-xs text-gray-500">Loading deal…</div></AppShell>
  if (error || !deal) {
    return (
      <AppShell>
        <p role="alert" className="m-6 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <WarningCircle size={14} aria-hidden="true" />
          {error ? 'Could not load this deal.' : 'Deal not found.'}
        </p>
      </AppShell>
    )
  }

  const money = formatMoney(deal.value, deal.currency)
  const deleteError = remove.error instanceof ApiError ? remove.error.message : remove.error ? 'Could not delete this deal.' : null

  return (
    <AppShell>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-[#f8f9fb]">
        <DetailHeader
          breadcrumb={
            <nav aria-label="Breadcrumbs" className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
              <span className="flex items-center gap-1">
                <CurrencyDollarSimple size={14} />
                <span>Deals</span>
              </span>
              <span className="text-gray-300">/</span>
              <span className="max-w-sm truncate font-semibold text-gray-900">{deal.title}</span>
            </nav>
          }
          status={<StatusPill tone={stageTone(deal)}>{deal.stageName}</StatusPill>}
          actions={
            <>
              <Button variant="outline" onClick={() => setEditing(true)}>
                Edit deal
              </Button>
              <Button variant="danger" onClick={() => setConfirming(true)}>
                Delete
              </Button>
            </>
          }
        />

        <section className="border-b border-[#ebecef] bg-white px-6 pt-5 pb-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#111827] text-sm font-bold text-white">
              {deal.title.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2.5">
                <h1 className="text-lg font-bold tracking-tight text-gray-900">{deal.title}</h1>
              </div>
              <div className="mt-2.5 flex items-center gap-6 border-t border-[#f1f2f4] pt-2.5 text-xs text-gray-500">
                <div className="flex items-center gap-2">
                  <span className="text-gray-400">Value</span>
                  <span className="font-mono text-[13px] font-semibold text-gray-900">{money}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-400">Close date</span>
                  <span className="font-medium text-gray-900">{formatDate(deal.closeDate)}</span>
                </div>
              </div>
            </div>
          </div>
          <PipelineProgress stages={deal.stages} current={deal.stage} />
        </section>

        <div className="px-6 py-5">
          <TwoColumnLayout
            main={
              <div className="flex flex-col gap-5">
                <Card title="Description">
                  {deal.description ? (
                    <p className="whitespace-pre-wrap text-xs text-gray-700">{deal.description}</p>
                  ) : (
                    <p className="text-xs text-gray-500">No description yet.</p>
                  )}
                </Card>

                <Card title="Activity">
                  {activities.isPending && <p className="text-xs text-gray-500">Loading activity…</p>}
                  {activities.isError && <p role="alert" className="text-xs text-rose-700">Could not load activity.</p>}
                  {activities.data && activities.data.length === 0 && <p className="text-xs text-gray-500">No activity yet.</p>}
                  {activities.data && activities.data.length > 0 && (
                    <ul className="divide-y divide-[#ebecef] text-xs">
                      {activities.data.map((a) => (
                        <li key={a.id} className="flex items-center justify-between gap-3 py-2">
                          <span className="truncate text-gray-900">{a.description}</span>
                          <span className="shrink-0 font-mono text-[11px] text-gray-500">{formatWhen(a.createdAt)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>

                <Card title="Tasks">
                  {tasks.isPending && <p className="text-xs text-gray-500">Loading tasks…</p>}
                  {tasks.isError && <p role="alert" className="text-xs text-rose-700">Could not load tasks.</p>}
                  {tasks.data && tasks.data.length === 0 && <p className="text-xs text-gray-500">No tasks yet.</p>}
                  {tasks.data && tasks.data.length > 0 && (
                    <ul className="divide-y divide-[#ebecef] text-xs">
                      {tasks.data.map((t) => (
                        <li key={t.id} className="flex items-center justify-between gap-2 py-2">
                          <span className="min-w-0 truncate text-gray-900">{t.title}</span>
                          <span className="shrink-0 font-mono text-[11px] text-gray-500">
                            {t.status === 'completed' ? 'Done' : formatDate(t.dueDate)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>
            }
            aside={
              <>
                <Card title="Deal Attributes">
                  <div className="space-y-2.5 text-xs">
                    <AttributeRow label="Stage" icon={CheckCircle}>{deal.stageName}</AttributeRow>
                    <AttributeRow label="Value">{money}</AttributeRow>
                    <AttributeRow label="Close date">{formatDate(deal.closeDate)}</AttributeRow>
                  </div>
                </Card>
                {deal.companyName && (
                  <Card title="Associated Company">
                    <AttributeRow label="Company" icon={Buildings}>
                      <RecordChip label={deal.companyName} />
                    </AttributeRow>
                  </Card>
                )}
                {deal.contactName && (
                  <Card title="Contact">
                    <AttributeRow label="Name" icon={UserCircle}>
                      <RecordChip label={deal.contactName} />
                    </AttributeRow>
                  </Card>
                )}
              </>
            }
          />
        </div>
      </div>

      {editing && <DealForm deal={deal} onClose={() => setEditing(false)} />}

      <ConfirmDialog
        open={confirming}
        title="Delete deal"
        description="This removes the deal and its activity history. Linked tasks stay but will no longer be linked to it."
        confirmLabel="Delete deal"
        pending={remove.isPending}
        error={deleteError}
        onConfirm={() => remove.mutate(dealId, { onSuccess: () => navigate('/deals') })}
        onClose={() => setConfirming(false)}
      />
    </AppShell>
  )
}
