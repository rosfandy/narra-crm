import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { useCreateCompany, useUpdateCompany } from '@/features/companies/hooks/useCompanies'
import type { ApiCompany, CompanyInput } from '@/features/companies/services/companiesService'
import { ApiError } from '@/lib/api'

function toValues(company?: ApiCompany | null): CompanyInput {
  return {
    name: company?.name ?? '',
    website: company?.website ?? '',
    industry: company?.industry ?? '',
    description: company?.description ?? '',
    phone: company?.phone ?? '',
    address: company?.address ?? '',
  }
}

interface CompanyFormProps {
  company?: ApiCompany | null
  onClose: () => void
}

// Mount this only while the dialog is open: state initialises from the company on each mount.
export function CompanyForm({ company, onClose }: CompanyFormProps) {
  const create = useCreateCompany()
  const update = useUpdateCompany(company?.id ?? '')
  const mutation = company ? update : create

  const [values, setValues] = useState<CompanyInput>(() => toValues(company))
  const set = (key: keyof CompanyInput, value: string) => setValues((prev) => ({ ...prev, [key]: value }))

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!values.name.trim()) return
    const payload: CompanyInput = {
      name: values.name.trim(),
      website: values.website?.trim() || null,
      industry: values.industry?.trim() || null,
      description: values.description?.trim() || null,
      phone: values.phone?.trim() || null,
      address: values.address?.trim() || null,
    }
    mutation.mutate(payload, { onSuccess: onClose })
  }

  const error = mutation.error instanceof ApiError ? mutation.error.message : mutation.error ? 'Could not save this company.' : null

  return (
    <Dialog
      open
      title={company ? 'Edit company' : 'New company'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="company-form" disabled={mutation.isPending || !values.name.trim()}>
            {mutation.isPending ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      <form id="company-form" onSubmit={onSubmit} className="flex flex-col gap-3">
        <Input label="Name" required maxLength={255} value={values.name} onChange={(e) => set('name', e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Website" maxLength={255} value={values.website ?? ''} onChange={(e) => set('website', e.target.value)} />
          <Input label="Industry" maxLength={255} value={values.industry ?? ''} onChange={(e) => set('industry', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Phone" maxLength={64} value={values.phone ?? ''} onChange={(e) => set('phone', e.target.value)} />
          <Input label="Address" maxLength={2000} value={values.address ?? ''} onChange={(e) => set('address', e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="company-description" className="text-xs font-medium text-[#0b1c30]">
            Description
          </label>
          <textarea
            id="company-description"
            rows={3}
            maxLength={10000}
            value={values.description ?? ''}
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
