"use client";
import { useTranslations } from 'next-intl';
import { TrainerAttendanceMaskSensitiveData } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceDisplayFormatters';

interface TraineeItem {
  id: string;
  name: string;
  phone?: string;
}

interface TraineeChecklistProps {
  filteredMembers: TraineeItem[];
  selectedMemberIds: string[];
  memberFilterText: string;
  onFilterChange: (val: string) => void;
  onToggleMember: (id: string) => void;
  onSelectAllFiltered: (ids: string[]) => void;
  onClearAll: () => void;
}

export function TrainerOperationsMemberAttendanceTraineeChecklist({
  filteredMembers,
  selectedMemberIds,
  memberFilterText,
  onFilterChange,
  onToggleMember,
  onSelectAllFiltered,
  onClearAll,
}: TraineeChecklistProps) {
  const t = useTranslations('TRAINER_ATTENDANCE');
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <input
          type="text"
          maxLength={120}
          value={memberFilterText}
          onChange={(e) => onFilterChange(e.target.value)}
          placeholder={t('TEXT_MA_CHECKLIST_SEARCH_PLACEHOLDER')}
          aria-label={t('TEXT_MA_CHECKLIST_SEARCH_ARIA')}
          className="min-h-11 flex-1 px-3 py-1.5 bg-input border border-border-input rounded-lg text-xs text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        />
        {filteredMembers.length > 0 && (
          <button
            type="button"
            onClick={() => onSelectAllFiltered(filteredMembers.map((m) => m.id))}
            className="min-h-11 px-3 py-1.5 text-xs font-semibold bg-input border border-border rounded-lg text-primary-text hover:bg-primary-subtle shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {filteredMembers.every((m) => selectedMemberIds.includes(m.id)) ? t('TEXT_MA_DESELECT') : t('TEXT_MA_SELECT_ALL')}
          </button>
        )}
      </div>

      <div className="max-h-40 overflow-y-auto custom-scrollbar border border-border rounded-xl p-2 space-y-1 bg-card">
        {filteredMembers.length === 0 ? (
          <p className="text-xs text-text-secondary text-center py-3">{t('TEXT_MA_NO_MATCHING_TRAINEES')}</p>
        ) : (
          filteredMembers.map((m) => {
            const isChecked = selectedMemberIds.includes(m.id);
            return (
              <label
                key={m.id}
                className={`min-h-11 flex items-center gap-2.5 p-2 rounded-lg cursor-pointer motion-safe:transition-all ${
                  isChecked
                    ? 'bg-primary-subtle border border-primary'
                    : 'hover:bg-input border border-transparent'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleMember(m.id)}
                  className="w-4 h-4 rounded text-text-primary border-border-input focus:ring-focus-ring"
                />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-semibold text-text-primary block truncate">{m.name}</span>
                  {m.phone && <span className="text-xs text-text-secondary">{TrainerAttendanceMaskSensitiveData(m.phone)}</span>}
                </div>
              </label>
            );
          })
        )}
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-text-primary">
          {t('TEXT_MA_CHECKED_FOR_BATCH', { count: selectedMemberIds.length })}
        </span>
        {selectedMemberIds.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-11 px-2 text-xs text-text-secondary hover:text-danger-text underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded cursor-pointer"
          >
            {t('TEXT_MA_CLEAR')}
          </button>
        )}
      </div>
    </div>
  );
}
