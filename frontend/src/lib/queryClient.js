import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 180_000, // 3 minutes
      gcTime: 600_000, // 10 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
