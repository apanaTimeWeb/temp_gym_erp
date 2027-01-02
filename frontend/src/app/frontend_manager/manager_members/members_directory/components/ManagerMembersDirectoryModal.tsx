// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
'use client';
import { useRef } from 'react';
import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { Loader2, X, Save } from 'lucide-react';
import { useTranslations } from 'next-intl';



import ManagerMembersDirectoryMemberProfilePictureUpload from '@/app/frontend_manager/manager_members/members_directory/components/ManagerMembersDirectoryMemberProfilePictureUpload';
import ManagerMembersDirectoryModalIdentityFields from '@/app/frontend_manager/manager_members/members_directory/components/ManagerMembersDirectoryModalIdentityFields';
import ManagerMembersDirectoryModalMembershipFields from '@/app/frontend_manager/manager_members/members_directory/components/ManagerMembersDirectoryModalMembershipFields';
import { useManagerMembersDirectoryLogic } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryLogic';
import { useManagerMembersDirectoryModalForm } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryModalForm';
import { useFetchPlans } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryQueries';


/** @description Renders the ManagerMembersDirectoryModal component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (10 documented module/import dependencies).. @edge-case Preserves error state, modal lifecycle. */
export default function ManagerMembersDirectoryModal() {
  const t = useTranslations('MANAGER_MEMBERS_DIRECTORY');

  const {
    showAddModal, setShowAddModal, editId, editData,
    saveMember
  } = useManagerMembersDirectoryLogic();

  const { data: plansData } = useFetchPlans();
  const plans = plansData || [];

  const formState = useManagerMembersDirectoryModalForm(editData, showAddModal, plans, setShowAddModal, saveMember, editId);
  const { handleSubmit, handleClose, isSubmitting, errors } = formState;

  const dialogRef = useRef<HTMLDivElement>(null);
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: showAddModal, onClose: () => { if (!isSubmitting) handleClose(); } });
  if (!showAddModal) return null;

  return (
    <div className="fixed inset-0 bg-overlay-backdrop z-30 flex items-center justify-center p-4 overflow-y-auto">
      <div ref={dialogRef} tabIndex={-1} className="my-auto bg-overlay rounded-2xl shadow-dialog w-full max-w-2xl max-h-dialog-desktop flex flex-col overflow-hidden border border-border" role="dialog" aria-modal="true" aria-labelledby="managermembersmodal-dialog-title">
        <div className="sticky top-0 px-4 sm:px-6 py-3 border-b border-border bg-overlay flex items-center justify-between z-10 shrink-0">
          <h3 className="text-lg font-bold text-text-primary" id="managermembersmodal-dialog-title">{editId ? t("TEXT_EDIT_MEMBER") : t("TEXT_ADD_NEW_MEMBER")}</h3>
          <button data-testid="manager_members-manager-members-modal-close-1"
            type="button"
            onClick={handleClose}
            className="min-w-11 min-h-11 shrink-0 flex items-center justify-center p-2 rounded-lg hover:bg-primary-subtle motion-safe:transition-colors motion-safe:transition-transform text-text-secondary hover:text-primary-text motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer"
            aria-label={t("COPY_CLOSE_MODAL")}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <form data-testid="manager_members-managermembersmodal-form-1" noValidate onSubmit={handleSubmit} className="p-3 sm:p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0">
          {errors.root?.message && (
            <p role="alert" data-testid="manager_members-modal-root-error" className="mb-4 rounded-xl border border-danger bg-danger-bg px-4 py-2.5 text-xs font-medium text-danger-text">
              {String(errors.root.message)}
            </p>
          )}

          <ManagerMembersDirectoryMemberProfilePictureUpload
            memberId={editId}
            initialPhotoUrl={
              editData && 'photoUrl' in editData && typeof editData.photoUrl === 'string'
                ? editData.photoUrl
                : null
            }
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
            <ManagerMembersDirectoryModalIdentityFields formState={formState} editId={editId} />
            <ManagerMembersDirectoryModalMembershipFields formState={formState} editId={editId} plans={plans} />
          </div>

          <div className="sticky bottom-0 bg-overlay border-t border-border pt-4 pb-2 flex flex-wrap justify-end gap-3 z-10 shrink-0 mt-4">
            <button data-testid="manager_members-manager-members-modal-close-2"
              type="button"
              onClick={handleClose}
              className="min-h-11 min-w-11 px-4 py-2.5 text-sm font-semibold rounded-xl border border-border-input text-text-secondary hover:bg-primary-subtle hover:text-primary-text motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer"
            >{t("COPY_CANCEL_3")}</button>
            <button data-testid="manager_members-manager-members-modal-button-submit"
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="min-h-11 min-w-32 px-4 py-2.5 rounded-xl text-sm font-bold text-on-primary flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed motion-safe:transition-colors motion-safe:transition-transform hover:shadow-card motion-safe:active:scale-95 bg-primary hover:bg-primary-hover motion-safe:duration-base ease-in-out focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 size={18} strokeWidth={2} className="text-on-primary motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <><Save size={18} strokeWidth={2} aria-hidden="true"/> {editId ? t("TEXT_UPDATE_MEMBER") : t("TEXT_ADD_MEMBER")}</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
