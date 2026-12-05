import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { getDealOptions } from '@/features/deals/services/dealsService'
import { getContactOptions } from '@/features/people/services/peopleService'
import { useCreateTask, useUpdateTask } from '@/features/tasks/hooks/useTasks'
import type { Task, TaskInput, TaskPriority, TaskStatus } from '@/features/tasks/services/tasksService'
import { ApiError } from '@/lib/api'

const PRIORITIES: { value: TaskPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

const STATUSES: { value: TaskStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
]

interface TaskFormValues {
  title: string
  description: string
  dueDate: string
  priority: TaskPriority
  status: TaskStatus
  contactId: string
  dealId: string
}

function dateInputValue(iso: string | null) {
  return iso ? iso.slice(0, 10) : ''
}

function toValues(task?: Task | null): TaskFormValues {
  return {
    title: task?.title ?? '',
    description: task?.description ?? '',
    dueDate: dateInputValue(task?.dueDate ?? null),
    priority: task?.priority ?? 'medium',
    status: task?.status ?? 'pending',
    contactId: task?.contactId ?? '',
    dealId: task?.dealId ?? '',
  }
}

interface TaskFormProps {
  task?: Task | null
  onClose: () => void
}

// Mount this only while the dialog is open: state initialises from the task on each mount.
export function TaskForm({ task, onClose }: TaskFormProps) {
  const contacts = useQuery({ queryKey: ['people', 'options'], queryFn: getContactOptions })
  const deals = useQuery({ queryKey: ['deals', 'options'], queryFn: getDealOptions })
  const create = useCreateTask()
  const update = useUpdateTask(task?.id ?? '')
  const mutation = task ? update : create

  const [values, setValues] = useState<TaskFormValues>(() => toValues(task))
  const set = (key: keyof TaskFormValues, value: string) => setValues((prev) => ({ ...prev, [key]: value }))

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!values.title.trim()) return
    const shared: Omit<TaskInput, 'status'> = {
      title: values.title.trim(),
      description: values.description.trim() || null,
      dueDate: values.dueDate || null,
      priority: values.priority,
      contactId: values.contactId || null,
      dealId: values.dealId || null,
    }
    if (task) update.mutate(shared, { onSuccess: onClose })
    else create.mutate({ ...shared, status: values.status }, { onSuccess: onClose })
  }

  const error = mutation.error instanceof ApiError ? mutation.error.message : mutation.error ? 'Could not save this task.' : null

  return (
    <Dialog
      open
      title={task ? 'Edit task' : 'New task'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="task-form" disabled={mutation.isPending || !values.title.trim()}>
            {mutation.isPending ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={onSubmit} className="flex flex-col gap-3">
        <Input label="Title" required maxLength={255} value={values.title} onChange={(e) => set('title', e.target.value)} />
        <div className="grid grid-cols-3 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="task-priority" className="text-xs font-medium text-[#0b1c30]">
              Priority
            </label>
            <select
              id="task-priority"
              value={values.priority}
              onChange={(e) => set('priority', e.target.value)}
              className="h-9 rounded-lg border border-[#c3c6d7]/60 bg-[#eff4ff]/40 px-3 text-xs text-[#0b1c30] outline-none focus:border-blue-600 focus:bg-white"
            >
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <Input label="Due date" type="date" value={values.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
          {!task && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="task-status" className="text-xs font-medium text-[#0b1c30]">
                Status
              </label>
              <select
                id="task-status"
                value={values.status}
                onChange={(e) => set('status', e.target.value)}
                className="h-9 rounded-lg border border-[#c3c6d7]/60 bg-[#eff4ff]/40 px-3 text-xs text-[#0b1c30] outline-none focus:border-blue-600 focus:bg-white"
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="task-contact" className="text-xs font-medium text-[#0b1c30]">
              Contact
            </label>
            <select
              id="task-contact"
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
          <div className="flex flex-col gap-1.5">
            <label htmlFor="task-deal" className="text-xs font-medium text-[#0b1c30]">
              Deal
            </label>
            <select
              id="task-deal"
              value={values.dealId}
              onChange={(e) => set('dealId', e.target.value)}
              className="h-9 rounded-lg border border-[#c3c6d7]/60 bg-[#eff4ff]/40 px-3 text-xs text-[#0b1c30] outline-none focus:border-blue-600 focus:bg-white"
            >
              <option value="">No deal</option>
              {deals.data?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="task-description" className="text-xs font-medium text-[#0b1c30]">
            Description
          </label>
          <textarea
            id="task-description"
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
