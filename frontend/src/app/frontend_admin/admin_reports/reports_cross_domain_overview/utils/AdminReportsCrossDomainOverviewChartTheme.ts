// RESPONSIBILITY: Exposes semantic CSS variable references for cross-domain overview ApexCharts.
// DATA FLOW: globals.css CSS tokens → ADMIN_REPORTS_CHART_THEME → AdminReportsCrossDomainOverviewChart.

export const ADMIN_REPORTS_CHART_THEME = {
  primary: 'var(--chart-primary)',
  success: 'var(--chart-success)',
  danger: 'var(--chart-danger)',
  info: 'var(--chart-info)',
  textSecondary: 'var(--text-secondary)',
  grid: 'var(--chart-grid)',
  transparent: 'transparent',
} as const;
