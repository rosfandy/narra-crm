import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Buildings, Briefcase, Clock, EnvelopeSimple, Note as NoteIcon, Phone, UserCircle, WarningCircle } from '@phosphor-icons/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AppShell } from '@/components/layout/AppShell'
import { DetailHeader } from '@/components/layout/DetailHeader'
import { TwoColumnLayout } from '@/components/layout/TwoColumnLayout'
import { AttributeRow } from '@/components/fragments/AttributeRow'
import { RecordChip } from '@/components/fragments/RecordChip'
import { StatusPill } from '@/components/fragments/StatusPill'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PersonForm } from '@/features/people/components/PersonForm'
import { AnalysisCard } from '@/features/ai/components/AnalysisCard'
import { FollowUpCard } from '@/features/ai/components/FollowUpCard'
import { MemoryCard } from '@/features/memory/components/MemoryCard'
import { useContactActivities, useContactDeals, useContactTasks } from '@/features/people/hooks/useContactDetail'
import { useDeletePerson, usePerson } from '@/features/people/hooks/usePeople'
import { createNote, deleteNote, getNotes } from '@/features/notes/services/notesService'
import { getMemoryHistory, retainNote } from '@/features/memory/services/memoryService'
import { ApiError } from '@/lib/api'

function formatDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Never'
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function formatMoney(value: string, currency: string) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(value))
}

export function ContactDetailPage() {
  const { contactId = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: contact, isPending, error } = usePerson(contactId)
  const deals = useContactDeals(contactId)
  const tasks = useContactTasks(contactId)
  const activities = useContactActivities(contactId)
  const remove = useDeletePerson()

  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [draft, setDraft] = useState('')

  const notes = useQuery({
    queryKey: ['notes', contactId],
    queryFn: () => getNotes(contactId),
    enabled: Boolean(contactId),
  })

  const memoryHistory = useQuery({
    queryKey: ['memory', 'history', contactId],
    queryFn: () => getMemoryHistory(contactId),
    enabled: Boolean(contactId),
  })

  const retain = useMutation({
    mutationFn: (noteId: string) => retainNote(contactId, noteId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['memory', 'history', contactId] }),
  })

  const retainedNoteIds = new Set(
    (memoryHistory.data ?? []).filter((r) => r.status === 'retained').map((r) => r.sourceNoteId).filter((id): id is string => Boolean(id)),
  )

  const refreshNotes = () => {
    void queryClient.invalidateQueries({ queryKey: ['notes', contactId] })
    void queryClient.invalidateQueries({ queryKey: ['people'] })
    void queryClient.invalidateQueries({ queryKey: ['activities'] })
  }

  const addNote = useMutation({
    mutationFn: () => createNote(contactId, draft.trim()),
    onSuccess: () => {
      setDraft('')
      refreshNotes()
    },
  })

  const removeNote = useMutation({
    mutationFn: (noteId: string) => deleteNote(contactId, noteId),
    onSuccess: refreshNotes,
  })

  const onAddNote = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (draft.trim()) addNote.mutate()
  }

  if (isPending) {
    return (
      <AppShell>
        <div className="p-6 text-xs text-gray-500">Loading contact…</div>
      </AppShell>
    )
  }
  if (error || !contact) {
    return (
      <AppShell>
        <p role="alert" className="m-6 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <WarningCircle size={14} aria-hidden="true" />
          {error ? 'Could not load this contact.' : 'Contact not found.'}
        </p>
      </AppShell>
    )
  }

  const deleteError = remove.error instanceof ApiError ? remove.error.message : remove.error ? 'Could not delete this contact.' : null

  return (
    <AppShell>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-[#f8f9fb]">
        <DetailHeader
          breadcrumb={
            <nav aria-label="Breadcrumbs" className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
              <span className="flex items-center gap-1">
                <UserCircle size={14} />
                <span>Contacts</span>
              </span>
              <span className="text-gray-300">/</span>
              <span className="max-w-sm truncate font-semibold text-gray-900">{contact.fullName}</span>
            </nav>
          }
          status={<StatusPill tone={contact.status === 'customer' ? 'emerald' : contact.status === 'inactive' ? 'amber' : contact.status === 'prospect' ? 'blue' : 'gray'}>{contact.status}</StatusPill>}
          actions={
            <>
              <Button variant="outline" onClick={() => setEditing(true)}>
                Edit contact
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
              {contact.fullName.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-lg font-bold tracking-tight text-gray-900">{contact.fullName}</h1>
              <p className="mt-0.5 text-xs text-gray-500">
                {contact.jobTitle ?? 'No job title'}
                {contact.company && <span className="text-gray-300"> · </span>}
                {contact.company && <span className="font-medium text-blue-600">{contact.company.name}</span>}
              </p>
            </div>
          </div>
        </section>

        <div className="px-6 py-5">
          <TwoColumnLayout
            main={
              <div className="flex flex-col gap-5">
                <AnalysisCard contactId={contactId} hasNotes={Boolean(notes.data?.length)} />
                <FollowUpCard contactId={contactId} hasNotes={Boolean(notes.data?.length)} />
                <MemoryCard contactId={contactId} />
                <Card title="Notes">
                  <form onSubmit={onAddNote} className="mb-3 flex flex-col gap-2">
                    <textarea
                      aria-label="New note"
                      value={draft}
                      maxLength={10000}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Write a note…"
                      rows={3}
                      className="rounded-lg border border-[#c3c6d7]/60 px-3 py-2 text-xs text-[#0b1c30] outline-none focus:border-blue-600"
                    />
                    <div>
                      <Button type="submit" variant="primary" disabled={addNote.isPending || !draft.trim()}>
                        {addNote.isPending ? 'Saving…' : 'Add note'}
                      </Button>
                    </div>
                  </form>

                  {notes.isPending && <p className="text-xs text-gray-500">Loading notes…</p>}
                  {notes.isError && <p role="alert" className="text-xs text-rose-700">Could not load notes.</p>}
                  {notes.data && notes.data.length === 0 && <p className="text-xs text-gray-500">No notes yet.</p>}
                  {notes.data && notes.data.length > 0 && (
                    <ul className="divide-y divide-[#ebecef] text-xs">
                      {notes.data.map((n) => (
                        <li key={n.id} className="flex flex-col gap-1 py-2">
                          <p className="whitespace-pre-wrap text-gray-900">{n.content}</p>
                          <div className="flex items-center justify-between text-[11px] text-gray-500">
                            <span className="font-mono">{formatWhen(n.createdAt)}</span>
                            <span className="flex items-center gap-3">
                              {retainedNoteIds.has(n.id) ? (
                                <span className="text-emerald-600">In memory</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => retain.mutate(n.id)}
                                  disabled={retain.isPending}
                                  className="cursor-pointer text-blue-600 hover:underline disabled:opacity-50"
                                >
                                  Retain to memory
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => removeNote.mutate(n.id)}
                                disabled={removeNote.isPending}
                                className="cursor-pointer text-rose-600 hover:underline disabled:opacity-50"
                              >
                                Delete
                              </button>
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  {(addNote.isError || removeNote.isError) && (
                    <p role="alert" className="mt-2 text-xs text-rose-700">
                      Could not save the note.
                    </p>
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
                    {contact.email && (
                      <AttributeRow label="Email" icon={EnvelopeSimple}>
                        <span className="truncate font-mono text-[11.5px]">{contact.email}</span>
                      </AttributeRow>
                    )}
                    {contact.phone && (
                      <AttributeRow label="Phone" icon={Phone}>
                        <span className="font-mono text-[11.5px]">{contact.phone}</span>
                      </AttributeRow>
                    )}
                    {contact.jobTitle && (
                      <AttributeRow label="Job title" icon={Briefcase}>
                        {contact.jobTitle}
                      </AttributeRow>
                    )}
                    {contact.leadSource && <AttributeRow label="Lead source">{contact.leadSource}</AttributeRow>}
                    {contact.company && (
                      <AttributeRow label="Company" icon={Buildings}>
                        <RecordChip label={contact.company.name} />
                      </AttributeRow>
                    )}
                    <AttributeRow label="Last interaction" icon={Clock}>
                      {formatDate(contact.lastInteractionAt)}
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

                {notes.data && notes.data.length === 0 && !notes.isPending && (
                  <p className="flex items-center gap-1.5 px-1 text-[11px] text-gray-400">
                    <NoteIcon size={12} aria-hidden="true" />
                    Notes are saved against this contact.
                  </p>
                )}
              </>
            }
          />
        </div>
      </div>

      {editing && <PersonForm contact={contact} onClose={() => setEditing(false)} />}

      <ConfirmDialog
        open={confirming}
        title="Delete contact"
        description="This removes the contact and its notes. Its deals and tasks are kept but will no longer be linked to it."
        confirmLabel="Delete contact"
        pending={remove.isPending}
        error={deleteError}
        onConfirm={() => remove.mutate(contactId, { onSuccess: () => navigate('/contacts') })}
        onClose={() => setConfirming(false)}
      />
    </AppShell>
  )
}
