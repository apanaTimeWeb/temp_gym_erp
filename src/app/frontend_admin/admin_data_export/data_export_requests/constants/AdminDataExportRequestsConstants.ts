// RESPONSIBILITY: Static UI option constants and union types for Admin Data Export controls.
// DATA FLOW: static option registries -> form controls & presets -> useAdminDataExportRequestsLogic.

export const ADMIN_DATA_EXPORT_DATA_TYPES = [
  'Members',
  'Payments',
  'Attendance',
  'Staff',
  'Full Report',
] as const;

export type AdminDataExportDataType = (typeof ADMIN_DATA_EXPORT_DATA_TYPES)[number];

export const ADMIN_DATA_EXPORT_FORMATS = ['CSV', 'Excel (.xlsx)', 'PDF'] as const;

export type AdminDataExportFormat = (typeof ADMIN_DATA_EXPORT_FORMATS)[number];

export const ADMIN_DATA_EXPORT_TARGET_GYMS = [
  'All Gyms',
  'Andheri East',
  'Bandra West',
  'Powai',
  'Thane',
] as const;

export type AdminDataExportTargetGym = (typeof ADMIN_DATA_EXPORT_TARGET_GYMS)[number];

export interface AdminDataExportPresetItem {
  readonly id: string;
  readonly dataType: AdminDataExportDataType;
  readonly labelKey: string;
  readonly descriptionKey: string;
}

export const ADMIN_DATA_EXPORT_PRESET_DATASETS: readonly AdminDataExportPresetItem[] = [
  { id: 'members', dataType: 'Members', labelKey: 'presetMembersLabel', descriptionKey: 'presetMembersDesc' },
  { id: 'payments', dataType: 'Payments', labelKey: 'presetPaymentsLabel', descriptionKey: 'presetPaymentsDesc' },
  { id: 'attendance', dataType: 'Attendance', labelKey: 'presetAttendanceLabel', descriptionKey: 'presetAttendanceDesc' },
  { id: 'expenses', dataType: 'Full Report', labelKey: 'presetExpensesLabel', descriptionKey: 'presetExpensesDesc' },
] as const;

export type DataType = AdminDataExportDataType;
export type ExportFormat = AdminDataExportFormat;
export type TargetGym = AdminDataExportTargetGym;
export const DATA_TYPES: readonly DataType[] = ADMIN_DATA_EXPORT_DATA_TYPES;
export const EXPORT_FORMATS: readonly ExportFormat[] = ADMIN_DATA_EXPORT_FORMATS;
export const TARGET_GYMS: readonly TargetGym[] = ADMIN_DATA_EXPORT_TARGET_GYMS;
