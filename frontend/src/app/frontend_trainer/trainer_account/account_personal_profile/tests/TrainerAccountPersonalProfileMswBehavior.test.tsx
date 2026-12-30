import { StatusCodes } from 'http-status-codes';
import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { TRAINER_ACCOUNT_PERSONAL_PROFILE_API, TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES } from '@/app/frontend_trainer/trainer_account/account_personal_profile/config/trainer_account_personal_profile.url_config';
import TrainerAccountPersonalProfileDetailsMain from '@/app/frontend_trainer/trainer_account/account_personal_profile/components/TrainerAccountPersonalProfileDetailsMain';
import { TrainerInfrastructureConfirmProvider } from '@/app/frontend_trainer/trainer_account/account_personal_profile/components/TrainerAccountPersonalProfileTrainerInfrastructureConfirmProvider';
import { TRAINER_PROFILE_MOCK_TRAINER_PROFILE } from '@/app/frontend_trainer/trainer_account/account_personal_profile/mocks/fixtures/TrainerAccountPersonalProfileProfileMockData';
import { resetTrainerProfileMockDB, TrainerProfileMockHandlers } from '@/app/frontend_trainer/trainer_account/account_personal_profile/mocks/handlers/TrainerAccountPersonalProfileProfileMockHandlers';
import { resetTrainerMockMutationReplays } from '@/app/frontend_trainer/trainer_account/account_personal_profile/mocks/utils/TrainerAccountPersonalProfileIdempotentMockResponse';
import { createTrainerAccountAccountPersonalProfileScenarioRegistry } from '@/app/frontend_trainer/trainer_account/account_personal_profile/mocks/scenarios/trainer_account_account_personal_profile.scenarios';
import enMessages from '@/app/frontend_trainer/trainer_account/account_personal_profile/locales/trainer_account_personal_profile_en.json';

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
const routerMock = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('@/lib/toast', () => ({ toast: toastMock }));
vi.mock('next/navigation', () => ({ useRouter: () => routerMock }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const dict = (ns && ns in enMessages
      ? enMessages[ns as keyof typeof enMessages]
      : enMessages.TRAINER_PROFILE) as Record<string, string>;
    let text = dict[key] ?? key;
    if (values) {
      for (const [k, v] of Object.entries(values)) {
        text = text.replace(`{${k}}`, String(v));
      }
    }
    return text;
  },
}));

const defaultHandlers = [
  ...TrainerProfileMockHandlers,
  http.get('*/frontend_auth/auth/token', () =>
    HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Session verified.',
      data: { user: { id: 'trainer-001', tenantId: 'gym-001', role: 'TRAINER' } },
    }),
  ),
];

const server = setupServer(...defaultHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetTrainerProfileMockDB();
  resetTrainerMockMutationReplays();
  toastMock.success.mockClear();
  toastMock.error.mockClear();
});
afterAll(() => server.close());

function renderProfileScreen() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <TrainerInfrastructureConfirmProvider>
        <TrainerAccountPersonalProfileDetailsMain />
      </TrainerInfrastructureConfirmProvider>
    </QueryClientProvider>,
  );
}

describe('Trainer account_personal_profile MSW behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads profile from live MSW endpoint, shows readiness, and preserves security hand-off link', async () => {
    renderProfileScreen();
    expect(screen.getByRole('status')).toBeInTheDocument();

    const nameInput = await screen.findByTestId('trainer_profile-trainerprofilemain-input_4');
    expect(nameInput).toHaveValue(TRAINER_PROFILE_MOCK_TRAINER_PROFILE.name);
    expect(screen.getByTestId('trainer_profile-trainerprofilemain-input_5')).toHaveValue(TRAINER_PROFILE_MOCK_TRAINER_PROFILE.email);
    expect(screen.getByTestId('trainer_profile-payout-bank')).toHaveValue('HDFC Bank');
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('4/4 Complete')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Account & Security' })).toHaveAttribute(
      'href',
      TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES.SECURITY,
    );
  });

  it('blocks blank required name via noValidate, focuses first invalid field, and handles blank experience years', async () => {
    renderProfileScreen();
    const nameInput = await screen.findByTestId('trainer_profile-trainerprofilemain-input_4');
    await waitFor(() => expect(nameInput).toHaveValue(TRAINER_PROFILE_MOCK_TRAINER_PROFILE.name));
    const experienceInput = screen.getByTestId('trainer_profile-trainerprofilemain-input-experience');

    fireEvent.change(nameInput, { target: { value: '   ' } });
    fireEvent.change(experienceInput, { target: { value: '' } });
    fireEvent.click(screen.getByTestId('trainer_profile-trainerprofilemain-button_8'));

    expect(await screen.findByTestId('trainer_profile-main-name_error')).toHaveTextContent('Full name is required');
    expect(nameInput).toHaveFocus();

    fireEvent.change(nameInput, { target: { value: 'Updated Trainer' } });
    fireEvent.click(screen.getByTestId('trainer_profile-trainerprofilemain-button_8'));

    await waitFor(() => {
      expect(toastMock.success).toHaveBeenCalledWith('Profile updated.', { id: 'profile-update' });
    });
  });

  it('preserves dirty draft and reuses Idempotency-Key across failed save retry, then rotates key after success', async () => {
    const sentKeys: string[] = [];
    let attempt = 0;
    server.use(
      http.patch(`*${TRAINER_ACCOUNT_PERSONAL_PROFILE_API.PROFILE}`, async ({ request }) => {
        attempt += 1;
        sentKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              message: 'Temporary write failure',
              data: null,
              error: 'Internal Server Error',
              errorCode: 'WRITE_FAILED',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        const body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Profile updated.',
          data: { ...TRAINER_PROFILE_MOCK_TRAINER_PROFILE, ...body },
        });
      }),
    );

    renderProfileScreen();
    const nameInput = await screen.findByTestId('trainer_profile-trainerprofilemain-input_4');
    await waitFor(() => expect(nameInput).toHaveValue(TRAINER_PROFILE_MOCK_TRAINER_PROFILE.name));

    fireEvent.change(nameInput, { target: { value: 'Retryable Name' } });
    fireEvent.click(screen.getByTestId('trainer_profile-trainerprofilemain-button_8'));

    await waitFor(() => {
      expect(toastMock.error).toHaveBeenCalled();
    });
    expect(nameInput).toHaveValue('Retryable Name');

    fireEvent.click(screen.getByTestId('trainer_profile-trainerprofilemain-button_8'));
    await waitFor(() => {
      expect(toastMock.success).toHaveBeenCalledTimes(1);
    });
    expect(sentKeys).toHaveLength(2);
    expect(sentKeys[0]).not.toBe('');
    expect(sentKeys[1]).toBe(sentKeys[0]);

    fireEvent.change(nameInput, { target: { value: 'Third Edit Name' } });
    fireEvent.click(screen.getByTestId('trainer_profile-trainerprofilemain-button_8'));
    await waitFor(() => {
      expect(toastMock.success).toHaveBeenCalledTimes(2);
    });
    expect(sentKeys[2]).not.toBe('');
    expect(sentKeys[2]).not.toBe(sentKeys[1]);
  });

  it('surfaces server 500 error with retry recovery to active profile', async () => {
    const scenarios = createTrainerAccountAccountPersonalProfileScenarioRegistry(
      `*${TRAINER_ACCOUNT_PERSONAL_PROFILE_API.PROFILE}`,
      TRAINER_PROFILE_MOCK_TRAINER_PROFILE,
    );
    server.use(scenarios.SERVER_500_ERROR);

    renderProfileScreen();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Unable to load your profile.');

    server.resetHandlers(...defaultHandlers);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(screen.getByTestId('trainer_profile-trainerprofilemain-input_4')).toHaveValue(
        TRAINER_PROFILE_MOCK_TRAINER_PROFILE.name,
      );
    });
  });

  it('maps server 400 validationErrors inline onto fields and displays root alert', async () => {
    server.use(
      http.patch(`*${TRAINER_ACCOUNT_PERSONAL_PROFILE_API.PROFILE}`, () =>
        HttpResponse.json(
          {
            success: false,
            requestId: crypto.randomUUID(),
            message: 'Validation failed on profile update.',
            data: null,
            error: 'Bad Request',
            errorCode: 'VALIDATION_ERROR',
            statusCode: StatusCodes.BAD_REQUEST,
            validationErrors: [{ field: 'phone', message: 'Invalid phone number format' }],
          },
          { status: StatusCodes.BAD_REQUEST },
        ),
      ),
    );

    renderProfileScreen();
    const phoneInput = await screen.findByTestId('trainer_profile-trainerprofilemain-input_6');
    fireEvent.change(phoneInput, { target: { value: '1234567' } });
    fireEvent.click(screen.getByTestId('trainer_profile-trainerprofilemain-button_8'));

    expect(await screen.findByTestId('trainer_profile-main-phone_error')).toHaveTextContent(
      'Invalid phone number format',
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Validation failed on profile update.');
  });

  it('rotates Idempotency-Key when user modifies payload after a failed save attempt', async () => {
    const sentKeys: string[] = [];
    let attempt = 0;
    server.use(
      http.patch(`*${TRAINER_ACCOUNT_PERSONAL_PROFILE_API.PROFILE}`, async ({ request }) => {
        attempt += 1;
        sentKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              message: 'Phone rejected.',
              data: null,
              error: 'Bad Request',
              errorCode: 'VALIDATION.DTO.FAILED',
              statusCode: StatusCodes.BAD_REQUEST,
              validationErrors: [{ field: 'phone', message: 'Invalid phone number' }],
            },
            { status: StatusCodes.BAD_REQUEST },
          );
        }
        const body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Profile updated.',
          data: { ...TRAINER_PROFILE_MOCK_TRAINER_PROFILE, ...body },
        });
      }),
    );

    renderProfileScreen();
    const phoneInput = await screen.findByTestId('trainer_profile-trainerprofilemain-input_6');
    fireEvent.change(phoneInput, { target: { value: '9876543210' } });
    fireEvent.click(screen.getByTestId('trainer_profile-trainerprofilemain-button_8'));
    await waitFor(() => expect(sentKeys).toHaveLength(1));

    fireEvent.change(phoneInput, { target: { value: '+91 98765 00000' } });
    fireEvent.click(screen.getByTestId('trainer_profile-trainerprofilemain-button_8'));
    await waitFor(() => expect(sentKeys).toHaveLength(2));

    expect(sentKeys[0]).not.toBe('');
    expect(sentKeys[1]).not.toBe('');
    expect(sentKeys[1]).not.toBe(sentKeys[0]);
  });
});
