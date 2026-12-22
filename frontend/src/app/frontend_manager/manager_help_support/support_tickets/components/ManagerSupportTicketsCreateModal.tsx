// RESPONSIBILITY: Renders the Raise Support Ticket modal with localized RHF + Zod validation, noValidate focus management, and inline error mapping.
'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, Send, Loader2, LifeBuoy } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';

import {
  buildCreateSupportTicketSchema,
  TICKET_DESCRIPTION_MAX_LENGTH,
  TICKET_SUBJECT_MAX_LENGTH,
  type CreateSupportTicketFormValues,
} from '@/app/frontend_manager/manager_help_support/support_tickets/schemas/manager_support_tickets.schemas';
import {
  TICKET_CATEGORIES,
  TICKET_CATEGORY_LABEL_KEYS,
  TICKET_PRIORITIES,
  TICKET_PRIORITY_LABEL_KEYS,
} from '@/app/frontend_manager/manager_help_support/support_tickets/constants/manager_support_tickets.constants';
import {
  getManagerSupportTicketsErrorMessage,
  ManagerSupportTicketsDomainError,
} from '@/app/frontend_manager/manager_help_support/support_tickets/utils/ManagerSupportTicketsDomainError';

const FIELD_ORDER: readonly (keyof CreateSupportTicketFormValues)[] = ['subject', 'category', 'priority', 'description'];
const FIELD_DOM_IDS: Record<keyof CreateSupportTicketFormValues, string> = {
  subject: 'ticket-subject',
  category: 'ticket-category',
  priority: 'ticket-priority',
  description: 'ticket-description',
};
const SUPPORT_TICKET_FORM_FIELDS = new Set<keyof CreateSupportTicketFormValues>(FIELD_ORDER);

interface Props {
  open: boolean;
  saving: boolean;
  submitError?: unknown;
  onClose: () => void;
  onSubmit: (values: CreateSupportTicketFormValues) => Promise<boolean>;
}

/** @description Modal dialog for raising support tickets with localized validation, focus management, and dirty-close protection. */
export default function ManagerSupportTicketsCreateModal({ open, saving, submitError, onClose, onSubmit }: Props) {
  const t = useTranslations('MANAGER_SUPPORT_TICKETS');
  const dialogRef = useRef<HTMLDivElement>(null);
  const handledErrorRef = useRef<unknown>(null);
  const [invalidFocusRequest, setInvalidFocusRequest] = useState<{ field: keyof CreateSupportTicketFormValues; token: number } | null>(null);

  const schema = useMemo(() => buildCreateSupportTicketSchema({
    subjectMin: t('VAL_SUBJECT_MIN'),
    subjectMax: t('VAL_SUBJECT_MAX'),
    descriptionMin: t('VAL_DESCRIPTION_MIN'),
    descriptionMax: t('VAL_DESCRIPTION_MAX'),
  }), [t]);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    reset,
    formState: { errors, isDirty },
  } = useForm<CreateSupportTicketFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      subject: '',
      category: 'General Inquiry',
      priority: 'MEDIUM',
      description: '',
    },
  });

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(isDirty && !saving);
  const handleClose = useCallback(() => {
    if (!saving) {
      void confirmAndClose(onClose);
    }
  }, [confirmAndClose, onClose, saving]);

  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: open, onClose: handleClose });

  // EFFECT: Commit-safe scroll and focus on topmost invalid field after RHF updates aria-invalid state.
  useEffect(() => {
    if (!invalidFocusRequest) return;
    const frameId = window.requestAnimationFrame(() => {
      const target = document.getElementById(FIELD_DOM_IDS[invalidFocusRequest.field]);
      if (target instanceof HTMLElement) {
        if (typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
        target.focus();
      }
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [invalidFocusRequest]);

  // EFFECT: Deduplicates on distinct submitError identity and focuses first server-rejected field without cascading setState.
  useEffect(() => {
    if (!submitError) {
      handledErrorRef.current = null;
      return;
    }
    if (handledErrorRef.current === submitError) return;
    handledErrorRef.current = submitError;
    if (submitError instanceof ManagerSupportTicketsDomainError && submitError.validationErrors?.length) {
      for (const item of submitError.validationErrors) {
        if (SUPPORT_TICKET_FORM_FIELDS.has(item.field as keyof CreateSupportTicketFormValues)) {
          setError(item.field as keyof CreateSupportTicketFormValues, { type: 'server', message: item.message });
        }
      }
      const firstServerField = FIELD_ORDER.find((field) => submitError.validationErrors?.some((v) => v.field === field));
      if (firstServerField) {
        setError('root', { type: 'server', message: getManagerSupportTicketsErrorMessage(submitError, t('TEXT_GENERIC_ERROR')) });
        const frameId = window.requestAnimationFrame(() => {
          const target = document.getElementById(FIELD_DOM_IDS[firstServerField]);
          if (target instanceof HTMLElement) {
            if (typeof target.scrollIntoView === 'function') {
              target.scrollIntoView({ block: 'center', behavior: 'smooth' });
            }
            target.focus();
          }
        });
        return () => window.cancelAnimationFrame(frameId);
      }
    }
    setError('root', { type: 'server', message: getManagerSupportTicketsErrorMessage(submitError, t('TEXT_GENERIC_ERROR')) });
  }, [submitError, setError, t]);

  if (!open) return null;

  const handleFormSubmit = async (data: CreateSupportTicketFormValues) => {
    clearErrors('root');
    const ok = await onSubmit(data);
    if (ok) {
      reset();
    }
  };

  const handleInvalidSubmit = (fieldErrors: FieldErrors<CreateSupportTicketFormValues>) => {
    const firstInvalid = FIELD_ORDER.find((field) => Boolean(fieldErrors[field]));
    if (firstInvalid) {
      setInvalidFocusRequest((prev) => ({ field: firstInvalid, token: (prev?.token ?? 0) + 1 }));
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto" role="presentation">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="raise-support-ticket-title"
        data-testid="manager_support-create-modal"
        className="my-auto flex max-h-dialog-desktop w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-dialog"
      >
        <div className="flex items-center justify-between border-b border-border p-6 pb-4 shrink-0 bg-card">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-2 rounded-lg bg-primary-subtle text-primary-text shrink-0">
              <LifeBuoy size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="raise-support-ticket-title" className="text-lg font-bold text-text-primary break-words">{t('MODAL_CREATE_TITLE')}</h2>
              <p className="text-xs text-text-secondary">{t('MODAL_CREATE_DESCRIPTION')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={t('BTN_CLOSE')}
            className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit(handleFormSubmit, handleInvalidSubmit)} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6 pt-4 custom-scrollbar">
          {errors.root?.message && (
            <p role="alert" data-testid="manager_support-create-modal-root-error" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">
              {errors.root.message}
            </p>
          )}
          <div>
            <label htmlFor="ticket-subject" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
              {t('FIELD_SUBJECT')}
            </label>
            <input
              id="ticket-subject"
              type="text"
              maxLength={TICKET_SUBJECT_MAX_LENGTH}
              placeholder={t('SUBJECT_PLACEHOLDER')}
              {...register('subject')}
              aria-invalid={errors.subject ? 'true' : undefined}
              aria-describedby={errors.subject ? 'ticket-subject-error' : undefined}
              data-testid="manager_support-input-subject"
              className="min-h-11 w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {errors.subject && (
              <p id="ticket-subject-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.subject.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ticket-category" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                {t('FIELD_CATEGORY')}
              </label>
              <select
                id="ticket-category"
                {...register('category')}
                aria-invalid={errors.category ? 'true' : undefined}
                aria-describedby={errors.category ? 'ticket-category-error' : undefined}
                data-testid="manager_support-select-create-category"
                className="min-h-11 w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                {TICKET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t(TICKET_CATEGORY_LABEL_KEYS[cat])}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p id="ticket-category-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.category.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="ticket-priority" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                {t('FIELD_PRIORITY')}
              </label>
              <select
                id="ticket-priority"
                {...register('priority')}
                aria-invalid={errors.priority ? 'true' : undefined}
                aria-describedby={errors.priority ? 'ticket-priority-error' : undefined}
                data-testid="manager_support-select-create-priority"
                className="min-h-11 w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                {TICKET_PRIORITIES.map((pri) => (
                  <option key={pri} value={pri}>
                    {t(TICKET_PRIORITY_LABEL_KEYS[pri])}
                  </option>
                ))}
              </select>
              {errors.priority && (
                <p id="ticket-priority-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.priority.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="ticket-description" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
              {t('FIELD_DESCRIPTION')}
            </label>
            <textarea
              id="ticket-description"
              rows={4}
              maxLength={TICKET_DESCRIPTION_MAX_LENGTH}
              placeholder={t('DESCRIPTION_PLACEHOLDER')}
              {...register('description')}
              aria-invalid={errors.description ? 'true' : undefined}
              aria-describedby={errors.description ? 'ticket-description-error' : undefined}
              data-testid="manager_support-input-description"
              className="w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {errors.description && (
              <p id="ticket-description-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.description.message}</p>
            )}
          </div>

          <div className="sticky bottom-0 bg-card flex flex-col-reverse sm:flex-row sm:justify-end gap-3 border-t border-border pt-4 shrink-0">
            <button
              type="button"
              disabled={saving}
              onClick={handleClose}
              className="min-h-11 min-w-11 px-4 py-2 rounded-lg border border-border-input text-sm font-semibold text-text-secondary hover:bg-surface-hover disabled:opacity-60 disabled:cursor-not-allowed motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {t('BTN_CANCEL')}
            </button>
            <button
              type="submit"
              disabled={saving}
              aria-busy={saving}
              data-testid="manager_support-button-submit-ticket"
              className="min-h-11 min-w-36 flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-primary text-sm font-bold text-on-primary hover:bg-primary-hover motion-safe:active:scale-95 motion-safe:transition-colors motion-safe:duration-base disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {saving ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" /> : <Send size={18} strokeWidth={2} aria-hidden="true" />}
              {saving ? t('BTN_SUBMITTING') : t('BTN_SUBMIT')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
