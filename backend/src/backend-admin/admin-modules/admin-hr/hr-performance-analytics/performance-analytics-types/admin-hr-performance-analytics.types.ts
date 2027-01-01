// RESPONSIBILITY: Internal TENANT_DB row types and canonical API response contracts for hr-performance-analytics.
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController.

import type {
  HR_PERF_PERIODS,
  HR_PERF_SORT_DIRS,
  HR_PERF_SORT_KEYS,
} from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-constants/admin-hr-performance-analytics.constants';

export type HrPerfPeriod = (typeof HR_PERF_PERIODS)[number];
export type HrPerfSortKey = (typeof HR_PERF_SORT_KEYS)[number];
export type HrPerfSortDir = (typeof HR_PERF_SORT_DIRS)[number];
export type HrPerfStatus = 'EXCELLENT' | 'AVERAGE' | 'POOR';

export interface HrPerfDateWindow {
  readonly period: HrPerfPeriod;
  readonly startDate: string;
  readonly endDate: string;
  readonly timezone: string;
}

export interface HrPerfRawRow {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly branchName: string;
  readonly sessionsTaken: number;
  readonly ptAssignmentsCount: number;
  readonly membersAdded: number;
  readonly attendanceLogsCount: number;
  readonly attendancePct: number;
  readonly ratingCount: number;
  readonly avgRating: number;
}

export interface StaffPerformanceRecordView {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly branchName: string;
  readonly sessionsTaken: number;
  readonly ptAssignmentsCount: number;
  readonly membersAdded: number;
  readonly membersAddedAvailable: boolean;
  readonly attendanceLogsCount: number;
  readonly attendancePct: number;
  readonly rating: number;
  readonly ratingCount: number;
  readonly ratingAvailable: boolean;
  readonly status: HrPerfStatus;
}

export type HrPerfResult = {
  readonly success: true;
  readonly message: string;
  readonly data: StaffPerformanceRecordView[];
  readonly requestId: string;
};
