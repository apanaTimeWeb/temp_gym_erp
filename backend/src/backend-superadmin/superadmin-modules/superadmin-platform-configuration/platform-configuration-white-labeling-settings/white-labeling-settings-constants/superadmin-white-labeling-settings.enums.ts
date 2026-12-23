// RESPONSIBILITY: Enum declarations owned by platform-configuration-white-labeling-settings (Rule 95).
// FLOW: Entity/Domain/DTO/Repository -> shared domain lifecycle enums.

/** DB verification lifecycle states matching plat_domain_status_enum. */
export enum PlatformDomainStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  FAILED = 'FAILED',
  DISABLED = 'DISABLED',
}

/** DB SSL certificate states matching plat_domain_ssl_status_enum. */
export enum PlatformDomainSslStatus {
  PENDING = 'PENDING',
  ISSUED = 'ISSUED',
  FAILED = 'FAILED',
}
