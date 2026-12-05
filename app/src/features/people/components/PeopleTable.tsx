import { Buildings, Briefcase, EnvelopeSimple, Lightning, User } from '@phosphor-icons/react'
import { Checkbox } from '@/components/ui/Checkbox'
import { Badge } from '@/components/ui/Badge'
import { TableHeaderCell } from '@/components/fragments/TableHeaderCell'
import { StatusPill } from '@/components/fragments/StatusPill'
import { RecordChip } from '@/components/fragments/RecordChip'
import type { Person } from '@/features/people/services/peopleService'
import { clsx } from 'clsx'

interface PeopleTableProps {
  people: Person[]
  selectedId?: string
  onSelect: (id: string) => void
}

export function PeopleTable({ people, selectedId, onSelect }: PeopleTableProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-auto bg-white">
        <table className="w-full table-fixed border-collapse text-left">
          <colgroup>
            <col style={{ width: 38 }} />
            <col style={{ width: 240 }} />
            <col style={{ width: 220 }} />
            <col style={{ width: 240 }} />
            <col style={{ width: 200 }} />
            <col style={{ width: 150 }} />
          </colgroup>
          <thead className="sticky top-0 z-10 bg-[#f9fafb] text-[12px] font-medium text-gray-600 select-none">
            <tr className="h-[34px]">
              <th className="crm-header-cell bg-[#f9fafb] px-2 text-center">
                <Checkbox label="Select all" />
              </th>
              <TableHeaderCell width="" label="Name" icon={<User size={12} className="text-gray-400" />} />
              <TableHeaderCell width="" label="Company" icon={<Buildings size={12} className="text-gray-400" />} />
              <TableHeaderCell width="" label="Email" icon={<EnvelopeSimple size={12} className="text-gray-400" />} />
              <TableHeaderCell width="" label="Job title" icon={<Briefcase size={12} className="text-gray-400" />} />
              <TableHeaderCell width="" label="Status" icon={<Lightning size={12} weight="fill" className="text-amber-500" />} />
            </tr>
          </thead>
          <tbody className="text-[12.5px] text-[#222]">
            {people.map((person) => {
              const selected = person.id === selectedId
              return (
                <tr
                  key={person.id}
                  onClick={() => onSelect(person.id)}
                  className={clsx(
                    'group h-[38px] cursor-pointer border-b border-[#ebecef] transition-colors hover:bg-[#f8fafc]',
                    selected && 'bg-blue-50/80 hover:bg-blue-50',
                  )}
                >
                  <td className="crm-cell px-2 text-center" onClick={(e) => e.stopPropagation()}>
                    <Checkbox label={`Select ${person.name}`} />
                  </td>
                  <td className="crm-cell px-2.5">
                    <div className="flex items-center gap-2">
                      <div className={clsx('flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold', person.avatarClass)}>
                        {person.initials}
                      </div>
                      <span className={clsx('truncate font-medium', selected ? 'text-blue-600' : 'text-gray-900')}>{person.name}</span>
                    </div>
                  </td>
                  <td className="crm-cell px-2.5">
                    {person.company ? <RecordChip label={person.company} /> : <span className="text-gray-300">-</span>}
                  </td>
                  <td className="crm-cell truncate px-2.5 font-mono text-[11.5px] text-blue-600">{person.email}</td>
                  <td className="crm-cell truncate px-2.5 text-gray-600">{person.jobTitle}</td>
                  <td className="crm-cell px-2.5">
                    <StatusPill tone={person.status.tone}>{person.status.label}</StatusPill>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="flex h-8 shrink-0 items-center border-t border-[#ebecef] bg-[#fbfbfb] px-3 text-[11px] text-gray-500">
        <Badge tone="gray">{people.length} count</Badge>
      </div>
    </div>
  )
}
