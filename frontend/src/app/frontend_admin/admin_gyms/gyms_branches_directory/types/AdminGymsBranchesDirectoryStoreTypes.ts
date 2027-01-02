// RESPONSIBILITY: Defines feature-local TypeScript contracts for branches_directory UI state store.
// DATA FLOW: URL/API schema and module state → typed contracts → feature API/hooks/components/tests (admin_branches/branches_directory/types/AdminGymsBranchesDirectoryStoreTypes.ts)

import type { AdminBranchesTimeRange } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryTimeRangeTypes';
import type {
  AdminBranchesFormMode,
  AdminBranchesStatusFilter,
  DetailView,
} from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryUiTypes';

export interface AdminBranchesStore {
  search: string;
  setSearch: (value: string) => void;
  statusFilter: AdminBranchesStatusFilter;
  setStatusFilter: (value: AdminBranchesStatusFilter) => void;
  timeRange: AdminBranchesTimeRange;
  setTimeRange: (range: AdminBranchesTimeRange) => void;
  startDate: string;
  setStartDate: (date: string) => void;
  endDate: string;
  setEndDate: (date: string) => void;
  selectedBranchId: string | null;
  setSelectedBranchId: (id: string | null) => void;
  detailView: DetailView | null;
  setDetailView: (view: DetailView | null) => void;
  formModalMode: AdminBranchesFormMode;
  editingBranchId: string | null;
  openCreateModal: () => void;
  openEditModal: (branchId: string) => void;
  closeFormModal: () => void;
  statusTargetBranchId: string | null;
  openStatusModal: (branchId: string) => void;
  closeStatusModal: () => void;
}
