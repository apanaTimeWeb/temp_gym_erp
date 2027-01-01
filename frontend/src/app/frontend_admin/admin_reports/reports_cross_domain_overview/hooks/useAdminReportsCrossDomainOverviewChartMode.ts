"use client";
// RESPONSIBILITY: Observes root/body dark-mode class changes for ApexCharts theme alignment.
// DATA FLOW: DOM dark class mutation → useAdminReportsCrossDomainOverviewChartMode → Chart options.

import { useSyncExternalStore } from 'react';

type AdminReportsChartMode = 'dark' | 'light';

function currentChartMode(): AdminReportsChartMode {
  return document.documentElement.classList.contains('dark') || document.body.classList.contains('dark')
    ? 'dark'
    : 'light';
}

function subscribeChartMode(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}

/** Tracks light/dark mode on document root without storing UI theme state locally. */
export function useAdminReportsCrossDomainOverviewChartMode(): AdminReportsChartMode {
  return useSyncExternalStore(subscribeChartMode, currentChartMode, () => 'dark');
}
