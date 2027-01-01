import type { ApiResponse } from '@/lib/api';
import { buildMockSuccess, buildMockFailure } from '@/lib/mock_response';

// Manager Mock Fixture Imports
import { MOCK_DASHBOARD_STATS } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/mocks/ManagerDashboardOverviewMockData';
import { MOCK_MEMBERS, MOCK_MEMBER_STATS } from '@/app/frontend_manager/manager_members/members_directory/mocks/fixtures/ManagerMembersDirectoryMockData';
import { MOCK_ATTENDANCE_STATS, MOCK_ATTENDANCE_RECORDS } from '@/app/frontend_manager/manager_attendance/attendance_tracking/mocks/fixtures/ManagerAttendanceTrackingMockData';
import { MANAGER_ATTENDANCE_TRACKING_MEMBER_SNAPSHOTS, MANAGER_ATTENDANCE_TRACKING_STAFF_SNAPSHOTS } from '@/app/frontend_manager/manager_attendance/attendance_tracking/mocks/fixtures/ManagerAttendanceTrackingQrMockData';
import { MOCK_FINANCE_SUMMARY, MOCK_PAYMENTS } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/mocks/fixtures/ManagerFinancePaymentsAndSummaryMockData';
import { MOCK_EXPENSES_LIST } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/mocks/fixtures/ManagerExpenseRegisterAndReportingMockData';
import { createManagerPayrollAndLedgerFixtureSet, MOCK_PAYROLL_AND_LEDGER_MONTH } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/mocks/fixtures/ManagerPayrollAndLedgerMockData';
import { MOCK_NOTIFICATIONS } from '@/app/frontend_manager/manager_communications/notifications_inbox/mocks/fixtures/ManagerNotificationsInboxMockData';
import { MOCK_CAMPAIGNS, MOCK_AUTOMATIONS, MOCK_COMM_KPI, MOCK_CANCELLED_MEMBERS, MOCK_CANCELLATIONS_KPI } from '@/app/frontend_manager/manager_communications/communications_automations/mocks/fixtures/ManagerCommunicationsAutomationsMockData';
import { MOCK_SEGMENT_MEMBERS } from '@/app/frontend_manager/manager_communications/communications_compose/mocks/handlers/ManagerCommunicationsComposeMockHandlers';
import { MOCK_SALES_OVERVIEW, MOCK_MEMBERSHIP_REPORT, MOCK_PENDING_PAYMENTS, MOCK_ALL_MEMBERSHIPS } from '@/app/frontend_manager/manager_sales_billing/sales_overview/mocks/fixtures/ManagerSalesOverviewMockData';
import { MOCK_PRODUCTS, MOCK_ORDERS, MOCK_STORE_SUMMARY } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/mocks/fixtures/ManagerStoreProductsCatalogMockData';
import { MOCK_PT_KPIS, MOCK_PT_PACKAGES, MOCK_PT_WORKLOAD, MOCK_PT_ASSIGNMENTS } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/mocks/fixtures/ManagerPtAssignmentsMockData';
import { MOCK_TRAINERS, buildMockScheduleKpis } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/mocks/fixtures/ManagerTrainerScheduleMockData';
import { MOCK_INQUIRIES } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/mocks/fixtures/ManagerInquiriesPipelineMockData';
import { MOCK_REFERRALS, MOCK_REFERRALS_KPIS } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/mocks/fixtures/ManagerReferralsRewardsMockData';
import { MOCK_REPORT_SUMMARY } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/mocks/fixtures/ManagerReportsOverviewMockData';
import { MOCK_PLANS } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/mocks/fixtures/ManagerMembershipLifecycleMockData';
import { MOCK_PLANS_MEMBERSHIP_OVERVIEW } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/mocks/fixtures/ManagerMembershipLifecycleMembershipMockData';
import { MOCK_MANAGER_WORKOUT_PLANSS } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/mocks/fixtures/ManagerAssignedWorkoutPlansMockData';
import { MOCK_WORKOUT_ASSIGNMENTS } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/mocks/fixtures/ManagerWorkoutPlansAssignmentMockData';
import { MOCK_MANAGER_WORKOUT_EXERCISES } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/mocks/fixtures/ManagerExerciseLibraryExerciseMockData';
import { MOCK_MANAGER_DIET_PLANS } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/mocks/fixtures/ManagerLibraryDietPlansDietMockData';
import { MOCK_MANAGER_BUSINESS_SETTINGS } from '@/app/frontend_manager/manager_dashboard/business_settings/mocks/fixtures/ManagerBusinessSettingsMockData';
import { managerAllSettingsSchema } from '@/app/frontend_manager/manager_dashboard/business_settings/schemas/manager_business_settings.schemas';
import { MOCK_PROFILE } from '@/app/frontend_manager/manager_dashboard/profile_and_security/mocks/fixtures/ManagerProfileAndSecurityMockData';
import { MOCK_GRIEVANCE_TICKETS } from '@/app/frontend_manager/manager_grievances/grievance_resolution/mocks/fixtures/ManagerGrievanceResolutionMockFixtures';
import { MOCK_MAINTENANCE_TICKETS } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/mocks/fixtures/ManagerMaintenanceRequestsMockFixtures';
import { MOCK_SUPPORT_TICKETS } from '@/app/frontend_manager/manager_help_support/support_tickets/mocks/fixtures/ManagerSupportTicketsMockData';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '@/app/frontend_manager/manager_help_support/support_tickets/constants/manager_support_tickets.constants';



// In-memory mutable states
const hrData = createManagerPayrollAndLedgerFixtureSet(15, MOCK_PAYROLL_AND_LEDGER_MONTH);
let currentNotifications = [...MOCK_NOTIFICATIONS];
let currentGrievances = structuredClone(MOCK_GRIEVANCE_TICKETS);
let currentMaintenance = structuredClone(MOCK_MAINTENANCE_TICKETS);
let currentSupportTickets = structuredClone(MOCK_SUPPORT_TICKETS);
let supportTicketSeq = 9000;
let currentInquiries = structuredClone(MOCK_INQUIRIES);
let currentExpenses = [...MOCK_EXPENSES_LIST];
let currentSettings = structuredClone(MOCK_MANAGER_BUSINESS_SETTINGS);
let currentProfile = structuredClone(MOCK_PROFILE);
let currentPtAssignments = [...MOCK_PT_ASSIGNMENTS];
const currentScheduleTrainers = structuredClone(MOCK_TRAINERS);
let currentExercises = [...MOCK_MANAGER_WORKOUT_EXERCISES];
let currentWorkouts = structuredClone(MOCK_MANAGER_WORKOUT_PLANSS);
let currentDietPlans = [...MOCK_MANAGER_DIET_PLANS];
let currentAttendanceRecords = [...MOCK_ATTENDANCE_RECORDS];
let currentPlans = [...MOCK_PLANS];
let currentProducts = [...MOCK_PRODUCTS];
let currentReferrals = [...MOCK_REFERRALS];
let currentPayments = [...MOCK_PAYMENTS];
let currentCampaigns = [...MOCK_CAMPAIGNS];
let currentAutomations = [...MOCK_AUTOMATIONS];

export function handleManagerMockApiRequest(
  urlPath: string,
  method: string,
  searchParams: URLSearchParams,
  options: RequestInit = {}
): ApiResponse<unknown> | null {
  // Normalize manager prefix: "/api/v1/manager/..." or "/manager/..."
  let path = urlPath;
  if (path.startsWith('/api/v1/manager/')) {
    path = path.slice('/api/v1/manager/'.length);
  } else if (path.startsWith('/api/v1/manager')) {
    path = path.slice('/api/v1/manager'.length);
  } else if (path.startsWith('/manager/')) {
    path = path.slice('/manager/'.length);
  } else {
    return null;
  }

  // 1. DASHBOARD
  if (path === 'dashboard/stats' || path === 'dashboard') {
    const range = (searchParams.get('range') || 'this_month').trim().toLowerCase();
    const startDate = searchParams.get('startDate')?.trim();
    const endDate = searchParams.get('endDate')?.trim();
    const isValidDate = (v: string): boolean => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
      const ms = Date.parse(`${v}T00:00:00.000Z`);
      return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === v;
    };
    if (
      range === 'custom' &&
      ((startDate && !isValidDate(startDate)) ||
        (endDate && !isValidDate(endDate)) ||
        (startDate && endDate && startDate > endDate))
    ) {
      return buildMockFailure('Custom date range is invalid.', 400);
    }

    let stats = structuredClone(MOCK_DASHBOARD_STATS);
    if (range === 'last_month') {
      stats = {
        ...stats,
        newMembersThisMonth: 38,
        monthlyRevenue: 7800000,
        todayCollection: 7800000,
        todayAttendance: 185,
        pendingPayments: 18500,
        newInquiries: 29,
        revenueGrowthPercent: 8.4,
        totalPTRevenue: 22000,
        churnRate: 3.8,
        revenueChart: [
          { month: 'Dec', revenue: 7200000 },
          { month: 'Jan', revenue: 7500000 },
          { month: 'Feb', revenue: 8000000 },
          { month: 'Mar', revenue: 7800000 },
          { month: 'Apr', revenue: 8200000 },
        ],
        memberGrowth: [
          { month: 'Dec', count: 1050 },
          { month: 'Jan', count: 1100 },
          { month: 'Feb', count: 1150 },
          { month: 'Mar', count: 1200 },
          { month: 'Apr', count: 1220 },
        ],
      };
    } else if (range === 'last_3_months') {
      stats = {
        ...stats,
        newMembersThisMonth: 122,
        monthlyRevenue: 24500000,
        todayCollection: 24500000,
        todayAttendance: 195,
        pendingPayments: 24000,
        newInquiries: 98,
        revenueGrowthPercent: 15.2,
        totalPTRevenue: 71000,
        churnRate: 4.0,
      };
    } else if (range === 'this_year' || range === 'yearly') {
      stats = {
        ...stats,
        newMembersThisMonth: 480,
        monthlyRevenue: 95000000,
        totalRevenue: 95000000,
        todayCollection: 95000000,
        todayAttendance: 210,
        pendingPayments: 45000,
        newInquiries: 380,
        revenueGrowthPercent: 24.0,
        totalPTRevenue: 285000,
        churnRate: 4.1,
      };
    } else if (range === 'weekly') {
      stats = {
        ...stats,
        newMembersThisMonth: 12,
        monthlyRevenue: 1950000,
        todayCollection: 1950000,
        todayAttendance: 195,
        pendingPayments: 8000,
        newInquiries: 8,
        revenueGrowthPercent: 5.0,
        totalPTRevenue: 6000,
      };
    } else if (range === 'custom') {
      stats = {
        ...stats,
        newMembersThisMonth: 25,
        monthlyRevenue: 4800000,
        newInquiries: 19,
        revenueGrowthPercent: 9.1,
        totalPTRevenue: 15000,
      };
    }
    const recentSearch = (searchParams.get('recentMembersSearch') || '').trim().toLowerCase();
    const rawPage = Number.parseInt(searchParams.get('recentMembersPage') || '1', 10);
    const rawLimit = Number.parseInt(searchParams.get('recentMembersLimit') || '5', 10);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 50) : 5;
    const filteredRecent = stats.recentMembers.filter((member) => {
      const planName = typeof member.plan === 'string' ? member.plan : member.plan.name;
      return !recentSearch || member.name.toLowerCase().includes(recentSearch) || planName.toLowerCase().includes(recentSearch);
    });
    const offset = (page - 1) * limit;
    stats.recentMembers = filteredRecent.slice(offset, offset + limit);
    stats.totalRecentMembers = filteredRecent.length;
    return buildMockSuccess(stats, 'Dashboard statistics loaded');
  }

  // 2. ATTENDANCE
  if (path === 'attendance/stats') {
    const range = searchParams.get('range');
    let stats = { ...MOCK_ATTENDANCE_STATS };
    if (range === 'last_month') {
      stats = { totalCheckIns: 3240, memberCheckIns: 2850, staffCheckIns: 390 };
    } else if (range === 'last_3_months') {
      stats = { totalCheckIns: 9800, memberCheckIns: 8600, staffCheckIns: 1200 };
    } else if (range === 'this_year') {
      stats = { totalCheckIns: 38500, memberCheckIns: 33800, staffCheckIns: 4700 };
    } else if (range === 'custom') {
      stats = { totalCheckIns: 860, memberCheckIns: 750, staffCheckIns: 110 };
    }
    return buildMockSuccess(stats, 'Attendance stats loaded');
  }
  if (path.startsWith('attendance/checkout/') || (path.startsWith('attendance/') && path.endsWith('/checkout'))) {
    const id = path.includes('/checkout/') ? path.split('/')[2] : path.split('/')[1];
    const rec = currentAttendanceRecords.find((r) => String(r.id) === String(id) || String(r.memberId) === String(id) || String(r.staffId) === String(id));
    if (rec) {
      const now = new Date();
      const checkOutTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      let durationMinutes = 60;
      if (rec.checkIn) {
        try {
          const [inH, inM] = rec.checkIn.split(':').map(Number);
          const [outH, outM] = checkOutTime.split(':').map(Number);
          if (inH !== undefined && inM !== undefined && outH !== undefined && outM !== undefined &&
              [inH, inM, outH, outM].every(Number.isFinite)) {
            durationMinutes = Math.max(1, (outH * 60 + outM) - (inH * 60 + inM));
          }
        } catch {}
      }
      const updatedRec = {
        ...rec,
        checkOut: checkOutTime,
        checkOutTime,
        durationMinutes,
      };
      currentAttendanceRecords = currentAttendanceRecords.map((r) => (String(r.id) === String(rec.id) ? updatedRec : r));
      return buildMockSuccess(updatedRec, 'Checkout recorded');
    }
    return buildMockSuccess(currentAttendanceRecords[0], 'Checkout recorded');
  }
  if (path === 'attendance/members') {
    return buildMockSuccess({ members: MANAGER_ATTENDANCE_TRACKING_MEMBER_SNAPSHOTS }, 'Attendance member snapshots loaded');
  }
  if (path === 'attendance/staff') {
    return buildMockSuccess({ staff: MANAGER_ATTENDANCE_TRACKING_STAFF_SNAPSHOTS }, 'Attendance staff snapshots loaded');
  }
  if (path === 'attendance/history') {
    return buildMockSuccess(currentAttendanceRecords, 'Attendance history loaded');
  }
  if (path === 'attendance') {
    if (method === 'POST') {
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        const dateStr = body.date
          ? (typeof body.date === 'string' && body.date.includes('T') ? body.date.split('T')[0] : body.date)
          : new Date().toISOString().split('T')[0];
        let checkInTime = body.checkIn;
        if (!checkInTime) {
          const now = new Date();
          checkInTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        }
        const memberObj = body.member || (body.memberId ? { name: MANAGER_ATTENDANCE_TRACKING_MEMBER_SNAPSHOTS.find((m) => String(m.id) === String(body.memberId))?.name || 'Rahul Sharma' } : undefined);
        const staffObj = body.staff || (body.staffId ? { name: MANAGER_ATTENDANCE_TRACKING_STAFF_SNAPSHOTS.find((s) => String(s.id) === String(body.staffId))?.name || 'Amit Kumar' } : undefined);

        const newRecord: (typeof currentAttendanceRecords)[number] = {
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          memberId: typeof body.memberId === 'string' && body.memberId.trim() ? body.memberId.trim() : undefined,
          staffId: typeof body.staffId === 'string' && body.staffId.trim() ? body.staffId.trim() : undefined,
          date: dateStr,
          checkIn: typeof checkInTime === 'string' && checkInTime.includes('T') ? checkInTime.slice(checkInTime.indexOf('T') + 1, checkInTime.indexOf('T') + 6) : String(checkInTime),
          checkOut: body.checkOut || undefined,
          type: (body.type || 'MEMBER').toUpperCase() as 'MEMBER' | 'STAFF',
          status: (body.status || 'PRESENT').toUpperCase(),
          member: memberObj,
          staff: staffObj,
          ...(body.sessionType ? { sessionType: body.sessionType } : {}),
          checkInMethod: body.checkInMethod || 'Manual',
        };
        currentAttendanceRecords = [newRecord, ...currentAttendanceRecords];
        return buildMockSuccess(newRecord, 'Attendance marked successfully');
      } catch {
        return buildMockSuccess(currentAttendanceRecords[0], 'Attendance marked');
      }
    }

    const search = (searchParams.get('search') || '').trim().toLowerCase();
    const date = searchParams.get('date') || '';
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';
    const status = (searchParams.get('status') || '').trim().toUpperCase();
    const type = (searchParams.get('type') || '').trim().toUpperCase();
    const page = Math.max(Number(searchParams.get('page') || '1'), 1);
    const limit = Math.max(Number(searchParams.get('limit') || '10'), 1);

    const filtered = currentAttendanceRecords.filter((record) => {
      const name = (record.member?.name || record.staff?.name || '').toLowerCase();
      const matchesSearch = !search || name.includes(search);
      const matchesDateRange = (!startDate || record.date >= startDate) && (!endDate || record.date <= endDate);
      const matchesDate = date ? record.date === date : matchesDateRange;
      const recordStatus = (record.status || '').toUpperCase();
      const matchesStatus =
        !status ||
        status === 'ALL' ||
        status === 'ALL_FILTER' ||
        recordStatus === status ||
        (status === 'PRESENT' && (recordStatus.includes('PRESENT') || Boolean(record.checkIn))) ||
        (status === 'ABSENT' && recordStatus.includes('ABSENT')) ||
        (status === 'LATE' && recordStatus.includes('LATE'));
      const matchesType = !type || record.type === type;
      return matchesSearch && matchesDate && matchesStatus && matchesType;
    });

    const start = (page - 1) * limit;
    const paginated = filtered.slice(start, start + limit);

    return buildMockSuccess(
      { attendances: paginated, total: filtered.length },
      'Attendance records loaded',
      { total: filtered.length, page, limit, totalPages: Math.ceil(filtered.length / limit) || 1 }
    );
  }

  // 3. MEMBERS
  if (path === 'members/stats') {
    return buildMockSuccess(MOCK_MEMBER_STATS, 'Member stats loaded');
  }
  if (path === 'members/export') {
    return buildMockSuccess({ members: MOCK_MEMBERS, total: MOCK_MEMBERS.length }, 'Members exported');
  }
  if (path === 'members/plans') {
    return buildMockSuccess(MOCK_PLANS, 'Membership plans loaded');
  }
  if (path === 'members/trainers') {
    const trainers = hrData.staff.filter((s) => s.role.toLowerCase().includes('trainer') || s.role.toLowerCase().includes('coach'));
    return buildMockSuccess(
      { staff: trainers.map((t) => ({ id: t.id, name: t.name, role: t.role })) },
      'Trainers loaded'
    );
  }
  if (path === 'members/diet-plans') {
    return buildMockSuccess(MOCK_MANAGER_DIET_PLANS, 'Diet plans loaded');
  }
  if (path === 'members/workouts') {
    return buildMockSuccess(MOCK_MANAGER_WORKOUT_PLANSS, 'Workouts loaded');
  }
  if (path.startsWith('members/') && path.endsWith('/diet')) {
    return buildMockSuccess({ success: true }, 'Diet plan assigned');
  }
  if (path.startsWith('members/') && path.endsWith('/workout')) {
    return buildMockSuccess({ success: true }, 'Workout plan assigned');
  }
  if (path.startsWith('members/') && path.endsWith('/renew')) {
    const memberId = path.split('/')[1];
    const found = MOCK_MEMBERS.find((m) => m.id === memberId);
    if (!found) return buildMockFailure('Member not found.', 404);
    return buildMockSuccess({ ...structuredClone(found), status: 'ACTIVE' }, 'Member renewed');
  }
  if (path.startsWith('members/') && path.endsWith('/attendance')) {
    return buildMockSuccess(currentAttendanceRecords.slice(0, 5), 'Member attendance loaded');
  }
  if (path.startsWith('members/') && path.endsWith('/payments')) {
    const memberId = path.split('/')[1];
    const member = MOCK_MEMBERS.find((m) => m.id === memberId);
    if (method === 'POST') {
      if (!member) return buildMockFailure('Member not found.', 404);
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        const amount = Number(body.amount);
        if (!Number.isFinite(amount) || amount <= 0) return buildMockFailure('Valid positive payment amount is required.', 400);
        const newPayment = {
          id: `pay-${Date.now()}`,
          invoiceNumber: `INV-${Date.now().toString().slice(-4)}`,
          memberId: member.id,
          member: { name: member.name, email: member.email ?? '', phone: member.phone, plan: member.plan ? { name: member.plan.name } : undefined },
          amount: Math.round(amount),
          gstAmount: Number(body.gstAmount) || 0,
          discountAmount: Number(body.discountAmount) || 0,
          taxableAmount: Number(body.taxableAmount) || Math.round(amount),
          method: typeof body.method === 'string' && body.method.trim() ? body.method.trim() : 'Cash',
          status: 'PAID' as const,
          paidAt: new Date().toISOString(),
          notes: typeof body.notes === 'string' ? body.notes : '',
        };
        currentPayments = [newPayment, ...currentPayments];
        return buildMockSuccess(structuredClone(newPayment), 'Payment recorded');
      } catch {
        return buildMockFailure('Malformed payment payload.', 400);
      }
    }
    return buildMockSuccess(currentPayments.slice(0, 5), 'Member payments loaded');
  }
  if (path === 'members' || path === 'members/') {
    if (method === 'POST') {
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        const name = typeof body.name === 'string' ? body.name.trim() : '';
        const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
        if (name.length < 2 || phone.length < 6) return buildMockFailure('Valid member name and phone are required.', 400);
        const nowIso = new Date().toISOString();
        const newMember = {
          ...body,
          id: `m-${Date.now()}`,
          name,
          phone,
          status: typeof body.status === 'string' && body.status ? body.status : 'ACTIVE',
          joinDate: typeof body.joinDate === 'string' && body.joinDate ? body.joinDate : nowIso.slice(0, 10),
        };
        return buildMockSuccess(structuredClone(newMember), 'Member added successfully');
      } catch {
        return buildMockFailure('Malformed member payload.', 400);
      }
    }
    const search = (searchParams.get('search') || '').trim().toLowerCase();
    const status = (searchParams.get('status') || '').trim().toUpperCase();
    const gender = (searchParams.get('gender') || '').trim().toUpperCase();
    const plan = (searchParams.get('plan') || '').trim();
    const expiryFrom = searchParams.get('expiryFrom') || '';
    const expiryTo = searchParams.get('expiryTo') || '';
    const page = Math.max(Number(searchParams.get('page') || '1'), 1);
    const limit = Math.max(Number(searchParams.get('limit') || '10'), 1);

    const filtered = MOCK_MEMBERS.filter((m) => {
      const matchesSearch = !search || m.name.toLowerCase().includes(search) || m.phone.includes(search) || (m.email && m.email.toLowerCase().includes(search));
      const matchesStatus = !status || status === 'ALL' || m.status?.toUpperCase() === status;
      const matchesGender = !gender || gender === 'ALL' || m.gender?.toUpperCase() === gender;
      const matchesPlan = !plan || plan === 'All' || m.planId === plan || (m.plan && m.plan.id === plan) || (m.plan && m.plan.name === plan);
      let matchesExpiry = true;
      if (expiryFrom && m.expiryDate) {
        matchesExpiry = matchesExpiry && new Date(m.expiryDate) >= new Date(expiryFrom);
      }
      if (expiryTo && m.expiryDate) {
        matchesExpiry = matchesExpiry && new Date(m.expiryDate) <= new Date(expiryTo);
      }
      return matchesSearch && matchesStatus && matchesGender && matchesPlan && matchesExpiry;
    });

    const start = (page - 1) * limit;
    const paginated = filtered.slice(start, start + limit);

    return buildMockSuccess(
      { members: paginated, total: filtered.length },
      'Members list loaded',
      { total: filtered.length, page, limit, totalPages: Math.ceil(filtered.length / limit) || 1 }
    );
  }
  if (path.startsWith('members/')) {
    const memberId = path.split('/')[1];
    if (method === 'DELETE') {
      return buildMockSuccess({ id: memberId }, 'Member deleted');
    }
    const found = MOCK_MEMBERS.find((m) => m.id === memberId);
    if (!found) return buildMockFailure('Member not found.', 404);
    if (method === 'PATCH' || method === 'PUT') {
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        const updated = { ...structuredClone(found), ...body, id: memberId };
        return buildMockSuccess(structuredClone(updated), 'Member updated');
      } catch {
        return buildMockFailure('Malformed member payload.', 400);
      }
    }
    return buildMockSuccess(structuredClone(found), 'Member retrieved');
  }

  // 4. COMMUNICATIONS & NOTIFICATIONS
  if (path === 'notifications/kpis') {
    const todayPrefix = new Date().toISOString().slice(0, 10);
    return buildMockSuccess(
      {
        total: currentNotifications.length,
        unread: currentNotifications.filter((n) => n.status === 'UNREAD').length,
        highPriority: currentNotifications.filter((n) => n.priority === 'HIGH').length,
        todayCount: currentNotifications.filter((n) => n.createdAt.slice(0, 10) === todayPrefix).length,
      },
      'Notification KPIs loaded',
    );
  }
  if (path === 'notifications/read-all') {
    const readAt = new Date().toISOString();
    currentNotifications = currentNotifications.map((n) => ({ ...n, status: 'READ' as const, readAt }));
    return buildMockSuccess(null, 'All marked as read');
  }
  if (path.startsWith('notifications/') && path.endsWith('/read')) {
    const id = path.split('/')[1];
    if (!currentNotifications.some((n) => n.id === id)) {
      return buildMockFailure('Notification not found', 404);
    }
    const readAt = new Date().toISOString();
    currentNotifications = currentNotifications.map((n) => (n.id === id ? { ...n, status: 'READ' as const, readAt } : n));
    return buildMockSuccess(null, 'Notification marked as read');
  }
  if (path.startsWith('notifications/') && method === 'DELETE') {
    const id = path.split('/')[1];
    if (!currentNotifications.some((n) => n.id === id)) {
      return buildMockFailure('Notification not found', 404);
    }
    currentNotifications = currentNotifications.filter((n) => n.id !== id);
    return buildMockSuccess(null, 'Notification deleted');
  }
  if (path === 'notifications') {
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const type = (searchParams.get('type') ?? 'ALL').toUpperCase();
    const priority = (searchParams.get('priority') ?? 'ALL').toUpperCase();
    const status = (searchParams.get('status') ?? 'ALL').toUpperCase();
    const filtered = currentNotifications.filter((n) =>
      (!search || n.title.toLowerCase().includes(search) || n.message.toLowerCase().includes(search) || Boolean(n.memberName?.toLowerCase().includes(search))) &&
      (type === 'ALL' || n.type.toUpperCase() === type) &&
      (priority === 'ALL' || n.priority.toUpperCase() === priority) &&
      (status === 'ALL' || n.status.toUpperCase() === status),
    );
    return buildMockSuccess({ notifications: filtered, total: filtered.length }, 'Notifications loaded');
  }

  if (path.startsWith('communications/segments/')) {
    const segment = path.replace('communications/segments/', '');
    if (!(segment in MOCK_SEGMENT_MEMBERS)) {
      return buildMockFailure('Unsupported audience segment', 400);
    }
    const recipients = MOCK_SEGMENT_MEMBERS[segment as keyof typeof MOCK_SEGMENT_MEMBERS];
    return buildMockSuccess(recipients, 'Segment recipients loaded');
  }

  if (path === 'communications/kpis') {
    return buildMockSuccess(MOCK_COMM_KPI, 'Communications KPIs loaded');
  }
  if (path === 'communications/campaigns') {
    if (method === 'POST') {
      try {
        const body = (options.body ? JSON.parse(options.body as string) : {}) as Record<string, unknown>;
        const title = typeof body.title === 'string' ? body.title.trim() : '';
        const message = typeof body.message === 'string' ? body.message.trim() : '';
        const channel: 'email' | 'whatsapp' = body.channel === 'email' ? 'email' : 'whatsapp';
        const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
        if (title.length < 2 || !message || (channel === 'email' && !subject)) {
          return buildMockFailure('Invalid campaign payload', 400);
        }
        const nowIso = new Date().toISOString();
        const recipientCount = typeof body.recipientCount === 'number' && Number.isInteger(body.recipientCount) && body.recipientCount >= 0
          ? body.recipientCount
          : 0;
        const VALID_SEGMENTS = ['all_active', 'expiring_7_days', 'expiring_30_days', 'expired', 'pending_payment', 'custom'] as const;
        const rawSegment = typeof body.segment === 'string' ? body.segment.trim() : '';
        const segment: (typeof VALID_SEGMENTS)[number] = (VALID_SEGMENTS as readonly string[]).includes(rawSegment)
          ? (rawSegment as (typeof VALID_SEGMENTS)[number])
          : 'all_active';
        const newCamp = {
          id: `camp-${Date.now()}`,
          title,
          message,
          channel,
          ...(subject ? { subject } : {}),
          segment,
          segmentLabel: typeof body.segmentLabel === 'string' && body.segmentLabel.trim() ? body.segmentLabel.trim() : segment,
          sentBy: typeof body.sentBy === 'string' && body.sentBy.trim() ? body.sentBy.trim() : 'Manager',
          status: 'scheduled' as const,
          recipientCount,
          sentCount: 0,
          deliveredCount: 0,
          failedCount: 0,
          sentAt: nowIso,
          scheduledAt: nowIso,
          ...(typeof body.templateId === 'string' ? { templateId: body.templateId } : {}),
        };
        currentCampaigns = [newCamp, ...currentCampaigns];
        return buildMockSuccess(newCamp, 'Campaign queued for delivery.');
      } catch {
        return buildMockFailure('Invalid campaign payload', 400);
      }
    }
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const channel = (searchParams.get('channel') ?? '').trim().toLowerCase();
    const pageRaw = Number(searchParams.get('page') ?? '1');
    const limitRaw = Number(searchParams.get('limit') ?? '10');
    const page = Number.isFinite(pageRaw) && pageRaw > 0 ? Math.trunc(pageRaw) : 1;
    const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(Math.trunc(limitRaw), 100) : 10;
    const filtered = currentCampaigns.filter((c) =>
      (!search || c.title.toLowerCase().includes(search)) &&
      (!channel || channel === 'all' || c.channel.toLowerCase() === channel),
    );
    const start = (page - 1) * limit;
    return buildMockSuccess({ campaigns: filtered.slice(start, start + limit), total: filtered.length }, 'Campaigns loaded');
  }
  if (path.startsWith('communications/automations/')) {
    const id = path.split('/')[2];
    const found = currentAutomations.find((a) => a.id === id);
    if (!found) {
      return buildMockFailure('Automation not found', 404);
    }
    try {
      const body = options.body ? JSON.parse(options.body as string) : {};
      const updated = { ...found, ...body, id };
      currentAutomations = currentAutomations.map((a) => (a.id === id ? updated : a));
      return buildMockSuccess(updated, 'Automation updated');
    } catch {
      return buildMockFailure('Invalid automation update payload', 400);
    }
  }
  if (path === 'communications/automations') {
    return buildMockSuccess(currentAutomations, 'Automations loaded');
  }
  if (path === 'communications/churn-kpis') {
    return buildMockSuccess(MOCK_CANCELLATIONS_KPI, 'Churn KPIs loaded');
  }
  if (path === 'communications/churned-members') {
    return buildMockSuccess(MOCK_CANCELLED_MEMBERS, 'Churned members loaded');
  }
  if (path === 'communications/win-back') {
    try {
      const body = (options.body ? JSON.parse(options.body as string) : {}) as Record<string, unknown>;
      const memberId = typeof body.memberId === 'string' ? body.memberId.trim() : '';
      const target = MOCK_CANCELLED_MEMBERS.find((m) => m.memberId === memberId);
      if (!target) {
        return buildMockFailure('Target member not found', 404);
      }
      const channel = body.channel === 'email' ? 'email' : 'whatsapp';
      const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (message.length < 10 || (channel === 'email' && subject.length < 3)) {
        return buildMockFailure('Invalid win-back payload', 400);
      }
      const nowIso = new Date().toISOString();
      return buildMockSuccess(
        {
          id: `wb-${Date.now()}`,
          title: `Win-Back: ${target.name}`,
          channel,
          segment: 'expired',
          segmentLabel: 'Win-Back (Lost)',
          message,
          ...(subject ? { subject } : {}),
          recipientCount: 1,
          sentCount: 0,
          failedCount: 0,
          deliveredCount: 0,
          status: 'scheduled',
          sentAt: nowIso,
          sentBy: 'Manager',
          scheduledAt: nowIso,
        },
        'Win-back outreach queued for delivery.',
      );
    } catch {
      return buildMockFailure('Invalid win-back payload', 400);
    }
  }
  if (path === 'communications') {
    return buildMockSuccess({ campaigns: MOCK_CAMPAIGNS }, 'Communications loaded');
  }

  // 5. FINANCE & EXPENSES
  if (path === 'finance/summary') {
    const range = searchParams.get('range');
    let summary = { ...MOCK_FINANCE_SUMMARY };
    if (range === 'last_month') {
      summary = {
        ...summary,
        monthlyRevenue: 11800000,
        totalPayments: 420,
        pendingAmount: 1200000,
        gstCollected: 2124000,
        totalRefunds: 350000,
      };
    } else if (range === 'last_3_months') {
      summary = {
        ...summary,
        monthlyRevenue: 35300000,
        totalPayments: 1280,
        pendingAmount: 2800000,
        gstCollected: 6354000,
        totalRefunds: 1100000,
      };
    } else if (range === 'last_6_months') {
      summary = {
        ...summary,
        monthlyRevenue: 71500000,
        totalPayments: 2500,
        pendingAmount: 3900000,
        gstCollected: 12870000,
        totalRefunds: 2200000,
      };
    } else if (range === 'this_year') {
      summary = {
        ...summary,
        monthlyRevenue: 145000000,
        totalPayments: 5100,
        pendingAmount: 4500000,
        gstCollected: 26100000,
        totalRefunds: 4200000,
      };
    } else if (range === 'custom') {
      summary = {
        ...summary,
        monthlyRevenue: 8500000,
        totalPayments: 310,
        pendingAmount: 900000,
        gstCollected: 1530000,
        totalRefunds: 200000,
      };
    }
    return buildMockSuccess(summary, 'Finance summary loaded');
  }
  if (path === 'finance/payments' || path === 'finance') {
    if (method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Request body must be valid JSON.', 400);
      }
      const amount = typeof body.amount === 'number' ? body.amount : NaN;
      if (!Number.isInteger(amount) || amount < 1) {
        return buildMockFailure('Amount must be a positive integer in minor units.', 400);
      }
      const newPay = {
        ...structuredClone(currentPayments[0]),
        ...body,
        id: `pay-${Date.now()}`,
        amount,
        paidAt: new Date().toISOString(),
        status: 'PAID' as const,
        invoiceNumber: `INV-${Date.now().toString().slice(-4)}`,
      };
      currentPayments = [newPay, ...currentPayments];
      return buildMockSuccess(structuredClone(newPay), 'Payment recorded');
    }
    const search = (searchParams.get('search') || '').trim().toLowerCase();
    const statusFilter = (searchParams.get('status') || '').trim().toUpperCase();
    const methodFilter = (searchParams.get('method') || '').trim().toLowerCase();
    const filtered = currentPayments.filter((p) => {
      const text = [p.invoiceNumber, p.member?.name, p.method].filter(Boolean).join(' ').toLowerCase();
      return (
        (!search || text.includes(search)) &&
        (!statusFilter || statusFilter === 'ALL' || p.status === statusFilter) &&
        (!methodFilter || methodFilter === 'all' || p.method.toLowerCase() === methodFilter)
      );
    });
    const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
    const rawLimit = Number.parseInt(searchParams.get('limit') || '10', 10);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 1000) : 10;
    const start = (page - 1) * limit;
    const paginated = filtered.slice(start, start + limit);
    return buildMockSuccess(
      { payments: structuredClone(paginated), total: filtered.length },
      'Payments loaded',
      { total: filtered.length, page, limit, totalPages: Math.ceil(filtered.length / limit) || 1 }
    );
  }
  if (path.startsWith('finance/payments/member/')) {
    const memberId = decodeURIComponent(path.slice('finance/payments/member/'.length));
    const filtered = currentPayments.filter((p) => p.memberId === memberId);
    return buildMockSuccess(structuredClone(filtered), 'Member payments loaded');
  }
  if (path === 'finance/export') {
    const format = searchParams.get('format') || 'pdf';
    const downloadUrl = format === 'csv' ? '/__mocks__/manager/finance_export.csv' : '/__mocks__/manager/finance_export.pdf';
    return buildMockSuccess({ url: downloadUrl }, 'Finance export generated');
  }
  if (path === 'export' || path === 'data-export' || path === 'reports/export') {
    const type = (searchParams.get('type') || 'full_report').toLowerCase();
    const format = (searchParams.get('format') || 'csv').toLowerCase();
    let fileUrl = '/__mocks__/manager/reports_export.csv';
    if (type.includes('member')) fileUrl = '/__mocks__/manager/members_export.csv';
    else if (type.includes('payment') || type.includes('finance')) fileUrl = format === 'pdf' ? '/__mocks__/manager/finance_export.pdf' : '/__mocks__/manager/finance_export.csv';
    else if (type.includes('attend')) fileUrl = '/__mocks__/manager/attendance_export.csv';
    else if (type.includes('staff')) fileUrl = '/__mocks__/manager/staff_export.csv';
    else if (format === 'pdf') fileUrl = '/__mocks__/manager/finance_export.pdf';
    return buildMockSuccess({ url: fileUrl, status: 'SUCCESS' }, 'Export generated successfully');
  }

  if (path === 'expenses/stats') {
    const range = searchParams.get('range');
    const totalAmount = currentExpenses.reduce((s, e) => s + e.amount, 0);
    const paidAmount = currentExpenses.filter((e) => e.status === 'PAID').reduce((s, e) => s + e.amount, 0);
    let thisMonthAmount = paidAmount;
    let pendingAmount = totalAmount - paidAmount;
    if (range === 'last_month') {
      thisMonthAmount = Math.round(paidAmount * 0.85);
      pendingAmount = 35000;
    } else if (range === 'last_3_months') {
      thisMonthAmount = Math.round(paidAmount * 2.6);
      pendingAmount = 95000;
    } else if (range === 'this_year') {
      thisMonthAmount = Math.round(paidAmount * 11.2);
      pendingAmount = 240000;
    } else if (range === 'custom') {
      thisMonthAmount = Math.round(paidAmount * 0.5);
      pendingAmount = 20000;
    }
    return buildMockSuccess(
      { totalAmount, paidAmount, pendingAmount, thisMonthAmount },
      'Expense stats loaded'
    );
  }
  if (path === 'expenses' || path === 'expenses/') {
    if (method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Request body must be valid JSON.', 400);
      }
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const category = typeof body.category === 'string' ? body.category.trim() : '';
      const amount = typeof body.amount === 'number' ? body.amount : NaN;
      const date = typeof body.date === 'string' ? body.date.trim() : '';
      if (title.length < 2 || category.length < 2 || !Number.isInteger(amount) || amount < 1 || !date) {
        return buildMockFailure('Title, category, integer minor-unit amount, and date are required.', 400);
      }
      if (typeof body.receiptUrl === 'string' && body.receiptUrl.trim() && !/^https?:\/\//i.test(body.receiptUrl.trim())) {
        return buildMockFailure('Receipt URL must use http:// or https://.', 400);
      }
      if (body.paymentMode === 'Other') {
        return buildMockFailure('Unsupported payment mode.', 400);
      }
      const newExpense = {
        ...structuredClone(currentExpenses[0]),
        ...body,
        id: `expense-mock-${Date.now()}`,
        title,
        category,
        amount,
        date,
        status: body.status === 'PAID' ? ('PAID' as const) : ('PENDING' as const),
        createdAt: new Date().toISOString(),
        isRecurring: typeof body.isRecurring === 'boolean' ? body.isRecurring : false,
      };
      currentExpenses = [newExpense, ...currentExpenses];
      return buildMockSuccess(structuredClone(newExpense), 'Expense recorded');
    }
    const statusFilter = (searchParams.get('status') || '').trim().toUpperCase();
    const search = (searchParams.get('search') || '').trim().toLowerCase();
    let filtered = [...currentExpenses];
    if (statusFilter && statusFilter !== 'ALL') {
      filtered = filtered.filter((e) => e.status === statusFilter);
    }
    if (search) {
      filtered = filtered.filter((e) => e.title.toLowerCase().includes(search) || e.category.toLowerCase().includes(search));
    }
    const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
    const rawLimit = Number.parseInt(searchParams.get('limit') || '10', 10);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 1000) : 10;
    const start = (page - 1) * limit;
    const paginated = filtered.slice(start, start + limit);
    return buildMockSuccess(
      { expenses: structuredClone(paginated), total: filtered.length, page, limit },
      'Expenses loaded',
      { total: filtered.length, page, limit, totalPages: Math.ceil(filtered.length / limit) || 1 }
    );
  }
  if (path.startsWith('expenses/')) {
    const id = path.slice('expenses/'.length).split('/')[0];
    const idx = currentExpenses.findIndex((e) => e.id === id);
    if (method === 'GET') {
      return idx >= 0
        ? buildMockSuccess(structuredClone(currentExpenses[idx]), 'Expense loaded')
        : buildMockFailure('Expense not found.', 404);
    }
    if (method === 'PATCH') {
      if (idx < 0) return buildMockFailure('Expense not found.', 404);
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Request body must be valid JSON.', 400);
      }
      if (Object.keys(body).length === 0) return buildMockFailure('At least one field must be provided.', 400);
      if (typeof body.receiptUrl === 'string' && body.receiptUrl.trim() && !/^https?:\/\//i.test(body.receiptUrl.trim())) {
        return buildMockFailure('Receipt URL must use http:// or https://.', 400);
      }
      if (body.paymentMode === 'Other') return buildMockFailure('Unsupported payment mode.', 400);
      currentExpenses[idx] = { ...currentExpenses[idx], ...body, updatedAt: new Date().toISOString() };
      return buildMockSuccess(structuredClone(currentExpenses[idx]), 'Expense updated');
    }
    if (method === 'DELETE') {
      if (idx < 0) return buildMockFailure('Expense not found.', 404);
      currentExpenses = currentExpenses.filter((e) => e.id !== id);
      return buildMockSuccess({ id }, 'Expense deleted');
    }
    return buildMockFailure('Unsupported method for expense.', 400);
  }

  // 6. HR & PAYROLL
  if (path === 'hr/summary') {
    return buildMockSuccess(structuredClone(hrData.summary), 'HR summary loaded');
  }
  if (path === 'hr/staff' || path === 'hr/staff/') {
    if (method === 'POST') {
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        const name = String(body.name ?? '').trim();
        const email = String(body.email ?? '').trim().toLowerCase();
        const phone = String(body.phone ?? '').trim();
        const role = String(body.role ?? '').trim();
        if (!name || !email || !phone || !role) {
          return buildMockFailure('Name, email, phone, and role are required.', 400);
        }
        if (hrData.staff.some((s) => s.email.toLowerCase() === email)) {
          return buildMockFailure('A staff member with this email already exists.', 409);
        }
        const newStaff = {
          id: `staff-${Date.now()}`,
          name,
          email,
          phone,
          role,
          salary: Number.isSafeInteger(Number(body.salary)) && Number(body.salary) >= 0 ? Number(body.salary) : 0,
          branch: body.branch ?? 'Main Branch',
          gender: body.gender ?? 'MALE',
          joinDate: body.joinDate ?? new Date().toISOString().slice(0, 10),
          isActive: body.isActive ?? true,
        };
        hrData.staff.unshift(newStaff);
        return buildMockSuccess(structuredClone(newStaff), 'Staff member added');
      } catch {
        return buildMockFailure('Invalid staff payload.', 400);
      }
    }
    const search = (searchParams.get('search') || '').trim().toLowerCase();
    const role = (searchParams.get('role') || '').trim();
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 10));
    let staffList = [...hrData.staff];
    if (search) {
      staffList = staffList.filter((s) => s.name.toLowerCase().includes(search) || s.phone.includes(search) || s.email.toLowerCase().includes(search));
    }
    if (role && role !== 'All' && role !== 'all') {
      staffList = staffList.filter((s) => s.role.toLowerCase().includes(role.toLowerCase()));
    }
    const start = (page - 1) * limit;
    return buildMockSuccess({ staff: structuredClone(staffList.slice(start, start + limit)), total: staffList.length }, 'Staff list loaded');
  }
  if (path.startsWith('hr/staff/') && path.endsWith('/attendance')) {
    const staffId = path.split('/')[2];
    if (!hrData.staff.some((s) => s.id === staffId)) {
      return buildMockFailure('Staff member not found.', 404);
    }
    const month = searchParams.get('month') || searchParams.get('attendanceMonth') || new Date().toISOString().slice(0, 7);
    const records = Array.from({ length: 28 }, (_, i) => ({
      date: `${month}-${String(i + 1).padStart(2, '0')}`,
      status: i % 7 === 0 ? 'LEAVE' : (i % 11 === 0 ? 'ABSENT' : 'PRESENT'),
      checkIn: i % 7 === 0 || i % 11 === 0 ? undefined : '09:00 AM',
      checkOut: i % 7 === 0 || i % 11 === 0 ? undefined : '06:00 PM',
    }));
    return buildMockSuccess({ history: records }, 'Staff attendance history loaded');
  }
  if (path.startsWith('hr/staff/')) {
    const parts = path.split('/');
    const id = parts[2];
    const idx = hrData.staff.findIndex((s) => s.id === id);
    if (idx < 0) return buildMockFailure('Staff member not found.', 404);
    const existing = hrData.staff[idx]!;
    if (method === 'DELETE') {
      hrData.staff.splice(idx, 1);
      return buildMockSuccess({ id }, 'Staff member deleted');
    }
    if (method === 'PATCH' || method === 'PUT') {
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        const updated = { ...existing, ...body, id: existing.id };
        hrData.staff[idx] = updated;
        return buildMockSuccess(structuredClone(updated), 'Staff member updated');
      } catch {
        return buildMockFailure('Invalid staff update payload.', 400);
      }
    }
    return buildMockSuccess(structuredClone(existing), 'Staff member loaded');
  }
  if (path === 'hr/payrolls/generate') {
    return buildMockSuccess({ payrolls: structuredClone(hrData.payrolls) }, 'Payroll generation complete');
  }
  if (path === 'hr/ledger/advance') {
    try {
      const body = options.body ? JSON.parse(options.body as string) : {};
      const amountMinor = Number(body.amount);
      const staffId = String(body.staffId ?? '');
      const staffMember = hrData.staff.find((s) => s.id === staffId);
      if (!staffMember) return buildMockFailure('Staff record not found.', 404);
      if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
        return buildMockFailure('Advance amount must be a positive minor-unit integer.', 400);
      }
      staffMember.advanceSalary = (staffMember.advanceSalary || 0) + amountMinor;
      const newLedgerEntry = {
        id: `ledger-adv-${Date.now()}`,
        staffId: staffMember.id,
        date: new Date().toISOString(),
        type: 'Advance Given' as const,
        notes: body.notes || 'Staff salary advance disbursed',
        credit: 0,
        debit: amountMinor,
        balance: -(staffMember.advanceSalary || 0),
        paymentMode: body.paymentMode || 'Cash',
      };
      hrData.ledger = [newLedgerEntry, ...hrData.ledger];
      return buildMockSuccess({ advanceAmount: amountMinor }, 'Advance granted');
    } catch {
      return buildMockFailure('Invalid advance payload.', 400);
    }
  }
  if (path === 'hr/ledger/paydue') {
    try {
      const body = options.body ? JSON.parse(options.body as string) : {};
      const amountMinor = Number(body.amount);
      const staffId = String(body.staffId ?? '');
      const staffMember = hrData.staff.find((s) => s.id === staffId);
      if (!staffMember) return buildMockFailure('Staff record not found.', 404);
      if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
        return buildMockFailure('Due payment must be a positive minor-unit integer.', 400);
      }
      const outstanding = hrData.payrolls.filter((p) => p.staffId === staffId).reduce((sum, p) => sum + p.pendingAmount, 0);
      if (amountMinor > outstanding) return buildMockFailure('Due payment exceeds outstanding payroll balance.', 400);
      let remaining = amountMinor;
      hrData.payrolls = hrData.payrolls.map((p) => {
        if (p.staffId !== staffId || remaining <= 0 || p.pendingAmount <= 0) return p;
        const settled = Math.min(p.pendingAmount, remaining);
        remaining -= settled;
        const pendingAmount = p.pendingAmount - settled;
        const paidAmount = p.paidAmount + settled;
        return { ...p, pendingAmount, paidAmount, status: pendingAmount === 0 ? 'PAID' : 'PARTIAL' };
      });
      staffMember.currentDue = Math.max(0, outstanding - amountMinor);
      const newLedgerEntry = {
        id: `ledger-due-${Date.now()}`,
        staffId: staffMember.id,
        date: new Date().toISOString(),
        type: 'Due Paid' as const,
        notes: body.notes || 'Pending staff dues settled',
        credit: amountMinor,
        debit: 0,
        balance: staffMember.currentDue,
        paymentMode: body.paymentMode || 'Bank Transfer',
      };
      hrData.ledger = [newLedgerEntry, ...hrData.ledger];
      return buildMockSuccess({ paidAmount: amountMinor }, 'Due paid');
    } catch {
      return buildMockFailure('Invalid due payment payload.', 400);
    }
  }
  if (path.startsWith('hr/payrolls/')) {
    const parts = path.split('/');
    const id = parts[2];
    const isStatus = parts[3] === 'status';
    const idx = hrData.payrolls.findIndex((p) => p.id === id);
    if (idx < 0) return buildMockFailure('Payroll record not found.', 404);
    const found = hrData.payrolls[idx]!;
    try {
      const body = options.body ? JSON.parse(options.body as string) : {};
      if (isStatus) {
        const nextStatus = String(body.status || '').trim().toUpperCase();
        if (nextStatus !== 'PENDING' && nextStatus !== 'PARTIAL' && nextStatus !== 'PAID') {
          return buildMockFailure('Invalid payroll status.', 400);
        }
        const paidAmount = nextStatus === 'PAID' ? found.netPayable : nextStatus === 'PENDING' ? 0 : found.paidAmount;
        const pendingAmount = found.netPayable - paidAmount;
        const updated = { ...found, status: paidAmount <= 0 ? 'PENDING' : paidAmount >= found.netPayable ? 'PAID' : 'PARTIAL', paidAmount, pendingAmount };
        hrData.payrolls[idx] = updated;
        return buildMockSuccess(structuredClone(updated), 'Payroll status updated');
      }
      const nextNet = Number(body.netPayable ?? body.amount ?? found.netPayable);
      const nextPaid = Number(body.paidAmount ?? found.paidAmount);
      if (!Number.isSafeInteger(nextNet) || nextNet < 0 || !Number.isSafeInteger(nextPaid) || nextPaid < 0 || nextPaid > nextNet) {
        return buildMockFailure('Invalid payroll minor-unit amounts.', 400);
      }
      const pendingAmount = nextNet - nextPaid;
      const updated = { ...found, ...body, amount: nextNet, netPayable: nextNet, paidAmount: nextPaid, pendingAmount, status: nextPaid <= 0 ? 'PENDING' : nextPaid >= nextNet ? 'PAID' : 'PARTIAL' };
      hrData.payrolls[idx] = updated;
      return buildMockSuccess(structuredClone(updated), 'Payroll updated');
    } catch {
      return buildMockFailure('Invalid payroll update payload.', 400);
    }
  }
  if (path === 'hr/payrolls') {
    if (method === 'POST') {
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        const staffMember = hrData.staff.find((s) => s.id === body.staffId);
        if (!staffMember) return buildMockFailure('Staff record not found.', 404);
        const netPayable = Number(body.netPayable ?? body.amount ?? staffMember.salary);
        const paidAmount = Number(body.paidAmount ?? 0);
        if (!Number.isSafeInteger(netPayable) || netPayable < 0 || !Number.isSafeInteger(paidAmount) || paidAmount < 0 || paidAmount > netPayable) {
          return buildMockFailure('Invalid payroll minor-unit amounts.', 400);
        }
        const pendingAmount = netPayable - paidAmount;
        const newPayroll = {
          id: `pr-${Date.now()}`,
          staffId: staffMember.id,
          month: body.month || MOCK_PAYROLL_AND_LEDGER_MONTH,
          amount: netPayable,
          netPayable,
          paidAmount,
          pendingAmount,
          status: paidAmount <= 0 ? 'PENDING' : paidAmount >= netPayable ? 'PAID' : 'PARTIAL',
          paidAt: body.paidAt,
          notes: body.notes,
          deductions: body.deductions || { tds: 0, pf: 0, esi: 0, other: 0 },
          staff: { name: staffMember.name, role: staffMember.role },
        };
        hrData.payrolls.push(newPayroll);
        return buildMockSuccess(structuredClone(newPayroll), 'Payroll created');
      } catch {
        return buildMockFailure('Invalid payroll create payload.', 400);
      }
    }
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const month = (searchParams.get('month') ?? '').trim();
    const status = (searchParams.get('status') ?? '').trim().toUpperCase();
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 10));
    const filtered = hrData.payrolls.filter((p) => {
      const text = `${p.staff?.name ?? ''} ${p.staff?.role ?? ''} ${p.id} ${p.staffId}`.toLowerCase();
      return (!search || text.includes(search)) && (!month || p.month === month) && (!status || status === 'ALL' || p.status.toUpperCase() === status);
    });
    const start = (page - 1) * limit;
    return buildMockSuccess({ payrolls: structuredClone(filtered.slice(start, start + limit)), total: filtered.length }, 'Payrolls loaded');
  }
  if (path.startsWith('hr/ledger')) {
    const parts = path.split('/');
    const staffIdParam = parts[2] || searchParams.get('staffId');
    const filteredLedger = staffIdParam
      ? hrData.ledger.filter((entry) => entry.staffId === staffIdParam)
      : hrData.ledger;
    return buildMockSuccess(
      { ledger: structuredClone(filteredLedger), total: filteredLedger.length },
      'Ledger loaded'
    );
  }
  if (path.includes('attendance')) {
    const records = Array.from({ length: 28 }, (_, i) => ({
      date: `2026-09-${String(i + 1).padStart(2, '0')}`,
      status: i % 7 === 0 ? 'LEAVE' : 'PRESENT',
      checkIn: '09:00',
      checkOut: '18:00',
    }));
    return buildMockSuccess({ history: records }, 'Staff attendance history loaded');
  }

  // 7. SALES & BILLING
  if (path === 'sales/overview') {
    const range = searchParams.get('range');
    let overview = structuredClone(MOCK_SALES_OVERVIEW);
    if (range === 'last_month') {
      overview = overview.slice(-1);
    } else if (range === 'last_3_months') {
      overview = overview.slice(-3);
    } else if (range === 'this_year') {
      overview = structuredClone(MOCK_SALES_OVERVIEW);
    }
    return buildMockSuccess({ monthlyRevenue: overview }, 'Sales overview loaded');
  }
  if (path === 'sales/membership-report') {
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 10));
    const filtered = structuredClone(MOCK_MEMBERSHIP_REPORT).filter((item) => !search || [item.name, item.plan].some((v) => v?.toLowerCase().includes(search)));
    const start = (page - 1) * limit;
    const totals = {
      activeCount: filtered.reduce((sum, item) => sum + (item.activeMembers ?? 0), 0),
      revenue: filtered.reduce((sum, item) => sum + (item.revenue ?? item.received ?? 0), 0),
      totalReceivable: filtered.reduce((sum, item) => sum + (item.receivable ?? 0), 0),
      totalReceived: filtered.reduce((sum, item) => sum + (item.received ?? 0), 0),
      remaining: filtered.reduce((sum, item) => sum + (item.remaining ?? 0), 0),
      refunds: filtered.reduce((sum, item) => sum + (item.refund ?? 0), 0),
    };
    return buildMockSuccess(
      { report: filtered.slice(start, start + limit), totals, total: filtered.length, page, limit },
      'Membership report loaded'
    );
  }
  if (path === 'sales/pending-payments') {
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 10));
    const filtered = structuredClone(MOCK_PENDING_PAYMENTS).filter((m) => !search || [m.name, m.phone, m.email, m.plan].some((v) => v?.toLowerCase().includes(search)));
    const start = (page - 1) * limit;
    const totalDue = filtered.reduce((sum, item) => sum + (item.pendingAmount ?? 0), 0);
    return buildMockSuccess({ members: filtered.slice(start, start + limit), total: totalDue, totalCount: filtered.length, page, limit }, 'Pending payments loaded');
  }
  if (path === 'sales/all-memberships') {
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const filter = (searchParams.get('membershipFilter') ?? '').trim().toLowerCase().replaceAll(' ', '-');
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 10));
    const now = Date.now();
    const filtered = structuredClone(MOCK_ALL_MEMBERSHIPS).filter((m) => {
      if (filter === 'active' && (m.status !== 'ACTIVE' || Date.parse(m.expiryDate) < now)) return false;
      if (filter === 'expired' && Date.parse(m.expiryDate) >= now) return false;
      if (filter === 'expiring-soon') {
        const daysLeft = Math.floor((Date.parse(m.expiryDate) - now) / 86400000);
        if (daysLeft < 0 || daysLeft > 7) return false;
      }
      return !search || [m.name, m.phone, m.email, m.plan?.name].some((v) => v?.toLowerCase().includes(search));
    });
    const start = (page - 1) * limit;
    return buildMockSuccess({ members: filtered.slice(start, start + limit), total: filtered.length, page, limit }, 'All memberships loaded');
  }

  // 8. STORE POS & CATALOG
  if (path === 'store/summary') {
    return buildMockSuccess(structuredClone(MOCK_STORE_SUMMARY), 'Store summary loaded');
  }
  if (path === 'store/products') {
    if (method === 'POST') {
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        if (!body || typeof body !== 'object') return buildMockFailure('Invalid product payload', 400);
        const newProd = {
          ...structuredClone(MOCK_PRODUCTS[0]),
          ...body,
          id: `prod-${Date.now()}`,
          isActive: body.isActive ?? true,
        };
        currentProducts = [newProd, ...currentProducts];
        return buildMockSuccess(structuredClone(newProd), 'Product created');
      } catch {
        return buildMockFailure('Malformed JSON payload', 400);
      }
    }
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const category = searchParams.get('category') ?? 'ALL';
    const stock = (searchParams.get('stock') ?? 'ALL').toUpperCase();
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 12));
    const filtered = structuredClone(currentProducts).filter((p) => {
      const matchSearch = !search || `${p.name} ${p.category} ${p.sku ?? ''}`.toLowerCase().includes(search);
      const matchCat = category === 'ALL' || p.category === category;
      const matchStock = stock === 'ALL' || (stock === 'IN_STOCK' && p.stock > 0) || (stock === 'OUT_OF_STOCK' && p.stock <= 0);
      return matchSearch && matchCat && matchStock;
    });
    const start = (page - 1) * limit;
    return buildMockSuccess({ products: filtered.slice(start, start + limit), total: filtered.length }, 'Store products loaded');
  }
  if (path.startsWith('store/products/')) {
    const id = path.split('/')[2];
    if (method === 'DELETE') {
      const before = currentProducts.length;
      currentProducts = currentProducts.filter((p) => p.id !== id);
      if (currentProducts.length === before) return buildMockFailure('Product not found', 404);
      return buildMockSuccess({ id }, 'Product deleted');
    }
    try {
      const body = options.body ? JSON.parse(options.body as string) : {};
      const found = currentProducts.find((p) => p.id === id);
      if (!found) return buildMockFailure('Product not found', 404);
      const updated = { ...found, ...body, id };
      currentProducts = currentProducts.map((p) => (p.id === id ? updated : p));
      return buildMockSuccess(structuredClone(updated), 'Product updated');
    } catch {
      return buildMockFailure('Malformed JSON payload', 400);
    }
  }
  if (path === 'store/orders') {
    if (method === 'POST') {
      return buildMockSuccess({ ...structuredClone(MOCK_ORDERS[0]), id: `ord-${Date.now()}` }, 'Order created');
    }
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const payMethod = (searchParams.get('method') ?? 'ALL').toUpperCase();
    const status = (searchParams.get('status') ?? 'ALL').toUpperCase();
    const startDate = searchParams.get('startDate') ?? '';
    const endDate = searchParams.get('endDate') ?? '';
    const sortOrder = searchParams.get('sortOrder')?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 10));
    const filtered = structuredClone(MOCK_ORDERS).filter((order) => {
      const matchesSearch = !search || order.id.toLowerCase().includes(search) || order.items?.some((item) => item.product.name.toLowerCase().includes(search));
      const matchesMethod = !payMethod || payMethod === 'ALL' || order.method.toUpperCase() === payMethod;
      const matchesStatus = !status || status === 'ALL' || order.status.toUpperCase() === status;
      const matchesStart = !startDate || order.createdAt.slice(0, 10) >= startDate;
      const matchesEnd = !endDate || order.createdAt.slice(0, 10) <= endDate;
      return matchesSearch && matchesMethod && matchesStatus && matchesStart && matchesEnd;
    });
    const sorted = [...filtered].sort((a, b) => {
      const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return sortOrder === 'ASC' ? diff : -diff;
    });
    const start = (page - 1) * limit;
    return buildMockSuccess({ orders: sorted.slice(start, start + limit), total: filtered.length }, 'Store orders loaded');
  }

  // 9. PT & SCHEDULE
  if (path === 'pt/kpis') {
    return buildMockSuccess(structuredClone(MOCK_PT_KPIS), 'PT KPIs loaded');
  }
  if (path === 'pt/workload') {
    return buildMockSuccess(structuredClone(MOCK_PT_WORKLOAD), 'PT Workload loaded');
  }
  if (path === 'pt/packages') {
    return buildMockSuccess(structuredClone(MOCK_PT_PACKAGES), 'PT Packages loaded');
  }
  if (path === 'pt/assignments') {
    if (method === 'POST') {
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        if (!body || typeof body !== 'object') return buildMockFailure('Invalid PT assignment payload', 400);
        const pkg = MOCK_PT_PACKAGES.find((p) => p.id === body.packageId);
        const sessions = pkg?.sessionCount ?? body.totalSessions ?? 12;
        const newAssignment = {
          ...structuredClone(MOCK_PT_ASSIGNMENTS[0]),
          ...body,
          id: `pa-${Date.now()}`,
          memberName: body.memberName || 'Member',
          trainerName: body.trainerName || 'Trainer',
          packageName: pkg?.name || body.packageName || 'Package',
          completedSessions: 0,
          sessionsRemaining: sessions,
          totalSessions: sessions,
          totalAmount: pkg?.price ?? 0,
          amountPaid: 0,
          startDate: body.startDate || new Date().toISOString().slice(0, 10),
        };
        currentPtAssignments = [newAssignment, ...currentPtAssignments];
        return buildMockSuccess(structuredClone(newAssignment), 'PT Assignment created');
      } catch {
        return buildMockFailure('Malformed JSON payload', 400);
      }
    }
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 10));
    const filtered = structuredClone(currentPtAssignments).filter((a) => !search || `${a.memberName} ${a.trainerName} ${a.packageName}`.toLowerCase().includes(search));
    const start = (page - 1) * limit;
    return buildMockSuccess({ assignments: filtered.slice(start, start + limit), total: filtered.length, page, limit }, 'PT Assignments loaded');
  }
  if (path.startsWith('pt/assignments/') && path.endsWith('/complete-session')) {
    const id = path.split('/')[2];
    const match = currentPtAssignments.find((a) => a.id === id);
    if (!match) return buildMockFailure('PT assignment not found', 404);
    if (match.sessionsRemaining <= 0) return buildMockFailure('No remaining sessions left on this PT assignment.', 409);
    const updated = {
      ...match,
      completedSessions: Math.min(match.completedSessions + 1, match.totalSessions),
      sessionsRemaining: Math.max(0, match.sessionsRemaining - 1),
    };
    currentPtAssignments = currentPtAssignments.map((a) => (a.id === id ? updated : a));
    return buildMockSuccess(structuredClone(updated), 'Session marked complete');
  }
  if (path === 'schedule/shifts') {
    if (method === 'POST') {
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        const startTime = typeof body.startTime === 'string' ? body.startTime : '06:00';
        const endTime = typeof body.endTime === 'string' ? body.endTime : '14:00';
        const timeRe = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
        if (!timeRe.test(startTime) || !timeRe.test(endTime) || startTime >= endTime) {
          return buildMockFailure('End time must be after start time.', 400);
        }
        if (body.substituteTrainerId && body.substituteTrainerId === body.trainerId) {
          return buildMockFailure('A trainer cannot substitute for themselves.', 400);
        }
        const trainer = currentScheduleTrainers.find((t) => t.trainerId === body.trainerId);
        if (!trainer) return buildMockFailure('Trainer not found', 404);
        if (body.substituteTrainerId && !currentScheduleTrainers.some((t) => t.trainerId === body.substituteTrainerId)) {
          return buildMockFailure('Substitute trainer not found', 404);
        }
        const day = body.day || 'Monday';
        const status = body.status === 'Off' || body.status === 'Leave' ? body.status : 'Active';
        if (status === 'Active' && trainer.shifts.some((s) => s.status === 'Active' && s.day === day && s.startTime < endTime && s.endTime > startTime)) {
          return buildMockFailure('Shift overlaps an existing active shift for this trainer.', 409);
        }
        const newShift = {
          id: `sh-${Date.now()}`,
          trainerId: trainer.trainerId,
          trainerName: trainer.trainerName,
          trainerRole: trainer.trainerRole,
          day,
          startTime,
          endTime,
          status,
          ...(body.notes !== undefined ? { notes: body.notes } : {}),
          ...(body.location !== undefined ? { location: body.location } : {}),
          ...(body.substituteTrainerId ? { substituteTrainerId: body.substituteTrainerId } : {}),
        };
        trainer.shifts.push(newShift);
        trainer.totalShiftsPerWeek = trainer.shifts.length;
        return buildMockSuccess(structuredClone(newShift), 'Shift created');
      } catch {
        return buildMockFailure('Invalid shift request', 400);
      }
    }
    return buildMockSuccess(structuredClone(currentScheduleTrainers[0]?.shifts ?? []), 'Shifts loaded');
  }
  if (path.startsWith('schedule/shifts/')) {
    const id = path.split('/').pop() || '';
    if (method === 'DELETE') {
      const owner = currentScheduleTrainers.find((t) => t.shifts.some((s) => s.id === id));
      if (!owner) return buildMockFailure('Shift not found', 404);
      owner.shifts = owner.shifts.filter((s) => s.id !== id);
      owner.totalShiftsPerWeek = owner.shifts.length;
      return buildMockSuccess({ id }, 'Shift deleted');
    }
    try {
      const body = options.body ? JSON.parse(options.body as string) : {};
      const owner = currentScheduleTrainers.find((t) => t.shifts.some((s) => s.id === id));
      if (!owner) return buildMockFailure('Shift not found', 404);
      const idx = owner.shifts.findIndex((s) => s.id === id);
      const existing = owner.shifts[idx]!;
      const nextTrainerId = body.trainerId ?? existing.trainerId;
      const target = currentScheduleTrainers.find((t) => t.trainerId === nextTrainerId);
      if (!target) return buildMockFailure('Trainer not found', 404);
      const nextStart = body.startTime ?? existing.startTime;
      const nextEnd = body.endTime ?? existing.endTime;
      const timeRe = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
      if (!timeRe.test(nextStart) || !timeRe.test(nextEnd) || nextStart >= nextEnd) {
        return buildMockFailure('End time must be after start time.', 400);
      }
      const nextSub = body.substituteTrainerId !== undefined ? (body.substituteTrainerId || undefined) : existing.substituteTrainerId;
      if (nextSub && nextSub === target.trainerId) return buildMockFailure('A trainer cannot substitute for themselves.', 400);
      const nextDay = body.day ?? existing.day;
      const nextStatus = body.status === 'Off' || body.status === 'Leave' || body.status === 'Active' ? body.status : existing.status;
      if (nextStatus === 'Active' && target.shifts.some((s) => s.id !== id && s.status === 'Active' && s.day === nextDay && s.startTime < nextEnd && s.endTime > nextStart)) {
        return buildMockFailure('Shift overlaps an existing active shift for this trainer.', 409);
      }
      const updated = { ...existing, ...body, id, trainerId: target.trainerId, trainerName: target.trainerName, trainerRole: target.trainerRole, day: nextDay, startTime: nextStart, endTime: nextEnd, status: nextStatus, ...(nextSub ? { substituteTrainerId: nextSub } : {}) };
      if (target.trainerId !== owner.trainerId) {
        owner.shifts.splice(idx, 1);
        owner.totalShiftsPerWeek = owner.shifts.length;
        target.shifts.push(updated);
      } else {
        owner.shifts[idx] = updated;
      }
      target.totalShiftsPerWeek = target.shifts.length;
      return buildMockSuccess(structuredClone(updated), 'Shift updated');
    } catch {
      return buildMockFailure('Invalid shift request', 400);
    }
  }
  if (path === 'schedule') {
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const rawDay = (searchParams.get('day') ?? '').trim();
    const dayFilter = rawDay && rawDay.toLowerCase() !== 'all' ? rawDay : null;
    const trainers = structuredClone(currentScheduleTrainers)
      .map((t) => ({ ...t, shifts: dayFilter ? t.shifts.filter((s) => s.day === dayFilter) : t.shifts }))
      .filter((t) => !search || `${t.trainerName} ${t.trainerRole}`.toLowerCase().includes(search));
    return buildMockSuccess({ trainers, kpis: buildMockScheduleKpis(currentScheduleTrainers) }, 'Schedule loaded');
  }

  // 10. INQUIRIES & CRM
  if (path === 'inquiries/stats') {
    if (method !== 'GET') return buildMockFailure('Method not allowed.', 400);
    const range = searchParams.get('range') || searchParams.get('date');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const followUpSet = new Set(['FOLLOW_UP', 'CONTACTED', 'TRIAL_BOOKED']);
    let filtered = currentInquiries;
    if (startDate || endDate) {
      const s = startDate ? Date.parse(`${startDate}T00:00:00.000Z`) : -Infinity;
      const e = endDate ? Date.parse(`${endDate}T23:59:59.999Z`) : Infinity;
      if (Number.isNaN(s) || Number.isNaN(e) || s > e) return buildMockFailure('Invalid date range.', 400);
      filtered = currentInquiries.filter((i) => {
        const t = new Date(i.createdAt).getTime();
        return t >= s && t <= e;
      });
    } else if (range === 'last_month') {
      const now = new Date();
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
      const e = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999).getTime();
      filtered = currentInquiries.filter((i) => { const t = new Date(i.createdAt).getTime(); return t >= s && t <= e; });
    } else if (range === 'this_month') {
      const now = new Date();
      const s = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      filtered = currentInquiries.filter((i) => new Date(i.createdAt).getTime() >= s);
    } else if (range === 'last_3_months') {
      const s = Date.now() - 90 * 86400000;
      filtered = currentInquiries.filter((i) => new Date(i.createdAt).getTime() >= s);
    } else if (range === 'this_year') {
      const s = new Date(new Date().getFullYear(), 0, 1).getTime();
      filtered = currentInquiries.filter((i) => new Date(i.createdAt).getTime() >= s);
    }
    const stats = {
      total: filtered.length,
      new: filtered.filter((i) => i.status === 'NEW').length,
      followUp: filtered.filter((i) => followUpSet.has(i.status)).length,
      converted: filtered.filter((i) => i.status === 'CONVERTED').length,
      lost: filtered.filter((i) => i.status === 'LOST').length,
    };
    return buildMockSuccess(stats, 'Inquiry stats loaded');
  }
  if (path === 'inquiries/plans' || path === 'inquiries/plans-snapshot') {
    return buildMockSuccess(currentPlans, 'Inquiry plans loaded');
  }
  if (path === 'inquiries' || path === 'inquiries/') {
    if (method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const interest = typeof body.interest === 'string' ? body.interest.trim() : '';
      if (name.length < 2 || !phone || interest.length < 2) {
        return buildMockFailure('Validation failed for inquiry.', 400);
      }
      const newInq = {
        id: `inq-${Date.now()}`,
        name,
        phone,
        ...(typeof body.email === 'string' && body.email.trim() ? { email: body.email.trim() } : {}),
        interest,
        status: (typeof body.status === 'string' ? body.status : 'NEW') as (typeof currentInquiries)[number]['status'],
        ...(typeof body.source === 'string' && body.source.trim() ? { source: body.source.trim() } : {}),
        ...(typeof body.notes === 'string' && body.notes.trim() ? { notes: body.notes.trim() } : {}),
        ...(typeof body.followUpDate === 'string' && body.followUpDate.trim() ? { followUpDate: body.followUpDate.trim() } : {}),
        createdAt: new Date().toISOString(),
        followUpLogs: Array.isArray(body.followUpLogs) ? body.followUpLogs : [],
      };
      currentInquiries = [newInq, ...currentInquiries];
      const created = buildMockSuccess(newInq, 'Inquiry logged');
      return { ...created, status: 201 };
    }
    const search = (searchParams.get('search') || '').trim().toLowerCase();
    const status = (searchParams.get('status') || '').trim();
    const date = searchParams.get('date') || searchParams.get('range');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const rawPage = Number(searchParams.get('page'));
    const rawLimit = Number(searchParams.get('limit'));
    const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 100) : 10;
    const followUpSet = new Set(['FOLLOW_UP', 'CONTACTED', 'TRIAL_BOOKED']);

    let list = [...currentInquiries];
    if (search) {
      list = list.filter((i) =>
        i.name.toLowerCase().includes(search) ||
        i.phone.includes(search) ||
        (i.email && i.email.toLowerCase().includes(search)) ||
        (i.interest && i.interest.toLowerCase().includes(search))
      );
    }
    if (status && status !== 'ALL' && status !== 'all' && status !== 'All') {
      list = status === 'FOLLOW_UP'
        ? list.filter((i) => followUpSet.has(i.status))
        : list.filter((i) => i.status === status);
    }
    if (startDate || endDate) {
      const s = startDate ? Date.parse(`${startDate}T00:00:00.000Z`) : -Infinity;
      const e = endDate ? Date.parse(`${endDate}T23:59:59.999Z`) : Infinity;
      if (Number.isNaN(s) || Number.isNaN(e) || s > e) return buildMockFailure('Invalid date range.', 400);
      list = list.filter((i) => {
        const t = new Date(i.createdAt).getTime();
        return t >= s && t <= e;
      });
    } else if (date === 'last_month') {
      const now = new Date();
      const firstDayPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
      const lastDayPrevMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999).getTime();
      list = list.filter((i) => {
        const t = new Date(i.createdAt).getTime();
        return t >= firstDayPrevMonth && t <= lastDayPrevMonth;
      });
    } else if (date === 'this_month') {
      const now = new Date();
      const firstDayThisMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      list = list.filter((i) => new Date(i.createdAt).getTime() >= firstDayThisMonth);
    } else if (date === 'last_3_months') {
      const threeMonthsAgo = Date.now() - 90 * 86400000;
      list = list.filter((i) => new Date(i.createdAt).getTime() >= threeMonthsAgo);
    } else if (date === 'this_year') {
      const firstDayThisYear = new Date(new Date().getFullYear(), 0, 1).getTime();
      list = list.filter((i) => new Date(i.createdAt).getTime() >= firstDayThisYear);
    }
    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paged = list.slice((page - 1) * limit, page * limit);
    return buildMockSuccess({ inquiries: paged, total }, 'Inquiries loaded', { total, page, limit, totalPages });
  }
  if (path.startsWith('inquiries/') && path.endsWith('/convert')) {
    if (method !== 'POST') return buildMockFailure('Method not allowed.', 400);
    const id = decodeURIComponent(path.replace(/^inquiries\//, '').replace(/\/convert$/, ''));
    const idx = currentInquiries.findIndex((inq) => inq.id === id);
    const existing = idx >= 0 ? currentInquiries[idx] : undefined;
    if (!existing) return buildMockFailure('Inquiry not found.', 404);
    if (existing.status === 'CONVERTED') {
      const conflictPayload = {
        success: false as const,
        message: 'This inquiry has already been converted to a member.',
        data: null,
        requestId: crypto.randomUUID(),
        statusCode: 409,
        errorCode: 'INQUIRIES.INQUIRY.ALREADY_CONVERTED',
      };
      return { ...conflictPayload, status: 409, ok: false, json: async () => conflictPayload, text: async () => JSON.stringify(conflictPayload) };
    }
    currentInquiries[idx] = { ...existing, status: 'CONVERTED' };
    const converted = buildMockSuccess({ memberId: `m-${Date.now()}` }, 'Inquiry converted to member');
    return { ...converted, status: 201 };
  }
  if (path.startsWith('inquiries/')) {
    const id = decodeURIComponent(path.slice('inquiries/'.length));
    if (id.includes('/')) return buildMockFailure('Inquiry endpoint not found.', 404);
    const idx = currentInquiries.findIndex((i) => i.id === id);
    const found = idx >= 0 ? currentInquiries[idx] : undefined;
    if (method === 'DELETE') {
      if (!found) return buildMockFailure('Inquiry not found.', 404);
      currentInquiries = currentInquiries.filter((i) => i.id !== id);
      return buildMockSuccess({ id }, 'Inquiry deleted');
    }
    if (method === 'PATCH' || method === 'PUT') {
      if (!found) return buildMockFailure('Inquiry not found.', 404);
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      const updated = { ...found, ...body, id };
      currentInquiries[idx] = updated;
      return buildMockSuccess(updated, 'Inquiry updated');
    }
    if (method === 'GET') {
      return found ? buildMockSuccess(found, 'Inquiry retrieved') : buildMockFailure('Inquiry not found.', 404);
    }
    return buildMockFailure('Unsupported method for inquiry.', 400);
  }

  // 11. MEMBERSHIP LIFECYCLE PLANS
  if (path === 'plans' || path === 'plans/') {
    if (method === 'POST') {
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        const name = typeof body.name === 'string' ? body.name.trim() : '';
        if (name.length < 2) return buildMockFailure('Plan name is required.', 400);
        const newPlan = {
          id: `p-${Date.now()}`,
          name,
          description: typeof body.description === 'string' ? body.description : '',
          tier: typeof body.tier === 'string' && body.tier.trim() ? body.tier.trim() : 'STANDARD',
          duration: Number(body.duration) || 1,
          durationDays: Number(body.durationDays) || 30,
          price: Number(body.price) || 0,
          price1Month: Number(body.price1Month ?? body.price) || 0,
          price3Month: Number(body.price3Month) || 0,
          price6Month: Number(body.price6Month) || 0,
          price12Month: Number(body.price12Month) || 0,
          features: Array.isArray(body.features) ? body.features : [],
          isActive: body.isActive ?? true,
        };
        currentPlans = [newPlan, ...currentPlans];
        return buildMockSuccess(structuredClone(newPlan), 'Plan created');
      } catch {
        return buildMockFailure('Malformed plan payload.', 400);
      }
    }
    return buildMockSuccess({ plans: structuredClone(currentPlans), total: currentPlans.length }, 'Plans loaded');
  }
  if (path === 'plans/change-requests') {
    return buildMockSuccess({ success: true, requestId: `cr-${Date.now()}` }, 'Change request submitted');
  }
  if (path.startsWith('plans/memberships/') || path === 'plans/membership-activate' || path === 'plans/membership-renew' || path === 'plans/membership-freeze') {
    return buildMockSuccess({ success: true, message: 'Membership updated successfully' }, 'Membership updated');
  }
  if (path === 'plans/memberships' || path === 'membership-lifecycle' || path === 'plans/membership-overview') {
    return buildMockSuccess(MOCK_PLANS_MEMBERSHIP_OVERVIEW, 'Membership overview loaded');
  }
  if (path.startsWith('plans/')) {
    const id = path.split('/')[1];
    const found = currentPlans.find((p) => p.id === id);
    if (!found) return buildMockFailure('Plan not found.', 404);
    if (method === 'DELETE') {
      currentPlans = currentPlans.filter((p) => p.id !== id);
      return buildMockSuccess({ id }, 'Plan deleted');
    }
    if (method === 'PATCH' || method === 'PUT') {
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        const updated = { ...structuredClone(found), ...body, id };
        currentPlans = currentPlans.map((p) => (p.id === id ? updated : p));
        return buildMockSuccess(structuredClone(updated), 'Plan updated');
      } catch {
        return buildMockFailure('Malformed plan payload.', 400);
      }
    }
    return buildMockSuccess(structuredClone(found), 'Plan retrieved');
  }

  // 12. WORKOUT & DIET LIBRARY
  if (path === 'workout/assignments' || path === 'workouts/assignments') {
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 100));
    const filtered = structuredClone(MOCK_WORKOUT_ASSIGNMENTS).filter((item) =>
      !search || `${item.memberName} ${item.planName}`.toLowerCase().includes(search),
    );
    const totalPages = filtered.length === 0 ? 0 : Math.ceil(filtered.length / limit);
    const start = (page - 1) * limit;
    return buildMockSuccess(
      filtered.slice(start, start + limit),
      'Workout assignments loaded',
      { total: filtered.length, page, limit, totalPages },
    );
  }
  if (path === 'workouts' || path === 'workouts/') {
    if (method === 'POST') {
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        const name = String(body.name ?? '').trim();
        const level = String(body.level ?? 'BEGINNER').trim().toUpperCase();
        const focus = String(body.focus ?? '').trim();
        const duration = String(body.duration ?? '').trim();
        const days = body.days;
        const exercises = Number(body.exercises);
        if (name.length < 2 || name.length > 140) return buildMockFailure('Workout plan name is required.', 400);
        if (!['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].includes(level)) return buildMockFailure('Invalid workout plan level.', 400);
        const validDays =
          (typeof days === 'number' && Number.isInteger(days) && days >= 1 && days <= 365) ||
          (Array.isArray(days) && days.length >= 1 && days.length <= 365);
        if (!validDays) return buildMockFailure('Workout plan days must be between 1 and 365.', 400);
        if (!Number.isInteger(exercises) || exercises < 1 || exercises > 500) return buildMockFailure('Workout plan exercises must be between 1 and 500.', 400);
        if (focus.length < 2 || duration.length < 2) return buildMockFailure('Workout plan focus and duration are required.', 400);
        if (currentWorkouts.some((w) => w.name.toLowerCase() === name.toLowerCase())) {
          return buildMockFailure('A workout plan with this name already exists.', 409);
        }
        const newWorkout = {
          id: `wp-${Date.now()}`,
          name,
          level: level as 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED',
          days: structuredClone(days),
          exercises,
          focus,
          duration,
          tags: Array.isArray(body.tags) ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean) : [],
          ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
        };
        currentWorkouts = [newWorkout, ...currentWorkouts];
        return buildMockSuccess(structuredClone(newWorkout), 'Workout plan created');
      } catch {
        return buildMockFailure('Malformed workout plan payload.', 400);
      }
    }
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const level = (searchParams.get('level') ?? 'ALL').trim().toUpperCase();
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 10));
    const filtered = currentWorkouts.filter((w) => {
      const matchSearch =
        !search ||
        w.name.toLowerCase().includes(search) ||
        w.focus.toLowerCase().includes(search) ||
        w.duration.toLowerCase().includes(search) ||
        w.tags.some((t) => t.toLowerCase().includes(search));
      const matchLevel = !level || level === 'ALL' || w.level.toUpperCase() === level;
      return matchSearch && matchLevel;
    });
    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const start = (page - 1) * limit;
    return buildMockSuccess(
      { workouts: structuredClone(filtered.slice(start, start + limit)), total },
      'Workout plans loaded',
      { total, page, limit, totalPages },
    );
  }
  if (path.startsWith('workouts/') && !path.includes('exercises') && !path.includes('assignments')) {
    const id = path.split('/').pop() || '';
    const existing = currentWorkouts.find((w) => w.id === id);
    if (!existing) return buildMockFailure('Workout plan not found.', 404);
    if (method === 'DELETE') {
      currentWorkouts = currentWorkouts.filter((w) => w.id !== id);
      return buildMockSuccess({ id }, 'Workout plan deleted');
    }
    try {
      const body = options.body ? JSON.parse(options.body as string) : {};
      const nextName = body.name !== undefined ? String(body.name).trim() : existing.name;
      if (nextName.length < 2 || nextName.length > 140) return buildMockFailure('Workout plan name is required.', 400);
      if (currentWorkouts.some((w) => w.id !== id && w.name.toLowerCase() === nextName.toLowerCase())) {
        return buildMockFailure('A workout plan with this name already exists.', 409);
      }
      const nextLevel = body.level !== undefined ? String(body.level).trim().toUpperCase() : existing.level;
      if (!['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].includes(nextLevel)) return buildMockFailure('Invalid workout plan level.', 400);
      const updated = {
        ...existing,
        ...body,
        id,
        name: nextName,
        level: nextLevel as 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED',
        ...(body.tags !== undefined
          ? { tags: Array.isArray(body.tags) ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean) : [] }
          : {}),
      };
      currentWorkouts = currentWorkouts.map((w) => (w.id === id ? updated : w));
      return buildMockSuccess(structuredClone(updated), 'Workout plan updated');
    } catch {
      return buildMockFailure('Malformed workout plan payload.', 400);
    }
  }
  if (path === 'workouts/exercises' || path === 'library/exercises') {
    if (method === 'POST') {
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        const name = String(body.name ?? '').trim();
        if (name.length < 2) return buildMockFailure('Exercise name is required.', 400);
        if (currentExercises.some((e) => e.name.toLowerCase() === name.toLowerCase())) {
          return buildMockFailure('An exercise with this name already exists.', 409);
        }
        const newExercise = {
          id: `ex-${Date.now()}`,
          name,
          muscleGroup: Array.isArray(body.muscleGroup) ? body.muscleGroup : [],
          equipment: typeof body.equipment === 'string' && body.equipment.trim() ? body.equipment.trim() : 'Bodyweight',
          difficulty: String(body.difficulty || 'BEGINNER').toUpperCase(),
          ...(body.category !== undefined ? { category: body.category } : {}),
        };
        currentExercises = [newExercise, ...currentExercises];
        return buildMockSuccess(structuredClone(newExercise), 'Exercise created');
      } catch {
        return buildMockFailure('Malformed exercise payload.', 400);
      }
    }
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const level = (searchParams.get('level') ?? 'ALL').trim().toUpperCase();
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 10));
    const filtered = currentExercises.filter((e) => {
      const matchSearch = !search || e.name.toLowerCase().includes(search) || e.muscleGroup.some((m) => m.toLowerCase().includes(search)) || e.equipment.toLowerCase().includes(search);
      const matchLevel = level === 'ALL' || e.difficulty.toUpperCase() === level;
      return matchSearch && matchLevel;
    });
    const start = (page - 1) * limit;
    return buildMockSuccess({ exercises: structuredClone(filtered.slice(start, start + limit)), total: filtered.length }, 'Exercises loaded');
  }
  if (path.startsWith('workouts/exercises/') || path.startsWith('library/exercises/')) {
    const id = path.split('/').pop() || '';
    const existing = currentExercises.find((e) => e.id === id);
    if (!existing) return buildMockFailure('Exercise not found.', 404);
    if (method === 'DELETE') {
      currentExercises = currentExercises.filter((e) => e.id !== id);
      return buildMockSuccess({ id }, 'Exercise deleted');
    }
    try {
      const body = options.body ? JSON.parse(options.body as string) : {};
      const updated = { ...existing, ...body, id, ...(body.difficulty ? { difficulty: String(body.difficulty).toUpperCase() } : {}) };
      currentExercises = currentExercises.map((e) => (e.id === id ? updated : e));
      return buildMockSuccess(structuredClone(updated), 'Exercise updated');
    } catch {
      return buildMockFailure('Malformed exercise update payload.', 400);
    }
  }
  if (path === 'library/diet-plans') {
    if (method === 'POST') {
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        const name = String(body.name ?? '').trim();
        const goal = String(body.goal ?? '').trim();
        if (!name || !goal) return buildMockFailure('Diet plan name and goal are required.', 400);
        if (currentDietPlans.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
          return buildMockFailure('A diet plan with this title already exists.', 409);
        }
        const newDiet = {
          id: `dp-${Date.now()}`,
          name,
          goal,
          meals: Array.isArray(body.meals) ? body.meals : [],
          isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
          ...(body.calories !== undefined ? { calories: body.calories } : {}),
          ...(body.protein !== undefined ? { protein: body.protein } : {}),
          ...(body.carbs !== undefined ? { carbs: body.carbs } : {}),
          ...(body.fats !== undefined ? { fats: body.fats } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
        };
        currentDietPlans = [newDiet, ...currentDietPlans];
        return buildMockSuccess(structuredClone(newDiet), 'Diet plan created');
      } catch {
        return buildMockFailure('Malformed diet plan payload.', 400);
      }
    }
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const goal = (searchParams.get('goal') ?? '').trim().toLowerCase();
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 12));
    const filtered = currentDietPlans.filter((p) => {
      const matchSearch = !search || `${p.name} ${p.goal} ${p.description || ''}`.toLowerCase().includes(search);
      const matchGoal = !goal || goal === 'all' || p.goal.toLowerCase() === goal;
      return matchSearch && matchGoal;
    });
    const start = (page - 1) * limit;
    return buildMockSuccess({ dietPlans: structuredClone(filtered.slice(start, start + limit)), total: filtered.length }, 'Diet plans loaded');
  }
  if (path.startsWith('library/diet-plans/')) {
    const id = path.split('/').pop() || '';
    const existing = currentDietPlans.find((d) => d.id === id);
    if (!existing) return buildMockFailure('Diet plan not found.', 404);
    if (method === 'DELETE') {
      currentDietPlans = currentDietPlans.filter((d) => d.id !== id);
      return buildMockSuccess({ id }, 'Diet plan deleted');
    }
    try {
      const body = options.body ? JSON.parse(options.body as string) : {};
      const updated = { ...existing, ...body, id };
      currentDietPlans = currentDietPlans.map((d) => (d.id === id ? updated : d));
      return buildMockSuccess(structuredClone(updated), 'Diet plan updated');
    } catch {
      return buildMockFailure('Malformed diet plan update payload.', 400);
    }
  }

  // 13. GRIEVANCES & MAINTENANCE
  if (path === 'grievance/stats' || path === 'grievances/stats') {
    if (method !== 'GET') return buildMockFailure('Method not allowed.', 400);
    const stats = {
      total: currentGrievances.length,
      open: currentGrievances.filter((t) => t.status === 'OPEN').length,
      resolving: currentGrievances.filter((t) => t.status === 'RESOLVING').length,
      investigating: currentGrievances.filter((t) => t.status === 'INVESTIGATING').length,
      resolved: currentGrievances.filter((t) => t.status === 'RESOLVED').length,
      closed: currentGrievances.filter((t) => t.status === 'CLOSED').length,
    };
    return buildMockSuccess(stats, 'Grievance stats loaded');
  }
  if (path === 'grievance' || path === 'grievances' || path === 'grievance/' || path === 'grievances/') {
    if (method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      const memberName = typeof body.memberName === 'string' ? body.memberName.trim() : '';
      const issue = typeof body.issue === 'string' ? body.issue.trim() : '';
      const category = typeof body.category === 'string' ? body.category : '';
      const allowedCategories = new Set(['HYGIENE', 'STAFF_BEHAVIOUR', 'EQUIPMENT', 'OTHER']);
      if (!memberName || memberName.length > 120 || !issue || issue.length > 2000 || !allowedCategories.has(category)) {
        return buildMockFailure('Validation failed for grievance ticket.', 400);
      }
      const ticket = {
        id: `gt-${Date.now()}`,
        memberName,
        category: category as (typeof currentGrievances)[number]['category'],
        issue,
        status: 'OPEN' as const,
        loggedAt: new Date().toISOString(),
      };
      currentGrievances = [ticket, ...currentGrievances];
      const created = buildMockSuccess(ticket, 'Grievance submitted');
      return { ...created, status: 201 };
    }
    const qSearch = (searchParams.get('search') ?? '').trim().toLowerCase();
    const qStatus = (searchParams.get('status') ?? 'ALL').trim().toUpperCase();
    const qCategory = (searchParams.get('category') ?? 'ALL').trim().toUpperCase();
    const rawPage = Number(searchParams.get('page'));
    const rawLimit = Number(searchParams.get('limit'));
    const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 100) : 50;
    const filtered = currentGrievances.filter((t) => {
      const okSearch = !qSearch || t.memberName.toLowerCase().includes(qSearch) || t.issue.toLowerCase().includes(qSearch);
      const okStatus = qStatus === 'ALL' || t.status === qStatus;
      const okCategory = qCategory === 'ALL' || t.category === qCategory;
      return okSearch && okStatus && okCategory;
    });
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paged = filtered.slice((page - 1) * limit, page * limit);
    return buildMockSuccess(paged, 'Grievance tickets loaded', { total, page, limit, totalPages });
  }
  if ((path.startsWith('grievance/') || path.startsWith('grievances/')) && path.endsWith('/resolve')) {
    if (method !== 'POST') return buildMockFailure('Method not allowed.', 400);
    const id = decodeURIComponent(path.replace(/^grievances?\//, '').replace(/\/resolve$/, ''));
    const idx = currentGrievances.findIndex((t) => t.id === id);
    const existing = idx >= 0 ? currentGrievances[idx] : undefined;
    if (!existing) return buildMockFailure('Grievance ticket not found.', 404);
    if (existing.status === 'CLOSED' || existing.status === 'RESOLVED') {
      const conflictPayload = {
        success: false as const,
        message: 'This grievance ticket is already resolved or closed.',
        data: null,
        requestId: crypto.randomUUID(),
        statusCode: 409,
        errorCode: 'GRIEVANCES.TICKET.ALREADY_CLOSED',
      };
      return { ...conflictPayload, status: 409, ok: false, json: async () => conflictPayload, text: async () => JSON.stringify(conflictPayload) };
    }
    let body: Record<string, unknown>;
    try {
      body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
    } catch {
      return buildMockFailure('Invalid JSON payload.', 400);
    }
    const resolutionNote = typeof body.resolutionNote === 'string' ? body.resolutionNote.trim() : '';
    if (!resolutionNote || resolutionNote.length > 2000) {
      return buildMockFailure('Resolution note must be between 1 and 2000 characters.', 400);
    }
    const updated = { ...existing, status: 'CLOSED' as const, resolvedAt: new Date().toISOString(), resolutionNote };
    currentGrievances[idx] = updated;
    return buildMockSuccess(updated, 'Grievance resolved');
  }
  if ((path.startsWith('grievance/') || path.startsWith('grievances/')) && !path.slice(path.indexOf('/') + 1).includes('/')) {
    const id = decodeURIComponent(path.replace(/^grievances?\//, ''));
    const idx = currentGrievances.findIndex((t) => t.id === id);
    const existing = idx >= 0 ? currentGrievances[idx] : undefined;
    if (method === 'GET') {
      return existing ? buildMockSuccess(existing, 'Grievance ticket loaded') : buildMockFailure('Grievance ticket not found.', 404);
    }
    if (method === 'PATCH') {
      if (!existing) return buildMockFailure('Grievance ticket not found.', 404);
      if (existing.status === 'CLOSED' || existing.status === 'RESOLVED') {
        const conflictPayload = {
          success: false as const,
          message: 'This grievance ticket is already resolved or closed.',
          data: null,
          requestId: crypto.randomUUID(),
          statusCode: 409,
          errorCode: 'GRIEVANCES.TICKET.ALREADY_CLOSED',
        };
        return { ...conflictPayload, status: 409, ok: false, json: async () => conflictPayload, text: async () => JSON.stringify(conflictPayload) };
      }
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      const nextStatus = typeof body.status === 'string' ? body.status : existing.status;
      if (nextStatus === 'CLOSED' || nextStatus === 'RESOLVED') {
        const conflictPayload = {
          success: false as const,
          message: 'The requested grievance status transition is not allowed.',
          data: null,
          requestId: crypto.randomUUID(),
          statusCode: 409,
          errorCode: 'GRIEVANCES.TICKET.INVALID_STATUS_TRANSITION',
        };
        return { ...conflictPayload, status: 409, ok: false, json: async () => conflictPayload, text: async () => JSON.stringify(conflictPayload) };
      }
      const updated = {
        ...existing,
        ...(typeof body.memberName === 'string' && body.memberName.trim() ? { memberName: body.memberName.trim().slice(0, 120) } : {}),
        ...(typeof body.issue === 'string' && body.issue.trim() ? { issue: body.issue.trim().slice(0, 2000) } : {}),
        ...(typeof body.category === 'string' && ['HYGIENE', 'STAFF_BEHAVIOUR', 'EQUIPMENT', 'OTHER'].includes(body.category)
          ? { category: body.category as (typeof existing)['category'] }
          : {}),
        status: nextStatus as (typeof existing)['status'],
      };
      currentGrievances[idx] = updated;
      return buildMockSuccess(updated, 'Grievance updated');
    }
    if (method === 'DELETE') {
      if (!existing) return buildMockFailure('Grievance ticket not found.', 404);
      currentGrievances = currentGrievances.filter((t) => t.id !== id);
      return buildMockSuccess({ id }, 'Grievance deleted');
    }
  }

  if (path === 'maintenance/stats') {
    if (method !== 'GET') return buildMockFailure('Method not allowed.', 400);
    const openEstimatedCostMinor = currentMaintenance
      .filter((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS')
      .reduce((sum, t) => sum + (typeof t.estimatedCost === 'number' ? t.estimatedCost : 0), 0);
    return buildMockSuccess({
      total: currentMaintenance.length,
      open: currentMaintenance.filter((t) => t.status === 'OPEN').length,
      inProgress: currentMaintenance.filter((t) => t.status === 'IN_PROGRESS').length,
      resolved: currentMaintenance.filter((t) => t.status === 'RESOLVED').length,
      completed: currentMaintenance.filter((t) => t.status === 'COMPLETED').length,
      cancelled: currentMaintenance.filter((t) => t.status === 'CANCELLED').length,
      openEstimatedCostMinor,
      currency: 'INR',
    }, 'Maintenance stats loaded');
  }
  if (path === 'maintenance' || path === 'maintenance/') {
    if (method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const equipment = typeof body.equipment === 'string' ? body.equipment.trim() : '';
      const priority = typeof body.priority === 'string' ? body.priority : '';
      const allowedPriorities = new Set(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
      if (!title || title.length > 160 || !equipment || equipment.length > 120 || !allowedPriorities.has(priority)) {
        return buildMockFailure('Validation failed for maintenance ticket.', 400);
      }
      const rawCost = body.estimatedCostMinor ?? body.estimatedCost;
      if (rawCost !== undefined && (typeof rawCost !== 'number' || !Number.isInteger(rawCost) || rawCost < 0)) {
        return buildMockFailure('Estimated cost must be a non-negative integer in minor units.', 400);
      }
      const ticket = {
        id: `mt-${Date.now()}`,
        title,
        equipment,
        status: 'OPEN' as const,
        priority: priority as (typeof currentMaintenance)[number]['priority'],
        ...(typeof body.assignedVendor === 'string' && body.assignedVendor.trim() ? { assignedVendor: body.assignedVendor.trim().slice(0, 120) } : {}),
        ...(typeof rawCost === 'number' ? { estimatedCost: rawCost } : {}),
        reportedAt: new Date().toISOString(),
      };
      currentMaintenance = [ticket, ...currentMaintenance];
      const created = buildMockSuccess(ticket, 'Maintenance ticket created');
      return { ...created, status: 201 };
    }
    const qSearch = (searchParams.get('search') ?? '').trim().toLowerCase();
    const qStatus = (searchParams.get('status') ?? 'ALL').trim().toUpperCase();
    const qPriority = (searchParams.get('priority') ?? 'ALL').trim().toUpperCase();
    const rawPage = Number(searchParams.get('page'));
    const rawLimit = Number(searchParams.get('limit'));
    const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 100) : 50;
    const filtered = currentMaintenance.filter((t) => {
      const okSearch = !qSearch
        || t.title.toLowerCase().includes(qSearch)
        || t.equipment.toLowerCase().includes(qSearch)
        || (t.assignedVendor?.toLowerCase().includes(qSearch) ?? false);
      const okStatus = qStatus === 'ALL' || t.status === qStatus;
      const okPriority = qPriority === 'ALL' || t.priority === qPriority;
      return okSearch && okStatus && okPriority;
    });
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paged = filtered.slice((page - 1) * limit, page * limit);
    return buildMockSuccess(paged, 'Maintenance tickets loaded', { total, page, limit, totalPages });
  }
  if (path.startsWith('maintenance/') && path.endsWith('/resolve')) {
    if (method !== 'POST') return buildMockFailure('Method not allowed.', 400);
    const id = decodeURIComponent(path.replace(/^maintenance\//, '').replace(/\/resolve$/, ''));
    const idx = currentMaintenance.findIndex((t) => t.id === id);
    const existing = idx >= 0 ? currentMaintenance[idx] : undefined;
    if (!existing) return buildMockFailure('Maintenance ticket not found.', 404);
    if (existing.status === 'RESOLVED' || existing.status === 'COMPLETED' || existing.status === 'CANCELLED') {
      const conflictPayload = {
        success: false as const,
        message: 'This maintenance ticket is already resolved, completed, or cancelled.',
        data: null,
        requestId: crypto.randomUUID(),
        statusCode: 409,
        errorCode: 'MAINTENANCE.TICKET.ALREADY_RESOLVED',
      };
      return { ...conflictPayload, status: 409, ok: false, json: async () => conflictPayload, text: async () => JSON.stringify(conflictPayload) };
    }
    const updated = { ...existing, status: 'RESOLVED' as const, resolvedAt: new Date().toISOString() };
    currentMaintenance[idx] = updated;
    return buildMockSuccess(updated, 'Maintenance ticket resolved');
  }
  if (path.startsWith('maintenance/')) {
    const id = decodeURIComponent(path.slice('maintenance/'.length));
    if (id.includes('/')) return buildMockFailure('Maintenance endpoint not found.', 404);
    const idx = currentMaintenance.findIndex((t) => t.id === id);
    const existing = idx >= 0 ? currentMaintenance[idx] : undefined;
    if (method === 'GET') {
      return existing ? buildMockSuccess(existing, 'Maintenance ticket loaded') : buildMockFailure('Maintenance ticket not found.', 404);
    }
    if (method === 'PATCH') {
      if (!existing) return buildMockFailure('Maintenance ticket not found.', 404);
      if (existing.status === 'RESOLVED' || existing.status === 'COMPLETED' || existing.status === 'CANCELLED') {
        const conflictPayload = {
          success: false as const,
          message: 'This maintenance ticket is already resolved, completed, or cancelled.',
          data: null,
          requestId: crypto.randomUUID(),
          statusCode: 409,
          errorCode: 'MAINTENANCE.TICKET.ALREADY_RESOLVED',
        };
        return { ...conflictPayload, status: 409, ok: false, json: async () => conflictPayload, text: async () => JSON.stringify(conflictPayload) };
      }
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      const nextStatus = typeof body.status === 'string' ? body.status : existing.status;
      if (nextStatus === 'RESOLVED' || nextStatus === 'COMPLETED' || nextStatus === 'CANCELLED') {
        const conflictPayload = {
          success: false as const,
          message: 'The requested maintenance status transition is not allowed.',
          data: null,
          requestId: crypto.randomUUID(),
          statusCode: 409,
          errorCode: 'MAINTENANCE.TICKET.INVALID_STATUS_TRANSITION',
        };
        return { ...conflictPayload, status: 409, ok: false, json: async () => conflictPayload, text: async () => JSON.stringify(conflictPayload) };
      }
      const updated = {
        ...existing,
        ...(typeof body.title === 'string' && body.title.trim() ? { title: body.title.trim().slice(0, 160) } : {}),
        ...(typeof body.equipment === 'string' && body.equipment.trim() ? { equipment: body.equipment.trim().slice(0, 120) } : {}),
        ...(typeof body.priority === 'string' && ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(body.priority)
          ? { priority: body.priority as (typeof existing)['priority'] }
          : {}),
        ...(typeof body.assignedVendor === 'string' ? { assignedVendor: body.assignedVendor.trim().slice(0, 120) } : {}),
        status: nextStatus as (typeof existing)['status'],
      };
      currentMaintenance[idx] = updated;
      return buildMockSuccess(updated, 'Maintenance ticket updated');
    }
    if (method === 'DELETE') {
      if (!existing) return buildMockFailure('Maintenance ticket not found.', 404);
      currentMaintenance = currentMaintenance.filter((t) => t.id !== id);
      return buildMockSuccess({ id }, 'Maintenance ticket deleted');
    }
    return buildMockFailure('Unsupported method for maintenance.', 400);
  }

  // Support Tickets
  if (path === 'support-tickets/stats') {
    if (method !== 'GET') return buildMockFailure('Method not allowed.', 400);
    return buildMockSuccess({
      totalTickets: currentSupportTickets.length,
      openTickets: currentSupportTickets.filter((t) => t.status === 'OPEN').length,
      inProgressTickets: currentSupportTickets.filter((t) => t.status === 'IN_PROGRESS').length,
      resolvedTickets: currentSupportTickets.filter((t) => t.status === 'RESOLVED').length,
    }, 'Support tickets KPIs loaded');
  }
  if (path === 'support-tickets' || path === 'support-tickets/') {
    if (method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
      const description = typeof body.description === 'string' ? body.description.trim() : '';
      const category = typeof body.category === 'string' ? body.category : '';
      const priority = typeof body.priority === 'string' ? body.priority : '';
      if (
        subject.length < 5 || subject.length > 120 ||
        description.length < 10 || description.length > 2000 ||
        !(TICKET_CATEGORIES as readonly string[]).includes(category) ||
        !(TICKET_PRIORITIES as readonly string[]).includes(priority)
      ) {
        return buildMockFailure('Validation failed for support ticket.', 400);
      }
      const now = new Date().toISOString();
      const ticket = {
        id: `t-${supportTicketSeq}`,
        ticketNumber: `TICK-${supportTicketSeq++}`,
        subject,
        category: category as (typeof currentSupportTickets)[number]['category'],
        priority: priority as (typeof currentSupportTickets)[number]['priority'],
        status: 'OPEN' as const,
        createdAt: now,
        updatedAt: now,
        description,
        messages: [
          {
            id: `m-${Date.now()}`,
            senderRole: 'MANAGER' as const,
            senderName: 'Gym Manager',
            message: description,
            sentAt: now,
          },
        ],
      };
      currentSupportTickets = [ticket, ...currentSupportTickets];
      const created = buildMockSuccess(ticket, 'Support ticket created');
      return { ...created, status: 201 };
    }
    const status = (searchParams.get('status') ?? 'ALL').trim().toUpperCase();
    const category = (searchParams.get('category') ?? 'ALL').trim();
    const priority = (searchParams.get('priority') ?? 'ALL').trim().toUpperCase();
    const qSearch = (searchParams.get('search') ?? '').trim().toLowerCase();
    const rawPage = Number(searchParams.get('page'));
    const rawLimit = Number(searchParams.get('limit'));
    const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 100) : 50;
    const filtered = currentSupportTickets.filter((t) => {
      const okStatus = status === 'ALL' || t.status === status;
      const okCategory = category === 'ALL' || t.category === category;
      const okPriority = priority === 'ALL' || t.priority === priority;
      const okSearch = !qSearch
        || t.ticketNumber.toLowerCase().includes(qSearch)
        || t.subject.toLowerCase().includes(qSearch)
        || t.description.toLowerCase().includes(qSearch)
        || t.category.toLowerCase().includes(qSearch);
      return okStatus && okCategory && okPriority && okSearch;
    });
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paged = filtered.slice((page - 1) * limit, page * limit);
    return buildMockSuccess(paged, 'Support tickets loaded', { total, page, limit, totalPages });
  }
  if (path.startsWith('support-tickets/') && path.endsWith('/reply')) {
    if (method !== 'POST') return buildMockFailure('Method not allowed.', 400);
    const ticketId = decodeURIComponent(path.replace(/^support-tickets\//, '').replace(/\/reply$/, ''));
    const idx = currentSupportTickets.findIndex((t) => t.id === ticketId);
    const ticket = idx >= 0 ? currentSupportTickets[idx] : undefined;
    if (!ticket) return buildMockFailure('Support ticket not found.', 404);
    if (ticket.status === 'CLOSED') {
      const conflictPayload = {
        success: false as const,
        message: 'This support ticket is closed and can no longer be modified or replied to.',
        data: null,
        requestId: crypto.randomUUID(),
        statusCode: 409,
        errorCode: 'SUPPORT.TICKET.CLOSED',
      };
      return { ...conflictPayload, status: 409, ok: false, json: async () => conflictPayload, text: async () => JSON.stringify(conflictPayload) };
    }
    let body: Record<string, unknown>;
    try {
      body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
    } catch {
      return buildMockFailure('Invalid JSON payload.', 400);
    }
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (message.length < 2 || message.length > 1000) {
      return buildMockFailure('Reply message must be between 2 and 1000 characters.', 400);
    }
    const now = new Date().toISOString();
    const updated = {
      ...ticket,
      updatedAt: now,
      messages: [
        ...ticket.messages,
        { id: `m-${Date.now()}`, senderRole: 'MANAGER' as const, senderName: 'Gym Manager', message, sentAt: now },
      ],
    };
    currentSupportTickets[idx] = updated;
    return buildMockSuccess(updated, 'Reply submitted');
  }
  if (path.startsWith('support-tickets/')) {
    const ticketId = decodeURIComponent(path.slice('support-tickets/'.length));
    if (ticketId.includes('/')) return buildMockFailure('Support ticket endpoint not found.', 404);
    const idx = currentSupportTickets.findIndex((t) => t.id === ticketId);
    const ticket = idx >= 0 ? currentSupportTickets[idx] : undefined;
    if (method === 'GET') {
      return ticket ? buildMockSuccess(ticket, 'Support ticket loaded') : buildMockFailure('Support ticket not found.', 404);
    }
    if (method === 'PATCH') {
      if (!ticket) return buildMockFailure('Support ticket not found.', 404);
      if (ticket.status === 'CLOSED') {
        const conflictPayload = {
          success: false as const,
          message: 'This support ticket is closed and can no longer be modified or replied to.',
          data: null,
          requestId: crypto.randomUUID(),
          statusCode: 409,
          errorCode: 'SUPPORT.TICKET.CLOSED',
        };
        return { ...conflictPayload, status: 409, ok: false, json: async () => conflictPayload, text: async () => JSON.stringify(conflictPayload) };
      }
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      const nextStatus = typeof body.status === 'string' && (TICKET_STATUSES as readonly string[]).includes(body.status)
        ? (body.status as (typeof ticket)['status'])
        : ticket.status;
      const nextPriority = typeof body.priority === 'string' && (TICKET_PRIORITIES as readonly string[]).includes(body.priority)
        ? (body.priority as (typeof ticket)['priority'])
        : ticket.priority;
      const nextCategory = typeof body.category === 'string' && (TICKET_CATEGORIES as readonly string[]).includes(body.category)
        ? (body.category as (typeof ticket)['category'])
        : ticket.category;
      const nextSubject = typeof body.subject === 'string' && body.subject.trim().length >= 5
        ? body.subject.trim().slice(0, 120)
        : ticket.subject;
      const updated = { ...ticket, subject: nextSubject, category: nextCategory, priority: nextPriority, status: nextStatus, updatedAt: new Date().toISOString() };
      currentSupportTickets[idx] = updated;
      return buildMockSuccess(updated, 'Support ticket updated');
    }
    if (method === 'DELETE') {
      if (!ticket) return buildMockFailure('Support ticket not found.', 404);
      currentSupportTickets = currentSupportTickets.filter((t) => t.id !== ticketId);
      return buildMockSuccess({ id: ticketId }, 'Support ticket deleted');
    }
    return buildMockFailure('Unsupported method for support ticket.', 400);
  }

  // 14. REFERRALS & REPORTS
  if (path === 'referrals/kpis') {
    return buildMockSuccess(MOCK_REFERRALS_KPIS, 'Referral KPIs loaded');
  }
  if (path === 'referrals') {
    if (method === 'POST') {
      try {
        const body = options.body ? JSON.parse(options.body as string) : {};
        const referrerName = typeof body.referrerName === 'string' ? body.referrerName.trim() : '';
        const referredName = typeof body.referredName === 'string' ? body.referredName.trim() : '';
        if (referrerName.length < 2 || referredName.length < 2) {
          return buildMockFailure('Referrer and referred names are required.', 400);
        }
        const rewardAmount = Number(body.rewardAmount);
        const refereePhone = typeof body.refereePhone === 'string' ? body.refereePhone : (typeof body.referredPhone === 'string' ? body.referredPhone : '');
        const newRef = {
          id: `ref-${Date.now()}`,
          referrerId: typeof body.referrerId === 'string' ? body.referrerId : '',
          referrerName,
          refereeName: referredName,
          refereePhone,
          dateReferred: new Date().toISOString(),
          status: typeof body.status === 'string' && body.status ? body.status : 'PENDING',
          rewardStatus: typeof body.rewardStatus === 'string' && body.rewardStatus ? body.rewardStatus : 'PENDING',
          rewardAmount: Number.isFinite(rewardAmount) && rewardAmount >= 0 ? rewardAmount : 0,
          rewardType: typeof body.rewardType === 'string' && body.rewardType ? body.rewardType : 'CASH',
        };
        currentReferrals = [newRef, ...currentReferrals];
        return buildMockSuccess(structuredClone(newRef), 'Referral created');
      } catch {
        return buildMockFailure('Malformed referral payload.', 400);
      }
    }
    return buildMockSuccess(structuredClone(currentReferrals), 'Referrals loaded', { total: currentReferrals.length, page: 1, limit: 10, totalPages: currentReferrals.length === 0 ? 0 : 1 });
  }
  if (path.startsWith('referrals/') && path.endsWith('/claim')) {
    const id = path.split('/')[1];
    const found = currentReferrals.find((r) => r.id === id);
    if (!found) return buildMockFailure('Referral not found', 404);
    const updated = { ...found, rewardStatus: 'CLAIMED' as const };
    currentReferrals = currentReferrals.map((r) => (r.id === id ? updated : r));
    return buildMockSuccess(updated, 'Reward claimed');
  }

  if (path === 'reports/summary' || path === 'reports/overview' || path === 'reports') {
    const range = searchParams.get('range');
    let summary = { ...MOCK_REPORT_SUMMARY };
    if (range === 'last_month') {
      summary = {
        ...summary,
        kpis: {
          ...summary.kpis,
          totalRevenue: 13800000,
          totalExpenses: 220000,
          netProfit: 1160000,
          newMembersThisMonth: 19,
          churnRate: 2.1,
          avgAttendanceRate: 68,
        },
        revenueData: [
          { month: 'Wk 1', revenue: 3200000, expenses: 500000, profit: 2700000 },
          { month: 'Wk 2', revenue: 3500000, expenses: 550000, profit: 2950000 },
          { month: 'Wk 3', revenue: 3600000, expenses: 600000, profit: 3000000 },
          { month: 'Wk 4', revenue: 3500000, expenses: 550000, profit: 2950000 },
        ],
        attendanceData: [
          { date: 'Mon', present: 165, absent: 35, rate: 82 },
          { date: 'Tue', present: 155, absent: 45, rate: 77 },
          { date: 'Wed', present: 170, absent: 30, rate: 85 },
          { date: 'Thu', present: 145, absent: 55, rate: 72 },
          { date: 'Fri', present: 180, absent: 20, rate: 90 },
        ],
      };
    } else if (range === 'last_3_months') {
      summary = {
        ...summary,
        kpis: {
          ...summary.kpis,
          totalRevenue: 41000000,
          totalExpenses: 680000,
          netProfit: 3420000,
          newMembersThisMonth: 64,
          churnRate: 2.4,
          avgAttendanceRate: 67,
        },
        revenueData: [
          { month: 'Aug', revenue: 13200000, expenses: 2200000, profit: 11000000 },
          { month: 'Sep', revenue: 13800000, expenses: 2300000, profit: 11500000 },
          { month: 'Oct', revenue: 14000000, expenses: 2300000, profit: 11700000 },
        ],
        attendanceData: [
          { date: 'Aug', present: 3900, absent: 900, rate: 81 },
          { date: 'Sep', present: 4100, absent: 850, rate: 83 },
          { date: 'Oct', present: 4250, absent: 800, rate: 84 },
        ],
      };
    } else if (range === 'last_6_months' || range === 'monthly') {
      summary = {
        ...summary,
        kpis: {
          ...summary.kpis,
          totalRevenue: 82500000,
          totalExpenses: 1350000,
          netProfit: 6900000,
          newMembersThisMonth: 135,
          churnRate: 2.2,
          avgAttendanceRate: 69,
        },
        revenueData: [
          { month: 'Jun', revenue: 12500000, expenses: 2100000, profit: 10400000 },
          { month: 'Jul', revenue: 13000000, expenses: 2200000, profit: 10800000 },
          { month: 'Aug', revenue: 13500000, expenses: 2200000, profit: 11300000 },
          { month: 'Sep', revenue: 14200000, expenses: 2300000, profit: 11900000 },
          { month: 'Oct', revenue: 14500000, expenses: 2350000, profit: 12150000 },
          { month: 'Nov', revenue: 14800000, expenses: 2350000, profit: 12450000 },
        ],
      };
    } else if (range === 'this_year' || range === 'yearly') {
      summary = {
        ...summary,
        kpis: {
          ...summary.kpis,
          totalRevenue: 165000000,
          totalExpenses: 2800000,
          netProfit: 13700000,
          newMembersThisMonth: 280,
          churnRate: 2.3,
          avgAttendanceRate: 66,
        },
        revenueData: [
          { month: 'Jan', revenue: 11000000, expenses: 2000000, profit: 9000000 },
          { month: 'Feb', revenue: 11500000, expenses: 2200000, profit: 9300000 },
          { month: 'Mar', revenue: 12000000, expenses: 2100000, profit: 9900000 },
          { month: 'Apr', revenue: 12800000, expenses: 2300000, profit: 10500000 },
          { month: 'May', revenue: 13200000, expenses: 2250000, profit: 10950000 },
          { month: 'Jun', revenue: 13500000, expenses: 2300000, profit: 11200000 },
          { month: 'Jul', revenue: 13800000, expenses: 2350000, profit: 11450000 },
          { month: 'Aug', revenue: 14200000, expenses: 2400000, profit: 11800000 },
          { month: 'Sep', revenue: 14500000, expenses: 2400000, profit: 12100000 },
          { month: 'Oct', revenue: 15000000, expenses: 2450000, profit: 12550000 },
          { month: 'Nov', revenue: 15400000, expenses: 2500000, profit: 12900000 },
          { month: 'Dec', revenue: 15800000, expenses: 2500000, profit: 13300000 },
        ],
      };
    }
    return buildMockSuccess(summary, 'Reports summary loaded');
  }

  // 15. SETTINGS & PROFILE
  if (path === 'settings') {
    if (method === 'PATCH') {
      let body: unknown;
      try {
        body = options.body ? JSON.parse(options.body as string) : {};
      } catch {
        return buildMockFailure('Request body must be valid JSON.', 400);
      }
      const parsed = managerAllSettingsSchema.partial().safeParse(body);
      if (!parsed.success) {
        return buildMockFailure('Validation failed on business settings payload.', 400);
      }
      if (Object.keys(parsed.data).length === 0) {
        return buildMockFailure('At least one settings section must be provided.', 400);
      }
      if (parsed.data.preferences) {
        try {
          Intl.DateTimeFormat(undefined, { timeZone: parsed.data.preferences.timezone });
        } catch {
          return buildMockFailure('Provided timezone is not a valid IANA timezone identifier.', 400);
        }
      }
      if (parsed.data.gymProfile) {
        const isSafeUrl = (value: string | undefined): boolean => {
          if (value === undefined || !value.trim()) return true;
          try {
            const url = new URL(value.trim());
            return url.protocol === 'http:' || url.protocol === 'https:';
          } catch {
            return false;
          }
        };
        if (!isSafeUrl(parsed.data.gymProfile.website) || !isSafeUrl(parsed.data.gymProfile.logoUrl)) {
          return buildMockFailure('URL fields must be empty or start with http:// or https://.', 400);
        }
      }
      const merged = managerAllSettingsSchema.safeParse({ ...currentSettings, ...parsed.data });
      if (!merged.success) {
        return buildMockFailure('Validation failed on merged business settings.', 400);
      }
      currentSettings = merged.data;
      return buildMockSuccess(structuredClone(currentSettings), 'Settings saved');
    }
    if (method === 'GET') {
      return buildMockSuccess(structuredClone(currentSettings), 'Settings loaded');
    }
    return buildMockFailure('Unsupported method for settings.', 400);
  }
  if (path === 'profile') {
    if (method === 'PATCH') {
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Request body must be valid JSON.', 400);
      }
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      if (name.length < 2 || name.length > 120) {
        return buildMockFailure('Full name must be between 2 and 120 characters.', 400);
      }
      const digits = phone.replace(/\D/g, '').length;
      if (digits < 7 || phone.length > 32) {
        return buildMockFailure('Phone number must be between 7 and 32 characters.', 400);
      }
      currentProfile = {
        ...currentProfile,
        name,
        phone,
        avatarInitial: name.charAt(0).toUpperCase(),
      };
      return buildMockSuccess(structuredClone(currentProfile), 'Profile updated');
    }
    if (method === 'GET') {
      return buildMockSuccess(structuredClone(currentProfile), 'Profile loaded');
    }
    return buildMockFailure('Unsupported method for profile.', 400);
  }
  if (path === 'profile/password') {
    if (method !== 'PATCH') {
      return buildMockFailure('Unsupported method for profile password.', 400);
    }
    let body: Record<string, unknown>;
    try {
      body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
    } catch {
      return buildMockFailure('Request body must be valid JSON.', 400);
    }
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';
    if (!currentPassword || newPassword.length < 8 || newPassword.length > 128) {
      return buildMockFailure('Valid current and new passwords are required.', 400);
    }
    if (newPassword !== confirmPassword) {
      return buildMockFailure('New password and confirmation do not match.', 400);
    }
    if (newPassword === currentPassword) {
      return buildMockFailure('New password must be different from the current password.', 400);
    }
    return buildMockSuccess({ updated: true, revokedOtherSessions: 0 }, 'Password changed');
  }

  // Unimplemented fixture paths are not successful business operations.
  return null;
}
