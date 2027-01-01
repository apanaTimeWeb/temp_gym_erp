// RESPONSIBILITY: TypeScript contracts for raw DB snapshots and FE ReportSummary wire DTO.
// FLOW: Repositories -> Raw snapshots -> Service -> Wire response.

export interface ReportKpiWire {
  totalRevenue: number;
  totalMembers: number;
  avgAttendanceRate: number;
  totalExpenses: number;
  netProfit: number;
  newMembersThisMonth: number;
  churnRate: number;
  activeMembers: number;
}

export interface RevenuePointWire {
  month: string;
  revenue: number;
  expenses: number;
  profit: number;
}

export interface AttendancePointWire {
  date: string;
  present: number;
  absent: number;
  rate: number;
}

export interface MemberChurnPointWire {
  month: string;
  newMembers: number;
  churned: number;
  active: number;
}

export interface ExpenseBreakdownWire {
  category: string;
  amount: number;
  percentage: number;
}

export interface TrainerPerformanceWire {
  id: string;
  trainerName: string;
  specialization: string;
  activeClients: number;
  sessionsCompleted: number;
  completionRate: number;
  avgRating: number;
  revenueGenerated: number;
  retentionRate: number;
}

export interface BranchComparisonWire {
  gymBranch: string;
  monthlyRevenue: number;
  activeMembers: number;
  attendanceRate: number;
  trainerUtilization: number;
  isCurrentBranch: boolean;
  status: 'EXCELLING' | 'ON_TRACK' | 'ATTENTION';
}

export interface ReportSummaryWireData {
  kpis: ReportKpiWire;
  revenueData: RevenuePointWire[];
  attendanceData: AttendancePointWire[];
  memberChurnData: MemberChurnPointWire[];
  expenseBreakdown: ExpenseBreakdownWire[];
  trainerPerformance: TrainerPerformanceWire[];
  branchComparisons: BranchComparisonWire[];
}

export interface ReportsFinanceSnapshot {
  todayDate: string;
  totalRevenueMinor: number;
  monthlyRevenueMinor: number;
  totalExpensesMinor: number;
  revenueData: RevenuePointWire[];
  expenseBreakdown: ExpenseBreakdownWire[];
}

export interface ReportsOperationsSnapshot {
  branchName: string;
  totalMembers: number;
  activeMembers: number;
  newMembersThisMonth: number;
  churnRate: number;
  avgAttendanceRate: number;
  attendanceData: AttendancePointWire[];
  memberChurnData: MemberChurnPointWire[];
  trainerPerformance: TrainerPerformanceWire[];
  trainerUtilization: number;
}
