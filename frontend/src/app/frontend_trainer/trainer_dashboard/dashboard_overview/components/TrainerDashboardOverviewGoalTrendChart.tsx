"use client";
// RESPONSIBILITY: Renders the dashboard goal-completion trend from TanStack Query data without owning server state.
import { useEffect, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { useTrainerDashboardQuery } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/hooks/useTrainerDashboardOverviewQuery';
import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/components/TrainerDashboardOverviewTrainerInfrastructureSkeletonBlock';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

export default function TrainerDashboardGoalTrendChart() {
  const t = useTranslations('TRAINER_DASHBOARD');
  const [isDark, setIsDark] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [chartAccentColor, setChartAccentColor] = useState<string | undefined>(undefined);

  // Effect contract: sync chart theme mode and reduced-motion preferences with document tokens.
  useEffect(() => {
    const rootElement = document.documentElement;
    const syncTheme = () => {
      setIsDark(rootElement.classList.contains('dark'));
      const computed = getComputedStyle(rootElement).getPropertyValue('--chart-primary').trim();
      if (computed) setChartAccentColor(computed);
    };

    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(rootElement, { attributes: true, attributeFilter: ['class'] });
    const mediaQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const syncMotion = () => setPrefersReducedMotion(Boolean(mediaQuery?.matches));
    syncMotion();
    mediaQuery?.addEventListener('change', syncMotion);
    return () => {
      observer.disconnect();
      mediaQuery?.removeEventListener('change', syncMotion);
    };
  }, []);

  const { data: stats, isPending, isError } = useTrainerDashboardQuery();

  if (isPending) {
    return <TrainerInfrastructureSkeletonBlock className="h-full rounded-2xl border border-border p-5 min-h-72" testId="trainer-dashboard-goal-trend-chart-loading" />;
  }

  if (isError || !stats?.goalCompletionTrend?.length) {
    return (
      <div className="h-full bg-card rounded-2xl border border-border p-5 min-h-72 flex items-center justify-center shadow-card">
        <p className="text-text-secondary text-sm">{t('TEXT_NO_GOAL_COMPLETION_DATA_AVAILABLE')}</p>
      </div>
    );
  }

  const trend = stats.goalCompletionTrend;
  const values = trend.map((point) => point.rate);

  return (
    <div className="relative h-full min-w-0 rounded-2xl border border-border bg-card p-5 shadow-card flex flex-col justify-between overflow-hidden">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
      <div className="relative flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-border">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="p-2 rounded-xl border border-border bg-primary-subtle text-primary-text shrink-0">
            <TrendingUp size={18} strokeWidth={2} aria-hidden="true" />
          </span>
          <h2 className="font-bold text-text-primary truncate">{t('TEXT_GOAL_COMPLETION')}</h2>
        </div>
        <span className="text-xs font-bold px-2.5 py-1 rounded-full border border-border bg-success-bg text-success-text shrink-0 tabular-nums">
          {t('TEXT_LATEST_RATE', { rate: values[values.length - 1] ?? 0 })}
        </span>
      </div>
      <div className="relative min-w-0 w-full">
        <ReactApexChart
          type="area"
          height={250}
          width="100%"
          series={[{ name: t('TEXT_GOAL_COMPLETION'), data: values }]}
          options={{
            chart: {
              toolbar: { show: false },
              background: 'transparent',
              animations: { enabled: !prefersReducedMotion, speed: 300 },
            },
            theme: { mode: isDark ? 'dark' : 'light' },
            stroke: { curve: 'smooth', width: 3.5 },
            fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.45, opacityTo: 0.05, stops: [0, 95, 100] } },
            markers: { size: 5, strokeWidth: 2, ...(chartAccentColor ? { colors: [chartAccentColor] } : {}), hover: { size: 7 } },
            ...(chartAccentColor ? { colors: [chartAccentColor] } : {}),
            dataLabels: { enabled: false },
            grid: { borderColor: 'var(--chart-grid)', strokeDashArray: 4 },
            xaxis: { categories: trend.map((point) => point.month), labels: { style: { colors: ['var(--text-secondary)'] } } },
            yaxis: { min: 0, max: 100, labels: { style: { colors: ['var(--text-secondary)'] } } },
            tooltip: { theme: isDark ? 'dark' : 'light', y: { formatter: (value: number) => `${value}%` } },
          }}
        />
      </div>
    </div>
  );
}
