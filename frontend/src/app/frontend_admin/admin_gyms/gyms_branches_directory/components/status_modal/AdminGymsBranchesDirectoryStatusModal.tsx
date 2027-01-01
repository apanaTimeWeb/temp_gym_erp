"use client";
// RESPONSIBILITY: Accessible confirmation dialog for activating or deactivating a branch (no window.confirm).
// DATA FLOW: Card toggle button → StatusModal → useAdminBranchesMutations (with Idempotency-Key) → API → cache invalidate.

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react';
import { BRANCH_FORM_LIMITS } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/constants/AdminGymsBranchesDirectoryConstants';
import { useAdminBranchesLogic } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/hooks/useAdminGymsBranchesDirectoryLogic';
import { useAdminBranchesMutations } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/hooks/useAdminGymsBranchesDirectoryMutations';
import { createBranchIdempotencyKey } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectoryIdempotency';
import { getSafeBranchesDirectoryErrorMessage } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectorySafeError';
import type { Branch } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryTypes';

function StatusModalContent({ branch, onClose }: { branch: Branch; onClose: () => void }) {
  const t = useTranslations();
  const { statusMutation } = useAdminBranchesMutations();
  const [reason, setReason] = useState('');
  const [serverError, setServerError] = useState<string | null>(null);
  const idempotencyKeyRef = useRef<string | null>(null);
  const lastSigRef = useRef<string | null>(null);

  const isDeactivating = branch.status === 'active';
  const targetStatus = isDeactivating ? 'INACTIVE' : 'ACTIVE';

  // Closes modal cleanly on Escape when no mutation is in flight.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !statusMutation.isPending) {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [statusMutation.isPending, onClose]);

  const handleConfirm = async () => {
    setServerError(null);
    const trimmedReason = reason.trim();
    if (trimmedReason.length > BRANCH_FORM_LIMITS.REASON_MAX) {
      setServerError(t('branches.status_modal.reason_max'));
      return;
    }
    const sig = `${branch.id}:${targetStatus}:${trimmedReason}`;
    if (!idempotencyKeyRef.current || lastSigRef.current !== sig) {
      idempotencyKeyRef.current = createBranchIdempotencyKey();
      lastSigRef.current = sig;
    }
    try {
      await statusMutation.mutateAsync({
        branchId: branch.id,
        payload: { status: targetStatus, reason: trimmedReason || null },
        idempotencyKey: idempotencyKeyRef.current,
      });
      onClose();
    } catch (err) {
      setServerError(getSafeBranchesDirectoryErrorMessage(err, t('branches.status_modal.error')));
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4">
      <button type="button" aria-label={t('branches.status_modal.close_aria')} onClick={() => !statusMutation.isPending && onClose()} className="fixed inset-0 z-30 cursor-default bg-overlay-backdrop backdrop-blur-sm motion-safe:transition-opacity motion-safe:duration-base" />
      <div role="dialog" aria-modal="true" aria-labelledby="admin-branches-status-title" className="relative z-30 w-full max-w-md rounded-2xl border border-border bg-overlay p-5 shadow-dialog" data-testid="admin_branches-status-modal">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${isDeactivating ? 'bg-danger-bg text-danger-text' : 'bg-success-bg text-success-text'}`}>
              {isDeactivating ? <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" /> : <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />}
            </div>
            <div>
              <h2 id="admin-branches-status-title" className="text-base font-bold text-text-primary">{t(isDeactivating ? 'branches.status_modal.deactivate_title' : 'branches.status_modal.reactivate_title')}</h2>
              <p className="mt-0.5 text-xs font-medium text-secondary">{branch.name}</p>
            </div>
          </div>
          <button type="button" disabled={statusMutation.isPending} onClick={onClose} aria-label={t('branches.status_modal.close_aria')} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg bg-input text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm text-secondary">{t(isDeactivating ? 'branches.status_modal.deactivate_desc' : 'branches.status_modal.reactivate_desc')}</p>

        <div className="mt-4">
          <label htmlFor="branch-status-reason" className="mb-1 block text-xs font-semibold text-text-primary">{t('branches.status_modal.reason_label')}</label>
          <textarea id="branch-status-reason" rows={3} maxLength={BRANCH_FORM_LIMITS.REASON_MAX} value={reason} onChange={(event) => setReason(event.target.value)} placeholder={t('branches.status_modal.reason_placeholder')} className="w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary placeholder:text-secondary focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base" data-testid="admin_branches-status-reason" />
        </div>

        {serverError && (
          <div role="alert" className="mt-3 rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text" data-testid="admin_branches-status-error">{serverError}</div>
        )}

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" disabled={statusMutation.isPending} onClick={onClose} className="min-h-11 min-w-24 rounded-lg border border-border bg-input px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base" data-testid="admin_branches-status-cancel">{t('branches.status_modal.cancel')}</button>
          <button type="button" disabled={statusMutation.isPending} onClick={() => void handleConfirm()} className={`inline-flex min-h-11 min-w-32 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:opacity-60 motion-safe:transition-colors motion-safe:duration-base ${isDeactivating ? 'bg-danger text-on-danger hover:opacity-90' : 'bg-primary text-on-primary hover:bg-primary-hover'}`} data-testid="admin_branches-status-confirm">
            {statusMutation.isPending && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
            <span>{statusMutation.isPending ? t('branches.status_modal.updating') : t(isDeactivating ? 'branches.status_modal.confirm_deactivate' : 'branches.status_modal.confirm_reactivate')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/** Keyed confirmation modal wrapper resetting reason and error state per branch target. */
export default function AdminGymsBranchesDirectoryStatusModal() {
  const { statusTargetBranch, closeStatusModal } = useAdminBranchesLogic();
  if (!statusTargetBranch) return null;
  return <StatusModalContent key={statusTargetBranch.id} branch={statusTargetBranch} onClose={closeStatusModal} />;
}
