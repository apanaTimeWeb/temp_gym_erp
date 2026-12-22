// RESPONSIBILITY: Renders the Superadmin support ticket assignee dialog using local dialog accessibility and semantic design tokens.
'use client';

import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useSuperadminSupportTicketsManagementDialogA11y } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/hooks/useSuperadminSupportTicketsManagementDialogA11y';

export interface SuperadminSupportTicketsManagementAssignModalProps {
  ticketId: string | null;
  assigneeInput: string;
  onAssigneeChange: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
  isAssigning: boolean;
  assignError: Error | null;
}

/** @description Modal dialog for assigning a support ticket with focus containment and Escape restoration. */
export default function SuperadminSupportTicketsManagementAssignModal({
  ticketId,
  assigneeInput,
  onAssigneeChange,
  onCancel,
  onConfirm,
  isAssigning,
  assignError,
}: SuperadminSupportTicketsManagementAssignModalProps) {
  const t = useTranslations('superadmin_support_tickets');
  const dialogRef = useSuperadminSupportTicketsManagementDialogA11y(Boolean(ticketId), onCancel);

  if (!ticketId) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="superadmin-ticket-assign-title"
      data-testid="superadmin_support_tickets-superadmin-tickets-main-superadmin_support_tickets-main-assign-dialog"
      ref={dialogRef}
    >
      <div className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-overlay p-6 shadow-dialog">
        <h2 id="superadmin-ticket-assign-title" className="text-base font-bold text-text-primary">
          {t('ui.assign_ticket_2ce81f4')}
        </h2>
        <p className="text-sm text-text-secondary">
          {t('ui.enter_the_name_or_email_of_the_superadmin_team_member_to_as_57eb516')}
        </p>
        <label htmlFor="superadmin-ticket-assignee" className="sr-only">
          {t('ui.assignee_138416f')}
        </label>
        <input
          id="superadmin-ticket-assignee"
          data-autofocus="true"
          type="text"
          value={assigneeInput}
          onChange={(event) => onAssigneeChange(event.target.value)}
          placeholder={t('ui.e_g_support_gymsmart_in_c021bc7')}
          disabled={isAssigning}
          className="min-h-11 w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-border-focus motion-safe:transition-all motion-safe:duration-base"
          autoFocus
          aria-describedby="superadmin-ticket-assignee-help"
          data-testid="superadmin_support_tickets-superadmin-tickets-main-superadmin_support_tickets-main-assignee"
        />
        <p id="superadmin-ticket-assignee-help" className="text-xs text-text-secondary">
          {t('ui.the_assignment_is_saved_only_after_the_api_confi_907d8c7')}
        </p>
        {assignError ? (
          <p
            role="alert"
            className="text-sm text-danger-text"
            data-testid="superadmin_support_tickets-superadmin-tickets-main-assign-error"
          >
            {t('ui.action_failed_retry')}
          </p>
        ) : null}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isAssigning}
            className="min-h-11 rounded-lg border border-border px-4 py-2 text-sm text-text-primary hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95 cursor-pointer"
            data-testid="superadmin_support_tickets-superadmin-tickets-main-superadmin_support_tickets-main-assign-cancel"
          >
            {t('ui.cancel_292aa09')}
          </button>
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={!assigneeInput.trim() || isAssigning}
            className="min-h-11 inline-flex min-w-28 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover motion-safe:transition-all motion-safe:active:scale-95 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="superadmin_support_tickets-superadmin-tickets-main-superadmin_support_tickets-main-assign-submit"
          >
            {isAssigning ? (
              <>
                <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
                {t('ui.saving_c2555de')}
              </>
            ) : (
              t('ui.assign')
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
