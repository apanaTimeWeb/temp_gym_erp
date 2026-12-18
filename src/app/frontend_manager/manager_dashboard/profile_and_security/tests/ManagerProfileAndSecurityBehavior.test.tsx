// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
import { MANAGER_PROFILE_AND_SECURITY_API } from '@/app/frontend_manager/manager_dashboard/profile_and_security/config/manager_profile_and_security.url_config';
import { render, screen, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import { ManagerProfileAndSecurityApi } from '@/app/frontend_manager/manager_dashboard/profile_and_security/api/manager_profile_and_security.api';
import ManagerProfileAndSecurityMain from '@/app/frontend_manager/manager_dashboard/profile_and_security/components/ManagerProfileAndSecurityMain';
import { resetManagerProfileAndSecurityMockState } from '@/app/frontend_manager/manager_dashboard/profile_and_security/mocks/handlers/ManagerProfileAndSecurityMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  managerMswServer.resetHandlers();
  resetManagerProfileAndSecurityMockState();
});
afterAll(() => managerMswServer.close());

describe('Manager Profile user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    render(
      <ManagerMocksTestProviders>
        <ManagerProfileAndSecurityMain />
      </ManagerMocksTestProviders>,
    );
    expect(await screen.findByText('My Profile')).toBeInTheDocument();
  });

  it('loads profile data, sends Idempotency-Key, and submits the RHF profile form through MSW', async () => {
    const { http, HttpResponse } = await import('msw');
    const { default: userEvent } = await import('@testing-library/user-event');
    let capturedIdempotencyKey: string | null = null;
    let currentProfile = {
      id: 'm-001',
      name: 'Vikram Singh',
      email: 'vikram.manager@gym.com',
      phone: '+919876543210',
      role: 'Branch Manager',
      branchName: 'Koregaon Park Branch',
      joinedAt: '2023-01-15T10:00:00Z',
      avatarInitial: 'V',
    };

    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_PROFILE_AND_SECURITY_API.BASE), () =>
        HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Profile fetched',
          data: currentProfile,
        }),
      ),
      http.patch(ManagerInfrastructureMockApiUrl(MANAGER_PROFILE_AND_SECURITY_API.BASE), async ({ request }) => {
        capturedIdempotencyKey = request.headers.get('Idempotency-Key');
        const body = (await request.json()) as { name: string; phone: string };
        currentProfile = {
          ...currentProfile,
          name: body.name,
          phone: body.phone,
          avatarInitial: body.name.charAt(0).toUpperCase(),
        };
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Profile updated successfully',
          data: currentProfile,
        });
      }),
    );

    const user = userEvent.setup();
    render(
      <ManagerMocksTestProviders>
        <ManagerProfileAndSecurityMain />
      </ManagerMocksTestProviders>,
    );
    const name = await screen.findByLabelText('Full Name *');
    await user.clear(name);
    await user.type(name, 'Updated Manager');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByText('Updated Manager')).toBeInTheDocument();
    expect(capturedIdempotencyKey).toBeTruthy();
  });

  it('shows inline validation error when Full Name is too short', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(
      <ManagerMocksTestProviders>
        <ManagerProfileAndSecurityMain />
      </ManagerMocksTestProviders>,
    );
    const name = await screen.findByLabelText('Full Name *');
    await user.clear(name);
    await user.type(name, 'A');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Full name must be at least 2 characters');
  });

  it('proves module MSW supplies non-placeholder API data and updates password with data envelope', async () => {
    const response = await ManagerProfileAndSecurityApi.fetchProfile();
    expect(response.success).toBe(true);
    expect(response.data?.name).toBeTruthy();

    const passwordResponse = await ManagerProfileAndSecurityApi.updatePassword(
      { currentPassword: 'OldPassword1!', newPassword: 'NewPassword1!', confirmPassword: 'NewPassword1!' },
      'idem-pw-1',
    );
    expect(passwordResponse.success).toBe(true);
    expect(passwordResponse.data).toEqual({ updated: true });
  });

  it('renders the module error state from an MSW failure and recovers on Retry', async () => {
    const { http, HttpResponse } = await import('msw');
    const { default: userEvent } = await import('@testing-library/user-event');
    let shouldFail = true;

    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_PROFILE_AND_SECURITY_API.BASE), () => {
        if (shouldFail) {
          shouldFail = false;
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR,
              errorCode: 'INTERNAL_ERROR',
              message: 'Simulated failure',
              data: null,
            },
            { status: MANAGER_HTTP_STATUS.SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Profile fetched',
          data: {
            id: 'm-001',
            name: 'Vikram Singh',
            email: 'vikram.manager@gym.com',
            phone: '+919876543210',
            role: 'Branch Manager',
            branchName: 'Koregaon Park Branch',
            joinedAt: '2023-01-15T10:00:00Z',
            avatarInitial: 'V',
          },
        });
      }),
    );

    const user = userEvent.setup();
    render(
      <ManagerMocksTestProviders>
        <ManagerProfileAndSecurityMain />
      </ManagerMocksTestProviders>,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('Simulated failure');
    await user.click(screen.getByTestId('manager_profile-manager-profile-main-retry'));
    await waitFor(() => {
      expect(screen.getByText('Vikram Singh')).toBeInTheDocument();
    });
  });

  it('renders and submits the Security password change form when security tab is active', async () => {
    const { http, HttpResponse } = await import('msw');
    const { default: userEvent } = await import('@testing-library/user-event');
    let capturedIdempotencyKey: string | null = null;

    managerMswServer.use(
      http.patch(ManagerInfrastructureMockApiUrl(MANAGER_PROFILE_AND_SECURITY_API.PASSWORD), async ({ request }) => {
        capturedIdempotencyKey = request.headers.get('Idempotency-Key');
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Password updated successfully',
          data: { updated: true },
        });
      }),
    );

    window.history.pushState({}, '', '/frontend_manager/manager_dashboard/profile_and_security?view=security');
    const user = userEvent.setup();

    render(
      <ManagerMocksTestProviders>
        <ManagerProfileAndSecurityMain />
      </ManagerMocksTestProviders>,
    );

    const securityTab = await screen.findByRole('tab', { name: 'Security' });
    if (securityTab.getAttribute('aria-selected') !== 'true') {
      await user.click(securityTab);
    }

    const currentInput = await screen.findByTestId('manager_profile-profile-managerprofilemain-input-change-password-0');
    const newInput = screen.getByTestId('manager_profile-profile-managerprofilemain-input-change-password-1');
    const confirmInput = screen.getByTestId('manager_profile-profile-managerprofilemain-input-change-password-2');

    await user.type(currentInput, 'OldPass123!');
    await user.type(newInput, 'NewPass123!');
    await user.type(confirmInput, 'Mismatch123!');
    await user.click(screen.getByRole('button', { name: 'Update Password' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Passwords do not match');

    await user.clear(confirmInput);
    await user.type(confirmInput, 'NewPass123!');
    await user.click(screen.getByRole('button', { name: 'Update Password' }));

    await waitFor(() => {
      expect(capturedIdempotencyKey).toBeTruthy();
    });
    window.history.pushState({}, '', '/');
  });

  it('maps server 400 validationErrors inline on Security form and reuses Idempotency-Key across retry', async () => {
    const { http, HttpResponse } = await import('msw');
    const { default: userEvent } = await import('@testing-library/user-event');
    const capturedKeys: Array<string | null> = [];
    let failNext = true;

    managerMswServer.use(
      http.patch(ManagerInfrastructureMockApiUrl(MANAGER_PROFILE_AND_SECURITY_API.PASSWORD), ({ request }) => {
        capturedKeys.push(request.headers.get('Idempotency-Key'));
        if (failNext) {
          failNext = false;
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.BAD_REQUEST,
              errorCode: 'INVALID_PASSWORD',
              message: 'Password validation failed',
              data: null,
              validationErrors: [{ field: 'currentPassword', message: 'Current password is incorrect' }],
            },
            { status: StatusCodes.BAD_REQUEST },
          );
        }
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Password updated successfully',
          data: { updated: true },
        });
      }),
    );

    window.history.pushState({}, '', '/frontend_manager/manager_dashboard/profile_and_security?view=security');
    const user = userEvent.setup();
    render(
      <ManagerMocksTestProviders>
        <ManagerProfileAndSecurityMain />
      </ManagerMocksTestProviders>,
    );

    const securityTab = await screen.findByRole('tab', { name: 'Security' });
    if (securityTab.getAttribute('aria-selected') !== 'true') {
      await user.click(securityTab);
    }

    await user.type(await screen.findByTestId('manager_profile-profile-managerprofilemain-input-change-password-0'), 'WrongOld1!');
    await user.type(screen.getByTestId('manager_profile-profile-managerprofilemain-input-change-password-1'), 'NewPass123!');
    await user.type(screen.getByTestId('manager_profile-profile-managerprofilemain-input-change-password-2'), 'NewPass123!');

    const submitButton = screen.getByRole('button', { name: 'Update Password' });
    await user.click(submitButton);

    expect(await screen.findByText('Current password is incorrect')).toBeInTheDocument();
    expect(await screen.findByTestId('manager_profile-security-root-error')).toHaveTextContent('Password validation failed');

    await user.click(submitButton);
    await waitFor(() => expect(capturedKeys.length).toBe(2));
    expect(capturedKeys[0]).toBeTruthy();
    expect(capturedKeys[1]).toBe(capturedKeys[0]);
    window.history.pushState({}, '', '/');
  });
});
