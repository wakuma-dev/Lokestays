import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect, type ReactNode } from "react";
export interface QueryProviderProps {
  children: ReactNode;
}
function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
export default function QueryProvider({ children }: QueryProviderProps) {
  const [queryClient] = useState<QueryClient>(() => createQueryClient());
  useEffect(() => {
    return () => {
      queryClient.clear();
    };
  }, [queryClient]);
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}