import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { changeDealStage, getDeals, getStages } from '@/features/deals/services/dealsService'

export function useDeals() {
  return useQuery({ queryKey: ['deals'], queryFn: getDeals })
}

export function useStages() {
  return useQuery({ queryKey: ['pipeline', 'stages'], queryFn: getStages })
}

// Moves a deal to another stage, then refreshes the deal lists, the deal detail and the overview.
export function useChangeDealStage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ dealId, stageId }: { dealId: string; stageId: string }) => changeDealStage(dealId, stageId),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['deals'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}
