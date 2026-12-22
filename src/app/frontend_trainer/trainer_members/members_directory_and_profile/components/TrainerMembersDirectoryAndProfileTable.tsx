"use client";
// RESPONSIBILITY: Coordinates paginated Trainer Members directory desktop table, mobile cards, quick-view modal, and messaging hand-off.
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import TrainerMembersQuickViewModal from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileQuickViewModal';
import TrainerMembersDirectoryAndProfileTableDesktop from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileTableDesktop';
import TrainerMembersDirectoryAndProfileTableMobile from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileTableMobile';
import TrainerInfrastructurePagination from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileTrainerInfrastructurePagination';
import { useTrainerMembersFilters } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/hooks/useTrainerMembersDirectoryAndProfileFilters';
import { useTrainerMembersQuery } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/hooks/useTrainerMembersDirectoryAndProfileQuery';
import { useTrainerMembersStore } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/state/useTrainerMembersDirectoryAndProfileStore';
import { TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/utils/TrainerMembersDirectoryAndProfileTrainerInfrastructureConstants';
import type { TrainerMembersTableProps } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersMembersDirectoryAndProfileAuxiliaryTypes';
import type { TrainerMembersMember } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersDirectoryAndProfileTypes';

/** Browseable member directory table with desktop/mobile layouts, sorting, pagination, and quick-view modal. */
export default function TrainerMembersTable({ onOpenMember }: TrainerMembersTableProps) {
  const t = useTranslations('TRAINER_MEMBERS');
  const locale = useLocale();
  const [quickViewMember, setQuickViewMember] = useState<TrainerMembersMember | null>(null);
  const { search, debouncedSearch, statusFilter, progressStatusFilter, currentPage, setCurrentPage, sortBy, sortDirection, setSort } =
    useTrainerMembersFilters();
  const openMsg = useTrainerMembersStore((state) => state.openMsg);
  const { data, isPending, isError, isFetching, refetch } = useTrainerMembersQuery({
    page: currentPage,
    pageSize: TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE,
    search: debouncedSearch,
    status: statusFilter,
    progressStatus: progressStatusFilter,
    sortBy,
    sortDirection,
  });

  const members = data?.members ?? [];
  const totalMembers = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalMembers / TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE));
  const isFiltered = Boolean(search || statusFilter !== 'All' || progressStatusFilter !== 'All');

  const handleMessage = (member: TrainerMembersMember, channel: 'whatsapp' | 'email') => {
    openMsg({ name: member.name, phone: member.phone, email: member.email }, channel, '');
  };

  return (
    <div className="relative bg-card rounded-2xl shadow-card border border-border overflow-hidden flex flex-col h-full min-h-96">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-success z-10" />
      {isPending ? (
        <div className="flex items-center justify-center py-16 flex-1" aria-busy="true" data-testid="trainer_members-members-table_loading">
          <Loader2 className="motion-safe:animate-spin text-primary-text" strokeWidth={2} aria-label={t('TEXT_LOADING_MEMBER_STATISTICS')} size={24} />
        </div>
      ) : isError ? (
        <div role="alert" className="flex flex-col items-center justify-center gap-3 py-16 px-4 text-center flex-1" data-testid="trainer_members-members-table_error">
          <p className="text-sm font-semibold text-danger-text">{t('TEXT_UNABLE_TO_LOAD_MEMBERS_PLEASE_RETRY')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60 cursor-pointer"
          >
            {isFetching ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : null}
            {t('TEXT_RETRY')}
          </button>
        </div>
      ) : (
        <>
          <TrainerMembersDirectoryAndProfileTableDesktop
            members={members}
            locale={locale}
            isFiltered={isFiltered}
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={setSort}
            onOpenMember={onOpenMember}
            onQuickView={setQuickViewMember}
            onMessage={handleMessage}
          />
          <TrainerMembersDirectoryAndProfileTableMobile
            members={members}
            locale={locale}
            isFiltered={isFiltered}
            onOpenMember={onOpenMember}
            onQuickView={setQuickViewMember}
            onMessage={handleMessage}
          />
          <TrainerInfrastructurePagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalMembers}
            itemsPerPage={TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      <TrainerMembersQuickViewModal
        member={quickViewMember}
        onClose={() => setQuickViewMember(null)}
        onOpenFullProfile={onOpenMember}
        onMessage={handleMessage}
      />
    </div>
  );
}

export type { TrainerMembersTableProps } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersMembersDirectoryAndProfileAuxiliaryTypes';
