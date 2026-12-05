import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // A 401 is a signed-out state, not a transient failure, so it is not retried.
      retry: (failureCount, error) => (error as { status?: number }).status !== 401 && failureCount < 2,
      refetchOnWindowFocus: false,
    },
  },
})
