// RESPONSIBILITY: Integration tests verifying profile & security flows, UUIDv4 idempotency reuse/rotation, invalid focus, and Hindi localization.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ManagerProfileAndSecurityApi } from '@/app/frontend_manager/manager_dashboard/profile_and_security/api/manager_profile_and_security.api';
import ManagerProfileAndSecurityMain from '@/app/frontend_manager/manager_dashboard/profile_and_security/components/ManagerProfileAndSecurityMain';
import { MANAGER_PROFILE_AND_SECURITY_API } from '@/app/frontend_manager/manager_dashboard/profile_and_security/config/manager_profile_and_security.url_config';
import hiMessages from '@/app/frontend_manager/manager_dashboard/profile_and_security/locales/manager_profile_and_security_hi.json';
import {
  managerProfileHandlers,
  resetManagerProfileAndSecurityMockState,
} from '@/app/frontend_manager/manager_dashboard/profile_and_security/mocks/handlers/ManagerProfileAndSecurityMockHandlers';
import { ManagerProfileAndSecurityHarness } from '@/app/frontend_manager/manager_dashboard/profile_and_security/tests/harness/ManagerProfileAndSecurityHarness';

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const authTokenHandler = http.get('*/frontend_auth/auth/token', () =>
  HttpResponse.json({
    authenticated: true,
    user: {
      id: 'm-001',
      name: 'Vikram Singh',
      email: 'vikram.manager@gym.com',
      role: 'MANAGER',
      tenantId: 'tenant-demo-1',
      branchId: 'branch-main-1',
    },
  }),
);

const server = setupServer(authTokenHandler, ...managerProfileHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  resetManagerProfileAndSecurityMockState();
  window.history.pushState({}, '', '/frontend_manager/manager_dashboard/profile_and_security');
});
afterEach(() => {
  server.resetHandlers();
  resetManagerProfileAndSecurityMockState();
  window.history.pushState({}, '', '/');
});
afterAll(() => server.close());

describe('Manager Profile user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    render(
      <ManagerProfileAndSecurityHarness>
        <ManagerProfileAndSecurityMain />
      </ManagerProfileAndSecurityHarness>,
    );
    expect(await screen.findByText('My Profile')).toBeInTheDocument();
  });

  it('loads profile data, sends UUIDv4 Idempotency-Key, and submits the RHF profile form through MSW', async () => {
    let capturedIdempotencyKey: string | null = null;
    server.use(
      http.patch(`*${MANAGER_PROFILE_AND_SECURITY_API.BASE}`, ({ request }) => {
        capturedIdempotencyKey = request.headers.get('Idempotency-Key');
        return undefined;
      }),
    );

    const user = userEvent.setup();
    render(
      <ManagerProfileAndSecurityHarness>
        <ManagerProfileAndSecurityMain />
      </ManagerProfileAndSecurityHarness>,
    );
    const name = await screen.findByLabelText('Full Name *');
    await user.clear(name);
    await user.type(name, 'Updated Manager');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByText('Updated Manager')).toBeInTheDocument();
    expect(capturedIdempotencyKey).toMatch(UUID_V4_PATTERN);
  });

  it('shows inline validation error and focuses invalid field when Full Name is too short', async () => {
    const user = userEvent.setup();
    render(
      <ManagerProfileAndSecurityHarness>
        <ManagerProfileAndSecurityMain />
      </ManagerProfileAndSecurityHarness>,
    );
    const name = await screen.findByLabelText('Full Name *');
    await user.clear(name);
    await user.type(name, 'A');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Full name must be at least 2 characters');
    await waitFor(() => expect(name).toHaveFocus());
  });

  it('proves module MSW supplies non-placeholder API data and updates password with data envelope', async () => {
    const response = await ManagerProfileAndSecurityApi.fetchProfile();
    expect(response.success).toBe(true);
    expect(response.data?.name).toBeTruthy();

    const passwordResponse = await ManagerProfileAndSecurityApi.updatePassword(
      { currentPassword: 'OldPassword1!', newPassword: 'NewPassword1!', confirmPassword: 'NewPassword1!' },
      crypto.randomUUID(),
    );
    expect(passwordResponse.success).toBe(true);
    expect(passwordResponse.data).toEqual({ updated: true });
  });

  it('renders the module error state from an MSW failure and recovers on Retry', async () => {
    let shouldFail = true;
    server.use(
      http.get(`*${MANAGER_PROFILE_AND_SECURITY_API.BASE}`, () => {
        if (shouldFail) {
          shouldFail = false;
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              errorCode: 'INTERNAL_ERROR',
              message: 'Simulated failure',
              data: null,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return undefined;
      }),
    );

    const user = userEvent.setup();
    render(
      <ManagerProfileAndSecurityHarness>
        <ManagerProfileAndSecurityMain />
      </ManagerProfileAndSecurityHarness>,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('Simulated failure');
    await user.click(screen.getByTestId('manager_profile-manager-profile-main-retry'));
    expect(await screen.findByText('My Profile')).toBeInTheDocument();
  });

  it('renders and submits the Security password change form when security tab is active', async () => {
    let capturedIdempotencyKey: string | null = null;
    server.use(
      http.patch(`*${MANAGER_PROFILE_AND_SECURITY_API.PASSWORD}`, ({ request }) => {
        capturedIdempotencyKey = request.headers.get('Idempotency-Key');
        return undefined;
      }),
    );

    window.history.pushState({}, '', '/frontend_manager/manager_dashboard/profile_and_security?view=security');
    const user = userEvent.setup();
    render(
      <ManagerProfileAndSecurityHarness>
        <ManagerProfileAndSecurityMain />
      </ManagerProfileAndSecurityHarness>,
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
      expect(capturedIdempotencyKey).toMatch(UUID_V4_PATTERN);
    });
  });

  it('maps server 400 validationErrors inline, reuses key on exact retry, and rotates key on draft change', async () => {
    const capturedKeys: Array<string | null> = [];
    let failCount = 2;

    server.use(
      http.patch(`*${MANAGER_PROFILE_AND_SECURITY_API.PASSWORD}`, ({ request }) => {
        capturedKeys.push(request.headers.get('Idempotency-Key'));
        if (failCount > 0) {
          failCount -= 1;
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
          statusCode: StatusCodes.OK,
          message: 'Password updated successfully',
          data: { updated: true },
        });
      }),
    );

    window.history.pushState({}, '', '/frontend_manager/manager_dashboard/profile_and_security?view=security');
    const user = userEvent.setup();
    render(
      <ManagerProfileAndSecurityHarness>
        <ManagerProfileAndSecurityMain />
      </ManagerProfileAndSecurityHarness>,
    );

    const securityTab = await screen.findByRole('tab', { name: 'Security' });
    if (securityTab.getAttribute('aria-selected') !== 'true') {
      await user.click(securityTab);
    }

    const currentInput = await screen.findByTestId('manager_profile-profile-managerprofilemain-input-change-password-0');
    await user.type(currentInput, 'WrongOld1!');
    await user.type(screen.getByTestId('manager_profile-profile-managerprofilemain-input-change-password-1'), 'NewPass123!');
    await user.type(screen.getByTestId('manager_profile-profile-managerprofilemain-input-change-password-2'), 'NewPass123!');

    const submitButton = screen.getByRole('button', { name: 'Update Password' });
    await user.click(submitButton);

    expect(await screen.findByText('Current password is incorrect')).toBeInTheDocument();
    expect(await screen.findByTestId('manager_profile-security-root-error')).toHaveTextContent('Password validation failed');

    await user.click(submitButton);
    await waitFor(() => expect(capturedKeys.length).toBe(2));
    expect(capturedKeys[0]).toMatch(UUID_V4_PATTERN);
    expect(capturedKeys[1]).toBe(capturedKeys[0]);

    await user.clear(currentInput);
    await user.type(currentInput, 'CorrectOld1!');
    await user.click(submitButton);
    await waitFor(() => expect(capturedKeys.length).toBe(3));
    expect(capturedKeys[2]).toMatch(UUID_V4_PATTERN);
    expect(capturedKeys[2]).not.toBe(capturedKeys[0]);
  });

  it('renders Hindi locale labels and localized validation errors cleanly', async () => {
    const user = userEvent.setup();
    render(
      <ManagerProfileAndSecurityHarness locale="hi" messages={hiMessages}>
        <ManagerProfileAndSecurityMain />
      </ManagerProfileAndSecurityHarness>,
    );
    expect(await screen.findByText('मेरी प्रोफ़ाइल')).toBeInTheDocument();
    const name = await screen.findByLabelText('पूरा नाम *');
    await user.clear(name);
    await user.type(name, 'अ');
    await user.click(screen.getByRole('button', { name: 'बदलाव सहेजें' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('पूरा नाम कम से कम 2 अक्षरों का होना चाहिए');
  });

  it('rejects invalid phone, password mismatch, and unchanged password with canonical 400 ApiFailure', async () => {
    const headers = { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() };

    const phoneRes = await fetch(`http://localhost${MANAGER_PROFILE_AND_SECURITY_API.BASE}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ name: 'Vikram Singh', phone: '123' }),
    });
    expect(phoneRes.status).toBe(StatusCodes.BAD_REQUEST);
    expect((await phoneRes.json()).errorCode).toBe('PROFILE.ACCOUNT.INVALID_PHONE');

    const mismatchRes = await fetch(`http://localhost${MANAGER_PROFILE_AND_SECURITY_API.PASSWORD}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ currentPassword: 'OldPassword1!', newPassword: 'NewPassword1!', confirmPassword: 'OtherPassword1!' }),
    });
    expect(mismatchRes.status).toBe(StatusCodes.BAD_REQUEST);
    expect((await mismatchRes.json()).errorCode).toBe('PROFILE.PASSWORD.MISMATCH');

    const sameRes = await fetch(`http://localhost${MANAGER_PROFILE_AND_SECURITY_API.PASSWORD}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ currentPassword: 'OldPassword1!', newPassword: 'OldPassword1!', confirmPassword: 'OldPassword1!' }),
    });
    expect(sameRes.status).toBe(StatusCodes.BAD_REQUEST);
    expect((await sameRes.json()).errorCode).toBe('PROFILE.PASSWORD.UNCHANGED');
  });
});
