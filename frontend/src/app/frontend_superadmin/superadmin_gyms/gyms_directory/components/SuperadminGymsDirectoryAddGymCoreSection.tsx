'use client';

import React from 'react';
import { Eye, EyeOff, Sparkles, Copy, Check, AlertCircle } from 'lucide-react';
import { formatAadhaar } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/utils/SuperadminGymsDirectoryValidators';
import { SuperadminGymsDirectoryPasswordStrengthBar } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/components/SuperadminGymsDirectoryPasswordStrengthBar';
import type { PasswordValidationResult } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/utils/SuperadminGymsDirectoryValidators';

export interface SuperadminGymsDirectoryAddGymCoreSectionProps {
  gymName: string; setGymName: (val: string) => void; gymNameInputRef: React.RefObject<HTMLInputElement | null>;
  tenantSlug: string; setTenantSlug: (val: string) => void;
  ownerName: string; setOwnerName: (val: string) => void; ownerNameInputRef: React.RefObject<HTMLInputElement | null>;
  adminEmail: string; setAdminEmail: (val: string) => void; adminEmailInputRef: React.RefObject<HTMLInputElement | null>;
  isCheckingEmail: boolean; emailExistsError: string | null;
  phone: string; setPhone: (val: string) => void; phoneInputRef: React.RefObject<HTMLInputElement | null>;
  rawAadhaar: string; setRawAadhaar: (val: string) => void; aadhaarInputRef: React.RefObject<HTMLInputElement | null>;
  temporaryPassword: string; setTemporaryPassword: (val: string) => void; temporaryPasswordInputRef: React.RefObject<HTMLInputElement | null>;
  showPassword: boolean; setShowPassword: (val: boolean) => void; copiedPassword: boolean;
  passwordResult: PasswordValidationResult; handleGeneratePassword: () => void; handleCopyPassword: () => void;
  isProvisioning: boolean; provisioningDone: boolean;
  errors: { [key: string]: string | undefined }; touched: { [key: string]: boolean }; handleBlur: (field: string) => void;
}

export function SuperadminGymsDirectoryAddGymCoreSection({
  gymName, setGymName, gymNameInputRef, tenantSlug, setTenantSlug,
  ownerName, setOwnerName, ownerNameInputRef, adminEmail, setAdminEmail, adminEmailInputRef,
  isCheckingEmail, emailExistsError, phone, setPhone, phoneInputRef,
  rawAadhaar, setRawAadhaar, aadhaarInputRef, temporaryPassword, setTemporaryPassword, temporaryPasswordInputRef,
  showPassword, setShowPassword, copiedPassword, passwordResult,
  handleGeneratePassword, handleCopyPassword, isProvisioning, provisioningDone,
  errors, touched, handleBlur,
}: SuperadminGymsDirectoryAddGymCoreSectionProps) {
  return (
    <div>
      <h2 className="text-sm font-bold text-text-primary uppercase tracking-wider mb-4 border-b border-border pb-2">
        Core Facility & Owner Details
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Gym Name (*) */}
        <div>
          <label htmlFor="provision-gym-name" className="block text-sm font-semibold text-text-secondary mb-1">
            Gym Name <span className="text-danger-text">*</span>
          </label>
          <input
            ref={gymNameInputRef}
            id="provision-gym-name"
            type="text"
            value={gymName}
            onChange={(e) => setGymName(e.target.value)}
            onBlur={() => handleBlur('gymName')}
            placeholder="e.g. Titan Strength Club"
            disabled={isProvisioning || provisioningDone}
            className="w-full min-h-11 bg-card border border-border text-text-primary rounded-lg px-4 py-2 text-sm placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          {touched.gymName && errors.gymName && (
            <p className="text-xs text-danger-text mt-1 flex items-center gap-1">
              <AlertCircle size={12} /> {errors.gymName}
            </p>
          )}
        </div>

        {/* Workspace Slug */}
        <div>
          <label htmlFor="provision-tenant-slug" className="block text-sm font-semibold text-text-secondary mb-1">
            Tenant Subdomain / Slug <span className="text-xs font-normal text-text-secondary">(Optional)</span>
          </label>
          <div className="flex rounded-lg border border-border bg-card overflow-hidden focus-within:ring-2 focus-within:ring-focus-ring">
            <input
              id="provision-tenant-slug"
              type="text"
              value={tenantSlug}
              onChange={(e) => setTenantSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              onBlur={() => handleBlur('tenantSlug')}
              placeholder="e.g. titancore"
              disabled={isProvisioning || provisioningDone}
              className="flex-1 min-h-11 bg-transparent px-4 py-2 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none font-mono"
            />
            <span className="bg-surface-highlight px-3 py-2 text-xs text-text-secondary flex items-center border-s border-border select-none font-mono">
              .gymsmart360.com
            </span>
          </div>
          {touched.tenantSlug && errors.tenantSlug && (
            <p className="text-xs text-danger-text mt-1 flex items-center gap-1">
              <AlertCircle size={12} /> {errors.tenantSlug}
            </p>
          )}
        </div>

        {/* Owner Name (*) */}
        <div>
          <label htmlFor="provision-owner-name" className="block text-sm font-semibold text-text-secondary mb-1">
            Owner Name <span className="text-danger-text">*</span>
          </label>
          <input
            ref={ownerNameInputRef}
            id="provision-owner-name"
            type="text"
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            onBlur={() => handleBlur('ownerName')}
            placeholder="e.g. John Doe"
            disabled={isProvisioning || provisioningDone}
            className="w-full min-h-11 bg-card border border-border text-text-primary rounded-lg px-4 py-2 text-sm placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          {touched.ownerName && errors.ownerName && (
            <p className="text-xs text-danger-text mt-1 flex items-center gap-1">
              <AlertCircle size={12} /> {errors.ownerName}
            </p>
          )}
        </div>

        {/* Admin Email (*) */}
        <div>
          <label htmlFor="provision-admin-email" className="block text-sm font-semibold text-text-secondary mb-1">
            Admin Email <span className="text-danger-text">*</span>
          </label>
          <div className="relative">
            <input
              ref={adminEmailInputRef}
              id="provision-admin-email"
              type="email"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              onBlur={() => handleBlur('adminEmail')}
              placeholder="admin@titangym.com"
              disabled={isProvisioning || provisioningDone}
              className="w-full min-h-11 bg-card border border-border text-text-primary rounded-lg px-4 py-2 text-sm placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {isCheckingEmail && (
              <span className="absolute end-3 top-1/2 -translate-y-1/2 text-xs text-text-secondary">
                Checking...
              </span>
            )}
          </div>
          {touched.adminEmail && errors.adminEmail && (
            <p className="text-xs text-danger-text mt-1 flex items-center gap-1">
              <AlertCircle size={12} /> {errors.adminEmail}
            </p>
          )}
          {emailExistsError && !errors.adminEmail && (
            <p className="text-xs text-danger-text mt-1 flex items-center gap-1">
              <AlertCircle size={12} /> {emailExistsError}
            </p>
          )}
        </div>

        {/* Phone (*) */}
        <div>
          <label htmlFor="provision-phone" className="block text-sm font-semibold text-text-secondary mb-1">
            Phone Number <span className="text-danger-text">*</span>
          </label>
          <input
            ref={phoneInputRef}
            id="provision-phone"
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            onBlur={() => handleBlur('phone')}
            placeholder="+91 98765 43210"
            disabled={isProvisioning || provisioningDone}
            className="w-full min-h-11 bg-card border border-border text-text-primary rounded-lg px-4 py-2 text-sm placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          {touched.phone && errors.phone && (
            <p className="text-xs text-danger-text mt-1 flex items-center gap-1">
              <AlertCircle size={12} /> {errors.phone}
            </p>
          )}
        </div>

        {/* Aadhaar Number (Optional) */}
        <div>
          <label htmlFor="provision-aadhaar" className="block text-sm font-semibold text-text-secondary mb-1">
            Aadhaar Number <span className="font-normal text-text-secondary">(Optional)</span>
          </label>
          <input
            ref={aadhaarInputRef}
            id="provision-aadhaar"
            type="text"
            value={formatAadhaar(rawAadhaar)}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
              setRawAadhaar(digits);
            }}
            onBlur={() => handleBlur('rawAadhaar')}
            placeholder="XXXX XXXX XXXX"
            maxLength={14}
            disabled={isProvisioning || provisioningDone}
            className="w-full min-h-11 bg-card border border-border text-text-primary rounded-lg px-4 py-2 text-sm placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring font-mono"
          />
          {touched.rawAadhaar && errors.rawAadhaar && (
            <p className="text-xs text-danger-text mt-1 flex items-center gap-1">
              <AlertCircle size={12} /> {errors.rawAadhaar}
            </p>
          )}
        </div>

        {/* Temporary Password (*) */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="provision-password" className="text-sm font-semibold text-text-secondary">
              Temporary Password <span className="text-danger-text">*</span>
            </label>
            <button
              type="button"
              onClick={handleGeneratePassword}
              disabled={isProvisioning || provisioningDone}
              className="text-xs text-text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Sparkles size={12} /> Generate
            </button>
          </div>
          <div className="relative">
            <input
              ref={temporaryPasswordInputRef}
              id="provision-password"
              type={showPassword ? 'text' : 'password'}
              value={temporaryPassword}
              onChange={(e) => setTemporaryPassword(e.target.value)}
              onBlur={() => handleBlur('temporaryPassword')}
              placeholder="Min 10 chars (upper, lower, num, sym)"
              disabled={isProvisioning || provisioningDone}
              className="w-full min-h-11 bg-card border border-border text-text-primary rounded-lg px-4 py-2 pe-20 text-sm placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring font-mono"
            />
            <div className="absolute end-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {temporaryPassword && (
                <button
                  type="button"
                  onClick={handleCopyPassword}
                  title="Copy Password"
                  className="p-1.5 text-text-secondary hover:text-text-primary rounded"
                >
                  {copiedPassword ? <Check size={14} className="text-success-text" /> : <Copy size={14} />}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="p-1.5 text-text-secondary hover:text-text-primary rounded"
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          {/* Password Strength Meter */}
          {temporaryPassword && (
            <SuperadminGymsDirectoryPasswordStrengthBar passwordResult={passwordResult} />
          )}

          {touched.temporaryPassword && errors.temporaryPassword && (
            <p className="text-xs text-danger-text mt-1 flex items-center gap-1">
              <AlertCircle size={12} /> {errors.temporaryPassword}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default SuperadminGymsDirectoryAddGymCoreSection;
