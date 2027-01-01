# Trainer Members — Trainer Notes — Theme Contract

Global authority: `WEB_FRONTEND_UI_UX_DESIGN.md` with `WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md` precedence.

Values are owned exclusively by host `globals.css` + `@theme inline` mapping. Fonts: `Inter` via `next/font`. Responsive mobile-first 320px to desktop, touch targets ≥44px, `motion-safe:` transitions with `motion-reduce:hidden` spinner fallbacks, WCAG 2.2 AA focus (`focus-visible:ring-focus-ring`), zero raw hex/RGB/opacity modifiers.

## Verified consumed-token inventory

| Consumed Tailwind utility | `globals.css` mapping |
|---|---|
| `bg-card` / `bg-input` / `bg-overlay` / `bg-overlay-backdrop` | `--bg-card` / `--bg-input` / `--bg-overlay` / `--overlay-backdrop` |
| `bg-danger` / `bg-danger-bg` / `bg-info-bg` / `bg-success-bg` / `bg-warning-bg` | `--danger` / `--danger-bg` / `--info-bg` / `--success-bg` / `--warning-bg` |
| `bg-primary` / `bg-primary-hover` / `bg-surface-hover` | `--primary` / `--primary-hover` / `--surface-hover` |
| `bg-skeleton-base` | `--skeleton-base` |
| `border-border` / `border-border-input` / `border-danger` | `--border` / `--border-input` / `--danger` |
| `shadow-card` / `shadow-dialog` | `--shadow-card` / `--shadow-dialog` |
| `text-danger-text` / `text-info-text` / `text-success-text` / `text-warning-text` | `--danger-text` / `--info-text` / `--success-text` / `--warning-text` |
| `text-on-danger` / `text-on-primary` | `--text-on-danger` / `--text-on-primary` |
| `text-page-title` / `text-section-title` | `--font-size-page-title` / `--font-size-section-title` |
| `text-primary` / `text-primary-text` | `--primary` / `--primary-text` |
| `text-text-primary` / `text-text-secondary` | `--text-primary` / `--text-secondary` |

## Layering & Z-Index Contract

- `z-30`: alert dialogs (`TrainerMembersTrainerNotesConfirmDialogs.tsx`)

Source-verified token compliance only; computed browser contrast, 7-width responsive matrix, and `axe-core` remain `DEFERRED_TO_HOST_RUNTIME`.
