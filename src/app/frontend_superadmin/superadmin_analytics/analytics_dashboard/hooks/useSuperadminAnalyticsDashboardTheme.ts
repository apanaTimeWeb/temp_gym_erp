'use client';

// RESPONSIBILITY: Observes the host root theme attribute cleanly for dynamic chart theming.
import { useEffect, useState } from 'react';

export type FeatureTheme = 'dark' | 'light';

function readDocumentTheme(): FeatureTheme {
  if (typeof document === 'undefined') return 'light';
  if (document.documentElement.dataset.theme === 'dark' || document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  return 'light';
}

/** Observes host theme attributes without coupling analytics_dashboard to external providers. */
export function useSuperadminAnalyticsDashboardTheme(): { theme: FeatureTheme } {
  const [theme, setTheme] = useState<FeatureTheme>(() => readDocumentTheme());

  // EFFECT: Syncs chart theme state whenever root class or data-theme changes.
  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setTheme(readDocumentTheme()));
    observer.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => observer.disconnect();
  }, []);

  return { theme };
}
