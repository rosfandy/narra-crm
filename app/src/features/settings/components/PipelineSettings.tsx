import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Plus, Trash } from '@phosphor-icons/react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import {
  createStage,
  deleteStage,
  getStages,
  reorderStages,
  updateStage,
  type PipelineStage,
} from '@/features/settings/services/pipelineSettingsService'
import { ApiError } from '@/lib/api'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : error ? fallback : null
}

function StageRow({
  stage,
  isFirst,
  isLast,
  onMove,
  moving,
}: {
  stage: PipelineStage
  isFirst: boolean
  isLast: boolean
  onMove: (direction: -1 | 1) => void
  moving: boolean
}) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(stage.name)
  const dirty = name.trim() !== stage.name && name.trim().length > 0

  const save = useMutation({
    mutationFn: () => updateStage(stage.id, { name: name.trim() }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['pipeline', 'stages'] })
      void queryClient.invalidateQueries({ queryKey: ['deals'] })
    },
  })

  return (
    <li className="flex items-center gap-2 py-1.5">
      <span className="w-6 shrink-0 font-mono text-[11px] text-gray-400">{stage.position}</span>
      <input
        aria-label={`Stage name ${stage.name}`}
        value={name}
        maxLength={255}
        onChange={(e) => setName(e.target.value)}
        className="h-8 min-w-0 flex-1 rounded border border-[#c3c6d7]/60 bg-white px-2 text-xs text-[#0b1c30] outline-none focus:border-blue-600"
      />
      {stage.isWon && <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">Won</span>}
      {stage.isLost && <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600">Lost</span>}
      <Button variant="ghost" onClick={() => save.mutate()} disabled={!dirty || save.isPending}>
        {save.isPending ? 'Saving…' : 'Save'}
      </Button>
      <button
        type="button"
        aria-label={`Move ${stage.name} up`}
        onClick={() => onMove(-1)}
        disabled={isFirst || moving}
        className="cursor-pointer rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ArrowUp size={13} />
      </button>
      <button
        type="button"
        aria-label={`Move ${stage.name} down`}
        onClick={() => onMove(1)}
        disabled={isLast || moving}
        className="cursor-pointer rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ArrowDown size={13} />
      </button>
      {save.isError && (
        <span role="alert" className="text-[11px] text-rose-700">
          {errorMessage(save.error, 'Could not rename the stage.')}
        </span>
      )}
    </li>
  )
}

export function PipelineSettings() {
  const queryClient = useQueryClient()
  const stages = useQuery({ queryKey: ['pipeline', 'stages'], queryFn: getStages })
  const [newName, setNewName] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<PipelineStage | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['pipeline', 'stages'] })
    void queryClient.invalidateQueries({ queryKey: ['deals'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const create = useMutation({
    mutationFn: () => createStage({ name: newName.trim() }),
    onSuccess: () => {
      setNewName('')
      invalidate()
    },
  })

  const reorder = useMutation({
    mutationFn: (stageIds: string[]) => reorderStages(stageIds),
    onSuccess: invalidate,
  })

  const remove = useMutation({
    mutationFn: (id: string) => deleteStage(id),
    onSuccess: () => {
      setDeleteTarget(null)
      invalidate()
    },
    onError: (error) => setDeleteError(errorMessage(error, 'Could not delete the stage.')),
  })

  const ordered = [...(stages.data ?? [])].sort((a, b) => a.position - b.position)

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= ordered.length) return
    const ids = ordered.map((s) => s.id)
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    reorder.mutate(ids)
  }

  if (stages.isPending) return <p className="text-xs text-gray-500">Loading pipeline…</p>
  if (stages.isError) {
    return (
      <p role="alert" className="text-xs text-rose-700">
        Could not load the pipeline.
      </p>
    )
  }

  return (
    <Card title="Pipeline stages">
      <div className="flex max-w-2xl flex-col gap-3">
        <p className="text-xs text-gray-500">Deals move through these stages in order. A stage that still has deals cannot be deleted.</p>

        <ul className="divide-y divide-[#ebecef]">
          {ordered.map((stage, index) => (
            <StageRow
              key={stage.id}
              stage={stage}
              isFirst={index === 0}
              isLast={index === ordered.length - 1}
              onMove={(direction) => move(index, direction)}
              moving={reorder.isPending}
            />
          ))}
        </ul>

        {reorder.isError && (
          <p role="alert" className="text-xs text-rose-700">
            {errorMessage(reorder.error, 'Could not reorder the stages.')}
          </p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (newName.trim()) create.mutate()
          }}
          className="flex items-center gap-2 border-t border-[#ebecef] pt-3"
        >
          <input
            aria-label="New stage name"
            placeholder="New stage name"
            value={newName}
            maxLength={255}
            onChange={(e) => setNewName(e.target.value)}
            className="h-8 min-w-0 flex-1 rounded border border-[#c3c6d7]/60 bg-white px-2 text-xs text-[#0b1c30] outline-none focus:border-blue-600"
          />
          <Button type="submit" variant="outline" icon={<Plus size={12} />} disabled={create.isPending || !newName.trim()}>
            Add stage
          </Button>
        </form>
        {create.isError && (
          <p role="alert" className="text-xs text-rose-700">
            {errorMessage(create.error, 'Could not add the stage.')}
          </p>
        )}

        <div className="flex flex-wrap gap-2 border-t border-[#ebecef] pt-3">
          {ordered.map((stage) => (
            <button
              key={stage.id}
              type="button"
              onClick={() => {
                setDeleteError(null)
                setDeleteTarget(stage)
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#ebecef] px-2 py-0.5 text-[11px] text-gray-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            >
              <Trash size={11} /> {stage.name}
            </button>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete stage"
        description={`This removes the stage "${deleteTarget?.name ?? ''}". It can only be deleted when no deals are using it.`}
        confirmLabel="Delete stage"
        pending={remove.isPending}
        error={deleteError}
        onConfirm={() => {
          if (deleteTarget) remove.mutate(deleteTarget.id)
        }}
        onClose={() => {
          setDeleteTarget(null)
          setDeleteError(null)
        }}
      />
    </Card>
  )
}
