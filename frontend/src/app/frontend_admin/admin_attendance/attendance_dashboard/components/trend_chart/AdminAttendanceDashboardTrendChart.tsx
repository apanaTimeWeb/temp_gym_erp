"use client";
// RESPONSIBILITY: Renders the attendance trend bar chart using lazy-loaded ApexCharts and CSS theme tokens.
// DATA FLOW: useAdminAttendanceLogic trend state → AdminAttendanceDashboardTrendChart → dynamic ApexCharts.

import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { useAdminAttendanceDashboardChartMode } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardChartMode';
import { useAdminAttendanceLogic } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardLogic';
import { ADMIN_CHART_THEME } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardChartThemeTokens';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

/**
 * @description Renders the period attendance trend bar chart using semantic CSS chart tokens without !important overrides.
 * @dependencies Consumes ADMIN_CHART_THEME, useAdminAttendanceLogic, useAdminAttendanceDashboardChartMode, react-apexcharts.
 * @edge-case Shows matching skeleton during initial pending state and clear empty notice when no trend points exist.
 */
export default function AdminAttendanceDashboardTrendChart() {
  const t = useTranslations();
  const chartMode = useAdminAttendanceDashboardChartMode();
  const { trend, trendStatus } = useAdminAttendanceLogic();

  if (trendStatus === 'pending' && trend.length === 0) {
    return (
      <div
        className="h-64 rounded-xl bg-skeleton-base border border-border motion-safe:animate-pulse motion-safe:duration-base"
        aria-hidden="true"
      />
    );
  }

  if (trendStatus === 'error' && trend.length === 0) {
    return null;
  }

  const options: ApexCharts.ApexOptions = {
    theme: { mode: chartMode },
    chart: {
      type: 'bar',
      background: 'transparent',
      toolbar: { show: false },
      animations: { enabled: false },
    },
    plotOptions: {
      bar: { borderRadius: 6, columnWidth: '55%' },
    },
    dataLabels: { enabled: false },
    xaxis: {
      categories: trend.map((point) => point.date),
      labels: { style: { colors: ADMIN_CHART_THEME.textSecondary, fontSize: '12px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: { style: { colors: ADMIN_CHART_THEME.textSecondary, fontSize: '12px' } },
    },
    grid: {
      borderColor: ADMIN_CHART_THEME.grid,
      strokeDashArray: 4,
    },
    colors: [ADMIN_CHART_THEME.primary],
    tooltip: {
      theme: chartMode,
      y: { formatter: (val: number) => t('attendance.admin_attendance_trend_chart.tooltip_checkIns', { count: val }) },
    },
  };

  const series = [{ name: t('attendance.admin_attendance_trend_chart.series_checkIns'), data: trend.map((point) => point.count) }];

  return (
    <div className="bg-card rounded-xl border border-border p-5 shadow-card">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm font-semibold text-text-primary">{t('attendance.admin_attendance_trend_chart.text_a70e43d730')}</p>
          <p className="text-xs text-secondary mt-0.5">{t('attendance.admin_attendance_trend_chart.text_7be3443a0f')}</p>
        </div>
      </div>
      {trend.length === 0 ? (
        <div className="min-h-48 flex items-center justify-center text-sm text-secondary">
          {t('attendance.admin_attendance_trend_chart.emptyTrend')}
        </div>
      ) : (
        <ReactApexChart options={options} series={series} type="bar" height={200} />
      )}
    </div>
  );
}
