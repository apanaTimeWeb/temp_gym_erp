import {
  LayoutDashboard,
  Users,
  UtensilsCrossed,
  Dumbbell,
  ClipboardCheck,
  Timer,
  BellRing,
  UserCircle,
  IndianRupee,
  CalendarClock,
  TrendingUp,
  NotebookPen,
  Flame,
  GitCompareArrows,
  UserCheck,
  CalendarOff,
  ShieldCheck,
  Compass,
  UsersRound,
  Trophy,
  SlidersHorizontal,
  Coins,
  UserCog,
} from 'lucide-react';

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
 * Canonical sidebar/command-palette metadata. Each primary navigation destination
 * obtains its href directly from that feature module's typed URL contract.
 */
export const TRAINER_NAVIGATION_GROUPS = [
  { groupKey: 'TEXT_NAV_OVERVIEW', icon: Compass, items: [
    { href: TRAINER_DASHBOARD_OVERVIEW_ROUTES.LIST, labelKey: 'TEXT_NAV_DASHBOARD', icon: LayoutDashboard },
  ] },
  { groupKey: 'TEXT_NAV_MEMBERS', icon: UsersRound, items: [
    { href: TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_ROUTES.LIST, labelKey: 'TEXT_NAV_MY_MEMBERS', icon: Users },
    { href: TRAINER_MEMBERS_TRAINER_NOTES_ROUTES.LIST, labelKey: 'NAV_MEMBER_NOTES', icon: NotebookPen },
  ] },
  { groupKey: 'TEXT_NAV_COACHING', icon: Trophy, items: [
    { href: TRAINER_COACHING_WORKOUT_PLANS_ROUTES.LIST, labelKey: 'TEXT_NAV_WORKOUT_EXERCISES', icon: Dumbbell },
    { href: TRAINER_COACHING_EXERCISE_MANAGEMENT_ROUTES.LIST, labelKey: 'NAV_COACHING_EXERCISES', icon: Flame },
    { href: TRAINER_COACHING_DIET_LIBRARY_AND_ASSIGNMENTS_ROUTES.LIST, labelKey: 'TEXT_NAV_DIET_LIBRARY', icon: UtensilsCrossed },
    { href: TRAINER_COACHING_SESSIONS_ROUTES.LIST, labelKey: 'TEXT_NAV_SESSIONS', icon: Timer },
    { href: TRAINER_COACHING_INDIVIDUAL_PROGRESS_ROUTES.LIST, labelKey: 'TEXT_NAV_PROGRESS_TRACKING', icon: TrendingUp },
    { href: TRAINER_COACHING_PROGRESS_COMPARISON_ROUTES.LIST, labelKey: 'NAV_COACHING_COMPARISON', icon: GitCompareArrows },
  ] },
  { groupKey: 'TEXT_NAV_OPERATIONS', icon: SlidersHorizontal, items: [
    { href: TRAINER_OPERATIONS_MEMBER_ATTENDANCE_ROUTES.LIST, labelKey: 'TEXT_NAV_ATTENDANCE', icon: ClipboardCheck },
    { href: TRAINER_OPERATIONS_TRAINER_ATTENDANCE_ROUTES.LIST, labelKey: 'NAV_OPERATIONS_SELF_ATTENDANCE', icon: UserCheck },
    { href: TRAINER_OPERATIONS_WEEKLY_AVAILABILITY_ROUTES.LIST, labelKey: 'TEXT_NAV_SCHEDULE_LEAVES', icon: CalendarClock },
    { href: TRAINER_OPERATIONS_LEAVE_REQUESTS_ROUTES.LIST, labelKey: 'NAV_OPERATIONS_LEAVES', icon: CalendarOff },
  ] },
  { groupKey: 'TEXT_NAV_EARNINGS_DOMAIN', icon: Coins, items: [
    { href: TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_ROUTES.LIST, labelKey: 'TEXT_NAV_EARNINGS', icon: IndianRupee },
  ] },
  { groupKey: 'TEXT_NAV_ACCOUNT', icon: UserCog, items: [
    { href: TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES.LIST, labelKey: 'TEXT_NAV_NOTIFICATIONS', icon: BellRing },
    { href: TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES.LIST, labelKey: 'TEXT_NAV_MY_PROFILE', icon: UserCircle },
    { href: TRAINER_ACCOUNT_SECURITY_ROUTES.LIST, labelKey: 'NAV_ACCOUNT_SECURITY', icon: ShieldCheck },
  ] },
] as const;

/** Typed route metadata used to resolve the shell's current page title/subtitle. */
export const TRAINER_ROUTE_TITLE_MAP: Record<string, { titleKey: string; subtitleKey: string }> = {
  [TRAINER_DASHBOARD_OVERVIEW_ROUTES.LIST]: { titleKey: 'TEXT_DASHBOARD_TITLE', subtitleKey: 'TEXT_DASHBOARD_SUBTITLE' },
  [TRAINER_OPERATIONS_MEMBER_ATTENDANCE_ROUTES.LIST]: { titleKey: 'TEXT_ATTENDANCE_TITLE', subtitleKey: 'TEXT_ATTENDANCE_SUBTITLE' },
  [TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_ROUTES.LIST]: { titleKey: 'TEXT_EARNINGS_TITLE', subtitleKey: 'TEXT_EARNINGS_SUBTITLE' },
  [TRAINER_COACHING_DIET_LIBRARY_AND_ASSIGNMENTS_ROUTES.LIST]: { titleKey: 'TEXT_LIBRARY_TITLE', subtitleKey: 'TEXT_LIBRARY_SUBTITLE' },
  [TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_ROUTES.LIST]: { titleKey: 'TEXT_MEMBERS_TITLE', subtitleKey: 'TEXT_MEMBERS_SUBTITLE' },
  [TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES.LIST]: { titleKey: 'TEXT_NOTIFICATIONS_TITLE', subtitleKey: 'TEXT_NOTIFICATIONS_SUBTITLE' },
  [TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES.LIST]: { titleKey: 'TEXT_PROFILE_TITLE', subtitleKey: 'TEXT_PROFILE_SUBTITLE' },
  [TRAINER_COACHING_INDIVIDUAL_PROGRESS_ROUTES.LIST]: { titleKey: 'TEXT_PROGRESS_TITLE', subtitleKey: 'TEXT_PROGRESS_SUBTITLE' },
  [TRAINER_OPERATIONS_WEEKLY_AVAILABILITY_ROUTES.LIST]: { titleKey: 'TEXT_SCHEDULE_TITLE', subtitleKey: 'TEXT_SCHEDULE_SUBTITLE' },
  [TRAINER_COACHING_SESSIONS_ROUTES.LIST]: { titleKey: 'TEXT_SESSIONS_TITLE', subtitleKey: 'TEXT_SESSIONS_SUBTITLE' },
  [TRAINER_COACHING_WORKOUT_PLANS_ROUTES.LIST]: { titleKey: 'TEXT_WORKOUT_TITLE', subtitleKey: 'TEXT_WORKOUT_SUBTITLE' },
  [TRAINER_ACCOUNT_SECURITY_ROUTES.LIST]: { titleKey: 'TEXT_SECURITY_TITLE', subtitleKey: 'TEXT_SECURITY_SUBTITLE' },
  [TRAINER_COACHING_EXERCISE_MANAGEMENT_ROUTES.LIST]: { titleKey: 'TEXT_EXERCISE_MANAGEMENT_TITLE', subtitleKey: 'TEXT_EXERCISE_MANAGEMENT_SUBTITLE' },
  [TRAINER_COACHING_PROGRESS_COMPARISON_ROUTES.LIST]: { titleKey: 'TEXT_PROGRESS_COMPARISON_TITLE', subtitleKey: 'TEXT_PROGRESS_COMPARISON_SUBTITLE' },
  [TRAINER_MEMBERS_TRAINER_NOTES_ROUTES.LIST]: { titleKey: 'TEXT_TRAINER_NOTES_TITLE', subtitleKey: 'TEXT_TRAINER_NOTES_SUBTITLE' },
  [TRAINER_OPERATIONS_LEAVE_REQUESTS_ROUTES.LIST]: { titleKey: 'TEXT_LEAVE_REQUESTS_TITLE', subtitleKey: 'TEXT_LEAVE_REQUESTS_SUBTITLE' },
  [TRAINER_OPERATIONS_TRAINER_ATTENDANCE_ROUTES.LIST]: { titleKey: 'TEXT_TRAINER_ATTENDANCE_TITLE', subtitleKey: 'TEXT_TRAINER_ATTENDANCE_SUBTITLE' },
};
