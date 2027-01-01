import { zodResolver } from '@hookform/resolvers/zod';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SuperadminAffiliatesAffiliateModal } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/affiliates_management_modals/SuperadminAffiliatesManagementAffiliateModal';
import { AffiliateSchema } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/schemas/superadmin_affiliates_management_types.schemas';
import type { AffiliateFormData } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management.types';

const confirmMock = vi.fn();

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/components/ui/Feedback/ConfirmProvider', () => ({
  useConfirm: () => ({ confirm: confirmMock }),
}));
vi.mock(
  '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/hooks/useSuperadminAffiliatesManagementUnsavedChangesGuard',
  () => ({
    useSuperadminAffiliatesManagementUnsavedChangesGuard: vi.fn(),
  }),
);

function ModalTestWrapper({
  onSubmit = vi.fn(),
  onClose = vi.fn(),
}: {
  onSubmit?: (data: AffiliateFormData) => void;
  onClose?: () => void;
}) {
  const form = useForm<AffiliateFormData>({
    resolver: zodResolver(AffiliateSchema),
    defaultValues: { name: '', email: '', referralCode: '', commissionRate: 10, payoutDetails: '' },
  });

  return (
    <SuperadminAffiliatesAffiliateModal
      isOpen
      onClose={onClose}
      form={form}
      onSubmit={onSubmit}
      isEdit={false}
      isMutating={false}
    />
  );
}

describe('SuperadminAffiliatesManagementAffiliateModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    confirmMock.mockResolvedValue(true);
  });

  it('keeps submit clickable when empty, announces field errors with aria-invalid, and focuses first invalid field', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<ModalTestWrapper onSubmit={onSubmit} />);

    const submitButton = screen.getByTestId(
      'superadmin_affiliates-superadmin-affiliates-affiliate-modal-affiliates-affiliate-modal-action3',
    );
    expect(submitButton).toBeEnabled();

    await user.click(submitButton);

    const nameInput = screen.getByTestId(
      'superadmin_affiliates-superadmin-affiliates-affiliate-modal-affiliates-affiliate-modal-control',
    );
    expect(await screen.findByText('ui.validation_name_min_2')).toBeInTheDocument();
    expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    expect(nameInput).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('prompts confirmation before closing when form has unsaved edits', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(<ModalTestWrapper onClose={onClose} />);

    const nameInput = screen.getByTestId(
      'superadmin_affiliates-superadmin-affiliates-affiliate-modal-affiliates-affiliate-modal-control',
    );
    await user.type(nameInput, 'Fit Partners');

    confirmMock.mockResolvedValueOnce(false);
    await user.click(
      screen.getByTestId(
        'superadmin_affiliates-superadmin-affiliates-affiliate-modal-affiliates-affiliate-modal-cancel',
      ),
    );
    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    confirmMock.mockResolvedValueOnce(true);
    await user.click(
      screen.getByTestId(
        'superadmin_affiliates-superadmin-affiliates-affiliate-modal-affiliates-affiliate-modal-cancel',
      ),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
