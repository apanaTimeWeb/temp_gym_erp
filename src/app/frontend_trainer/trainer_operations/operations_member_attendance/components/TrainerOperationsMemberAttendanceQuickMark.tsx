'use client';

import { useMemo, useState } from 'react';
import { Check, CheckCircle2, Clock, Loader2, LogOut, Search, UserCheck, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { TrainerAttendanceFormatTime } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceDisplayFormatters';
import type {
  TrainerAttendanceMemberBasic,
  TrainerAttendanceRecord,
} from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/types/TrainerOperationsMemberAttendanceAttendanceTypes';

interface QuickMarkProps {
  members: TrainerAttendanceMemberBasic[];
  records: TrainerAttendanceRecord[];
  onQuickMark: (member: TrainerAttendanceMemberBasic) => Promise<void>;
  onCheckOut: (recordId: string) => Promise<void>;
  onOpenModalWithMember: (memberId: string) => void;
  onOpenModal: () => void;
  isPending: boolean;
}

export default function TrainerOperationsMemberAttendanceQuickMark({
  members,
  records,
  onQuickMark,
  onCheckOut,
  onOpenModalWithMember,
  onOpenModal,
  isPending,
}: QuickMarkProps) {
  const locale = useLocale();
  const t = useTranslations('TRAINER_ATTENDANCE');
  const [query, setQuery] = useState('');
  const [markingId, setMarkingId] = useState<string | null>(null);

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Map today's attendance records by memberId
  const todayRecordByMember = useMemo(() => {
    const map = new Map<string, TrainerAttendanceRecord>();
    records.forEach((record) => {
      if (record.date === todayStr && record.memberId) {
        map.set(String(record.memberId), record);
      }
    });
    return map;
  }, [records, todayStr]);

  // Filter members matching query
  const matchingMembers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return [];
    return members
      .filter((m) => {
        const nameMatch = m.name?.toLowerCase().includes(normalized);
        const phoneMatch = m.phone?.toLowerCase().includes(normalized);
        const idMatch = String(m.id).toLowerCase().includes(normalized);
        return nameMatch || phoneMatch || idMatch;
      })
      .slice(0, 8);
  }, [members, query]);

  const handleMarkPresent = async (member: TrainerAttendanceMemberBasic) => {
    setMarkingId(member.id);
    try {
      await onQuickMark(member);
    } finally {
      setMarkingId(null);
    }
  };

  const handleCheckOutNow = async (recordId: string) => {
    setMarkingId(recordId);
    try {
      await onCheckOut(recordId);
    } finally {
      setMarkingId(null);
    }
  };

  return (
    <section
      data-testid="trainer-attendance-quick-mark-section"
      className="rounded-xl border border-border bg-card p-4 sm:p-5 shadow-card"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-primary-subtle text-primary-text flex items-center justify-center font-bold">
            <UserCheck size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-text-primary leading-tight">
              {t('TEXT_MA_QUICK_MARK_TITLE')}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              {t('TEXT_MA_QUICK_MARK_SUBTITLE')}
            </p>
          </div>
        </div>
      </div>

      <div className="relative">
        <Search
          size={18}
          strokeWidth={2}
          className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          maxLength={120}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('TEXT_MA_QUICK_MARK_PLACEHOLDER')}
          aria-label={t('TEXT_MA_QUICK_MARK_INPUT_ARIA')}
          data-testid="trainer-attendance-quick-mark-input"
          className="min-h-11 w-full rounded-lg border border-border-input bg-input ps-10 pe-12 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label={t('TEXT_MA_CLEAR_SEARCH')}
            className="absolute end-0 top-1/2 -translate-y-1/2 min-w-11 min-h-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Results Dropdown / Preview */}
      {query.trim().length > 0 && (
        <div
          data-testid="trainer-attendance-quick-mark-results"
          className="mt-3 divide-y divide-border rounded-lg border border-border bg-page overflow-hidden"
        >
          {matchingMembers.length === 0 ? (
            <div className="p-4 text-center">
              <p className="text-sm text-text-secondary">
                {t('TEXT_MA_NO_MEMBERS_MATCHING')} &ldquo;<span className="font-semibold text-text-primary">{query}</span>&rdquo;.
              </p>
              <button
                type="button"
                onClick={onOpenModal}
                className="mt-2 min-h-11 inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-text-primary underline rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                {t('TEXT_MA_OPEN_MANUAL_MODAL')}
              </button>
            </div>
          ) : (
            matchingMembers.map((member) => {
              const todayRecord = todayRecordByMember.get(String(member.id));
              const isCheckedIn = Boolean(todayRecord?.checkIn);
              const isCheckedOut = Boolean(todayRecord?.checkOut);
              const initial = member.name?.charAt(0).toUpperCase() || '?';
              const isCurrentlyMarking = markingId === member.id || (todayRecord && markingId === todayRecord.id);

              return (
                <div
                  key={member.id}
                  data-testid={`quick-mark-member-${member.id}`}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 hover:bg-surface-hover motion-safe:transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-primary-subtle text-primary-text font-bold flex items-center justify-center text-sm shrink-0">
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-primary truncate">
                        {member.name}
                      </p>
                      <p className="text-xs text-text-secondary truncate">
                        {member.phone ? `${t('TEXT_MA_PHONE_LABEL')} ${member.phone}` : `${t('TEXT_MA_ID_LABEL')} ${member.id}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {/* Status Badge */}
                    {isCheckedOut && todayRecord ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-success-bg text-success-text">
                        <Check size={16} strokeWidth={2} aria-hidden="true" />
                        {t('TEXT_MA_COMPLETED_RANGE', {
                          checkIn: TrainerAttendanceFormatTime(todayRecord.checkIn, locale),
                          checkOut: TrainerAttendanceFormatTime(todayRecord.checkOut, locale),
                        })}
                      </span>
                    ) : isCheckedIn && todayRecord ? (
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-info-bg text-info-text">
                          <span className="w-2 h-2 rounded-full bg-info motion-safe:animate-pulse" aria-hidden="true" />
                          {t('TEXT_MA_CHECKED_IN_AT', { time: TrainerAttendanceFormatTime(todayRecord.checkIn, locale) })}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCheckOutNow(todayRecord.id)}
                          disabled={isCurrentlyMarking || isPending}
                          className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-warning-bg text-warning-text hover:opacity-90 border border-warning focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60 cursor-pointer"
                        >
                          {isCurrentlyMarking ? (
                            <Loader2 size={16} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
                          ) : (
                            <LogOut size={16} strokeWidth={2} aria-hidden="true" />
                          )}
                          <span>{t('TEXT_CHECK_OUT')}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-text-secondary hidden md:inline">
                          {t('TEXT_MA_NOT_CHECKED_IN_TODAY')}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleMarkPresent(member)}
                          disabled={isCurrentlyMarking || isPending}
                          data-testid={`quick-mark-btn-${member.id}`}
                          className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95 motion-safe:transition-all shadow-sm disabled:opacity-60 cursor-pointer"
                        >
                          {isCurrentlyMarking ? (
                            <Loader2 size={16} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
                          )}
                          <span>{t('TEXT_MA_MARK_PRESENT')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenModalWithMember(String(member.id))}
                          className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 text-text-secondary hover:text-primary-text hover:bg-surface-hover rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                          title={t('TEXT_MA_CUSTOM_TIME')}
                          aria-label={t('TEXT_MA_CUSTOM_TIME')}
                        >
                          <Clock size={18} strokeWidth={2} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </section>
  );
}

