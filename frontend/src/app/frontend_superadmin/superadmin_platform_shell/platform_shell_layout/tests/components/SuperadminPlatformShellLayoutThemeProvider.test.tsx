import React from 'react';

import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { SuperadminPlatformShellLayoutThemeProvider, useSuperadminTheme } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/components/SuperadminPlatformShellLayoutThemeProvider';

function ThemeReader() {
  const { theme } = useSuperadminTheme();
  return <span data-testid="theme-value">{theme}</span>;
}

afterEach(() => {
  document.documentElement.classList.remove('dark');
});

describe('SuperadminPlatformShellLayoutThemeProvider', () => {
  it('observes the document root dark class as the single theme authority', async () => {
    document.documentElement.classList.add('dark');
    render(
      <SuperadminPlatformShellLayoutThemeProvider>
        <ThemeReader />
      </SuperadminPlatformShellLayoutThemeProvider>,
    );

    expect(screen.getByTestId('theme-value')).toHaveTextContent('dark');

    await act(async () => {
      document.documentElement.classList.remove('dark');
    });
    await waitFor(() => {
      expect(screen.getByTestId('theme-value')).toHaveTextContent('light');
    });
  });
});
