import { House, WarningCircle } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { clsx } from 'clsx'
import { AppShell } from '@/components/layout/AppShell'
import { PageHeader } from '@/components/layout/PageHeader'
import { useOverview, usePipelineSummary, useUpcomingTasks } from '@/features/dashboard/hooks/useDashboard'

function formatMoney(value: number, currency = 'IDR') {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(value)
}

function formatShortDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

// A titled block with its own loading and error state, so one failed call does not blank the page.
function Section({ title, loading, error, children }: { title: string; loading: boolean; error: boolean; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h2 className="text-[11px] font-semibold tracking-wider text-gray-500 uppercase">{title}</h2>
      {loading && <p className="text-xs text-gray-500">Loading…</p>}
      {error && (
        <p role="alert" className="flex items-center gap-2 text-xs text-rose-700">
          <WarningCircle size={14} aria-hidden="true" />
          Could not load this section.
        </p>
      )}
      {!loading && !error && children}
    </section>
  )
}

export function HomePage() {
  const overview = useOverview()
  const pipeline = usePipelineSummary()
  const tasks = useUpcomingTasks()

  const overdue = overview.data?.overdueTasks ?? 0
  const openDeals = overview.data?.openDeals

  return (
    <AppShell>
      <PageHeader title="Overview" icon={House} iconClassName="text-blue-600" />
      <div className="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto bg-white p-6">
        <Section title="Needs attention" loading={overview.isPending} error={overview.isError}>
          {overview.data && (
            <p className="text-sm text-gray-900">
              {overdue > 0 ? (
                <span className="font-semibold text-rose-600">
                  {overdue} overdue {overdue === 1 ? 'task' : 'tasks'}
                </span>
              ) : (
                <span>No overdue tasks.</span>
              )}
              <span className="text-gray-500">
                {' '}
                · {openDeals?.count ?? 0} open {openDeals?.count === 1 ? 'deal' : 'deals'} worth{' '}
                {formatMoney(openDeals?.value ?? 0)}
              </span>
            </p>
          )}
        </Section>

        {overview.data && (
          <dl className="grid grid-cols-2 divide-x divide-y divide-[#ebecef] overflow-hidden rounded-lg border border-[#ebecef] md:grid-cols-4 md:divide-y-0">
            {[
              { label: 'Contacts', value: overview.data.contacts.toLocaleString() },
              { label: 'Companies', value: overview.data.companies.toLocaleString() },
              { label: 'Won value', value: formatMoney(overview.data.wonValue) },
              { label: 'Open deals', value: formatMoney(openDeals?.value ?? 0) },
            ].map((m) => (
              <div key={m.label} className="flex flex-col gap-1 px-4 py-3">
                <dt className="text-xs text-gray-500">{m.label}</dt>
                <dd className="font-mono text-lg font-semibold text-gray-900">{m.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
          <Section title="Pipeline" loading={pipeline.isPending} error={pipeline.isError}>
            {pipeline.data && <PipelineBars stages={pipeline.data} />}
          </Section>

          <Section title="Upcoming tasks" loading={tasks.isPending} error={tasks.isError}>
            {tasks.data && tasks.data.length === 0 && <p className="text-xs text-gray-500">No open tasks with a due date.</p>}
            {tasks.data && tasks.data.length > 0 && (
              <ul className="divide-y divide-[#ebecef] text-[12.5px]">
                {tasks.data.map((task) => {
                  const late = new Date(task.dueDate) < new Date()
                  return (
                    <li key={task.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="truncate text-gray-900">{task.title}</span>
                      <span className={clsx('shrink-0 font-mono text-[11px]', late ? 'text-rose-600' : 'text-gray-500')}>
                        {late ? 'Overdue · ' : ''}
                        {formatShortDate(task.dueDate)}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </AppShell>
  )
}

interface PipelineStage {
  id: string
  name: string
  isWon: boolean
  isLost: boolean
  count: number
  value: number
}

// Each bar is the stage's share of deals in the pipeline. Won and lost stages are muted so open work stands out.
function PipelineBars({ stages }: { stages: PipelineStage[] }) {
  const total = stages.reduce((sum, s) => sum + s.count, 0)
  if (total === 0) return <p className="text-xs text-gray-500">No deals yet.</p>

  return (
    <ul className="flex flex-col gap-3 text-[12.5px]">
      {stages.map((stage) => {
        const share = (stage.count / total) * 100
        return (
          <li key={stage.id} className="grid grid-cols-[8rem_1fr_auto] items-center gap-3">
            <span className="truncate text-gray-700">{stage.name}</span>
            <div className="h-2 overflow-hidden rounded-full bg-[#f1f2f4]">
              <div
                className={clsx('h-full rounded-full', stage.isWon ? 'bg-emerald-600' : stage.isLost ? 'bg-gray-400' : 'bg-blue-600')}
                style={{ width: `${share}%` }}
              />
            </div>
            <span className="font-mono text-[11px] text-gray-500">
              {stage.count} · {formatMoney(stage.value)}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
