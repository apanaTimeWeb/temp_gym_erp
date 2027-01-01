// RESPONSIBILITY: Mounts the owning feature with isolated browser mocks and a visible scenario control.
'use client';
import { useEffect, useRef, useState } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setupWorker } from 'msw/browser';
import { NextIntlClientProvider } from 'next-intl';

import { ConfirmProvider } from '@/components/ui/Feedback/ConfirmProvider';

import { SuperadminAnalyticsReportsHealthMain as Main } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/components/SuperadminAnalyticsReportsHealthMain';
import enMessages from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/locales/analytics_reports_health_en.json';
import hiMessages from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/locales/analytics_reports_health_hi.json';
import { createSuperadminAnalyticsReportsHealthDevelopmentHandler, SUPERADMIN_ANALYTICS_REPORTS_HEALTH_DEVELOPMENT_SCENARIOS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/mocks/scenarios/superadmin_analytics_reports_health_development.scenarios';

import type { SuperadminAnalyticsReportsHealthDevelopmentScenario } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/mocks/scenarios/superadmin_analytics_reports_health_development.scenarios';


/** Development/test only. The host supplies semantic theme CSS and mockServiceWorker.js. */
export default function SuperadminAnalyticsReportsHealthDevelopmentHarness({
 locale = 'en',
}: {
 locale?: 'en' | 'hi';
} = {}) {
 const messages = locale === 'hi' ? hiMessages : enMessages;
 const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } }));
 const scenario = useRef<SuperadminAnalyticsReportsHealthDevelopmentScenario>('ACTIVE');
 const [ready, setReady] = useState(false);
 const [failed, setFailed] = useState(false);
 // Own the worker lifecycle exactly once; scenario changes are read from a ref by the local handler.
 useEffect(() => { let active = true; const worker = setupWorker(createSuperadminAnalyticsReportsHealthDevelopmentHandler(() => scenario.current));
  worker.start({ onUnhandledRequest: 'bypass' }).then(() => { if (active) setReady(true); }).catch(() => { if (active) setFailed(true); });
  return () => { active = false; worker.stop(); };
 }, []);
 if (failed) return <p role="alert">Local mock worker could not start. Serve mockServiceWorker.js in the development host.</p>;
 if (!ready) return <div role="status" aria-busy="true" className="h-64 bg-skeleton-base motion-safe:animate-pulse">Starting isolated workspace…</div>;
 return <NextIntlClientProvider locale={locale} messages={messages}><QueryClientProvider client={client}><ConfirmProvider>
  <label className="block text-sm font-medium text-text-primary">Mock scenario<select className="min-h-11 rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary" onChange={event => { scenario.current = event.target.value as SuperadminAnalyticsReportsHealthDevelopmentScenario; void client.invalidateQueries(); }}>
   {SUPERADMIN_ANALYTICS_REPORTS_HEALTH_DEVELOPMENT_SCENARIOS.map(value => <option key={value} value={value}>{value}</option>)}
  </select></label><Main />
 </ConfirmProvider></QueryClientProvider></NextIntlClientProvider>;
}
