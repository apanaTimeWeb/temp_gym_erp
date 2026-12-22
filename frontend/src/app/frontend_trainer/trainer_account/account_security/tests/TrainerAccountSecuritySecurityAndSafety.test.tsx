import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import TrainerAccountSecurityMain from '@/app/frontend_trainer/trainer_account/account_security/components/TrainerAccountSecurityMain';
import TrainerAccountSecuritySectionErrorBoundary from '@/app/frontend_trainer/trainer_account/account_security/components/TrainerAccountSecuritySectionErrorBoundary';
import hiMessages from '@/app/frontend_trainer/trainer_account/account_security/locales/trainer_account_security_hi.json';
import { TrainerAccountSecurityProfileMockHandlers } from '@/app/frontend_trainer/trainer_account/account_security/mocks/handlers/TrainerAccountSecurityProfileMockHandlers';
import { resetTrainerMockMutationReplays } from '@/app/frontend_trainer/trainer_account/account_security/mocks/utils/TrainerAccountSecurityIdempotentMockResponse';
import { TrainerAccountSecurityDataSchema } from '@/app/frontend_trainer/trainer_account/account_security/schemas/TrainerAccountSecurityProfileApiSchema';
import { TRAINER_ACCOUNT_SECURITY_QUERY_KEYS } from '@/app/frontend_trainer/trainer_account/account_security/utils/TrainerAccountSecurityProfileQueryKeys';
import {
  TrainerInfrastructureUserSafeError,
  TrainerSecurityDomainError,
} from '@/app/frontend_trainer/trainer_account/account_security/utils/TrainerAccountSecurityTrainerInfrastructureUserSafeError';

const server = setupServer(...TrainerAccountSecurityProfileMockHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetTrainerMockMutationReplays();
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

  it('includes tenant, branch, and user slots in every security query key', () => {
    expect(
      TRAINER_ACCOUNT_SECURITY_QUERY_KEYS.profile({ tenantId: 't1', branchId: 'b2', userId: 'u3' }),
    ).toEqual(['trainer_profile', 't1', 'b2', 'u3', 'profile']);
    expect(TRAINER_ACCOUNT_SECURITY_QUERY_KEYS.profile()).toEqual([
      'trainer_profile',
      'no-tenant',
      'all',
      'anon',
      'profile',
    ]);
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

    fireEvent.change(currentInput, { target: { value: 'OldPass123!' } });
    const profileLink = screen.getByRole('link', { name: 'व्यक्तिगत जानकारी' });
    fireEvent.click(profileLink);
    const dialog = await screen.findByTestId('trainer_account_security-unsaved-dialog');
    expect(dialog).toBeInTheDocument();

    // Stay button receives focus and Escape dismisses dialog without clearing draft.
    const stayBtn = screen.getByRole('button', { name: 'यहीं रहें' });
    expect(stayBtn).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('trainer_account_security-unsaved-dialog')).not.toBeInTheDocument();
    expect(currentInput).toHaveValue('OldPass123!');

    // Backdrop click also dismisses dialog cleanly.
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
