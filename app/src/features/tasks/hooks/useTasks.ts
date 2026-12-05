import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  completeTask,
  createTask,
  deleteTask,
  getTasks,
  reopenTask,
  updateTask,
  type Task,
  type TaskFilters,
  type TaskInput,
} from '@/features/tasks/services/tasksService'

export function useTasks(filters: TaskFilters) {
  return useQuery({ queryKey: ['tasks', filters], queryFn: () => getTasks(filters) })
}

// A task write can change every tasks list, the contact and deal timelines, and the overview.
function useTaskWrite<TInput, TResult>(fn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] })
      void queryClient.invalidateQueries({ queryKey: ['people'] })
      void queryClient.invalidateQueries({ queryKey: ['deals'] })
      void queryClient.invalidateQueries({ queryKey: ['activities'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useCreateTask() {
  return useTaskWrite((input: TaskInput) => createTask(input))
}

export function useUpdateTask(id: string) {
  return useTaskWrite((input: Omit<TaskInput, 'status'>) => updateTask(id, input))
}

export function useDeleteTask() {
  return useTaskWrite((id: string) => deleteTask(id))
}

// Toggles a task between completed and pending, then refreshes every tasks list and the overview.
export function useToggleTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (task: Task) => (task.status === 'completed' ? reopenTask(task.id) : completeTask(task.id)),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}
