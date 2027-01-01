"use client";
// RESPONSIBILITY: Accessible quick-view modal showing member overview, metrics, medical alert, and cross-route links.
import { useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { AlertTriangle, ExternalLink, Mail, MessageCircle, NotebookPen, Timer, TrendingUp, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import TrainerMembersDirectoryAndProfileQuickViewMetrics from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileQuickViewMetrics';
import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/hooks/TrainerMembersDirectoryAndProfileuseTrainerInfrastructureDialogFocusTrap';
import {
  TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS,
  TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS_LABEL_KEYS,
  TRAINER_MEMBERS_MEMBER_STATUS_LABEL_KEYS,
  TRAINER_MEMBERS_MEMBERS_STATUS_COLORS,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/TrainerMembersDirectoryAndProfileConstants';
import { TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_ROUTES } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/trainer_members_directory_and_profile.url_config';
import { TrainerMembersMaskSensitiveData } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/utils/TrainerMembersDirectoryAndProfileDisplayFormatters';
import type { TrainerMembersMember } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersDirectoryAndProfileTypes';

function getMembershipExpiryAlert(
  expiryDate: string | undefined,
  t: (key: string, values?: Record<string, string | number>) => string,
): { label: string; isExpired: boolean } | null {
  if (!expiryDate) return null;
  const parsed = Date.parse(expiryDate);
  if (Number.isNaN(parsed)) return null;
  const diffDays = Math.ceil((parsed - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return { label: t('TEXT_MEMBERSHIP_EXPIRED_BADGE'), isExpired: true };
  if (diffDays <= 7) return { label: t('TEXT_EXPIRES_IN_DAYS', { days: diffDays }), isExpired: false };
  return null;
}

export interface TrainerMembersQuickViewModalProps {
  member: TrainerMembersMember | null;
  onClose: () => void;
  onOpenFullProfile: (memberId: string) => void;
  onMessage: (member: TrainerMembersMember, channel: 'whatsapp' | 'email') => void;
}

/** Portal dialog displaying a member quick-view with cross-navigation and messaging triggers. */
export default function TrainerMembersDirectoryAndProfileQuickViewModal({
  member,
  onClose,
  onOpenFullProfile,
  onMessage,
}: TrainerMembersQuickViewModalProps) {
  const t = useTranslations('TRAINER_MEMBERS');
  const locale = useLocale();
  const dialogRef = useRef<HTMLDivElement>(null);

  useTrainerInfrastructureDialogFocusTrap({
    isOpen: Boolean(member) && typeof document !== 'undefined',
    dialogRef,
    onEscape: onClose,
  });

  if (!member || typeof document === 'undefined') return null;

  const statusStyle = TRAINER_MEMBERS_MEMBERS_STATUS_COLORS[member.status] ?? {
    bg: 'bg-input',
    text: 'text-text-secondary',
  };
  const progressClass =
    member.progressStatus === TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS.GOOD
      ? 'border-border bg-success-bg text-success-text'
      : member.progressStatus === TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS.NEEDS_ATTENTION
        ? 'border-border bg-danger-bg text-danger-text'
        : 'border-border bg-warning-bg text-warning-text';

  const hasMedicalAlert =
    Boolean(member.medicalRestrictions) &&
    member.medicalRestrictions!.toLowerCase() !== 'none' &&
    !member.medicalRestrictions!.toLowerCase().includes('none reported');
  const expiryAlert = getMembershipExpiryAlert(member.expiryDate, t);

  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-overlay-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      data-testid="trainer_members-quick-view-overlay"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="trainer-member-quick-view-title"
        className="relative w-full max-w-2xl max-h-dialog-desktop overflow-y-auto rounded-2xl border border-border bg-overlay text-text-primary shadow-dialog focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        data-testid="trainer_members-quick-view-modal"
      >
        <span aria-hidden="true" className="pointer-events-none block h-0.5 w-full bg-primary" />

        <div className="p-5 sm:p-6 border-b border-border bg-card flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div
              className="w-14 h-14 rounded-2xl bg-primary text-on-primary flex items-center justify-center text-xl font-extrabold shrink-0 shadow-card"
              aria-hidden="true"
            >
              {member.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="trainer-member-quick-view-title" className="text-section-title font-extrabold text-text-primary truncate">
                  {member.name}
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-input border border-border text-xs font-mono text-text-secondary">
                  #{member.membershipNumber ?? member.id}
                </span>
                {member.isPT && (
                  <span className="px-2 py-0.5 rounded-md bg-info-bg text-info-text border border-border text-xs font-bold uppercase">
                    {t('TEXT_PT')}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-text-secondary mt-1 truncate">
                {member.email} · {TrainerMembersMaskSensitiveData(member.phone)}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border border-border ${statusStyle.bg} ${statusStyle.text}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
                  {t(TRAINER_MEMBERS_MEMBER_STATUS_LABEL_KEYS[member.status] ?? 'TEXT_STATUS_UNKNOWN')}
                </span>
                <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${progressClass}`}>
                  {t(
                    member.progressStatus
                      ? TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS_LABEL_KEYS[member.progressStatus] ?? 'TEXT_PROGRESS_UNKNOWN'
                      : 'TEXT_PROGRESS_UNKNOWN',
                  )}
                </span>
                {expiryAlert && (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border border-border ${
                      expiryAlert.isExpired ? 'bg-danger-bg text-danger-text' : 'bg-warning-bg text-warning-text'
                    }`}
                    data-testid="trainer_members-quick-view-expiry-alert"
                  >
                    <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
                    {expiryAlert.label}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('TEXT_CLOSE_MEMBER_DETAILS')}
            data-testid="trainer_members-quick-view-close"
            className="min-w-11 min-h-11 rounded-xl border border-border bg-input text-text-secondary hover:text-text-primary inline-flex items-center justify-center shrink-0 motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {hasMedicalAlert && (
            <div className="rounded-xl border border-danger bg-danger-bg p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-danger-text">
              <AlertTriangle size={18} strokeWidth={2} className="shrink-0 mt-0.5 text-danger-text" aria-hidden="true" />
              <div>
                <p className="font-bold uppercase tracking-wide text-xs">{t('TEXT_MEDICAL_RESTRICTIONS_ALERT')}</p>
                <p className="mt-0.5 text-text-primary">{member.medicalRestrictions}</p>
              </div>
            </div>
          )}

          <TrainerMembersDirectoryAndProfileQuickViewMetrics member={member} locale={locale} />
        </div>

        <div className="p-4 sm:px-6 border-t border-border bg-header space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`${TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_ROUTES.PROGRESS_TRACKING}?memberId=${encodeURIComponent(member.id)}`}
              onClick={onClose}
              className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-border bg-primary-subtle hover:bg-surface-hover px-3.5 text-xs font-semibold text-primary-text motion-safe:transition-colors"
              data-testid="trainer_members-quick-view-log-progress"
            >
              <TrendingUp size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('TEXT_LOG_PROGRESS_LINK')}</span>
            </Link>
            <Link
              href={`${TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_ROUTES.TRAINER_NOTES}?memberId=${encodeURIComponent(member.id)}`}
              onClick={onClose}
              className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-border bg-success-bg hover:bg-surface-hover px-3.5 text-xs font-semibold text-success-text motion-safe:transition-colors"
              data-testid="trainer_members-quick-view-notes"
            >
              <NotebookPen size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('TEXT_NOTES_LINK')}</span>
            </Link>
            <Link
              href={TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_ROUTES.SESSIONS}
              onClick={onClose}
              className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-border bg-info-bg hover:bg-surface-hover px-3.5 text-xs font-semibold text-info-text motion-safe:transition-colors"
              data-testid="trainer_members-quick-view-sessions"
            >
              <Timer size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('TEXT_SCHEDULE_SESSION_LINK')}</span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onMessage(member, 'whatsapp')}
                className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-border bg-success-bg hover:bg-surface-hover px-3.5 text-xs font-semibold text-success-text motion-safe:transition-colors cursor-pointer"
              >
                <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t('TEXT_WHATSAPP')}</span>
              </button>
              <button
                type="button"
                onClick={() => onMessage(member, 'email')}
                className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-border bg-info-bg hover:bg-surface-hover px-3.5 text-xs font-semibold text-info-text motion-safe:transition-colors cursor-pointer"
              >
                <Mail size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t('TEXT_EMAIL')}</span>
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-11 rounded-xl border border-border px-4 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-input motion-safe:transition-colors cursor-pointer"
              >
                {t('TEXT_CLOSE_ACTION')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullProfile(member.id);
                }}
                data-testid="trainer_members-quick-view-open-full-profile"
                className="min-h-11 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-on-primary hover:bg-primary-hover shadow-card motion-safe:transition-colors cursor-pointer"
              >
                <span>{t('TEXT_FULL_PROFILE_ACTION')}</span>
                <ExternalLink size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
