"use client";
// RESPONSIBILITY: Renders the toolbar for searching, filtering, broadcasting, refreshing, and exporting members.
import { Download, Megaphone, RefreshCw, Search, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import TrainerMembersDirectoryAndProfileBroadcastModal from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileBroadcastModal';
import TrainerInfrastructureSearchableDropdown from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileTrainerInfrastructureSearchableDropdown';
import {
  TRAINER_MEMBERS_MEMBER_PROGRESS_OPTIONS,
  TRAINER_MEMBERS_MEMBER_STATUS_OPTIONS,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/TrainerMembersDirectoryAndProfileConstants';
import { useTrainerMembersToolbar } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/hooks/useTrainerMembersDirectoryAndProfileToolbar';

/**
 * Toolbar surface for searching, filtering, messaging trainees, exporting CSV, and refreshing the member roster.
 */
export default function TrainerMembersToolbar() {
  const t = useTranslations('TRAINER_MEMBERS');
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const {
    localSearch,
    setLocalSearch,
    statusFilter,
    setStatusFilter,
    progressStatusFilter,
    setProgressStatusFilter,
    handleRefresh,
    exportingCsv,
    handleExportCsv,
  } = useTrainerMembersToolbar();

  return (
    <div className="relative z-10 bg-card rounded-2xl shadow-card border border-border p-4 flex flex-col xl:flex-row gap-3 items-stretch xl:items-center justify-between">
      <div className="relative w-full xl:max-w-xs shrink-0">
        <Search size={18} className="absolute start-3 top-1/2 -translate-y-1/2 text-success-text pointer-events-none" strokeWidth={2} aria-hidden="true" />
        <label htmlFor="trainer-members-search" className="sr-only">{t('TEXT_SEARCH_BY_NAME_OR_PHONE')}</label>
        <input
          id="trainer-members-search"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder={t('TEXT_SEARCH_BY_NAME_OR_PHONE')}
          className="min-h-11 ps-9 pe-11 py-2 border border-border-input hover:border-border-hover rounded-xl text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring w-full bg-input text-text-primary placeholder:text-text-secondary motion-safe:transition-colors"
          data-testid="trainer_members-trainermemberstoolbar-input_1"
        />
        {localSearch && (
          <button
            type="button"
            onClick={() => setLocalSearch('')}
            className="absolute end-0 top-0 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary rounded-e-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            aria-label={t('TEXT_CLEAR_SEARCH')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2.5 w-full xl:w-auto items-center justify-start xl:justify-end">
        <TrainerInfrastructureSearchableDropdown
          value={statusFilter}
          onChange={(val: string | number) => setStatusFilter(String(val))}
          className="w-full sm:w-44"
          options={TRAINER_MEMBERS_MEMBER_STATUS_OPTIONS.map((option) => ({ ...option, label: t(option.labelKey) }))}
          ariaLabel={t('TEXT_STATUS')}
          testId="trainer-members-members-toolbar-status-filter"
        />
        <TrainerInfrastructureSearchableDropdown
          value={progressStatusFilter}
          onChange={(val: string | number) => setProgressStatusFilter(String(val))}
          className="w-full sm:w-44"
          options={TRAINER_MEMBERS_MEMBER_PROGRESS_OPTIONS.map((option) => ({ ...option, label: t(option.labelKey) }))}
          ariaLabel={t('TEXT_PROGRESS_STATUS')}
          testId="trainer-members-members-toolbar-progress-status-filter"
        />

        <button
          type="button"
          onClick={() => setShowBroadcastModal(true)}
          className="min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm bg-primary hover:bg-primary-hover text-on-primary rounded-xl font-semibold shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          data-testid="trainer_members-broadcast-button"
        >
          <Megaphone size={18} strokeWidth={2} aria-hidden="true" />
          {t('TEXT_MESSAGE_TRAINEES')}
        </button>

        <button
          type="button"
          onClick={() => void handleExportCsv()}
          disabled={exportingCsv}
          className="min-h-11 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm border border-border bg-success-bg hover:bg-surface-hover rounded-xl motion-safe:transition-colors text-success-text font-semibold disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          data-testid="trainer_members-export-csv-button"
        >
          <Download size={18} strokeWidth={2} aria-hidden="true" />
          {exportingCsv ? t('TEXT_EXPORTING') : t('TEXT_EXPORT')}
        </button>

        <button
          type="button"
          onClick={handleRefresh}
          className="min-h-11 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm border border-border bg-info-bg hover:bg-surface-hover rounded-xl text-info-text font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          data-testid="trainer_members-trainermemberstoolbar-button_4"
        >
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
          {t('TEXT_REFRESH')}
        </button>
      </div>

      <TrainerMembersDirectoryAndProfileBroadcastModal
        isOpen={showBroadcastModal}
        onClose={() => setShowBroadcastModal(false)}
      />
    </div>
  );
}
