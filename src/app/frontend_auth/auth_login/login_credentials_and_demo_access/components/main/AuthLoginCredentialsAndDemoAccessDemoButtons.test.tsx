// RESPONSIBILITY: Verifies GymSmartLogin quick-access demo role buttons and mounted server demo_login envelope compliance.
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleMockApiRequest } from '@/lib/mockApiHandler';
import { NextRequest } from 'next/server';
import { AuthSessionResponseSchema } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/schemas/AuthLoginCredentialsAndDemoAccessSchema';

vi.mock('@/components/ThemeToggle', () => ({
  ThemeToggle: () => <button type="button">Theme</button>,
}));

vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    <span role="img" aria-label={props.alt ?? ''} data-src={typeof props.src === 'string' ? props.src : ''} className={props.className} />
  ),
}));

describe('GymSmartLogin demo role buttons & mounted server demo_login contract', () => {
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

  it('issues valid server-owned HttpOnly demo sessions for all four roles without browser mock identity', async () => {
    vi.stubEnv('AUTH_DEMO_MODE', 'true');
    const { POST } = await import('@/app/frontend_auth/auth/demo_login/route');
    for (const role of ['SUPERADMIN', 'ADMIN', 'MANAGER', 'TRAINER'] as const) {
      const options = { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() }, body: JSON.stringify({ role }) };
      expect(handleMockApiRequest('/frontend_auth/auth/demo_login', options)).toBeNull();
      const response = await POST(new NextRequest('http://localhost/frontend_auth/auth/demo_login', options));
      expect(response.status).toBe(200);
      const raw: unknown = await response.json();
      const parsed = AuthSessionResponseSchema.parse(raw);
      expect(parsed.success).toBe(true);
      if (!parsed.success) throw new Error('Expected server demo success');
      expect(parsed.data?.role).toBe(role);
      const access = response.cookies.get('gymsmart_token');
      const refresh = response.cookies.get('gymsmart_refresh_token');
      expect(access?.httpOnly).toBe(true);
      expect(refresh?.httpOnly).toBe(true);
      expect(JSON.stringify(raw)).not.toContain(access!.value);
      expect(JSON.stringify(raw)).not.toContain(refresh!.value);
    }
    expect(localStorage.getItem('gymsmart_token')).toBeNull();
  });

  it('rejects demo issuance in production even when the demo environment flag is set', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('AUTH_DEMO_MODE', 'true');
    const { POST } = await import('@/app/frontend_auth/auth/demo_login/route');
    const response = await POST(new NextRequest('http://localhost/frontend_auth/auth/demo_login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() }, body: JSON.stringify({ role: 'SUPERADMIN' }) }));
    expect(response.status).toBe(404);
    expect(response.cookies.get('gymsmart_token')).toBeUndefined();
    expect(await response.json()).toMatchObject({ success: false, data: null });
  });
});
