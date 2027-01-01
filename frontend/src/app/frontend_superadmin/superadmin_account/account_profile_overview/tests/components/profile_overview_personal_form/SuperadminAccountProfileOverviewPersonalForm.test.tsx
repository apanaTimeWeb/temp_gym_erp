import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

import SuperadminAccountProfileOverviewPersonalForm from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/components/profile_overview_personal_form/SuperadminAccountProfileOverviewPersonalForm';
import enMessages from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/locales/superadmin_account_profile_overview_en.json';
import { createSuperadminAccountProfileOverviewFormApiError } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/utils/SuperadminAccountProfileOverviewFormApiErrors';
import { ConfirmProvider } from '@/components/ui/Feedback/ConfirmProvider';

import type { SuperadminAccountProfileData } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/types/superadmin_account_profile_overview.types';

const baseProfile: SuperadminAccountProfileData = {
  id: 'sa_1',
  name: 'Satya Nadella',
  email: 'satya@apnatime.com',
  phone: '+91 9876543210',
  timezone: 'Asia/Kolkata',
  language: 'en',
  role: 'SUPERADMIN',
  twoFactorEnabled: false,
  lastLoginAt: '2026-09-17T17:00:00.000Z',
  createdAt: '2025-01-01T00:00:00.000Z',
};

function renderPersonalForm(onSave = vi.fn().mockResolvedValue(undefined), isSaving = false) {
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <ConfirmProvider>
        <SuperadminAccountProfileOverviewPersonalForm profile={baseProfile} isSaving={isSaving} onSave={onSave} />
      </ConfirmProvider>
    </NextIntlClientProvider>,
  );
}

describe('SuperadminAccountProfileOverviewPersonalForm', () => {
  it('keeps Save clickable on invalid input, exposes aria-invalid, and focuses the first invalid field', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    renderPersonalForm(onSave);

    const nameInput = screen.getByLabelText(/full name/i);
    await user.clear(nameInput);
    const saveButton = screen.getByRole('button', { name: /save changes/i });
    expect(saveButton).not.toBeDisabled();

    await user.click(saveButton);

    await waitFor(() => {
      expect(nameInput).toHaveAttribute('aria-invalid', 'true');
      expect(nameInput).toHaveFocus();
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 2 non-space characters/i);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('sanitizes disallowed characters in the phone input on change', () => {
    renderPersonalForm();
    const phoneInput = screen.getByLabelText(/phone number/i) as HTMLInputElement;
    fireEvent.change(phoneInput, { target: { value: '+91abc98765!@#43210' } });
    expect(phoneInput.value).toBe('+919876543210');
  });

  it('maps server 400 validationErrors directly onto the corresponding field', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockRejectedValue(
      createSuperadminAccountProfileOverviewFormApiError({
        message: 'Validation failed',
        statusCode: StatusCodes.BAD_REQUEST,
        validationErrors: [{ field: 'phone', message: 'Phone number already in use' }],
      }),
    );
    renderPersonalForm(onSave);

    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/phone number/i)).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByText('Phone number already in use')).toBeInTheDocument();
    });
  });
});
