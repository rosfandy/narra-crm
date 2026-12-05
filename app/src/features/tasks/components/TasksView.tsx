import { useState } from 'react'
import { CheckSquare, PencilSimple, Plus, Trash, WarningCircle } from '@phosphor-icons/react'
import { EmptyState } from '@/components/ui/EmptyState'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { TaskForm } from '@/features/tasks/components/TaskForm'
import { useDeleteTask, useTasks, useToggleTask } from '@/features/tasks/hooks/useTasks'
import type { Task, TaskPriority, TaskStatus } from '@/features/tasks/services/tasksService'
import { ApiError } from '@/lib/api'
import { clsx } from 'clsx'

const STATUS_LABEL: Record<TaskStatus, string> = { pending: 'Pending', in_progress: 'In progress', completed: 'Completed' }
const PRIORITY_LABEL: Record<TaskPriority, string> = { low: 'Low', medium: 'Medium', high: 'High' }

function isOverdue(task: Task) {
  return task.status !== 'completed' && task.dueDate !== null && new Date(task.dueDate) < new Date()
}

function formatDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'No due date'
}

export function TasksView() {
  const [status, setStatus] = useState<TaskStatus | ''>('')
  const [priority, setPriority] = useState<TaskPriority | ''>('')
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)
  const [deleting, setDeleting] = useState<Task | null>(null)
  const tasks = useTasks({ status: status || undefined, priority: priority || undefined })
  const toggle = useToggleTask()
  const remove = useDeleteTask()

  const deleteError = remove.error instanceof ApiError ? remove.error.message : remove.error ? 'Could not delete this task.' : null

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-[#ebecef] px-4 py-2 text-xs">
        <label className="flex items-center gap-1.5 text-gray-500">
          Status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus | '')}
            className="rounded border border-[#ebecef] bg-white px-1.5 py-0.5 text-gray-900"
          >
            <option value="">All</option>
            {(Object.keys(STATUS_LABEL) as TaskStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-gray-500">
          Priority
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority | '')}
            className="rounded border border-[#ebecef] bg-white px-1.5 py-0.5 text-gray-900"
          >
            <option value="">All</option>
            {(Object.keys(PRIORITY_LABEL) as TaskPriority[]).map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABEL[p]}
              </option>
            ))}
          </select>
        </label>
        <div className="ml-auto">
          <Button variant="outline" icon={<Plus size={12} />} onClick={() => setCreating(true)}>
            New task
          </Button>
        </div>
      </div>

      {tasks.isPending && <p className="p-4 text-xs text-gray-500">Loading tasks…</p>}
      {tasks.isError && (
        <p role="alert" className="m-4 flex items-center gap-2 text-xs text-rose-700">
          <WarningCircle size={14} aria-hidden="true" />
          Could not load tasks.
        </p>
      )}
      {tasks.data && tasks.data.length === 0 && (
        <EmptyState icon={CheckSquare} title="No tasks" description="Tasks you create will show up here." />
      )}
      {tasks.data && tasks.data.length > 0 && (
        <ul className="flex-1 divide-y divide-[#ebecef] overflow-auto bg-white text-[12.5px]">
          {tasks.data.map((task) => {
            const done = task.status === 'completed'
            const overdue = isOverdue(task)
            return (
              <li key={task.id} className="group flex items-center gap-3 px-4 py-2">
                <input
                  type="checkbox"
                  aria-label={`Mark "${task.title}" as ${done ? 'pending' : 'completed'}`}
                  checked={done}
                  disabled={toggle.isPending}
                  onChange={() => toggle.mutate(task)}
                  className="h-3.5 w-3.5 cursor-pointer"
                />
                <span className={clsx('min-w-0 flex-1 truncate', done ? 'text-gray-400 line-through' : 'text-gray-900')}>
                  {task.title}
                </span>
                <span className="text-gray-500">{PRIORITY_LABEL[task.priority]}</span>
                <span className={clsx('w-36 text-right', overdue ? 'font-medium text-rose-600' : 'text-gray-500')}>
                  {overdue ? 'Overdue · ' : ''}
                  {formatDate(task.dueDate)}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Edit "${task.title}"`}
                    onClick={() => setEditing(task)}
                    className="cursor-pointer rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                  >
                    <PencilSimple size={13} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete "${task.title}"`}
                    onClick={() => setDeleting(task)}
                    className="cursor-pointer rounded p-1 text-gray-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash size={13} />
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {toggle.isError && (
        <p role="alert" className="border-t border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700">
          Could not update the task. Try again.
        </p>
      )}

      {creating && <TaskForm onClose={() => setCreating(false)} />}
      {editing && <TaskForm task={editing} onClose={() => setEditing(null)} />}

      <ConfirmDialog
        open={deleting !== null}
        title="Delete task"
        description={`This removes "${deleting?.title ?? ''}" from every list and timeline.`}
        confirmLabel="Delete task"
        pending={remove.isPending}
        error={deleteError}
        onConfirm={() => {
          if (!deleting) return
          remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })
        }}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}
