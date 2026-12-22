# superadmin_audit_compliance_dashboard — Forbidden Patterns

1. **Rule 11 strict 1:1 API ownership:** Keep only `/superadmin/compliance` (`SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_API.BASE`). Cross-module links (`GYMS_DIRECTORY`, `GLOBAL_AUDIT_OVERVIEW`) must live strictly under `SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_ROUTES`, never hardcoded in TSX.
2. **No hardcoded raw colors, slate classes, gradients, or opacity modifiers:** Consume only semantic tokens from `globals.css`.
3. **No raw `new Date()` or inline JSX IIFEs:** Use `formatComplianceDate` / `formatComplianceNumber` / `formatCompliancePercentage`.
4. **No unlayered 5xx error leakage:** Surface 4xx `SuperadminAuditComplianceDashboardDomainError` messages cleanly while falling back to `ui.compliance_data_could_not_be_loaded_3c341c06` for 5xx/network faults.
5. **No relative imports (`../`, `./`), `: any`, `@ts-ignore`, barrels, or `console.*`:** Always use `@/` imports and non-PII `@/lib/logger`.
