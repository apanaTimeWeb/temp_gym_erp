import type { ApiResponse } from '@/lib/api';
import { SUPERADMIN_GYM_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/constants/superadmin_gyms_directory.constants';
import { SUPERADMIN_COUPON_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/constants/superadmin_billing_coupons_management.constants';
import { SUPERADMIN_MIGRATION_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/constants/superadmin_system_ops_migrations.constants';
import { SUPERADMIN_BACKUPS_STATUS_CODES, SUPERADMIN_BACKUPS_TYPE_CODES } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/constants/superadmin_system_ops_backups.constants';
import { SUPERADMIN_JOBS_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/constants/superadmin_system_ops_jobs.constants';
import { buildMockFailure, buildMockSuccess } from '@/lib/mock_response';

function buildAffiliateConflict(message: string): ApiResponse<never> {
  const payload = {
    success: false as const,
    message,
    data: null,
    error: 'Conflict',
    errorCode: 'CONFLICT',
    statusCode: 409,
    requestId: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : 'mock-conflict-req',
  };
  return { ...payload, status: 409, ok: false, json: async () => payload, text: async () => JSON.stringify(payload) };
}

// Dashboard
import { MOCK_SUPERADMIN_DASHBOARD_DATA } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/mocks/fixtures/SuperadminDashboardOverviewMockFixtures';

// Gyms
import { MOCK_GYMS } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/mocks/SuperadminGymsDirectoryMockFixtures';
import { SUPERADMIN_GYMS_BUSINESS_CONTROLS_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/mocks/SuperadminGymsDirectoryV1MockFixtures';
import { SUPERADMIN_GYM_DETAIL_BUSINESS_OVERVIEW_MOCK_FIXTURES } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/mocks/SuperadminGymsDetailMockFixtures';

// Analytics
import { MOCK_SUPERADMIN_ANALYTICS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/mocks/fixtures/SuperadminAnalyticsDashboardMockFixtures';
import {
  MOCK_SUPERADMIN_ANALYTICS_REPORTS_REVENUE,
  MOCK_SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS,
  MOCK_SUPERADMIN_ANALYTICS_REPORTS_HEALTH,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/mocks/fixtures/SuperadminAnalyticsReportsCenterMockFixtures';

// Billing
import { MOCK_SUPERADMIN_BILLING_INVOICES } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/mocks/fixtures/SuperadminBillingInvoicesManagementMockFixtures';
import { SUPERADMIN_BILLING_INVOICES_RECOVERY_CENTER_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/mocks/fixtures/SuperadminBillingInvoicesManagementV1MockFixtures';
import { MOCK_SUPERADMIN_BILLING_COUPONS } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/mocks/fixtures/SuperadminBillingCouponsManagementMockFixtures';
import { INITIAL_PLANS } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/mocks/fixtures/SuperadminBillingPlansManagementMockFixtures';
import { SUPERADMIN_BILLING_PLANS_BUSINESS_CONTROLS_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/mocks/fixtures/SuperadminBillingPlansManagementV1MockFixtures';
import { MOCK_SUPERADMIN_BILLING_USAGE_METERS } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/mocks/fixtures/SuperadminBillingUsageMetersDashboardMockFixtures';

// Affiliates
import { MOCK_SUPERADMIN_AFFILIATES } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/mocks/fixtures/SuperadminAffiliatesManagementMockFixtures';
import { MOCK_SUPERADMIN_AFFILIATE_PAYOUT_HISTORY } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/mocks/fixtures/SuperadminAffiliatesPayoutHistoryTableMockFixtures';

// Team
import { SUPERADMIN_TEAM_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_team/team_management/mocks/fixtures/SuperadminTeamManagementMockFixtures';

// Communication
import { MOCK_SUPERADMIN_COMMUNICATION_BROADCASTS } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/mocks/fixtures/SuperadminCommunicationBroadcastsCampaignsMockFixtures';
import { MOCK_SUPERADMIN_COMMUNICATION_MESSAGING_MESSAGES, MOCK_SUPERADMIN_COMMUNICATION_MESSAGING_TENANTS } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/mocks/fixtures/SuperadminCommunicationMessagingCenterMockFixtures';
import { MOCK_SUPERADMIN_NOTIFICATIONS } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/mocks/fixtures/SuperadminCommunicationNotificationsMockFixtures';

// Audit & Compliance
import { SUPERADMIN_AUDIT_COMPLIANCE_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/mocks/fixtures/SuperadminAuditComplianceDashboardMockFixtures';
import { MOCK_SUPERADMIN_AUDIT_COMPLIANCE_GLOBAL_AUDIT } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/mocks/fixtures/SuperadminAuditComplianceGlobalAuditOverviewMockFixtures';

// Support Tickets
import { MOCK_TICKETS } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/mocks/fixtures/SuperadminSupportTicketsManagementMockData';

// System Ops
import { SUPERADMIN_SYSTEM_OPS_SUMMARY_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/mocks/SuperadminSystemOpsOverviewMockFixtures';
import { MOCK_INFRASTRUCTURE_NODES, MOCK_REDIS_TELEMETRY } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/mocks/SuperadminSystemOpsInfrastructureMockData';
import { SUPERADMIN_INFRASTRUCTURE_API_HEALTH_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/mocks/SuperadminSystemOpsInfrastructureV1MockFixtures';
import { MOCK_SUPERADMIN_INFRASTRUCTURE_UPTIME } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/mocks/SuperadminSystemOpsInfrastructureUptimeMockFixtures';
import { MOCK_SUPERADMIN_BACKUPS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/mocks/SuperadminSystemOpsBackupsMockFixtures';
import { SUPERADMIN_BACKUPS_HEALTH_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/mocks/SuperadminSystemOpsBackupsV1MockFixtures';
import { MOCK_BACKGROUND_JOBS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/mocks/SuperadminSystemOpsJobsMockData';
import { SUPERADMIN_JOBS_QUEUE_HEALTH_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/mocks/SuperadminSystemOpsJobsV1MockFixtures';
import { MOCK_MIGRATIONS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/mocks/SuperadminSystemOpsMigrationsMockData';

// Platform Configuration
import {
  SUPERADMIN_FEATURE_FLAGS,
  SUPERADMIN_RELEASE_NOTES,
  SUPERADMIN_FEATURE_TENANTS,
  SUPERADMIN_FEATURE_HISTORY,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/mocks/fixtures/SuperadminPlatformConfigurationFeaturesManagementMockFixtures';
import { SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/mocks/fixtures/SuperadminPlatformConfigurationIntegrationsManagementMockFixtures';
import { MOCK_PLATFORM_SETTINGS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/mocks/fixtures/SuperadminPlatformConfigurationSettingsGeneralMockData';
import { SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_GOVERNANCE_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/mocks/fixtures/SuperadminPlatformConfigurationSettingsGeneralV1MockFixtures';
import { mockWhiteLabelDomains } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/mocks/fixtures/SuperadminPlatformConfigurationWhiteLabelingSettingsMockFixtures';

// Account Profile & Security
import { MOCK_SUPERADMIN_ACCOUNT_PROFILE } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/mocks/fixtures/SuperadminAccountProfileOverviewMockFixtures';



// In-memory mutable states
let currentGyms = [...MOCK_GYMS];
const currentInvoices = [...MOCK_SUPERADMIN_BILLING_INVOICES];
let currentCoupons = [...MOCK_SUPERADMIN_BILLING_COUPONS];
let currentPlans = [...INITIAL_PLANS];
let currentAffiliates = [...MOCK_SUPERADMIN_AFFILIATES];
let currentTickets = [...MOCK_TICKETS];
let currentFeatureFlags = [...SUPERADMIN_FEATURE_FLAGS];
let currentReleaseNotes = [...SUPERADMIN_RELEASE_NOTES];
let currentSettings = [...MOCK_PLATFORM_SETTINGS];
let currentDomains = [...mockWhiteLabelDomains];
const currentProfile = { ...MOCK_SUPERADMIN_ACCOUNT_PROFILE };
const currentTeam = JSON.parse(JSON.stringify(SUPERADMIN_TEAM_MOCK_FIXTURE));
let currentBroadcasts = [...MOCK_SUPERADMIN_COMMUNICATION_BROADCASTS];
let currentMessages = [...MOCK_SUPERADMIN_COMMUNICATION_MESSAGING_MESSAGES];
let currentNotifications = MOCK_SUPERADMIN_NOTIFICATIONS.map((n) => ({ ...n }));
let currentBackups = [...MOCK_SUPERADMIN_BACKUPS];
let currentJobs = [...MOCK_BACKGROUND_JOBS];
const currentMigrations = [...MOCK_MIGRATIONS];
let currentBackupSchedule = { cronExpression: '0 2 * * *', retentionDays: 30, updatedAt: '2026-09-18T02:00:00Z' };

export function handleSuperadminMockApiRequest(
  urlPath: string,
  method: string,
  searchParams: URLSearchParams,
  options: RequestInit = {}
): ApiResponse<unknown> | null {
  // 1. DASHBOARD OVERVIEW
  if (urlPath === '/api/v1/superadmin/dashboard' || urlPath === '/api/v1/superadmin/dashboard/metrics') {
    const range = searchParams.get('range');
    const allowedRanges = new Set(['this_month', 'last_month', 'last_3_months', 'last_6_months', 'this_year', 'yearly', 'all_time', 'custom']);
    if (range && !allowedRanges.has(range)) {
      return buildMockFailure('Invalid dashboard range preset.', 400);
    }
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    if (range === 'custom' && startDate && endDate && startDate > endDate) {
      return buildMockFailure('startDate must not be after endDate.', 400);
    }
    const data = JSON.parse(JSON.stringify(MOCK_SUPERADMIN_DASHBOARD_DATA));

    if (range === 'last_month') {
      data.metrics.monthlyRecurringRevenue = 22500000;
      data.metrics.pendingRevenue = 1200000;
      data.metrics.totalEndUsers = 14200;
      data.metrics.activeGyms = 98;
      data.metrics.mrrDeltaPercent = 9.8;
      data.metrics.overdueInvoicesCount = 8;
      data.revenue = [
        { month: 'Dec', mrr: 14000000, currency: 'INR' },
        { month: 'Jan', mrr: 15000000, currency: 'INR' },
        { month: 'Feb', mrr: 16000000, currency: 'INR' },
        { month: 'Mar', mrr: 18000000, currency: 'INR' },
        { month: 'Apr', mrr: 21000000, currency: 'INR' },
        { month: 'May', mrr: 22500000, currency: 'INR' },
      ];
    } else if (range === 'last_3_months') {
      data.metrics.monthlyRecurringRevenue = 68000000;
      data.metrics.pendingRevenue = 3400000;
      data.metrics.totalEndUsers = 13500;
      data.metrics.activeGyms = 92;
      data.metrics.mrrDeltaPercent = 18.4;
      data.metrics.overdueInvoicesCount = 15;
    } else if (range === 'last_6_months') {
      data.metrics.monthlyRecurringRevenue = 132000000;
      data.metrics.pendingRevenue = 6500000;
      data.metrics.totalEndUsers = 12200;
      data.metrics.activeGyms = 84;
      data.metrics.mrrDeltaPercent = 26.5;
      data.metrics.overdueInvoicesCount = 22;
    } else if (range === 'this_year') {
      data.metrics.monthlyRecurringRevenue = 245000000;
      data.metrics.pendingRevenue = 11500000;
      data.metrics.totalEndUsers = 15400;
      data.metrics.activeGyms = 105;
      data.metrics.mrrDeltaPercent = 34.0;
      data.metrics.overdueInvoicesCount = 12;
    } else if (range === 'yearly') {
      data.metrics.monthlyRecurringRevenue = 280000000;
      data.metrics.pendingRevenue = 14000000;
      data.metrics.totalEndUsers = 15400;
      data.metrics.activeGyms = 105;
      data.metrics.mrrDeltaPercent = 42.0;
    } else if (range === 'custom') {
      data.metrics.monthlyRecurringRevenue = 18500000;
      data.metrics.pendingRevenue = 950000;
      data.metrics.totalEndUsers = 14800;
      data.metrics.activeGyms = 102;
      data.metrics.mrrDeltaPercent = 8.5;
      data.metrics.overdueInvoicesCount = 5;
    }

    return buildMockSuccess(data, 'Dashboard data retrieved successfully');
  }

  // 2. GYMS DIRECTORY & DETAIL
  if (urlPath === '/api/v1/superadmin/gyms') {
    if (method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Invalid JSON payload', 400);
      }
      const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : typeof body.gymName === 'string' ? body.gymName.trim() : '';
      if (!name) return buildMockFailure('Gym name is required.', 400);
      const newGym: (typeof currentGyms)[number] = {
        id: `t${Date.now()}`,
        name,
        ownerName: typeof body.ownerName === 'string' && body.ownerName.trim() ? body.ownerName.trim() : 'Owner',
        adminEmail: typeof body.adminEmail === 'string' && body.adminEmail.trim() ? body.adminEmail.trim() : 'admin@newgym.com',
        phone: typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : '9999999999',
        status: SUPERADMIN_GYM_STATUS_CODES.ACTIVE,
        plan: typeof body.plan === 'string' && body.plan.trim() ? body.plan.trim() : 'Starter',
        createdAt: new Date().toISOString().slice(0, 10),
        memberCount: 0,
        monthlyRevenue: 0,
        currency: 'INR',
        databaseName: 'gym_db',
        databaseVersion: 'v2.4.1',
        city: typeof body.city === 'string' && body.city.trim() ? body.city.trim() : 'Mumbai',
        state: typeof body.state === 'string' && body.state.trim() ? body.state.trim() : 'MH',
        staffCount: 1,
      };
      currentGyms.unshift(newGym);
      return buildMockSuccess(newGym, 'Gym created successfully');
    }

    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || searchParams.get('statusFilter') || '';
    const plan = searchParams.get('plan') || searchParams.get('planFilter') || '';
    let filtered = currentGyms;

    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(g => g.name.toLowerCase().includes(q) || g.ownerName.toLowerCase().includes(q) || g.adminEmail.toLowerCase().includes(q));
    }
    if (status && status !== 'ALL' && status !== 'All') {
      filtered = filtered.filter(g => g.status?.toUpperCase() === status.toUpperCase());
    }
    if (plan && plan !== 'ALL' && plan !== 'All') {
      filtered = filtered.filter(g => g.plan?.toUpperCase() === plan.toUpperCase());
    }

    const rawPage = Number(searchParams.get('page') || '1');
    const rawLimit = Number(searchParams.get('limit') || '10');
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, Math.floor(rawLimit)) : 10;
    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const paginated = filtered.slice((page - 1) * limit, page * limit);

    return buildMockSuccess(paginated, 'Gyms retrieved successfully', {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    });
  }

  // Ghost Login cookie handlers for Superadmin proxies
  if (urlPath === '/auth/set-cookie') {
    return buildMockSuccess(null, 'Ghost login cookie set');
  }
  if (urlPath === '/auth/exit-ghost-login') {
    return buildMockSuccess(null, 'Ghost login session cleared');
  }

  // 2.1 GYM SPECIAL ENDPOINTS (MUST BE BEFORE /api/v1/superadmin/gyms/)
  if (urlPath === '/api/v1/superadmin/gyms/stats') {
    const stats = {
      total: currentGyms.length,
      active: currentGyms.filter(g => g.status === 'ACTIVE').length,
      trial: currentGyms.filter(g => g.status === 'TRIAL').length,
      suspended: currentGyms.filter(g => g.status === 'SUSPENDED').length,
      cancelled: currentGyms.filter(g => g.status === 'CANCELLED' || g.status === 'EXPIRED').length,
    };
    return buildMockSuccess(stats, 'Gym stats retrieved successfully');
  }

  if (urlPath === '/api/v1/superadmin/gyms/export') {
    return buildMockSuccess({ downloadUrl: '/__mocks__/superadmin/gyms/export.csv' }, 'Export generated successfully');
  }
  if (urlPath === '/api/v1/superadmin/gyms/plans') {
    return buildMockSuccess(currentPlans, 'Gym subscription plans retrieved');
  }

  if (urlPath === '/api/v1/superadmin/gyms/provision' && method === 'POST') {
    let body: Record<string, unknown>;
    try {
      body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
    } catch {
      return buildMockFailure('Invalid JSON payload', 400);
    }
    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : typeof body.gymName === 'string' ? body.gymName.trim() : '';
    if (!name) return buildMockFailure('Gym name is required for provisioning.', 400);
    const newGym: (typeof currentGyms)[number] = {
      id: `t_${Date.now()}`,
      name,
      ownerName: typeof body.ownerName === 'string' && body.ownerName.trim() ? body.ownerName.trim() : 'Gym Owner',
      adminEmail: typeof body.adminEmail === 'string' && body.adminEmail.trim() ? body.adminEmail.trim() : 'owner@gym.com',
      phone: typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : '9876543210',
      status: SUPERADMIN_GYM_STATUS_CODES.ACTIVE,
      plan: typeof body.plan === 'string' && body.plan.trim() ? body.plan.trim() : 'Starter',
      createdAt: new Date().toISOString().slice(0, 10),
      memberCount: 0,
      monthlyRevenue: 0,
      currency: 'INR',
      databaseName: 'gym_db',
      databaseVersion: 'v1.2',
      city: typeof body.city === 'string' && body.city.trim() ? body.city.trim() : 'Mumbai',
      state: typeof body.state === 'string' && body.state.trim() ? body.state.trim() : 'MH',
      staffCount: 1,
    };
    currentGyms.unshift(newGym);
    return buildMockSuccess(newGym, 'Gym provisioned successfully');
  }

  if (urlPath === '/api/v1/superadmin/gyms/business-controls') {
    if (method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Invalid JSON payload', 400);
      }
      const action = body.action;
      const gymIds: string[] = Array.isArray(body.gymIds) ? body.gymIds.filter((x): x is string => typeof x === 'string') : [];
      const selected = new Set(gymIds);
      const updatedFixture = {
        ...SUPERADMIN_GYMS_BUSINESS_CONTROLS_MOCK_FIXTURE,
        rows: SUPERADMIN_GYMS_BUSINESS_CONTROLS_MOCK_FIXTURE.rows.map((row) => {
          if (!selected.has(row.id)) return row;
          if (action === 'Suspend selected') return { ...row, status: 'SUSPENDED', lastAction: 'Tenant suspended' };
          if (action === 'Extend trial') return { ...row, trialDays: row.trialDays + 7, lastAction: 'Trial extended by 7 days' };
          if (action === 'Move plan') return { ...row, plan: typeof body.targetPlan === 'string' ? body.targetPlan : row.plan, lastAction: `Plan moved to ${typeof body.targetPlan === 'string' ? body.targetPlan : row.plan}` };
          if (action === 'Send message') return { ...row, lastAction: 'Message queued' };
          return row;
        }),
      };
      return buildMockSuccess(updatedFixture, 'Bulk action applied successfully');
    }
    return buildMockSuccess(SUPERADMIN_GYMS_BUSINESS_CONTROLS_MOCK_FIXTURE, 'Tenant business-control data loaded');
  }

  const gymDetailMatch = urlPath.match(/^\/api\/v1\/superadmin\/gyms\/([^/?#]+)(?:\/([^/?#]+))?$/);
  if (gymDetailMatch?.[1]) {
    const gymId = decodeURIComponent(gymDetailMatch[1]);
    const action = gymDetailMatch[2];
    const gymIndex = currentGyms.findIndex(g => g.id === gymId);

    if (action === 'impersonate' || action === 'ghost-login') {
      if (gymIndex < 0) return buildMockFailure('Gym not found.', 404);
      return buildMockSuccess({ token: `ghost_token_${Date.now()}`, redirectUrl: '/frontend_admin/admin_dashboard/dashboard_overview' }, 'Impersonation session established');
    }

    if (action === 'status' || action === 'suspend') {
      if (gymIndex < 0) return buildMockFailure('Gym not found.', 404);
      const gym = currentGyms[gymIndex]!;
      currentGyms[gymIndex] = { ...gym, status: gym.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED' };
      return buildMockSuccess(currentGyms[gymIndex]!, 'Status updated');
    }

    if (action === 'email') {
      if (gymIndex < 0) return buildMockFailure('Gym not found.', 404);
      return buildMockSuccess({}, 'Owner notification email queued.');
    }

    if (method === 'DELETE') {
      if (gymIndex < 0) return buildMockFailure('Gym not found.', 404);
      currentGyms = currentGyms.filter(g => g.id !== gymId);
      return buildMockSuccess({}, 'Gym deleted successfully');
    }

    if (method === 'PATCH') {
      if (gymIndex < 0) return buildMockFailure('Gym not found.', 404);
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Invalid JSON payload', 400);
      }
      const existing = currentGyms[gymIndex]!;
      currentGyms[gymIndex] = {
        ...existing,
        ...(typeof body.name === 'string' ? { name: body.name.trim() } : {}),
        ...(typeof body.ownerName === 'string' ? { ownerName: body.ownerName.trim() } : {}),
        ...(typeof body.adminEmail === 'string' ? { adminEmail: body.adminEmail.trim() } : {}),
        ...(typeof body.phone === 'string' ? { phone: body.phone.trim() } : {}),
        ...(typeof body.plan === 'string' ? { plan: body.plan.trim() } : {}),
        ...(typeof body.city === 'string' ? { city: body.city.trim() } : {}),
        ...(typeof body.state === 'string' ? { state: body.state.trim() } : {}),
      };
      return buildMockSuccess(currentGyms[gymIndex]!, 'Gym updated successfully');
    }

    const detailFixture = SUPERADMIN_GYM_DETAIL_BUSINESS_OVERVIEW_MOCK_FIXTURES[gymId] || currentGyms[gymIndex];
    if (!detailFixture) return buildMockFailure('Gym not found.', 404);
    return buildMockSuccess(detailFixture, 'Gym detail retrieved');
  }

  if (urlPath === '/api/v1/superadmin/gym-detail/business-overview' || urlPath.startsWith('/api/v1/superadmin/gym-detail')) {
    const gymId = searchParams.get('gymId')?.trim() || '';
    if (!gymId) return buildMockFailure('gymId query parameter is required.', 400);
    const fixture = SUPERADMIN_GYM_DETAIL_BUSINESS_OVERVIEW_MOCK_FIXTURES[gymId];
    if (!fixture) return buildMockFailure('Gym details were not found.', 404);
    return buildMockSuccess(fixture, 'Gym data loaded.');
  }

  // 3. ANALYTICS & REPORTS
  if (urlPath === '/api/v1/superadmin/analytics') {
    const range = searchParams.get('timeRange') || searchParams.get('range');
    const data = JSON.parse(JSON.stringify(MOCK_SUPERADMIN_ANALYTICS));
    if (range === 'last_month') {
      data.metrics = {
        ...data.metrics,
        mrr: 13800000,
        arr: 165000000,
        cancellationRate: 2.8,
        activeTenants: 118,
        mrrDeltaPercent: 4.1,
      };
    } else if (range === 'last_3_months') {
      data.metrics = {
        ...data.metrics,
        mrr: 38500000,
        arr: 155000000,
        cancellationRate: 3.1,
        activeTenants: 112,
        mrrDeltaPercent: 8.4,
      };
    } else if (range === 'last_6_months') {
      data.metrics = {
        ...data.metrics,
        mrr: 75000000,
        arr: 150000000,
        cancellationRate: 3.4,
        activeTenants: 105,
        mrrDeltaPercent: 14.2,
      };
    } else if (range === 'this_year') {
      data.metrics = {
        ...data.metrics,
        mrr: 150000000,
        arr: 180000000,
        cancellationRate: 2.5,
        activeTenants: 125,
        mrrDeltaPercent: 22.0,
      };
    } else if (range === 'custom') {
      data.metrics = {
        ...data.metrics,
        mrr: 12500000,
        arr: 150000000,
        cancellationRate: 2.2,
        activeTenants: 120,
        mrrDeltaPercent: 3.8,
      };
    }
    return buildMockSuccess(data, 'Analytics data retrieved');
  }
  if (urlPath === '/api/v1/superadmin/reports/revenue') {
    return buildMockSuccess(MOCK_SUPERADMIN_ANALYTICS_REPORTS_REVENUE, 'Revenue data retrieved');
  }
  if (urlPath === '/api/v1/superadmin/reports/cancellations') {
    const search = searchParams.get('search')?.toLowerCase() || '';
    const plan = searchParams.get('plan') || '';
    let filtered = [...MOCK_SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS];
    if (search) filtered = filtered.filter(c => c.gymName.toLowerCase().includes(search));
    if (plan && plan !== 'ALL') filtered = filtered.filter(c => c.plan.toUpperCase() === plan.toUpperCase());
    return buildMockSuccess(filtered, 'Cancellations data retrieved');
  }
  if (urlPath === '/api/v1/superadmin/reports/health') {
    const search = searchParams.get('search')?.toLowerCase() || '';
    const plan = searchParams.get('plan') || '';
    let filtered = [...MOCK_SUPERADMIN_ANALYTICS_REPORTS_HEALTH];
    if (search) filtered = filtered.filter(h => h.gymName.toLowerCase().includes(search));
    if (plan && plan !== 'ALL') filtered = filtered.filter(h => h.plan.toUpperCase() === plan.toUpperCase());
    return buildMockSuccess(filtered, 'Health data retrieved');
  }
  if (
    urlPath === '/api/v1/superadmin/export-data' ||
    urlPath.endsWith('/export-data') ||
    urlPath.endsWith('/export')
  ) {
    return buildMockSuccess(null, 'Export started successfully');
  }
  if (urlPath.startsWith('/api/v1/superadmin/reports')) {
    return buildMockSuccess(MOCK_SUPERADMIN_ANALYTICS_REPORTS_REVENUE, 'Reports data retrieved');
  }

  // 4. SAAS BILLING
  if (urlPath.startsWith('/api/v1/superadmin/saas-billing/invoices')) {
    if (urlPath.endsWith('/tenants')) {
      const tenants = currentGyms.map((g) => ({ id: g.id, name: g.name }));
      return buildMockSuccess(tenants, 'Tenants retrieved successfully');
    }
    if (urlPath.endsWith('/recovery-center')) {
      return buildMockSuccess(SUPERADMIN_BILLING_INVOICES_RECOVERY_CENTER_MOCK_FIXTURE, 'Invoice recovery center retrieved');
    }
    if (urlPath.includes('/download')) {
      return buildMockSuccess({ downloadUrl: '/__mocks__/superadmin/invoices/sample.pdf' }, 'Download ready');
    }
    if (urlPath.includes('/resend')) {
      return buildMockSuccess(null, 'Invoice resent successfully');
    }
    if (urlPath.includes('/export')) {
      return buildMockSuccess({ downloadUrl: '/__mocks__/superadmin/invoices/export.csv' }, 'Export ready');
    }
    if (urlPath.endsWith('/manual-payment')) {
      try {
        const body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
        const amountMajor = Number(body.amount);
        if (typeof body.gymId !== 'string' || !body.gymId.trim() || !Number.isFinite(amountMajor) || amountMajor <= 0 || typeof body.planName !== 'string' || !body.planName.trim()) {
          return buildMockFailure('Invalid manual payment payload', 400);
        }
        const tenant = currentGyms.find(g => g.id === body.gymId);
        if (!tenant) {
          return buildMockFailure('Tenant not found', 404);
        }
        const currency = typeof body.currency === 'string' && /^[A-Z]{3}$/.test(body.currency.toUpperCase())
          ? body.currency.toUpperCase()
          : 'INR';
        const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
        const newInvoice: (typeof currentInvoices)[number] = {
          id: `inv_${Date.now()}`,
          tenantId: tenant.id,
          tenantName: tenant.name,
          amount: Math.round(amountMajor * 10 ** digits),
          currency,
          status: 'PAID' as const,
          issuedAt: new Date().toISOString(),
          dueDate: new Date().toISOString().slice(0, 10),
          paidAt: new Date().toISOString(),
          paymentMethod: typeof body.paymentMethod === 'string' ? body.paymentMethod : 'CASH / MANUAL',
          invoiceType: 'ONE_TIME' as const,
          planName: body.planName.trim(),
        };
        currentInvoices.unshift(newInvoice);
        return buildMockSuccess(newInvoice, 'Payment recorded successfully');
      } catch {
        return buildMockFailure('Invalid manual payment payload', 400);
      }
    }
    const search = searchParams.get('search')?.toLowerCase() || '';
    const status = searchParams.get('status') || '';
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';
    const rawPage = Number(searchParams.get('page'));
    const rawLimit = Number(searchParams.get('limit'));
    const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 10;
    const filtered = currentInvoices.filter((inv) => {
      const matchSearch = !search || inv.id.toLowerCase().includes(search) || inv.tenantName.toLowerCase().includes(search);
      const matchStatus = !status || status === 'ALL' || inv.status === status;
      const matchDate = (!startDate || inv.issuedAt.slice(0, 10) >= startDate) && (!endDate || inv.issuedAt.slice(0, 10) <= endDate);
      return matchSearch && matchStatus && matchDate;
    });
    const total = filtered.length;
    const totalPages = Math.ceil(total / limit);
    const paged = filtered.slice((page - 1) * limit, page * limit);
    return buildMockSuccess(paged, 'Invoices retrieved successfully', { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 });
  }
  if (urlPath.startsWith('/api/v1/superadmin/saas-billing/coupons')) {
    if (urlPath.includes('/redemptions')) {
      const redemptions = [
        { id: 'red-1', tenantName: 'Iron Peak Fitness', planName: 'Pro Tier', discountApplied: 50000, currency: 'INR', redeemedAt: '2026-09-15T12:00:00.000Z' },
        { id: 'red-2', tenantName: 'FitZone Studio', planName: 'Basic Tier', discountApplied: 25000, currency: 'INR', redeemedAt: '2026-08-20T10:30:00.000Z' },
        { id: 'red-3', tenantName: 'Muscle Factory', planName: 'Enterprise Tier', discountApplied: 100000, currency: 'INR', redeemedAt: '2026-08-01T09:15:00.000Z' },
      ];
      return buildMockSuccess(redemptions, 'Redemption history retrieved');
    }
    const matchCouponId = urlPath.match(/\/coupons\/([^/?#]+)/);
    if (matchCouponId?.[1]) {
      const couponId = decodeURIComponent(matchCouponId[1]);
      const couponIndex = currentCoupons.findIndex(c => c.id === couponId);
      const coupon = currentCoupons[couponIndex];
      if (!coupon) {
        return buildMockFailure('Coupon not found', 404);
      }
      if (method === 'PATCH' && urlPath.endsWith('/status')) {
        try {
          const body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
          if (body.status !== SUPERADMIN_COUPON_STATUS_CODES.ACTIVE && body.status !== SUPERADMIN_COUPON_STATUS_CODES.INACTIVE) {
            return buildMockFailure('Invalid coupon status', 400);
          }
          const updated = { ...coupon, status: body.status };
          currentCoupons[couponIndex] = updated;
          return buildMockSuccess(updated, 'Coupon status updated successfully');
        } catch {
          return buildMockFailure('Invalid coupon status payload', 400);
        }
      }
      if (method === 'POST' && urlPath.endsWith('/restore')) {
        if (!coupon.isDeleted) {
          return buildAffiliateConflict('Coupon is already active.');
        }
        const restored = { ...coupon, isDeleted: false };
        currentCoupons[couponIndex] = restored;
        return buildMockSuccess(restored, 'Coupon restored successfully');
      }
      if (method === 'PATCH') {
        try {
          const body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
          if (Object.keys(body).length === 0) {
            return buildMockFailure('At least one coupon field must be provided.', 400);
          }
          if (typeof body.maxUses === 'number' && body.maxUses < coupon.currentUses) {
            return buildAffiliateConflict('maxUses cannot be lower than current redemptions.');
          }
          const discountTypeUpdate: 'PERCENTAGE' | 'EXACT' | undefined =
            body.discountType === 'PERCENTAGE' || body.discountType === 'EXACT'
              ? body.discountType
              : undefined;
          const updated: (typeof currentCoupons)[number] = {
            ...coupon,
            ...(typeof body.code === 'string' ? { code: body.code.trim().toUpperCase() } : {}),
            ...(discountTypeUpdate ? { discountType: discountTypeUpdate } : {}),
            ...(typeof body.discountValue === 'number' ? { discountValue: body.discountValue } : {}),
            ...(typeof body.maxUses === 'number' ? { maxUses: body.maxUses } : {}),
            ...(typeof body.expiryDate === 'string' ? { expiryDate: body.expiryDate } : {}),
            ...(typeof body.currency === 'string' ? { currency: body.currency } : {}),
          };
          currentCoupons[couponIndex] = updated;
          return buildMockSuccess(updated, 'Coupon updated successfully');
        } catch {
          return buildMockFailure('Invalid coupon update payload', 400);
        }
      }
      if (method === 'DELETE') {
        currentCoupons[couponIndex] = { ...coupon, isDeleted: true };
        return buildMockSuccess(null, 'Coupon deleted successfully');
      }
      return buildMockSuccess(coupon, 'Coupon retrieved');
    }
    if (method === 'POST') {
      try {
        const body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
        if (
          (body.discountType !== 'PERCENTAGE' && body.discountType !== 'EXACT') ||
          typeof body.discountValue !== 'number' ||
          typeof body.maxUses !== 'number' ||
          typeof body.expiryDate !== 'string'
        ) {
          return buildMockFailure('Invalid coupon payload', 400);
        }
        const newCoupon: (typeof currentCoupons)[number] = {
          id: `cp_${Date.now()}`,
          code: typeof body.code === 'string' && body.code.trim() ? body.code.trim().toUpperCase() : `COUPON-${Date.now().toString().slice(-6)}`,
          discountType: body.discountType,
          discountValue: body.discountValue,
          maxUses: body.maxUses,
          currentUses: 0,
          status: SUPERADMIN_COUPON_STATUS_CODES.ACTIVE,
          expiryDate: body.expiryDate,
          isDeleted: false,
        };
        currentCoupons = [newCoupon, ...currentCoupons];
        return buildMockSuccess(newCoupon, 'Coupon created successfully');
      } catch {
        return buildMockFailure('Invalid coupon payload', 400);
      }
    }
    const search = searchParams.get('search')?.toLowerCase() || '';
    const status = searchParams.get('status') ?? searchParams.get('statusFilter') ?? '';
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';
    const rawPage = Number(searchParams.get('page'));
    const rawLimit = Number(searchParams.get('limit'));
    const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;
    const filtered = currentCoupons.filter((c) => {
      const matchDeleted = status === SUPERADMIN_COUPON_STATUS_CODES.DELETED ? c.isDeleted : !c.isDeleted;
      const matchSearch = !search || c.code.toLowerCase().includes(search) || c.id.toLowerCase().includes(search);
      const matchStatus = !status || status === 'ALL' || status === SUPERADMIN_COUPON_STATUS_CODES.DELETED || c.status === status;
      const matchDates = (!startDate || c.expiryDate >= startDate) && (!endDate || c.expiryDate <= endDate);
      return matchDeleted && matchSearch && matchStatus && matchDates;
    });
    const total = filtered.length;
    const totalPages = Math.ceil(total / limit);
    const paged = filtered.slice((page - 1) * limit, page * limit);
    return buildMockSuccess(paged, 'Coupons retrieved', { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 });
  }
  if (urlPath.startsWith('/api/v1/superadmin/saas-billing/plans')) {
    if (urlPath.endsWith('/business-controls')) {
      return buildMockSuccess(SUPERADMIN_BILLING_PLANS_BUSINESS_CONTROLS_MOCK_FIXTURE, 'Plans business controls retrieved');
    }
    if (method === 'POST') {
      try {
        const body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
        if (
          typeof body.name !== 'string' || !body.name.trim() ||
          typeof body.priceMonthly !== 'number' || body.priceMonthly < 0 ||
          typeof body.priceAnnual !== 'number' || body.priceAnnual < 0 ||
          typeof body.maxMembers !== 'number' || body.maxMembers < 1 ||
          typeof body.maxStaff !== 'number' || body.maxStaff < 1
        ) {
          return buildMockFailure('Invalid plan payload', 400);
        }
        const newPlan: (typeof currentPlans)[number] = {
          id: `plan-${Date.now()}`,
          name: body.name.trim(),
          priceMonthly: Math.trunc(body.priceMonthly),
          priceAnnual: Math.trunc(body.priceAnnual),
          maxMembers: Math.trunc(body.maxMembers),
          maxStaff: Math.trunc(body.maxStaff),
          dbLimitGb: typeof body.dbLimitGb === 'number' ? body.dbLimitGb : 10,
          binaryLimitGb: typeof body.binaryLimitGb === 'number' ? body.binaryLimitGb : 25,
          features: Array.isArray(body.features) && body.features.length > 0 ? body.features.map(String) : ['Core App'],
          activeTenants: 0,
          isPublic: Boolean(body.isPublic),
          trialDays: typeof body.trialDays === 'number' ? Math.trunc(body.trialDays) : 14,
          setupFee: typeof body.setupFee === 'number' ? Math.trunc(body.setupFee) : 0,
          currency: typeof body.currency === 'string' && /^[A-Z]{3}$/.test(body.currency.toUpperCase()) ? body.currency.toUpperCase() : 'INR',
          isArchived: false,
        };
        currentPlans = [newPlan, ...currentPlans];
        return buildMockSuccess(newPlan, 'Plan created successfully');
      } catch {
        return buildMockFailure('Invalid plan payload', 400);
      }
    }
    const matchPlanId = urlPath.match(/\/plans\/([^/?#]+)/);
    if (matchPlanId?.[1]) {
      const planId = decodeURIComponent(matchPlanId[1]);
      const planIndex = currentPlans.findIndex(p => p.id === planId);
      const plan = currentPlans[planIndex];
      if (!plan) {
        return buildMockFailure('Plan not found', 404);
      }
      if (method === 'PATCH' && urlPath.endsWith('/archive')) {
        const archived = { ...plan, isArchived: true };
        currentPlans[planIndex] = archived;
        return buildMockSuccess(archived, 'Plan archived successfully');
      }
      if (method === 'PATCH') {
        try {
          const body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
          if (Object.keys(body).length === 0) {
            return buildMockFailure('At least one plan field must be provided.', 400);
          }
          const updated: (typeof currentPlans)[number] = {
            ...plan,
            ...(typeof body.name === 'string' && body.name.trim() ? { name: body.name.trim() } : {}),
            ...(typeof body.priceMonthly === 'number' && body.priceMonthly >= 0 ? { priceMonthly: Math.trunc(body.priceMonthly) } : {}),
            ...(typeof body.priceAnnual === 'number' && body.priceAnnual >= 0 ? { priceAnnual: Math.trunc(body.priceAnnual) } : {}),
            ...(typeof body.setupFee === 'number' && body.setupFee >= 0 ? { setupFee: Math.trunc(body.setupFee) } : {}),
            ...(typeof body.maxMembers === 'number' && body.maxMembers >= 1 ? { maxMembers: Math.trunc(body.maxMembers) } : {}),
            ...(typeof body.maxStaff === 'number' && body.maxStaff >= 1 ? { maxStaff: Math.trunc(body.maxStaff) } : {}),
            ...(typeof body.dbLimitGb === 'number' && body.dbLimitGb >= 0 ? { dbLimitGb: body.dbLimitGb } : {}),
            ...(typeof body.binaryLimitGb === 'number' && body.binaryLimitGb >= 0 ? { binaryLimitGb: body.binaryLimitGb } : {}),
            ...(Array.isArray(body.features) && body.features.length > 0 ? { features: body.features.map(String) } : {}),
            ...(typeof body.isPublic === 'boolean' ? { isPublic: body.isPublic } : {}),
            ...(typeof body.trialDays === 'number' && body.trialDays >= 0 ? { trialDays: Math.trunc(body.trialDays) } : {}),
            ...(typeof body.currency === 'string' && /^[A-Z]{3}$/.test(body.currency.toUpperCase()) ? { currency: body.currency.toUpperCase() } : {}),
          };
          currentPlans[planIndex] = updated;
          return buildMockSuccess(updated, 'Plan updated successfully');
        } catch {
          return buildMockFailure('Invalid plan update payload', 400);
        }
      }
      if (method === 'DELETE') {
        if ((plan.activeTenants ?? 0) > 0) {
          return buildAffiliateConflict('Cannot delete a plan with active subscriptions. Archive it instead.');
        }
        currentPlans = currentPlans.filter(p => p.id !== planId);
        return buildMockSuccess(null, 'Plan deleted successfully');
      }
      return buildMockSuccess(plan, 'Plan retrieved');
    }
    const search = searchParams.get('search')?.toLowerCase() || '';
    const status = searchParams.get('status')?.toUpperCase() || '';
    const sortBy = searchParams.get('sortBy') || 'name';
    const order = searchParams.get('order') === 'desc' ? 'desc' : 'asc';
    const rawPage = Number(searchParams.get('page'));
    const rawLimit = Number(searchParams.get('limit'));
    const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 50;
    const filtered = currentPlans.filter((p) => {
      const matchSearch = !search || p.name.toLowerCase().includes(search) || p.id.toLowerCase().includes(search);
      const matchStatus = !status || status === 'ALL' || (status === 'ARCHIVED' ? p.isArchived : !p.isArchived);
      return matchSearch && matchStatus;
    });
    filtered.sort((a, b) => {
      const key = sortBy === 'priceMonthly' || sortBy === 'maxMembers' ? sortBy : 'name';
      const cmp = String(a[key] ?? '').localeCompare(String(b[key] ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      return order === 'asc' ? cmp : -cmp;
    });
    const total = filtered.length;
    const totalPages = Math.ceil(total / limit);
    const paged = filtered.slice((page - 1) * limit, page * limit);
    return buildMockSuccess(paged, 'Plans retrieved', { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 });
  }
  if (urlPath === '/api/v1/superadmin/usage-meters') {
    const rawPage = Number(searchParams.get('page'));
    const rawLimit = Number(searchParams.get('limit'));
    const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 200) : 50;
    const from = searchParams.get('from') || '';
    const to = searchParams.get('to') || '';
    const filtered = MOCK_SUPERADMIN_BILLING_USAGE_METERS.filter((m) => (!from || m.billingCycleEnd >= from) && (!to || m.billingCycleEnd <= to));
    const total = filtered.length;
    const totalPages = Math.ceil(total / limit);
    const paged = filtered.slice((page - 1) * limit, page * limit);
    return buildMockSuccess(paged, 'Usage meters retrieved', { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 });
  }

  // 5. AFFILIATES
  if (
    urlPath === '/api/v1/superadmin/affiliates/payout-history' ||
    urlPath.startsWith('/api/v1/superadmin/affiliates/payout-history/')
  ) {
    const search = searchParams.get('search')?.toLowerCase().trim() || '';
    const status = searchParams.get('status')?.toUpperCase().trim() || '';
    const rawPage = Number(searchParams.get('page'));
    const rawLimit = Number(searchParams.get('limit'));
    const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 10;
    const filtered = MOCK_SUPERADMIN_AFFILIATE_PAYOUT_HISTORY.filter((record) => {
      const matchSearch =
        !search ||
        record.affiliateName.toLowerCase().includes(search) ||
        record.affiliateId.toLowerCase().includes(search) ||
        record.referenceId.toLowerCase().includes(search);
      const matchStatus = !status || status === 'ALL' || record.status === status;
      return matchSearch && matchStatus;
    });
    const total = filtered.length;
    const totalPages = Math.ceil(total / limit);
    const paged = filtered.slice((page - 1) * limit, page * limit);
    return buildMockSuccess(paged, 'Affiliate payout history loaded', { total, page, limit, totalPages });
  }
  if (urlPath.startsWith('/api/v1/superadmin/affiliates') && !urlPath.includes('/payout-history')) {
    const matchAffiliateId = urlPath.match(/\/affiliates\/([^/?#]+)/);
    if (matchAffiliateId?.[1]) {
      const affiliateId = decodeURIComponent(matchAffiliateId[1]);
      const affiliateIndex = currentAffiliates.findIndex(a => a.id === affiliateId);
      const affiliate = currentAffiliates[affiliateIndex];
      if (!affiliate) {
        return buildMockFailure('Affiliate not found', 404);
      }
      if (method === 'PATCH' && urlPath.endsWith('/status')) {
        try {
          const body = options.body ? JSON.parse(options.body as string) : {};
          if (body.status !== 'ACTIVE' && body.status !== 'INACTIVE') {
            return buildMockFailure('Invalid status', 400);
          }
          const updated = { ...affiliate, status: body.status };
          currentAffiliates[affiliateIndex] = updated;
          return buildMockSuccess(updated, 'Affiliate status updated successfully');
        } catch {
          return buildMockFailure('Invalid status payload', 400);
        }
      }
      if (method === 'POST' && urlPath.endsWith('/pay')) {
        if (!Number.isFinite(affiliate.pendingPayout) || (affiliate.pendingPayout ?? 0) <= 0) {
          return buildAffiliateConflict('No pending commission is available to pay.');
        }
        const updated = { ...affiliate, pendingPayout: 0 };
        currentAffiliates[affiliateIndex] = updated;
        return buildMockSuccess(updated, 'Commission payout processed successfully');
      }
      if (method === 'PATCH') {
        try {
          const body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
          const updated = {
            ...affiliate,
            ...(typeof body.name === 'string' ? { name: body.name } : {}),
            ...(typeof body.email === 'string' ? { email: body.email } : {}),
            ...(typeof body.referralCode === 'string' ? { referralCode: body.referralCode } : {}),
            ...(typeof body.currency === 'string' ? { currency: body.currency } : {}),
            ...(typeof body.commissionRate === 'number' ? { commissionRate: body.commissionRate } : {}),
            ...(typeof body.payoutDetails === 'string' && body.payoutDetails.trim() && !body.payoutDetails.trim().startsWith('****')
              ? { bankDetails: body.payoutDetails.trim() }
              : {}),
          };
          currentAffiliates[affiliateIndex] = updated;
          return buildMockSuccess(updated, 'Affiliate updated successfully');
        } catch {
          return buildMockFailure('Invalid affiliate payload', 400);
        }
      }
      if (method === 'DELETE') {
        currentAffiliates = currentAffiliates.filter(a => a.id !== affiliateId);
        return buildMockSuccess(null, 'Affiliate deleted successfully');
      }
      return buildMockSuccess(affiliate, 'Affiliate retrieved');
    }
    if (method === 'POST') {
      try {
        const body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
        const newAffiliate: (typeof currentAffiliates)[number] = {
          id: `a_${Date.now()}`,
          name: typeof body.name === 'string' ? body.name : 'New Affiliate',
          email: typeof body.email === 'string' ? body.email : 'affiliate@domain.com',
          phone: typeof body.phone === 'string' ? body.phone : '',
          referralCode: typeof body.referralCode === 'string' ? body.referralCode : `REF${Date.now().toString().slice(-4)}`,
          totalReferred: 0,
          commissionEarned: 0,
          commissionRate: typeof body.commissionRate === 'number' ? body.commissionRate : 10,
          pendingPayout: 0,
          bankDetails: typeof body.payoutDetails === 'string' ? body.payoutDetails : undefined,
          currency: typeof body.currency === 'string' ? body.currency : 'INR',
          status: 'ACTIVE' as const,
          joinedAt: new Date().toISOString().slice(0, 10),
          referralCount: 0,
          conversionRate: 0,
        };
        currentAffiliates.unshift(newAffiliate);
        return buildMockSuccess(newAffiliate, 'Affiliate registered successfully');
      } catch {
        return buildMockFailure('Invalid affiliate payload', 400);
      }
    }
    const search = searchParams.get('search')?.toLowerCase() || '';
    const status = searchParams.get('status') || '';
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';
    const rawPage = Number(searchParams.get('page'));
    const rawLimit = Number(searchParams.get('limit'));
    const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 10;
    const filtered = currentAffiliates.filter((a) => {
      const matchSearch =
        !search ||
        a.name.toLowerCase().includes(search) ||
        a.email.toLowerCase().includes(search) ||
        a.referralCode.toLowerCase().includes(search);
      const matchStatus = !status || status === 'ALL' || a.status === status;
      const joined = a.joinedAt.slice(0, 10);
      const matchDates = (!startDate || joined >= startDate) && (!endDate || joined <= endDate);
      return matchSearch && matchStatus && matchDates;
    });
    const total = filtered.length;
    const totalPages = Math.ceil(total / limit);
    const paged = filtered.slice((page - 1) * limit, page * limit);
    return buildMockSuccess(paged, 'Affiliates retrieved', { total, page, limit, totalPages });
  }

  // 6. TEAM MANAGEMENT
  if (/^\/api\/v1\/superadmin\/team\/?$/.test(urlPath) && method === 'GET') {
    return buildMockSuccess(currentTeam, 'Team data retrieved');
  }
  if (/^\/api\/v1\/superadmin\/team\/alerts\/?$/.test(urlPath) && method === 'PATCH') {
    let parsed: unknown;
    try {
      parsed = options.body ? JSON.parse(options.body as string) : {};
    } catch {
      return buildMockFailure('Invalid JSON payload.', 400);
    }
    const rawPrefs = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as { preferences?: unknown }).preferences
      : undefined;
    if (!Array.isArray(rawPrefs) || rawPrefs.length === 0) {
      return buildMockFailure('preferences array is required.', 400);
    }
    const updates = new Map<string, boolean>();
    const knownNames = new Set((currentTeam.alerts as Array<{ name: string }>).map((a) => a.name));
    for (const item of rawPrefs) {
      if (!item || typeof item !== 'object' || typeof (item as { name?: unknown }).name !== 'string' || typeof (item as { enabled?: unknown }).enabled !== 'boolean') {
        return buildMockFailure('Invalid alert preference entry.', 400);
      }
      const name = (item as { name: string }).name.trim();
      if (!name || updates.has(name)) {
        return buildMockFailure('Duplicate or empty alert preference name.', 400);
      }
      if (!knownNames.has(name)) {
        return buildMockFailure('Unknown alert preference.', 404);
      }
      updates.set(name, (item as { enabled: boolean }).enabled);
    }
    currentTeam.alerts = (currentTeam.alerts as Array<{ name: string; enabled: boolean }>).map((alert) =>
      updates.has(alert.name) ? { ...alert, enabled: updates.get(alert.name)! } : alert,
    );
    return buildMockSuccess(null, 'Alert preferences updated');
  }

  // 7. COMMUNICATION
  if (urlPath.startsWith('/api/v1/superadmin/broadcasts')) {
    const activeGyms = currentGyms.filter(g => g.status === 'ACTIVE');
    if (urlPath === '/api/v1/superadmin/broadcasts/tenants') {
      const piiFreeTenants = activeGyms.map(({ id, name, plan }) => ({ id, name, plan }));
      return buildMockSuccess(piiFreeTenants, 'Broadcast tenants retrieved');
    }
    if (urlPath === '/api/v1/superadmin/broadcasts/recipient-count') {
      return buildMockSuccess({ count: activeGyms.length }, 'Recipient count retrieved');
    }
    const deliveryMatch = urlPath.match(/^\/api\/v1\/superadmin\/broadcasts\/([^/?#]+)\/deliveries\/([^/?#]+)$/);
    if (deliveryMatch?.[1] && deliveryMatch[2] && method === 'POST') {
      const broadcastId = decodeURIComponent(deliveryMatch[1]);
      const recipientId = decodeURIComponent(deliveryMatch[2]);
      const broadcast = currentBroadcasts.find(b => b.id === broadcastId);
      if (!broadcast) return buildMockFailure('Broadcast not found', 404);
      if (broadcast.targetGymIds.length > 0 && !broadcast.targetGymIds.includes(recipientId)) {
        return buildMockFailure('Recipient is not part of this broadcast audience.', 400);
      }
      return buildMockSuccess({
        broadcast,
        recipientId,
        deliveryStatus: 'PENDING' as const,
        deliveredAt: null,
      }, 'Broadcast delivery queued for processing.');
    }
    const matchBcId = urlPath.match(/^\/api\/v1\/superadmin\/broadcasts\/([^/?#]+)$/);
    if (matchBcId?.[1]) {
      const bcId = decodeURIComponent(matchBcId[1]);
      const bcIndex = currentBroadcasts.findIndex(b => b.id === bcId);
      if (method === 'PATCH') {
        if (bcIndex < 0) return buildMockFailure('Broadcast not found', 404);
        let body: Record<string, unknown>;
        try {
          body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
        } catch {
          return buildMockFailure('Invalid JSON payload', 400);
        }
        const existing = currentBroadcasts[bcIndex]!;
        const nextStatus = typeof body.status === 'string' && ['DRAFT', 'SCHEDULED', 'SENT'].includes(body.status)
          ? (body.status as (typeof existing)['status'])
          : existing.status;
        const nextAudience = typeof body.audience === 'string' && ['ALL_TENANTS', 'PRO_ONLY', 'SUSPENDED_ONLY'].includes(body.audience)
          ? (body.audience as (typeof existing)['audience'])
          : existing.audience;
        const nextTargetGymIds = Array.isArray(body.targetGymIds)
          ? body.targetGymIds.filter((item): item is string => typeof item === 'string')
          : existing.targetGymIds;
        const updated: (typeof currentBroadcasts)[number] = {
          ...existing,
          ...(typeof body.title === 'string' ? { title: body.title.trim() } : {}),
          ...(typeof body.content === 'string' ? { content: body.content.trim() } : {}),
          status: nextStatus,
          audience: nextAudience,
          targetGymIds: nextTargetGymIds,
          ...(body.scheduledDate !== undefined
            ? { scheduledDate: typeof body.scheduledDate === 'string' ? body.scheduledDate : null }
            : {}),
          sentDate: nextStatus === 'SENT' && !existing.sentDate ? new Date().toISOString() : existing.sentDate,
          totalRecipients: nextTargetGymIds.length > 0 ? nextTargetGymIds.length : activeGyms.length,
        };
        currentBroadcasts[bcIndex] = updated;
        return buildMockSuccess(updated, 'Broadcast updated.');
      }
      if (method === 'DELETE') {
        if (bcIndex < 0) return buildMockFailure('Broadcast not found', 404);
        currentBroadcasts = currentBroadcasts.filter(b => b.id !== bcId);
        return buildMockSuccess({}, 'Broadcast deleted.');
      }
    }
    if (method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Invalid JSON payload', 400);
      }
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const content = typeof body.content === 'string' ? body.content.trim() : '';
      if (title.length < 3 || content.length < 5) {
        return buildMockFailure('Title and content are required.', 400);
      }
      const status = typeof body.status === 'string' && ['DRAFT', 'SCHEDULED', 'SENT'].includes(body.status)
        ? (body.status as (typeof currentBroadcasts)[number]['status'])
        : 'DRAFT';
      const targetGymIds = Array.isArray(body.targetGymIds)
        ? body.targetGymIds.filter((item): item is string => typeof item === 'string')
        : [];
      const audience = typeof body.audience === 'string' && ['ALL_TENANTS', 'PRO_ONLY', 'SUSPENDED_ONLY'].includes(body.audience)
        ? (body.audience as (typeof currentBroadcasts)[number]['audience'])
        : 'ALL_TENANTS';
      const newBc: (typeof currentBroadcasts)[number] = {
        id: `bc_${Date.now()}`,
        title,
        content,
        status,
        targetGymIds,
        scheduledDate: typeof body.scheduledDate === 'string' ? body.scheduledDate : null,
        sentDate: status === 'SENT' ? new Date().toISOString() : null,
        totalRecipients: targetGymIds.length > 0 ? targetGymIds.length : activeGyms.length,
        deliveredCount: 0,
        failedCount: 0,
        audience,
      };
      currentBroadcasts.unshift(newBc);
      return buildMockSuccess(newBc, 'Broadcast created.');
    }
    const rawPage = Number(searchParams.get('page') || '1');
    const rawLimit = Number(searchParams.get('limit') || '10');
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, Math.floor(rawLimit)) : 10;
    const search = (searchParams.get('search') || '').trim().toLowerCase();
    const statusFilter = (searchParams.get('status') || 'ALL').trim().toUpperCase();
    let filtered = [...currentBroadcasts];
    if (search) {
      filtered = filtered.filter(b => b.title.toLowerCase().includes(search) || b.content.toLowerCase().includes(search));
    }
    if (statusFilter === 'FAILED') {
      filtered = filtered.filter(b => (b.failedCount ?? 0) > 0);
    } else if (statusFilter !== 'ALL') {
      filtered = filtered.filter(b => b.status === statusFilter);
    }
    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const data = filtered.slice((page - 1) * limit, page * limit);
    return buildMockSuccess(data, 'Broadcasts loaded.', {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    });
  }
  if (urlPath === '/api/v1/superadmin/messaging/tenants') {
    return buildMockSuccess(MOCK_SUPERADMIN_COMMUNICATION_MESSAGING_TENANTS, 'Messaging tenants loaded.');
  }
  if (urlPath === '/api/v1/superadmin/messaging/messages' || urlPath === '/api/v1/superadmin/messaging') {
    if (method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Invalid JSON payload', 400);
      }
      const tenantId = typeof body.tenantId === 'string' ? body.tenantId.trim() : '';
      const tenantName = typeof body.tenantName === 'string' ? body.tenantName.trim() : '';
      const channel = typeof body.channel === 'string' ? body.channel.trim().toUpperCase() : '';
      const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
      const msgBody = typeof body.body === 'string' ? body.body.trim() : '';
      if (!tenantId || !tenantName || !['EMAIL', 'SMS', 'WHATSAPP', 'IN_APP'].includes(channel) || !subject || subject.length > 200 || !msgBody || msgBody.length > 5000) {
        return buildMockFailure('Invalid message payload.', 400);
      }
      const tenant = MOCK_SUPERADMIN_COMMUNICATION_MESSAGING_TENANTS.find(t => t.id === tenantId);
      if (!tenant) {
        return buildMockFailure('Target tenant gym not found.', 404);
      }
      const newMessage: (typeof currentMessages)[number] = {
        id: `m_${Date.now()}`,
        tenantId: tenant.id,
        tenantName: tenant.name,
        channel: channel as (typeof currentMessages)[number]['channel'],
        subject,
        body: msgBody,
        status: 'QUEUED',
        sentAt: null,
        scheduledAt: null,
        createdAt: new Date().toISOString(),
      };
      currentMessages = [newMessage, ...currentMessages];
      return buildMockSuccess(newMessage, 'Message queued for delivery.');
    }
    const rawPage = Number(searchParams.get('page') || '1');
    const rawLimit = Number(searchParams.get('limit') || '10');
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, Math.floor(rawLimit)) : 10;
    const search = (searchParams.get('search') || '').trim().toLowerCase();
    const channel = (searchParams.get('channel') || '').trim().toUpperCase();
    const startRaw = searchParams.get('startDate');
    const endRaw = searchParams.get('endDate');
    const startTime = startRaw && !Number.isNaN(new Date(startRaw).getTime()) ? new Date(startRaw).getTime() : null;
    const endDate = endRaw && !Number.isNaN(new Date(endRaw).getTime()) ? new Date(endRaw) : null;
    if (endDate) endDate.setHours(23, 59, 59, 999);
    const endTime = endDate ? endDate.getTime() : null;
    const filtered = currentMessages.filter(m => {
      const hay = `${m.tenantName} ${m.subject} ${m.body}`.toLowerCase();
      const matchesSearch = !search || hay.includes(search);
      const matchesChannel = !channel || channel === 'ALL' || m.channel === channel;
      const effective = new Date(m.sentAt ?? m.scheduledAt ?? m.createdAt).getTime();
      const matchesStart = startTime === null || effective >= startTime;
      const matchesEnd = endTime === null || effective <= endTime;
      return matchesSearch && matchesChannel && matchesStart && matchesEnd;
    });
    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const data = filtered.slice((page - 1) * limit, page * limit);
    return buildMockSuccess(data, 'Messages loaded.', {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    });
  }
  if (urlPath.startsWith('/api/v1/superadmin/messaging/whatsapp')) {
    return buildMockSuccess([], 'WhatsApp messages retrieved');
  }
  if (urlPath.startsWith('/api/v1/superadmin/messaging/notifications')) {
    if (urlPath === '/api/v1/superadmin/messaging/notifications/read-all' && method === 'PATCH') {
      currentNotifications = currentNotifications.map((n) => ({ ...n, read: true }));
      return buildMockSuccess(currentNotifications, 'Notifications marked as read.');
    }
    const matchId = urlPath.match(/^\/api\/v1\/superadmin\/messaging\/notifications\/([^/?#]+)\/read$/);
    if (matchId?.[1] && method === 'PATCH') {
      const nId = decodeURIComponent(matchId[1]);
      const idx = currentNotifications.findIndex((n) => n.id === nId);
      if (idx < 0) return buildMockFailure('Notification not found.', 404);
      currentNotifications[idx] = { ...currentNotifications[idx]!, read: true };
      return buildMockSuccess(currentNotifications[idx]!, 'Notification marked as read.');
    }
    const rawPage = Number(searchParams.get('page') || '1');
    const rawLimit = Number(searchParams.get('limit') || '50');
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, Math.floor(rawLimit)) : 50;
    const typeFilter = (searchParams.get('type') || '').trim().toUpperCase();
    const unreadOnly = searchParams.get('unreadOnly');
    const filtered = currentNotifications.filter((n) => {
      const matchesType = !typeFilter || n.type === typeFilter;
      const matchesUnread = unreadOnly !== 'true' && unreadOnly !== '1' ? true : !n.read;
      return matchesType && matchesUnread;
    });
    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const data = filtered.slice((page - 1) * limit, page * limit);
    return buildMockSuccess(data, 'Notifications loaded.', {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    });
  }

  // 8. AUDIT & COMPLIANCE
  if (urlPath === '/api/v1/superadmin/compliance') {
    return buildMockSuccess(SUPERADMIN_AUDIT_COMPLIANCE_MOCK_FIXTURE, 'Compliance summary retrieved');
  }
  if (urlPath.startsWith('/api/v1/superadmin/audit-logs')) {
    const search = searchParams.get('search')?.toLowerCase() || '';
    const severity = searchParams.get('severity') || '';
    const actorType = searchParams.get('actorType') || '';
    const requestedPage = Math.max(Number(searchParams.get('page')) || 1, 1);
    const limit = Math.min(Math.max(Number(searchParams.get('limit')) || 20, 1), 100);

    const rows = MOCK_SUPERADMIN_AUDIT_COMPLIANCE_GLOBAL_AUDIT.filter((log) => {
      const values = [log.action, log.actor, log.resource, log.details, log.tenantName || ''];
      return (
        (!search || values.some((val) => val.toLowerCase().includes(search))) &&
        (!severity || severity === 'ALL' || log.severity === severity) &&
        (!actorType || actorType === 'ALL' || log.actorType === actorType)
      );
    });

    const total = rows.length;
    const totalPages = Math.max(Math.ceil(total / limit), 1);
    const page = Math.min(requestedPage, totalPages);
    const paginated = rows.slice((page - 1) * limit, page * limit);
    const meta = { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 };

    return buildMockSuccess(paginated, 'Audit logs retrieved', meta);
  }

  // 9. SUPPORT TICKETS
  if (/^\/api\/v1\/superadmin\/tickets\/([^/?#]+)\/(reply|close|assign)\/?$/.test(urlPath) && method === 'POST') {
    const matchAction = urlPath.match(/^\/api\/v1\/superadmin\/tickets\/([^/?#]+)\/(reply|close|assign)\/?$/);
    const ticketId = decodeURIComponent(matchAction![1]!);
    const action = matchAction![2]!;
    const index = currentTickets.findIndex((t) => t.id === ticketId);
    if (index < 0) return buildMockFailure('Ticket not found.', 404);
    const ticket = currentTickets[index]!;
    const now = new Date().toISOString();
    if (action === 'close') {
      const updated: (typeof currentTickets)[number] = { ...ticket, status: 'CLOSED', lastUpdated: now };
      currentTickets = currentTickets.map((t, i) => (i === index ? updated : t));
      return buildMockSuccess(updated, 'Ticket closed successfully');
    }
    let body: Record<string, unknown>;
    try {
      const parsed: unknown = options.body ? JSON.parse(options.body as string) : {};
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return buildMockFailure('Invalid JSON payload.', 400);
    }
    if (action === 'reply') {
      const replyText = String(body.replyText ?? body.message ?? body.content ?? '').trim();
      if (!replyText) return buildMockFailure('Reply text is required.', 400);
      const msg = {
        id: `msg_${Date.now()}`,
        senderId: 'superadmin_1',
        senderName: 'SuperAdmin Support',
        senderRole: 'SUPERADMIN' as const,
        content: replyText,
        createdAt: now,
      };
      const updated: (typeof currentTickets)[number] = {
        ...ticket,
        messages: [...(ticket.messages ?? []), msg],
        status: ticket.status === 'CLOSED' ? 'CLOSED' : 'IN_PROGRESS',
        firstResponseAt: ticket.firstResponseAt ?? now,
        lastUpdated: now,
      };
      currentTickets = currentTickets.map((t, i) => (i === index ? updated : t));
      return buildMockSuccess(updated, 'Reply submitted successfully');
    }
    const assignee = typeof body.assignee === 'string' ? body.assignee.trim() : '';
    if (!assignee) return buildMockFailure('Assignee is required.', 400);
    const updated: (typeof currentTickets)[number] = {
      ...ticket,
      assignedTo: assignee,
      status: 'IN_PROGRESS',
      lastUpdated: now,
    };
    currentTickets = currentTickets.map((t, i) => (i === index ? updated : t));
    return buildMockSuccess(updated, 'Ticket assigned successfully');
  }
  if (/^\/api\/v1\/superadmin\/tickets\/([^/?#]+)\/?$/.test(urlPath)) {
    const matchId = urlPath.match(/^\/api\/v1\/superadmin\/tickets\/([^/?#]+)\/?$/);
    const ticketId = decodeURIComponent(matchId![1]!);
    const index = currentTickets.findIndex((t) => t.id === ticketId);
    if (index < 0) return buildMockFailure('Ticket not found.', 404);
    const ticket = currentTickets[index]!;
    if (method === 'PATCH') {
      let body: Record<string, unknown>;
      try {
        const parsed: unknown = options.body ? JSON.parse(options.body as string) : {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return buildMockFailure('Invalid JSON payload.', 400);
        }
        body = parsed as Record<string, unknown>;
      } catch {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      const allowedStatuses = new Set(['OPEN', 'IN_PROGRESS', 'WAITING', 'RESOLVED', 'CLOSED']);
      const allowedPriorities = new Set(['LOW', 'NORMAL', 'MEDIUM', 'HIGH', 'URGENT', 'CRITICAL']);
      if (body.status !== undefined && (typeof body.status !== 'string' || !allowedStatuses.has(body.status))) {
        return buildMockFailure('Invalid ticket status.', 400);
      }
      if (body.priority !== undefined && (typeof body.priority !== 'string' || !allowedPriorities.has(body.priority))) {
        return buildMockFailure('Invalid ticket priority.', 400);
      }
      const updated: (typeof currentTickets)[number] = {
        ...ticket,
        ...(typeof body.status === 'string' ? { status: body.status as (typeof currentTickets)[number]['status'] } : {}),
        ...(typeof body.priority === 'string' ? { priority: body.priority as (typeof currentTickets)[number]['priority'] } : {}),
        ...(body.assignedTo !== undefined ? { assignedTo: body.assignedTo === null ? undefined : String(body.assignedTo) } : {}),
        lastUpdated: new Date().toISOString(),
      };
      currentTickets = currentTickets.map((t, i) => (i === index ? updated : t));
      return buildMockSuccess(updated, 'Ticket updated successfully');
    }
    if (method === 'GET') {
      return buildMockSuccess(ticket, 'Ticket details retrieved');
    }
    return buildMockFailure('Ticket endpoint not found.', 404);
  }
  if (/^\/api\/v1\/superadmin\/tickets\/?$/.test(urlPath) && method === 'GET') {
    const rawPage = Number(searchParams.get('page'));
    const rawLimit = Number(searchParams.get('limit'));
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, Math.floor(rawLimit)) : 10;
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const priority = searchParams.get('priority') ?? '';
    const status = searchParams.get('status') ?? '';
    const filtered = currentTickets.filter((t) => {
      const matchSearch =
        !search ||
        t.subject.toLowerCase().includes(search) ||
        (t.tenantName ? t.tenantName.toLowerCase().includes(search) : false) ||
        t.id.toLowerCase().includes(search);
      const matchPriority = !priority || priority === 'ALL' || t.priority === priority;
      const matchStatus = !status || status === 'ALL' || t.status === status;
      return matchSearch && matchPriority && matchStatus;
    });
    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const paginated = filtered.slice((page - 1) * limit, page * limit);
    return buildMockSuccess(paginated, 'Tickets retrieved', {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1 && totalPages > 0,
    });
  }
  if (urlPath.startsWith('/api/v1/superadmin/tickets/')) {
    return buildMockFailure('Ticket endpoint not found.', 404);
  }

  // 10. SYSTEM OPS
  if (/^\/api\/v1\/superadmin\/system-ops\/summary\/?$/.test(urlPath) && method === 'GET') {
    return buildMockSuccess(SUPERADMIN_SYSTEM_OPS_SUMMARY_MOCK_FIXTURE, 'System ops summary retrieved');
  }

  // 10.1 Infrastructure & Cache
  if (/^\/api\/v1\/superadmin\/system-ops\/infrastructure\/api-health\/?$/.test(urlPath) && method === 'GET') {
    return buildMockSuccess(SUPERADMIN_INFRASTRUCTURE_API_HEALTH_MOCK_FIXTURE, 'Infrastructure API health loaded');
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/infrastructure\/uptime-history\/?$/.test(urlPath) && method === 'GET') {
    return buildMockSuccess(MOCK_SUPERADMIN_INFRASTRUCTURE_UPTIME, 'Historical uptime loaded');
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/infrastructure\/redis\/flush-global\/?$/.test(urlPath) && method === 'POST') {
    return buildMockSuccess(null, 'Global cache flushed');
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/infrastructure\/redis\/flush-tenant\/?$/.test(urlPath) && method === 'POST') {
    let body: Record<string, unknown>;
    try {
      const parsed: unknown = options.body ? JSON.parse(options.body as string) : {};
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return buildMockFailure('Invalid JSON payload.', 400);
    }
    const tenantIds = Array.isArray(body.tenantIds)
      ? body.tenantIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
      : [];
    if (tenantIds.length === 0) {
      return buildMockFailure('Choose at least one tenant.', 400);
    }
    return buildMockSuccess(null, 'Tenant cache flushed');
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/infrastructure\/redis\/?$/.test(urlPath) && method === 'GET') {
    return buildMockSuccess(MOCK_REDIS_TELEMETRY, 'Redis telemetry retrieved');
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/infrastructure\/?$/.test(urlPath) && method === 'GET') {
    const statusFilter = (searchParams.get('statusFilter') ?? 'ALL').trim();
    if (!['ALL', 'HEALTHY', 'DEGRADED', 'DOWN'].includes(statusFilter)) {
      return buildMockFailure('Invalid statusFilter.', 400);
    }
    const filtered = statusFilter === 'ALL'
      ? MOCK_INFRASTRUCTURE_NODES
      : MOCK_INFRASTRUCTURE_NODES.filter(n => n.status === statusFilter);
    return buildMockSuccess(filtered, 'Infrastructure telemetry retrieved');
  }

  // 10.2 Backups
  if (/^\/api\/v1\/superadmin\/system-ops\/backups\/schedule\/?$/.test(urlPath)) {
    if (method === 'PATCH') {
      let body: Record<string, unknown>;
      try {
        const parsed: unknown = options.body ? JSON.parse(options.body as string) : {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return buildMockFailure('Invalid JSON payload.', 400);
        }
        body = parsed as Record<string, unknown>;
      } catch {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      const cron = typeof body.cronExpression === 'string' ? body.cronExpression.trim() : '';
      const retention = Number(body.retentionDays);
      if (!cron || !Number.isFinite(retention) || retention < 1) {
        return buildMockFailure('Valid cronExpression and retentionDays >= 1 are required.', 400);
      }
      currentBackupSchedule = {
        cronExpression: cron,
        retentionDays: Math.floor(retention),
        updatedAt: new Date().toISOString(),
      };
      return buildMockSuccess(currentBackupSchedule, 'Backup schedule updated');
    }
    if (method === 'GET') {
      return buildMockSuccess(currentBackupSchedule, 'Backup schedule loaded');
    }
    return buildMockFailure('Backup schedule endpoint not found.', 404);
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/backups\/trigger\/?$/.test(urlPath) && method === 'POST') {
    const timestamp = new Date().toISOString();
    const sizeBytes = 154382000;
    const newBackup = {
      id: `bk_${Date.now()}`,
      tenantName: 'All tenants',
      timestamp,
      sizeMB: sizeBytes / 1_000_000,
      createdAt: timestamp,
      sizeBytes,
      databaseName: 'all_tenants_prod',
      status: SUPERADMIN_BACKUPS_STATUS_CODES.IN_PROGRESS,
      triggerType: SUPERADMIN_BACKUPS_TYPE_CODES.MANUAL,
    };
    currentBackups = [newBackup, ...currentBackups];
    return { ...buildMockSuccess(null, 'Backup snapshot queued'), status: 202 };
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/backups\/([^/?#]+)\/download\/?$/.test(urlPath) && method === 'GET') {
    const matchId = urlPath.match(/^\/api\/v1\/superadmin\/system-ops\/backups\/([^/?#]+)\/download\/?$/);
    const backupId = decodeURIComponent(matchId![1]!);
    if (!currentBackups.some((b) => b.id === backupId)) {
      return buildMockFailure('Backup snapshot not found.', 404);
    }
    return buildMockSuccess({ downloadUrl: `/mock-backups/${encodeURIComponent(backupId)}.sql.gz` }, 'Download URL generated');
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/backups\/([^/?#]+)\/restore\/?$/.test(urlPath) && method === 'POST') {
    const matchId = urlPath.match(/^\/api\/v1\/superadmin\/system-ops\/backups\/([^/?#]+)\/restore\/?$/);
    const backupId = decodeURIComponent(matchId![1]!);
    const index = currentBackups.findIndex((b) => b.id === backupId);
    if (index < 0) return buildMockFailure('Backup snapshot not found.', 404);
    currentBackups = currentBackups.map((b, i) =>
      i === index ? { ...b, status: SUPERADMIN_BACKUPS_STATUS_CODES.IN_PROGRESS, timestamp: new Date().toISOString() } : b,
    );
    return { ...buildMockSuccess(null, 'Restore queued'), status: 202 };
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/backups\/health\/?$/.test(urlPath) && method === 'GET') {
    return buildMockSuccess(SUPERADMIN_BACKUPS_HEALTH_MOCK_FIXTURE, 'Backups health retrieved');
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/backups\/?$/.test(urlPath) && method === 'GET') {
    const rawPage = Number(searchParams.get('page'));
    const rawLimit = Number(searchParams.get('limit'));
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, Math.floor(rawLimit)) : 20;
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const status = searchParams.get('status') ?? '';
    const type = searchParams.get('type') ?? '';
    if (type && type !== 'ALL') {
      return buildMockFailure('Backup type filtering is unavailable until the canonical type contract is supplied.', 400);
    }
    const filtered = currentBackups.filter((b) => {
      const matchSearch = !search || `${b.tenantName} ${b.databaseName} ${b.id}`.toLowerCase().includes(search);
      const matchStatus = !status || status === 'ALL' || b.status === status;
      return matchSearch && matchStatus;
    });
    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const paginated = filtered.slice((page - 1) * limit, page * limit);
    return buildMockSuccess(paginated, 'Backups retrieved', {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1 && totalPages > 0,
    });
  }
  if (urlPath.startsWith('/api/v1/superadmin/system-ops/backups/')) {
    return buildMockFailure('Backups endpoint not found.', 404);
  }

  // 10.3 Background Jobs
  if (/^\/api\/v1\/superadmin\/system-ops\/jobs\/queue-health\/?$/.test(urlPath) && method === 'GET') {
    return buildMockSuccess(SUPERADMIN_JOBS_QUEUE_HEALTH_MOCK_FIXTURE, 'Queue health retrieved');
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/jobs\/retry-all\/?$/.test(urlPath) && method === 'POST') {
    const failedCount = currentJobs.filter((j) => j.status === SUPERADMIN_JOBS_STATUS_CODES.FAILED).length;
    currentJobs = currentJobs.map((j) => j.status === SUPERADMIN_JOBS_STATUS_CODES.FAILED ? { ...j, status: SUPERADMIN_JOBS_STATUS_CODES.DELAYED, attempts: (j.attempts || 0) + 1 } : j);
    return buildMockSuccess({ queuedCount: failedCount }, 'All failed jobs queued for retry');
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/jobs\/clear-completed\/?$/.test(urlPath) && method === 'POST') {
    const completedCount = currentJobs.filter((j) => j.status === SUPERADMIN_JOBS_STATUS_CODES.COMPLETED).length;
    currentJobs = currentJobs.filter((j) => j.status !== SUPERADMIN_JOBS_STATUS_CODES.COMPLETED);
    return buildMockSuccess({ affectedCount: completedCount, count: completedCount }, 'Completed jobs cleared');
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/jobs\/bulk-retry\/?$/.test(urlPath) && method === 'POST') {
    let parsed: unknown;
    try {
      parsed = options.body ? JSON.parse(options.body as string) : {};
    } catch {
      return buildMockFailure('Invalid JSON payload.', 400);
    }
    const rawIds = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as { ids?: unknown }).ids : undefined;
    const ids = Array.isArray(rawIds) ? rawIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0) : [];
    if (ids.length === 0) return buildMockFailure('Select at least one job.', 400);
    let affectedCount = 0;
    currentJobs = currentJobs.map((j) => {
      if (ids.includes(j.id) && (j.status === SUPERADMIN_JOBS_STATUS_CODES.FAILED || j.status === SUPERADMIN_JOBS_STATUS_CODES.CANCELLED)) {
        affectedCount += 1;
        return { ...j, status: SUPERADMIN_JOBS_STATUS_CODES.DELAYED, attempts: (j.attempts || 0) + 1 };
      }
      return j;
    });
    return buildMockSuccess({ affectedCount, count: affectedCount }, 'Selected jobs queued for retry');
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/jobs\/bulk-delete\/?$/.test(urlPath) && method === 'POST') {
    let parsed: unknown;
    try {
      parsed = options.body ? JSON.parse(options.body as string) : {};
    } catch {
      return buildMockFailure('Invalid JSON payload.', 400);
    }
    const rawIds = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as { ids?: unknown }).ids : undefined;
    const ids = Array.isArray(rawIds) ? rawIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0) : [];
    if (ids.length === 0) return buildMockFailure('Select at least one job.', 400);
    const before = currentJobs.length;
    currentJobs = currentJobs.filter((j) => !(ids.includes(j.id) && j.status !== SUPERADMIN_JOBS_STATUS_CODES.DELAYED));
    const affectedCount = before - currentJobs.length;
    return buildMockSuccess({ affectedCount, count: affectedCount }, 'Selected jobs deleted');
  }
  const retryJobMatch = /^\/api\/v1\/superadmin\/system-ops\/jobs\/([^/]+)\/retry\/?$/.exec(urlPath);
  if (retryJobMatch && method === 'POST') {
    const jobId = decodeURIComponent(retryJobMatch[1]!);
    const index = currentJobs.findIndex((j) => j.id === jobId);
    if (index < 0) return buildMockFailure('Job not found.', 404);
    const updated = { ...currentJobs[index]!, status: SUPERADMIN_JOBS_STATUS_CODES.DELAYED, attempts: (currentJobs[index]!.attempts || 0) + 1 };
    currentJobs[index] = updated;
    return buildMockSuccess(updated, 'Job queued for retry');
  }
  const cancelJobMatch = /^\/api\/v1\/superadmin\/system-ops\/jobs\/([^/]+)\/cancel\/?$/.exec(urlPath);
  if (cancelJobMatch && method === 'POST') {
    const jobId = decodeURIComponent(cancelJobMatch[1]!);
    const index = currentJobs.findIndex((j) => j.id === jobId);
    if (index < 0) return buildMockFailure('Job not found.', 404);
    const updated = { ...currentJobs[index]!, status: SUPERADMIN_JOBS_STATUS_CODES.CANCELLED };
    currentJobs[index] = updated;
    return buildMockSuccess(updated, 'Job cancelled');
  }
  const deleteJobMatch = /^\/api\/v1\/superadmin\/system-ops\/jobs\/([^/]+)\/?$/.exec(urlPath);
  if (deleteJobMatch && method === 'DELETE') {
    const jobId = decodeURIComponent(deleteJobMatch[1]!);
    const exists = currentJobs.some((j) => j.id === jobId);
    if (!exists) return buildMockFailure('Job not found.', 404);
    currentJobs = currentJobs.filter((j) => j.id !== jobId);
    return buildMockSuccess(null, 'Job deleted');
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/jobs\/?$/.test(urlPath) && method === 'GET') {
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 10));
    const status = (searchParams.get('status') ?? '').trim();
    const queue = (searchParams.get('queue') ?? '').trim().toLowerCase();
    let filtered = currentJobs;
    if (status && status !== 'ALL') filtered = filtered.filter((j) => j.status === status);
    if (queue && queue !== 'all') filtered = filtered.filter((j) => j.queueName.toLowerCase() === queue);
    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const paginated = filtered.slice((page - 1) * limit, page * limit);
    const meta = { total, page, limit, totalPages, hasNextPage: totalPages > 0 && page < totalPages, hasPrevPage: page > 1 };
    return buildMockSuccess(paginated, 'Jobs retrieved', meta);
  }

  // 10.4 Migrations
  if (/^\/api\/v1\/superadmin\/system-ops\/migrations\/trigger\/?$/.test(urlPath) && method === 'POST') {
    let parsed: unknown;
    try {
      parsed = options.body ? JSON.parse(options.body as string) : {};
    } catch {
      return buildMockFailure('Invalid JSON payload.', 400);
    }
    const rawVersion = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as { targetVersion?: unknown }).targetVersion
      : undefined;
    const targetVersion = typeof rawVersion === 'string' ? rawVersion.trim() : '';
    if (!targetVersion || !/^v?\d+(?:\.\d+){1,2}$/.test(targetVersion)) {
      return buildMockFailure('A valid targetVersion is required.', 400);
    }
    const newMigration = {
      id: `migration-${Date.now()}`,
      version: targetVersion,
      description: 'Manual schema rollout',
      appliedAt: null,
      status: SUPERADMIN_MIGRATION_STATUS_CODES.PENDING,
      executionTimeMs: null,
      durationMs: null,
      batch: currentMigrations.length + 1,
    };
    currentMigrations.unshift(newMigration);
    return { ...buildMockSuccess(newMigration, 'Migration triggered successfully'), status: 202 };
  }
  if (/^\/api\/v1\/superadmin\/system-ops\/migrations\/?$/.test(urlPath) && method === 'GET') {
    const status = (searchParams.get('status') ?? '').trim();
    const filtered = status && status !== 'ALL'
      ? currentMigrations.filter((m) => m.status === status)
      : currentMigrations;
    return buildMockSuccess(filtered, 'Migrations retrieved');
  }

  // 11. PLATFORM CONFIGURATION
  if (urlPath === '/api/v1/superadmin/features/tenants') {
    return buildMockSuccess(SUPERADMIN_FEATURE_TENANTS, 'Feature tenants retrieved');
  }
  const featureHistoryMatch = urlPath.match(/^\/api\/v1\/superadmin\/features\/flags\/([^/?#]+)\/history$/);
  if (featureHistoryMatch?.[1]) {
    const flagId = decodeURIComponent(featureHistoryMatch[1]);
    if (!currentFeatureFlags.some(f => f.id === flagId)) {
      return buildMockFailure('Feature flag not found.', 404);
    }
    const history = (SUPERADMIN_FEATURE_HISTORY as Record<string, (typeof SUPERADMIN_FEATURE_HISTORY)[keyof typeof SUPERADMIN_FEATURE_HISTORY]>)[flagId] ?? [];
    return buildMockSuccess(history, 'Feature flag history retrieved');
  }
  const featureToggleMatch = urlPath.match(/^\/api\/v1\/superadmin\/features\/flags\/([^/?#]+)\/toggle$/);
  if (featureToggleMatch?.[1] && method === 'POST') {
    const flagId = decodeURIComponent(featureToggleMatch[1]);
    const idx = currentFeatureFlags.findIndex(f => f.id === flagId);
    if (idx < 0) return buildMockFailure('Feature flag not found.', 404);
    const nextFlag = { ...currentFeatureFlags[idx]!, isGlobalEnabled: !currentFeatureFlags[idx]!.isGlobalEnabled };
    currentFeatureFlags[idx] = nextFlag;
    return buildMockSuccess(nextFlag, 'Flag toggled');
  }
  if (urlPath.startsWith('/api/v1/superadmin/features/flags')) {
    const matchFlagId = urlPath.match(/^\/api\/v1\/superadmin\/features\/flags\/([^/?#]+)$/);
    if (matchFlagId?.[1]) {
      const flagId = decodeURIComponent(matchFlagId[1]);
      const flagIndex = currentFeatureFlags.findIndex(f => f.id === flagId);
      if (method === 'PATCH') {
        if (flagIndex < 0) return buildMockFailure('Feature flag not found.', 404);
        let body: Record<string, unknown>;
        try {
          body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
        } catch {
          return buildMockFailure('Invalid JSON payload', 400);
        }
        const existing = currentFeatureFlags[flagIndex]!;
        const updated: (typeof currentFeatureFlags)[number] = {
          ...existing,
          ...(typeof body.name === 'string' && body.name.trim() ? { name: body.name.trim() } : {}),
          ...(typeof body.description === 'string' ? { description: body.description.trim() } : {}),
          ...(typeof body.isGlobalEnabled === 'boolean' ? { isGlobalEnabled: body.isGlobalEnabled } : {}),
          ...(Array.isArray(body.enabledTenantIds)
            ? { enabledTenantIds: body.enabledTenantIds.filter((x): x is string => typeof x === 'string') }
            : {}),
        };
        currentFeatureFlags[flagIndex] = updated;
        return buildMockSuccess(updated, 'Flag updated');
      }
      if (method === 'DELETE') {
        if (flagIndex < 0) return buildMockFailure('Feature flag not found.', 404);
        currentFeatureFlags = currentFeatureFlags.filter(f => f.id !== flagId);
        return buildMockSuccess(null, 'Flag deleted');
      }
    }
    if (method === 'POST' && urlPath === '/api/v1/superadmin/features/flags') {
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Invalid JSON payload', 400);
      }
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      if (!name) return buildMockFailure('Feature flag name is required.', 400);
      if (currentFeatureFlags.some(f => f.name.toLowerCase() === name.toLowerCase())) {
        return buildAffiliateConflict('Feature flag with this key already exists.');
      }
      const newFlag: (typeof currentFeatureFlags)[number] = {
        id: `flag_${Date.now()}`,
        name,
        description: typeof body.description === 'string' ? body.description.trim() : '',
        isGlobalEnabled: typeof body.isGlobalEnabled === 'boolean' ? body.isGlobalEnabled : false,
        enabledTenantIds: Array.isArray(body.enabledTenantIds)
          ? body.enabledTenantIds.filter((x): x is string => typeof x === 'string')
          : [],
      };
      currentFeatureFlags.unshift(newFlag);
      return buildMockSuccess(newFlag, 'Flag created');
    }
    return buildMockSuccess(currentFeatureFlags, 'Flags retrieved');
  }
  if (urlPath.startsWith('/api/v1/superadmin/features/notes')) {
    const matchNoteId = urlPath.match(/^\/api\/v1\/superadmin\/features\/notes\/([^/?#]+)$/);
    if (matchNoteId?.[1]) {
      const noteId = decodeURIComponent(matchNoteId[1]);
      const noteIndex = currentReleaseNotes.findIndex(n => n.id === noteId);
      if (method === 'PATCH') {
        if (noteIndex < 0) return buildMockFailure('Release note not found.', 404);
        let body: Record<string, unknown>;
        try {
          body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
        } catch {
          return buildMockFailure('Invalid JSON payload', 400);
        }
        const existing = currentReleaseNotes[noteIndex]!;
        const updated: (typeof currentReleaseNotes)[number] = {
          ...existing,
          ...(typeof body.version === 'string' ? { version: body.version.trim() } : {}),
          ...(typeof body.title === 'string' ? { title: body.title.trim() } : {}),
          ...(typeof body.content === 'string' ? { content: body.content.trim() } : {}),
          ...(typeof body.isPublished === 'boolean' ? { isPublished: body.isPublished } : {}),
        };
        currentReleaseNotes[noteIndex] = updated;
        return buildMockSuccess(updated, 'Release note updated');
      }
      if (method === 'DELETE') {
        if (noteIndex < 0) return buildMockFailure('Release note not found.', 404);
        currentReleaseNotes = currentReleaseNotes.filter(n => n.id !== noteId);
        return buildMockSuccess(null, 'Release note deleted');
      }
    }
    if (method === 'POST' && urlPath === '/api/v1/superadmin/features/notes') {
      let body: Record<string, unknown>;
      try {
        body = options.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};
      } catch {
        return buildMockFailure('Invalid JSON payload', 400);
      }
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      if (!title) return buildMockFailure('Release note title is required.', 400);
      const newNote: (typeof currentReleaseNotes)[number] = {
        id: `note_${Date.now()}`,
        version: typeof body.version === 'string' && body.version.trim() ? body.version.trim() : 'v1.0.0',
        title,
        date: new Date().toISOString().slice(0, 10),
        content: typeof body.content === 'string' ? body.content : '',
        isPublished: typeof body.isPublished === 'boolean' ? body.isPublished : false,
      };
      currentReleaseNotes.unshift(newNote);
      return buildMockSuccess(newNote, 'Release note created');
    }
    return buildMockSuccess(currentReleaseNotes, 'Release notes retrieved');
  }
  if (urlPath === '/api/v1/superadmin/features' || urlPath === '/api/v1/superadmin/features/') {
    return buildMockSuccess({ flags: currentFeatureFlags, notes: currentReleaseNotes }, 'Features loaded successfully');
  }
  if (urlPath.startsWith('/api/v1/superadmin/platform-configuration/features')) {
    return buildMockSuccess({ flags: currentFeatureFlags, notes: currentReleaseNotes }, 'Features loaded successfully');
  }
  if (/^\/api\/v1\/superadmin\/integrations\/keys\/?$/.test(urlPath) && method === 'POST') {
    let body: Record<string, unknown>;
    try {
      const parsed: unknown = options.body ? JSON.parse(options.body as string) : {};
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return buildMockFailure('Invalid JSON payload.', 400);
    }
    const label = typeof body.label === 'string' ? body.label.trim() : '';
    const tenantId = typeof body.tenantId === 'string' ? body.tenantId.trim() : '';
    const scopes = Array.isArray(body.scopes)
      ? body.scopes.filter((s): s is string => s === 'READ' || s === 'WRITE')
      : [];
    if (label.length < 3 || label.length > 100) {
      return buildMockFailure('API key label must be between 3 and 100 characters.', 400);
    }
    if (!tenantId) {
      return buildMockFailure('tenantId is required.', 400);
    }
    if (scopes.length === 0 || (Array.isArray(body.scopes) && scopes.length !== body.scopes.length)) {
      return buildMockFailure('At least one valid scope (READ or WRITE) is required.', 400);
    }
    const tenant = SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_MOCK_FIXTURE.tenants.find((t) => t.id === tenantId);
    if (!tenant) {
      return buildMockFailure('Selected gym tenant was not found.', 404);
    }
    const newKey = {
      key: {
        id: `key_${Date.now()}`,
        tenant: tenant.name,
        label,
        status: 'ACTIVE',
        lastUsed: null,
        rateLimit: '100/min',
      },
      secretKey: `mock_key_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    };
    return { ...buildMockSuccess(newKey, 'API key generated successfully.'), status: 201 };
  }
  if (/^\/api\/v1\/superadmin\/integrations\/?$/.test(urlPath) && method === 'GET') {
    return buildMockSuccess(SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_MOCK_FIXTURE, 'Integrations retrieved');
  }
  if (urlPath.startsWith('/api/v1/superadmin/integrations/')) {
    return buildMockFailure('Integrations endpoint not found.', 404);
  }
  if (/^\/api\/v1\/superadmin\/settings\/governance\/?$/.test(urlPath) && method === 'GET') {
    return buildMockSuccess(SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_GOVERNANCE_MOCK_FIXTURE, 'Settings governance retrieved');
  }
  if (/^\/api\/v1\/superadmin\/settings\/([^/?#]+)\/?$/.test(urlPath) && method === 'PATCH') {
    const matchId = urlPath.match(/^\/api\/v1\/superadmin\/settings\/([^/?#]+)\/?$/);
    const settingId = decodeURIComponent(matchId![1]!);
    const index = currentSettings.findIndex((s) => s.id === settingId);
    if (index < 0) return buildMockFailure('Setting not found.', 404);
    let body: Record<string, unknown>;
    try {
      const parsed: unknown = options.body ? JSON.parse(options.body as string) : {};
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return buildMockFailure('Invalid JSON payload.', 400);
    }
    if (typeof body.value !== 'string') {
      return buildMockFailure('Setting value must be a string.', 400);
    }
    const existing = currentSettings[index]!;
    const updated = { ...existing, value: body.value };
    currentSettings = currentSettings.map((s, i) => (i === index ? updated : s));
    return buildMockSuccess(updated, 'Settings updated');
  }
  if (/^\/api\/v1\/superadmin\/settings\/?$/.test(urlPath) && method === 'GET') {
    return buildMockSuccess(currentSettings, 'Settings retrieved');
  }
  if (urlPath.startsWith('/api/v1/superadmin/settings/')) {
    return buildMockFailure('Settings endpoint not found.', 404);
  }
  if (/^\/api\/v1\/superadmin\/white-labeling\/domains\/([^/?#]+)\/status\/?$/.test(urlPath) && method === 'PATCH') {
    const matchId = urlPath.match(/^\/api\/v1\/superadmin\/white-labeling\/domains\/([^/?#]+)\/status\/?$/);
    const domainId = decodeURIComponent(matchId![1]!);
    const index = currentDomains.findIndex((d) => d.id === domainId);
    if (index < 0) return buildMockFailure('Domain not found.', 404);
    let body: Record<string, unknown>;
    try {
      const parsed: unknown = options.body ? JSON.parse(options.body as string) : {};
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return buildMockFailure('Invalid JSON payload.', 400);
    }
    const rawStatus = body.status;
    if (rawStatus !== 'active' && rawStatus !== 'pending' && rawStatus !== 'failed') {
      return buildMockFailure('Invalid domain status.', 400);
    }
    const nextStatus: 'active' | 'pending' | 'failed' = rawStatus;
    const existing = currentDomains[index]!;
    const updated: (typeof currentDomains)[number] = {
      ...existing,
      status: nextStatus,
      sslStatus: nextStatus === 'active' ? 'issued' : nextStatus === 'failed' ? 'failed' : 'pending',
    };
    currentDomains = currentDomains.map((d, i) => (i === index ? updated : d));
    return buildMockSuccess(updated, `Domain status successfully updated to ${nextStatus}.`);
  }
  if (/^\/api\/v1\/superadmin\/white-labeling\/domains\/?$/.test(urlPath) && method === 'GET') {
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const statusFilter = (searchParams.get('status') ?? '').trim();
    const filtered = currentDomains.filter((d) => {
      const matchesSearch = !search || `${d.gymName} ${d.domain}`.toLowerCase().includes(search);
      const matchesStatus = !statusFilter || statusFilter === 'all' || d.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
    return buildMockSuccess(filtered, 'White labeling domains retrieved');
  }
  if (urlPath.startsWith('/api/v1/superadmin/white-labeling/')) {
    return buildMockFailure('White labeling endpoint not found.', 404);
  }
  if (/^\/api\/v1\/superadmin\/release-notes\/([^/?#]+)\/?$/.test(urlPath)) {
    const matchNoteId = urlPath.match(/^\/api\/v1\/superadmin\/release-notes\/([^/?#]+)\/?$/);
    const noteId = decodeURIComponent(matchNoteId![1]!);
    const noteIndex = currentReleaseNotes.findIndex(n => n.id === noteId);
    if (method === 'PATCH') {
      if (noteIndex < 0) return buildMockFailure('Release note not found.', 404);
      let body: Record<string, unknown>;
      try {
        const parsed: unknown = options.body ? JSON.parse(options.body as string) : {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return buildMockFailure('Invalid JSON payload.', 400);
        }
        body = parsed as Record<string, unknown>;
      } catch {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      const existing = currentReleaseNotes[noteIndex]!;
      const updated: (typeof currentReleaseNotes)[number] = {
        ...existing,
        ...(typeof body.version === 'string' && body.version.trim() ? { version: body.version.trim() } : {}),
        ...(typeof body.title === 'string' && body.title.trim() ? { title: body.title.trim() } : {}),
        ...(typeof body.content === 'string' ? { content: body.content } : {}),
        ...(typeof body.isPublished === 'boolean' ? { isPublished: body.isPublished } : {}),
      };
      currentReleaseNotes[noteIndex] = updated;
      return buildMockSuccess(updated, 'Release note updated');
    }
    if (method === 'DELETE') {
      if (noteIndex < 0) return buildMockFailure('Release note not found.', 404);
      currentReleaseNotes = currentReleaseNotes.filter(n => n.id !== noteId);
      return buildMockSuccess(null, 'Release note deleted');
    }
    return buildMockFailure('Release notes endpoint not found.', 404);
  }
  if (/^\/api\/v1\/superadmin\/release-notes\/?$/.test(urlPath)) {
    if (method === 'POST') {
      let body: Record<string, unknown>;
      try {
        const parsed: unknown = options.body ? JSON.parse(options.body as string) : {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return buildMockFailure('Invalid JSON payload.', 400);
        }
        body = parsed as Record<string, unknown>;
      } catch {
        return buildMockFailure('Invalid JSON payload.', 400);
      }
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const version = typeof body.version === 'string' ? body.version.trim() : '';
      if (!title) return buildMockFailure('Release note title is required.', 400);
      if (!version) return buildMockFailure('Release note version is required.', 400);
      const newNote: (typeof currentReleaseNotes)[number] = {
        id: `note_${Date.now()}`,
        version,
        title,
        date: new Date().toISOString().slice(0, 10),
        content: typeof body.content === 'string' ? body.content : '',
        isPublished: typeof body.isPublished === 'boolean' ? body.isPublished : false,
      };
      currentReleaseNotes.unshift(newNote);
      return { ...buildMockSuccess(newNote, 'Release note created'), status: 201 };
    }
    if (method === 'GET') {
      return buildMockSuccess({ flags: currentFeatureFlags, notes: currentReleaseNotes }, 'Release notes retrieved');
    }
  }
  if (urlPath.startsWith('/api/v1/superadmin/release-notes/')) {
    return buildMockFailure('Release notes endpoint not found.', 404);
  }

  // 12. ACCOUNT PROFILE & SECURITY
  if (urlPath === '/api/v1/superadmin/profile') {
    if (method === 'PATCH' || method === 'PUT') {
      return buildMockSuccess(currentProfile, 'Profile updated successfully');
    }
    return buildMockSuccess(currentProfile, 'Profile retrieved');
  }
  if (urlPath === '/api/v1/superadmin/profile/security') {
    return buildMockSuccess(currentProfile, 'Security profile retrieved');
  }
  if (urlPath === '/api/v1/superadmin/profile/password') {
    return buildMockSuccess(null, 'Password updated successfully');
  }
  if (urlPath === '/api/v1/superadmin/profile/2fa') {
    return buildMockSuccess({ ...currentProfile, twoFactorEnabled: true }, '2FA status updated');
  }

  return null;
}
