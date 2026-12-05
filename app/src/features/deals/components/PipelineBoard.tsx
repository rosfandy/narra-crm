import { useState, type DragEvent } from 'react'
import { Link } from 'react-router-dom'
import { clsx } from 'clsx'
import type { ApiStage, DealRow } from '@/features/deals/services/dealsService'

interface PipelineBoardProps {
  stages: ApiStage[]
  deals: DealRow[]
  onMove: (dealId: string, stageId: string) => void
}

function formatMoney(value: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(value)
}

// Columns follow the stage order. Dragging a card onto a column calls onMove; the API decides if the move is allowed.
export function PipelineBoard({ stages, deals, onMove }: PipelineBoardProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [overStageId, setOverStageId] = useState<string | null>(null)
  const ordered = [...stages].sort((a, b) => a.position - b.position)

  const handleDrop = (e: DragEvent<HTMLElement>, stageId: string) => {
    e.preventDefault()
    const deal = deals.find((d) => d.id === draggingId)
    setDraggingId(null)
    setOverStageId(null)
    if (deal && deal.stageId !== stageId) onMove(deal.id, stageId)
  }

  return (
    <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto bg-[#f8f9fb] p-4">
      {ordered.map((stage) => {
        const column = deals.filter((d) => d.stageId === stage.id)
        const total = column.reduce((sum, d) => sum + d.value, 0)
        const currency = column[0]?.currency ?? 'IDR'
        return (
          <section
            key={stage.id}
            aria-label={stage.name}
            onDragOver={(e) => {
              e.preventDefault()
              setOverStageId(stage.id)
            }}
            onDragLeave={() => setOverStageId((s) => (s === stage.id ? null : s))}
            onDrop={(e) => handleDrop(e, stage.id)}
            className={clsx(
              'flex w-64 shrink-0 flex-col rounded-lg border bg-[#f1f2f4] transition-colors',
              overStageId === stage.id ? 'border-blue-400 bg-blue-50' : 'border-[#ebecef]',
            )}
          >
            <header className="flex items-center justify-between border-b border-[#ebecef] px-3 py-2 text-xs">
              <span className="font-semibold text-gray-900">{stage.name}</span>
              <span className="font-mono text-gray-500">
                {column.length} · {formatMoney(total, currency)}
              </span>
            </header>
            <ul className="flex flex-col gap-2 overflow-y-auto p-2">
              {column.map((deal) => (
                <li
                  key={deal.id}
                  draggable
                  onDragStart={() => setDraggingId(deal.id)}
                  onDragEnd={() => {
                    setDraggingId(null)
                    setOverStageId(null)
                  }}
                  className={clsx(
                    'cursor-grab rounded-md border border-[#ebecef] bg-white p-2.5 text-xs shadow-2xs active:cursor-grabbing',
                    draggingId === deal.id && 'opacity-50',
                  )}
                >
                  <Link to={`/deals/${deal.id}`} draggable={false} className="block truncate font-medium text-gray-900 hover:text-blue-600">
                    {deal.title}
                  </Link>
                  <span className="mt-1 block font-mono text-[11px] text-gray-500">{formatMoney(deal.value, deal.currency)}</span>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
