'use client';

import { useState, useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';
import { useChangeAccessStatus, useUpdateTenant } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/hooks/useSuperadminGymsDirectoryTenantQueries';
import {
  computeTenantChanges,
  buildSensitiveComparison,
} from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/utils/SuperadminGymsDirectoryTenantDiff';
import {
  validateTenantEditField,
  checkTenantEditFormValid,
} from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/utils/SuperadminGymsDirectoryTenantEditValidators';
import { resolveSuperadminGymsDirectoryFeedback } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/utils/SuperadminGymsDirectoryFeedback';
import type { Tenant, Plan, UpdateTenantInput } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/types/SuperadminGymsDirectoryTenantTypes';

export interface UseSuperadminGymsDirectoryTenantEditFormProps {
  tenant: Tenant;
  plans: Plan[];
  onClose: () => void;
  onSuccess?: () => void;
}

export function useSuperadminGymsDirectoryTenantEditForm({
  tenant,
  plans,
  onClose,
  onSuccess,
}: UseSuperadminGymsDirectoryTenantEditFormProps) {
  const updateMutation = useUpdateTenant();
  const statusMutation = useChangeAccessStatus();
  const saveKeysRef = useRef<{ update?: { sig: string; key: string }; status?: { sig: string; key: string } }>({});

  const [gymName, setGymName] = useState(tenant.gymName);
  const [ownerName, setOwnerName] = useState(tenant.ownerName);
  const [adminEmail, setAdminEmail] = useState(tenant.ownerEmail);
  const [phone, setPhone] = useState(tenant.phone);
  const [planId, setPlanId] = useState(tenant.planId);
  const [planExpiresAt, setPlanExpiresAt] = useState(
    tenant.planExpiresAt ? tenant.planExpiresAt.split('T')[0] : ''
  );
  const [accessStatus, setAccessStatus] = useState<'ACTIVE' | 'INACTIVE'>(tenant.accessStatus);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [statusReason, setStatusReason] = useState('');
  const [city, setCity] = useState(tenant.city || '');
  const [state, setState] = useState(tenant.state || '');
  const [address, setAddress] = useState(tenant.address || '');
  const [postalCode, setPostalCode] = useState(tenant.postalCode || '');
  const [gstNumber, setGstNumber] = useState(tenant.gstNumber || '');

  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [confirmChanges, setConfirmChanges] = useState<
    Array<{ field: string; from: string; to: string }>
  >([]);

  const [errors, setErrors] = useState<{ [key: string]: string | undefined }>({});
  const [touched, setTouched] = useState<{ [key: string]: boolean }>({});

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === planId || p.name.toLowerCase() === planId.toLowerCase()),
    [plans, planId]
  );

  const formValues = useMemo(
    () => ({ gymName, ownerName, adminEmail, phone, planId, planExpiresAt, accessStatus, statusReason, password, city, state, address, postalCode, gstNumber }),
    [gymName, ownerName, adminEmail, phone, planId, planExpiresAt, accessStatus, statusReason, password, city, state, address, postalCode, gstNumber]
  );

  const validateField = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: validateTenantEditField(field, formValues, tenant.accessStatus) }));
  };

  const changedFields = useMemo(() => computeTenantChanges(tenant, formValues), [tenant, formValues]);
  const isDirty = Object.keys(changedFields).length > 0;
  const isFormValid = useMemo(() => checkTenantEditFormValid(formValues, tenant.accessStatus), [formValues, tenant.accessStatus]);
  const isBusy = updateMutation.isPending || statusMutation.isPending;
  const canSave = isDirty && isFormValid && !isBusy;

  const executeSave = async (payload: Partial<UpdateTenantInput>, confirmReason?: string) => {
    const { accessStatus: nextAccessStatus, statusChangeReason, ...metadataPayload } = payload;
    const reason = (confirmReason || statusChangeReason || 'Updated by Superadmin').trim();
    const hasMetadataChanges = Object.keys(metadataPayload).length > 0;
    const hasStatusChange = nextAccessStatus !== undefined && nextAccessStatus !== tenant.accessStatus;

    try {
      if (hasMetadataChanges) {
        const updateSig = JSON.stringify({ id: tenant.id, payload: metadataPayload });
        if (saveKeysRef.current.update?.sig !== updateSig) {
          saveKeysRef.current.update = { sig: updateSig, key: crypto.randomUUID() };
        }
        await updateMutation.mutateAsync({ id: tenant.id, payload: metadataPayload, idempotencyKey: saveKeysRef.current.update.key });
        saveKeysRef.current.update = undefined;
      }
      if (hasStatusChange) {
        const statusSig = JSON.stringify({ id: tenant.id, accessStatus: nextAccessStatus, reason });
        if (saveKeysRef.current.status?.sig !== statusSig) {
          saveKeysRef.current.status = { sig: statusSig, key: crypto.randomUUID() };
        }
        await statusMutation.mutateAsync({ id: tenant.id, accessStatus: nextAccessStatus, reason, idempotencyKey: saveKeysRef.current.status.key });
        saveKeysRef.current.status = undefined;
      }
      toast.success(`Successfully updated details for ${tenant.gymName}`, { id: 'superadmin-gyms-edit-success' });
      setShowConfirmDialog(false);
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const msg = resolveSuperadminGymsDirectoryFeedback(err, 'Failed to update gym details');
      toast.error(msg, { id: 'superadmin-gyms-edit-error' });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;

    const sensitiveComparison = buildSensitiveComparison(changedFields, tenant, plans);
    if (sensitiveComparison.length > 0) {
      setConfirmChanges(sensitiveComparison);
      setShowConfirmDialog(true);
    } else {
      executeSave(changedFields);
    }
  };

  return {
    gymName, setGymName, ownerName, setOwnerName, adminEmail, setAdminEmail, phone, setPhone,
    planId, setPlanId, planExpiresAt, setPlanExpiresAt, accessStatus, setAccessStatus, password,
    setPassword, showPassword, setShowPassword, statusReason, setStatusReason,
    city, setCity, state, setState, address, setAddress, postalCode, setPostalCode, gstNumber, setGstNumber,
    showConfirmDialog, setShowConfirmDialog, confirmChanges, errors, touched, validateField, selectedPlan, changedFields,
    canSave, handleSubmit, executeSave, updateMutation,
  };
}

export default useSuperadminGymsDirectoryTenantEditForm;
