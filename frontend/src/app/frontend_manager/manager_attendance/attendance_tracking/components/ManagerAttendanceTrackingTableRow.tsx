// RESPONSIBILITY: Renders a single Manager Attendance table row with keyboard activation, checkout mutation, and history trigger.
'use client';
import { Clock, Calendar, LogOut, Loader2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import { ManagerAttendanceTrackingCheckInMethodBadge } from '@/app/frontend_manager/manager_attendance/attendance_tracking/components/ManagerAttendanceTrackingCheckInMethodBadge';
import {
  ManagerAttendanceTrackingDisplayValue,
  ManagerAttendanceTrackingFormatDate,
  ManagerAttendanceTrackingFormatDuration,
  ManagerAttendanceTrackingFormatTime,
} from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingFormatters';
import type { Attendance, ManagerAttendanceTrackingPersonType } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking.types';

function getAttendanceTypeSurface(type: ManagerAttendanceTrackingPersonType): string {
  return type === 'MEMBER' ? 'bg-info-bg' : 'bg-success-bg';
}

function getAttendanceTypeBadgeSurface(type: ManagerAttendanceTrackingPersonType): string {
  return type === 'MEMBER' ? 'bg-info text-on-info' : 'bg-success text-on-success';
}

function normalizeAttendanceStatus(status: string | undefined, checkIn: string | undefined): string {
  const normalized = (status || '').trim().toUpperCase();
  if (normalized === 'PRESENT' || normalized === 'PRESENT_DISPLAY') return 'PRESENT';
  if (normalized === 'ABSENT' || normalized === 'ABSENT_DISPLAY') return 'ABSENT';
  if (normalized === 'LATE') return 'LATE';
  if (normalized === 'LEAVE' || normalized === 'ON_LEAVE') return 'LEAVE';
  return checkIn ? 'PRESENT' : 'ABSENT';
}

function getAttendanceStatusSurface(status: string): string {
  if (status === 'PRESENT') return 'bg-success text-on-success';
  if (status === 'LATE') return 'bg-warning-bg text-warning-text';
  if (status === 'LEAVE') return 'bg-info-bg text-info-text';
  return 'bg-danger text-on-danger';
}

function getAttendanceStatusLabel(status: string, t: (key: string) => string): string {
  if (status === 'PRESENT') return t('COPY_PRESENT_3');
  if (status === 'LATE') return t('COPY_LATE');
  if (status === 'LEAVE') return t('COPY_LEAVE_1');
  return t('COPY_ABSENT_2');
}

const SESSION_LABEL_KEYS: Record<'General' | 'PT' | 'Class', string> = {
  General: 'COPY_SESSION_GENERAL',
  PT: 'COPY_SESSION_PT',
  Class: 'COPY_SESSION_CLASS',
};

interface ManagerAttendanceTrackingTableRowProps {
  record: Attendance;
  mapIndex: number;
  checkingOut: boolean;
  onCheckOut: (id: string) => void;
  onOpenCalendar: (user: { id: string; name: string; type: ManagerAttendanceTrackingPersonType }) => void;
}

export default function ManagerAttendanceTrackingTableRow({
  record: r,
  mapIndex,
  checkingOut,
  onCheckOut,
  onOpenCalendar,
}: ManagerAttendanceTrackingTableRowProps) {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const locale = useLocale();
  const displayName = r.member?.name || r.staff?.name || '';
  const openUserCalendar = () =>
    onOpenCalendar({
      id: String(r.memberId || r.staffId || r.id),
      name: String(displayName),
      type: r.type as ManagerAttendanceTrackingPersonType,
    });
  const localizedType = r.type === 'MEMBER' ? t('COPY_MEMBER') : t('COPY_STAFF');

  return (
    <tr
      data-testid={`manager_attendance-attendance-attendancetable-row-${r.id}`}
      tabIndex={0}
      onClick={openUserCalendar}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openUserCalendar();
        }
      }}
      className="cursor-pointer hover:bg-surface-hover motion-safe:transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      <td className="px-2.5 py-3 whitespace-nowrap sticky start-0 z-10 bg-card border-e border-border">
        <div className="flex items-center gap-2 min-w-32">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-text-primary text-xs font-bold shrink-0 ${getAttendanceTypeSurface(r.type as ManagerAttendanceTrackingPersonType)}`}>
            {(displayName || '?').charAt(0)}
          </div>
          <span className="text-sm font-medium text-text-primary truncate">
            {ManagerAttendanceTrackingDisplayValue(r.member?.name ?? r.staff?.name)}
          </span>
          <CopyButton value={String(r.member?.name ?? r.staff?.name ?? '')} label={t('COPY_COPY_NAME')} />
        </div>
      </td>
      <td className="px-2.5 py-3 whitespace-nowrap">
        <div className="flex items-center gap-1.5">
          <span data-testid={`manager_attendance-attendance-attendancetable-type-${r.id}`} className={`inline-flex px-2 py-0.5 rounded-full text-badge font-semibold ${getAttendanceTypeBadgeSurface(r.type as ManagerAttendanceTrackingPersonType)}`}>
            {localizedType}
          </span>
          {r.type === 'MEMBER' && r.sessionType && (
            <span className="inline-flex px-1.5 py-0.5 rounded text-badge font-bold bg-primary-subtle text-primary-text border border-border">
              {t(SESSION_LABEL_KEYS[r.sessionType])}
            </span>
          )}
        </div>
      </td>
      <td className="px-2.5 py-3 whitespace-nowrap">
        <span data-testid={`manager_attendance-attendance-attendancetable-status-${r.id}`} className={`inline-flex px-2 py-0.5 rounded-full text-badge font-semibold ${getAttendanceStatusSurface(normalizeAttendanceStatus(r.status, r.checkIn))}`}>
          {getAttendanceStatusLabel(normalizeAttendanceStatus(r.status, r.checkIn), t)}
        </span>
      </td>
      <td className="px-2.5 py-3 text-sm text-text-secondary whitespace-nowrap">
        {ManagerAttendanceTrackingFormatDate(r.date, locale)}
      </td>
      <td className="px-2.5 py-3 text-xs text-text-secondary whitespace-nowrap">
        <div className="flex items-center gap-1.5">
          <Clock size={18} strokeWidth={2} className="text-text-secondary shrink-0" aria-hidden="true" />
          {ManagerAttendanceTrackingFormatTime(r.checkIn, locale)}
        </div>
      </td>
      <td className="px-2.5 py-3 text-xs text-text-secondary whitespace-nowrap">
        <div className="flex items-center gap-1.5">
          <Clock size={18} strokeWidth={2} className="text-text-secondary shrink-0" aria-hidden="true" />
          {ManagerAttendanceTrackingFormatTime(r.checkOut ?? r.checkOutTime, locale)}
        </div>
      </td>
      <td className="px-2.5 py-3 text-sm text-text-secondary whitespace-nowrap">
        {ManagerAttendanceTrackingFormatDuration(r.durationMinutes)}
      </td>
      <td className="px-2.5 py-3 whitespace-nowrap">
        <ManagerAttendanceTrackingCheckInMethodBadge method={r.checkInMethod} />
      </td>
      <td className="px-2.5 py-3 text-sm whitespace-nowrap">
        <div className="flex items-center gap-1.5">
          {Boolean(r.checkIn && r.checkIn !== '—' && !r.checkOut && !r.checkOutTime) && (
            <button
              type="button"
              disabled={checkingOut}
              data-testid={`manager_attendance-checkout-${r.id}`}
              onClick={(event) => {
                event.stopPropagation();
                onCheckOut(r.id);
              }}
              className="min-h-11 min-w-28 px-2.5 py-1.5 rounded-md bg-warning-bg hover:bg-surface-hover text-warning-text motion-safe:transition-colors flex items-center justify-center gap-1.5 border border-warning motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none disabled:opacity-50"
              title={t('COPY_CHECK_OUT')}
              aria-label={t('TEXT_CHECK_OUT_USER', { value: displayName || t('COPY_USER_FALLBACK') })}
            >
              {checkingOut ? (
                <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
              ) : (
                <LogOut size={18} strokeWidth={2} aria-hidden="true" />
              )}
              <span className="text-xs font-semibold">{t('COPY_CHECK_OUT')}</span>
            </button>
          )}
          <button
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 px-2.5 py-1.5 rounded-md hover:bg-primary-subtle text-primary-text motion-safe:transition-colors flex items-center gap-1 border border-transparent hover:border-border motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
            data-testid={`manager_attendance-attendance-managerattendancetable-button-view-monthly-calendar-${mapIndex}`}
            onClick={(event) => {
              event.stopPropagation();
              openUserCalendar();
            }}
            title={t('COPY_VIEW_MONTHLY_CALENDAR')}
            aria-label={t('COPY_VIEW_MONTHLY_ATTENDANCE_CALENDAR')}
            type="button"
          >
            <Calendar size={18} strokeWidth={2} data-testid="manager_attendance-managerattendancetable-interactive" aria-hidden="true" />
            <span className="text-xs font-medium">{t('COPY_HISTORY')}</span>
          </button>
        </div>
      </td>
    </tr>
  );
}
