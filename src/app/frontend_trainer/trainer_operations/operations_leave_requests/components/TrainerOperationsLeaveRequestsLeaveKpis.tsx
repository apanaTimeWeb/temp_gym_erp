"use client";

import { Calendar, CheckCircle2, Clock, FileText, Award } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface TrainerOperationsLeaveRequestsLeaveKpisProps {
  totalRequests: number;
  approvedLeaves: number;
  pendingLeaves: number;
  leaveBalance: number;
}

export function TrainerOperationsLeaveRequestsLeaveKpis({
  totalRequests,
  approvedLeaves,
  pendingLeaves,
  leaveBalance,
}: TrainerOperationsLeaveRequestsLeaveKpisProps) {
  const t = useTranslations('TRAINER_SCHEDULE');
  const maxAllowance = 15;
  const usedPercentage = Math.min(100, Math.round((approvedLeaves / maxAllowance) * 100));

  const progressToneClass =
    usedPercentage > 80 ? 'text-danger-text' : usedPercentage > 50 ? 'text-warning-text' : 'text-primary-text';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative overflow-hidden min-w-0 bg-card rounded-2xl border border-border hover:border-primary p-5 shadow-card motion-safe:transition-all motion-safe:hover:-translate-y-0.5 flex items-center gap-4 border-l-4 border-l-primary">
          <div className="relative p-3.5 rounded-xl bg-primary-subtle border border-border text-primary-text shrink-0">
            <FileText size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="relative min-w-0">
            <p className="text-xs text-text-secondary font-semibold uppercase tracking-wider">{t('TEXT_TOTAL_REQUESTS')}</p>
            <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-0.5">{totalRequests}</p>
            <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_LR_ALL_TIME_SUBMISSIONS')}</p>
          </div>
        </div>

        <div className="relative overflow-hidden min-w-0 bg-card rounded-2xl border border-border hover:border-success p-5 shadow-card motion-safe:transition-all motion-safe:hover:-translate-y-0.5 flex items-center gap-4 border-l-4 border-l-success">
          <div className="relative p-3.5 rounded-xl bg-success-bg border border-border text-success-text shrink-0">
            <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="relative min-w-0">
            <p className="text-xs text-text-secondary font-semibold uppercase tracking-wider">{t('TEXT_APPROVED_LEAVES')}</p>
            <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-0.5">{approvedLeaves}</p>
            <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_LR_ANNUAL_QUOTA_USED', { percent: usedPercentage })}</p>
          </div>
        </div>

        <div className="relative overflow-hidden min-w-0 bg-card rounded-2xl border border-border hover:border-warning p-5 shadow-card motion-safe:transition-all motion-safe:hover:-translate-y-0.5 flex items-center gap-4 border-l-4 border-l-warning">
          <div className="relative p-3.5 rounded-xl bg-warning-bg border border-border text-warning-text shrink-0">
            <Clock size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="relative min-w-0">
            <p className="text-xs text-text-secondary font-semibold uppercase tracking-wider">{t('TEXT_PENDING_REQUESTS')}</p>
            <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-0.5">{pendingLeaves}</p>
            <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_LR_AWAITING_MANAGER')}</p>
          </div>
        </div>

        <div className="relative overflow-hidden min-w-0 bg-card rounded-2xl border border-border hover:border-info p-5 shadow-card motion-safe:transition-all motion-safe:hover:-translate-y-0.5 flex items-center gap-4 border-l-4 border-l-info">
          <div className="relative p-3.5 rounded-xl bg-info-bg border border-border text-info-text shrink-0">
            <Award size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="relative min-w-0">
            <p className="text-xs text-text-secondary font-semibold uppercase tracking-wider">{t('TEXT_LEAVE_BALANCE')}</p>
            <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-0.5">
              {leaveBalance} <span className="text-xs font-normal text-text-secondary">{t('TEXT_DAYS_AVAILABLE')}</span>
            </p>
            <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_LR_ANNUAL_ALLOWANCE_DESC')}</p>
          </div>
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border p-4 shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="p-2 rounded-xl bg-primary-subtle text-primary-text border border-border">
            <Calendar size={18} strokeWidth={2} aria-hidden="true" />
          </span>
          <div>
            <span className="font-bold text-text-primary">{t('TEXT_LR_QUOTA_TRACKER_TITLE')} </span>
            <span className="text-text-secondary">
              {t('TEXT_LR_QUOTA_TRACKER_SUMMARY', { used: approvedLeaves, max: maxAllowance, remaining: leaveBalance })}
            </span>
          </div>
        </div>
        <div className="w-full sm:w-64 flex items-center gap-2">
          <div
            role="progressbar"
            aria-valuenow={usedPercentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t('TEXT_LR_QUOTA_TRACKER_TITLE')}
            className="flex-1 h-2.5 rounded-full bg-surface-highlight overflow-hidden border border-border"
          >
            <svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true" className="block h-full w-full">
              <rect x="0" y="0" width={usedPercentage} height="1" fill="currentColor" className={progressToneClass} />
            </svg>
          </div>
          <span className="text-xs font-bold text-text-primary tabular-nums">{usedPercentage}%</span>
        </div>
      </div>
    </div>
  );
}

export const TrainerLeaveKpis = TrainerOperationsLeaveRequestsLeaveKpis;
export type TrainerLeaveKpisProps = TrainerOperationsLeaveRequestsLeaveKpisProps;
