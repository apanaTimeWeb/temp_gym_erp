'use client';

// RESPONSIBILITY: Observes the host root theme attribute cleanly for dynamic ApexCharts theming.
// DATA FLOW: documentElement class/data-theme -> useAdminHrPerformanceAnalyticsTheme -> chart theme mode.

import { useEffect, useState } from 'react';

export type AdminHrPerformanceThemeMode = 'dark' | 'light';

function readDocumentTheme(): AdminHrPerformanceThemeMode {
  if (typeof document === 'undefined') return 'light';
  if (document.documentElement.dataset.theme === 'dark' || document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  return 'light';
}

/** Observes host theme attributes without coupling hr_performance_analytics to external providers. */
export function useAdminHrPerformanceAnalyticsTheme(): AdminHrPerformanceThemeMode {
  const [theme, setTheme] = useState<AdminHrPerformanceThemeMode>(() => readDocumentTheme());

  // EFFECT: Syncs chart theme state whenever root class or data-theme changes.
  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setTheme(readDocumentTheme()));
    observer.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => observer.disconnect();
  }, []);

  return theme;
}
