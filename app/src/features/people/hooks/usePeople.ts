import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createPerson,
  deletePerson,
  getPeople,
  getPerson,
  updatePerson,
  type ContactInput,
  type PersonSortField,
  type PersonStatusFilter,
} from '@/features/people/services/peopleService'

export function usePeople(sort: { field: PersonSortField; order: 'asc' | 'desc' }, status: PersonStatusFilter) {
  const { data = [] } = useQuery({
    queryKey: ['people', sort.field, sort.order, status],
    queryFn: () => getPeople(sort.field, sort.order, status),
    placeholderData: (prev) => prev,
  })
  return data
}

export function usePerson(id: string) {
  return useQuery({ queryKey: ['people', 'detail', id], queryFn: () => getPerson(id), enabled: Boolean(id) })
}

// Creating, editing and deleting a contact can change the list, the detail, the timeline and the dashboard.
function usePersonMutation<TInput, TResult>(fn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['people'] })
      void queryClient.invalidateQueries({ queryKey: ['activities'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['companies'] })
    },
  })
}

export function useCreatePerson() {
  return usePersonMutation((input: ContactInput) => createPerson(input))
}

export function useUpdatePerson(id: string) {
  return usePersonMutation((input: ContactInput) => updatePerson(id, input))
}

export function useDeletePerson() {
  return usePersonMutation((id: string) => deletePerson(id))
}
