'use client';

import React from 'react';

export interface SuperadminGymsDirectoryAddGymTaxSectionProps {
  address: string;
  setAddress: (val: string) => void;
  city: string;
  setCity: (val: string) => void;
  state: string;
  setState: (val: string) => void;
  postalCode: string;
  setPostalCode: (val: string) => void;
  gstNumber: string;
  setGstNumber: (val: string) => void;
  sendWelcomeEmail: boolean;
  setSendWelcomeEmail: (val: boolean) => void;
  isProvisioning: boolean;
  provisioningDone: boolean;
}

export function SuperadminGymsDirectoryAddGymTaxSection({
  address,
  setAddress,
  city,
  setCity,
  state,
  setState,
  postalCode,
  setPostalCode,
  gstNumber,
  setGstNumber,
  sendWelcomeEmail,
  setSendWelcomeEmail,
  isProvisioning,
  provisioningDone,
}: SuperadminGymsDirectoryAddGymTaxSectionProps) {
  return (
    <div>
      <h2 className="text-sm font-bold text-text-primary uppercase tracking-wider mb-4 border-b border-border pb-2">
        Location & Tax Details
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Street Address */}
        <div className="sm:col-span-2">
          <label htmlFor="provision-address" className="block text-sm font-semibold text-text-secondary mb-1">
            Facility Street Address
          </label>
          <input
            id="provision-address"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="e.g. 101 Fitness Boulevard, Andheri West"
            disabled={isProvisioning || provisioningDone}
            className="w-full min-h-11 bg-card border border-border text-text-primary rounded-lg px-4 py-2 text-sm placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>

        <div>
          <label htmlFor="provision-city" className="block text-sm font-semibold text-text-secondary mb-1">
            City
          </label>
          <input
            id="provision-city"
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Mumbai"
            disabled={isProvisioning || provisioningDone}
            className="w-full min-h-11 bg-card border border-border text-text-primary rounded-lg px-4 py-2 text-sm placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>

        <div>
          <label htmlFor="provision-state" className="block text-sm font-semibold text-text-secondary mb-1">
            State
          </label>
          <input
            id="provision-state"
            type="text"
            value={state}
            onChange={(e) => setState(e.target.value)}
            placeholder="e.g. Maharashtra"
            disabled={isProvisioning || provisioningDone}
            className="w-full min-h-11 bg-card border border-border text-text-primary rounded-lg px-4 py-2 text-sm placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>

        <div>
          <label htmlFor="provision-postal" className="block text-sm font-semibold text-text-secondary mb-1">
            Postal / PIN Code
          </label>
          <input
            id="provision-postal"
            type="text"
            value={postalCode}
            onChange={(e) => setPostalCode(e.target.value.replace(/[^0-9a-zA-Z -]/g, '').slice(0, 10))}
            placeholder="e.g. 400053"
            disabled={isProvisioning || provisioningDone}
            className="w-full min-h-11 bg-card border border-border text-text-primary rounded-lg px-4 py-2 text-sm placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring font-mono"
          />
        </div>

        <div>
          <label htmlFor="provision-gst" className="block text-sm font-semibold text-text-secondary mb-1">
            GSTIN / Tax ID
          </label>
          <input
            id="provision-gst"
            type="text"
            value={gstNumber}
            onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
            placeholder="27ABCDE1234F1Z5"
            disabled={isProvisioning || provisioningDone}
            className="w-full min-h-11 bg-card border border-border text-text-primary rounded-lg px-4 py-2 text-sm placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring uppercase font-mono"
          />
        </div>
      </div>

      {/* Send Welcome Email Checkbox */}
      <div className="mt-4">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={sendWelcomeEmail}
            onChange={(e) => setSendWelcomeEmail(e.target.checked)}
            disabled={isProvisioning || provisioningDone}
            className="rounded border-border text-text-primary focus:ring-focus-ring"
          />
          <span className="text-sm text-text-secondary">
            Send welcome onboarding email with login credentials to admin email
          </span>
        </label>
      </div>
    </div>
  );
}

export default SuperadminGymsDirectoryAddGymTaxSection;
