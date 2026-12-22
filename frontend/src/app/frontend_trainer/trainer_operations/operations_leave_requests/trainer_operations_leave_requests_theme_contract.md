# Trainer operations_leave_requests — Theme Contract

Global `globals.css` remains the single design-token source. This submodule consumes semantic Tailwind v4 tokens only: `bg-page`, `bg-card`, `bg-header`, `bg-input`, `bg-overlay`, `bg-overlay-backdrop`, `bg-popover`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `bg-skeleton-highlight`, `bg-primary`, `bg-primary-hover`, `bg-primary-subtle`, `bg-danger`, `bg-danger-bg`, `bg-info`, `bg-info-bg`, `bg-success-bg`, `bg-warning-bg`, `border-border`, `border-border-input`, `border-primary`, `border-success`, `border-warning`, `border-danger`, `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-success-text`, `text-warning-text`, `text-danger-text`, `text-info-text`, `text-on-primary`, `text-on-danger`, `text-on-info`, `ring-focus-ring`, `shadow-card`, `shadow-dialog`, `shadow-popover`.

## Verified Consumed-Token Inventory (Unit 14 Audit)

| Consumed Tailwind utility | `globals.css` mapping |
|---|---|
| `bg-card`, `bg-header`, `bg-input`, `bg-overlay`, `bg-overlay-backdrop`, `bg-page`, `bg-popover` | `--bg-card`, `--bg-header`, `--bg-input`, `--bg-overlay`, `--overlay-backdrop`, `--bg-page`, `--bg-popover` |
| `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `bg-skeleton-highlight` | `--surface-highlight`, `--surface-hover`, `--skeleton-base`, `--skeleton-highlight` |
| `bg-primary`, `bg-primary-hover`, `bg-primary-subtle`, `bg-danger`, `bg-danger-bg`, `bg-info`, `bg-info-bg`, `bg-success-bg`, `bg-warning-bg` | `--primary`, `--primary-hover`, `--primary-subtle`, `--danger`, `--danger-bg`, `--info`, `--info-bg`, `--success-bg`, `--warning-bg` |
| `border-border`, `border-border-input`, `border-primary`, `border-success`, `border-warning`, `border-danger` | `--border`, `--border-input`, `--primary`, `--success`, `--warning`, `--danger` |
| `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-success-text`, `text-warning-text`, `text-danger-text`, `text-info-text` | `--text-primary`, `--text-secondary`, `--primary-text`, `--success-text`, `--warning-text`, `--danger-text`, `--info-text` |
| `text-on-primary`, `text-on-danger`, `text-on-info` | `--text-on-primary`, `--text-on-danger`, `--text-on-info` |
| `ring-focus-ring`, `shadow-card`, `shadow-dialog`, `shadow-popover` | `--focus-ring`, `--shadow-card`, `--shadow-dialog`, `--shadow-popover` |
| `text-page-title`, `text-section-title`, `text-kpi` | `--font-size-page-title`, `--font-size-section-title`, `--font-size-kpi` |

## Unit 14 Hygiene Corrections
- Removed duplicate RBG 5 inventory blocks from this contract.
- Eliminated all opacity modifiers on semantic borders/backgrounds (`border-danger/30`, `border-*/35`, `hover:bg-*/20`, `bg-input/60`, `bg-header/60`), aggressive header/modal gradients (`bg-gradient-to-r`), arbitrary dimensions/z-index (`h-[2px]`, `max-h-[640px]`, `max-h-[88dvh]`, `sm:min-w-[200px]`, `dark:[color-scheme:dark]`), and inline `style={{ width }}` on the quota progressbar (replaced with semantic `<svg viewBox="0 0 100 1">`).
- Normalized z-index layering: sticky table header `z-10`, modals/drawers/confirm dialog `z-30`, tooltips `z-40`.
- Upgraded clear-search button touch target to `min-w-11 min-h-11` (44×44px) and added `motion-reduce:hidden` fallback on `Loader2` / refresh spinners.
- Replaced shorthand `text-secondary` and small-text `text-primary`/`text-danger`/`text-success`/`text-warning`/`text-info` with contrast-safe `text-text-secondary` and `text-*-text` tokens.
- Host browser runtime verification (7 widths, dark/light contrast, `axe-core`, 200% zoom) remains `DEFERRED_TO_HOST_RUNTIME`.
