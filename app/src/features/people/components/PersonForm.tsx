import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { getCompanyOptions } from '@/features/companies/services/companiesService'
import { useCreatePerson, useUpdatePerson } from '@/features/people/hooks/usePeople'
import type { ApiContact, ContactInput, ContactStatus } from '@/features/people/services/peopleService'
import { ApiError } from '@/lib/api'

const STATUS_OPTIONS: { value: ContactStatus; label: string }[] = [
  { value: 'lead', label: 'Lead' },
  { value: 'prospect', label: 'Prospect' },
  { value: 'customer', label: 'Customer' },
  { value: 'inactive', label: 'Inactive' },
]

function toValues(contact?: ApiContact | null): ContactInput {
  return {
    fullName: contact?.fullName ?? '',
    email: contact?.email ?? '',
    phone: contact?.phone ?? '',
    jobTitle: contact?.jobTitle ?? '',
    leadSource: contact?.leadSource ?? '',
    status: contact?.status ?? 'lead',
    companyId: contact?.companyId ?? '',
  }
}

interface PersonFormProps {
  contact?: ApiContact | null
  onClose: () => void
}

// Mount this only while the dialog is open: state initialises from the contact on each mount.
export function PersonForm({ contact, onClose }: PersonFormProps) {
  const companies = useQuery({ queryKey: ['companies', 'options'], queryFn: getCompanyOptions })
  const create = useCreatePerson()
  const update = useUpdatePerson(contact?.id ?? '')
  const mutation = contact ? update : create

  const [values, setValues] = useState<ContactInput>(() => toValues(contact))
  const set = (key: keyof ContactInput, value: string) => setValues((prev) => ({ ...prev, [key]: value }))

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!values.fullName.trim()) return
    const payload: ContactInput = {
      fullName: values.fullName.trim(),
      email: values.email?.trim() || null,
      phone: values.phone?.trim() || null,
      jobTitle: values.jobTitle?.trim() || null,
      leadSource: values.leadSource?.trim() || null,
      status: values.status ?? 'lead',
      companyId: values.companyId || null,
    }
    mutation.mutate(payload, { onSuccess: onClose })
  }

  const error = mutation.error instanceof ApiError ? mutation.error.message : mutation.error ? 'Could not save this contact.' : null

  return (
    <Dialog
      open
      title={contact ? 'Edit contact' : 'New contact'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="person-form" disabled={mutation.isPending || !values.fullName.trim()}>
            {mutation.isPending ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      <form id="person-form" onSubmit={onSubmit} className="flex flex-col gap-3">
        <Input
          label="Full name"
          required
          maxLength={255}
          value={values.fullName}
          onChange={(e) => set('fullName', e.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Email" type="email" maxLength={255} value={values.email ?? ''} onChange={(e) => set('email', e.target.value)} />
          <Input label="Phone" maxLength={64} value={values.phone ?? ''} onChange={(e) => set('phone', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Job title" maxLength={255} value={values.jobTitle ?? ''} onChange={(e) => set('jobTitle', e.target.value)} />
          <Input label="Lead source" maxLength={255} value={values.leadSource ?? ''} onChange={(e) => set('leadSource', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="contact-status" className="text-xs font-medium text-[#0b1c30]">
              Status
            </label>
            <select
              id="contact-status"
              value={values.status ?? 'lead'}
              onChange={(e) => set('status', e.target.value)}
              className="h-9 rounded-lg border border-[#c3c6d7]/60 bg-[#eff4ff]/40 px-3 text-xs text-[#0b1c30] outline-none focus:border-blue-600 focus:bg-white"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="contact-company" className="text-xs font-medium text-[#0b1c30]">
              Company
            </label>
            <select
              id="contact-company"
              value={values.companyId ?? ''}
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
