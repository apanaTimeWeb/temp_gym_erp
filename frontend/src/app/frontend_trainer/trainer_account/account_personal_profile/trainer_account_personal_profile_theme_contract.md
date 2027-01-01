# Trainer account_personal_profile — Theme Contract

Global `globals.css` remains the single design-token source. This submodule consumes semantic Tailwind v4 tokens (`bg-page`, `bg-card`, `bg-input`, `bg-overlay`, `bg-overlay-backdrop`, `bg-popover`, `bg-primary`, `bg-primary-hover`, `bg-primary-subtle`, `bg-surface-hover`, `bg-surface-highlight`, `bg-skeleton-base`, `bg-skeleton-highlight`, `bg-danger`, `bg-danger-bg`, `bg-success-bg`, `bg-warning-bg`, `bg-info`, `bg-info-bg`, `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-danger-text`, `text-success-text`, `text-warning-text`, `text-info-text`, `text-on-primary`, `text-on-danger`, `text-on-info`, `text-chart-secondary`, `border-border`, `border-border-input`, `border-danger`, `border-primary`, and `focus-visible:ring-focus-ring`). Dark palette is default gold/soft black; light mode works through semantic tokens. No hardcoded raw hex/RGB colors, opacity-modifier semantic backgrounds, or inline styles are used.

## Verified Consumed-Token Inventory (Deduplicated 2026-12-29)

| Consumed Tailwind utility | `globals.css` mapping |
|---|---|
| `bg-card` | `--bg-card` |
| `bg-danger` | `--danger` |
| `bg-danger-bg` | `--danger-bg` |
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
| `bg-warning` | `--warning` |
| `bg-warning-bg` | `--warning-bg` |
| `border-border` | `--border` |
| `border-border-input` | `--border-input` |
| `border-danger` | `--danger` |
| `border-primary` | `--primary` |
| `ring-focus-ring` | `--focus-ring` |
| `shadow-card` | `--shadow-card` |
| `shadow-dialog` | `--shadow-dialog` |
| `shadow-popover` | `--shadow-popover` |
| `text-chart-secondary` | `--chart-secondary` |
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

## Z-Index Hierarchy & Motion Notes
- Modal/dialog backdrop: `z-30` (`TrainerAccountPersonalProfileTrainerInfrastructureConfirmModal.tsx`).
- Tooltip popover: `z-40` (`TrainerAccountPersonalProfileTrainerInfrastructureTooltip.tsx` — updated 2026-12-29 from `z-30`).
- All transitions, hover scales, and loading spinners use `motion-safe:` (with `motion-reduce:hidden` fallback on `Loader2`).
- Keyboard navigation, labels, focus trap/restore, 44x44px touch targets (`min-h-11`), and responsive layouts (320–1920px) are source-aligned; live browser WCAG 2.2 AA audit remains `DEFERRED_TO_HOST_RUNTIME`.
