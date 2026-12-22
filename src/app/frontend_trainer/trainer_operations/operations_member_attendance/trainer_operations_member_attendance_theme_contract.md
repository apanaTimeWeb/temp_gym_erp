# Trainer operations_member_attendance — Theme Contract

Global `globals.css` remains the single design-token source. This submodule consumes semantic Tailwind v4 tokens only: `bg-page`, `bg-card`, `bg-header`, `bg-floating`, `bg-input`, `bg-overlay`, `bg-overlay-backdrop`, `bg-popover`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `bg-skeleton-highlight`, `bg-primary`, `bg-primary-hover`, `bg-primary-subtle`, `bg-danger`, `bg-danger-bg`, `bg-info`, `bg-info-bg`, `bg-success`, `bg-success-bg`, `bg-warning`, `bg-warning-bg`, `border-border`, `border-border-input`, `border-primary`, `border-success`, `border-warning`, `border-danger`, `text-text-primary`, `text-text-secondary`, `text-text-disabled`, `text-primary-text`, `text-success-text`, `text-warning-text`, `text-danger-text`, `text-info-text`, `text-on-primary`, `text-on-success`, `text-on-danger`, `text-on-info`, `ring-focus-ring`, `shadow-card`, `shadow-dialog`, `shadow-popover`.

## Verified Consumed-Token Inventory (Unit 15 Audit)

| Category | Semantic Tailwind utilities |
|---|---|
| Surfaces | `bg-page`, `bg-card`, `bg-header`, `bg-floating`, `bg-input`, `bg-overlay`, `bg-overlay-backdrop`, `bg-popover`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `bg-skeleton-highlight` |
| Accents & status fills | `bg-primary`, `bg-primary-hover`, `bg-primary-subtle`, `bg-success`, `bg-success-bg`, `bg-warning`, `bg-warning-bg`, `bg-danger`, `bg-danger-bg`, `bg-info`, `bg-info-bg` |
| Borders & focus | `border-border`, `border-border-input`, `border-primary`, `border-success`, `border-warning`, `border-danger`, `ring-focus-ring` |
| Typography & contrast text | `text-text-primary`, `text-text-secondary`, `text-text-disabled`, `text-primary-text`, `text-success-text`, `text-warning-text`, `text-danger-text`, `text-info-text`, `text-on-primary`, `text-on-success`, `text-on-danger`, `text-on-info` |
| Elevation & scale | `shadow-card`, `shadow-dialog`, `shadow-popover`, `text-page-title`, `text-section-title`, `text-kpi` |

## Unit 15 Hygiene Corrections
- Removed duplicated RBG 5 inventory blocks from this contract.
- Removed all opacity modifiers on semantic borders/backgrounds (`border-*/30`, `border-*/35`, `border-*/40`, `bg-input/60`, `bg-header/60`, `bg-surface-highlight/40`, `text-secondary/60`), aggressive header/KPI/modal gradients (`bg-gradient-to-r`, blur glow orbs), and arbitrary dimensions/z-index (`z-[75]`, `z-[80]`, `max-h-[640px]`, `max-h-[88dvh]`, `max-h-[90vh]`, `min-w-[180px]`, `min-w-[200px]`, `min-w-[560px]`, `h-[2px]`).
- Normalized z-index layering: sticky table headers `z-10`, modals/drawers/confirm dialog `z-30`, dropdowns & tooltips `z-40`.
- Replaced bare `text-secondary`, `text-disabled`, and small-text `text-primary`/`text-success`/`text-warning`/`text-danger`/`text-info` with contrast-safe `text-text-secondary`, `text-text-disabled`, and `text-*-text` tokens across all components and `AttendanceConstants.ts`.
- Upgraded clear-search, checklist clear, dropdown options, and modal mode toggle touch targets to `min-h-11` / `min-w-11` (44×44px) and added `motion-reduce:hidden` on loading spinners.
- Host browser runtime verification (7 widths, dark/light contrast, `axe-core`, 200% zoom) remains `DEFERRED_TO_HOST_RUNTIME`.
