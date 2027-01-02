'use client';

import { useState, useRef, useMemo, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';
import { tenantService } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/services/SuperadminGymsDirectoryTenantService';
import { validatePassword, generateStrongPassword } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/utils/SuperadminGymsDirectoryValidators';
import { computeAddGymExpiryDate, validateAddGymField, buildCreateTenantPayload } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/utils/SuperadminGymsDirectoryAddGymValidation';
import { INITIAL_PROVISION_STEPS } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/components/SuperadminGymsDirectoryAddGymConsole';
import { useSuperadminGymsDirectoryUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/hooks/useSuperadminGymsDirectoryUnsavedChangesGuard';
import { resolveSuperadminGymsDirectoryFeedback } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/utils/SuperadminGymsDirectoryFeedback';

export function useSuperadminGymsDirectoryProvisionForm() {
  const t = useTranslations('superadmin_gyms');
  const [gymName, setGymName] = useState(''), [tenantSlug, setTenantSlug] = useState(''), [ownerName, setOwnerName] = useState('');
  const [adminEmail, setAdminEmail] = useState(''), [phone, setPhone] = useState(''), [temporaryPassword, setTemporaryPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [planId, setPlanId] = useState(''), [memberCount, setMemberCount] = useState<number>(50);
  const [startType, setStartType] = useState<'TRIAL' | 'PAID'>('TRIAL'), [trialDays, setTrialDays] = useState<number>(14);
  const [startDate, setStartDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [currency, setCurrency] = useState('INR'), [timezone, setTimezone] = useState('Asia/Kolkata');
  const [address, setAddress] = useState(''), [city, setCity] = useState(''), [state, setState] = useState(''), [postalCode, setPostalCode] = useState('');
  const [gstNumber, setGstNumber] = useState(''), [rawAadhaar, setRawAadhaar] = useState(''), [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(true);

  const [errors, setErrors] = useState<{ [key: string]: string | undefined }>({});
  const [touched, setTouched] = useState<{ [key: string]: boolean }>({});

  const [isProvisioning, setIsProvisioning] = useState(false), [provisioningDone, setProvisioningDone] = useState(false), [provisioningFailed, setProvisioningFailed] = useState(false);
  const [steps, setSteps] = useState(INITIAL_PROVISION_STEPS), [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  const provisionKeyRef = useRef<{ sig: string; key: string } | null>(null);

  const gymNameInputRef = useRef<HTMLInputElement>(null), ownerNameInputRef = useRef<HTMLInputElement>(null);
  const adminEmailInputRef = useRef<HTMLInputElement>(null), phoneInputRef = useRef<HTMLInputElement>(null);
  const temporaryPasswordInputRef = useRef<HTMLInputElement>(null), planSelectRef = useRef<HTMLSelectElement>(null);
  const memberCountInputRef = useRef<HTMLInputElement>(null), aadhaarInputRef = useRef<HTMLInputElement>(null);

  const expiryDate = useMemo(() => computeAddGymExpiryDate(startDate, startType, trialDays), [startDate, startType, trialDays]);
  const passwordResult = useMemo(() => validatePassword(temporaryPassword), [temporaryPassword]);
  const formValues = useMemo(() => ({ gymName, tenantSlug, ownerName, adminEmail, phone, temporaryPassword, planId, memberCount, rawAadhaar }), [gymName, tenantSlug, ownerName, adminEmail, phone, temporaryPassword, planId, memberCount, rawAadhaar]);
  const isDirty = useMemo(() => [gymName, ownerName, adminEmail, phone, temporaryPassword, city, rawAadhaar].some((v) => v.length > 0), [gymName, ownerName, adminEmail, phone, temporaryPassword, city, rawAadhaar]);

  useSuperadminGymsDirectoryUnsavedChangesGuard(
    isDirty && !provisioningDone && !isProvisioning,
    t('ui.unsaved_gym_details_discard_repair'),
  );

  // Server-side duplicate email check runs on submit; no live check-email endpoint exists.
  const validateField = useCallback((f: string) => validateAddGymField(f, formValues, null), [formValues]);

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: validateField(field) }));
  };

  const handleGeneratePassword = () => {
    setTemporaryPassword(generateStrongPassword());
    setErrors((prev) => ({ ...prev, temporaryPassword: undefined }));
    setTouched((prev) => ({ ...prev, temporaryPassword: true }));
  };

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isProvisioning) return;

    const fields = ['gymName', 'tenantSlug', 'ownerName', 'adminEmail', 'phone', 'temporaryPassword', 'planId', 'memberCount', 'rawAadhaar'];
    const newErrors: { [key: string]: string | undefined } = {};
    fields.forEach((f) => { newErrors[f] = validateField(f); });
    setTouched(fields.reduce((acc, f) => ({ ...acc, [f]: true }), {}));
    setErrors(newErrors);

    const refMap: Record<string, React.RefObject<HTMLElement | null>> = {
      gymName: gymNameInputRef, ownerName: ownerNameInputRef, adminEmail: adminEmailInputRef,
      phone: phoneInputRef, temporaryPassword: temporaryPasswordInputRef, planId: planSelectRef,
      memberCount: memberCountInputRef, rawAadhaar: aadhaarInputRef,
    };

    const firstInvalid = fields.find((f) => newErrors[f]);
    if (firstInvalid) {
      refMap[firstInvalid]?.current?.focus();
      toast.error(t('ui.provision_fix_errors', { error: newErrors[firstInvalid] ?? '' }), { id: 'superadmin-gyms-provision-validation' });
      return;
    }

    const payload = buildCreateTenantPayload({
      ...formValues, startType, trialDays, startDate, expiryDate, city, state, gstNumber,
      sendWelcomeEmail, currency, timezone, address, postalCode, billingCycle,
    });
    const intentSig = JSON.stringify({ gymName: payload.gymName, adminEmail: payload.adminEmail, tenantSlug: payload.tenantSlug, planId: payload.planId, startDate: payload.startDate });
    if (provisionKeyRef.current?.sig !== intentSig) {
      provisionKeyRef.current = { sig: intentSig, key: crypto.randomUUID() };
    }
    setIsProvisioning(true);
    setProvisioningFailed(false);
    setProvisioningDone(false);
    setSteps(INITIAL_PROVISION_STEPS.map((s) => ({ ...s, status: 'pending' })));
    setConsoleLogs([t('ui.provision_initiating', { gymName: payload.gymName })]);

    try {
      await tenantService.createTenant(payload, (prog) => {
        setSteps((prev) => prev.map((s) => (s.key === prog.stepKey ? { ...s, status: prog.status, message: prog.message } : s)));
        if (prog.message) setConsoleLogs((prev) => [...prev, `[${prog.status.toUpperCase()}] ${prog.message}`]);
      }, provisionKeyRef.current.key);
      provisionKeyRef.current = null;
      setProvisioningDone(true);
      setConsoleLogs((prev) => [...prev, t('ui.provision_completed')]);
      toast.success(t('ui.provision_success', { gymName: payload.gymName }), { id: 'superadmin-gyms-provision-success' });
    } catch (err: unknown) {
      const msg = resolveSuperadminGymsDirectoryFeedback(err, t('ui.provision_failed'));
      setProvisioningFailed(true);
      setConsoleLogs((prev) => [...prev, `[ERROR] ${msg}`]);
      toast.error(msg, { id: 'superadmin-gyms-provision-error' });
    } finally {
      setIsProvisioning(false);
    }
  };

  return {
    gymName, setGymName, tenantSlug, setTenantSlug, ownerName, setOwnerName, adminEmail, setAdminEmail, phone, setPhone,
    temporaryPassword, setTemporaryPassword, showPassword, setShowPassword,
    planId, setPlanId, memberCount, setMemberCount, startType, setStartType, trialDays, setTrialDays,
    startDate, setStartDate, currency, setCurrency, timezone, setTimezone, address, setAddress,
    city, setCity, state, setState, postalCode, setPostalCode, gstNumber, setGstNumber, rawAadhaar, setRawAadhaar,
    billingCycle, setBillingCycle, sendWelcomeEmail, setSendWelcomeEmail, errors, setErrors, touched,
    expiryDate, passwordResult, isProvisioning, provisioningDone, provisioningFailed, steps, consoleLogs,
    gymNameInputRef, ownerNameInputRef, adminEmailInputRef, phoneInputRef, temporaryPasswordInputRef,
    planSelectRef, memberCountInputRef, aadhaarInputRef, handleBlur, handleGeneratePassword, handleProvision,
  };
}

export default useSuperadminGymsDirectoryProvisionForm;
