"use client";
// RESPONSIBILITY: Accessible RHF + Zod modal for creating and editing gym branches with idempotency and dirty-close guard.
// DATA FLOW: Toolbar/Card trigger → FormModal → AdminBranchesMutations → API (Idempotency-Key) → cache invalidate + close.

import { useEffect, useRef, useState } from 'react';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Building2, Loader2, X } from 'lucide-react';
import AdminGymsBranchesDirectoryFormFields from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/form_modal/AdminGymsBranchesDirectoryFormFields';
import {
  DEFAULT_BRANCH_CURRENCY_CODE,
  DEFAULT_BRANCH_TIMEZONE,
} from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/constants/AdminGymsBranchesDirectoryConstants';
import { useAdminBranchesLogic } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/hooks/useAdminGymsBranchesDirectoryLogic';
import { useAdminBranchesMutations } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/hooks/useAdminGymsBranchesDirectoryMutations';
import {
  branchFormSchema,
  type BranchFormValues,
} from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/schemas/AdminGymsBranchesDirectorySchemas';
import { applyAdminGymsBranchesDirectoryApiValidationErrors } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectoryApiResponse';
import { createBranchIdempotencyKey } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectoryIdempotency';
import { getSafeBranchesDirectoryErrorMessage } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectorySafeError';
import type { Branch } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryTypes';

function buildInitialValues(mode: 'create' | 'edit', branch: Branch | null): BranchFormValues {
  if (mode === 'edit' && branch) {
    return {
      name: branch.name,
      code: branch.branchCode ?? '',
      gstNumber: branch.gstNumber ?? '',
      phone: branch.contactPhone ?? '',
      email: branch.contactEmail ?? '',
      address: branch.address ?? '',
      city: branch.city ?? '',
      state: branch.state ?? '',
      openingTime: branch.openingTime ?? '',
      closingTime: branch.closingTime ?? '',
      maxCapacity: branch.maxCapacity !== undefined ? String(branch.maxCapacity) : '',
      timezone: branch.timezone || DEFAULT_BRANCH_TIMEZONE,
      currency: branch.currency || DEFAULT_BRANCH_CURRENCY_CODE,
      isPrimary: Boolean(branch.isPrimary),
    };
  }
  return {
    name: '', code: '', gstNumber: '', phone: '', email: '', address: '',
    city: '', state: '', openingTime: '', closingTime: '', maxCapacity: '',
    timezone: DEFAULT_BRANCH_TIMEZONE, currency: DEFAULT_BRANCH_CURRENCY_CODE, isPrimary: false,
  };
}

function nullableString(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

const FORM_DIALOG_ID = 'admin-branches-form-dialog';

function focusFirstInvalidField(fieldErrors: FieldErrors<BranchFormValues>): void {
  const firstKey = Object.keys(fieldErrors)[0];
  const dialogEl = document.getElementById(FORM_DIALOG_ID);
  if (!firstKey || !dialogEl) return;
  const target = dialogEl.querySelector<HTMLElement>(`[name="${firstKey}"]`);
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.focus();
  }
}

function BranchFormModalContent({
  mode,
  branch,
  isEditingDetailPending,
  onClose,
}: {
  mode: 'create' | 'edit';
  branch: Branch | null;
  isEditingDetailPending: boolean;
  onClose: () => void;
}) {
  const t = useTranslations();
  const { createMutation, updateMutation } = useAdminBranchesMutations();
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const idempotencyKeyRef = useRef<string | null>(null);
  const lastPayloadSigRef = useRef<string | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const { register, handleSubmit, reset, setError, getValues, formState: { errors, isDirty } } =
    useForm<BranchFormValues>({
      resolver: zodResolver(branchFormSchema),
      defaultValues: buildInitialValues(mode, branch),
    });

  // Synchronizes late-arriving edit details without wiping local edits already started by the admin.
  useEffect(() => {
    if (mode === 'edit' && branch && !isDirty) {
      reset(buildInitialValues('edit', branch));
    }
  }, [mode, branch, isDirty, reset]);

  // Captures opener element on mount and restores focus cleanly when dialog unmounts.
  useEffect(() => {
    if (document.activeElement instanceof HTMLElement) {
      openerRef.current = document.activeElement;
    }
    return () => {
      openerRef.current?.focus();
    };
  }, []);

  // Warns on accidental browser close/reload when the form has unsaved edits.
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Handles Escape key dismissal respecting dirty state and active mutations.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        event.preventDefault();
        if (isDirty) setConfirmDiscard(true);
        else onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isDirty, isSubmitting, onClose]);

  const requestClose = () => {
    if (isSubmitting) return;
    if (isDirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  };

  const handleValidSubmit = async (values: BranchFormValues) => {
    const maxCapacity = values.maxCapacity.trim() ? Number(values.maxCapacity.trim()) : null;
    const commonPayload = {
      name: values.name.trim(),
      code: values.code.trim().toUpperCase(),
      gstNumber: nullableString(values.gstNumber),
      phone: nullableString(values.phone),
      email: nullableString(values.email),
      address: nullableString(values.address),
      city: nullableString(values.city),
      state: nullableString(values.state),
      openingTime: nullableString(values.openingTime),
      closingTime: nullableString(values.closingTime),
      maxCapacity,
      timezone: values.timezone.trim(),
      isPrimary: values.isPrimary,
    };
    const payloadSig = JSON.stringify({ mode, id: branch?.id ?? null, ...commonPayload, currency: values.currency });
    if (!idempotencyKeyRef.current || lastPayloadSigRef.current !== payloadSig) {
      idempotencyKeyRef.current = createBranchIdempotencyKey();
      lastPayloadSigRef.current = payloadSig;
    }
    try {
      if (mode === 'create') {
        await createMutation.mutateAsync({
          payload: { ...commonPayload, currency: values.currency.trim().toUpperCase() },
          idempotencyKey: idempotencyKeyRef.current,
        });
      } else if (branch) {
        await updateMutation.mutateAsync({
          branchId: branch.id,
          payload: commonPayload,
          idempotencyKey: idempotencyKeyRef.current,
        });
      }
      idempotencyKeyRef.current = null;
      lastPayloadSigRef.current = null;
      onClose();
    } catch (error) {
      const mapped = applyAdminGymsBranchesDirectoryApiValidationErrors(error, getValues(), setError);
      if (!mapped) {
        setError('root', {
          type: 'server',
          message: getSafeBranchesDirectoryErrorMessage(
            error,
            t(mode === 'create' ? 'branches.modal.create_error' : 'branches.modal.update_error'),
          ),
        });
      }
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4">
      <button type="button" aria-label={t('branches.modal.close_aria')} onClick={requestClose} className="fixed inset-0 z-30 cursor-default bg-overlay-backdrop backdrop-blur-sm motion-safe:transition-opacity motion-safe:duration-base" />
      <div id={FORM_DIALOG_ID} role="dialog" aria-modal="true" aria-labelledby="admin-branches-form-title" className="relative z-30 flex max-h-dialog-mobile w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-overlay shadow-dialog md:max-h-dialog-desktop" data-testid="admin_branches-form-modal">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary"><Building2 size={18} strokeWidth={2} aria-hidden="true" /></div>
            <div className="min-w-0">
              <h2 id="admin-branches-form-title" className="text-base font-bold text-text-primary">{t(mode === 'create' ? 'branches.modal.create_title' : 'branches.modal.edit_title')}</h2>
              <p className="mt-0.5 text-xs text-secondary">{t(mode === 'create' ? 'branches.modal.create_subtitle' : 'branches.modal.edit_subtitle')}</p>
            </div>
          </div>
          <button type="button" onClick={requestClose} aria-label={t('branches.modal.close_aria')} disabled={isSubmitting} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg bg-input text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base" data-testid="admin_branches-form-close">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(event) => void handleSubmit(handleValidSubmit, focusFirstInvalidField)(event)} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
            {isEditingDetailPending && !branch ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-secondary">
                <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
                <span>{t('branches.modal.loading_branch')}</span>
              </div>
            ) : (
              <>
                {errors.root?.message && (
                  <div role="alert" className="mb-4 rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text" data-testid="admin_branches-form-root-error">{errors.root.message}</div>
                )}
                {confirmDiscard && (
                  <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning bg-warning-bg px-3 py-2 text-xs text-warning-text">
                    <span>{t('branches.modal.discard_confirm')}</span>
                    <button type="button" onClick={onClose} className="min-h-11 rounded-lg bg-danger px-3 py-1.5 text-xs font-semibold text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">{t('branches.modal.cancel')}</button>
                  </div>
                )}
                <AdminGymsBranchesDirectoryFormFields mode={mode} register={register} errors={errors} />
              </>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border p-4 sm:p-5">
            <button type="button" onClick={requestClose} disabled={isSubmitting} className="min-h-11 min-w-24 rounded-lg border border-border bg-input px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base" data-testid="admin_branches-form-cancel">{t('branches.modal.cancel')}</button>
            <button type="submit" disabled={isSubmitting} className="inline-flex min-h-11 min-w-32 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:opacity-60 motion-safe:transition-colors motion-safe:duration-base" data-testid="admin_branches-form-submit">
              {isSubmitting && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
              <span>{isSubmitting ? t('branches.modal.saving') : t(mode === 'create' ? 'branches.modal.submit_create' : 'branches.modal.submit_edit')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Keyed modal wrapper resetting form/discard state automatically per create or edit target. */
export default function AdminGymsBranchesDirectoryFormModal() {
  const { formModalMode, editingBranch, isEditingDetailPending, closeFormModal } = useAdminBranchesLogic();
  if (!formModalMode) return null;
  const modalKey = formModalMode === 'create' ? 'create' : `edit:${editingBranch?.id ?? 'pending'}`;
  return (
    <BranchFormModalContent
      key={modalKey}
      mode={formModalMode}
      branch={editingBranch}
      isEditingDetailPending={isEditingDetailPending}
      onClose={closeFormModal}
    />
  );
}
