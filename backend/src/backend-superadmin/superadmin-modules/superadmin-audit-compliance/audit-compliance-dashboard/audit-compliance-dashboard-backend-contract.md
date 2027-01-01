# audit-compliance-dashboard — Backend API Contract

## `GET /api/v1/superadmin/compliance` (`Unit 09`)
- **Auth:** Bearer JWT, `@Roles(UserRole.SUPERADMIN)`
- **Rate Limit:** `RATE_LIMIT_TIERS.AUTHENTICATED_READ`
- **Idempotency:** Not applicable (`GET`)
- **Query Params:** None (`SuperadminComplianceQueryDto`, `forbidNonWhitelisted: true` — unknown params return `400`).
- **Response (`200 OK`, `ApiSuccess<SuperadminAuditComplianceWire>`):**
  ```json
  {
    "success": true,
    "message": "Compliance overview loaded",
    "data": {
      "summary": {
        "registeredTenants": 2,
        "missingTaxDetails": 1,
        "documentsExpiring": 1,
        "openComplianceTasks": 1
      },
      "regions": [
        { "region": "Maharashtra", "registered": 1, "missing": 0, "taxRate": 18, "status": "READY" },
        { "region": "Karnataka", "registered": 0, "missing": 1, "taxRate": 18, "status": "ATTENTION" }
      ],
      "documents": [
        { "tenant": "Demo Gym", "document": "Subscription Contract", "status": "EXPIRING", "expires": "2027-01-10" },
        { "tenant": "FitLife", "document": "GST Registration", "status": "VALID", "expires": null }
      ]
    },
    "requestId": "uuid"
  }
  ```
- **RAG Mode (`?format=rag`):** `text/markdown`, zero raw GST/PII.
- **Error Codes:** `401 AUTH.TOKEN.MISSING`, `403 AUTH.ROLE.FORBIDDEN`, `400 VALIDATION.DTO.FAILED` (unknown query param).
