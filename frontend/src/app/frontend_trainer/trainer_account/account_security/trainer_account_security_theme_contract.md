# Trainer account_security — Theme Contract

Global `src/app/globals.css` remains the single design-token source (`:root`, `.dark`, `@theme inline`). This submodule consumes semantic Tailwind v4 tokens exclusively—zero hardcoded hex colors, zero opacity modifiers on semantic fills (`bg-*/10`), zero `bg-white`, zero arbitrary `[...]` utilities.

## Verified Consumed Token Inventory

| Consumed Tailwind Utility | `globals.css` Variable | Usage |
|---|---|---|
| `bg-card`, `bg-input`, `bg-overlay`, `bg-overlay-backdrop`, `bg-surface-highlight`, `bg-surface-hover` | `--bg-card`, `--bg-input`, `--bg-overlay`, `--overlay-backdrop`, `--surface-highlight`, `--surface-hover` | Main cards, password inputs, unsaved-changes dialog/backdrop, hover states |
| `bg-primary`, `bg-primary-hover`, `text-on-primary` | `--primary`, `--primary-hover`, `--text-on-primary` | Submit and not-found primary actions |
| `bg-success`, `bg-success-bg`, `text-success`, `text-success-text` | `--success`, `--success-bg`, `--success-text` | Account protection accent, strength indicator, status badges |
| `bg-warning-bg`, `text-warning`, `text-warning-text` | `--warning-bg`, `--warning`, `--warning-text` | Pending edits badge and fair strength indicator |
| `bg-info-bg`, `text-info`, `text-info-text` | `--info-bg`, `--info`, `--info-text` | Credentials protected badge, email icon, good strength indicator |
| `bg-danger`, `bg-danger-bg`, `border-danger`, `text-danger`, `text-danger-text`, `text-on-danger` | `--danger`, `--danger-bg`, `--danger-text`, `--text-on-danger` | Error banners, section ErrorBoundary fallback, inline validation errors (`text-danger-text`), leave confirm button |
| `bg-skeleton-base` | `--skeleton-base` | Loading skeletons |
| `border-border`, `border-border-input`, `ring-focus-ring` | `--border`, `--border-input`, `--focus-ring` | Card hairlines, `>=3:1` input/select borders, keyboard focus rings |
| `text-text-primary`, `text-text-secondary` | `--text-primary`, `--text-secondary` | Headings, body copy, labels, captions |
| `text-section-title` | `--font-size-section-title` | Dialog and not-found headings |
| `shadow-card`, `shadow-dialog` | `--shadow-card`, `--shadow-dialog` | Card and dialog elevation |
| `z-30` | Z-index modal/dialog layer | Unsaved-changes modal |
| `motion-safe:*`, `motion-reduce:hidden`, `duration-base` | `--duration-base` | Reduced-motion compliant transitions and spinner fallbacks |

> Note: Duplicate RBG 5 inventory blocks and stale `ring-primary` / `text-secondary` references were removed on 2026-12-22 to match actual source.
