"use client";
// RESPONSIBILITY: Renders desktop table view for the Trainer Members directory with sorting and row actions.
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, Eye, Mail, MessageCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import CopyButton from '@/components/ui/CopyButton';
import { displayValue } from '@/lib/display_value';
import TrainerMembersEmptyState from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileEmptyState';
import {
  TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS,
  TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS_LABEL_KEYS,
  TRAINER_MEMBERS_MEMBER_STATUS_LABEL_KEYS,
  TRAINER_MEMBERS_MEMBERS_STATUS_COLORS,
  TRAINER_MEMBERS_MEMBERS_TABLE_HEADERS,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/TrainerMembersDirectoryAndProfileConstants';
import {
  TrainerMembersFormatDate,
  TrainerMembersMaskSensitiveData,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/utils/TrainerMembersDirectoryAndProfileDisplayFormatters';
import type {
  TrainerMembersMember,
  TrainerMembersSortDirection,
  TrainerMembersSortField,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersDirectoryAndProfileTypes';

interface TrainerMembersTableDesktopProps {
  members: TrainerMembersMember[];
  locale: string;
  isFiltered: boolean;
  sortBy: TrainerMembersSortField;
  sortDirection: TrainerMembersSortDirection;
  onSort: (field: TrainerMembersSortField) => void;
  onOpenMember: (memberId: string) => void;
  onQuickView: (member: TrainerMembersMember) => void;
  onMessage: (member: TrainerMembersMember, channel: 'whatsapp' | 'email') => void;
}

const AVATAR_SURFACE_CLASSES = [
  'bg-primary text-on-primary',
  'bg-info text-on-info',
  'bg-success text-on-success',
  'bg-warning text-on-primary',
] as const;

/** Desktop member directory table supporting sorting, copy ID, quick view, and WhatsApp/Email hand-off. */
export default function TrainerMembersDirectoryAndProfileTableDesktop({
  members,
  locale,
  isFiltered,
  sortBy,
  sortDirection,
  onSort,
  onOpenMember,
  onQuickView,
  onMessage,
}: TrainerMembersTableDesktopProps) {
  const t = useTranslations('TRAINER_MEMBERS');
  const columnCount = TRAINER_MEMBERS_MEMBERS_TABLE_HEADERS.length;
  const fieldByHeader: Record<string, TrainerMembersSortField | null> = {
    ID: 'id',
    MEMBER: 'name',
    STATUS: 'status',
    EXPIRY: 'expiryDate',
    PROGRESS: 'progressStatus',
  };

  return (
    <div className="hidden md:block max-h-160 overflow-y-auto overflow-x-auto">
      <table className="w-full text-start border-collapse">
        <thead className="sticky top-0 z-10 bg-header border-b border-border shadow-card">
          <tr className="border-b border-border bg-header" data-testid="trainer_members-TrainerMembersTable-row-1">
            {TRAINER_MEMBERS_MEMBERS_TABLE_HEADERS.map((header) => {
              const field = fieldByHeader[header] ?? null;
              const active = field ? sortBy === field : false;
              const SortIcon = active ? (sortDirection === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown;
              return (
                <th
                  key={header}
                  scope="col"
                  className="text-start text-xs font-bold text-text-secondary uppercase tracking-wider px-3 py-3.5 whitespace-nowrap align-middle"
                >
                  {field ? (
                    <button
                      type="button"
                      onClick={() => onSort(field)}
                      className="min-h-11 inline-flex items-center gap-1.5 rounded-lg hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
                      aria-label={t('TEXT_SORT_BY', { label: header })}
                      data-testid={`trainer_members-members-table-sort-${header.toLowerCase().replace(/\s+/g, '_')}`}
                    >
                      <span>{header}</span>
                      <SortIcon size={18} strokeWidth={2} className={active ? 'text-primary-text' : 'text-text-secondary'} aria-hidden="true" />
                    </button>
                  ) : (
                    header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {members.map((member, rowIdx) => {
            const statusStyle = TRAINER_MEMBERS_MEMBERS_STATUS_COLORS[member.status] ?? { bg: 'bg-input', text: 'text-text-secondary' };
            const avatarTone = AVATAR_SURFACE_CLASSES[rowIdx % AVATAR_SURFACE_CLASSES.length] ?? 'bg-primary text-on-primary';
            const hasMedicalAlert =
              Boolean(member.medicalRestrictions) &&
              member.medicalRestrictions!.toLowerCase() !== 'none' &&
              !member.medicalRestrictions!.toLowerCase().includes('none reported');

            return (
              <tr
                key={member.id}
                className="bg-card hover:bg-surface-hover motion-safe:transition-colors"
                data-testid={`trainer_members-members-table-row-${member.id}`}
              >
                <td className="px-3 py-3.5 text-xs text-text-secondary font-semibold tabular-nums whitespace-nowrap align-middle">
                  <div className="flex items-center gap-1">
                    <span className="px-2 py-0.5 rounded-md bg-input border border-border text-text-primary font-mono text-xs">
                      #{member.id.split('-').pop()?.substring(0, 5) || member.id.substring(0, 5)}
                    </span>
                    <CopyButton value={member.id} />
                  </div>
                </td>
                <td className="px-3 py-3.5 align-middle min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-8 h-8 rounded-xl ${avatarTone} flex items-center justify-center font-bold text-xs shrink-0 shadow-card`} aria-hidden="true">
                      {member.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onOpenMember(member.id)}
                          className="text-sm font-semibold text-text-primary hover:text-primary-text hover:underline truncate text-start rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                          aria-label={t('TEXT_OPEN_MEMBER_PROFILE_ARIA', { name: member.name })}
                          data-testid={`trainer_members-members-table-profile-${member.id}`}
                        >
                          {member.name}
                        </button>
                        {member.isPT && (
                          <span className="text-xs font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-info-bg text-info-text border border-border" data-testid={`trainer_members-table-pt_state${member.id}`}>
                            {t('TEXT_PT')}
                          </span>
                        )}
                        {hasMedicalAlert && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-danger-bg text-danger-text border border-border" title={member.medicalRestrictions ?? ''} data-testid={`trainer_members-table-medical-alert-${member.id}`}>
                            <AlertTriangle size={14} strokeWidth={2} aria-hidden="true" />
                            {t('TEXT_MEDICAL_ALERT_BADGE')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-text-secondary tabular-nums mt-0.5 truncate">{TrainerMembersMaskSensitiveData(member.phone)}</p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3.5 text-sm text-text-primary font-medium align-middle max-w-36 truncate">
                  {displayValue(member.fitnessGoal)}
                </td>
                <td className="px-3 py-3.5 whitespace-nowrap align-middle">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border border-border ${statusStyle.bg} ${statusStyle.text}`} data-testid={`trainer_members-members-table-status-${member.id}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
                    {t(TRAINER_MEMBERS_MEMBER_STATUS_LABEL_KEYS[member.status] ?? 'TEXT_STATUS_UNKNOWN')}
                  </span>
                </td>
                <td className="px-3 py-3.5 text-sm text-text-secondary whitespace-nowrap align-middle tabular-nums">
                  {TrainerMembersFormatDate(member.expiryDate, locale)}
                </td>
                <td className="px-3 py-3.5 text-sm whitespace-nowrap align-middle">
                  <span
                    className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold border border-border ${
                      member.progressStatus === TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS.GOOD
                        ? 'bg-success-bg text-success-text'
                        : member.progressStatus === TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS.NEEDS_ATTENTION
                          ? 'bg-danger-bg text-danger-text'
                          : 'bg-warning-bg text-warning-text'
                    }`}
                    data-testid={`trainer_members-table-progress_state${member.id}`}
                  >
                    {t(
                      member.progressStatus
                        ? TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS_LABEL_KEYS[member.progressStatus] ?? 'TEXT_PROGRESS_UNKNOWN'
                        : 'TEXT_PROGRESS_UNKNOWN',
                    )}
                  </span>
                </td>
                <td className="px-3 py-3.5 whitespace-nowrap align-middle">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onQuickView(member);
                      }}
                      className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 rounded-xl bg-info-bg text-info-text border border-border hover:bg-primary hover:text-on-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                      title={t('TEXT_VIEW_DETAILS_TOOLTIP')}
                      aria-label={t('TEXT_VIEW_MEMBER_DETAILS_ARIA', { name: member.name })}
                      data-testid={`trainer_members-members-table-view-${member.id}`}
                    >
                      <Eye size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onMessage(member, 'whatsapp');
                      }}
                      className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 rounded-xl bg-success-bg text-success-text border border-border hover:bg-success hover:text-on-success motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                      title={t('TEXT_WHATSAPP')}
                      aria-label={t('TEXT_MESSAGE_WHATSAPP_ARIA', { name: member.name })}
                      data-testid={`trainer_members-members-table-whatsapp-${member.id}`}
                    >
                      <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onMessage(member, 'email');
                      }}
                      className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 rounded-xl bg-primary-subtle text-primary-text border border-border hover:bg-primary hover:text-on-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                      title={t('TEXT_EMAIL')}
                      aria-label={t('TEXT_EMAIL_MEMBER_ARIA', { name: member.name })}
                      data-testid={`trainer_members-members-table-email-${member.id}`}
                    >
                      <Mail size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
          {members.length === 0 && (
            <tr data-testid="trainer_members-TrainerMembersTable-row-2">
              <td colSpan={columnCount} className="p-0 border-b-0">
                <TrainerMembersEmptyState isFiltered={isFiltered} />
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
