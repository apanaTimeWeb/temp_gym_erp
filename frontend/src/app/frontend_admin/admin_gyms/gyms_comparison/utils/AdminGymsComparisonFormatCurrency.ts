// RESPONSIBILITY: Provides module-local formatting, comparison highlights, and safe CSV export for gyms_comparison.
// DATA FLOW: Verified ComparisonBranch[] -> formatted currency, highlight stats, and escaped CSV download.

import { format } from 'date-fns';
import { DEFAULT_COMPARISON_CURRENCY_CODE } from '@/app/frontend_admin/admin_gyms/gyms_comparison/constants/AdminGymsComparisonConstants';
import type {
  ComparisonBranch,
  ComparisonBranchHighlights,
} from '@/app/frontend_admin/admin_gyms/gyms_comparison/types/AdminGymsComparisonTypes';

function getCurrencyMinorDigits(locale: string, currencyCode: string): number {
  return (
    new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
    }).resolvedOptions().maximumFractionDigits ?? 2
  );
}

/** Formats minor-unit currency values using Intl.NumberFormat with the active locale and explicit currency code. */
export function formatComparisonCurrency(
  amountMinor: number,
  locale: string,
  currencyCode: string = DEFAULT_COMPARISON_CURRENCY_CODE,
): string {
  if (!Number.isFinite(amountMinor) || !currencyCode || !/^[A-Z]{3}$/.test(currencyCode)) return '—';
  try {
    const minorDigits = getCurrencyMinorDigits(locale, currencyCode);
    const divisor = 10 ** minorDigits;
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: minorDigits,
      maximumFractionDigits: minorDigits,
    }).format(amountMinor / divisor);
  } catch {
    return '—';
  }
}

/** Computes net profit margin percentage safely without division by zero. */
export function calculateComparisonMarginPercent(revenue: number, expenses: number): number {
  if (!Number.isFinite(revenue) || !Number.isFinite(expenses) || revenue <= 0) return 0;
  return ((revenue - expenses) / revenue) * 100;
}

/** Computes KPI benchmark leaders dynamically from the fetched branch list. */
export function computeBranchComparisonHighlights(
  branches: ReadonlyArray<ComparisonBranch>,
): ComparisonBranchHighlights {
  if (!branches.length) {
    return { topRevenue: null, mostEfficient: null, topMembers: null, capacityLeader: null };
  }
  let topRevenue = branches[0] ?? null;
  let topMembers = branches[0] ?? null;
  let mostEfficientBranch = branches[0];
  let bestMarginPct = calculateComparisonMarginPercent(mostEfficientBranch.revenue, mostEfficientBranch.expenses);
  let capacityBranch = branches[0];
  let bestOccupancyPct =
    capacityBranch.maxCapacity > 0 ? (capacityBranch.currentOccupancy / capacityBranch.maxCapacity) * 100 : 0;

  for (const branch of branches) {
    if (topRevenue && branch.revenue > topRevenue.revenue) topRevenue = branch;
    if (topMembers && branch.studentsCount > topMembers.studentsCount) topMembers = branch;
    const margin = calculateComparisonMarginPercent(branch.revenue, branch.expenses);
    if (margin > bestMarginPct) {
      bestMarginPct = margin;
      mostEfficientBranch = branch;
    }
    const occupancy = branch.maxCapacity > 0 ? (branch.currentOccupancy / branch.maxCapacity) * 100 : 0;
    if (occupancy > bestOccupancyPct) {
      bestOccupancyPct = occupancy;
      capacityBranch = branch;
    }
  }

  return {
    topRevenue,
    mostEfficient: { branch: mostEfficientBranch, marginPct: bestMarginPct, netProfit: mostEfficientBranch.revenue - mostEfficientBranch.expenses },
    topMembers,
    capacityLeader: { branch: capacityBranch, occupancyPct: bestOccupancyPct },
  };
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

function formatMinorForCsv(amountMinor: number, currencyCode: string): string {
  const minorDigits = getCurrencyMinorDigits('en', currencyCode);
  return `${currencyCode} ${(amountMinor / 10 ** minorDigits).toFixed(minorDigits)}`;
}

/** Serializes selected branches into a formula-safe CSV file (major-unit money) and triggers download. */
export function exportComparisonBranchesCsv(
  branches: ReadonlyArray<ComparisonBranch>,
  labels: Record<'metric' | 'status' | 'revenue' | 'expenses' | 'netProfit' | 'margin' | 'members' | 'staff' | 'equipment' | 'occupancy', string>,
): void {
  const headers = [labels.metric, ...branches.map((b) => b.name)];
  const rows = [
    [labels.status, ...branches.map((b) => b.status)],
    [labels.revenue, ...branches.map((b) => formatMinorForCsv(b.revenue, b.currencyCode ?? DEFAULT_COMPARISON_CURRENCY_CODE))],
    [labels.expenses, ...branches.map((b) => formatMinorForCsv(b.expenses, b.currencyCode ?? DEFAULT_COMPARISON_CURRENCY_CODE))],
    [labels.netProfit, ...branches.map((b) => formatMinorForCsv(b.revenue - b.expenses, b.currencyCode ?? DEFAULT_COMPARISON_CURRENCY_CODE))],
    [labels.margin, ...branches.map((b) => `${Math.round(calculateComparisonMarginPercent(b.revenue, b.expenses))}%`)],
    [labels.members, ...branches.map((b) => String(b.studentsCount))],
    [labels.staff, ...branches.map((b) => String(b.staffCount))],
    [labels.equipment, ...branches.map((b) => String(b.equipmentCount))],
    [labels.occupancy, ...branches.map((b) => `${b.currentOccupancy} / ${b.maxCapacity}`)],
  ];
  const csvContent = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `gym_comparison_${format(new Date(), 'yyyy-MM-dd')}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
