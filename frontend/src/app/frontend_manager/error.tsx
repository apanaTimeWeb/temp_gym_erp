'use client';

import { useLocale } from 'next-intl';

interface RoleErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
  retry?: () => void;
}

export default function ManagerRoleError({ reset, retry }: RoleErrorProps) {
  const locale = useLocale();
  const isHi = locale.startsWith('hi');
  return (
    <section
      role="alert"
      aria-labelledby="frontend-manager-error-title"
      className="flex min-h-96 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-8 text-center shadow-card"
      data-testid="frontend-manager-error-state"
    >
      <h1 id="frontend-manager-error-title" className="text-page-title font-bold text-text-primary">
        {isHi ? 'कुछ गलत हो गया' : 'Something went wrong'}
      </h1>
      <p className="max-w-md text-sm text-text-secondary">
        {isHi
          ? 'इस पृष्ठ को लोड करते समय एक अस्थायी त्रुटि हुई। कृपया पुनः प्रयास करें।'
          : 'A temporary error occurred while loading this page. Please try again.'}
      </p>
      <button
        type="button"
        onClick={() => (retry ?? reset)()}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        {isHi ? 'पुनः प्रयास करें' : 'Try again'}
      </button>
    </section>
  );
}
