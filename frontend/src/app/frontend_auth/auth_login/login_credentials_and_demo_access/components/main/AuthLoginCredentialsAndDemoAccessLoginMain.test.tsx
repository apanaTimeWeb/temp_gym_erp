import { render, screen } from '@testing-library/react';

import { describe, expect, it, vi } from 'vitest';

import AuthLoginMain from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/main/AuthLoginCredentialsAndDemoAccessLoginMain';


import type { ReactNode } from 'react';



vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock('@/app/frontend_auth/auth_login/login_credentials_and_demo_access/hooks/useAuthLoginCredentialsAndDemoAccessLoginMutation', () => ({
  useAuthLoginMutation: () => ({
    isPending: false,
    variables: undefined,
    mutateCredentials: vi.fn(),
    mutateDemoRole: vi.fn(),
  }),
}));
vi.mock('@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/error_boundary/AuthLoginCredentialsAndDemoAccessLoginErrorBoundary', () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock('@/components/gymsmart/GymSmartLogin', () => ({
  default: ({ homeHref, ribbonSrc, showQuickAccess }: { homeHref?: string; ribbonSrc?: string; showQuickAccess?: boolean }) => (
    <div data-testid="auth_login-gymsmart-login" data-home={homeHref} data-ribbon={ribbonSrc} data-demo={String(showQuickAccess)} />
  ),
}));


describe('AuthLoginMain', () => {
  it('renders GymSmartLogin wired with the ERP home route, ribbon asset, and demo gate within the error boundary', () => {
    render(<AuthLoginMain />);
    const el = screen.getByTestId('auth_login-gymsmart-login');
    expect(el).toHaveAttribute('data-home', '/');
    expect(el).toHaveAttribute('data-ribbon', '/images/gymsmart-ribbon.png');
    expect(el).toHaveAttribute('data-demo', 'false');
  });
});
