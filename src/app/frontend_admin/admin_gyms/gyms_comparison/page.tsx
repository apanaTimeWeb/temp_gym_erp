"use client";
// RESPONSIBILITY: Side-by-side performance benchmarking across all gym branches.
// DATA FLOW: Branch fixtures → comparative metrics calculation → side-by-side benchmark table & charts.

import { useState, useMemo } from 'react';
import { useLocale } from 'next-intl';
import { Building2, BarChart3, Download, Printer, Search, X } from 'lucide-react';
import { MOCK_COMPARISON_BRANCHES } from '@/app/frontend_admin/admin_gyms/gyms_comparison/mocks/fixtures/AdminGymsComparisonMockFixtures';
import { AdminGymsComparisonKpis } from './components/AdminGymsComparisonKpis';
import { AdminGymsComparisonCharts } from './components/AdminGymsComparisonCharts';
import { AdminGymsComparisonTable } from './components/AdminGymsComparisonTable';

export default function GymsComparisonPage() {
  const locale = useLocale();

  const [selectedBranches, setSelectedBranches] = useState<string[]>(['b1', 'b2', 'b3', 'b4']);
  const [metricFilter, setMetricFilter] = useState<'all' | 'financial' | 'operations'>('all');
  const [branchSearch, setBranchSearch] = useState('');

  const filteredBranchesList = useMemo(() => {
    const q = branchSearch.trim().toLowerCase();
    if (!q) return MOCK_COMPARISON_BRANCHES;
    return MOCK_COMPARISON_BRANCHES.filter(b => b.name.toLowerCase().includes(q) || b.location.toLowerCase().includes(q));
  }, [branchSearch]);

  const branches = MOCK_COMPARISON_BRANCHES.filter((b) => selectedBranches.includes(b.id));

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat(locale, { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
  };

  const toggleBranch = (id: string) => {
    if (selectedBranches.includes(id)) {
      if (selectedBranches.length > 2) {
        setSelectedBranches(selectedBranches.filter(b => b !== id));
      }
    } else {
      setSelectedBranches([...selectedBranches, id]);
    }
  };

  const maxRevenue = Math.max(...MOCK_COMPARISON_BRANCHES.map(b => b.revenue));
  const maxMembers = Math.max(...MOCK_COMPARISON_BRANCHES.map(b => b.studentsCount));

  const handleExportCsv = () => {
    const headers = ['Metric', ...branches.map(b => b.name)];
    const rows = [
      ['Branch Status', ...branches.map(b => b.status)],
      ['Location', ...branches.map(b => b.location)],
      ['Monthly Revenue', ...branches.map(b => `INR ${b.revenue}`)],
      ['Operating Expenses', ...branches.map(b => `INR ${b.expenses}`)],
      ['Net Operating Profit', ...branches.map(b => `INR ${b.revenue - b.expenses}`)],
      ['Profit Margin', ...branches.map(b => `${Math.round(((b.revenue - b.expenses) / b.revenue) * 100)}%`)],
      ['Active Members', ...branches.map(b => String(b.studentsCount))],
      ['Staff Count', ...branches.map(b => String(b.staffCount))],
      ['Equipment Count', ...branches.map(b => String(b.equipmentCount))],
      ['Current Occupancy', ...branches.map(b => `${b.currentOccupancy} / ${b.maxCapacity}`)],
    ];
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gym_comparison_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="space-y-6 p-4 sm:p-6 min-h-full bg-page text-text-primary">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-primary-subtle text-primary border border-border">
              <BarChart3 size={22} strokeWidth={2} />
            </span>
            <h1 className="text-2xl font-bold text-text-primary">Gym Comparison</h1>
          </div>
          <p className="mt-1 text-sm text-secondary">
            Side-by-side performance benchmarking across your gyms
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-safe:transition-all"
          >
            <Download size={16} />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-safe:transition-all"
          >
            <Printer size={16} />
            <span>Print Report</span>
          </button>
        </div>
      </header>

      {/* Benchmark Summary KPI Cards */}
      <AdminGymsComparisonKpis formatCurrency={formatCurrency} />

      {/* Branch Filter Selector */}
      <section className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-secondary">Compare Gyms:</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-input text-secondary border border-border">
              {selectedBranches.length} selected (min 2)
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            {/* Quick search for branches */}
            <div className="relative w-full sm:w-auto sm:min-w-[180px]">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-secondary pointer-events-none" />
              <input
                type="text"
                value={branchSearch}
                onChange={(e) => setBranchSearch(e.target.value)}
                placeholder="Search gyms..."
                className="w-full min-h-10 pl-8 pr-7 py-1.5 bg-input border border-border rounded-lg text-xs text-text-primary placeholder:text-secondary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
              />
              {branchSearch && (
                <button
                  type="button"
                  onClick={() => setBranchSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-secondary hover:text-primary p-0.5"
                  aria-label="Clear search"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Metric Filter Tabs */}
            <div className="flex items-center gap-1 border border-border rounded-xl p-1 bg-surface-highlight overflow-x-auto max-w-full trainer-shell-scrollbar">
              <button
                type="button"
                onClick={() => setMetricFilter('all')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold motion-safe:transition-colors ${
                  metricFilter === 'all' ? 'bg-card text-text-primary shadow-sm' : 'text-secondary hover:text-primary'
                }`}
              >
                All Metrics
              </button>
              <button
                type="button"
                onClick={() => setMetricFilter('financial')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold motion-safe:transition-colors ${
                  metricFilter === 'financial' ? 'bg-card text-text-primary shadow-sm' : 'text-secondary hover:text-primary'
                }`}
              >
                Financials
              </button>
              <button
                type="button"
                onClick={() => setMetricFilter('operations')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold motion-safe:transition-colors ${
                  metricFilter === 'operations' ? 'bg-card text-text-primary shadow-sm' : 'text-secondary hover:text-primary'
                }`}
              >
                Operations
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Gym Chips container */}
        <div className="max-h-28 overflow-y-auto custom-scrollbar flex flex-wrap items-center gap-2 pt-1 border-t border-border">
          {filteredBranchesList.length === 0 ? (
            <p className="text-xs text-secondary py-2">No gyms matching "{branchSearch}"</p>
          ) : (
            filteredBranchesList.map((b) => {
              const isChecked = selectedBranches.includes(b.id);
              const cannotDeselect = isChecked && selectedBranches.length <= 2;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => toggleBranch(b.id)}
                  title={cannotDeselect ? 'Minimum 2 gyms required for comparison' : undefined}
                  className={`inline-flex min-h-10 items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border motion-safe:transition-all ${
                    isChecked
                      ? 'border-primary bg-primary text-on-primary shadow-sm'
                      : 'border-border bg-surface-highlight text-secondary hover:text-primary hover:border-primary'
                  }`}
                >
                  <Building2 size={13} />
                  <span>{b.name}</span>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Side-by-Side Visual Benchmarking Chart */}
      <AdminGymsComparisonCharts
        branches={branches}
        maxRevenue={maxRevenue}
        maxMembers={maxMembers}
        formatCurrency={formatCurrency}
      />

      {/* Comprehensive Side-by-Side Comparison Table */}
      <AdminGymsComparisonTable
        branches={branches}
        metricFilter={metricFilter}
        formatCurrency={formatCurrency}
      />
    </main>
  );
}
