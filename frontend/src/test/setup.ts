import '@testing-library/jest-dom/vitest';
import React, { createContext, useContext } from 'react';
import { vi, afterEach } from 'vitest';

// Global mocks for Next.js App Router hooks in Vitest unit/component tests
let currentSearchParams = new URLSearchParams();
const navigationListeners = new Set<() => void>();

function updateNavigationUrl(url: string) {
  try {
    const parsed = new URL(url, 'http://localhost:3000');
    currentSearchParams = parsed.searchParams;
    navigationListeners.forEach((cb) => cb());
  } catch {
    // Ignore invalid relative URL parse errors
  }
}

afterEach(() => {
  currentSearchParams = new URLSearchParams();
  navigationListeners.clear();
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn((url: string) => updateNavigationUrl(url)),
    replace: vi.fn((url: string) => updateNavigationUrl(url)),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => '/',
  useSearchParams: () => {
    const [, setTick] = React.useState(0);
    React.useEffect(() => {
      const listener = () => setTick((t) => t + 1);
      navigationListeners.add(listener);
      return () => {
        navigationListeners.delete(listener);
      };
    }, []);
    return currentSearchParams;
  },
  useParams: () => ({}),
}));

import appMessages from '@/i18n/messages';

type TestMessages = Record<string, unknown>;
const IntlTestContext = createContext<TestMessages | null>(null);

function isMessageObject(value: unknown): value is TestMessages {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function lookupMessage(namespace: unknown, key: string): unknown {
  if (!isMessageObject(namespace)) return undefined;
  const direct = namespace[key];
  if (direct !== undefined) return direct;
  return key.split('.').reduce<unknown>((value, part) =>
    isMessageObject(value) ? value[part] : undefined, namespace);
}

vi.mock('next-intl', () => ({
  useTranslations: (namespace?: string) => {
    const ctxMessages = useContext(IntlTestContext);
    const activeMessages = ctxMessages ?? appMessages;
    const nsObj = namespace ? activeMessages?.[namespace] : activeMessages;
    return (key: string, values?: Record<string, unknown>) => {
      const resolved = lookupMessage(nsObj, key);
      let message = typeof resolved === 'string' ? resolved : key;
      if (values) {
        for (const [name, value] of Object.entries(values)) {
          message = message.split(`{${name}}`).join(String(value));
        }
      }
      return message;
    };
  },
  useLocale: () => 'en',
  NextIntlClientProvider: ({ messages, children }: { messages?: TestMessages; children?: React.ReactNode }) => {
    return React.createElement(IntlTestContext.Provider, { value: messages ?? null }, children);
  },
}));

