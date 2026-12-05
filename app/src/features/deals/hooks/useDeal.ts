import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createDeal,
  deleteDeal,
  getDeal,
  getDealActivities,
  getDealTasks,
  updateDeal,
  type DealInput,
} from '@/features/deals/services/dealsService'

export function useDeal(dealId: string) {
  return useQuery({ queryKey: ['deals', dealId], queryFn: () => getDeal(dealId), enabled: Boolean(dealId) })
}

// Related lists load on their own so one failing call does not blank the detail page.
export function useDealActivities(dealId: string) {
  return useQuery({ queryKey: ['deals', dealId, 'activities'], queryFn: () => getDealActivities(dealId), enabled: Boolean(dealId) })
}

export function useDealTasks(dealId: string) {
  return useQuery({ queryKey: ['deals', dealId, 'tasks'], queryFn: () => getDealTasks(dealId), enabled: Boolean(dealId) })
}

// A deal write can change the board, the detail page, the timeline and the dashboard.
function useDealMutation<TInput, TResult>(fn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['deals'] })
      void queryClient.invalidateQueries({ queryKey: ['activities'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useCreateDeal() {
  return useDealMutation((input: DealInput) => createDeal(input))
}

export function useUpdateDeal(id: string) {
  return useDealMutation((input: Omit<DealInput, 'pipelineStageId'>) => updateDeal(id, input))
}

export function useDeleteDeal() {
  return useDealMutation((id: string) => deleteDeal(id))
}
