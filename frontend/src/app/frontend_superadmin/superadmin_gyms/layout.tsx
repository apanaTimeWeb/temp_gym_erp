"use client";

import type { ReactNode } from 'react';

/** Domain shell for gyms; navigation stays in the Superadmin sidebar and gym-detail back action. */
export default function SuperadminGymsDomainLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <>{children}</>;
}
