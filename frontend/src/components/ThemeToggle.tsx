'use client';

import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { themeToggleCopy } from '@/i18n/shared_theme_toggle_messages';

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    try {
      const savedTheme = localStorage.getItem('theme');
      if (savedTheme === 'dark') {
        root.classList.add('dark');
      } else if (savedTheme === 'light') {
        root.classList.remove('dark');
      }
    } catch { /* Storage can be unavailable; the document theme remains usable. */ }

    const syncTheme = () => {
      setIsDark(root.classList.contains('dark'));
    };

    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const toggleTheme = () => {
    const root = document.documentElement;
    const willBeDark = !root.classList.contains('dark');
    if (willBeDark) {
      root.classList.add('dark');
      try {
        localStorage.setItem('theme', 'dark');
      } catch { /* Storage can be unavailable; the document theme remains usable. */ }
      setIsDark(true);
    } else {
      root.classList.remove('dark');
      try {
        localStorage.setItem('theme', 'light');
      } catch { /* Storage can be unavailable; the document theme remains usable. */ }
      setIsDark(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={themeToggleCopy.toggle}
      aria-pressed={isDark}
      title={isDark ? themeToggleCopy.light : themeToggleCopy.dark}
      className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-primary-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
    >
      {isDark ? <Sun aria-hidden="true" size={18} strokeWidth={2} /> : <Moon aria-hidden="true" size={18} strokeWidth={2} />}
    </button>
  );
}

export default ThemeToggle;

