# Members Directory — Backend Contract

## Routes (All Strictly Read-Only `GET`)
1. `GET /api/v1/admin/members/summary?branchId={uuid|'all'}&format={json|rag}`
   - Returns `ApiResponse<AdminMembersSummaryWire>`.
2. `GET /api/v1/admin/members/list?search=&status=&branchId=&expiryFilter=&expiryFrom=&expiryTo=&gender=&plan=&sortKey=&sortDir=&page=&limit=&format={json|rag}`
   - Returns `ApiResponse<AdminMemberWire[]>` with `meta: PaginationMeta`.
3. `GET /api/v1/admin/members/export?search=&status=&branchId=&expiryFilter=&expiryFrom=&expiryTo=&gender=&plan=&format={json|rag}`
   - Returns `ApiResponse<string>` containing formula-safe 7-column non-PII CSV (`ID, Name, Branch, Plan, Status, Join Date, Expiry Date`). Max `5,000` rows.
4. `GET /api/v1/admin/members/:id?format={json|rag}`
   - Returns `ApiResponse<AdminMemberWire>` with full contact details (per `forbidden.md` §2) and masked Aadhaar (`••••XXXX`).

## Consumed Reference Endpoint
- `GET /api/v1/admin/branches/fetchBranches?consumer=members` (owner: `admin-gyms/gyms-branches-directory`).

## Canonical Enums (Rule 95)
- `status`: `ACTIVE | FROZEN | EXPIRED | INACTIVE | BLACKLISTED` (query filter also accepts `ALL | PENDING`)
- `gender`: `ALL | MALE | FEMALE | OTHER`
- `expiryFilter`: `ALL | THIS_WEEK | THIS_MONTH | NEXT_MONTH | EXPIRED | CUSTOM`

## Error Codes
- `MEMBERS_DIR.AUTH.UNAUTHENTICATED` (`401`)
- `MEMBERS_DIR.ID.INVALID` (`400`)
- `MEMBERS_DIR.BRANCH_ID.INVALID` (`400`)
- `MEMBERS_DIR.EXPIRY.INVALID_RANGE` (`400`)
- `MEMBERS_DIR.EXPORT.LIMIT_EXCEEDED` (`400`)
- `MEMBERS_DIR.MEMBER.NOT_FOUND` (`404`)
- `MEMBERS_DIR.QUERY.FAILED` (`500`)
