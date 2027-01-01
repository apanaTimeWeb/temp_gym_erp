// RESPONSIBILITY: Defines props for the affiliate payout history table and toolbar.
import type {
  AffiliatePayoutRecord,
  AffiliatePayoutStatusFilter,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/types/superadmin_affiliates_payout_history.types';

export interface SuperadminAffiliatesPayoutHistoryProps {
  payouts: AffiliatePayoutRecord[];
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: AffiliatePayoutStatusFilter;
  onStatusFilterChange: (value: AffiliatePayoutStatusFilter) => void;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalRecords: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onClearFilters: () => void;
}
