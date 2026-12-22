import React from 'react';

import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it } from 'vitest';

import enMessages from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/locales/superadmin_platform_shell_layout_en.json';
import hiMessages from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/locales/superadmin_platform_shell_layout_hi.json';
import SuperadminPlatformShellLayoutNotFound from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/not-found';

describe('SuperadminPlatformShellLayoutNotFound', () => {
  it('renders canonical role recovery link and localized copy in EN and HI', () => {
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminPlatformShellLayoutNotFound />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('heading', { level: 1, name: enMessages.SuperadminPlatformShellLayoutStyles.ui.page_not_found_title })).toBeInTheDocument();
    const backLink = screen.getByTestId('SuperadminPlatformShellLayoutStyles-not-found-back');
    expect(backLink).toHaveAttribute('href', '/frontend_superadmin');
    expect(backLink).toHaveTextContent(enMessages.SuperadminPlatformShellLayoutStyles.ui.back_to_module);

    rerender(
      <NextIntlClientProvider locale="hi" messages={hiMessages}>
        <SuperadminPlatformShellLayoutNotFound />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('heading', { level: 1, name: hiMessages.SuperadminPlatformShellLayoutStyles.ui.page_not_found_title })).toBeInTheDocument();
    expect(screen.getByTestId('SuperadminPlatformShellLayoutStyles-not-found-back')).toHaveTextContent(hiMessages.SuperadminPlatformShellLayoutStyles.ui.back_to_module);
  });
});
