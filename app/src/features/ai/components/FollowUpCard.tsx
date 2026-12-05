import { useState } from 'react'
import { CheckCircle, PaperPlaneTilt, WarningCircle } from '@phosphor-icons/react'
import { useMutation } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ApiError } from '@/lib/api'
import { generateFollowUp } from '@/features/ai/services/aiService'
import { createTask } from '@/features/tasks/services/tasksService'

function errorText(err: unknown) {
  if (err instanceof ApiError) {
    if (err.code === 'AI_NOT_CONFIGURED') return 'AI is not configured on the server.'
    if (err.status === 503) return 'The AI service is unavailable right now. Try again.'
  }
  return 'Could not draft a follow-up.'
}

// Drafts a follow-up message the user can edit. Nothing is sent until the user does it elsewhere
// (PRD 6.6: AI must not send messages automatically). The user can turn the draft into a task.
export function FollowUpCard({ contactId, hasNotes }: { contactId: string; hasNotes: boolean }) {
  const [message, setMessage] = useState('')
  const [angle, setAngle] = useState('')
  const [nextAction, setNextAction] = useState('')
  const [taskCreated, setTaskCreated] = useState(false)

  const generate = useMutation({
    mutationFn: () => generateFollowUp(contactId),
    onSuccess: (draft) => {
      setMessage(draft.message)
      setAngle(draft.angle)
      setNextAction(draft.nextAction)
      setTaskCreated(false)
    },
  })

  const saveTask = useMutation({
    mutationFn: () => createTask({ title: nextAction || 'Follow up', description: message, contactId, priority: 'medium' }),
    onSuccess: () => setTaskCreated(true),
  })

  return (
    <Card
      title="Follow-up"
      action={
        <Button
          variant="outline"
          icon={<PaperPlaneTilt size={12} aria-hidden="true" />}
          onClick={() => generate.mutate()}
          disabled={generate.isPending || !hasNotes}
        >
          {generate.isPending ? 'Drafting…' : 'Draft follow-up'}
        </Button>
      }
    >
      {!hasNotes && <p className="text-xs text-gray-500">Add a note first. The draft is based on this contact's records.</p>}

      {generate.isError && (
        <p role="alert" className="mb-2 flex items-center gap-1.5 text-xs text-rose-700">
          <WarningCircle size={14} aria-hidden="true" />
          {errorText(generate.error)}
        </p>
      )}

      {!message && !generate.isPending && hasNotes && (
        <p className="text-xs text-gray-500">Generate a draft to review and edit before sending.</p>
      )}

      {message && (
        <div className="flex flex-col gap-2.5 text-xs">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Angle</span>
            <p className="mt-0.5 text-gray-700">{angle}</p>
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Message</span>
            <textarea
              aria-label="Follow-up message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              className="rounded-lg border border-[#c3c6d7]/60 px-3 py-2 text-xs text-[#0b1c30] outline-none focus:border-blue-600"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Next action</span>
            <input
              aria-label="Next action"
              value={nextAction}
              onChange={(e) => setNextAction(e.target.value)}
              className="rounded-lg border border-[#c3c6d7]/60 px-3 py-2 text-xs text-[#0b1c30] outline-none focus:border-blue-600"
            />
          </label>

          <div className="flex items-center gap-2">
            <Button variant="primary" onClick={() => saveTask.mutate()} disabled={saveTask.isPending || !nextAction.trim()}>
              {saveTask.isPending ? 'Saving…' : 'Create task'}
            </Button>
            {taskCreated && (
              <span role="status" className="flex items-center gap-1 text-emerald-600">
                <CheckCircle size={14} aria-hidden="true" />
                Task created
              </span>
            )}
          </div>
          {saveTask.isError && (
            <p role="alert" className="text-rose-700">
              Could not create the task.
            </p>
          )}
        </div>
      )}
    </Card>
  )
}
