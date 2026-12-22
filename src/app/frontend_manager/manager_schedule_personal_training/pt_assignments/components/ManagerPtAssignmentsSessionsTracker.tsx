// RESPONSIBILITY: Renders the PT Sessions Tracker view derived from live PT assignments allowing managers to monitor and update personal training sessions.
'use client';

import { useMemo, useState } from 'react';
import { AlertCircle, Calendar, CheckCircle2, Clock, MapPin, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';

import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import { ManagerPtAssignmentsDisplayValue } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/utils/ManagerPtAssignmentsFormatters';
import type { PtAssignment, PtSessionLog, PtSessionStatus } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/types/manager_pt_assignments.types';

const TABLE_COLUMN_COUNT = 6;

interface TrackedSessionRow extends PtSessionLog {
  memberName: string;
  trainerName: string;
  packageName: string;
  time?: string;
}

interface Props {
  assignments: PtAssignment[];
  extraSessions?: TrackedSessionRow[];
  onMarkSession: (assignmentId: string) => Promise<unknown>;
  markingId: string | null | undefined;
}

const STATUS_BADGES: Record<PtSessionStatus, { bg: string; text: string; icon: typeof CheckCircle2 }> = {
  COMPLETED: { bg: 'bg-success-bg', text: 'text-success-text', icon: CheckCircle2 },
  SCHEDULED: { bg: 'bg-primary-subtle', text: 'text-primary-text', icon: Clock },
  CANCELLED: { bg: 'bg-danger-bg', text: 'text-danger-text', icon: XCircle },
  MISSED: { bg: 'bg-warning-bg', text: 'text-warning-text', icon: AlertCircle },
};

const FILTER_OPTIONS = [
  { value: 'ALL', labelKey: 'TEXT_FILTER_ALL' },
  { value: 'SCHEDULED', labelKey: 'TEXT_FILTER_SCHEDULED' },
  { value: 'COMPLETED', labelKey: 'TEXT_FILTER_COMPLETED' },
  { value: 'MISSED', labelKey: 'TEXT_FILTER_MISSED' },
  { value: 'CANCELLED', labelKey: 'TEXT_FILTER_CANCELLED' },
] as const;

/** @description Displays live-derived and newly booked PT session rows with status filters and backend completion trigger. */
export default function ManagerPtAssignmentsSessionsTracker({ assignments, extraSessions = [], onMarkSession, markingId }: Props) {
  const t = useTranslations('MANAGER_PT_ASSIGNMENTS');
  const [statusOverrides, setStatusOverrides] = useState<Record<string, PtSessionStatus>>({});
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  const sessions = useMemo<TrackedSessionRow[]>(() => {
    const derived: TrackedSessionRow[] = assignments.map((a) => {
      const id = `assignment-${a.id}`;
      const baseStatus: PtSessionStatus = a.completedSessions >= a.totalSessions ? 'COMPLETED' : 'SCHEDULED';
      return {
        id,
        assignmentId: a.id,
        memberName: a.memberName,
        trainerName: a.trainerName,
        packageName: a.packageName,
        sessionNumber: Math.min(Math.max(1, a.completedSessions + 1), Math.max(1, a.totalSessions)),
        sessionDate: a.nextSessionDate ?? a.startDate,
        status: statusOverrides[id] ?? baseStatus,
      };
    });
    const booked = extraSessions.map((s) => ({
      ...s,
      status: statusOverrides[s.id] ?? s.status,
    }));
    return [...booked, ...derived];
  }, [assignments, extraSessions, statusOverrides]);

  const filteredSessions = filterStatus === 'ALL'
    ? sessions
    : sessions.filter((s) => s.status === filterStatus);

  const handleUpdateStatus = async (sessionId: string, newStatus: PtSessionStatus, assignmentId: string) => {
    if (newStatus === 'COMPLETED') {
      try {
        await onMarkSession(assignmentId);
        setStatusOverrides((prev) => ({ ...prev, [sessionId]: newStatus }));
      } catch {
        // Error toast already surfaces server rejection; avoid optimistic false completion (Rule 66).
      }
      return;
    }
    setStatusOverrides((prev) => ({ ...prev, [sessionId]: newStatus }));
  };

  const tableLabels = [
    t('TEXT_TRACKER_COL_SESSION'),
    t('TEXT_TRACKER_COL_TRAINER'),
    t('TEXT_TRACKER_COL_DATETIME'),
    t('TEXT_TRACKER_COL_STATUS'),
    t('TEXT_TRACKER_COL_NOTES'),
    t('TEXT_TRACKER_COL_ACTIONS'),
  ];

  return (
    <div className="bg-card border border-border rounded-2xl flex flex-col overflow-hidden shadow-card" data-testid="manager_pt-sessions-tracker-card">
      <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-overlay">
        <div>
          <h2 className="text-base font-semibold text-text-primary">{t('TEXT_TRACKER_TITLE')}</h2>
          <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_TRACKER_SUBTITLE')}</p>
          <p role="note" className="text-xs text-warning-text mt-1">{t('TEXT_TRACKER_LOCAL_NOTE')}</p>
        </div>

        <div className="flex items-center gap-1 bg-input p-1 rounded-lg text-xs font-semibold overflow-x-auto">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilterStatus(opt.value)}
              className={`min-h-11 px-3 py-2 rounded-md cursor-pointer motion-safe:transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                filterStatus === opt.value
                  ? 'bg-card text-primary-text shadow-card'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {t(opt.labelKey)}
            </button>
          ))}
        </div>
      </div>

      <div role="region" tabIndex={0} aria-label={t('TEXT_ARIA_TRACKER_TABLE')} className="max-h-160 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
        <ManagerInfrastructureResponsiveTable mobilePattern="horizontal-scroll" labels={tableLabels}>
          <table className="w-full text-start border-collapse">
            <thead className="sticky top-0 z-10 bg-surface-highlight border-b border-border">
              <tr>
                {tableLabels.map((label, idx) => (
                  <th
                    key={label}
                    className={`py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap ${
                      idx === 0 ? 'sticky start-0 z-10 bg-surface-highlight border-e border-border' : idx === tableLabels.length - 1 ? 'text-end' : ''
                    }`}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={TABLE_COLUMN_COUNT} className="py-12 text-center text-sm text-text-secondary">
                    {t('TEXT_TRACKER_EMPTY')}
                  </td>
                </tr>
              ) : (
                filteredSessions.map((s) => {
                  const badge = STATUS_BADGES[s.status] || STATUS_BADGES.SCHEDULED;
                  const Icon = badge.icon;
                  const isMarking = markingId === s.assignmentId;

                  return (
                    <tr key={s.id} className="hover:bg-surface-hover motion-safe:transition-colors group">
                      <td className="sticky start-0 z-10 bg-card group-hover:bg-surface-hover motion-safe:transition-colors border-e border-border py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary-subtle text-primary-text font-bold text-xs flex items-center justify-center shrink-0">
                            #{s.sessionNumber}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="text-sm font-semibold text-text-primary">{s.memberName}</p>
                              <CopyButton value={s.memberName} />
                            </div>
                            <p className="text-xs text-text-secondary">{t('TEXT_TRACKER_SESSION_NUMBER', { number: s.sessionNumber })}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="text-sm font-medium text-text-primary">{s.trainerName}</p>
                        <p className="text-xs text-text-secondary">{s.packageName}</p>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-xs text-text-primary font-medium">
                          <Calendar size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
                          <span>{s.sessionDate}</span>
                        </div>
                        {s.time && (
                          <div className="flex items-center gap-1.5 text-xs text-text-secondary mt-0.5">
                            <Clock size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                            <span>{s.time}{s.durationMinutes ? ` (${s.durationMinutes}m)` : ''}</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.bg} ${badge.text}`}>
                          <Icon size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                          {s.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-text-secondary max-w-xs truncate">
                        <span title={s.trainerNotes || t('TEXT_TRACKER_NO_NOTES')}>{ManagerPtAssignmentsDisplayValue(s.trainerNotes)}</span>
                        {s.location && (
                          <p className="text-xs text-text-secondary mt-0.5 flex items-center gap-1">
                            <MapPin size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                            {s.location}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-end whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {s.status === 'SCHEDULED' ? (
                            <>
                              <button
                                type="button"
                                aria-busy={isMarking}
                                disabled={isMarking}
                                onClick={() => { void handleUpdateStatus(s.id, 'COMPLETED', s.assignmentId); }}
                                className="min-h-11 px-3 py-2 text-xs font-semibold rounded-lg bg-success text-on-success hover:opacity-90 cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {t('TEXT_TRACKER_MARK_DONE')}
                              </button>
                              <button
                                type="button"
                                disabled={isMarking}
                                onClick={() => { void handleUpdateStatus(s.id, 'MISSED', s.assignmentId); }}
                                className="min-h-11 px-3 py-2 text-xs font-semibold rounded-lg bg-input text-text-secondary hover:text-danger-text hover:bg-danger-bg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                              >
                                {t('TEXT_TRACKER_MARK_MISSED')}
                              </button>
                            </>
                          ) : (
                            <span className="text-xs text-text-secondary">{t('TEXT_TRACKER_RECORDED')}</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </ManagerInfrastructureResponsiveTable>
      </div>
    </div>
  );
}
