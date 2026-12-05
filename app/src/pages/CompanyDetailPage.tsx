import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Buildings, Clock, GlobeHemisphereWest, Phone, TextAlignLeft, WarningCircle } from '@phosphor-icons/react'
import { AppShell } from '@/components/layout/AppShell'
import { DetailHeader } from '@/components/layout/DetailHeader'
import { TwoColumnLayout } from '@/components/layout/TwoColumnLayout'
import { AttributeRow } from '@/components/fragments/AttributeRow'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { CompanyForm } from '@/features/companies/components/CompanyForm'
import {
  useCompany,
  useCompanyActivities,
  useCompanyContacts,
  useCompanyDeals,
  useDeleteCompany,
} from '@/features/companies/hooks/useCompanies'
import { ApiError } from '@/lib/api'

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function formatMoney(value: string, currency: string) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(value))
}

export function CompanyDetailPage() {
  const { companyId = '' } = useParams()
  const navigate = useNavigate()
  const { data: company, isPending, error } = useCompany(companyId)
  const contacts = useCompanyContacts(companyId)
  const deals = useCompanyDeals(companyId)
  const activities = useCompanyActivities(companyId)
  const remove = useDeleteCompany()

  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)

  if (isPending) {
    return (
      <AppShell>
        <div className="p-6 text-xs text-gray-500">Loading company…</div>
      </AppShell>
    )
  }
  if (error || !company) {
    return (
      <AppShell>
        <p role="alert" className="m-6 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <WarningCircle size={14} aria-hidden="true" />
          {error ? 'Could not load this company.' : 'Company not found.'}
        </p>
      </AppShell>
    )
  }

  const deleteError = remove.error instanceof ApiError ? remove.error.message : remove.error ? 'Could not delete this company.' : null

  return (
    <AppShell>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-[#f8f9fb]">
        <DetailHeader
          breadcrumb={
            <nav aria-label="Breadcrumbs" className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
              <span className="flex items-center gap-1">
                <Buildings size={14} />
                <span>Companies</span>
              </span>
              <span className="text-gray-300">/</span>
              <span className="max-w-sm truncate font-semibold text-gray-900">{company.name}</span>
            </nav>
          }
          actions={
            <>
              <Button variant="outline" onClick={() => setEditing(true)}>
                Edit company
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
              {company.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-lg font-bold tracking-tight text-gray-900">{company.name}</h1>
              {company.industry && <p className="mt-0.5 text-xs text-gray-500">{company.industry}</p>}
            </div>
          </div>
        </section>

        <div className="px-6 py-5">
          <TwoColumnLayout
            main={
              <div className="flex flex-col gap-5">
                <Card title="Description">
                  {company.description ? (
                    <p className="whitespace-pre-wrap text-xs text-gray-700">{company.description}</p>
                  ) : (
                    <p className="text-xs text-gray-500">No description yet.</p>
                  )}
                </Card>

                <Card title="Contacts">
                  {contacts.isPending && <p className="text-xs text-gray-500">Loading contacts…</p>}
                  {contacts.isError && <p role="alert" className="text-xs text-rose-700">Could not load contacts.</p>}
                  {contacts.data && contacts.data.length === 0 && <p className="text-xs text-gray-500">No contacts yet.</p>}
                  {contacts.data && contacts.data.length > 0 && (
                    <ul className="divide-y divide-[#ebecef] text-xs">
                      {contacts.data.map((c) => (
                        <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/contacts/${c.id}`)}
                            className="min-w-0 cursor-pointer truncate text-left text-blue-600 hover:underline"
                          >
                            {c.fullName}
                          </button>
                          <span className="shrink-0 text-[11px] text-gray-500">{c.jobTitle ?? c.email ?? ''}</span>
                        </li>
                      ))}
                    </ul>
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
              </div>
            }
            aside={
              <>
                <Card title="Attributes">
                  <div className="space-y-2.5 text-xs">
                    {company.website && (
                      <AttributeRow label="Website" icon={GlobeHemisphereWest}>
                        <span className="truncate font-mono text-[11.5px]">{company.website}</span>
                      </AttributeRow>
                    )}
                    {company.industry && <AttributeRow label="Industry">{company.industry}</AttributeRow>}
                    {company.phone && (
                      <AttributeRow label="Phone" icon={Phone}>
                        <span className="font-mono text-[11.5px]">{company.phone}</span>
                      </AttributeRow>
                    )}
                    {company.address && (
                      <AttributeRow label="Address" icon={TextAlignLeft}>
                        <span className="whitespace-pre-wrap">{company.address}</span>
                      </AttributeRow>
                    )}
                    <AttributeRow label="Created" icon={Clock}>
                      {new Date(company.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                    </AttributeRow>
                  </div>
                </Card>

                <Card title="Deals">
                  {deals.isPending && <p className="text-xs text-gray-500">Loading deals…</p>}
                  {deals.isError && <p role="alert" className="text-xs text-rose-700">Could not load deals.</p>}
                  {deals.data && deals.data.length === 0 && <p className="text-xs text-gray-500">No deals yet.</p>}
                  {deals.data && deals.data.length > 0 && (
                    <ul className="divide-y divide-[#ebecef] text-xs">
                      {deals.data.map((d) => (
                        <li key={d.id} className="flex items-center justify-between gap-2 py-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/deals/${d.id}`)}
                            className="min-w-0 cursor-pointer truncate text-left text-blue-600 hover:underline"
                          >
                            {d.name}
                          </button>
                          <span className="shrink-0 font-mono text-[11px] text-gray-600">{formatMoney(d.value, d.currency)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </>
            }
          />
        </div>
      </div>

      {editing && <CompanyForm company={company} onClose={() => setEditing(false)} />}

      <ConfirmDialog
        open={confirming}
        title="Delete company"
        description="This removes the company. Its contacts and deals are kept, but they will no longer be linked to this company."
        confirmLabel="Delete company"
        pending={remove.isPending}
        error={deleteError}
        onConfirm={() => remove.mutate(companyId, { onSuccess: () => navigate('/companies') })}
        onClose={() => setConfirming(false)}
      />
    </AppShell>
  )
}
