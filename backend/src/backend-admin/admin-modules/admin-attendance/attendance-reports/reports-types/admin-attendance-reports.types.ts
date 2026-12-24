// RESPONSIBILITY: Internal raw SQL row types and canonical API response contracts for attendance-reports.
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController.

export interface ReportBranchRow {
  readonly id: string;
  readonly name: string;
}

export interface BranchAttendanceTotalRow {
  readonly branch_id: string;
  readonly total_check_ins: number | string;
  readonly total_records: number | string;
}

export interface BranchWeekdayAttendanceRow {
  readonly branch_id: string;
  readonly iso_dow: number | string;
  readonly check_ins: number | string;
  readonly total_records: number | string;
}

export interface AttendanceSummaryRowView {
  readonly gymId: string;
  readonly gymName: string;
  readonly avgDailyAttendance: number;
  readonly peakDay: string;
  readonly attendanceRate: number;
  readonly totalCheckIns: number;
}

export interface AttendanceHeatmapCellView {
  readonly gymId: string;
  readonly gymName: string;
  readonly day: string;
  readonly count: number;
  readonly rate: number;
}

export type AttendanceReportPayload = {
  readonly attendanceSummary: AttendanceSummaryRowView[];
  readonly attendanceHeatmap: AttendanceHeatmapCellView[];
};

export type AttendanceReportResult = {
  readonly success: true;
  readonly message: string;
  readonly data: AttendanceReportPayload;
  readonly requestId: string;
};

export type AttendanceReportBranchRefsResult = {
  readonly success: true;
  readonly message: string;
  readonly data: { readonly items: ReportBranchRow[] };
  readonly requestId: string;
};
