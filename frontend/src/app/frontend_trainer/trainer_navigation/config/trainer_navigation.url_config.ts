import { TRAINER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/config/trainer_dashboard_overview.url_config';
import { TRAINER_OPERATIONS_MEMBER_ATTENDANCE_ROUTES } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/config/trainer_operations_member_attendance.url_config';
import { TRAINER_OPERATIONS_TRAINER_ATTENDANCE_ROUTES } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/config/trainer_operations_trainer_attendance.url_config';
import { TRAINER_OPERATIONS_WEEKLY_AVAILABILITY_ROUTES } from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/config/trainer_operations_weekly_availability.url_config';
import { TRAINER_OPERATIONS_LEAVE_REQUESTS_ROUTES } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/config/trainer_operations_leave_requests.url_config';
import { TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_ROUTES } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/config/trainer_earnings_overview_and_ledger.url_config';
import { TRAINER_COACHING_DIET_LIBRARY_AND_ASSIGNMENTS_ROUTES } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/config/trainer_coaching_diet_library_and_assignments.url_config';
import { TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_ROUTES } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/trainer_members_directory_and_profile.url_config';
import { TRAINER_MEMBERS_TRAINER_NOTES_ROUTES } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/config/trainer_members_trainer_notes.url_config';
import { TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES } from '@/app/frontend_trainer/trainer_account/account_notifications/config/trainer_account_notifications.url_config';
import { TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES } from '@/app/frontend_trainer/trainer_account/account_personal_profile/config/trainer_account_personal_profile.url_config';
import { TRAINER_ACCOUNT_SECURITY_ROUTES } from '@/app/frontend_trainer/trainer_account/account_security/config/trainer_account_security.url_config';
import { TRAINER_COACHING_INDIVIDUAL_PROGRESS_ROUTES } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/config/trainer_coaching_individual_progress.url_config';
import { TRAINER_COACHING_PROGRESS_COMPARISON_ROUTES } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/config/trainer_coaching_progress_comparison.url_config';
import { TRAINER_COACHING_SESSIONS_ROUTES } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/config/trainer_coaching_sessions.url_config';
import { TRAINER_COACHING_WORKOUT_PLANS_ROUTES } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/config/trainer_coaching_workout_plans.url_config';
import { TRAINER_COACHING_EXERCISE_MANAGEMENT_ROUTES } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/config/trainer_coaching_exercise_management.url_config';

/**
 * Route registry for validating Trainer shell navigation coverage. Every value is
 * imported from the owning feature module; this file does not own route literals.
 */
export const TRAINER_NAVIGATION_URL_CONFIG = {
  ROUTES: {
    DASHBOARD: TRAINER_DASHBOARD_OVERVIEW_ROUTES.LIST,
    ATTENDANCE: TRAINER_OPERATIONS_MEMBER_ATTENDANCE_ROUTES.LIST,
    TRAINER_ATTENDANCE: TRAINER_OPERATIONS_TRAINER_ATTENDANCE_ROUTES.LIST,
    EARNINGS: TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_ROUTES.LIST,
    LIBRARY: TRAINER_COACHING_DIET_LIBRARY_AND_ASSIGNMENTS_ROUTES.LIST,
    MEMBERS: TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_ROUTES.LIST,
    MEMBERS_NOTES: TRAINER_MEMBERS_TRAINER_NOTES_ROUTES.LIST,
    NOTIFICATIONS: TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES.LIST,
    PROFILE: TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES.LIST,
    SECURITY: TRAINER_ACCOUNT_SECURITY_ROUTES.LIST,
    PROGRESS_TRACKING: TRAINER_COACHING_INDIVIDUAL_PROGRESS_ROUTES.LIST,
    PROGRESS_COMPARISON: TRAINER_COACHING_PROGRESS_COMPARISON_ROUTES.LIST,
    SCHEDULE: TRAINER_OPERATIONS_WEEKLY_AVAILABILITY_ROUTES.LIST,
    LEAVES: TRAINER_OPERATIONS_LEAVE_REQUESTS_ROUTES.LIST,
    SESSIONS: TRAINER_COACHING_SESSIONS_ROUTES.LIST,
    WORKOUT: TRAINER_COACHING_WORKOUT_PLANS_ROUTES.LIST,
    EXERCISES: TRAINER_COACHING_EXERCISE_MANAGEMENT_ROUTES.LIST,
    LOGIN: '/frontend_auth/auth_login/login_credentials_and_demo_access',
  } as const,
  API: {} as const,
} as const;
