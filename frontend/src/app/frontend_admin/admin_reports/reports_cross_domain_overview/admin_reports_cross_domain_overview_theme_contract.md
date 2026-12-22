# Admin Reports Cross-Domain Overview — Theme Contract

## Exact Global Tokens Used by Current Production TSX
- `--bg-page`
- `--bg-card`
- `--bg-surface-highlight`
- `--bg-surface-hover`
- `--border`
- `--chart-primary`
- `--chart-success`
- `--chart-danger`
- `--chart-info`
- `--chart-grid`
- `--danger-bg`
- `--danger-text`
- `--focus-ring`
- `--font-size-page-title`
- `--info-text`
- `--primary`
- `--primary-hover`
- `--primary-subtle`
- `--primary-text`
- `--shadow-card`
- `--skeleton-base`
- `--success-bg`
- `--success-text`
- `--text-on-primary`
- `--text-primary`
- `--text-secondary`

## Responsive & Accessibility Contract
- Header actions wrap cleanly without horizontal overflow (`320px..1920px`).
- All interactive controls meet `min-h-11 min-w-11` touch targets and `focus-visible:ring-focus-ring`.
- Icons include `aria-hidden="true"`; branch progress bars use semantic native `<progress>` without inline `style={{}}`.
- Dynamic chart loads via `next/dynamic` (`react-apexcharts`, `ssr: false`) using CSS chart tokens and disabled animations.
