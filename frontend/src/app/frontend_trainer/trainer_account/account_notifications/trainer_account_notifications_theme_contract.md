# Trainer account_notifications — Theme Contract

Global `src/app/globals.css` remains the single design-token source (`:root`, `.dark`, `@theme inline`). This submodule consumes semantic Tailwind v4 tokens exclusively—zero hardcoded hex colors, zero opacity modifiers on semantic fills (`bg-*/10`), zero `bg-white`, zero `*-slate-*`, zero `shadow-sm`, and zero arbitrary `[...]` styles.

## Verified Consumed Token Inventory

| Consumed Tailwind Utility | `globals.css` Variable | Usage |
|---|---|---|
| `bg-card`, `bg-input`, `bg-surface-highlight`, `bg-surface-hover` | `--bg-card`, `--bg-input`, `--surface-highlight`, `--surface-hover` | Container cards, search inputs, filter bars, unread/hover rows |
| `bg-primary`, `bg-primary-hover`, `bg-primary-subtle`, `text-on-primary`, `text-primary-text` | `--primary`, `--primary-hover`, `--primary-subtle`, `--text-on-primary`, `--primary-text` | Active filter pills, retry/navigation CTAs, accessible links |
| `bg-info-bg`, `border-info`, `text-info-text` | `--info-bg`, `--info`, `--info-text` | Notification center badge, refresh CTA, Member category |
| `bg-success-bg`, `border-success`, `text-success-text` | `--success-bg`, `--success`, `--success-text` | Live sync status, Workout category, mark-as-read actions |
| `bg-warning-bg`, `border-warning`, `text-warning-text`, `bg-warning` | `--warning-bg`, `--warning`, `--warning-text` | Offline banner, unread indicator, Attendance category |
| `bg-purple-bg`, `text-purple-text` | `--purple-bg`, `--purple-text` | System notification badge/card |
| `bg-danger-bg`, `bg-danger`, `border-danger`, `text-danger-text`, `text-on-danger` | `--danger-bg`, `--danger`, `--danger-text`, `--text-on-danger` | Error alert banners and route error retry actions |
| `border-border`, `border-border-input`, `border-focus`, `ring-focus-ring` | `--border`, `--border-input`, `--border-focus`, `--focus-ring` | Card hairline borders, `>= 3:1` input borders, keyboard focus rings |
| `text-text-primary`, `text-text-secondary` | `--text-primary`, `--text-secondary` | Headings, body text, timestamps, metadata |
| `text-page-title`, `text-section-title`, `text-kpi`, `text-body`, `text-caption`, `text-badge` | `--font-size-*` | Canonical typography scale |
| `shadow-card`, `shadow-dialog` | `--shadow-card`, `--shadow-dialog` | Card and error-dialog elevation |
| `motion-safe:*`, `duration-fast`, `duration-base` | `--duration-fast`, `--duration-base` | Reduced-motion compliant micro-interactions |
