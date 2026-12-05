import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createCompany,
  deleteCompany,
  getCompanies,
  getCompany,
  getCompanyActivities,
  getCompanyContacts,
  getCompanyDeals,
  updateCompany,
  type CompanyInput,
  type CompanySortField,
} from '@/features/companies/services/companiesService'

export function useCompanies(sort: { field: CompanySortField; order: 'asc' | 'desc' }, search: string) {
  const { data = [] } = useQuery({
    queryKey: ['companies', sort.field, sort.order, search],
    queryFn: () => getCompanies(sort.field, sort.order, search),
    placeholderData: (prev) => prev,
  })
  return data
}

export function useCompany(id: string) {
  return useQuery({ queryKey: ['companies', 'detail', id], queryFn: () => getCompany(id), enabled: Boolean(id) })
}

// Related lists load on their own so one failing call does not blank the detail page.
export function useCompanyContacts(id: string) {
  return useQuery({ queryKey: ['companies', 'detail', id, 'contacts'], queryFn: () => getCompanyContacts(id), enabled: Boolean(id) })
}

export function useCompanyDeals(id: string) {
  return useQuery({ queryKey: ['companies', 'detail', id, 'deals'], queryFn: () => getCompanyDeals(id), enabled: Boolean(id) })
}

export function useCompanyActivities(id: string) {
  return useQuery({ queryKey: ['companies', 'detail', id, 'activities'], queryFn: () => getCompanyActivities(id), enabled: Boolean(id) })
}

// A company write can change the list, its detail, contacts that point at it, and the timeline.
function useCompanyMutation<TInput, TResult>(fn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['companies'] })
      void queryClient.invalidateQueries({ queryKey: ['people'] })
      void queryClient.invalidateQueries({ queryKey: ['activities'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useCreateCompany() {
  return useCompanyMutation((input: CompanyInput) => createCompany(input))
}

export function useUpdateCompany(id: string) {
  return useCompanyMutation((input: CompanyInput) => updateCompany(id, input))
}

export function useDeleteCompany() {
  return useCompanyMutation((id: string) => deleteCompany(id))
}
