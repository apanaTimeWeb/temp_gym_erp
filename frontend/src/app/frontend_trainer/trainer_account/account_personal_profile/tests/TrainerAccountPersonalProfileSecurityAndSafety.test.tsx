import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import TrainerAccountPersonalProfileDetailsMain from '@/app/frontend_trainer/trainer_account/account_personal_profile/components/TrainerAccountPersonalProfileDetailsMain';
import TrainerAccountPersonalProfileSectionErrorBoundary from '@/app/frontend_trainer/trainer_account/account_personal_profile/components/TrainerAccountPersonalProfileSectionErrorBoundary';
import TrainerAccountPersonalProfileSidebarSnapshot from '@/app/frontend_trainer/trainer_account/account_personal_profile/components/TrainerAccountPersonalProfileSidebarSnapshot';
import { TrainerInfrastructureConfirmProvider } from '@/app/frontend_trainer/trainer_account/account_personal_profile/components/TrainerAccountPersonalProfileTrainerInfrastructureConfirmProvider';
import { TRAINER_ACCOUNT_PERSONAL_PROFILE_API } from '@/app/frontend_trainer/trainer_account/account_personal_profile/config/trainer_account_personal_profile.url_config';
import hiMessages from '@/app/frontend_trainer/trainer_account/account_personal_profile/locales/trainer_account_personal_profile_hi.json';
import {
  resetTrainerProfileMockDB,
  TrainerProfileMockHandlers,
} from '@/app/frontend_trainer/trainer_account/account_personal_profile/mocks/handlers/TrainerAccountPersonalProfileProfileMockHandlers';
import {
  replayTrainerMockMutation,
  resetTrainerMockMutationReplays,
} from '@/app/frontend_trainer/trainer_account/account_personal_profile/mocks/utils/TrainerAccountPersonalProfileIdempotentMockResponse';
import { TrainerProfileDataSchema } from '@/app/frontend_trainer/trainer_account/account_personal_profile/schemas/TrainerAccountPersonalProfileProfileApiSchema';
import { TrainerProfileFormSchema } from '@/app/frontend_trainer/trainer_account/account_personal_profile/schemas/TrainerAccountPersonalProfileProfileSchema';
import { TRAINER_PROFILE_QUERY_KEYS } from '@/app/frontend_trainer/trainer_account/account_personal_profile/utils/TrainerAccountPersonalProfileProfileQueryKeys';
import {
  TrainerInfrastructureUserSafeError,
  TrainerProfileDomainError,
} from '@/app/frontend_trainer/trainer_account/account_personal_profile/utils/TrainerAccountPersonalProfileTrainerInfrastructureUserSafeError';

const server = setupServer(
  ...TrainerProfileMockHandlers,
  http.get('*/frontend_auth/auth/token', () =>
    HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Session verified.',
      data: { user: { id: 'trainer-001', tenantId: 'gym-001', role: 'TRAINER' } },
    }),
  ),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetTrainerProfileMockDB();
  resetTrainerMockMutationReplays();
});
afterAll(() => server.close());

describe('account_personal_profile security, validation, and regression guards', () => {
  it('never leaks raw JS/network error.message while preserving verified domain errors', () => {
    expect(TrainerInfrastructureUserSafeError(new TypeError('Failed to fetch'), 'Safe fallback')).toBe('Safe fallback');
    expect(TrainerInfrastructureUserSafeError(new Error('NetworkError'), 'Safe fallback')).toBe('Safe fallback');
    expect(
      TrainerInfrastructureUserSafeError(
        new TrainerProfileDomainError('Phone number already registered.', 'PHONE_CONFLICT', 409),
        'Safe fallback',
      ),
    ).toBe('Phone number already registered.');
  });

  it('rejects javascript: profilePhotoUrl, overly long names, and invalid phone characters', () => {
    const baseProfile = {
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
      TrainerProfileDataSchema.safeParse({ ...baseProfile, profilePhotoUrl: 'javascript:alert(1)' }).success,
    ).toBe(false);
    expect(
      TrainerProfileDataSchema.safeParse({ ...baseProfile, profilePhotoUrl: 'https://cdn.example.com/p.png' }).success,
    ).toBe(true);
    expect(
      TrainerProfileFormSchema.safeParse({ name: 'a'.repeat(121), phone: '', specialization: [] }).success,
    ).toBe(false);
    expect(
      TrainerProfileFormSchema.safeParse({ name: 'Trainer', phone: 'abc-invalid', specialization: [] }).success,
    ).toBe(false);
    expect(
      TrainerProfileFormSchema.safeParse({ name: 'Trainer', phone: '+91 98765 43210', specialization: [] }).success,
    ).toBe(true);
  });

  it('includes tenant, branch, and user slots in every profile query key', () => {
    expect(TRAINER_PROFILE_QUERY_KEYS.profile({ tenantId: 't1', branchId: 'b2', userId: 'u3' })).toEqual([
      'trainer_profile',
      't1',
      'b2',
      'u3',
      'profile',
    ]);
    expect(TRAINER_PROFILE_QUERY_KEYS.profile()).toEqual([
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
    function CrashSection() {
      if (shouldThrow) throw new Error('INTERNAL_PROFILE_CRASH');
      return <div>Recovered profile section</div>;
    }

    render(
      <TrainerAccountPersonalProfileSectionErrorBoundary
        sectionName="payout"
        route="/frontend_trainer/trainer_account/account_personal_profile"
      >
        <CrashSection />
      </TrainerAccountPersonalProfileSectionErrorBoundary>,
    );

    expect(screen.getByTestId('trainer_profile-section-error-payout')).toBeInTheDocument();
    expect(screen.queryByText(/INTERNAL_PROFILE_CRASH/)).not.toBeInTheDocument();

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByText('Recovered profile section')).toBeInTheDocument();
    spy.mockRestore();
  });

  it('sanitizes phone input and renders Hindi profile labels cleanly from live MSW', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="hi" messages={hiMessages}>
          <TrainerInfrastructureConfirmProvider>
            <TrainerAccountPersonalProfileDetailsMain />
          </TrainerInfrastructureConfirmProvider>
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );

    const phoneInput = await screen.findByTestId('trainer_profile-trainerprofilemain-input_6');
    expect(screen.getByText('व्यक्तिगत जानकारी')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'बदलाव सहेजें' })).toBeInTheDocument();

    fireEvent.change(phoneInput, { target: { value: '+91 abc 98765-43210' } });
    expect(phoneInput).toHaveValue('+91  98765-43210');
  });

  it('uses canonical /api/v1/trainer/profile prefix and enforces phone, IFSC, and integer experience parity', () => {
    expect(TRAINER_ACCOUNT_PERSONAL_PROFILE_API.PROFILE).toBe('/api/v1/trainer/profile');
    expect(
      TrainerProfileFormSchema.safeParse({ name: 'Trainer', phone: '123', specialization: [] }).success,
    ).toBe(false);
    expect(
      TrainerProfileFormSchema.safeParse({
        name: 'Trainer',
        phone: '+91 98765432109876543210',
        specialization: [],
      }).success,
    ).toBe(false);
    expect(
      TrainerProfileFormSchema.safeParse({ name: 'Trainer', phone: '', specialization: [], ifscCode: '!!' }).success,
    ).toBe(false);
    expect(
      TrainerProfileFormSchema.safeParse({ name: 'Trainer', phone: '', specialization: [], ifscCode: 'HDFC0001234' }).success,
    ).toBe(true);
    expect(
      TrainerProfileFormSchema.safeParse({ name: 'Trainer', phone: '', specialization: [], experienceYears: 2.5 }).success,
    ).toBe(false);
  });

  it('does not render a stray 0 when certifications and languagesSpoken are empty arrays', () => {
    const { container } = render(
      <NextIntlClientProvider locale="en" messages={hiMessages}>
        <TrainerAccountPersonalProfileSidebarSnapshot
          user={{
            id: 't-1',
            name: 'Trainer',
            email: 'trainer@example.com',
            phone: '+919876543210',
            role: 'TRAINER',
            specialization: [],
            joinedAt: '2026-01-01',
            avatarInitial: 'T',
            certifications: [],
            languagesSpoken: [],
          }}
          watchedSpecs={[]}
          hasBasicInfo={true}
          hasSpecs={false}
          hasBio={false}
          hasPayoutReady={false}
          completedSteps={1}
          completionPct={25}
        />
      </NextIntlClientProvider>,
    );
    expect(container.textContent).not.toMatch(/0$/);
    expect(container.querySelectorAll('section')).toHaveLength(2);
  });

  it('replays matching idempotent mutations with X-Cache: IDEMPOTENCY_HIT and returns 409 on payload mismatch', async () => {
    const makeReq = (body: Record<string, unknown>) =>
      new Request('http://localhost/api/v1/trainer/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'key-123' },
        body: JSON.stringify(body),
      });

    const first = await replayTrainerMockMutation(makeReq({ name: 'Coach A' }), async () =>
      HttpResponse.json({ success: true, message: 'Updated', data: { name: 'Coach A' }, requestId: 'r1' }),
    );
    expect(first.status).toBe(StatusCodes.OK);

    const replay = await replayTrainerMockMutation(makeReq({ name: 'Coach A' }), async () =>
      HttpResponse.json({ success: true, message: 'Should not run', data: null, requestId: 'r2' }),
    );
    expect(replay.status).toBe(StatusCodes.OK);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const mismatch = await replayTrainerMockMutation(makeReq({ name: 'Coach B' }), async () =>
      HttpResponse.json({ success: true, message: 'Should not run', data: null, requestId: 'r3' }),
    );
    expect(mismatch.status).toBe(StatusCodes.CONFLICT);
    const mismatchJson = (await mismatch.json()) as { errorCode: string };
    expect(mismatchJson.errorCode).toBe('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');
  });
});
