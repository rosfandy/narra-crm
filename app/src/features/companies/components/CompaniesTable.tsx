import { useState } from 'react'
import { GlobeHemisphereWest, Lightning, Plus, Tag, TextAlignLeft } from '@phosphor-icons/react'
import { Checkbox } from '@/components/ui/Checkbox'
import { TableHeaderCell } from '@/components/fragments/TableHeaderCell'
import { CompanyNameCell } from '@/components/fragments/CompanyNameCell'
import { TagList } from '@/components/fragments/TagList'
import { TableFooterCell } from '@/components/fragments/TableFooterCell'
import { useCompanies } from '@/features/companies/hooks/useCompanies'
import type { CompanySortField } from '@/features/companies/services/companiesService'

const addCalc = 'cursor-pointer text-gray-400 hover:bg-gray-100 hover:text-gray-700'

export function CompaniesTable({
  sort,
  search,
  onSelect,
}: {
  sort: { field: CompanySortField; order: 'asc' | 'desc' }
  search: string
  onSelect: (id: string) => void
}) {
  const companies = useCompanies(sort, search)
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-auto bg-white">
        <table className="min-w-[1200px] w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="sticky top-0 z-10 bg-[#fcfdfe] text-[12px] font-semibold text-gray-600 select-none">
              <th className="crm-header-cell w-10 bg-[#fcfdfe] px-2 py-2">
                <Checkbox label="Select all" checked={false} />
              </th>
              <TableHeaderCell
                width="w-64"
                label="Company"
                trailing={<Plus size={12} className="cursor-pointer text-gray-400 hover:text-gray-600" />}
              />
              <TableHeaderCell width="w-56" icon={<GlobeHemisphereWest size={14} className="text-gray-400" />} label="Domains" />
              <TableHeaderCell
                width="w-72"
                icon={<Tag size={14} className="text-gray-400" />}
                label="Categories"
                trailing={<Lightning size={12} weight="fill" className="text-amber-400" />}
              />
              <TableHeaderCell
                width="w-80"
                icon={<TextAlignLeft size={14} className="text-gray-400" />}
                label="Description"
                trailing={<Lightning size={12} weight="fill" className="text-amber-400" />}
              />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ebecef] text-[12.5px] text-[#222]">
            {companies.map((company) => (
              <tr key={company.id} className="group hover:bg-[#f9fafb]">
                <td className="crm-cell px-2 py-1.5">
                  <Checkbox
                    label={`Select ${company.name}`}
                    checked={selected.has(company.id)}
                    onChange={() => toggle(company.id)}
                  />
                </td>
                <td className="crm-cell px-3 py-1.5">
                  <button type="button" onClick={() => onSelect(company.id)} className="cursor-pointer text-left">
                    <CompanyNameCell name={company.name} initial={company.initial} color={company.color} />
                  </button>
                </td>
                <td className="crm-cell px-3 py-1.5">
                  {company.domain && (
                    <span className="inline-flex items-center truncate rounded px-1.5 py-0.5 text-blue-600">{company.domain}</span>
                  )}
                </td>
                <td className="crm-cell px-3 py-1.5">
                  <TagList tags={company.categories} />
                </td>
                <td className="crm-cell truncate px-3 py-1.5 text-gray-600">{company.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="sticky bottom-0 z-10 flex items-center border-b border-[#ebecef] bg-[#fafafa] text-[12px] font-medium text-gray-500">
        <TableFooterCell width="w-10 justify-center" />
        <TableFooterCell width="w-64 justify-end">
          <span className="mr-1 font-semibold text-gray-900">{companies.length}</span>
          <span>count</span>
        </TableFooterCell>
        <TableFooterCell width="w-56" className={addCalc}>+ Add calculation</TableFooterCell>
        <TableFooterCell width="w-72" className={addCalc}>+ Add calculation</TableFooterCell>
        <TableFooterCell width="w-80" className={addCalc}>+ Add calculation</TableFooterCell>
      </div>
    </div>
  )
}
