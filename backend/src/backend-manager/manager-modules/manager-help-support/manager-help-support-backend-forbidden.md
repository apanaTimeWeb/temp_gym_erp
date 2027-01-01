# Domain Forbidden Rules — `manager-help-support`

1. Never place business DTOs, entities, controllers, services, or repositories directly in `manager-help-support/`.
2. Never import sibling `backend-manager` or `backend-superadmin` domain modules.
3. Never accept client-supplied `senderRole` values on reply mutations.
4. Never allow replies or edits on `CLOSED` support tickets.
5. Never alter applied migrations or bypass `TENANT_DB` soft-delete filtering.
