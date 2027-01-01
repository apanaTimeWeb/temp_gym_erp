# Admin Gyms Comparison Theme Contract

## Exact Global Tokens Consumed
- `--bg-card`
- `--bg-input`
- `--bg-page`
- `--border`
- `--border-focus`
- `--danger-bg`
- `--danger-text`
- `--focus-ring`
- `--info`
- `--info-bg`
- `--info-text`
- `--primary`
- `--primary-hover`
- `--primary-subtle`
- `--shadow-card`
- `--skeleton-base`
- `--success-bg`
- `--success-text`
- `--surface-highlight`
- `--surface-hover`
- `--text-on-primary`
- `--text-primary`
- `--text-secondary`
- `--warning-bg`
- `--warning-text`

## UI & Accessibility Rules
- Zero raw hex, `rgb(...)`, `rgba(...)`, inline `style={{}}`, or Tailwind palette color classes (`slate-*`, `amber-*`, etc.).
- Opaque sticky table cells use `bg-card` / `bg-input`; bar charts use semantic `<svg>` fills (`fill-primary`, `fill-info`).
- Touch targets >= 44x44px (`min-h-11 min-w-11`), logical spacing (`start`/`end`/`ps`/`pe`/`text-start`), `focus-visible:ring-focus-ring`, and `motion-safe:` animation prefixes.
