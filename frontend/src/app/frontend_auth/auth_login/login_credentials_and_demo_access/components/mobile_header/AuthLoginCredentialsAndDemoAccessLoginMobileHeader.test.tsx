import { render, screen } from '@testing-library/react';

import { describe, expect, it, vi } from 'vitest';

import AuthLoginMobileHeader from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/mobile_header/AuthLoginCredentialsAndDemoAccessLoginMobileHeader';



vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ alt }: { src: string; alt?: string }) => <img alt={alt ?? ''} />,
}));

describe('AuthLoginMobileHeader', () => {
  it('renders the mobile brand identity without owning authentication behavior', () => {
    render(<AuthLoginMobileHeader />);
    expect(screen.getByText('BRAND')).toBeInTheDocument();
    expect(screen.getByAltText('BRAND')).toBeInTheDocument();
  });
});
