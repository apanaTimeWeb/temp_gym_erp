// RESPONSIBILITY: Presents the members-directory empty-state layout from caller-supplied icon and copy; it does not query members, determine filter outcomes, or own recovery actions.
import type { ReactNode } from 'react';

type ManagerLocalEmptyStateProps = { dataTestId?: string; icon?: ReactNode; title: string; subtitle?: string; action?: ReactNode };
export default function ManagerMembersDirectoryLocalEmptyState({ dataTestId, icon, title, subtitle, action }: ManagerLocalEmptyStateProps) {
  return <div data-testid={dataTestId} className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border px-6 py-8 text-center"><div className="mb-1 text-muted-foreground" aria-hidden="true">{icon}</div><h3 className="text-sm font-semibold text-foreground">{title}</h3>{subtitle ? <p className="max-w-md text-sm text-muted-foreground">{subtitle}</p> : null}{action ? <div className="mt-2">{action}</div> : null}</div>;
}
