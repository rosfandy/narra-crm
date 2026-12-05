import { useState, type FormEvent } from 'react'
import { Note as NoteIcon, WarningCircle } from '@phosphor-icons/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { createNote, deleteNote, getContactOptions, getNotes } from '@/features/notes/services/notesService'

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

// Notes live on a contact, so pick a contact first, then read and add its notes.
export function NotesView() {
  const queryClient = useQueryClient()
  const [contactId, setContactId] = useState('')
  const [draft, setDraft] = useState('')

  const contacts = useQuery({ queryKey: ['contacts', 'options'], queryFn: getContactOptions })
  const notes = useQuery({
    queryKey: ['notes', contactId],
    queryFn: () => getNotes(contactId),
    enabled: Boolean(contactId),
  })

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['notes', contactId] })
    void queryClient.invalidateQueries({ queryKey: ['contacts'] })
    void queryClient.invalidateQueries({ queryKey: ['activities'] })
  }

  const add = useMutation({
    mutationFn: () => createNote(contactId, draft.trim()),
    onSuccess: () => {
      setDraft('')
      refresh()
    },
  })

  const remove = useMutation({
    mutationFn: (noteId: string) => deleteNote(contactId, noteId),
    onSuccess: refresh,
  })

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (draft.trim()) add.mutate()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto bg-white p-4">
      <label className="flex items-center gap-2 text-xs text-gray-500">
        Contact
        <select
          value={contactId}
          onChange={(e) => setContactId(e.target.value)}
          className="rounded border border-[#ebecef] bg-white px-2 py-1 text-[12.5px] text-gray-900"
        >
          <option value="">Choose a contact…</option>
          {contacts.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.fullName}
            </option>
          ))}
        </select>
      </label>

      {!contactId && <EmptyState icon={NoteIcon} title="No contact selected" description="Choose a contact to see and add its notes." />}

      {contactId && (
        <>
          <form onSubmit={onSubmit} className="flex flex-col gap-2">
            <textarea
              aria-label="New note"
              value={draft}
              maxLength={10000}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a note…"
              rows={3}
              className="rounded border border-[#ebecef] px-2 py-1.5 text-[12.5px] text-gray-900"
            />
            <div>
              <Button type="submit" variant="primary" disabled={add.isPending || !draft.trim()}>
                {add.isPending ? 'Saving…' : 'Add note'}
              </Button>
            </div>
          </form>

          {notes.isPending && <p className="text-xs text-gray-500">Loading notes…</p>}
          {notes.isError && (
            <p role="alert" className="flex items-center gap-2 text-xs text-rose-700">
              <WarningCircle size={14} aria-hidden="true" />
              Could not load notes.
            </p>
          )}
          {notes.data && notes.data.length === 0 && <p className="text-xs text-gray-500">No notes for this contact yet.</p>}
          {notes.data && notes.data.length > 0 && (
            <ul className="divide-y divide-[#ebecef] text-[12.5px]">
              {notes.data.map((n) => (
                <li key={n.id} className="flex flex-col gap-1 py-2.5">
                  <p className="whitespace-pre-wrap text-gray-900">{n.content}</p>
                  <div className="flex items-center justify-between text-[11px] text-gray-500">
                    <span className="font-mono">{formatWhen(n.createdAt)}</span>
                    <button
                      type="button"
                      onClick={() => remove.mutate(n.id)}
                      disabled={remove.isPending}
                      className="text-rose-600 hover:underline disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {(add.isError || remove.isError) && (
            <p role="alert" className="text-xs text-rose-700">
              Could not save. Try again.
            </p>
          )}
        </>
      )}
    </div>
  )
}
