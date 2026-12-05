import { useQuery } from '@tanstack/react-query'
import { getOverview, getPipeline, getUpcomingTasks } from '@/features/dashboard/services/dashboardService'

// Each panel loads on its own, so one slow or failed request does not blank the whole page.
export function useOverview() {
  return useQuery({ queryKey: ['dashboard', 'overview'], queryFn: getOverview })
}

export function usePipelineSummary() {
  return useQuery({ queryKey: ['dashboard', 'pipeline'], queryFn: getPipeline })
}

export function useUpcomingTasks() {
  return useQuery({ queryKey: ['dashboard', 'tasks'], queryFn: getUpcomingTasks })
}
