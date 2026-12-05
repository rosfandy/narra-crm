import { useQuery } from '@tanstack/react-query'
import { getMembers } from '@/features/users/services/usersService'

export function useMembers() {
  return useQuery({ queryKey: ['workspace', 'members'], queryFn: getMembers })
}
