import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SuperadminAccountSecurityForm from '@/app/frontend_superadmin/superadmin_account/account_security/components/security_form/SuperadminAccountSecurityForm';
import type { SuperadminAccountProfileData } from '@/app/frontend_superadmin/superadmin_account/account_security/types/superadmin_account_security.types';
import { createSuperadminAccountSecurityFormApiError } from '@/app/frontend_superadmin/superadmin_account/account_security/utils/SuperadminAccountSecurityFormApiErrors';

const mockConfirm = vi.fn();

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/components/ui/Feedback/ConfirmProvider', () => ({
  useConfirm: () => ({ confirm: mockConfirm }),
}));
vi.mock(
  '@/app/frontend_superadmin/superadmin_account/account_security/hooks/useSuperadminAccountSecurityUnsavedChangesGuard',
  () => ({
    useSuperadminAccountSecurityUnsavedChangesGuard: vi.fn(),
  }),
);

describe('SuperadminAccountSecurityForm', () => {
  const baseProfile: SuperadminAccountProfileData = {
    id: 'sa-1',
    name: 'Aarav Sharma',
    email: 'aarav@gym.test',
    phone: '+919999999999',
    role: 'SUPERADMIN',
    twoFactorEnabled: false,
    lastLoginAt: '2026-01-01T00:00:00.000Z',
    createdAt: '2025-01-01T00:00:00.000Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockConfirm.mockResolvedValue(true);
  });

  it('keeps submit clickable when empty, shows inline errors with aria-invalid, and focuses first invalid field', async () => {
    const user = userEvent.setup();
    const onSavePassword = vi.fn();

    render(
      <SuperadminAccountSecurityForm
        profile={baseProfile}
        isSavingPassword={false}
        isTogglingTwoFA={false}
        onSavePassword={onSavePassword}
        onToggle2FA={vi.fn()}
      />,
    );

    const submitButton = screen.getByTestId('superadmin_account_security-password-submit');
    expect(submitButton).toBeEnabled();

    await user.click(submitButton);

    expect(await screen.findByTestId('superadmin_account_security-password-error-0')).toBeInTheDocument();
    const currentPasswordInput = screen.getByTestId('superadmin_account_security-password-field-0');
    expect(currentPasswordInput).toHaveAttribute('aria-invalid', 'true');
    expect(currentPasswordInput).toHaveFocus();
    expect(onSavePassword).not.toHaveBeenCalled();
  });

  it('validates password confirmation match and toggles visibility with Eye buttons', async () => {
    const user = userEvent.setup();

    render(
      <SuperadminAccountSecurityForm
        profile={baseProfile}
        isSavingPassword={false}
        isTogglingTwoFA={false}
        onSavePassword={vi.fn()}
        onToggle2FA={vi.fn()}
      />,
    );

    const currentInput = screen.getByTestId('superadmin_account_security-password-field-0');
    const toggleBtn = screen.getByTestId('superadmin_account_security-password-toggle-0');
    expect(currentInput).toHaveAttribute('type', 'password');
    await user.click(toggleBtn);
    expect(currentInput).toHaveAttribute('type', 'text');

    await user.type(currentInput, 'OldPassword123!');
    await user.type(screen.getByTestId('superadmin_account_security-password-field-1'), 'NewPassword123!');
    await user.type(screen.getByTestId('superadmin_account_security-password-field-2'), 'MismatchPassword!');
    await user.click(screen.getByTestId('superadmin_account_security-password-submit'));

    expect(await screen.findByTestId('superadmin_account_security-password-error-2')).toHaveTextContent(
      'ui.passwords_do_not_match',
    );
  });

  it('maps server 400 validationErrors inline onto matching password fields', async () => {
    const user = userEvent.setup();
    const onSavePassword = vi.fn().mockRejectedValue(
      createSuperadminAccountSecurityFormApiError({
        message: 'Invalid password',
        validationErrors: [{ field: 'currentPassword', message: 'Backend says current password is wrong' }],
      }),
    );

    render(
      <SuperadminAccountSecurityForm
        profile={baseProfile}
        isSavingPassword={false}
        isTogglingTwoFA={false}
        onSavePassword={onSavePassword}
        onToggle2FA={vi.fn()}
      />,
    );

    await user.type(screen.getByTestId('superadmin_account_security-password-field-0'), 'OldPassword123!');
    await user.type(screen.getByTestId('superadmin_account_security-password-field-1'), 'NewPassword123!');
    await user.type(screen.getByTestId('superadmin_account_security-password-field-2'), 'NewPassword123!');
    await user.click(screen.getByTestId('superadmin_account_security-password-submit'));

    expect(await screen.findByTestId('superadmin_account_security-password-error-0')).toHaveTextContent(
      'Backend says current password is wrong',
    );
  });

  it('requires password inline before toggling 2FA and confirms before disabling active 2FA', async () => {
    const user = userEvent.setup();
    const onToggle2FA = vi.fn().mockResolvedValue(undefined);

    render(
      <SuperadminAccountSecurityForm
        profile={{ ...baseProfile, twoFactorEnabled: true }}
        isSavingPassword={false}
        isTogglingTwoFA={false}
        onSavePassword={vi.fn()}
        onToggle2FA={onToggle2FA}
      />,
    );

    const toggle2FAButton = screen.getByTestId('superadmin_account_security-2fa-submit');
    await user.click(toggle2FAButton);
    expect(screen.getByTestId('superadmin_account_security-2fa-password-error')).toHaveTextContent(
      'ui.2fa_password_required',
    );
    expect(mockConfirm).not.toHaveBeenCalled();

    const twoFAInput = screen.getByTestId('superadmin_account_security-2fa-password-input');
    await user.type(twoFAInput, 'CurrentPassword123!');

    mockConfirm.mockResolvedValueOnce(false);
    await user.click(toggle2FAButton);
    expect(mockConfirm).toHaveBeenCalledTimes(1);
    expect(onToggle2FA).not.toHaveBeenCalled();

    mockConfirm.mockResolvedValueOnce(true);
    await user.click(toggle2FAButton);
    await waitFor(() => {
      expect(onToggle2FA).toHaveBeenCalledWith({
        enabled: false,
        password: 'CurrentPassword123!',
      });
    });
  });

  it('rejects weak passwords lacking complexity before calling onSavePassword (BUG-0328)', async () => {
    const user = userEvent.setup();
    const onSavePassword = vi.fn();

    render(
      <SuperadminAccountSecurityForm
        profile={baseProfile}
        isSavingPassword={false}
        isTogglingTwoFA={false}
        onSavePassword={onSavePassword}
        onToggle2FA={vi.fn()}
      />,
    );

    await user.type(screen.getByTestId('superadmin_account_security-password-field-0'), 'OldPassword123!');
    await user.type(screen.getByTestId('superadmin_account_security-password-field-1'), 'weakpassword');
    await user.type(screen.getByTestId('superadmin_account_security-password-field-2'), 'weakpassword');
    await user.click(screen.getByTestId('superadmin_account_security-password-submit'));

    expect(await screen.findByTestId('superadmin_account_security-password-error-1')).toHaveTextContent(
      'ui.new_password_complexity',
    );
    expect(onSavePassword).not.toHaveBeenCalled();
  });

  it('fails closed when disabling 2FA confirmation dialog rejects', async () => {
    const user = userEvent.setup();
    const onToggle2FA = vi.fn().mockResolvedValue(undefined);

    render(
      <SuperadminAccountSecurityForm
        profile={{ ...baseProfile, twoFactorEnabled: true }}
        isSavingPassword={false}
        isTogglingTwoFA={false}
        onSavePassword={vi.fn()}
        onToggle2FA={onToggle2FA}
      />,
    );

    await user.type(screen.getByTestId('superadmin_account_security-2fa-password-input'), 'CurrentPassword123!');
    mockConfirm.mockRejectedValueOnce(new Error('dialog failed'));
    await user.click(screen.getByTestId('superadmin_account_security-2fa-submit'));

    expect(await screen.findByRole('alert')).toHaveTextContent('ui.action_failed_retry');
    expect(onToggle2FA).not.toHaveBeenCalled();
  });
});
