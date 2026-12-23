// RESPONSIBILITY: Validates empty query contract on GET /api/v1/superadmin/compliance rejecting unknown params (Rules 3, 28, 37).
// FLOW: HTTP query string -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> QueryController.

/** Empty strict query DTO rejecting unexpected query parameters via forbidNonWhitelisted. */
export class SuperadminComplianceQueryDto {}
