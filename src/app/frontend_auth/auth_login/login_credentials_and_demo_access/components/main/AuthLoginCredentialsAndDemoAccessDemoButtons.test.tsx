// RESPONSIBILITY: Verifies GymSmartLogin quick-access demo role buttons and demo_login mock envelope compliance.
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleMockApiRequest } from '@/lib/mockApiHandler';
import { AuthSessionResponseSchema } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/schemas/AuthLoginCredentialsAndDemoAccessSchema';

vi.mock('@/components/ThemeToggle', () => ({
  ThemeToggle: () => <button type="button">Theme</button>,
}));

vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img alt={props.alt ?? ''} {...props} />,
}));

describe('GymSmartLogin demo role buttons & mock demo_login contract', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    localStorage.clear();
  });

  it('invokes onDemoLogin for Superadmin, Admin, Manager, and Trainer instead of failing when env credentials are unset', async () => {
    const { default: GymSmartLogin } = await import('@/components/gymsmart/GymSmartLogin');
    const onDemoLogin = vi.fn().mockResolvedValue(undefined);

    for (const role of ['superadmin', 'admin', 'manager', 'trainer'] as const) {
      const { unmount } = render(<GymSmartLogin onDemoLogin={onDemoLogin} />);
      fireEvent.click(screen.getByTestId(`auth_login-autofill-${role}`));
      await waitFor(() => expect(onDemoLogin).toHaveBeenCalledWith(role));
      expect(screen.queryByText('Local test credentials for this role are not configured.')).toBeNull();
      unmount();
    }
  });

  it('produces valid AuthSessionResponseSchema envelopes for all 4 demo roles in mockApiHandler', async () => {
    for (const role of ['SUPERADMIN', 'ADMIN', 'MANAGER', 'TRAINER'] as const) {
      const res = handleMockApiRequest('/frontend_auth/auth/demo_login', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      expect(res).not.toBeNull();
      const rawJson = await res!.json!();
      const parsed = AuthSessionResponseSchema.safeParse(rawJson);
      expect(parsed.success).toBe(true);
      if (parsed.success && parsed.data.success) {
        expect(parsed.data.data?.role).toBe(role);
      }
    }
  });
});
