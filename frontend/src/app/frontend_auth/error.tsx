'use client';

import { useLocale } from 'next-intl';

interface RoleErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
  retry?: () => void;
}

export default function AuthRoleError({ reset, retry }: RoleErrorProps) {
  const locale = useLocale();
  const isHi = locale.startsWith('hi');
  return (
    <section
      role="alert"
      aria-labelledby="frontend-auth-error-title"
      className="flex min-h-96 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-8 text-center shadow-card"
    >
      <h1 id="frontend-auth-error-title" className="text-page-title font-bold text-text-primary">
        {isHi ? 'कुछ गलत हो गया' : 'Something went wrong'}
      </h1>
      <p className="max-w-md text-sm text-text-secondary">
        {isHi ? 'लॉगिन पृष्ठ लोड करने में समस्या हुई। कृपया पुनः प्रयास करें।' : 'Unable to load the sign-in screen. Please try again.'}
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
