// RESPONSIBILITY: Verifies GymSmartLogin localization, demo flag gating, field-level validation propagation, and mounted demo_login contract.
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleMockApiRequest } from '@/lib/mockApiHandler';
import { NextRequest } from 'next/server';
import enMessages from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/locales/en.json';
import hiMessages from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/locales/hi.json';
import { AuthSessionResponseSchema } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/schemas/AuthLoginCredentialsAndDemoAccessSchema';

vi.mock('@/components/ThemeToggle', () => ({
  ThemeToggle: () => <button type="button">Theme</button>,
}));

vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    <span role="img" aria-label={props.alt ?? ''} data-src={typeof props.src === 'string' ? props.src : ''} className={props.className} />
  ),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, className, 'aria-label': ariaLabel }: { href: string; children: React.ReactNode; className?: string; 'aria-label'?: string }) => (
    <a href={href} className={className} aria-label={ariaLabel}>{children}</a>
  ),
}));

function renderWithLocale(node: React.ReactNode, locale: 'en' | 'hi' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'hi' ? hiMessages : enMessages}>
      {node}
    </NextIntlClientProvider>,
  );
}

describe('GymSmartLogin demo role buttons, i18n, validation & mounted server demo_login contract', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    localStorage.clear();
  });

  it('hides quick-access demo buttons when NEXT_PUBLIC_AUTH_DEMO_MODE is false even in development', async () => {
    vi.stubEnv('NEXT_PUBLIC_AUTH_DEMO_MODE', 'false');
    const { default: GymSmartLogin } = await import('@/components/gymsmart/GymSmartLogin');
    renderWithLocale(<GymSmartLogin onDemoLogin={vi.fn()} />);
    expect(screen.queryByTestId('auth_login-autofill-superadmin')).toBeNull();
    expect(screen.queryByTestId('auth_login-autofill-admin')).toBeNull();
  });

  it('invokes onDemoLogin for Superadmin, Admin, Manager, and Trainer when NEXT_PUBLIC_AUTH_DEMO_MODE is true', async () => {
    vi.stubEnv('NEXT_PUBLIC_AUTH_DEMO_MODE', 'true');
    const { default: GymSmartLogin } = await import('@/components/gymsmart/GymSmartLogin');
    const onDemoLogin = vi.fn().mockResolvedValue(undefined);

    for (const role of ['superadmin', 'admin', 'manager', 'trainer'] as const) {
      const { unmount } = renderWithLocale(<GymSmartLogin onDemoLogin={onDemoLogin} />);
      fireEvent.click(screen.getByTestId(`auth_login-autofill-${role}`));
      await waitFor(() => expect(onDemoLogin).toHaveBeenCalledWith(role));
      expect(screen.queryByText(enMessages.AUTH_LOGIN.QUICK_ACCESS_MISSING_CREDS)).toBeNull();
      unmount();
    }
  });

  it('renders Hindi copy from locales/hi.json and propagates field-level LoginSubmissionError', async () => {
    vi.stubEnv('NEXT_PUBLIC_AUTH_DEMO_MODE', 'false');
    const { LoginSubmissionError } = await import('@/components/gymsmart/auth');
    const { default: GymSmartLogin } = await import('@/components/gymsmart/GymSmartLogin');
    const onSignIn = vi.fn().mockRejectedValueOnce(
      new LoginSubmissionError(hiMessages.AUTH_LOGIN.ERRORS.INVALID_INPUT, [
        { field: 'email', message: 'Server email error' },
      ]),
    );
    renderWithLocale(<GymSmartLogin onSignIn={onSignIn} />, 'hi');
    expect(screen.getByRole('heading', { name: hiMessages.AUTH_LOGIN.GYMSMART_SIGN_IN_TITLE })).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('auth_login-form-email'), { target: { value: 'admin@gymerp.com' } });
    fireEvent.change(screen.getByTestId('auth_login-form-password'), { target: { value: 'Password123' } });
    fireEvent.click(screen.getByTestId('auth_login-form-submit'));
    expect(await screen.findByTestId('auth_login-form-email-error')).toHaveTextContent('Server email error');
    expect(await screen.findByTestId('auth_login-form-error')).toHaveTextContent(hiMessages.AUTH_LOGIN.ERRORS.INVALID_INPUT);
  });

  it('issues valid server-owned HttpOnly demo sessions for all four roles without browser mock identity', async () => {
    vi.stubEnv('AUTH_DEMO_MODE', 'true');
    const { POST } = await import('@/app/frontend_auth/auth/demo_login/route');
    for (const role of ['SUPERADMIN', 'ADMIN', 'MANAGER', 'TRAINER'] as const) {
      const options = { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() }, body: JSON.stringify({ role }) };
      expect(handleMockApiRequest('/frontend_auth/auth/demo_login', options)).toBeNull();
      const response = await POST(new NextRequest('http://localhost/frontend_auth/auth/demo_login', options));
      expect(response.status).toBe(200);
      const raw: unknown = await response.json();
      const parsed = AuthSessionResponseSchema.parse(raw);
      expect(parsed.success).toBe(true);
      if (!parsed.success) throw new Error('Expected server demo success');
      expect(parsed.data?.role).toBe(role);
      const access = response.cookies.get('gymsmart_token');
      const refresh = response.cookies.get('gymsmart_refresh_token');
      expect(access?.httpOnly).toBe(true);
      expect(refresh?.httpOnly).toBe(true);
      expect(JSON.stringify(raw)).not.toContain(access!.value);
      expect(JSON.stringify(raw)).not.toContain(refresh!.value);
    }
    expect(localStorage.getItem('gymsmart_token')).toBeNull();
  });

  it('rejects demo issuance in production even when the demo environment flag is set', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('AUTH_DEMO_MODE', 'true');
    const { POST } = await import('@/app/frontend_auth/auth/demo_login/route');
    const response = await POST(new NextRequest('http://localhost/frontend_auth/auth/demo_login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() }, body: JSON.stringify({ role: 'SUPERADMIN' }) }));
    expect(response.status).toBe(404);
    expect(response.cookies.get('gymsmart_token')).toBeUndefined();
    expect(await response.json()).toMatchObject({ success: false, data: null });
  });
});
