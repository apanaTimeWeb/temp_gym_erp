'use client';

import Link from 'next/link';
import { useLocale } from 'next-intl';

export default function AuthRoleNotFound() {
  const locale = useLocale();
  const isHi = locale.startsWith('hi');
  return (
    <section
      aria-labelledby="frontend-auth-not-found-title"
      className="flex min-h-96 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-8 text-center shadow-card"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-floating text-text-secondary" aria-hidden="true">
        <span className="text-lg font-bold">404</span>
      </div>
      <h1 id="frontend-auth-not-found-title" className="text-page-title font-bold text-text-primary">
        {isHi ? 'पृष्ठ नहीं मिला' : 'Page not found'}
      </h1>
      <Link
        href="/frontend_auth/auth_login/login_credentials_and_demo_access"
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {isHi ? 'साइन इन पर वापस जाएँ' : 'Back to Sign In'}
      </Link>
    </section>
  );
}
