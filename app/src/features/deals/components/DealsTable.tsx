import { Link } from 'react-router-dom'
import { StatusPill, type StatusTone } from '@/components/fragments/StatusPill'
import type { DealRow } from '@/features/deals/services/dealsService'

interface DealsTableProps {
  deals: DealRow[]
}

function stageTone(deal: DealRow): StatusTone {
  if (deal.isWon) return 'emerald'
  if (deal.isLost) return 'gray'
  return 'blue'
}

function formatMoney(value: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(value)
}

function formatDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '-'
}

export function DealsTable({ deals }: DealsTableProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-auto bg-white">
        <table className="w-full table-fixed border-collapse text-left text-[12.5px] text-[#222]">
          <thead className="sticky top-0 z-10 bg-[#f9fafb] text-[12px] font-medium text-gray-600">
            <tr className="h-[34px]">
              <th className="px-3">Deal</th>
              <th className="w-40 px-3">Stage</th>
              <th className="w-40 px-3 text-right">Value</th>
              <th className="w-40 px-3">Close date</th>
            </tr>
          </thead>
          <tbody>
            {deals.map((deal) => (
              <tr key={deal.id} className="h-[38px] border-b border-[#ebecef] hover:bg-[#f8fafc]">
                <td className="truncate px-3">
                  <Link to={`/deals/${deal.id}`} className="font-medium text-gray-900 hover:text-blue-600 hover:underline">
                    {deal.title}
                  </Link>
                </td>
                <td className="px-3">
                  <StatusPill tone={stageTone(deal)}>{deal.stageName}</StatusPill>
                </td>
                <td className="px-3 text-right font-mono">{formatMoney(deal.value, deal.currency)}</td>
                <td className="px-3 text-gray-600">{formatDate(deal.closeDate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
