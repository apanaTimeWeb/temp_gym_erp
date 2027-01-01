// RESPONSIBILITY: Internal TENANT_DB row types and canonical API response contracts for finance-payroll-report (Rules 109, 118).
// FLOW: Repo -> Mapper -> QueryService -> QueryController.

export interface PayrollReportRawRow {
  readonly gymId: string;
  readonly gymName: string;
  readonly currency: string;
  readonly totalStaff: number;
  readonly totalPayrollMinor: string;
  readonly paidMinor: string;
  readonly pendingMinor: string;
  readonly advancesMinor: string;
}

export interface PayrollSummaryRowView {
  readonly gymId: string;
  readonly gymName: string;
  readonly currency: string;
  readonly totalStaff: number;
  readonly totalPayroll: number;
  readonly totalPayrollMinor: string;
  readonly paid: number;
  readonly paidMinor: string;
  readonly pending: number;
  readonly pendingMinor: string;
  readonly advances: number;
  readonly advancesMinor: string;
}

export interface PayrollBranchRefView {
  readonly id: string;
  readonly name: string;
  readonly code: string;
}

export type PayrollReportResult = {
  readonly success: true;
  readonly message: string;
  readonly data: { readonly payrollSummary: PayrollSummaryRowView[] };
  readonly requestId: string;
};

export type PayrollBranchRefsResult = {
  readonly success: true;
  readonly message: string;
  readonly data: PayrollBranchRefView[];
  readonly requestId: string;
};
