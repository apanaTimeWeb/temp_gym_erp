// RESPONSIBILITY: Pure BigInt P&L, KPI aggregation, sorting, and safe integer projection helpers (zero ORM deps, Rules 109 & 118).
// FLOW: PnlReadRepo/QueryService -> deterministic exact BigInt math.

import { PAYOUTS_LIMITS } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-constants/admin-finance-payouts-management.constants';

import type {
  PayoutSortDirection,
  PnlSortKey,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-constants/admin-finance-payouts-management.constants';
import type {
  PayoutsKpiWire,
  PnLEntryWire,
  RawPayoutKpiCurrencyRow,
  RawPnlComponentRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-types/admin-finance-payouts-management.types';

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE = BigInt(Number.MIN_SAFE_INTEGER);

/** Clamps a BigInt safely into JS number range while callers keep exact `*Minor` strings. */
export function bigIntToSafeNumber(val: bigint): number {
  if (val > MAX_SAFE) return Number.MAX_SAFE_INTEGER;
  if (val < MIN_SAFE) return Number.MIN_SAFE_INTEGER;
  return Number(val);
}

/** Parses nullable PG BIGINT string into exact JS BigInt cleanly. */
export function toBigIntSafe(raw: string | number | null | undefined): bigint {
  if (raw === null || raw === undefined || raw === '') return 0n;
  try {
    return BigInt(String(raw).trim());
  } catch {
    return 0n;
  }
}

/** Builds exact Rule 109/118 P&L entry (`cogs` stays 0n until a COGS table exists — zero invented formulas). */
export function buildPnlEntry(row: RawPnlComponentRow): PnLEntryWire {
  const revenue = toBigIntSafe(row.revenue_minor);
  const staffCost = toBigIntSafe(row.staff_cost_minor);
  const rentUtilities = toBigIntSafe(row.rent_utilities_minor);
  const marketing = toBigIntSafe(row.marketing_minor);
  const miscExpenses = toBigIntSafe(row.misc_expenses_minor);
  const ebitda = revenue - staffCost - rentUtilities - marketing - miscExpenses;
  const tax = toBigIntSafe(row.tax_minor);
  const netProfit = ebitda - tax;
  const branchName = row.branch_name;

  return {
    branchId: row.branch_id, gymId: row.branch_id, branchName, gymName: branchName,
    month: row.month, currency: row.currency || PAYOUTS_LIMITS.DEFAULT_CURRENCY,
    revenue: bigIntToSafeNumber(revenue), revenueMinor: revenue.toString(),
    cogs: 0, grossProfit: bigIntToSafeNumber(revenue), grossProfitMinor: revenue.toString(),
    staffCost: bigIntToSafeNumber(staffCost), staffCostMinor: staffCost.toString(),
    rentUtilities: bigIntToSafeNumber(rentUtilities), marketing: bigIntToSafeNumber(marketing),
    miscExpenses: bigIntToSafeNumber(miscExpenses),
    ebitda: bigIntToSafeNumber(ebitda), ebitdaMinor: ebitda.toString(),
    tax: bigIntToSafeNumber(tax), taxMinor: tax.toString(),
    netProfit: bigIntToSafeNumber(netProfit), netProfitMinor: netProfit.toString(),
  };
}

/** Sorts computed P&L rows deterministically without SQL injection. */
export function sortPnlEntries(
  entries: readonly PnLEntryWire[],
  sortKey: PnlSortKey,
  sortDir: PayoutSortDirection,
): PnLEntryWire[] {
  const dir = sortDir === 'asc' ? 1 : -1;
  return [...entries].sort((a, b) => {
    if (sortKey === 'gymName' || sortKey === 'month') {
      const cmp = a[sortKey].localeCompare(b[sortKey], undefined, { numeric: true });
      return cmp !== 0 ? cmp * dir : a.branchId.localeCompare(b.branchId);
    }
    const diff = a[sortKey] - b[sortKey];
    return diff !== 0 ? diff * dir : a.month.localeCompare(b.month) * -1 || a.branchId.localeCompare(b.branchId);
  });
}

/** Aggregates per-currency KPI rows safely with `hasMixedCurrencies` guard (Rule 109). */
export function computePayoutsKpis(
  rows: readonly RawPayoutKpiCurrencyRow[],
  fallbackCurrency: string = PAYOUTS_LIMITS.DEFAULT_CURRENCY,
): PayoutsKpiWire {
  const pendingPayouts = rows.reduce((sum, r) => sum + Number(r.pending_count ?? 0), 0);
  if (rows.length === 0) {
    return {
      totalNetProfit: 0, totalNetProfitMinor: '0',
      totalGrossRevenue: 0, totalGrossRevenueMinor: '0',
      totalExpenses: 0, totalExpensesMinor: '0',
      pendingPayouts: 0, currency: fallbackCurrency, hasMixedCurrencies: false,
    };
  }
  const ordered = [...rows].sort((a, b) =>
    a.currency === fallbackCurrency ? -1 : b.currency === fallbackCurrency ? 1 : a.currency.localeCompare(b.currency),
  );
  const p = ordered[0]!;
  const gross = toBigIntSafe(p.gross_revenue_minor);
  const expenses = toBigIntSafe(p.staff_payroll_minor) + toBigIntSafe(p.operational_expenses_minor) + toBigIntSafe(p.platform_fee_minor);
  const net = toBigIntSafe(p.net_profit_minor);
  return {
    totalNetProfit: bigIntToSafeNumber(net),
    totalNetProfitMinor: net.toString(),
    totalGrossRevenue: bigIntToSafeNumber(gross),
    totalGrossRevenueMinor: gross.toString(),
    totalExpenses: bigIntToSafeNumber(expenses),
    totalExpensesMinor: expenses.toString(),
    pendingPayouts,
    currency: p.currency,
    hasMixedCurrencies: ordered.length > 1,
  };
}
