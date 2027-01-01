"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { subscribeSessionInvalidated, subscribeLogoutFailed } from "@/lib/session_events";
import { logout } from "@/lib/api";
import { useTranslations } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

interface QueryProviderProps {
  children: ReactNode;
}

export function QueryProvider({ children }: QueryProviderProps) {
  const t = useTranslations('host_session');
  const [logoutFailed, setLogoutFailed] = useState(false);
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

  useEffect(() => subscribeLogoutFailed(() => setLogoutFailed(true)), []);

  return (
    <QueryClientProvider client={queryClient}>
      {logoutFailed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 border border-border-input bg-card p-3 text-text-primary">
          <p>{t('logout_failed')}</p>
          <button type="button" className="min-h-11 min-w-11 rounded-md border border-border-input px-3 focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={() => {
            setLogoutFailed(false);
            void logout();
          }}>{t('retry')}</button>
        </div>
      )}
      {children}
    </QueryClientProvider>
  );
}

