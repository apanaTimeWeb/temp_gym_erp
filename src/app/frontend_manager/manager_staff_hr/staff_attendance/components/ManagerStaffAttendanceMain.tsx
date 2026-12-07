// RESPONSIBILITY: Provides the staff-attendance page shell and mounts the attendance-history surface; it does not calculate payroll or own attendance API mutations.
"use client";
import { useTranslations } from 'next-intl';
import ManagerStaffPayrollAndAttendanceAttendanceHistory from '@/app/frontend_manager/manager_staff_hr/staff_attendance/components/ManagerStaffAttendanceAttendanceHistory';
export default function StaffAttendanceMain() {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  return (
    <section className="min-h-full p-4 sm:p-6 space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-indigo-500/35 bg-card dark:bg-gradient-to-br dark:from-[#161B36] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#818CF8] via-[#38BDF8] to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('TEXT_STAFF_ATTENDANCE_HEADING')}</h1>
      </div>
      <ManagerStaffPayrollAndAttendanceAttendanceHistory />
    </section>
  );
}
