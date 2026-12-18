// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
import { MANAGER_BUSINESS_SETTINGS_API } from '@/app/frontend_manager/manager_dashboard/business_settings/config/manager_business_settings.url_config';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';
import { describe, it, expect, beforeAll, afterAll, afterEach, beforeEach } from 'vitest';

import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';



import { ManagerBusinessSettingsApi } from '@/app/frontend_manager/manager_dashboard/business_settings/api/manager_business_settings.api';
import ManagerBusinessSettingsMain from '@/app/frontend_manager/manager_dashboard/business_settings/components/ManagerBusinessSettingsMain';
import { resetManagerBusinessSettingsMockState } from '@/app/frontend_manager/manager_dashboard/business_settings/mocks/handlers/ManagerBusinessSettingsMockHandlers';


beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => resetManagerBusinessSettingsMockState());
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('Manager Settings user-visible behavior', () => {
  it('renders real feature data through module MSW', async () => {
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerBusinessSettingsMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('App Settings')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Gym Profile/i }));
    expect(await screen.findByDisplayValue('Smart Gym')).toBeInTheDocument();
  });

  it('saves an edited setting with Idempotency-Key and keeps the authoritative server response in the visible form', async () => {
    let capturedKey: string | null = null;
    managerMswServer.use(
      http.patch(MANAGER_BUSINESS_SETTINGS_API.BASE, ({ request }) => {
        capturedKey = request.headers.get('Idempotency-Key');
        return undefined;
      }),
    );
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerBusinessSettingsMain /></ManagerMocksTestProviders>);
    await user.click(await screen.findByRole('tab', { name: /Gym Profile/i }));
    const nameField = await screen.findByDisplayValue('Smart Gym');
    await user.clear(nameField);
    await user.type(nameField, 'Smart Gym Updated');
    await user.click(screen.getByRole('button', { name: /Save/i }));
    await waitFor(() => expect(screen.getByDisplayValue('Smart Gym Updated')).toBeInTheDocument());
    expect(capturedKey).toBeTruthy();
    const response = await ManagerBusinessSettingsApi.fetchSettings();
    expect(response.data?.gymProfile.gymName).toBe('Smart Gym Updated');
  });

  it('renders the standardized query error and retry control', async () => {
    let shouldFail = true;
    managerMswServer.use(
      http.get(MANAGER_BUSINESS_SETTINGS_API.BASE, () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR,
              errorCode: 'INTERNAL_ERROR',
              message: 'Settings temporarily unavailable',
              data: null,
            },
            { status: MANAGER_HTTP_STATUS.SERVER_ERROR },
          );
        }
        return undefined;
      }),
    );
    render(<ManagerMocksTestProviders><ManagerBusinessSettingsMain /></ManagerMocksTestProviders>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Settings temporarily unavailable');
    shouldFail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('App Settings')).toBeInTheDocument();
  });

  it('supports changing the active settings tab', async () => {
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerBusinessSettingsMain /></ManagerMocksTestProviders>);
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
  });

  it('maps server 400 validationErrors inline and reuses the same Idempotency-Key on retry', async () => {
    const capturedKeys: Array<string | null> = [];
    let failNext = true;
    managerMswServer.use(
      http.patch(MANAGER_BUSINESS_SETTINGS_API.BASE, ({ request }) => {
        capturedKeys.push(request.headers.get('Idempotency-Key'));
        if (failNext) {
          failNext = false;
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
    render(<ManagerMocksTestProviders><ManagerBusinessSettingsMain /></ManagerMocksTestProviders>);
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
    expect(capturedKeys[0]).toBeTruthy();
    expect(capturedKeys[1]).toBe(capturedKeys[0]);
  });
});
