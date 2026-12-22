// RESPONSIBILITY: Framework route boundary loading skeleton for /frontend_manager/manager_finance_expenses/expense_register_and_reporting.
const KPI_SKELETON_KEYS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;
const ROW_SKELETON_KEYS = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5'] as const;

export default function Loading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8" role="status" aria-busy="true" aria-label="Loading expenses">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4" aria-hidden="true">
        <div>
          <div className="h-8 w-48 bg-skeleton-base border border-border rounded-lg motion-safe:animate-pulse mb-2" />
          <div className="h-4 w-64 bg-card border border-border rounded-md motion-safe:animate-pulse" />
        </div>
        <div className="h-10 w-32 bg-card border border-border rounded-lg motion-safe:animate-pulse" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8" aria-hidden="true">
        {KPI_SKELETON_KEYS.map((key) => (
          <div key={key} className="p-6 rounded-xl border border-border bg-card motion-safe:animate-pulse h-28" />
        ))}
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden" aria-hidden="true">
        <div className="p-4 border-b border-border flex justify-between">
          <div className="h-9 w-64 bg-skeleton-highlight rounded-lg motion-safe:animate-pulse" />
          <div className="h-9 w-32 bg-input rounded-lg motion-safe:animate-pulse" />
        </div>
        <div className="p-4">
          {ROW_SKELETON_KEYS.map((key) => (
            <div key={key} className="h-16 w-full bg-input rounded-lg mb-2 motion-safe:animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
