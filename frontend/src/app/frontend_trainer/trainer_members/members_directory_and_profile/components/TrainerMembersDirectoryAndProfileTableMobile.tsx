"use client";
// RESPONSIBILITY: Renders mobile card stack for the Trainer Members directory below the md breakpoint.
import { AlertTriangle, Eye, Mail, MessageCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import TrainerMembersEmptyState from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileEmptyState';
import {
  TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS,
  TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS_LABEL_KEYS,
  TRAINER_MEMBERS_MEMBER_STATUS_LABEL_KEYS,
  TRAINER_MEMBERS_MEMBERS_STATUS_COLORS,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/TrainerMembersDirectoryAndProfileConstants';
import {
  TrainerMembersFormatDate,
  TrainerMembersMaskSensitiveData,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/utils/TrainerMembersDirectoryAndProfileDisplayFormatters';
import type { TrainerMembersMember } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersDirectoryAndProfileTypes';

interface TrainerMembersTableMobileProps {
  members: TrainerMembersMember[];
  locale: string;
  isFiltered: boolean;
  onOpenMember: (memberId: string) => void;
  onQuickView: (member: TrainerMembersMember) => void;
  onMessage: (member: TrainerMembersMember, channel: 'whatsapp' | 'email') => void;
}

const MOBILE_AVATAR_CLASSES = [
  'bg-primary text-on-primary',
  'bg-info text-on-info',
  'bg-success text-on-success',
  'bg-warning text-on-primary',
] as const;

/** Mobile card layout displaying member status, goals, expiry, quick view, and contact actions. */
export default function TrainerMembersDirectoryAndProfileTableMobile({
  members,
  locale,
  isFiltered,
  onOpenMember,
  onQuickView,
  onMessage,
}: TrainerMembersTableMobileProps) {
  const t = useTranslations('TRAINER_MEMBERS');

  return (
    <div className="md:hidden space-y-3 p-3">
      {members.length === 0 ? (
        <TrainerMembersEmptyState isFiltered={isFiltered} />
      ) : (
        members.map((member, rowIdx) => {
          const statusStyle = TRAINER_MEMBERS_MEMBERS_STATUS_COLORS[member.status] ?? { bg: 'bg-input', text: 'text-text-secondary' };
          const progressStyle =
            member.progressStatus === TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS.GOOD
              ? 'bg-success-bg text-success-text border-border'
              : member.progressStatus === TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS.NEEDS_ATTENTION
                ? 'bg-danger-bg text-danger-text border-border'
                : 'bg-warning-bg text-warning-text border-border';
          const avatarTone = MOBILE_AVATAR_CLASSES[rowIdx % MOBILE_AVATAR_CLASSES.length]!;
          const hasMedicalAlert =
            Boolean(member.medicalRestrictions) &&
            member.medicalRestrictions!.toLowerCase() !== 'none' &&
            !member.medicalRestrictions!.toLowerCase().includes('none reported');

          return (
            <article key={member.id} className="bg-card rounded-2xl border border-border p-4 shadow-card" data-testid={`trainer_members-members-table_card${member.id}`}>
              <button
                type="button"
                onClick={() => onOpenMember(member.id)}
                className="w-full text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-lg cursor-pointer"
                aria-label={`${t('TEXT_MEMBER_ID')}: ${member.id}`}
                data-testid={`trainer_members-members-table-open-${member.id}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl ${avatarTone} flex items-center justify-center font-bold text-sm shrink-0`} aria-hidden="true">
                      {member.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="font-semibold text-text-primary truncate">{member.name}</h3>
                        {member.isPT && (
                          <span className="text-xs font-bold uppercase px-1.5 py-0.5 rounded bg-info-bg text-info-text border border-border" data-testid={`trainer_members-table-pt_state${member.id}`}>
                            {t('TEXT_PT')}
                          </span>
                        )}
                        {hasMedicalAlert && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold uppercase px-1.5 py-0.5 rounded bg-danger-bg text-danger-text border border-border" title={member.medicalRestrictions ?? ''}>
                            <AlertTriangle size={14} strokeWidth={2} aria-hidden="true" />
                            {t('TEXT_MEDICAL_ALERT_BADGE')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-text-secondary tabular-nums">{TrainerMembersMaskSensitiveData(member.phone)}</p>
                    </div>
                  </div>
                  <span className={`shrink-0 inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border border-border ${statusStyle.bg} ${statusStyle.text}`} data-testid={`trainer_members-members-table-mobile-status-${member.id}`}>
                    {t(TRAINER_MEMBERS_MEMBER_STATUS_LABEL_KEYS[member.status] ?? 'TEXT_STATUS_UNKNOWN')}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm pt-3 border-t border-border">
                  <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_MEMBER_ID')}</span><span className="text-text-primary font-mono text-xs">#{member.id}</span></p>
                  <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_EXPIRY_DATE')}</span><span className="text-text-primary tabular-nums">{TrainerMembersFormatDate(member.expiryDate, locale)}</span></p>
                  <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_FITNESS_GOAL')}</span><span className="text-text-primary">{displayValue(member.fitnessGoal)}</span></p>
                  <div>
                    <span className="block text-xs font-semibold text-text-secondary uppercase mb-1">{t('TEXT_PROGRESS_STATUS')}</span>
                    <span className={`inline-flex px-2.5 py-0.5 rounded-md border text-xs font-semibold ${progressStyle}`}>
                      {t(member.progressStatus ? TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS_LABEL_KEYS[member.progressStatus] ?? 'TEXT_PROGRESS_UNKNOWN' : 'TEXT_PROGRESS_UNKNOWN')}
                    </span>
                  </div>
                </div>
              </button>

              <div className="mt-4 pt-3 border-t border-border flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onQuickView(member)}
                  className="min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-info-bg text-info-text hover:bg-primary hover:text-on-primary px-3.5 text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                  aria-label={t('TEXT_VIEW_MEMBER_DETAILS_ARIA', { name: member.name })}
                  data-testid={`trainer_members-members-table-mobile-view-${member.id}`}
                >
                  <Eye size={18} strokeWidth={2} aria-hidden="true" />
                  {t('TEXT_VIEW_ACTION')}
                </button>
                <button
                  type="button"
                  onClick={() => onMessage(member, 'whatsapp')}
                  className="min-h-11 flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-success-bg text-success-text hover:bg-success hover:text-on-success text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                  aria-label={t('TEXT_MESSAGE_WHATSAPP_ARIA', { name: member.name })}
                  data-testid={`trainer_members-members-table-mobile-whatsapp-${member.id}`}
                >
                  <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />
                  {t('TEXT_SEND_WHATSAPP')}
                </button>
                <button
                  type="button"
                  onClick={() => onMessage(member, 'email')}
                  className="min-h-11 flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                  aria-label={t('TEXT_EMAIL_MEMBER_ARIA', { name: member.name })}
                  data-testid={`trainer_members-members-table-mobile-email-${member.id}`}
                >
                  <Mail size={18} strokeWidth={2} aria-hidden="true" />
                  {t('TEXT_SEND_EMAIL')}
                </button>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
