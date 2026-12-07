import type { AdminAccount, AuditLogEntry, BadgeDefinition, Module, StudentAccount, TeacherAccount } from '../types/lingoquest.ts';
import { PDF_MODULES } from './curriculum/pdfCurriculum';

export { BADGE_DEFINITIONS } from './badgeDefinitions';

export const ALL_MODULES: Module[] = PDF_MODULES;

export { INITIAL_TEACHERS, INITIAL_STUDENTS, INITIAL_ADMINS, INITIAL_AUDIT_LOGS } from './seedAccounts';
