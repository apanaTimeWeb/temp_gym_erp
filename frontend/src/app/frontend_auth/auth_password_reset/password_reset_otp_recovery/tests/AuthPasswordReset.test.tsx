// RESPONSIBILITY: Regression test suite verifying EN/HI locale parity, RHF+Zod validation, eye toggle, 3-step apiFetch flow, and safe error handling.
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';

import AuthPasswordResetMain from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/components/AuthPasswordResetMain';
import enMessages from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/locales/auth_password_reset_en.json';
import hiMessages from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/locales/auth_password_reset_hi.json';

const apiFetchMock = vi.fn();
vi.mock('@/lib/api', () => ({
  apiFetch: (...args: unknown[]) => apiFetchMock(...args),
}));

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === 'object' && !Array.isArray(v)
      ? flattenKeys(v as Record<string, unknown>, key)
      : [key];
  });
}

function renderWithIntl(locale: 'en' | 'hi' = 'en') {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === 'hi' ? hiMessages : enMessages}
    >
      <AuthPasswordResetMain />
    </NextIntlClientProvider>,
  );
}

describe('AuthPasswordResetMain', () => {
  beforeEach(() => {
    apiFetchMock.mockReset();
  });

  it('maintains 100% EN and HI locale key parity', () => {
    expect(flattenKeys(enMessages).sort()).toEqual(flattenKeys(hiMessages).sort());
  });

  it('keeps submit clickable and flags invalid email with aria-invalid', async () => {
    const user = userEvent.setup();
    renderWithIntl('en');
    const submitBtn = screen.getByTestId('auth-reset-request-submit');
    expect(submitBtn).not.toBeDisabled();
    await user.click(submitBtn);
    await waitFor(() => {
      expect(screen.getByTestId('auth-reset-email')).toHaveAttribute('aria-invalid', 'true');
    });
    expect(apiFetchMock).not.toHaveBeenCalled();
  });

  it('completes full 3-step OTP password reset using apiFetch and toggles password visibility', async () => {
    const user = userEvent.setup();
    apiFetchMock
      .mockResolvedValueOnce({
        success: true,
        message: 'Accepted',
        data: { transport: 'dev_sink' },
        requestId: '11111111-1111-4111-8111-111111111111',
      })
      .mockResolvedValueOnce({
        success: true,
        message: 'Verified',
        data: { resetToken: 'a'.repeat(64), expiresInSeconds: 600 },
        requestId: '22222222-2222-4222-8222-222222222222',
      })
      .mockResolvedValueOnce({
        success: true,
        message: 'Updated',
        data: null,
        requestId: '33333333-3333-4333-8333-333333333333',
      });

    renderWithIntl('en');
    await user.type(screen.getByTestId('auth-reset-email'), 'USER@EXAMPLE.COM');
    await user.click(screen.getByTestId('auth-reset-request-submit'));

    await waitFor(() => expect(screen.getByTestId('auth-reset-otp')).toBeInTheDocument());
    await user.type(screen.getByTestId('auth-reset-otp'), '12ab3456');
    expect(screen.getByTestId('auth-reset-otp')).toHaveValue('123456');
    await user.click(screen.getByTestId('auth-reset-verify-submit'));

    await waitFor(() => expect(screen.getByTestId('auth-reset-new-password')).toBeInTheDocument());
    const pwInput = screen.getByTestId('auth-reset-new-password');
    expect(pwInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByTestId('auth-reset-toggle-new-password'));
    expect(pwInput).toHaveAttribute('type', 'text');

    await user.type(pwInput, 'StrongPass#2027');
    await user.type(screen.getByTestId('auth-reset-confirm-password'), 'StrongPass#2027');
    await user.click(screen.getByTestId('auth-reset-confirm-submit'));

    await waitFor(() => expect(screen.getByTestId('auth-reset-done-banner')).toBeInTheDocument());
    expect(apiFetchMock).toHaveBeenCalledTimes(3);
  });

  it('shows safe localized Hindi error message on network failure without raw error internals', async () => {
    const user = userEvent.setup();
    apiFetchMock.mockResolvedValueOnce({
      success: false,
      message: 'RAW_STACK_TRACE_LEAK',
      data: null,
      errorCode: 'NETWORK_ERROR',
      statusCode: 0,
      requestId: '44444444-4444-4444-8444-444444444444',
    });

    renderWithIntl('hi');
    await user.type(screen.getByTestId('auth-reset-email'), 'user@example.com');
    await user.click(screen.getByTestId('auth-reset-request-submit'));

    await waitFor(() => {
      const alert = screen.getByTestId('auth-reset-error-alert');
      expect(alert).toHaveTextContent(hiMessages.AUTH_PASSWORD_RESET.ERRORS.NETWORK);
      expect(alert).not.toHaveTextContent('RAW_STACK_TRACE_LEAK');
    });
  });
});
