# Trainer members_directory_and_profile — Theme Contract

Global `globals.css` remains the single design-token source. This submodule consumes semantic Tailwind v4 tokens (`bg-page`, `bg-card`, `bg-header`, `bg-input`, `bg-floating`, `bg-overlay`, `bg-popover`, `bg-surface-highlight`, `bg-surface-hover`, `text-text-primary`, `text-text-secondary`, `text-text-disabled`, `text-primary`, `text-primary-text`, `text-on-primary`, `text-on-info`, `text-on-success`, `text-on-warning`, `text-on-danger`, `border-border`, `border-border-input`, `border-border-focus`, `border-danger`, `bg-danger`, `bg-danger-bg`, `text-danger-text`, `bg-success`, `bg-success-bg`, `text-success-text`, `bg-warning`, `bg-warning-bg`, `text-warning-text`, `bg-info`, `bg-info-bg`, `text-info-text`, `bg-primary-subtle`, `bg-purple-bg`, `text-purple-text`, `bg-skeleton-base`, `bg-skeleton-highlight`, and `focus-visible:ring-focus-ring`).

## Layering & Z-Index Contract

- `z-10`: sticky table header (`TableDesktop.tsx`), toolbar (`Toolbar.tsx`), top accent bar (`Table.tsx`)
- `z-30`: modals (`BroadcastModal.tsx`, `MessageModal.tsx`, `QuickViewModal.tsx`, `ProfileNotes.tsx`, `ProfileProgress.tsx`, `ConfirmModal.tsx`)
- `z-40`: portaled/floating dropdowns & tooltips (`SearchableDropdown.tsx`, `Tooltip.tsx`)

Source-verified token compliance only; computed browser contrast, 7-width responsive matrix, and `axe-core` remain `DEFERRED_TO_HOST_RUNTIME`.
