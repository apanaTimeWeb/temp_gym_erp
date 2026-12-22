# Trainer operations_weekly_availability — Theme Contract

Global `globals.css` remains the single design-token source. This submodule consumes semantic Tailwind v4 tokens exposed by `@theme inline` (`bg-page`, `bg-card`, `bg-input`, `bg-overlay`, `bg-popover`, `bg-primary`, `bg-primary-subtle`, `bg-danger-bg`, `bg-warning-bg`, `bg-success-bg`, `bg-info-bg`, `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-danger-text`, `text-warning-text`, `text-success-text`, `text-info-text`, `text-on-primary`, `text-on-danger`, `text-on-info`, `border-border`, `border-border-input`, `border-primary`, and `focus-visible:ring-focus-ring`).

## Elevation and Z-Index Hierarchy

- Accent top bar in `TrainerOperationsWeeklyAvailabilityMain.tsx`: solid `h-0.5 bg-primary` (no gradients in authenticated ERP).
- Confirm dialog overlay (`TrainerInfrastructureConfirmModal`): `z-30` with `bg-overlay-backdrop` and `shadow-dialog`.
- Tooltip overlay (`TrainerInfrastructureTooltip`): `z-40` with `bg-popover` and `shadow-popover`.
- Time inputs and unchecked controls use `border-border-input` for WCAG 2.2 AA 3:1 UI border contrast; no hardcoded `dark:[color-scheme:dark]` overrides.
- All animations and transitions are gated with `motion-safe:`; loading spinners include `motion-reduce:hidden`.

## Verified Consumed-Token Inventory (Deduplicated — Unit 17 Audit)

| Consumed Tailwind utility | `globals.css` mapping |
|---|---|
| `bg-card` | `--bg-card` |
| `bg-danger` | `--danger` |
| `bg-danger-bg` | `--danger-bg` |
| `bg-floating` | `--bg-floating` |
| `bg-header` | `--bg-header` |
| `bg-info` | `--info` |
| `bg-info-bg` | `--info-bg` |
| `bg-input` | `--bg-input` |
| `bg-overlay` | `--bg-overlay` |
| `bg-overlay-backdrop` | `--overlay-backdrop` |
| `bg-popover` | `--bg-popover` |
| `bg-primary` | `--primary` |
| `bg-primary-hover` | `--primary-hover` |
| `bg-primary-subtle` | `--primary-subtle` |
| `bg-skeleton-base` | `--skeleton-base` |
| `bg-skeleton-highlight` | `--skeleton-highlight` |
| `bg-success-bg` | `--success-bg` |
| `bg-surface-highlight` | `--surface-highlight` |
| `bg-surface-hover` | `--surface-hover` |
| `bg-warning-bg` | `--warning-bg` |
| `border-border` | `--border` |
| `border-border-input` | `--border-input` |
| `border-primary` | `--primary` |
| `ring-focus-ring` | `--focus-ring` |
| `shadow-card` | `--shadow-card` |
| `shadow-dialog` | `--shadow-dialog` |
| `shadow-popover` | `--shadow-popover` |
| `text-danger-text` | `--danger-text` |
| `text-info-text` | `--info-text` |
| `text-on-danger` | `--text-on-danger` |
| `text-on-info` | `--text-on-info` |
| `text-on-primary` | `--text-on-primary` |
| `text-primary-text` | `--primary-text` |
| `text-section-title` | `--font-size-section-title` |
| `text-success-text` | `--success-text` |
| `text-text-primary` | `--text-primary` |
| `text-text-secondary` | `--text-secondary` |
| `text-warning-text` | `--warning-text` |

Dark palette is default gold/soft black; light mode works through semantic tokens. No raw hex/RGB colors, arbitrary z-index values, opacity modifiers on semantic backgrounds/borders, or gradients remain in this submodule source. Browser-level contrast, 7-width responsive, and `axe-core` checks remain `DEFERRED_TO_HOST_RUNTIME`.
