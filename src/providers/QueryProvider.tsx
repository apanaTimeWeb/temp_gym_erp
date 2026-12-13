"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { subscribeSessionInvalidated } from "@/lib/session_events";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

interface QueryProviderProps {
  children: ReactNode;
}

export function QueryProvider({ children }: QueryProviderProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  // A host 401 or logout invalidates cached data before further reads.
  useEffect(() => subscribeSessionInvalidated(() => {
    void queryClient.cancelQueries();
    queryClient.clear();
  }), [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}

