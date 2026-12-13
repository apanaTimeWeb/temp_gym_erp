// SH01 compatibility regression: the profile consumes the reactive host session projection.
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SuperadminPlatformShellNavigationHeaderProfile } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/components/SuperadminPlatformShellNavigationHeaderProfile';
import { usePermissions } from '@/lib/usePermissions';

vi.mock('@/lib/usePermissions', () => ({ usePermissions: vi.fn() }));
vi.mock('@/lib/api', () => ({ logout: vi.fn() }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

const deny = (_capability: string) => false;

afterEach(() => vi.clearAllMocks());

describe('SH01 Superadmin header identity compatibility', () => {
  it('updates the displayed profile when a verified session projection becomes available', async () => {
    vi.mocked(usePermissions).mockReturnValue({ user: null, can: deny });
    const { rerender } = render(<SuperadminPlatformShellNavigationHeaderProfile />);
    expect(screen.getByText('ui.superadmin_fallback_title')).toBeInTheDocument();

    vi.mocked(usePermissions).mockReturnValue({
      user: { id: 'session-user', name: 'Verified Session Profile', email: 'profile@example.test', role: 'SUPERADMIN' },
      can: deny,
    });
    rerender(<SuperadminPlatformShellNavigationHeaderProfile />);
    await waitFor(() => expect(screen.getByText('Verified Session Profile')).toBeInTheDocument());

    vi.mocked(usePermissions).mockReturnValue({ user: null, can: deny });
    rerender(<SuperadminPlatformShellNavigationHeaderProfile />);
    expect(screen.queryByText('Verified Session Profile')).not.toBeInTheDocument();
    expect(screen.getByText('ui.superadmin_fallback_title')).toBeInTheDocument();
  });
});
