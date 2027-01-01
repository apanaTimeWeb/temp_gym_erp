// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
'use client';
import { AlertCircle, CheckCircle2, Clock, Loader2, RefreshCw, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import ManagerGrievanceResolutionEmptyState from '@/app/frontend_manager/manager_grievances/grievance_resolution/components/ManagerGrievanceResolutionEmptyState';

import {
  GRIEVANCE_CATEGORY_LABEL_KEYS,
  GRIEVANCE_TERMINAL_STATUSES,
  MANAGER_GRIEVANCE_RESOLUTION_STATUS_CLOSED,
  MANAGER_GRIEVANCE_RESOLUTION_STATUS_INVESTIGATING,
  MANAGER_GRIEVANCE_RESOLUTION_STATUS_RESOLVED,
  MANAGER_GRIEVANCE_RESOLUTION_STATUS_RESOLVING,
} from '@/app/frontend_manager/manager_grievances/grievance_resolution/constants/manager_grievance_resolution.constants';
import { GRIEVANCE_RESOLUTION_NOTE_MAX_LENGTH } from '@/app/frontend_manager/manager_grievances/grievance_resolution/schemas/manager_grievance_resolution.schemas';
import { getManagerGrievanceResolutionErrorMessage } from '@/app/frontend_manager/manager_grievances/grievance_resolution/utils/ManagerGrievanceResolutionDomainError';
import { ManagerGrievanceResolutionFormatDateTime } from '@/app/frontend_manager/manager_grievances/grievance_resolution/utils/ManagerGrievanceResolutionFormatters';
import type { ManagerGrievanceResolutionContentProps } from '@/app/frontend_manager/manager_grievances/grievance_resolution/types/manager_grievance_resolution_content.types';
import type { GrievanceStatus } from '@/app/frontend_manager/manager_grievances/grievance_resolution/types/manager_grievance_resolution.types';

function getGrievanceStatusMeta(status: GrievanceStatus) {
  switch (status) {
    case MANAGER_GRIEVANCE_RESOLUTION_STATUS_CLOSED:
    case MANAGER_GRIEVANCE_RESOLUTION_STATUS_RESOLVED:
      return { className: 'bg-success-bg text-success-text', Icon: CheckCircle2 };
    case MANAGER_GRIEVANCE_RESOLUTION_STATUS_INVESTIGATING:
      return { className: 'bg-info-bg text-info-text', Icon: Clock };
    case MANAGER_GRIEVANCE_RESOLUTION_STATUS_RESOLVING:
      return { className: 'bg-warning-bg text-warning-text', Icon: Clock };
    default:
      return { className: 'bg-danger-bg text-danger-text', Icon: AlertCircle };
  }
}

/**
 * @description Renders grievance loading/error/empty states and the complete resolution list flow from feature-owned state.
 * @dependencies Receives only grievance data and callbacks from the owning hook; formatting and status mapping remain feature-local.
 * @edge-case Prevents submission while a mutation is active, surfaces inline resolution errors without losing drafts, and preserves recoverable error/empty UI states.
 */
export default function ManagerGrievanceResolutionContent({ tickets, isPending, isError, error, reload, isResolving, resolvingTicketId, resolutionNote, setResolutionNote, startResolution, cancelResolution, submitResolution, resolveError, hasActiveFilters, onClearFilters }: ManagerGrievanceResolutionContentProps) {
  const t = useTranslations('MANAGER_GRIEVANCE_RESOLUTION');
  const locale = useLocale();
  if (isPending) {
    return (
      <div role="status" aria-busy="true" className="space-y-4" aria-label={t("COPY_LOADING_GRIEVANCES")}>
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-32 rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse">
            <div className="h-full w-2/3 rounded-xl bg-skeleton-highlight" />
          </div>
        ))}
      </div>
    );
  }
  if (isError) {
    return (
      <div role="alert" aria-live="assertive" data-testid="manager_grievance-manager-grievance-content-status-error" className="rounded-xl border border-danger bg-danger-bg p-6">
        <p className="text-sm font-semibold text-danger-text">{t("COPY_WE_COULD_NOT_LOAD_GRIEVANCES_RIGHT_NOW")}</p>
        <p className="mt-1 text-sm text-text-secondary">{getManagerGrievanceResolutionErrorMessage(error, t('TEXT_GENERIC_ERROR'))}</p>
        <button
          className="mt-4 min-w-32 min-h-11 rounded-lg bg-primary text-on-primary hover:bg-primary-hover px-4 font-semibold inline-flex items-center justify-center gap-2 motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
          data-testid="manager_grievance-manager-grievance-content-button-retry"
          type="button"
          onClick={() => void reload()}
        >
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
          {t("COPY_RETRY")}
        </button>
      </div>
    );
  }
  if (tickets.length === 0) return <ManagerGrievanceResolutionEmptyState hasActiveFilters={hasActiveFilters} onClearFilters={onClearFilters} />;

  return (
    <div className="space-y-4">
      {tickets.map((ticket) => {
        const statusMeta = getGrievanceStatusMeta(ticket.status);
        const StatusIcon = statusMeta.Icon;
        return (
        <article
          key={ticket.id}
          className="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-card motion-safe:transition-transform motion-safe:duration-base ease-in-out motion-safe:hover:-translate-y-1"
        >
          <div className="flex flex-col lg:flex-row justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-start gap-3 mb-2 flex-wrap">
                <h3 className="text-base font-bold text-text-primary break-words" title={ticket.memberName}>{ticket.memberName}</h3>
                <span className="px-2 py-1 text-xs font-semibold uppercase tracking-wider bg-input text-text-secondary rounded shrink-0">
                  {t(GRIEVANCE_CATEGORY_LABEL_KEYS[ticket.category])}
                </span>
              </div>
              <p className="text-sm text-text-secondary mb-3 break-words" title={ticket.issue}>{ticket.issue}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-secondary font-medium">
                <span>{t("COPY_REPORTED")} {ManagerGrievanceResolutionFormatDateTime(ticket.loggedAt, locale)}</span>
                {ticket.resolvedAt && (
                  <span>{t("COPY_RESOLVED_AT")} {ManagerGrievanceResolutionFormatDateTime(ticket.resolvedAt, locale)}</span>
                )}
              </div>
              {ticket.resolutionNote && (
                <div
                  data-testid={`manager_grievance-grievance-managergrievancecontent-status-reported-${ticket.id}`}
                  className="mt-3 p-3 bg-success-bg rounded-lg border border-success text-sm break-words"
                >
                  <span className="font-semibold text-success-text">{t("COPY_RESOLUTION")}</span>{' '}
                  <span className="text-text-secondary">{ticket.resolutionNote}</span>
                </div>
              )}
            </div>
            <div className="flex flex-col items-stretch lg:items-end gap-3 lg:min-w-36 shrink-0 border-t lg:border-t-0 lg:border-s border-border pt-4 lg:pt-0 lg:ps-4">
              <span
                data-testid={`manager_grievance-grievance-managergrievancecontent-status-${ticket.id}`}
                className={`self-start lg:self-end inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-full ${statusMeta.className}`}
              >
                <StatusIcon size={18} strokeWidth={2} aria-hidden="true" />
                <span>{ticket.status}</span>
              </span>
              {!GRIEVANCE_TERMINAL_STATUSES.includes(ticket.status) && resolvingTicketId !== ticket.id && (
                <button
                  className="w-full min-h-11 min-w-11 px-4 py-2 text-sm font-semibold rounded-lg bg-primary text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
                  data-testid={`manager_grievance-grievance-managergrievancecontent-button-resolve-${ticket.id}`}
                  type="button"
                  onClick={() => startResolution(ticket.id)}
                >
                  {t("COPY_RESOLVE")}
                </button>
              )}
            </div>
          </div>

          {resolvingTicketId === ticket.id && (
            <div
              className="mt-4 p-4 bg-input rounded-xl border border-border"
              onKeyDown={(event) => {
                if (event.key === 'Escape' && !isResolving) {
                  event.stopPropagation();
                  cancelResolution();
                }
              }}
            >
              <div className="flex justify-between items-center gap-3 mb-2">
                <label htmlFor={`manager-grievance-resolution-${ticket.id}`} className="text-sm font-bold text-text-primary">
                  {t("COPY_RESOLUTION_NOTE")}
                </label>
                <button
                  className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text hover:bg-card rounded-lg motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
                  data-testid={`manager_grievance-grievance-managergrievancecontent-button-close-${ticket.id}`}
                  type="button"
                  onClick={cancelResolution}
                  aria-label={t("COPY_CANCEL_RESOLUTION")}
                >
                  <X size={18} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
              <textarea
                maxLength={GRIEVANCE_RESOLUTION_NOTE_MAX_LENGTH}
                className="w-full min-h-28 resize-none bg-card border border-border-input rounded-lg px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page mb-3"
                data-testid={`manager_grievance-grievance-managergrievancecontent-textarea-resolution-${ticket.id}`}
                id={`manager-grievance-resolution-${ticket.id}`}
                value={resolutionNote}
                onChange={(event) => setResolutionNote(event.target.value)}
                placeholder={t("COPY_HOW_WAS_RESOLVED")}
                aria-invalid={Boolean(resolveError) || undefined}
                aria-describedby={resolveError ? `manager-grievance-resolve-error-${ticket.id}` : `manager-grievance-resolution-help-${ticket.id}`}
              />
              <p id={`manager-grievance-resolution-help-${ticket.id}`} className="sr-only">{t("COPY_HOW_WAS_RESOLVED")}</p>
              {Boolean(resolveError) && (
                <p id={`manager-grievance-resolve-error-${ticket.id}`} role="alert" data-testid={`manager_grievance-resolve-error-${ticket.id}`} className="mb-3 rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">
                  {getManagerGrievanceResolutionErrorMessage(resolveError, t('TEXT_GENERIC_ERROR'))}
                </p>
              )}
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
                <button
                  className="min-h-11 min-w-11 px-4 text-sm font-semibold rounded-lg border border-border-input text-text-secondary hover:bg-card motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
                  data-testid={`manager_grievance-grievance-managergrievancecontent-button-cancel-${ticket.id}`}
                  type="button"
                  onClick={cancelResolution}
                >
                  {t("COPY_CANCEL_2")}
                </button>
                <button
                  className="min-w-32 min-h-11 px-4 text-sm font-semibold rounded-lg bg-success text-on-success hover:opacity-90 disabled:opacity-70 disabled:cursor-not-allowed motion-safe:transition-[opacity,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
                  data-testid={`manager_grievance-grievance-managergrievancecontent-button-confirm-${ticket.id}`}
                  type="button"
                  disabled={!resolutionNote.trim() || isResolving}
                  aria-busy={isResolving}
                  onClick={() => { void submitResolution(); }}
                >
                  {isResolving && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />}
                  <span>{isResolving ? t('COPY_SUBMITTING') : t('COPY_SUBMIT_RESOLUTION')}</span>
                </button>
              </div>
            </div>
          )}
        </article>
        );
      })}
    </div>
  );
}
