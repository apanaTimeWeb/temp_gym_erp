'use client';

// RESPONSIBILITY: Observes root theme attributes cleanly for dynamic ApexCharts theming.
import { useEffect, useState } from 'react';

export type FeatureTheme = 'dark' | 'light';

function readDocumentTheme(): FeatureTheme {
  if (typeof document === 'undefined') return 'light';
  if (document.documentElement.dataset.theme === 'dark' || document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  return 'light';
}

/** Observes host theme attributes without coupling to sibling context modules. */
export function useSuperadminAnalyticsReportsCancellationsTheme(): { theme: FeatureTheme } {
  const [theme, setTheme] = useState<FeatureTheme>(() => readDocumentTheme());

  // EFFECT: Updates chart theme state whenever root class or data-theme changes.
  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setTheme(readDocumentTheme()));
    observer.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => observer.disconnect();
  }, []);

  return { theme };
}
