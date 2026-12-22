"use client";

import { useEffect, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import LocalProviders from '@/app/frontend_trainer/trainer_account/account_notifications/components/TrainerAccountNotificationsLocalProviders';
import { startTrainerAccountAccountNotificationsMockHarness } from '@/app/frontend_trainer/trainer_account/account_notifications/tests/harness/bootstrap';
import TrainerAccountAccountNotificationsScenarioSelector from '@/app/frontend_trainer/trainer_account/account_notifications/tests/harness/ScenarioSelector';
import type {
  TrainerAccountAccountNotificationsHarnessProps,
  TrainerAccountAccountNotificationsScenarioKey,
} from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountAccountNotificationsMockScenarioTypes';

/** Isolated feature harness: local query cache, module providers, scenario switching, and injectable host session/theme adapters. */
export default function TrainerAccountAccountNotificationsHarness<TData>({
  children,
  baseHandlers,
  endpoint,
  activeData,
  sessionProvider,
  themeProvider,
}: TrainerAccountAccountNotificationsHarnessProps<TData>) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
      }),
  );
  const [scenario, setScenario] = useState<TrainerAccountAccountNotificationsScenarioKey>('ACTIVE_RECORDS');
  const scenarioRef = useRef(scenario);
  const harnessRef = useRef<Awaited<ReturnType<typeof startTrainerAccountAccountNotificationsMockHarness>> | null>(null);
  const [workerResult, setWorkerResult] = useState<{ key: string; status: 'ready' | 'failed' } | null>(null);
  const harnessKey = `${endpoint}:${baseHandlers.length}`;

  useEffect(() => {
    let cancelled = false;
    void startTrainerAccountAccountNotificationsMockHarness(
      baseHandlers,
      endpoint,
      activeData,
      scenarioRef.current,
    )
      .then((harness) => {
        if (cancelled) {
          harness.stop();
          return;
        }
        harnessRef.current = harness;
        setWorkerResult({ key: harnessKey, status: 'ready' });
      })
      .catch(() => {
        if (!cancelled) setWorkerResult({ key: harnessKey, status: 'failed' });
      });
    return () => {
      cancelled = true;
      harnessRef.current?.stop();
      harnessRef.current = null;
    };
  }, [activeData, baseHandlers, endpoint, harnessKey]);

  const workerStatus = workerResult?.key === harnessKey ? workerResult.status : 'starting';

  const handleScenarioChange = (nextScenario: TrainerAccountAccountNotificationsScenarioKey) => {
    scenarioRef.current = nextScenario;
    harnessRef.current?.selectScenario(nextScenario);
    setScenario(nextScenario);
    queryClient.clear();
  };

  const moduleContent = <LocalProviders>{children}</LocalProviders>;
  const themedContent = themeProvider ? themeProvider(moduleContent) : moduleContent;
  const sessionContent = sessionProvider ? sessionProvider(themedContent) : themedContent;

  return (
    <QueryClientProvider client={queryClient}>
      <div className="space-y-3" data-testid="trainer_account_account_notifications-isolated-harness">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
          <TrainerAccountAccountNotificationsScenarioSelector value={scenario} onChange={handleScenarioChange} />
          <span role={workerStatus === 'failed' ? 'alert' : 'status'} className="text-xs text-text-secondary">
            {workerStatus === 'ready'
              ? 'Mock worker ready'
              : workerStatus === 'failed'
                ? 'Mock worker could not start; check the host MSW browser adapter.'
                : 'Starting mock worker…'}
          </span>
        </div>
        {sessionContent}
      </div>
    </QueryClientProvider>
  );
}
