'use client';
// RESPONSIBILITY: Confirmation dialogs for unsaved note navigation and permanent note deletion.
import { useEffect, useRef, type RefObject } from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface TrainerMembersTrainerNotesConfirmDialogsProps {
  confirmNavigation: boolean;
  dialogRef: RefObject<HTMLDivElement | null>;
  onStay: () => void;
  onDiscardAndLeave: () => void;
  deleteTargetId: string | null;
  deletePending: boolean;
  deleteIsError: boolean;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}

function useAlertDialogFocusTrap(
  isOpen: boolean,
  containerRef: RefObject<HTMLDivElement | null>,
  onEscape: () => void,
  disableEscape = false,
) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = containerRef.current;
    const focusable = () => Array.from(dialog?.querySelectorAll<HTMLButtonElement>('button:not([disabled])') ?? []);
    focusable()[0]?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (disableEscape) return;
        event.preventDefault();
        onEscape();
        return;
      }
      if (event.key !== 'Tab') return;
      const buttons = focusable();
      if (buttons.length === 0) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', keydown);
    return () => {
      document.removeEventListener('keydown', keydown);
      previousFocus?.focus();
    };
  }, [isOpen, containerRef, onEscape, disableEscape]);
}

/** AlertDialog overlays for unsaved draft navigation confirmation and note delete confirmation. */
export default function TrainerMembersTrainerNotesConfirmDialogs({
  confirmNavigation,
  dialogRef,
  onStay,
  onDiscardAndLeave,
  deleteTargetId,
  deletePending,
  deleteIsError,
  onCancelDelete,
  onConfirmDelete,
}: TrainerMembersTrainerNotesConfirmDialogsProps) {
  const t = useTranslations('TRAINER_MEMBERS');
  const deleteDialogRef = useRef<HTMLDivElement>(null);

  useAlertDialogFocusTrap(confirmNavigation, dialogRef, onStay);
  useAlertDialogFocusTrap(Boolean(deleteTargetId), deleteDialogRef, onCancelDelete, deletePending);

  return (
    <>
      {confirmNavigation && (
        <div role="presentation" className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto">
          <div
            ref={dialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="trainer-notes-unsaved-title"
            aria-describedby="trainer-notes-unsaved-description"
            className="my-auto w-full max-w-md rounded-xl border border-border bg-overlay p-6 shadow-dialog"
          >
            <h2 id="trainer-notes-unsaved-title" className="text-lg font-semibold text-text-primary">
              {t('TEXT_UNSAVED_NOTES_TITLE')}
            </h2>
            <p id="trainer-notes-unsaved-description" className="mt-2 text-sm text-text-secondary">
              {t('TEXT_UNSAVED_NOTES_DESCRIPTION')}
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                className="min-h-11 rounded-xl border border-border bg-input px-4 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                autoFocus
                onClick={onStay}
              >
                {t('TEXT_STAY')}
              </button>
              <button
                type="button"
                className="min-h-11 rounded-xl bg-danger px-4 text-sm font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                onClick={onDiscardAndLeave}
              >
                {t('TEXT_DISCARD_AND_LEAVE')}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTargetId && (
        <div
          role="presentation"
          className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deletePending) onCancelDelete();
          }}
        >
          <div
            ref={deleteDialogRef}
            tabIndex={-1}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="trainer-notes-delete-title"
            aria-describedby="trainer-notes-delete-desc"
            className="my-auto w-full max-w-md rounded-xl border border-border bg-overlay p-6 shadow-dialog focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <h2 id="trainer-notes-delete-title" className="text-lg font-semibold text-text-primary">
              {t('TEXT_DELETE_NOTE_CONFIRM_TITLE')}
            </h2>
            <p id="trainer-notes-delete-desc" className="mt-2 text-sm text-text-secondary">
              {t('TEXT_DELETE_NOTE_CONFIRM_DESC')}
            </p>
            {deleteIsError && (
              <p role="alert" className="mt-3 text-xs text-danger-text">
                {t('TEXT_GENERIC_REQUEST_ERROR')}
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                disabled={deletePending}
                onClick={onCancelDelete}
                className="min-h-11 rounded-xl border border-border bg-input px-4 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                {t('TEXT_CANCEL')}
              </button>
              <button
                type="button"
                disabled={deletePending}
                onClick={onConfirmDelete}
                data-testid="trainer_notes-confirm-delete-button"
                className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-danger px-4 text-sm font-semibold text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60 cursor-pointer"
              >
                {deletePending ? (
                  <>
                    <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
                    <span>{t('TEXT_DELETING')}</span>
                  </>
                ) : (
                  t('TEXT_DELETE')
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
