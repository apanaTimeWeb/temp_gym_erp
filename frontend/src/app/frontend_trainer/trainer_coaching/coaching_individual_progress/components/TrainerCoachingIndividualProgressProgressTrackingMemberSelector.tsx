"use client";
// RESPONSIBILITY: Multi-member selector for the comparison view.
// DATA FLOW: useTrainerProgressTrackingLogic → TrainerProgressTrackingMemberSelector
// Max TRAINER_PROGRESS_TRACKING_COMPARISON_MAX_MEMBERS members can be selected at once.
// Scalable layout: handles large member rosters via instant search, scrollable container, and active selection chips.

import { useState, useMemo } from 'react';
import { Users, Search, X, Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { TRAINER_PROGRESS_TRACKING_COMPARISON_MAX_MEMBERS } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/utils/TrainerCoachingIndividualProgressProgressTrackingConstants';
import type { TrainerProgressTrackingMemberSelectorProps } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/types/TrainerCoachingIndividualProgressProgressTrackingMemberSelectorProps';

/**
 * @description Multi-member selector for the comparison view with searchable and scrollable controls for scalable rosters.
 * @dependencies useTrainerProgressTrackingLogic → TrainerProgressTrackingMemberSelector
 */
export default function TrainerProgressTrackingMemberSelector({ allMembers, selectedIds, onToggle }: TrainerProgressTrackingMemberSelectorProps) {
  const t = useTranslations('TRAINER_PROGRESS_TRACKING');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected members list
  const selectedMembers = useMemo(() => {
    return allMembers.filter((m) => selectedIds.includes(m.id));
  }, [allMembers, selectedIds]);

  // Filtered members according to search query
  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allMembers;
    return allMembers.filter((m) => m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q));
  }, [allMembers, searchQuery]);

  const isMaxReached = selectedIds.length >= TRAINER_PROGRESS_TRACKING_COMPARISON_MAX_MEMBERS;

  return (
    <div className="bg-card rounded-xl border border-border p-4 sm:p-5 space-y-4 shadow-card">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-primary-subtle text-primary-text">
            <Users size={18} strokeWidth={2} />
          </div>
          <div>
            <span className="text-sm font-bold text-text-primary">{t("TEXT_SELECT_MEMBERS_TO_COMPARE")}</span>
            <p className="text-xs text-text-secondary">
              {t("TEXT_SHOWING_MEMBERS_COUNT", { count: filteredMembers.length, total: allMembers.length })}
            </p>
          </div>
          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
            isMaxReached
              ? 'bg-warning-bg text-warning-text border-warning'
              : 'bg-input text-text-secondary border-border'
          }`}>
            {selectedIds.length} / {TRAINER_PROGRESS_TRACKING_COMPARISON_MAX_MEMBERS}
          </span>
        </div>

        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={() => selectedIds.forEach(id => onToggle(id))}
            className="min-h-11 inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-danger-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95"
            data-testid="trainer_progress_tracking-trainerprogresstrackingmemberselector-button_1"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
            {t("TEXT_CLEAR_ALL")}
          </button>
        )}
      </div>

      {/* Selected Members Chips Bar */}
      {selectedMembers.length > 0 && (
        <div className="rounded-lg bg-surface-highlight border border-border p-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>{t("TEXT_SELECTED_MEMBERS")} ({selectedMembers.length}):</span>
            {isMaxReached && (
              <span className="text-warning-text text-xs">
                {t("TEXT_MAX_MEMBERS_SELECTED", { max: TRAINER_PROGRESS_TRACKING_COMPARISON_MAX_MEMBERS })}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedMembers.map((m) => (
              <div
                key={`selected-${m.id}`}
                className="inline-flex items-center gap-1.5 bg-primary text-on-primary ps-3 pe-1.5 py-1 rounded-full text-xs font-semibold shadow-card"
                data-testid={`trainer_progress_tracking-selected-chip-${m.id}`}
              >
                <Check size={18} strokeWidth={2} aria-hidden="true" />
                <span>{m.name}</span>
                <button
                  type="button"
                  onClick={() => onToggle(m.id)}
                  aria-label={t('TEXT_IP_REMOVE_MEMBER', { name: m.name })}
                  className="min-h-11 min-w-11 -my-2 inline-flex items-center justify-center rounded-full hover:bg-overlay-backdrop focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
                >
                  <X size={18} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search Input Filter for large numbers of students */}
      <div className="relative">
        <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
        <input
          type="text"
          maxLength={120}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t("TEXT_SEARCH_MEMBERS")}
          data-testid="trainer_progress_tracking-member-search-input"
          className="w-full min-h-11 ps-10 pe-11 py-2 bg-input border border-border-input rounded-lg text-xs text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-border-focus motion-safe:transition-all"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label={t('TEXT_IP_CLEAR_SEARCH')}
            className="absolute end-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Scrollable Member Roster */}
      <div className="max-h-48 overflow-y-auto custom-scrollbar border border-border rounded-lg p-2 bg-input">
        {filteredMembers.length === 0 ? (
          <div className="py-6 text-center space-y-2">
            <p className="text-xs text-text-secondary">
              {t("TEXT_NO_MEMBERS_MATCH_SEARCH", { query: searchQuery })}
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs text-primary-text hover:underline font-semibold"
            >
              {t("TEXT_CLEAR_SEARCH")}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {filteredMembers.map((m) => {
              const isSelected = selectedIds.includes(m.id);
              const isDisabled = !isSelected && isMaxReached;
              return (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => !isDisabled && onToggle(m.id)}
                  disabled={isDisabled}
                  aria-pressed={isSelected}
                  className={`min-h-11 px-3 py-1.5 rounded-full text-xs font-semibold border motion-safe:transition-all ${
                    isSelected
                      ? 'bg-primary text-on-primary border-border-focus shadow-card'
                      : isDisabled
                      ? 'bg-input text-text-disabled border-border cursor-not-allowed opacity-60'
                      : 'bg-input text-text-secondary border-border hover:border-border-focus hover:text-primary-text'
                  } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95`}
                  data-testid={`trainer_progress_tracking-progress-member-selector-${m.id}`}
                >
                  {m.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Helper text footer */}
      <div className="flex items-center justify-between text-xs">
        {selectedIds.length < 2 ? (
          <p className="text-text-secondary italic">{t("TEXT_SELECT_AT_LEAST_2_MEMBERS_TO_COMPARE")}</p>
        ) : (
          <span className="text-success-text font-medium">{t('TEXT_IP_MEMBERS_READY_COUNT', { count: selectedIds.length })}</span>
        )}
      </div>
    </div>
  );
}
