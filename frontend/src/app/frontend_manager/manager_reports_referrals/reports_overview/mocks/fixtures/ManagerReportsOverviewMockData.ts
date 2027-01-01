import type { ReportSummary } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/types/manager_reports_overview.types';

/**
 * @description Provides the ManagerReportsOverviewMockData implementation for the reports module.
 * @dependencies @/app/frontend_manager/manager_reports_referrals/manager_reports_types/ManagerReportsOverviewTypes
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
export const MOCK_REPORT_SUMMARY: ReportSummary = {
  kpis: {
    totalRevenue: 150000000,
    totalMembers: 450,
    avgAttendanceRate: 65,
    totalExpenses: 250000,
    netProfit: 1250000,
    newMembersThisMonth: 25,
    churnRate: 2.5,
    activeMembers: 420 },
  revenueData: [
    { month: 'Jan', revenue: 11000000, expenses: 2000000, profit: 9000000 },
    { month: 'Feb', revenue: 11500000, expenses: 2200000, profit: 9300000 },
    { month: 'Mar', revenue: 12000000, expenses: 2100000, profit: 9900000 },
    { month: 'Apr', revenue: 11800000, expenses: 2500000, profit: 9300000 },
    { month: 'May', revenue: 12500000, expenses: 2000000, profit: 10500000 },
  ],
  attendanceData: [
    { date: 'Mon', present: 150, absent: 50, rate: 75 },
    { date: 'Tue', present: 140, absent: 60, rate: 70 },
    { date: 'Wed', present: 160, absent: 40, rate: 80 },
    { date: 'Thu', present: 130, absent: 70, rate: 65 },
    { date: 'Fri', present: 170, absent: 30, rate: 85 },
  ],
  memberChurnData: [
    { month: 'Jan', newMembers: 30, churned: 10, active: 400 },
    { month: 'Feb', newMembers: 25, churned: 12, active: 413 },
    { month: 'Mar', newMembers: 35, churned: 8, active: 440 },
  ],
  expenseBreakdown: [
    { category: 'Rent', amount: 10000000, percentage: 40 },
    { category: 'Salaries', amount: 9000000, percentage: 36 },
    { category: 'Equipment Maintenance', amount: 3500000, percentage: 14 },
    { category: 'Utilities', amount: 2500000, percentage: 10 },
  ],
  trainerPerformance: [
    { id: 'tr-1', trainerName: 'Vikram Singh', specialization: 'Strength & Conditioning', activeClients: 14, sessionsCompleted: 48, completionRate: 98, avgRating: 4.9, revenueGenerated: 145000, retentionRate: 92 },
    { id: 'tr-2', trainerName: 'Ananya Sharma', specialization: 'Pilates & Mobility', activeClients: 12, sessionsCompleted: 42, completionRate: 95, avgRating: 4.8, revenueGenerated: 128000, retentionRate: 89 },
    { id: 'tr-3', trainerName: 'Rahul Verma', specialization: 'CrossFit & HIIT', activeClients: 10, sessionsCompleted: 36, completionRate: 92, avgRating: 4.7, revenueGenerated: 110000, retentionRate: 85 },
    { id: 'tr-4', trainerName: 'Priya Patel', specialization: 'Functional & Weight Loss', activeClients: 15, sessionsCompleted: 52, completionRate: 97, avgRating: 4.9, revenueGenerated: 160000, retentionRate: 94 },
  ],
  benchmarks: [
    { title: 'Monthly Revenue', target: '₹15,00,000', actual: '₹15,60,000', percentage: 104, status: 'EXCEEDED', delta: '+4.0% vs target' },
    { title: 'Active Gym Members', target: '400 members', actual: '420 members', percentage: 105, status: 'EXCEEDED', delta: '+20 members' },
    { title: 'Daily Member Attendance', target: '70% avg', actual: '74.2% avg', percentage: 106, status: 'EXCEEDED', delta: '+4.2% higher' },
    { title: 'Trainer Session Utilization', target: '85% capacity', actual: '92% capacity', percentage: 108, status: 'EXCEEDED', delta: '+7.0% efficiency' },
    { title: 'Member Retention Rate', target: '95.0%', actual: '97.5%', percentage: 102.6, status: 'EXCEEDED', delta: '+2.5% retention' },
    { title: 'Inquiry to Member Conversion', target: '30.0%', actual: '34.8%', percentage: 116, status: 'EXCEEDED', delta: '+4.8% conversion' },
  ],
  branchComparisons: [
    { gymBranch: 'Andheri East (Your Branch)', monthlyRevenue: 156000000, activeMembers: 420, attendanceRate: 74.2, trainerUtilization: 92.0, isCurrentBranch: true, status: 'EXCELLING' },
    { gymBranch: 'Bandra West (Benchmark)', monthlyRevenue: 182000000, activeMembers: 480, attendanceRate: 72.5, trainerUtilization: 89.5, status: 'EXCELLING' },
    { gymBranch: 'Powai Central', monthlyRevenue: 139000000, activeMembers: 360, attendanceRate: 68.0, trainerUtilization: 84.0, status: 'ON_TRACK' },
    { gymBranch: 'Thane West', monthlyRevenue: 115000000, activeMembers: 310, attendanceRate: 64.5, trainerUtilization: 78.0, status: 'ATTENTION' },
  ],
};
