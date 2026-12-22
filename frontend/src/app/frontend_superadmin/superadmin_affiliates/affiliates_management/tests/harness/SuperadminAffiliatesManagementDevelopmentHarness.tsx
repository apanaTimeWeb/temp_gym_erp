// RESPONSIBILITY: Mounts the owning feature with isolated browser mocks and a visible scenario control.
'use client';
import { useEffect, useRef, useState } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setupWorker } from 'msw/browser';
import { NextIntlClientProvider } from 'next-intl';

import { ConfirmProvider } from '@/components/ui/Feedback/ConfirmProvider';

import Main from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/affiliates_management_main/SuperadminAffiliatesManagementMain';
import messages from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/locales/superadmin_affiliates_management_en.json';
import { createSuperadminAffiliatesManagementDevelopmentHandler, SUPERADMIN_AFFILIATES_MANAGEMENT_DEVELOPMENT_SCENARIOS } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/mocks/scenarios/superadmin_affiliates_management_development.scenarios';

import type { SuperadminAffiliatesManagementDevelopmentScenario } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/mocks/scenarios/superadmin_affiliates_management_development.scenarios';


/** Development/test only. The host supplies semantic theme CSS and mockServiceWorker.js. */
export default function SuperadminAffiliatesManagementDevelopmentHarness() {
 const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } }));
 const scenario = useRef<SuperadminAffiliatesManagementDevelopmentScenario>('ACTIVE');
 const [ready, setReady] = useState(false);
 const [failed, setFailed] = useState(false);
 // Own the worker lifecycle exactly once; scenario changes are read from a ref by the local handler.
 useEffect(() => { let active = true; const worker = setupWorker(createSuperadminAffiliatesManagementDevelopmentHandler(() => scenario.current));
  worker.start({ onUnhandledRequest: 'bypass' }).then(() => { if (active) setReady(true); }).catch(() => { if (active) setFailed(true); });
  return () => { active = false; worker.stop(); };
 }, []);
 if (failed) return <p role="alert">Local mock worker could not start. Serve mockServiceWorker.js in the development host.</p>;
 if (!ready) return <div role="status" aria-busy="true" className="h-64 bg-skeleton-base motion-safe:animate-pulse">Starting isolated workspace…</div>;
 return <NextIntlClientProvider locale="en" messages={messages}><QueryClientProvider client={client}><ConfirmProvider>
  <label className="block text-sm font-medium text-text-primary mb-2">Mock scenario<select className="mt-1 min-h-11 rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary" onChange={event => { scenario.current = event.target.value as SuperadminAffiliatesManagementDevelopmentScenario; void client.invalidateQueries(); }}>
   {SUPERADMIN_AFFILIATES_MANAGEMENT_DEVELOPMENT_SCENARIOS.map(value => <option key={value} value={value}>{value}</option>)}
  </select></label><Main />
 </ConfirmProvider></QueryClientProvider></NextIntlClientProvider>;
}
