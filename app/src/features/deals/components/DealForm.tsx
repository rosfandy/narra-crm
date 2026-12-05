import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { getCompanyOptions } from '@/features/companies/services/companiesService'
import { useCreateDeal, useUpdateDeal } from '@/features/deals/hooks/useDeal'
import { useStages } from '@/features/deals/hooks/useDeals'
import type { Deal } from '@/features/deals/services/dealsService'
import { getContactOptions } from '@/features/people/services/peopleService'
import { ApiError } from '@/lib/api'

interface DealFormValues {
  name: string
  description: string
  value: string
  currency: string
  expectedCloseDate: string
  pipelineStageId: string
  contactId: string
  companyId: string
}

// <input type="date"> needs yyyy-mm-dd; the API returns an ISO timestamp.
function dateInputValue(iso: string | null) {
  return iso ? iso.slice(0, 10) : ''
}

function toValues(deal?: Deal | null, defaultStageId = ''): DealFormValues {
  return {
    name: deal?.title ?? '',
    description: deal?.description ?? '',
    value: deal ? String(deal.value) : '',
    currency: deal?.currency ?? 'IDR',
    expectedCloseDate: dateInputValue(deal?.closeDate ?? null),
    pipelineStageId: deal?.pipelineStageId ?? defaultStageId,
    contactId: deal?.contactId ?? '',
    companyId: deal?.companyId ?? '',
  }
}

interface DealFormProps {
  deal?: Deal | null
  onClose: () => void
}

// Mount this only while the dialog is open: state initialises from the deal on each mount.
export function DealForm({ deal, onClose }: DealFormProps) {
  const stages = useStages()
  const contacts = useQuery({ queryKey: ['people', 'options'], queryFn: getContactOptions })
  const companies = useQuery({ queryKey: ['companies', 'options'], queryFn: getCompanyOptions })
  const create = useCreateDeal()
  const update = useUpdateDeal(deal?.id ?? '')
  const mutation = deal ? update : create

  const firstOpenStage = [...(stages.data ?? [])].sort((a, b) => a.position - b.position).find((s) => !s.isWon && !s.isLost)
  const [values, setValues] = useState<DealFormValues>(() => toValues(deal, firstOpenStage?.id ?? ''))
  const set = (key: keyof DealFormValues, value: string) => setValues((prev) => ({ ...prev, [key]: value }))

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!values.name.trim()) return
    if (!deal && !values.pipelineStageId) return

    const shared = {
      name: values.name.trim(),
      description: values.description.trim() || null,
      value: values.value === '' ? 0 : Number(values.value),
      currency: values.currency.trim().toUpperCase() || 'IDR',
      expectedCloseDate: values.expectedCloseDate || null,
      contactId: values.contactId || null,
      companyId: values.companyId || null,
    }

    if (deal) {
      update.mutate(shared, { onSuccess: onClose })
    } else {
      create.mutate({ ...shared, pipelineStageId: values.pipelineStageId }, { onSuccess: onClose })
    }
  }

  const error = mutation.error instanceof ApiError ? mutation.error.message : mutation.error ? 'Could not save this deal.' : null
  const canSubmit = Boolean(values.name.trim()) && (Boolean(deal) || Boolean(values.pipelineStageId))

  return (
    <Dialog
      open
      title={deal ? 'Edit deal' : 'New deal'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="deal-form" disabled={mutation.isPending || !canSubmit}>
            {mutation.isPending ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      <form id="deal-form" onSubmit={onSubmit} className="flex flex-col gap-3">
        <Input label="Deal name" required maxLength={255} value={values.name} onChange={(e) => set('name', e.target.value)} />
        <div className="grid grid-cols-3 gap-3">
          <Input
            label="Value"
            type="number"
            min={0}
            step="0.01"
            value={values.value}
            onChange={(e) => set('value', e.target.value)}
          />
          <Input
            label="Currency"
            maxLength={3}
            value={values.currency}
            onChange={(e) => set('currency', e.target.value.toUpperCase())}
          />
          <Input
            label="Close date"
            type="date"
            value={values.expectedCloseDate}
            onChange={(e) => set('expectedCloseDate', e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {!deal && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="deal-stage" className="text-xs font-medium text-[#0b1c30]">
                Stage
              </label>
              <select
                id="deal-stage"
                value={values.pipelineStageId}
                onChange={(e) => set('pipelineStageId', e.target.value)}
                className="h-9 rounded-lg border border-[#c3c6d7]/60 bg-[#eff4ff]/40 px-3 text-xs text-[#0b1c30] outline-none focus:border-blue-600 focus:bg-white"
              >
                {(stages.data ?? [])
                  .slice()
                  .sort((a, b) => a.position - b.position)
                  .filter((s) => !s.isWon && !s.isLost)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="deal-contact" className="text-xs font-medium text-[#0b1c30]">
              Contact
            </label>
            <select
              id="deal-contact"
              value={values.contactId}
              onChange={(e) => set('contactId', e.target.value)}
              className="h-9 rounded-lg border border-[#c3c6d7]/60 bg-[#eff4ff]/40 px-3 text-xs text-[#0b1c30] outline-none focus:border-blue-600 focus:bg-white"
            >
              <option value="">No contact</option>
              {contacts.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="deal-company" className="text-xs font-medium text-[#0b1c30]">
            Company
          </label>
          <select
            id="deal-company"
            value={values.companyId}
            onChange={(e) => set('companyId', e.target.value)}
            className="h-9 rounded-lg border border-[#c3c6d7]/60 bg-[#eff4ff]/40 px-3 text-xs text-[#0b1c30] outline-none focus:border-blue-600 focus:bg-white"
          >
            <option value="">No company</option>
            {companies.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="deal-description" className="text-xs font-medium text-[#0b1c30]">
            Description
          </label>
          <textarea
            id="deal-description"
            rows={3}
            maxLength={10000}
            value={values.description}
            onChange={(e) => set('description', e.target.value)}
            className="rounded-lg border border-[#c3c6d7]/60 bg-[#eff4ff]/40 px-3 py-2 text-xs text-[#0b1c30] outline-none focus:border-blue-600 focus:bg-white"
          />
        </div>
        {error && (
          <p role="alert" className="text-xs text-rose-700">
            {error}
          </p>
        )}
      </form>
    </Dialog>
  )
}
