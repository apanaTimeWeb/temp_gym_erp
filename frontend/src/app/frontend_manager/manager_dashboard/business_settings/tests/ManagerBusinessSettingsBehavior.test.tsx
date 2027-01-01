// RESPONSIBILITY: Integration tests verifying Manager Business Settings behavior, Idempotency-Key intent rules, cross-tab validation reveal, and Hindi localization.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ManagerBusinessSettingsApi } from '@/app/frontend_manager/manager_dashboard/business_settings/api/manager_business_settings.api';
import ManagerBusinessSettingsMain from '@/app/frontend_manager/manager_dashboard/business_settings/components/ManagerBusinessSettingsMain';
import { MANAGER_BUSINESS_SETTINGS_API } from '@/app/frontend_manager/manager_dashboard/business_settings/config/manager_business_settings.url_config';
import hiMessages from '@/app/frontend_manager/manager_dashboard/business_settings/locales/manager_business_settings_hi.json';
import {
  managerSettingsHandlers,
  resetManagerBusinessSettingsMockState,
} from '@/app/frontend_manager/manager_dashboard/business_settings/mocks/handlers/ManagerBusinessSettingsMockHandlers';
import { ManagerBusinessSettingsHarness } from '@/app/frontend_manager/manager_dashboard/business_settings/tests/harness/ManagerBusinessSettingsHarness';

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const authTokenHandler = http.get('*/frontend_auth/auth/token', () =>
  HttpResponse.json({
    authenticated: true,
    user: {
      id: 'user-manager-1',
      name: 'Branch Manager',
      email: 'manager@smartgym.example',
      role: 'MANAGER',
      tenantId: 'tenant-demo-1',
      branchId: 'branch-main-1',
    },
  }),
);

const server = setupServer(authTokenHandler, ...managerSettingsHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => resetManagerBusinessSettingsMockState());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('Manager Settings user-visible behavior', () => {
  it('renders real feature data through module MSW', async () => {
    const user = userEvent.setup();
    render(
      <ManagerBusinessSettingsHarness>
        <ManagerBusinessSettingsMain />
      </ManagerBusinessSettingsHarness>,
    );
    expect(await screen.findByText('App Settings')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Gym Profile/i }));
    expect(await screen.findByDisplayValue('Smart Gym')).toBeInTheDocument();
  });

  it('saves an edited setting with UUIDv4 Idempotency-Key and keeps the authoritative server response in the visible form', async () => {
    let capturedKey: string | null = null;
    server.use(
      http.patch(`*${MANAGER_BUSINESS_SETTINGS_API.BASE}`, ({ request }) => {
        capturedKey = request.headers.get('Idempotency-Key');
        return undefined;
      }),
    );
    const user = userEvent.setup();
    render(
      <ManagerBusinessSettingsHarness>
        <ManagerBusinessSettingsMain />
      </ManagerBusinessSettingsHarness>,
    );
    await user.click(await screen.findByRole('tab', { name: /Gym Profile/i }));
    const nameField = await screen.findByDisplayValue('Smart Gym');
    await user.clear(nameField);
    await user.type(nameField, 'Smart Gym Updated');
    await user.click(screen.getByRole('button', { name: /Save/i }));
    await waitFor(() => expect(screen.getByDisplayValue('Smart Gym Updated')).toBeInTheDocument());
    expect(capturedKey).toMatch(UUID_V4_PATTERN);
    const response = await ManagerBusinessSettingsApi.fetchSettings();
    expect(response.data?.gymProfile.gymName).toBe('Smart Gym Updated');
  });

  it('renders the standardized query error and retry control', async () => {
    let shouldFail = true;
    server.use(
      http.get(`*${MANAGER_BUSINESS_SETTINGS_API.BASE}`, () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              errorCode: 'INTERNAL_ERROR',
              message: 'Settings temporarily unavailable',
              data: null,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return undefined;
      }),
    );
    render(
      <ManagerBusinessSettingsHarness>
        <ManagerBusinessSettingsMain />
      </ManagerBusinessSettingsHarness>,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('Settings temporarily unavailable');
    shouldFail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('App Settings')).toBeInTheDocument();
  });

  it('supports changing the active settings tab and shows static subscription notice', async () => {
    const user = userEvent.setup();
    render(
      <ManagerBusinessSettingsHarness>
        <ManagerBusinessSettingsMain />
      </ManagerBusinessSettingsHarness>,
    );
    await user.click(await screen.findByRole('tab', { name: /Gym Profile/i }));
    expect(await screen.findByDisplayValue('Smart Gym')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Operating Hours/i }));
    expect(screen.getByRole('tabpanel')).toHaveTextContent(/Operating Hours|Monday/i);
    await user.click(screen.getByRole('tab', { name: /Membership Rules/i }));
    expect(await screen.findByTestId('manager_settings-input-grace-period-days')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Notification Templates/i }));
    expect(await screen.findByTestId('manager_settings-template-body-0')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Subscription & Quotas/i }));
    expect(await screen.findByText('Branch SaaS License & Quotas')).toBeInTheDocument();
    expect(screen.getByTestId('manager_settings-subscription-static-notice')).toBeInTheDocument();
  });

  it('maps server 400 validationErrors inline, reuses key on exact retry, and rotates key when draft changes', async () => {
    const capturedKeys: Array<string | null> = [];
    let failCount = 2;
    server.use(
      http.patch(`*${MANAGER_BUSINESS_SETTINGS_API.BASE}`, ({ request }) => {
        capturedKeys.push(request.headers.get('Idempotency-Key'));
        if (failCount > 0) {
          failCount -= 1;
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.BAD_REQUEST,
              errorCode: 'VALIDATION_ERROR',
              message: 'Validation failed on branch settings',
              data: null,
              validationErrors: [{ field: 'gymProfile.gymName', message: 'Gym name is already registered' }],
            },
            { status: StatusCodes.BAD_REQUEST },
          );
        }
        return undefined;
      }),
    );

    const user = userEvent.setup();
    render(
      <ManagerBusinessSettingsHarness>
        <ManagerBusinessSettingsMain />
      </ManagerBusinessSettingsHarness>,
    );
    await user.click(await screen.findByRole('tab', { name: /Gym Profile/i }));
    const nameField = await screen.findByDisplayValue('Smart Gym');
    await user.clear(nameField);
    await user.type(nameField, 'Smart Gym Duplicate');
    const saveButton = screen.getByRole('button', { name: /Save/i });
    await user.click(saveButton);

    expect(await screen.findByText('Gym name is already registered')).toBeInTheDocument();
    expect(await screen.findByTestId('manager_settings-form-root-error')).toHaveTextContent('Validation failed on branch settings');

    await user.click(saveButton);
    await waitFor(() => expect(capturedKeys.length).toBe(2));
    expect(capturedKeys[0]).toMatch(UUID_V4_PATTERN);
    expect(capturedKeys[1]).toBe(capturedKeys[0]);

    await user.clear(nameField);
    await user.type(nameField, 'Smart Gym Fixed');
    await user.click(saveButton);
    await waitFor(() => expect(capturedKeys.length).toBe(3));
    expect(capturedKeys[2]).toMatch(UUID_V4_PATTERN);
    expect(capturedKeys[2]).not.toBe(capturedKeys[0]);
  });

  it('reveals and focuses the first invalid hidden tab field when submitted from another tab', async () => {
    const user = userEvent.setup();
    render(
      <ManagerBusinessSettingsHarness>
        <ManagerBusinessSettingsMain />
      </ManagerBusinessSettingsHarness>,
    );
    await user.click(await screen.findByRole('tab', { name: /Gym Profile/i }));
    const nameField = await screen.findByDisplayValue('Smart Gym');
    await user.clear(nameField);
    await user.click(screen.getByRole('tab', { name: /Operating Hours/i }));
    await user.click(screen.getByRole('button', { name: /Save/i }));

    expect(await screen.findByTestId('manager_settings-form-root-error')).toBeInTheDocument();
    const revealedInput = await screen.findByTestId('manager_settings-settings-managersettingsmain-input-gymName');
    expect(revealedInput).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(revealedInput).toHaveFocus());
  });

  it('renders Hindi locale labels and static notice cleanly', async () => {
    const user = userEvent.setup();
    render(
      <ManagerBusinessSettingsHarness locale="hi" messages={hiMessages}>
        <ManagerBusinessSettingsMain />
      </ManagerBusinessSettingsHarness>,
    );
    expect(await screen.findByText('ऐप सेटिंग्स')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'सब्सक्रिप्शन और कोटा' }));
    expect(await screen.findByText('शाखा SaaS लाइसेंस और कोटा')).toBeInTheDocument();
    expect(screen.getByTestId('manager_settings-subscription-static-notice')).toHaveTextContent('केवल पढ़ने योग्य');
  });

  it('rejects empty, invalid timezone, and unsafe URL PATCH payloads with canonical 400 ApiFailure', async () => {
    const headers = { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() };

    const emptyRes = await fetch(`http://localhost${MANAGER_BUSINESS_SETTINGS_API.BASE}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({}),
    });
    expect(emptyRes.status).toBe(StatusCodes.BAD_REQUEST);
    expect((await emptyRes.json()).errorCode).toBe('SETTINGS.MANAGER.EMPTY_UPDATE');

    const tzRes = await fetch(`http://localhost${MANAGER_BUSINESS_SETTINGS_API.BASE}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        preferences: {
          language: 'en-US',
          timezone: 'Mars/Phobos',
          pushNotificationsEnabled: true,
          emailDailyReports: false,
        },
      }),
    });
    expect(tzRes.status).toBe(StatusCodes.BAD_REQUEST);
    expect((await tzRes.json()).errorCode).toBe('SETTINGS.MANAGER.INVALID_TIMEZONE');

    const urlRes = await fetch(`http://localhost${MANAGER_BUSINESS_SETTINGS_API.BASE}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        gymProfile: {
          gymName: 'Smart Gym',
          address: '123 Main',
          city: 'Mumbai',
          state: 'MH',
          pincode: '400001',
          phone: '9876543210',
          email: 'hello@smartgym.com',
          website: 'javascript:alert(1)',
        },
      }),
    });
    expect(urlRes.status).toBe(StatusCodes.BAD_REQUEST);
    expect((await urlRes.json()).errorCode).toBe('SETTINGS.MANAGER.INVALID_URL');
  });
});
