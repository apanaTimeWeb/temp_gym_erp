import { StatusCodes } from 'http-status-codes';
import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import TrainerAccountSecurityMain from '@/app/frontend_trainer/trainer_account/account_security/components/TrainerAccountSecurityMain';
import { TRAINER_ACCOUNT_SECURITY_API, TRAINER_ACCOUNT_SECURITY_ROUTES } from '@/app/frontend_trainer/trainer_account/account_security/config/trainer_account_security.url_config';
import { TRAINER_ACCOUNT_SECURITY_MOCK_POSTURE } from '@/app/frontend_trainer/trainer_account/account_security/mocks/fixtures/TrainerAccountSecurityProfileMockData';
import {
  resetTrainerAccountSecurityMockState,
  TrainerAccountSecurityProfileMockHandlers,
} from '@/app/frontend_trainer/trainer_account/account_security/mocks/handlers/TrainerAccountSecurityProfileMockHandlers';
import { createTrainerAccountAccountSecurityScenarioRegistry } from '@/app/frontend_trainer/trainer_account/account_security/mocks/scenarios/trainer_account_account_security.scenarios';
import TrainerAccountSecurityError from '@/app/frontend_trainer/trainer_account/account_security/error';
import enMessages from '@/app/frontend_trainer/trainer_account/account_security/locales/trainer_account_security_en.json';

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('@/lib/toast', () => ({ toast: toastMock }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock('next-intl', () => ({
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const dict = (ns && ns in enMessages
      ? enMessages[ns as keyof typeof enMessages]
      : enMessages.TRAINER_ACCOUNT_SECURITY) as Record<string, string>;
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
  ...TrainerAccountSecurityProfileMockHandlers,
  http.get('*/frontend_auth/auth/token', () =>
    HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Session verified.',
      data: { user: { id: TRAINER_ACCOUNT_SECURITY_MOCK_POSTURE.id, tenantId: 'gym-001', role: 'TRAINER' } },
    }),
  ),
];

const server = setupServer(...defaultHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers(...defaultHandlers);
  resetTrainerAccountSecurityMockState();
  toastMock.success.mockClear();
  toastMock.error.mockClear();
});
afterAll(() => server.close());

function renderSecurityScreen() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <TrainerAccountSecurityMain />
    </QueryClientProvider>,
  );
}

describe('Trainer account_security MSW behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads security posture from owning /api/v1/trainer/trainer_profile/security endpoint and renders MFA/sessions', async () => {
    renderSecurityScreen();
    expect(screen.getByRole('status')).toBeInTheDocument();

    expect(await screen.findByRole('heading', { name: 'Security' })).toBeInTheDocument();
    expect(screen.getAllByText(TRAINER_ACCOUNT_SECURITY_MOCK_POSTURE.email).length).toBeGreaterThan(0);
    expect(screen.getByText('Disabled')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('Account active')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Personal Info' })).toHaveAttribute(
      'href',
      TRAINER_ACCOUNT_SECURITY_ROUTES.PERSONAL_PROFILE,
    );
    expect(screen.getByText('Not entered')).toBeInTheDocument();
    expect(screen.getByText('0/5 checks')).toBeInTheDocument();
  });

  it('toggles password visibility, validates client schema with noValidate, and focuses first invalid input', async () => {
    renderSecurityScreen();
    const currentInput = await screen.findByTestId('trainer_profile-profile-password-current');
    const nextInput = screen.getByTestId('trainer_profile-profile-password-next');
    const confirmInput = screen.getByTestId('trainer_profile-profile-password-confirm');

    const currentToggle = screen.getByTestId('trainer_profile-profile-password-visibility-current');
    expect(currentInput).toHaveAttribute('type', 'password');
    fireEvent.click(currentToggle);
    expect(currentInput).toHaveAttribute('type', 'text');

    fireEvent.click(screen.getByTestId('trainer_profile-main-password_submit'));
    expect(await screen.findByTestId('trainer_profile-main-current-error')).toHaveTextContent('Current password is required');
    expect(currentInput).toHaveFocus();

    fireEvent.change(currentInput, { target: { value: 'OldPass123!' } });
    fireEvent.change(nextInput, { target: { value: 'StrongPass1!' } });
    fireEvent.change(confirmInput, { target: { value: 'Mismatch1!' } });

    expect(screen.getByText('Good')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('trainer_profile-main-password_submit'));
    await waitFor(() => {
      expect(screen.getByTestId('trainer_profile-main-confirm-error')).toHaveTextContent(
        'New password and confirmation must match',
      );
    });
  });

  it('reuses Idempotency-Key across failed password retry, resets form on success, and rotates key on next intent', async () => {
    const sentKeys: string[] = [];
    let attempt = 0;
    server.use(
      http.patch(`*${TRAINER_ACCOUNT_SECURITY_API.PASSWORD}`, async ({ request }) => {
        attempt += 1;
        sentKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              message: 'Temporary password failure',
              data: null,
              error: 'Internal Server Error',
              errorCode: 'PASSWORD_UPDATE_FAILED',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Password updated.',
          data: null,
        });
      }),
    );

    renderSecurityScreen();
    const currentInput = await screen.findByTestId('trainer_profile-profile-password-current');
    const nextInput = screen.getByTestId('trainer_profile-profile-password-next');
    const confirmInput = screen.getByTestId('trainer_profile-profile-password-confirm');

    fireEvent.change(currentInput, { target: { value: 'OldPass123!' } });
    fireEvent.change(nextInput, { target: { value: 'StrongPass1!' } });
    fireEvent.change(confirmInput, { target: { value: 'StrongPass1!' } });
    expect(screen.getByText('Strong')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('trainer_profile-main-password_submit'));
    await waitFor(() => {
      expect(toastMock.error).toHaveBeenCalled();
    });
    expect(currentInput).toHaveValue('OldPass123!');

    fireEvent.click(screen.getByTestId('trainer_profile-main-password_submit'));
    await waitFor(() => {
      expect(toastMock.success).toHaveBeenCalledWith('Password updated.', { id: 'password-update' });
    });
    expect(sentKeys).toHaveLength(2);
    expect(sentKeys[0]).not.toBe('');
    expect(sentKeys[1]).toBe(sentKeys[0]);
    await waitFor(() => {
      expect(currentInput).toHaveValue('');
    });

    fireEvent.change(currentInput, { target: { value: 'StrongPass1!' } });
    fireEvent.change(nextInput, { target: { value: 'NextPass2@' } });
    fireEvent.change(confirmInput, { target: { value: 'NextPass2@' } });
    fireEvent.click(screen.getByTestId('trainer_profile-main-password_submit'));
    await waitFor(() => {
      expect(toastMock.success).toHaveBeenCalledTimes(2);
    });
    expect(sentKeys[2]).not.toBe('');
    expect(sentKeys[2]).not.toBe(sentKeys[1]);
  });

  it('surfaces server 500 error with working Retry recovery and supports route error boundary reset', async () => {
    const scenarios = createTrainerAccountAccountSecurityScenarioRegistry(
      `*${TRAINER_ACCOUNT_SECURITY_API.SECURITY}`,
      TRAINER_ACCOUNT_SECURITY_MOCK_POSTURE,
    );
    server.use(scenarios.SERVER_500_ERROR);

    renderSecurityScreen();
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load your profile.');

    server.resetHandlers(...defaultHandlers);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByTestId('trainer_profile-main-password_submit')).toBeInTheDocument();

    const resetSpy = vi.fn();
    render(<TrainerAccountSecurityError error={new Error('boom')} reset={resetSpy} />);
    const retryButtons = screen.getAllByRole('button', { name: 'Retry' });
    fireEvent.click(retryButtons[retryButtons.length - 1]!);
    expect(resetSpy).toHaveBeenCalledTimes(1);
  });

  it('maps server 400 validationErrors inline onto password inputs and rotates key after edit', async () => {
    const sentKeys: string[] = [];
    let attempt = 0;
    server.use(
      http.patch(`*${TRAINER_ACCOUNT_SECURITY_API.PASSWORD}`, ({ request }) => {
        attempt += 1;
        sentKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              message: 'Current password is incorrect.',
              data: null,
              error: 'Bad Request',
              errorCode: 'INVALID_CURRENT_PASSWORD',
              statusCode: StatusCodes.BAD_REQUEST,
              validationErrors: [{ field: 'currentPassword', message: 'Current password does not match.' }],
            },
            { status: StatusCodes.BAD_REQUEST },
          );
        }
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Password updated.',
          data: null,
        });
      }),
    );

    renderSecurityScreen();
    const currentInput = await screen.findByTestId('trainer_profile-profile-password-current');
    const nextInput = screen.getByTestId('trainer_profile-profile-password-next');
    const confirmInput = screen.getByTestId('trainer_profile-profile-password-confirm');

    fireEvent.change(currentInput, { target: { value: 'WrongPass1!' } });
    fireEvent.change(nextInput, { target: { value: 'StrongPass1!' } });
    fireEvent.change(confirmInput, { target: { value: 'StrongPass1!' } });
    fireEvent.click(screen.getByTestId('trainer_profile-main-password_submit'));

    expect(await screen.findByTestId('trainer_profile-main-current-error')).toHaveTextContent(
      'Current password does not match.',
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Current password is incorrect.');

    fireEvent.change(currentInput, { target: { value: 'CorrectPass1!' } });
    fireEvent.click(screen.getByTestId('trainer_profile-main-password_submit'));
    await waitFor(() => expect(sentKeys).toHaveLength(2));
    expect(sentKeys[1]).not.toBe(sentKeys[0]);
  });
});
