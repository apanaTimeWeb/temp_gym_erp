// RESPONSIBILITY: Next.js loading skeleton for /frontend_manager/manager_dashboard/business_settings.
const SKELETON_GROUPS = ['group-primary', 'group-secondary'] as const;
const SKELETON_FIELDS = ['field-left', 'field-right'] as const;

/** @description Route-level ManagerBusinessSettingsLoading for the Manager frontend module. */
export default function ManagerBusinessSettingsLoading() {
  return (
    <div className="w-full max-w-5xl space-y-6" role="status" aria-busy="true" aria-label="Loading settings">
      <div className="h-8 w-36 bg-skeleton-base motion-safe:animate-pulse rounded" />
      {SKELETON_GROUPS.map((groupId) => (
        <div key={groupId} className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="h-5 w-48 bg-skeleton-base motion-safe:animate-pulse rounded" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {SKELETON_FIELDS.map((fieldId) => (
              <div key={`${groupId}-${fieldId}`} className="space-y-2">
                <div className="h-4 w-20 bg-skeleton-base motion-safe:animate-pulse rounded" />
                <div className="h-10 w-full bg-skeleton-base motion-safe:animate-pulse rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
