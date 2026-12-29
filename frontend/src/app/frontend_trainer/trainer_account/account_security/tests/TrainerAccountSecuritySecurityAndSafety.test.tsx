import '@testing-library/jest-dom/vitest';
import { StatusCodes } from 'http-status-codes';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import TrainerAccountSecurityMain from '@/app/frontend_trainer/trainer_account/account_security/components/TrainerAccountSecurityMain';
import TrainerAccountSecuritySectionErrorBoundary from '@/app/frontend_trainer/trainer_account/account_security/components/TrainerAccountSecuritySectionErrorBoundary';
import { TRAINER_ACCOUNT_SECURITY_API } from '@/app/frontend_trainer/trainer_account/account_security/config/trainer_account_security.url_config';
import hiMessages from '@/app/frontend_trainer/trainer_account/account_security/locales/trainer_account_security_hi.json';
import {
  resetTrainerAccountSecurityMockState,
  TrainerAccountSecurityProfileMockHandlers,
} from '@/app/frontend_trainer/trainer_account/account_security/mocks/handlers/TrainerAccountSecurityProfileMockHandlers';
import { replayTrainerMockMutation } from '@/app/frontend_trainer/trainer_account/account_security/mocks/utils/TrainerAccountSecurityIdempotentMockResponse';
import { TrainerAccountSecurityDataSchema } from '@/app/frontend_trainer/trainer_account/account_security/schemas/TrainerAccountSecurityProfileApiSchema';
import { TrainerAccountSecurityTrainerPasswordFormSchema } from '@/app/frontend_trainer/trainer_account/account_security/schemas/TrainerAccountSecurityProfileSchema';
import { TRAINER_ACCOUNT_SECURITY_QUERY_KEYS } from '@/app/frontend_trainer/trainer_account/account_security/utils/TrainerAccountSecurityProfileQueryKeys';
import {
  TrainerInfrastructureUserSafeError,
  TrainerSecurityDomainError,
} from '@/app/frontend_trainer/trainer_account/account_security/utils/TrainerAccountSecurityTrainerInfrastructureUserSafeError';

const defaultHandlers = [
  ...TrainerAccountSecurityProfileMockHandlers,
  http.get('*/frontend_auth/auth/token', () =>
    HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Session verified.',
      data: { user: { id: '22222222-2222-4222-8222-222222222222', tenantId: 'gym-001', role: 'TRAINER' } },
    }),
  ),
];

const server = setupServer(...defaultHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers(...defaultHandlers);
  resetTrainerAccountSecurityMockState();
});
afterAll(() => server.close());

describe('account_security safety, error hygiene, and regression guards', () => {
  it('never leaks raw JS/network error.message while preserving verified domain errors', () => {
    expect(TrainerInfrastructureUserSafeError(new TypeError('Failed to fetch'), 'Safe fallback')).toBe('Safe fallback');
    expect(TrainerInfrastructureUserSafeError(new Error('NetworkError'), 'Safe fallback')).toBe('Safe fallback');
    expect(
      TrainerInfrastructureUserSafeError(
        new TrainerSecurityDomainError('Current password is incorrect.', 'INVALID_PASSWORD', 400),
        'Safe fallback',
      ),
    ).toBe('Current password is incorrect.');
  });

  it('rejects javascript: profilePhotoUrl and accepts https URLs', () => {
    const base = {
      id: 't-1',
      name: 'Trainer',
      email: 'trainer@example.com',
      phone: '+91 98765 43210',
      role: 'TRAINER',
      specialization: ['Strength'],
      joinedAt: '2024-01-15',
      avatarInitial: 'T',
    };
    expect(
      TrainerAccountSecurityDataSchema.safeParse({ ...base, profilePhotoUrl: 'javascript:alert(1)' }).success,
    ).toBe(false);
    expect(
      TrainerAccountSecurityDataSchema.safeParse({ ...base, profilePhotoUrl: 'https://cdn.example.com/a.png' }).success,
    ).toBe(true);
  });

  it('uses isolated trainer_account_security query namespace with tenant, branch, and user slots', () => {
    expect(
      TRAINER_ACCOUNT_SECURITY_QUERY_KEYS.posture({ tenantId: 't1', branchId: 'b2', userId: 'u3' }),
    ).toEqual(['trainer_account_security', 't1', 'b2', 'u3', 'security_posture']);
    expect(TRAINER_ACCOUNT_SECURITY_QUERY_KEYS.posture()).toEqual([
      'trainer_account_security',
      'no-tenant',
      'all',
      'anon',
      'security_posture',
    ]);
  });

  it('enforces max 128-char password parity with backend DTO and uses canonical /api/v1 endpoints', () => {
    expect(TRAINER_ACCOUNT_SECURITY_API.SECURITY).toBe('/api/v1/trainer/trainer_profile/security');
    expect(TRAINER_ACCOUNT_SECURITY_API.PASSWORD).toBe('/api/v1/trainer/trainer_profile/password');
    expect(
      TrainerAccountSecurityTrainerPasswordFormSchema.safeParse({
        currentPassword: 'old',
        newPassword: 'a'.repeat(129),
        confirmPassword: 'a'.repeat(129),
      }).success,
    ).toBe(false);
  });

  it('replays matching idempotent mutations with X-Cache: IDEMPOTENCY_HIT and returns 409 on payload mismatch', async () => {
    const makeReq = (body: Record<string, unknown>) =>
      new Request('http://localhost/api/v1/trainer/trainer_profile/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'sec-key-1' },
        body: JSON.stringify(body),
      });

    const first = await replayTrainerMockMutation(makeReq({ currentPassword: 'a', newPassword: 'newpassword1' }), async () =>
      HttpResponse.json({ success: true, message: 'Password updated.', data: null, requestId: 'r1' }),
    );
    expect(first.status).toBe(StatusCodes.OK);

    const replay = await replayTrainerMockMutation(makeReq({ currentPassword: 'a', newPassword: 'newpassword1' }), async () =>
      HttpResponse.json({ success: true, message: 'Should not run', data: null, requestId: 'r2' }),
    );
    expect(replay.status).toBe(StatusCodes.OK);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const mismatch = await replayTrainerMockMutation(makeReq({ currentPassword: 'a', newPassword: 'differentpass' }), async () =>
      HttpResponse.json({ success: true, message: 'Should not run', data: null, requestId: 'r3' }),
    );
    expect(mismatch.status).toBe(StatusCodes.CONFLICT);
    const mismatchJson = (await mismatch.json()) as { errorCode: string };
    expect(mismatchJson.errorCode).toBe('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');
  });

  it('isolates section render crashes and recovers via Retry without exposing raw error text', () => {
    let shouldThrow = true;
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    function CrashChild() {
      if (shouldThrow) throw new Error('SECRET_SECURITY_STACK');
      return <div>Recovered security panel</div>;
    }

    render(
      <TrainerAccountSecuritySectionErrorBoundary
        sectionName="password"
        route="/frontend_trainer/trainer_account/account_security"
      >
        <CrashChild />
      </TrainerAccountSecuritySectionErrorBoundary>,
    );

    expect(screen.getByTestId('trainer_account_security-section-error-password')).toBeInTheDocument();
    expect(screen.queryByText(/SECRET_SECURITY_STACK/)).not.toBeInTheDocument();

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByText('Recovered security panel')).toBeInTheDocument();
    spy.mockRestore();
  });

  it('warns on in-app link navigation when password form is dirty and renders Hindi labels cleanly', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="hi" messages={hiMessages}>
          <TrainerAccountSecurityMain />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );

    const currentInput = await screen.findByTestId('trainer_profile-profile-password-current');
    expect(screen.getByRole('heading', { name: 'सुरक्षा' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'पासवर्ड अपडेट करें' })).toBeInTheDocument();
    expect(screen.getByText('MFA स्थिति')).toBeInTheDocument();
    expect(screen.getByText('सक्रिय सत्र')).toBeInTheDocument();

    fireEvent.change(currentInput, { target: { value: 'OldPass123!' } });
    const profileLink = screen.getByRole('link', { name: 'व्यक्तिगत जानकारी' });
    fireEvent.click(profileLink);
    const dialog = await screen.findByTestId('trainer_account_security-unsaved-dialog');
    expect(dialog).toBeInTheDocument();

    const stayBtn = screen.getByRole('button', { name: 'यहीं रहें' });
    expect(stayBtn).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('trainer_account_security-unsaved-dialog')).not.toBeInTheDocument();
    expect(currentInput).toHaveValue('OldPass123!');

    fireEvent.click(profileLink);
    const reopened = await screen.findByTestId('trainer_account_security-unsaved-dialog');
    fireEvent.click(reopened);
    expect(screen.queryByTestId('trainer_account_security-unsaved-dialog')).not.toBeInTheDocument();
  });

  it('exposes accessible aria-pressed and aria-controls on password visibility toggles', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="hi" messages={hiMessages}>
          <TrainerAccountSecurityMain />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );

    const toggle = await screen.findByTestId('trainer_profile-profile-password-visibility-current');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'trainer-currentPassword');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });
});
