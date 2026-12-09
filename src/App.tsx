import { DashboardLoading } from './components/DashboardLoading';
import { AuthenticatorChallenge } from './components/AuthenticatorVerification';
import { BADGE_DEFINITIONS } from './data/badgeDefinitions';
import {QuickAudioToggle} from './components/QuickAudioToggle';
import { AudioSettings } from './components/AudioSettings';
import { AudioScene } from './context/AudioContext';
import { DashboardGuide } from './components/DashboardGuide';
import { LegalCenter } from './components/LegalCenter';
import { SiteFooter } from './components/SiteFooter';
import { RecoveryRequest } from './components/PasswordRecovery';
import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  INITIAL_ADMINS,
  INITIAL_AUDIT_LOGS,
  INITIAL_STUDENTS,
  INITIAL_TEACHERS,
} from './data/seedAccounts';
import {
  AdminAccount,
  AuditLogEntry,
  DifficultyLevel,
  EmailNotificationRecord,
  FeedbackCategory,
  FeedbackPriority,
  FeedbackStatus,
  GradeLevel,
  Module,
  ModuleProgress,
  PersonalizationRecord,
  QuarterNumber,
  StudentAccount,
  SystemFeedbackRecord,
  TeacherAccount,
  UserAccount,
  WritingSubmissionRecord,
  DAVAO_ORIENTAL_QUARTER_ISLANDS,
} from './types/lingoquest';
import { soundFX } from './utils/soundEffects';
import { isStudentModuleUnlocked } from './utils/progression';

// Components
import { AuthScreen } from './components/AuthScreen';
import { LingoQuestEmblem, LingoQuestLogo, LogoTransitionOverlay } from './components/LingoQuestLogo';
import { SignInWelcome } from './components/SignInWelcome';
import { PendingApprovalScreen } from './components/PendingApprovalScreen';
import { NetworkStatusToast } from './components/NetworkStatusToast';
import { EmailNotificationCenter } from './components/EmailNotificationCenter';
import { FloatingFeedbackWidget } from './components/FloatingFeedbackWidget';
import { supabase } from './lib/supabase';
import { loadInactiveLearners, setDivisionAccountStatus, setLearnerActivity, staffOperation } from './services/staffOperations';
import { privateBootstrap } from './services/privacyService';
import { loadRegistrationQueue, loadTeachingAssignments, saveClassroomStudent, saveRegistrationReview, submitTeacherEnrollment, type TeachingAssignments } from './services/registrationService';
import { questGame } from './services/questGameService';
import {
  InabelWovenStrip,
  PhilippineSunMedallion,
} from './components/FilipinianaMotifs';

// Services
import {
  createNewModule as apiCreateNewModule,
  deleteExistingModule as apiDeleteExistingModule,
  getAuditLogs as apiGetAuditLogs,
  initializeAccountData,
  hydrateStudentProgressFromSupabase,
  recoverUserPassword as apiRecoverUserPassword,
  updateExistingModule as apiUpdateExistingModule,
  updateStudentProfile as apiUpdateStudentProfile,
  generateUniqueClassCode,
  archiveAuditLog as apiArchiveAuditLog,
  unarchiveAuditLog as apiUnarchiveAuditLog,
  deleteAuditLog as apiDeleteAuditLog,
  bulkArchiveAuditLogs as apiBulkArchiveAuditLogs,
  bulkDeleteAuditLogs as apiBulkDeleteAuditLogs,
  getCachedEmailNotifications,
  markEmailNotificationAsRead as apiMarkEmailRead,
  subscribeToEmailNotifications,
  getCachedSystemFeedback,
} from './services/accountService';
import { useAuth } from './context/AuthContext';

import {
  AlertTriangle,
  Award,
  BookOpen,
  Coins,
  Clock,
  Compass,
  Feather,
  Flame,
  Globe,
  GraduationCap,
  Key,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  School,
  Shield,
  ShieldCheck,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

import type { QuizCompletionReward } from './components/LessonAndQuizView';

const AdminDashboardView = lazy(() => import('./components/AdminDashboardView').then(module => ({ default: module.AdminDashboardView })));
const PrincipalAccountSettings = lazy(() => import('./components/PrincipalAccountSettings').then(module => ({ default: module.PrincipalAccountSettings })));
const PrincipalApplicationStatus = lazy(() => import('./components/SchoolStaffDashboard').then(module => ({ default: module.PrincipalApplicationStatus })));
const SchoolStaffDashboard = lazy(() => import('./components/SchoolStaffDashboard').then(module => ({ default: module.SchoolStaffDashboard })));
const IslandMapView = lazy(() => import('./components/IslandMapView').then(module => ({ default: module.IslandMapView })));
const LeaderboardView = lazy(() => import('./components/LeaderboardView').then(module => ({ default: module.LeaderboardView })));
const LessonAndQuizView = lazy(() => import('./components/LessonAndQuizView').then(module => ({ default: module.LessonAndQuizView })));
const ProfileBadgesView = lazy(() => import('./components/ProfileBadgesView').then(module => ({ default: module.ProfileBadgesView })));
const QuestMarketView = lazy(() => import('./components/QuestMarketView').then(module => ({ default: module.QuestMarketView })));
const StudentDashboardView = lazy(() => import('./components/StudentDashboardView').then(module => ({ default: module.StudentDashboardView })));
const StudentProgressView = lazy(() => import('./components/StudentProgressView').then(module => ({ default: module.StudentProgressView })));
const TeacherDashboardView = lazy(() => import('./components/TeacherDashboardView').then(module => ({ default: module.TeacherDashboardView })));
const WritingLabView = lazy(() => import('./components/WritingLabView').then(module => ({ default: module.WritingLabView })));
const StudentHomeView = lazy(() => import('./components/StudentHomeView').then(module => ({ default: module.StudentHomeView })));

type AppView =
  | 'AUTH'
  | 'MAP'
  | 'LESSON_QUIZ'
  | 'WRITING'
  | 'PROGRESS'
  | 'LEADERBOARD'
  | 'PROFILE'
  | 'MARKET'
  | 'STUDENT_DASHBOARD'
  | 'ACCOUNT'
  | 'TEACHER'
  | 'ADMIN'
  | 'WAITING_APPROVAL';

const STUDENT_NAVIGATION: {view:AppView;label:string}[]=[{view:'STUDENT_DASHBOARD',label:'Home'},{view:'MAP',label:'Island Quests'},{view:'WRITING',label:'Writing Lab'},{view:'PROGRESS',label:'My Progress'},{view:'MARKET',label:'Quest Market'}];

const STORAGE_KEY_STUDENTS = 'lingoquest_students_v3';
const STORAGE_KEY_TEACHERS = 'lingoquest_teachers_v3';
const STORAGE_KEY_ADMINS = 'lingoquest_admins_v3';
const STORAGE_KEY_CUSTOM_MODULES = 'lingoquest_custom_modules_v1';
const STORAGE_KEY_CURRENT_USER = 'lingoquest_current_user_id_v3';
const SESSION_INACTIVITY_LIMIT_MS = 15 * 60 * 1000; // 15 minutes session timeout

// Safely write to localStorage and handle quota limits gracefully
function safeSetItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (err: any) {
    if (err?.name === 'QuotaExceededError' || err?.code === 22) {
      // Purge any legacy cache entries to free up quota
      try {
        const toDelete: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (
            k &&
            k !== key &&
            (k.startsWith('lingoquest_modules') ||
              k.startsWith('lingoquest_cached') ||
              k.includes('quizzes'))
          ) {
            toDelete.push(k);
          }
        }
        toDelete.forEach((k) => localStorage.removeItem(k));
        localStorage.setItem(key, value);
        return;
      } catch {
        console.warn(`LocalStorage quota reached for "${key}". Data is retained safely in-memory.`);
      }
    } else {
      console.warn(`Could not save "${key}" to localStorage:`, err);
    }
  }
}

// Clean up legacy multi-megabyte curriculum dumps and v2 user caches from localStorage on boot
(function purgeLegacyBulkyStorage() {
  try {
    const keysToRemove: string[] = [
      'lingoquest_students_v2',
      'lingoquest_teachers_v2',
      'lingoquest_admins_v2',
      'lingoquest_current_user_id_v2',
      'lingoquest_cached_users_v2',
      'lingoquest_cached_audit_v2',
      'lingoquest_cached_emails_v1',
      'lingoquest_cached_feedback_v1',
    ];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        key &&
        (key.startsWith('lingoquest_modules_v') ||
          key.startsWith('lingoquest_cached_modules') ||
          key.includes('25quizzes_per_module') ||
          key === 'lingoquest_modules_v13_25quizzes_per_module')
      ) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {}
    });
  } catch {}
})();

function normalizeModuleIslands(rawModules: Module[], catalog: Module[]): Module[] {
  return rawModules.filter(m => catalog.some(source => source.id === m.id)).map((m) => {
    const qInfo = DAVAO_ORIENTAL_QUARTER_ISLANDS[m.quarter as QuarterNumber];
    const with25 = catalog.find(source => source.id === m.id)!;
    if (qInfo) {
      return {
        ...with25,
        islandName: qInfo.name,
        islandThemeColor: qInfo.themeColor,
      };
    }
    return with25;
  });
}

function normalizeTeacherClassCodes(rawTeachers: TeacherAccount[]): TeacherAccount[] {
  const existingCodes = new Set<string>();
  for (const t of rawTeachers) {
    if (t.classCode && t.classCode.trim()) {
      existingCodes.add(t.classCode.trim().toUpperCase());
    }
  }

  return rawTeachers.map((t) => {
    if (!t.classCode || !t.classCode.trim()) {
      let code = '';
      do {
        code = `LQ-ENG-${Math.floor(1000 + Math.random() * 9000)}`;
      } while (existingCodes.has(code));
      existingCodes.add(code);
      return { ...t, classCode: code };
    }
    return t;
  });
}

export default function App() {
  const { user: authUser, loading: authLoading, authenticatorRequired, logout: authLogout } = useAuth();

  // Initialize Database / Local Storage
  const [students, setStudents] = useState<StudentAccount[]>([]);

  const [registrationQueue, setRegistrationQueue] = useState<UserAccount[]>([]);
  const [queueError, setQueueError] = useState('');
  const [queueReady, setQueueReady] = useState(false);
  const [teachers, setTeachers] = useState<TeacherAccount[]>([]);

  const [admins, setAdmins] = useState<AdminAccount[]>([]);

  const [modules, setModules] = useState<Module[]>([]);
  const [catalog, setCatalog] = useState<Module[] | null>(null);
  const [catalogFailed, setCatalogFailed] = useState(false);

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [emailNotifications, setEmailNotifications] = useState<EmailNotificationRecord[]>([]);
  const [systemFeedback, setSystemFeedback] = useState<SystemFeedbackRecord[]>([]);
  const [latestToastEmail, setLatestToastEmail] = useState<EmailNotificationRecord | null>(null);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState<boolean>(false);
  const [emailModalFilter, setEmailModalFilter] = useState<string>('');

  // Active current user ID - clean start
  const [currentUserId, setCurrentUserId] = useState<string>('');

  const [currentView, setCurrentView] = useState<AppView>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CURRENT_USER);
      if (saved && saved.trim() !== '' && saved !== 'guest-explorer') return 'STUDENT_DASHBOARD';
    } catch {}
    return 'AUTH';
  });

  // Active module for Lesson / Quiz
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);
  const [lessonInitialStage, setLessonInitialStage] = useState<'LESSON' | 'QUIZ_SETUP'>('LESSON');

  // Personalization browsing state
  const [browseGrade, setBrowseGrade] = useState<GradeLevel>(8);
  const [isPersonalizationMode, setIsPersonalizationMode] = useState<boolean>(false);

  // Sound & Mobile menu
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAccountMenuOpen,setIsAccountMenuOpen]=useState(false);
  const [showFooterRecovery, setShowFooterRecovery] = useState(false);
  const [principalSettingsRequest, setPrincipalSettingsRequest] = useState<{ help: boolean } | null>(null);
  useEffect(() => { if (currentView !== 'ADMIN') setPrincipalSettingsRequest(null); }, [currentView, currentUserId]);
  const accountMenuRef=useRef<HTMLDivElement>(null);
  const navigateStudent=(view:AppView)=>{soundFX.playClick();setIsAccountMenuOpen(false);setIsMobileMenuOpen(false);setCurrentView(view)};
  const activeStudentView=(view:AppView)=>view==='PROGRESS'?['PROGRESS','PROFILE','LEADERBOARD'].includes(currentView):view===currentView;
  useEffect(()=>{setIsAccountMenuOpen(false)},[currentView,currentUserId]);
  useEffect(()=>{if(!isAccountMenuOpen)return;const close=(e:PointerEvent)=>{if(!accountMenuRef.current?.contains(e.target as Node))setIsAccountMenuOpen(false)};const escape=(e:KeyboardEvent)=>{if(e.key==='Escape' && !accountMenuRef.current?.querySelector('dialog[open]')){setIsAccountMenuOpen(false);accountMenuRef.current?.querySelector('button')?.focus()}};document.addEventListener('pointerdown',close);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',escape)}},[isAccountMenuOpen]);
  const [questCoinBalance, setQuestCoinBalance] = useState<number | null>(null);

  // Session Timeout State
  const [isSessionTimeoutOpen, setIsSessionTimeoutOpen] = useState(false);
  const lastActivityTimeRef = useRef<number>(Date.now());

  // Logo Transition Animation State (Page Navigation, Sign In, Log Out)
  const [logoTransition, setLogoTransition] = useState<{
    active: boolean;
    exiting: boolean;
    title: string;
    subtitle: string;
    kind: 'signin' | 'logout' | 'navigate';
  }>({
    active: false,
    exiting: false,
    title: 'Loading LingoQuest...',
    subtitle: 'DepEd Davao Oriental · English Archipelago',
    kind: 'navigate',
  });
  const transitionTimersRef = useRef<{ exitTimer?: number; hideTimer?: number }>({});
  const prevViewRef = useRef<AppView>(currentView);
  const customTransitionTriggeredRef = useRef<boolean>(false);
  const clearLogoTransitionTimers = useCallback(() => {
    window.clearTimeout(transitionTimersRef.current.exitTimer);
    window.clearTimeout(transitionTimersRef.current.hideTimer);
  }, []);

  const dismissLogoTransition = () => {
    clearLogoTransitionTimers();
    setLogoTransition(previous => ({ ...previous, active: false, exiting: false }));
  };

  const triggerLogoTransition = (options: {
    title: string;
    subtitle?: string;
    kind?: 'signin' | 'logout' | 'navigate';
    durationMs?: number;
  }) => {
    clearLogoTransitionTimers();

    const kind = options.kind || 'navigate';
    const reducedSignInMotion = kind === 'signin' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const holdDuration = reducedSignInMotion ? 260 : options.durationMs ?? (kind === 'navigate' ? 430 : 650);
    const exitDuration = reducedSignInMotion ? 0 : kind === 'signin' ? 220 : 280;

    setLogoTransition({
      active: true,
      exiting: false,
      title: options.title,
      subtitle: options.subtitle || 'DepEd Davao Oriental · English Archipelago',
      kind,
    });

    if (exitDuration) {
      transitionTimersRef.current.exitTimer = window.setTimeout(() => {
        setLogoTransition((prev) => ({ ...prev, exiting: true }));
      }, holdDuration);
    }

    transitionTimersRef.current.hideTimer = window.setTimeout(() => {
      setLogoTransition((prev) => ({ ...prev, active: false, exiting: false }));
    }, holdDuration + exitDuration);
  };

  useEffect(() => clearLogoTransitionTimers, [clearLogoTransitionTimers]);

  // Automatically play logo transition whenever switching between pages/views
  useEffect(() => {
    if (prevViewRef.current === currentView) return;
    prevViewRef.current = currentView;

    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {}

    if (customTransitionTriggeredRef.current) {
      customTransitionTriggeredRef.current = false;
      return;
    }
    if (logoTransition.active && logoTransition.kind === 'signin' && currentView !== 'AUTH') return;

    const viewMeta: Record<AppView, { title: string; subtitle: string }> = {
      AUTH: {
        title: 'Opening Sign In Portal...',
        subtitle: 'DepEd Davao Oriental · LingoQuest Authentication',
      },
      MAP: {
        title: 'Sailing to Island Quests...',
        subtitle: 'Loading Davao Oriental Curriculum Archipelago',
      },
      LESSON_QUIZ: {
        title: `Opening Module ${selectedModule?.moduleNumber || ''}...`,
        subtitle: selectedModule?.title || 'Preparing Lesson & Bridge Quest Challenges',
      },
      WRITING: {
        title: 'Entering Writing Lab...',
        subtitle: 'Preparing Guided English Composition Studio',
      },
      PROGRESS: {
        title: 'Loading My Progress...',
        subtitle: 'Syncing Bridge Restorations & Mastery Analytics',
      },
      LEADERBOARD: {
        title: 'Opening Your Grade Activity Board...',
        subtitle: 'Optional activity completions in your participating grade group',
      },
      PROFILE: {
        title: 'Loading Badges & Trophy Case...',
        subtitle: 'Retrieving Learner Achievement Medals',
      },
      MARKET: {
        title: 'Opening Quest Market...',
        subtitle: 'Loading Quest Coins, inventory, and exchange history',
      },
      STUDENT_DASHBOARD: {
        title: 'Opening Home...',
        subtitle: 'Preparing your next learning step',
      },
      ACCOUNT: {title:'Opening Account Settings...',subtitle:'Your profile, credentials and photo'},
      TEACHER: {
        title: 'Opening Classroom Dashboard...',
        subtitle: 'Loading Faculty Roster & Performance Analytics',
      },
      ADMIN: {
        title: 'Opening Admin Console...',
        subtitle: 'Loading Division Governance & Curriculum Manager',
      },
      WAITING_APPROVAL: {
        title: 'Checking Verification Status...',
        subtitle: 'Reviewing DepEd Davao Oriental Enrollment State',
      },
    };

    const meta = viewMeta[currentView] || {
      title: 'Loading LingoQuest...',
      subtitle: 'DepEd Davao Oriental · English Archipelago',
    };

    triggerLogoTransition({
      title: meta.title,
      subtitle: meta.subtitle,
      kind: 'navigate',
      durationMs: 430,
    });
  }, [currentView, selectedModule, logoTransition.active, logoTransition.kind]);

  const [restoreFailed, setRestoreFailed] = useState(false);
  const [restoreAttempt, setRestoreAttempt] = useState(0);

  // Hydrate only verified, server-authorized records. Ignore stale account-switch responses.
  useEffect(() => {
    if (authLoading || authenticatorRequired) return;
    let active = true;
    setRestoreFailed(false);
    (authUser ? privateBootstrap() : Promise.resolve({ users: [], customModules: [], auditLogs: [], emailNotifications: [], systemFeedback: [] }))
      .then((res) => {
        if (!active) return;
        if (res?.users && Array.isArray(res.users)) {
          const dbStudents = res.users.filter((u): u is StudentAccount => u.role === 'student');
          const dbTeachers = res.users.filter((u): u is TeacherAccount => u.role === 'teacher');
          const dbAdmins = res.users.filter((u): u is AdminAccount => u.role === 'admin');
          setStudents(dbStudents);
          setTeachers(normalizeTeacherClassCodes(dbTeachers));
          setAdmins(dbAdmins);
          setCurrentUserId(authUser?.uid || '');
        }
        if (res?.auditLogs && Array.isArray(res.auditLogs) && res.auditLogs.length > 0) {
          setAuditLogs(res.auditLogs);
        }
        if (
          res?.emailNotifications &&
          Array.isArray(res.emailNotifications) &&
          res.emailNotifications.length > 0
        ) {
          setEmailNotifications(res.emailNotifications);
        }
        if (
          res?.systemFeedback &&
          Array.isArray(res.systemFeedback) &&
          res.systemFeedback.length > 0
        ) {
          setSystemFeedback(res.systemFeedback);
        }
      })
      .catch(() => { if (active) setRestoreFailed(true); });
    return () => { active = false; };
  }, [authUser?.uid, authLoading, authenticatorRequired, restoreAttempt]);

  // Subscribe to real-time email confirmation dispatches
  useEffect(() => {
    const unsubscribe = subscribeToEmailNotifications((allEmails, latestDispatched) => {
      setEmailNotifications(allEmails);
      if (latestDispatched) {
        setLatestToastEmail(latestDispatched);
      }
    });

    const handleOpenModalEvent = () => {
      setIsEmailModalOpen(true);
    };
    window.addEventListener('lingoquest:open-email-modal', handleOpenModalEvent);

    return () => {
      unsubscribe();
      window.removeEventListener('lingoquest:open-email-modal', handleOpenModalEvent);
    };
  }, []);

  useEffect(() => {
    if (!authUser || currentView === 'AUTH' || currentView === 'WAITING_APPROVAL' || catalog) return;
    let active = true;
    void import('./data/seedData').then(({ ALL_MODULES }) => {
      if (!active) return;
      const baseModules = normalizeModuleIslands(ALL_MODULES, ALL_MODULES);
      try {
        const saved = localStorage.getItem(STORAGE_KEY_CUSTOM_MODULES);
        const customModules: unknown = saved ? JSON.parse(saved) : [];
        if (Array.isArray(customModules)) {
          const merged = new Map(baseModules.map(module => [module.id, module]));
          for (const module of normalizeModuleIslands(customModules, ALL_MODULES)) merged.set(module.id, module);
          setModules(Array.from(merged.values()));
        } else {
          setModules(baseModules);
        }
      } catch {
        setModules(baseModules);
      }
      setCatalog(ALL_MODULES);
    }).catch(() => { if (active) setCatalogFailed(true); });
    return () => { active = false; };
  }, [authUser, currentView, catalog]);

  useEffect(() => {
    if (!catalog) return;
    const baseIds = new Set(catalog.map(module => module.id));
    const changed = modules.filter(module => !baseIds.has(module.id) || (module as any).updatedAt || (module as any).isCustom);
    try {
      if (changed.length) safeSetItem(STORAGE_KEY_CUSTOM_MODULES, JSON.stringify(changed));
      else localStorage.removeItem(STORAGE_KEY_CUSTOM_MODULES);
    } catch {}
  }, [catalog, modules]);

  useEffect(() => {
    try {
      if (currentUserId && currentUserId.trim() !== '') {
        safeSetItem(STORAGE_KEY_CURRENT_USER, currentUserId);
      } else {
        localStorage.removeItem(STORAGE_KEY_CURRENT_USER);
      }
    } catch {}
  }, [currentUserId]);

  // Determine current active user
  const currentStudent = students.find((s) => s.id === currentUserId) || null;
  const currentTeacher = teachers.find((t) => t.id === currentUserId) || null;
  const currentAdmin = admins.find((a) => a.id === currentUserId) || null;
  const currentUser: UserAccount | null = currentStudent || currentTeacher || currentAdmin;
  const [teacherScope, setTeacherScope] = useState<{ id: string; assignments: TeachingAssignments } | null>(null);
  const teacherScopeId = currentTeacher?.status === 'approved' ? currentTeacher.id : undefined;
  useEffect(() => {
    if (!teacherScopeId || authUser?.uid !== teacherScopeId) return;
    let active = true;
    const refresh = () => {
      void loadTeachingAssignments(teacherScopeId).then(assignments => {
        if (active) setTeacherScope({ id: teacherScopeId, assignments });
      }).catch(() => {
        if (active) setTeacherScope(null);
      });
    };
    refresh();
    const refreshOnFocus = () => {
      refresh();
      void privateBootstrap().then(({ users }) => {
        if (active) setStudents(users.filter((user): user is StudentAccount => user.role === 'student'));
      }).catch(() => {});
    };
    window.addEventListener('focus', refreshOnFocus);
    return () => { active = false; window.removeEventListener('focus', refreshOnFocus); };
  }, [teacherScopeId, authUser?.uid]);

  const teachingAssignments = teacherScope?.id === teacherScopeId ? teacherScope?.assignments : undefined;
  const assignedTeacherGrades = teachingAssignments?.configured
    ? [...new Set(teachingAssignments.classes.map(item => item.grade))]
    : teachingAssignments ? currentTeacher?.gradeLevels?.length ? currentTeacher.gradeLevels
      : [...new Set(students.filter(student => student.teacherId === teacherScopeId).map(student => student.gradeLevel))]
    : [];
  const canPreviewTeacherQuiz = (grade: GradeLevel) => !currentTeacher || assignedTeacherGrades.includes(grade);
  function openTeacherPreview(grade?: GradeLevel) {
    soundFX.playClick();
    setBrowseGrade(grade ?? assignedTeacherGrades[0] ?? 7);
    setCurrentView('MAP');
    setIsMobileMenuOpen(false);
  }
  const signedInStudentId = currentStudent?.id === authUser?.uid ? currentStudent?.id : undefined;
  const signedInStudentGrade = currentStudent?.gradeLevel;
  useEffect(() => {
    if (!signedInStudentId) return;
    let active = true;
    const refreshPlacement = () => {
      void privateBootstrap().then(({ users }) => {
        const refreshed = users.find((user): user is StudentAccount => user.role === 'student' && user.id === signedInStudentId);
        if (!active || !refreshed) return;
        setStudents(previous => previous.map(student => student.id === refreshed.id
          ? { ...student, gradeLevel: refreshed.gradeLevel, section: refreshed.section, classCode: refreshed.classCode,
            schoolName: refreshed.schoolName, teacherId: refreshed.teacherId }
          : student));
        if (refreshed.gradeLevel !== signedInStudentGrade) {
          setBrowseGrade(refreshed.gradeLevel);
          setCurrentView('STUDENT_DASHBOARD');
        }
      }).catch(() => {});
    };
    window.addEventListener('focus', refreshPlacement);
    return () => { active = false; window.removeEventListener('focus', refreshPlacement); };
  }, [signedInStudentId, signedInStudentGrade]);
  const currentPrincipal = currentAdmin?.adminScope === 'principal' && currentAdmin.status === 'approved' ? currentAdmin : null;

  const reviewQueueActive = Boolean(authUser?.uid === currentUserId &&
    (currentView === 'ADMIN' && currentAdmin?.status === 'approved' &&
       (currentAdmin.adminScope === 'division' || currentAdmin.adminScope === 'principal') ||
     currentView === 'TEACHER' && currentTeacher?.status === 'approved'));

  useEffect(() => {
    setRegistrationQueue([]);
    setQueueError('');
    setQueueReady(false);
    if (!reviewQueueActive) return;
    let active = true;
    let loading = false;
    const refresh = async () => {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const accounts = await loadRegistrationQueue();
        if (active) {
          setRegistrationQueue(accounts);
          setQueueError('');
          setQueueReady(true);
        }
      } catch (error) {
        if (active) setQueueError((error as Error).message);
      } finally {
        loading = false;
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, 15000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [reviewQueueActive, authUser?.uid]);

  const refreshRegistrationQueue = async () => {
    try {
      setRegistrationQueue(await loadRegistrationQueue());
      setQueueError('');
      setQueueReady(true);
    } catch (error) {
      setQueueError((error as Error).message);
    }
  };

  const faculty = registrationQueue.filter((account): account is TeacherAccount => account.role === 'teacher');
  const [inactiveLearners, setInactiveLearners] = useState<{ teacher: string; ids: string[] }>();
  useEffect(() => {
    if (!teacherScopeId || authUser?.uid !== teacherScopeId) return;
    let active = true;
    const refresh = () => { void loadInactiveLearners().then(ids => {
      if (active) setInactiveLearners({ teacher: teacherScopeId, ids });
    }).catch(() => {}); };
    refresh();
    window.addEventListener('focus', refresh);
    return () => { active = false; window.removeEventListener('focus', refresh); };
  }, [teacherScopeId, authUser?.uid]);

  const classroom = new Map(students.map(student => [student.id, student]));
  for (const account of registrationQueue) {
    if (account.role === 'student') classroom.set(account.id, { ...classroom.get(account.id), ...account,
      ...(classroom.has(account.id) ? {
        points: classroom.get(account.id)!.points,
        badges: classroom.get(account.id)!.badges,
        completedModules: classroom.get(account.id)!.completedModules,
        progressByModule: classroom.get(account.id)!.progressByModule,
      } : {}),
    });
  }

  useEffect(() => {
    let active = true;
    const handleBalance = (event: Event) => {
      const balance = (event as CustomEvent<{ balance: number }>).detail?.balance;
      if (active && Number.isFinite(balance)) setQuestCoinBalance(balance);
    };
    window.addEventListener('lingoquest:quest-balance', handleBalance);
    if (currentStudent && supabase) {
      setQuestCoinBalance(null);
      questGame<{ balance: number }>('wallet')
        .then(({ balance }) => { if (active) setQuestCoinBalance(balance); })
        .catch(() => { if (active) setQuestCoinBalance(null); });
    } else {
      setQuestCoinBalance(null);
    }
    return () => {
      active = false;
      window.removeEventListener('lingoquest:quest-balance', handleBalance);
    };
  }, [currentStudent?.id]);

  // Always lock student to their enrolled grade level
  useEffect(() => {
    if (currentStudent) {
      setBrowseGrade((prev) => (prev !== currentStudent.gradeLevel ? currentStudent.gradeLevel : prev));
      setIsPersonalizationMode(false);
    }
  }, [currentStudent?.id, currentStudent?.gradeLevel]);

  // ----------------------------------------------------
  // Session Inactivity Tracker & Timeout Guard
  // ----------------------------------------------------
  useEffect(() => {
    const handleUserInteraction = () => {
      lastActivityTimeRef.current = Date.now();
    };

    window.addEventListener('mousemove', handleUserInteraction);
    window.addEventListener('keydown', handleUserInteraction);
    window.addEventListener('click', handleUserInteraction);
    window.addEventListener('scroll', handleUserInteraction);

    const checkInterval = setInterval(() => {
      if (currentView !== 'AUTH' && currentUser) {
        const idleDuration = Date.now() - lastActivityTimeRef.current;
        if (idleDuration > SESSION_INACTIVITY_LIMIT_MS) {
          setIsSessionTimeoutOpen(true);
        }
      }
    }, 15000);

    return () => {
      window.removeEventListener('mousemove', handleUserInteraction);
      window.removeEventListener('keydown', handleUserInteraction);
      window.removeEventListener('click', handleUserInteraction);
      window.removeEventListener('scroll', handleUserInteraction);
      clearInterval(checkInterval);
    };
  }, [currentView, currentUser]);

  const handleSessionTimeoutLogOut = () => {
    setIsSessionTimeoutOpen(false);
    handleLogOut();
  };

  const handleStayLoggedIn = () => {
    lastActivityTimeRef.current = Date.now();
    setIsSessionTimeoutOpen(false);
  };

  // ----------------------------------------------------
  // Route Guards by Role
  // ----------------------------------------------------
  useEffect(() => {
    if (authLoading || (authUser && !currentUser)) return;
    if (currentView === 'AUTH') {
      if (authUser && currentUser) {
        setCurrentView(currentUser.role === 'admin' ? 'ADMIN' : currentUser.role === 'teacher' ? 'TEACHER' : 'STUDENT_DASHBOARD');
      }
      return;
    }

    if (!currentUser) {
      setCurrentView('AUTH');
      return;
    }

    if (currentUser.role === 'teacher') {
      if (currentUser.status === 'pending' || currentUser.status === 'rejected' || currentUser.status === 'suspended') {
        setCurrentView('WAITING_APPROVAL');
      } else if (currentView !== 'TEACHER' && currentView !== 'MAP') {
        setCurrentView('TEACHER');
      }
    } else if (currentUser.role === 'admin') {
      if (currentUser.status !== 'approved') {
        setCurrentView('WAITING_APPROVAL');
      } else if (currentView === 'WAITING_APPROVAL' || currentView === 'STUDENT_DASHBOARD' ||
        currentView === 'ACCOUNT') {
        setCurrentView('ADMIN');
      }
    } else if (currentUser.role === 'student') {
      const studentAcc = currentUser as StudentAccount;
      if (
        studentAcc.status === 'pending' ||
        studentAcc.status === 'rejected' || studentAcc.status === 'suspended' ||
        studentAcc.enrollmentStatus === 'pending_review' ||
        studentAcc.enrollmentStatus === 'rejected'
      ) {
        setCurrentView('WAITING_APPROVAL');
      } else if (currentView === 'TEACHER' || currentView === 'ADMIN' || currentView === 'WAITING_APPROVAL') {
        setCurrentView('MAP');
      }
    }
  }, [authLoading, authUser, currentUser, currentView]);

  // Login handler
  const handleLoginSuccess = (account: UserAccount) => {
    soundFX.playPass();
    customTransitionTriggeredRef.current = true;
    const roleLabel =
      account.role === 'admin'
        ? 'admin console'
        : account.role === 'teacher'
        ? 'classroom dashboard'
        : `Grade ${account.gradeLevel} portal`;
    const firstName = account.name.trim().split(/\s+/)[0];

    triggerLogoTransition({
      title: firstName ? `Welcome aboard, ${firstName}!` : 'Welcome aboard!',
      subtitle: `Opening your ${roleLabel}…`,
      kind: 'signin',
      durationMs: 1800,
    });

    if (account.role === 'student') {
      setStudents((prev) =>
        prev.some((s) => s.id === account.id)
          ? prev.map((s) => (s.id === account.id ? (account as StudentAccount) : s))
          : [account as StudentAccount, ...prev]
      );

      if (supabase) {
        hydrateStudentProgressFromSupabase(account as StudentAccount)
          .then((merged) => {
            setStudents((prev) => prev.map((s) => s.id === account.id ? merged : s));
          })
          .catch((error) => console.warn('Supabase progress hydration failed:', error));
      }
    } else if (account.role === 'teacher') {
      setTeachers((prev) =>
        prev.some((t) => t.id === account.id)
          ? prev.map((t) => (t.id === account.id ? (account as TeacherAccount) : t))
          : [account as TeacherAccount, ...prev]
      );
    } else if (account.role === 'admin') {
      setAdmins((prev) =>
        prev.some((a) => a.id === account.id)
          ? prev.map((a) => (a.id === account.id ? (account as AdminAccount) : a))
          : [account as AdminAccount, ...prev]
      );
    }

    setCurrentUserId(account.id);
    lastActivityTimeRef.current = Date.now();

    if (account.role === 'teacher') {
      if (account.status === 'pending' || account.status === 'rejected' || account.status === 'suspended') {
        setCurrentView('WAITING_APPROVAL');
      } else {
        setCurrentView('TEACHER');
      }
    } else if (account.role === 'admin') {
      setCurrentView(account.status === 'approved' ? 'ADMIN' : 'WAITING_APPROVAL');
    } else {
      setBrowseGrade(account.gradeLevel);
      setIsPersonalizationMode(false);
      const studentAcc = account as StudentAccount;
      if (
        studentAcc.status === 'pending' ||
        studentAcc.status === 'rejected' || studentAcc.status === 'suspended' ||
        studentAcc.enrollmentStatus === 'pending_review' ||
        studentAcc.enrollmentStatus === 'rejected'
      ) {
        setCurrentView('WAITING_APPROVAL');
      } else {
        setCurrentView('STUDENT_DASHBOARD');
      }
    }
  };

  const handleOpenEmailInbox = (filterEmail?: string) => {
    soundFX.playClick();
    setEmailModalFilter(filterEmail || '');
    setIsEmailModalOpen(true);
  };

  // Student Profile & Credentials Updates (Name, Email, Password, Picture, Section)
  const handleUpdateStudentProfile = async (updates: {
    name?: string;
    email?: string;
    password?: string;
    photoUrl?: string;
    section?: string;
    lrn?: string;
    learnerId?: string;
    gradeLevel?: GradeLevel;
    schoolName?: string;
  }): Promise<{ success: boolean; student?: StudentAccount; error?: string }> => {
    if (!currentStudent) {
      return { success: false, error: 'No active student session found.' };
    }
    const res = await apiUpdateStudentProfile(currentStudent.id, updates);
    if (res.success && res.student) {
      const updated = res.student;
      setStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      return { success: true, student: updated };
    }
    return { success: false, error: res.error || 'Failed to update student profile.' };
  };

  // Teacher updating a student's information (Grade level, LRN verification, School name, Section)
  const handleTeacherUpdateStudent = async (
    studentId: string,
    updates: {
      gradeLevel?: GradeLevel;
      lrn?: string;
      learnerId?: string;
      schoolName?: string;
      section?: string;
      name?: string;
    }
  ): Promise<{ success: boolean; student?: StudentAccount; error?: string }> => {
    if (!currentTeacher) return { success: false, error: 'Sign in as the assigned teacher.' };
    try {
      const confirmed = await saveClassroomStudent(studentId, updates);
      const existing = classroom.get(studentId);
      const updated = { ...confirmed, ...(existing ? {
        points: existing.points, badges: existing.badges, completedModules: existing.completedModules,
        progressByModule: existing.progressByModule, writingSubmissions: existing.writingSubmissions,
        personalizationHistory: existing.personalizationHistory,
      } : {}) };
      setStudents(previous => previous.some(student => student.id === studentId)
        ? previous.map(student => student.id === studentId ? updated : student) : [...previous, updated]);
      setRegistrationQueue(previous => previous.map(student => student.id === studentId ? updated : student));
      return { success: true, student: updated };
    } catch (failure) {
      return { success: false, error: failure instanceof Error ? failure.message : 'Failed to save learner details.' };
    }
  };

  // Password Recovery linked to email for both Students and Teachers
  const handleRecoverPassword = async (
    role: 'student' | 'teacher',
    identifier: string,
    email: string,
    newPassword: string
  ): Promise<{ success: boolean; user?: UserAccount; error?: string }> => {
    const res = await apiRecoverUserPassword({
      role,
      identifier,
      email,
      newPassword,
    });
    if (res.success && res.user) {
      if (role === 'student') {
        const updatedStu = res.user as StudentAccount;
        setStudents((prev) => prev.map((s) => (s.id === updatedStu.id ? updatedStu : s)));
      } else {
        const updatedTch = res.user as TeacherAccount;
        setTeachers((prev) => prev.map((t) => (t.id === updatedTch.id ? updatedTch : t)));
      }
    }
    return res;
  };

  const handleRefreshApprovalStatus = async () => {
    const response = await privateBootstrap();
    const own = response.users.find(account => account.id === authUser?.uid);
    if (!own) throw new Error('Please sign in again to check your status.');
    if (own.role === 'student') setStudents(prev => prev.map(student => student.id === own.id ? own : student));
    if (own.role === 'teacher') setTeachers(prev => prev.map(teacher => teacher.id === own.id ? own : teacher));
    if (own.role === 'admin') setAdmins(prev => prev.map(admin => admin.id === own.id ? own : admin));
    return own.status;
  };

  // Log Out
  const handleLogOut = () => {
    setShowFooterRecovery(false);
    soundFX.playClick();
    customTransitionTriggeredRef.current = true;
    triggerLogoTransition({
      title: 'Signing Out of LingoQuest...',
      subtitle: 'Saving your progress & returning to Sign In...',
      kind: 'logout',
      durationMs: 620,
    });
    authLogout().catch(() => {});
    setStudents([]); setTeachers([]); setAdmins([]); setAuditLogs([]);
    setEmailNotifications([]); setSystemFeedback([]); setLatestToastEmail(null);
    setCurrentUserId('');
    try {
      localStorage.removeItem(STORAGE_KEY_CURRENT_USER);
    } catch (e) {
      console.error('Failed to clear current user ID', e);
    }
    setIsMobileMenuOpen(false);
    setIsSessionTimeoutOpen(false);
    setCurrentView('AUTH');
  };

  // Module selection from map or progress
  const handleSelectModule = (mod: Module, startDirectlyInQuiz: boolean = false) => {
    soundFX.playClick();
    // Strictly prevent student from opening modules from other grade levels
    if (currentStudent) {
      if (mod.gradeLevel !== currentStudent.gradeLevel) {
        soundFX.playIncorrect();
        return;
      }
      if (!isStudentModuleUnlocked(mod, currentStudent, modules)) {
        soundFX.playIncorrect();
        return;
      }
    }
    setSelectedModule(mod);
    setBrowseGrade(mod.gradeLevel);
    const isLessonDone = Boolean(currentStudent && (currentStudent.progressByModule[mod.id]?.lessonCompleted || currentStudent.progressByModule[mod.id]?.isBridgeRestored || currentStudent.completedModules.includes(mod.id)));
    setLessonInitialStage(startDirectlyInQuiz && (isLessonDone || (!currentStudent && canPreviewTeacherQuiz(mod.gradeLevel))) ? 'QUIZ_SETUP' : 'LESSON');
    setCurrentView('LESSON_QUIZ');
  };

  // Complete lesson
  const handleCompleteLesson = async (moduleId: string) => {
    if (!currentStudent || selectedModule?.id !== moduleId) throw new Error('Please reopen your lesson.');
    if (!supabase) throw new Error('Please reconnect before completing this lesson.');
    const studentId = currentStudent.id;
    const { data: completed, error } = await supabase.rpc('complete_student_lesson', { p_module: moduleId });
    if (error || !completed?.moduleProgress) {
      throw new Error(error?.message || 'The lesson completion could not be saved.');
    }
    setStudents(prev => prev.map(student => student.id === studentId ? {
      ...student,
      points: Math.max(student.points, Number(completed.xp)),
      badges: Array.from(new Set([...student.badges, ...completed.badges])),
      progressByModule: {
        ...student.progressByModule,
        [moduleId]: {
          ...completed.moduleProgress,
          ...student.progressByModule[moduleId],
          lessonCompleted: true,
        },
      },
    } : student));
  };

  const handleSubmitQuizResult = async (sessionId: string): Promise<QuizCompletionReward> => {
    if (!currentStudent || !supabase) throw new Error('Reconnect to LingoQuest before saving this quiz.');
    const studentId = currentStudent.id;
    const { data, error } = await supabase.rpc('settle_student_quiz_rewards', { p_session: sessionId });
    if (error || !data?.moduleProgress) throw new Error(error?.message || 'Your quiz reward could not be loaded.');

    const reward = data as QuizCompletionReward & {
      xp: number;
      badges: string[];
      completedModules: string[];
      moduleId: string;
      moduleProgress: ModuleProgress;
    };
    setStudents(prev => prev.map(student => student.id === studentId ? {
      ...student,
      points: Math.max(student.points, reward.xp),
      badges: Array.from(new Set([...student.badges, ...reward.badges])),
      completedModules: Array.from(new Set([...student.completedModules, ...reward.completedModules])),
      progressByModule: { ...student.progressByModule, [reward.moduleId]: reward.moduleProgress },
    } : student));
    return reward;
  };

  // Next module in sequence
  const currentGradeModules = modules
    .filter((m) => m.gradeLevel === selectedModule?.gradeLevel)
    .sort((a, b) => a.moduleNumber - b.moduleNumber || a.quarter - b.quarter);
  const currentModIdx = currentGradeModules.findIndex((m) => m.id === selectedModule?.id);
  const nextModule =
    currentModIdx >= 0 && currentModIdx < currentGradeModules.length - 1
      ? currentGradeModules[currentModIdx + 1]
      : null;

  const handleAdvanceToNextModule = () => {
    if (nextModule) {
      handleSelectModule(nextModule, false);
    } else {
      setCurrentView('MAP');
    }
  };

  // Open writing lab
  const handleOpenWritingLabWithPrompt = (mod: Module) => {
    setSelectedModule(mod);
    setCurrentView('WRITING');
  };

  // Save writing submission
  const handleSaveWritingSubmission = (submission: WritingSubmissionRecord) => {
    if (!currentStudent) return;
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== currentStudent.id) return s;
        const updatedBadges = Array.from(new Set([...s.badges, 'ai_writer']));
        return {
          ...s,
          points: s.points + 100,
          badges: updatedBadges,
          writingSubmissions: [submission, ...(s.writingSubmissions || [])],
        };
      })
    );
  };

  // Grade exploration - strictly disabled for enrolled students
  const handleTogglePersonalization = (enabled: boolean, targetGrade?: GradeLevel) => {
    if (currentStudent) {
      // Enrolled students are strictly locked to their assigned grade level
      setBrowseGrade(currentStudent.gradeLevel);
      setIsPersonalizationMode(false);
      return;
    }
    if (targetGrade) {
      setBrowseGrade(targetGrade);
      setIsPersonalizationMode(enabled);
    } else {
      setIsPersonalizationMode(enabled);
    }
  };

  // Admin Actions
  const changeDivisionAccount = async (id: string, action: 'suspend' | 'restore' | 'archive', reason?: string) => {
    if (currentAdmin?.adminScope !== 'division') return false;
    try {
      const status = await setDivisionAccountStatus(id, action, reason);
      const update = <T extends UserAccount,>(accounts: T[]) => accounts.map(account => account.id === id
        ? { ...account, status, isActive: status === 'approved', suspensionReason: status === 'suspended' ? reason : undefined } : account);
      setStudents(update);
      setTeachers(update);
      setAdmins(update);
      setRegistrationQueue(update);
      return true;
    } catch (failure) {
      setQueueError(failure instanceof Error ? failure.message : 'Could not save the account change.');
      return false;
    }
  };
  const handleAdminSuspendUser = (id: string, reason: string) => changeDivisionAccount(id, 'suspend', reason);
  const handleAdminReactivateUser = (id: string) => changeDivisionAccount(id, 'restore');
  const handleAdminArchiveAccount = (id: string, reason?: string) => changeDivisionAccount(id, 'archive', reason);
  const handleAdminCreateModule = async (mod: Module) => {
    if (!currentAdmin) return mod;
    const created = await apiCreateNewModule(mod, currentAdmin);
    setModules((prev) => [created, ...prev.filter((m) => m.id !== created.id)]);
    apiGetAuditLogs().then(setAuditLogs);
    return created;
  };

  const handleAdminUpdateModule = async (mod: Module) => {
    if (!currentAdmin) return mod;
    const updated = await apiUpdateExistingModule(mod, currentAdmin);
    setModules((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    apiGetAuditLogs().then(setAuditLogs);
    return updated;
  };

  const handleAdminDeleteModule = async (moduleId: string, moduleTitle: string) => {
    if (!currentAdmin) return false;
    const ok = await apiDeleteExistingModule(moduleId, moduleTitle, currentAdmin);
    if (ok) {
      setModules((prev) => prev.filter((m) => m.id !== moduleId));
      apiGetAuditLogs().then(setAuditLogs);
    }
    return ok;
  };


  const handleAdminArchiveAuditLog = async (logId: string) => {
    if (!currentAdmin) return false;
    const ok = await apiArchiveAuditLog(logId, currentAdmin);
    if (ok) {
      const now = new Date().toISOString();
      setAuditLogs((prev) =>
        prev.map((l) =>
          l.id === logId
            ? { ...l, isArchived: true, archivedAt: now, archivedBy: currentAdmin.name }
            : l
        )
      );
    }
    return ok;
  };

  const handleAdminUnarchiveAuditLog = async (logId: string) => {
    if (!currentAdmin) return false;
    const ok = await apiUnarchiveAuditLog(logId, currentAdmin);
    if (ok) {
      setAuditLogs((prev) =>
        prev.map((l) =>
          l.id === logId ? { ...l, isArchived: false, archivedAt: undefined, archivedBy: undefined } : l
        )
      );
    }
    return ok;
  };

  const handleAdminDeleteAuditLog = async (logId: string) => {
    if (!currentAdmin) return false;
    const ok = await apiDeleteAuditLog(logId, currentAdmin);
    if (ok) {
      setAuditLogs((prev) => prev.filter((l) => l.id !== logId));
    }
    return ok;
  };

  const handleAdminBulkArchiveAuditLogs = async (logIds: string[]) => {
    if (!currentAdmin || logIds.length === 0) return false;
    const ok = await apiBulkArchiveAuditLogs(logIds, currentAdmin);
    if (ok) {
      const idSet = new Set(logIds);
      const now = new Date().toISOString();
      setAuditLogs((prev) =>
        prev.map((l) =>
          idSet.has(l.id)
            ? { ...l, isArchived: true, archivedAt: now, archivedBy: currentAdmin.name }
            : l
        )
      );
    }
    return ok;
  };

  const handleAdminBulkDeleteAuditLogs = async (logIds: string[]) => {
    if (!currentAdmin || logIds.length === 0) return false;
    const ok = await apiBulkDeleteAuditLogs(logIds, currentAdmin);
    if (ok) {
      const idSet = new Set(logIds);
      setAuditLogs((prev) => prev.filter((l) => !idSet.has(l.id)));
    }
    return ok;
  };

  const handleTeacherReviewStudent = async (
    studentId: string,
    action: 'approve' | 'reject',
    updates?: {
      name?: string;
      lrn?: string;
      gradeLevel?: GradeLevel;
      schoolName?: string;
      section?: string;
    },
    note?: string
  ): Promise<{ success: boolean; student?: StudentAccount; error?: string }> => {
    if (!currentTeacher) {
      return { success: false, error: 'No active teacher session found.' };
    }
    try {
      await saveRegistrationReview(studentId, action, { edits: updates, note });
      await refreshRegistrationQueue();
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const loadDivisionFeedback = async () => {
    try { setSystemFeedback(await staffOperation<SystemFeedbackRecord[]>('division_support_feedback')); }
    catch { setQueueError('Could not load the division support inbox. Try refreshing.'); }
  };

  useEffect(() => {
    if (currentView !== 'ADMIN' || currentAdmin?.adminScope !== 'division') return;
    let current = true;
    staffOperation<SystemFeedbackRecord[]>('division_support_feedback').then(records => {
      if (current) setSystemFeedback(records);
    }).catch(() => {
      if (current) setQueueError('Could not load the division support inbox. Try refreshing.');
    });
    return () => { current = false; };
  }, [currentView, currentAdmin?.id, currentAdmin?.adminScope]);

  const handleRefreshAdminData = async () => {
    await refreshRegistrationQueue();
    await loadDivisionFeedback();
  };

  const handleUserSubmitFeedback = async (payload: {
    category: FeedbackCategory; priority: FeedbackPriority; targetArea: string; subject: string; message: string;
  }): Promise<SystemFeedbackRecord> => {
    const created = await staffOperation<SystemFeedbackRecord>('submit_support_feedback', { p_feedback: payload });
    setSystemFeedback(items => [created, ...items.filter(item => item.id !== created.id)]);
    return created;
  };

  const handleAdminUpdateFeedbackStatus = async (id: string, updates: { status: FeedbackStatus; adminResponse?: string }) => {
    const item = await staffOperation<SystemFeedbackRecord>('division_update_feedback',
      { p_id: id, p_status: updates.status, p_response: updates.adminResponse ?? null });
    setSystemFeedback(items => items.map(existing => existing.id === id ? item : existing));
  };

  const handleAdminDeleteFeedback = async (id: string) => {
    await staffOperation('division_update_feedback', { p_id: id, p_status: 'archive' });
    setSystemFeedback(items => items.filter(item => item.id !== id));
  };

  if (authenticatorRequired && authUser) {
    return <AuthenticatorChallenge key={authUser.uid} onSignOut={handleLogOut} />;
  }

  if (authLoading || (authUser && !currentUser)) {
    if (!restoreFailed) {
      return (
        <main className="min-h-screen bg-[#071527]" aria-busy="true">
          <LogoTransitionOverlay active title="Opening LingoQuest…" subtitle="" />
        </main>
      );
    }
    return (
      <main className="grid min-h-screen place-items-center bg-[#071527] p-6 text-center text-white">
        <div className="space-y-4">
          <LingoQuestLogo size="lg" variant="reversed" align="center" />
          <p role="alert">Your dashboard could not be loaded.</p>
          <button type="button" className="min-h-11 rounded-lg bg-sky-800 px-4 text-white" onClick={() => {
            setRestoreFailed(false);
            setRestoreAttempt(attempt => attempt + 1);
          }}>Try again</button>
          <button type="button" className="ml-2 min-h-11 px-3 underline" onClick={handleLogOut}>Sign out</button>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#231F20] flex flex-col font-sans selection:bg-[#22C55E]/25 selection:text-[#231F20]">
      {/* Persistent Offline / Online Connection Status Toast */}
      <NetworkStatusToast />

      {logoTransition.kind === 'signin' ? (
        logoTransition.active && <SignInWelcome
          exiting={logoTransition.exiting}
          title={logoTransition.title}
          subtitle={logoTransition.subtitle}
          onSkip={dismissLogoTransition}
        />
      ) : (
        <LogoTransitionOverlay
          active={logoTransition.active}
          exiting={logoTransition.exiting}
          title={logoTransition.title}
          subtitle={logoTransition.subtitle}
          kind={logoTransition.kind}
        />
      )}

      {/* Session Inactivity Timeout Modal */}
      {isSessionTimeoutOpen && (
        <div className="fixed inset-0 z-50 nipa-modal-backdrop flex items-center justify-center p-4">
          <div className="linocut-card rounded-2xl max-w-md w-full overflow-hidden text-center jeepney-modal-enter">
            <InabelWovenStrip variant="crimson" height={10} />
            <div className="p-6 space-y-4 bg-[#FFFDFB]">
              <div className="w-12 h-12 rounded-2xl bg-[#FFF3E0] border-2 border-[#231F20] text-[#D84315] flex items-center justify-center mx-auto">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black font-display text-[#231F20]">Session Timeout Warning</h3>
              <p className="text-xs text-[#6D4C41]">
                You have been inactive for over 15 minutes. For security compliance with DepEd student and faculty privacy, your session will expire.
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  onClick={handleStayLoggedIn}
                  className="px-5 py-2.5 rounded-xl btn-fiesta font-bold text-xs cursor-pointer"
                >
                  Stay Logged In
                </button>
                <button
                  onClick={handleSessionTimeoutLogOut}
                  className="px-5 py-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#EFEBE9] border-2 border-[#231F20] text-[#231F20] font-bold text-xs transition cursor-pointer"
                >
                  Log Out Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top Universal App Navigation Bar (Neo-Filipiniana & Folk-Mural Edition) */}
      {currentView !== 'AUTH' && currentView !== 'WAITING_APPROVAL' && (
        <header data-dashboard-theme className="sticky top-0 z-40 bg-[#07192F] text-[#FAF7F2] border-b border-[#2378A6] shadow-sm">
          {/* Traditional Handwoven Inabel & Yakan Geometric Top Strip */}
          <InabelWovenStrip variant="crimson" height={8} />

          <div className={`lq-page flex items-center justify-between gap-y-2 py-2 ${currentStudent ? 'gap-x-1 lg:flex-wrap lg:gap-x-4' : 'flex-wrap gap-x-4'}`}>
            {/* Brand Logo & Tagline */}
            <button
              type="button"
              aria-label="LingoQuest home"
              onClick={() => {
                soundFX.playClick();
                if (currentUser?.role === 'admin') setCurrentView('ADMIN');
                else if (currentUser?.role === 'teacher') setCurrentView('TEACHER');
                else setCurrentView('STUDENT_DASHBOARD');
              }}
              className="cursor-pointer shrink-0 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300"
            >
              {currentStudent && <span className="lg:hidden"><LingoQuestLogo size={25} textColor="light" showTagline={false} /></span>}
              <span className={currentStudent ? 'hidden lg:block' : undefined}><LingoQuestLogo size="sm" textColor="light" animated /></span>
            </button>

            {/* Navigation Links based on Active Role */}
            {currentUser && (
              <nav aria-label="Primary navigation" className="hidden lg:flex order-3 basis-full items-center justify-center gap-1 border-t border-sky-400/20 pt-2 pb-1 text-xs font-bold text-[#FAF7F2] whitespace-nowrap [&>button]:min-h-11 [&>button]:shrink-0 [&>button]:px-4">
                {currentUser.role === 'student' && STUDENT_NAVIGATION.map(item=><button key={item.view} onClick={()=>navigateStudent(item.view)} aria-current={activeStudentView(item.view)?'page':undefined} className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${activeStudentView(item.view)?'bg-[#0F766E] text-white border border-[#22C55E] font-extrabold':'hover:text-[#22C55E] hover:bg-white/5'}`}>{item.label}</button>)}

                {currentUser.role === 'teacher' && (
                  <>
                    <button
                      onClick={() => {
                        soundFX.playClick();
                        setCurrentView('TEACHER');
                      }}
                      className={`px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
                        currentView === 'TEACHER'
                          ? 'bg-[#0F766E] text-[#FFFDFB] border border-[#22C55E] shadow-[2px_2px_0px_#22C55E] font-extrabold'
                          : 'hover:text-[#22C55E] hover:bg-white/5'
                      }`}
                    >
                      Classroom Dashboard
                    </button>
                    <button
                      onClick={() => openTeacherPreview()}
                      className={`px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
                        currentView === 'MAP' || currentView === 'LESSON_QUIZ'
                          ? 'bg-[#0F766E] text-[#FFFDFB] border border-[#22C55E] shadow-[2px_2px_0px_#22C55E] font-extrabold'
                          : 'hover:text-[#22C55E] hover:bg-white/5'
                      }`}
                    >
                      Preview Islands Map (Grades 7–10)
                    </button>
                  </>
                )}

                {currentUser.role === 'admin' && (
                  <>
                    <button
                      onClick={() => {
                        soundFX.playClick();
                        setCurrentView('ADMIN');
                      }}
                      className={`px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
                        currentView === 'ADMIN'
                          ? 'bg-[#22C55E] text-[#231F20] border border-[#FFFDFB] font-black'
                          : 'hover:text-[#22C55E] hover:bg-white/5'
                      }`}
                    >
                      {currentUser.adminScope === 'division' ? 'Division Dashboard' : 'School Dashboard'}
                    </button>
                    <button
                      onClick={() => {
                        soundFX.playClick();
                        setCurrentView('MAP');
                      }}
                      className={`px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
                        currentView === 'MAP' || currentView === 'LESSON_QUIZ'
                          ? 'bg-[#22C55E] text-[#231F20] border border-[#FFFDFB] font-bold'
                          : 'hover:text-[#22C55E] hover:bg-white/5'
                      }`}
                    >
                      Preview Islands Map (Grades 7–10)
                    </button>
                  </>
                )}
              </nav>
            )}

            {/* Right Header Controls: separate permanent XP and spendable Quest Coins */}
            <div className={`ml-auto flex min-w-0 max-w-full items-center justify-end ${currentStudent ? 'gap-1 lg:flex-wrap lg:gap-2' : 'flex-wrap gap-2'}`}>
              {currentStudent && (
                <div className="mr-1 hidden items-center gap-2 lg:flex">
                  {/* Permanent learning progress */}
                  <div
                    className="flex items-center gap-2 rounded-xl border border-sky-400/70 bg-gradient-to-br from-[#123B63] to-[#07192F] px-2.5 py-1 text-white shadow-[2px_2px_0px_#0284C7]"
                    title="Permanent XP for levels and achievements"
                    aria-label={`${currentStudent.points} permanent XP`}
                  >
                    <PhilippineSunMedallion size={20} />
                    <span className="flex flex-col leading-tight"><span className="text-[9px] font-black uppercase tracking-wide text-sky-200">Permanent XP</span><span className="font-mono text-sm font-black tabular-nums">{currentStudent.points.toLocaleString()}</span></span>
                  </div>

                  {/* Spendable wallet balance opens the Quest Market */}
                  <button
                    type="button"
                    onClick={() => { soundFX.playClick(); setCurrentView('MARKET'); }}
                    className="flex items-center gap-2 rounded-xl border border-emerald-300/80 bg-gradient-to-br from-[#0F766E] to-[#0A4262] px-2.5 py-1 text-white shadow-[2px_2px_0px_#22C55E] transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
                    title="Open Quest Market"
                    aria-label={`${questCoinBalance ?? 'Loading'} Quest Coins. Open Quest Market`}
                  >
                    <Coins className="h-5 w-5 shrink-0 text-amber-200" aria-hidden="true" />
                    <span className="flex flex-col text-left leading-tight"><span className="text-[9px] font-black uppercase tracking-wide text-emerald-100">Quest Coins</span><span className="font-mono text-sm font-black tabular-nums">{questCoinBalance === null ? '—' : questCoinBalance.toLocaleString()}</span></span>
                  </button>
                </div>
              )}

              <span className={currentStudent ? 'hidden lg:inline-flex' : 'inline-flex'}><QuickAudioToggle /></span>
              {currentView === 'LESSON_QUIZ' && <AudioSettings compact />}

              {currentUser?.role === 'teacher' && currentUser.status === 'approved' && (
                <button
                  type="button"
                  onClick={() => handleOpenEmailInbox('')}
                  className="relative px-2.5 py-1.5 rounded-xl bg-[#00838F]/30 hover:bg-[#00838F]/50 border border-[#00838F] text-[#FAF7F2] text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  title="Review student credentials and enrollment confirmations"
                  aria-label="Review student credentials"
                >
                  <Mail className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />
                  <span className="hidden md:inline">Review Student Credentials</span>
                </button>
              )}

              

              {/* User Account / Role Pill */}
              {currentUser ? (
                <div ref={accountMenuRef} className="relative flex items-center gap-2 pl-2 border-l border-[#2563EB]/50">
                  {(currentUser.role === 'student' || currentPrincipal) ? (
                    <><button
                      type="button"
                      onClick={() => {
                        soundFX.playClick();
                        setIsAccountMenuOpen(open=>!open);
                      }}
                      className="flex min-h-11 items-center gap-2 rounded-xl px-1 py-1 text-left transition hover:bg-white/10 lg:px-2.5"
                      title="Open account menu"
                      aria-label="Account menu"
                      aria-expanded={isAccountMenuOpen}
                      aria-controls={currentPrincipal ? "principal-account-menu" : "student-account-menu"}
                    >
                      {currentStudent?.photoUrl ? (
                        <img
                          src={currentStudent.photoUrl}
                          alt={currentUser.name}
                          className="w-8 h-8 rounded-lg object-cover border-2 border-[#22C55E] shadow-sm shrink-0 group-hover:scale-105 transition-transform"
                        />

                  ) : (
                        <div className="w-8 h-8 rounded-lg bg-[#0F766E] border-2 border-[#22C55E] flex items-center justify-center text-xs font-bold text-[#FFFDFB] shadow-sm shrink-0 group-hover:scale-105 transition-transform">
                          {currentUser.name
                            .split(' ')
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((p) => p[0])
                            .join('')
                            .toUpperCase() || (currentPrincipal ? 'P' : 'S')}
                        </div>
                      )}
                      <div className="hidden text-left lg:block">
                        <div className="text-xs font-bold text-[#FAF7F2] truncate max-w-[150px] group-hover:text-[#22C55E] transition-colors">
                          {currentUser.name}
                        </div>
                        <div className="text-[10px] font-black uppercase tracking-wider text-[#22C55E]">
                          {currentPrincipal ? 'SCHOOL PRINCIPAL' : `STUDENT • G${(currentUser as StudentAccount).gradeLevel}`}
                        </div>
                      </div>
                    </button>
                    {isAccountMenuOpen && (
                      <nav id={currentPrincipal ? 'principal-account-menu' : 'student-account-menu'} aria-label="Account actions"
                        className="absolute right-0 top-full z-50 mt-3 w-64 max-w-[85vw] overflow-hidden rounded-2xl border border-sky-400/40 bg-[#07192F] text-white shadow-xl">
                        <InabelWovenStrip variant="azure" height={8} />
                        <div className="space-y-1 p-2">
                          <button className="min-h-11 w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-white/10" onClick={() => {
                            if (currentPrincipal) {
                              setPrincipalSettingsRequest({ help: false });
                              navigateStudent('ADMIN');
                            } else navigateStudent('ACCOUNT');
                          }}>Account Settings</button>
                          <button className="min-h-11 w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-white/10" onClick={() => {
                            if (currentPrincipal) {
                              setPrincipalSettingsRequest({ help: true });
                              navigateStudent('ADMIN');
                              return;
                            }
                            setIsAccountMenuOpen(false);
                            window.location.hash = 'legal/privacy';
                          }}>{currentPrincipal ? 'Help & Privacy' : 'Privacy & Help'}</button>
                          {currentView !== 'LESSON_QUIZ' && <AudioSettings inAccountMenu />}
                          <button className="min-h-11 w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-white/10" onClick={() => {
                            setIsAccountMenuOpen(false);
                            handleLogOut();
                          }}>Sign Out</button>
                        </div>
                      </nav>
                    )}</>
                  ) : (
                    <div className="text-left hidden sm:block">
                      <div className="text-xs font-bold text-[#FAF7F2] truncate max-w-[150px]">
                        {currentUser.name}
                      </div>
                      <div className="text-[10px] font-black uppercase tracking-wider text-[#22C55E]">
                        {currentUser.role === 'admin'
                          ? 'ADMINISTRATOR'
                          : `TEACHER (${currentUser.classCode || 'PENDING'})`}
                      </div>
                    </div>
                  )}

                  {currentUser.role!=='student' && !currentPrincipal && (                  <button
                    onClick={handleLogOut}
                    className="h-10 w-10 flex items-center justify-center rounded-xl text-[#FAF7F2]/80 hover:text-[#22C55E] hover:bg-[#0F766E]/40 transition cursor-pointer"
                    title="Sign In with Another Account / Sign Out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>)}
                </div>
              ) : (
                <button
                  onClick={() => setCurrentView('AUTH')}
                  className="px-4 py-2 rounded-xl btn-fiesta font-bold text-xs transition"
                >
                  Sign In
                </button>
              )}

              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label={isMobileMenuOpen ? 'Close navigation' : 'Open navigation'}
                aria-expanded={isMobileMenuOpen}
                aria-controls="lq-compact-navigation"
                className="lg:hidden h-11 w-11 flex items-center justify-center rounded-xl text-[#FAF7F2] hover:bg-white/10"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Dropdown */}
          {isMobileMenuOpen && currentUser && (
            <div id="lq-compact-navigation" className="max-h-[calc(100dvh-4.5rem)] space-y-1 overflow-y-auto border-t border-white/10 bg-[#07172C] px-4 py-3 lg:hidden [&>button]:min-h-11">
              {currentUser.role === 'student' && STUDENT_NAVIGATION.map(item=><button key={item.view} onClick={()=>navigateStudent(item.view)} aria-current={activeStudentView(item.view)?'page':undefined} className={`w-full text-left px-3 py-2 rounded-xl text-sm font-bold ${activeStudentView(item.view)?'bg-sky-900 text-white':'text-slate-200 hover:bg-white/5'}`}>{item.label}</button>)}

              {currentUser.role === 'teacher' && (
                <>
                  <button
                    onClick={() => {
                      setCurrentView('TEACHER');
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-sky-300 hover:bg-white/5"
                  >
                    Classroom Dashboard
                  </button>
                  <button
                    onClick={() => openTeacherPreview()}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-sky-300 hover:bg-white/5"
                  >
                    Preview Islands Map (Grades 7–10)
                  </button>
                </>
              )}

              {currentUser.role === 'admin' && (
                <>
                  <button
                    onClick={() => {
                      setCurrentView('ADMIN');
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-emerald-300 hover:bg-white/5"
                  >
                    {currentUser.adminScope === 'division' ? 'Division Dashboard' : 'School Dashboard'}
                  </button>
                  <button
                    onClick={() => {
                      soundFX.playClick();
                      setCurrentView('MAP');
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-emerald-300 hover:bg-white/5"
                  >
                    Preview Islands Map (Grades 7–10)
                  </button>
                </>
              )}

              <button
                onClick={() => {
                  handleLogOut();
                  setIsMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-950/40"
              >
                Sign Out / Switch Account
              </button>
            </div>
          )}
        </header>
      )}

      {/* Main Content View Switcher */}
      <main className={`flex-1 ${currentView === 'AUTH' || currentView === 'WAITING_APPROVAL' ? '' : 'pb-16'}`}>
        {authUser?.uid === currentUser?.id && currentUser?.status === 'approved' &&
          (currentUser.role === 'student' || currentUser.role === 'teacher') &&
          currentView !== 'AUTH' && currentView !== 'WAITING_APPROVAL' && (
          <DashboardGuide key={currentUser.id} accountId={currentUser.id} role={currentUser.role}
            currentView={currentView} onNavigate={navigateStudent} />
        )}
        <Suspense fallback={<DashboardLoading />}>
        {authUser && currentView !== 'AUTH' && currentView !== 'WAITING_APPROVAL' && !catalog ? (
          catalogFailed
            ? <p role="alert" className="p-6 text-center">Lessons could not be loaded. Refresh the page to try again.</p>
            : <DashboardLoading label="Loading lessons…" />
        ) : (
        <div key={currentView} className="animate-lq-page-enter">
        {/* Authentication View */}
        {currentView === 'AUTH' && (
          <AuthScreen
            onLoginSuccess={handleLoginSuccess}
            onRecoverPassword={handleRecoverPassword}
            onTriggerTransition={(title, subtitle) =>
              triggerLogoTransition({ title, subtitle, kind: 'navigate', durationMs: 380 })
            }
          />
        )}

        {/* Waiting for Admin Approval Screen */}
        {currentView === 'WAITING_APPROVAL' && (currentTeacher || currentStudent) && (
          <PendingApprovalScreen
            teacher={currentTeacher || undefined}
            student={currentStudent || undefined}
            onRefreshStatus={handleRefreshApprovalStatus}
            onLogOut={handleLogOut}
          />
        )}

        {currentView === 'WAITING_APPROVAL' && currentAdmin && (
          <PrincipalApplicationStatus account={currentAdmin} onRefresh={handleRefreshApprovalStatus} onSignOut={handleLogOut} />
        )}

        {/* Administrator Dashboard View */}
        {currentView === 'ADMIN' && currentAdmin && (
          <SchoolStaffDashboard
            key={currentAdmin.id}
            account={currentAdmin}
            pendingTeachers={faculty}
            refreshQueue={refreshRegistrationQueue}
            queueError={queueError}
            queueReady={queueReady}
            settingsRequest={principalSettingsRequest}
            accountSettings={currentPrincipal && (
              <PrincipalAccountSettings key={currentPrincipal.id} accountId={currentPrincipal.id}
                openHelp={principalSettingsRequest?.help}
                onProfileSaved={settings => setAdmins(accounts => accounts.map(account => account.id === currentPrincipal.id
                  ? { ...account, name: settings.display_name, email: settings.email } : account))}
              />
            )}
            onPreviewMap={() => {
              soundFX.playClick();
              setCurrentView('MAP');
            }}
            renderDivisionTools={currentAdmin.adminScope === 'division' ? schoolManagement =>
            <AdminDashboardView
            schoolManagement={schoolManagement}
            currentAdmin={currentAdmin}
            onOwnProfileSaved={settings => setAdmins(accounts => accounts.map(account => account.id === currentAdmin.id
              ? { ...account, name: settings.display_name, email: settings.email } : account))}
            admins={admins}
            allUsers={[...admins, ...faculty, ...students]}
            modules={modules}
            auditLogs={auditLogs}
            onSuspendUser={handleAdminSuspendUser}
            onReactivateUser={handleAdminReactivateUser}
            onCreateModule={handleAdminCreateModule}
            onUpdateModule={handleAdminUpdateModule}
            onDeleteModule={handleAdminDeleteModule}
            onArchiveAccount={handleAdminArchiveAccount}
            onArchiveAuditLog={handleAdminArchiveAuditLog}
            onUnarchiveAuditLog={handleAdminUnarchiveAuditLog}
            onDeleteAuditLog={handleAdminDeleteAuditLog}
            onBulkArchiveAuditLogs={handleAdminBulkArchiveAuditLogs}
            onBulkDeleteAuditLogs={handleAdminBulkDeleteAuditLogs}
            feedbackItems={systemFeedback}
            onUpdateFeedbackStatus={handleAdminUpdateFeedbackStatus}
            onDeleteFeedback={handleAdminDeleteFeedback}
            onRefreshData={handleRefreshAdminData}
            onPreviewAsStudent={(targetGrade) => {
              soundFX.playClick();
              if (targetGrade) {
                setBrowseGrade(targetGrade);
              }
              setCurrentView('MAP');
            }}
          /> : undefined}
          />
        )}

        {/* Teacher Dashboard View (Approved teachers only, scoped to their classCode) */}
        {currentView === 'TEACHER' && currentTeacher && currentTeacher.status === 'approved' && (
          <>{queueError && <p role="alert" className="p-3 text-center text-red-700">{queueError}</p>}<TeacherDashboardView
            currentTeacher={currentTeacher}
            students={Array.from(classroom.values(), learner => ({
              ...learner, isActive: learner.isActive && !(inactiveLearners?.teacher === teacherScopeId && inactiveLearners?.ids.includes(learner.id)),
            }))}
            allModules={modules}
            teachingAssignments={teachingAssignments}
            onAddStudent={async (newStu) => {
              const result = await submitTeacherEnrollment({ ...newStu, schoolName: currentTeacher.schoolName || '', classCode: currentTeacher.classCode });
              await refreshRegistrationQueue();
              return result;
            }}
            onToggleStudentStatus={async (id, active) => {
              try {
                const saved = await setLearnerActivity(id, active);
                setInactiveLearners(previous => {
                  const ids = previous?.teacher === currentTeacher.id ? previous.ids : [];
                  return { teacher: currentTeacher.id, ids: saved ? ids.filter(item => item !== id) : [...new Set([...ids, id])] };
                });
              } catch (failure) {
                setQueueError(failure instanceof Error ? failure.message : 'Could not change classroom status.');
              }
            }}
            onSwitchToStudentView={(student) => openTeacherPreview(student.gradeLevel)}
            accountSettings={
              <PrincipalAccountSettings key={currentTeacher.id} accountId={currentTeacher.id} isTeacher
                onProfileSaved={settings => setTeachers(accounts => accounts.map(account => account.id === currentTeacher.id
                  ? { ...account, name: settings.display_name, depEdEmail: settings.email, email: settings.email, department: settings.department ?? '' } : account))}
              />
            }
            onUpdateStudent={handleTeacherUpdateStudent}
            onReviewStudent={handleTeacherReviewStudent}
            onPreviewIslandMap={openTeacherPreview}
          /></>
        )}

        {/* Student Views */}
        {currentView === 'MAP' && (currentStudent || currentUser) && (
          <IslandMapView
            student={
              currentStudent || {
                id: 'preview-student',
                role: 'student',
                status: 'approved',
                name: currentUser?.name || 'Faculty Preview',
                email: currentUser?.email || 'faculty.preview@deped-davaoor.edu.ph',
                learnerId: '129485080000',
                lrn: '129485080000',
                gradeLevel: browseGrade,
                section: currentUser?.role === 'teacher' ? 'Faculty Preview' : 'Admin Preview',
                classCode: (currentUser as any)?.classCode || 'LQ-ENG-8492',
                teacherId: currentUser?.id || 'tch-marco-solis',
                username: currentUser?.email?.split('@')[0] || 'preview.faculty',
                points: 1500,
                badges: ['first_lesson', 'first_quiz_pass'],
                completedModules: modules.map((m) => m.id),
                progressByModule: modules.reduce((acc, m) => {
                  acc[m.id] = {
                    moduleId: m.id,
                    lessonCompleted: true,
                    isBridgeRestored: true,
                    bestScorePercent: 100,
                    attemptsCount: 1,
                    completedDifficulties: ['easy', 'moderate', 'hard'],
                    lastAttemptDate: '2026-10-09',
                    quizHistory: [],
                  };
                  return acc;
                }, {} as any),
                personalizationHistory: [],
                writingSubmissions: [],
                isActive: true,
                joinedDate: '2026-09-28',
              }
            }
            modules={modules}
            activeBrowseGrade={currentStudent ? currentStudent.gradeLevel : browseGrade}
            teacherQuizGrades={assignedTeacherGrades}
            isPersonalizationMode={false}
            isPreviewMode={!currentStudent && (currentUser?.role === 'teacher' || currentUser?.role === 'admin')}
            previewRole={currentUser?.role === 'teacher' ? 'teacher' : currentUser?.role === 'admin' ? 'admin' : null}
            onSelectGrade={(g) => {
              setBrowseGrade(g);
            }}
            onReturnToDashboard={() => {
              soundFX.playClick();
              setCurrentView(currentUser?.role === 'student' ? 'STUDENT_DASHBOARD' : currentUser?.role === 'teacher' ? 'TEACHER' : 'ADMIN');
            }}
            onOpenWritingLab={currentStudent ? () => navigateStudent('WRITING') : undefined}
            onTogglePersonalization={handleTogglePersonalization}
            onSelectModule={handleSelectModule}
          />
        )}

        {currentView === 'LESSON_QUIZ' && (currentStudent || currentUser) && selectedModule && (
          <LessonAndQuizView
            onSignInAgain={handleLogOut}
            module={selectedModule}
            nextModule={nextModule || null}
            initialStage={lessonInitialStage}
            lessonOnly={!currentStudent && !canPreviewTeacherQuiz(selectedModule.gradeLevel)}
            lessonCompleted={Boolean(currentStudent && (currentStudent.progressByModule[selectedModule.id]?.lessonCompleted || currentStudent.progressByModule[selectedModule.id]?.isBridgeRestored || currentStudent.completedModules.includes(selectedModule.id)))}
            isPersonalization={currentStudent ? selectedModule.gradeLevel !== currentStudent.gradeLevel : false}
            isPreviewMode={!currentStudent && (currentUser?.role === 'teacher' || currentUser?.role === 'admin')}
            previewRole={currentUser?.role === 'teacher' ? 'teacher' : currentUser?.role === 'admin' ? 'admin' : null}
            onBackToMap={() => {
              soundFX.playClick();
              setCurrentView('MAP');
            }}
            onReturnToDashboard={() => {
              soundFX.playClick();
              setCurrentView(currentUser?.role === 'student' ? 'STUDENT_DASHBOARD' : currentUser?.role === 'teacher' ? 'TEACHER' : 'ADMIN');
            }}
            onCompleteLesson={handleCompleteLesson}
            onSubmitQuizResult={handleSubmitQuizResult}
            onAdvanceToNextModule={handleAdvanceToNextModule}
            onOpenWritingLabWithPrompt={handleOpenWritingLabWithPrompt}
          />
        )}

        {currentView === 'WRITING' && currentStudent && (
          <WritingLabView
            student={currentStudent}
            initialModule={selectedModule}
            allModules={modules}
            onSaveSubmission={handleSaveWritingSubmission}
            onBackToMap={() => {
              soundFX.playClick();
              setCurrentView('MAP');
            }}
          />
        )}

        {currentStudent&&['PROGRESS','PROFILE','LEADERBOARD'].includes(currentView)&&<nav data-guide-target="progress" aria-label="My Progress sections" className="lq-page flex flex-wrap items-center gap-3 pt-4 sm:pt-6"><button onClick={()=>navigateStudent('PROGRESS')} aria-current={currentView==='PROGRESS'?'page':undefined} className={`min-h-11 rounded-xl px-4 py-2 font-semibold ${currentView==='PROGRESS'?'bg-sky-700 text-white':'border border-sky-300 text-sky-900'}`}>Learning Progress</button><button onClick={()=>navigateStudent('PROFILE')} aria-current={currentView==='PROFILE'?'page':undefined} className={`min-h-11 rounded-xl px-4 py-2 font-semibold ${currentView==='PROFILE'?'bg-sky-700 text-white':'border border-sky-300 text-sky-900'}`}>Badges</button><button onClick={()=>navigateStudent('LEADERBOARD')} aria-current={currentView==='LEADERBOARD'?'page':undefined} className="min-h-11 ml-auto text-sm font-semibold text-sky-800 underline underline-offset-4">Optional Grade Activity Board</button></nav>}

        {currentView === 'PROGRESS' && currentStudent && (
          <StudentProgressView
            student={currentStudent}
            allModules={modules}
            onSelectModule={handleSelectModule}
            onNavigateTab={(tab) => {
              soundFX.playClick();
              if (tab === 'map') setCurrentView('MAP');
              if (tab === 'writing') setCurrentView('WRITING');
              if (tab === 'leaderboard') setCurrentView('LEADERBOARD');
              if (tab === 'profile') setCurrentView('PROFILE');
              if (tab === 'dashboard') setCurrentView('STUDENT_DASHBOARD');
            }}
          />
        )}

        {currentView === 'LEADERBOARD' && (
          <LeaderboardView
            currentStudent={currentStudent}
            
          />
        )}

        {currentView === 'MARKET' && currentStudent && <QuestMarketView />}

        {/* Student Dashboard View (Edit credentials, upload picture, view achievements) */}
        {currentView === 'STUDENT_DASHBOARD' && currentStudent && <StudentHomeView student={currentStudent} questCoinBalance={questCoinBalance} onMarket={()=>navigateStudent('MARKET')} modules={modules} onContinue={m=>handleSelectModule(m)} onIslands={()=>navigateStudent('MAP')} onProgress={()=>navigateStudent('PROGRESS')} onWriting={()=>navigateStudent('WRITING')}/>}

        {currentView === 'ACCOUNT' && currentStudent && (
          <StudentDashboardView
            settingsOnly
            student={currentStudent}
            teachers={teachers}
            onUpdateStudent={handleUpdateStudentProfile}
            onBackToMap={() => {
              soundFX.playClick();
              setCurrentView('STUDENT_DASHBOARD');
            }}
            onNavigateToLeaderboard={() => {
              soundFX.playClick();
              setCurrentView('LEADERBOARD');
            }}
            onNavigateToProgress={() => {
              soundFX.playClick();
              setCurrentView('PROGRESS');
            }}
          />
        )}

        {currentView === 'PROFILE' && currentStudent && (
          <ProfileBadgesView
            badgesOnly
            student={currentStudent}
            onBackToMap={() => {
              soundFX.playClick();
              setCurrentView('MAP');
            }}
            onNavigateToDashboard={() => {
              soundFX.playClick();
              setCurrentView('STUDENT_DASHBOARD');
            }}
          />
        )}
        </div>
        )}
        </Suspense>
      </main>

      {currentUser && currentView !== 'AUTH' && currentView !== 'WAITING_APPROVAL' && (
        <SiteFooter
          explore={currentUser.role === 'student'
            ? STUDENT_NAVIGATION.map(({ view, label }) => ({ label, onClick: () => navigateStudent(view) }))
            : [
              {
                label: currentTeacher ? 'Classroom Dashboard' : currentPrincipal ? 'School Dashboard' : 'Division Dashboard',
                onClick: () => navigateStudent(currentTeacher ? 'TEACHER' : 'ADMIN'),
              },
              {
                label: 'Preview islands map',
                onClick: currentTeacher ? () => openTeacherPreview() : () => navigateStudent('MAP'),
              },
            ]}
          account={[
            { label: 'Reset password', opensDialog: true, onClick: () => setShowFooterRecovery(true) },
            { label: 'Sign out', onClick: handleLogOut },
          ]}
          reserveHelpSpace={Boolean(currentStudent || currentTeacher)}
        />
      )}
      {/* Floating Feedback, Bug Report, Feature Request & Help/FAQ Widget for Students & Teachers */}
      {currentView !== 'AUTH' && (currentStudent || currentTeacher) && (
        <FloatingFeedbackWidget
          currentUser={(currentStudent || currentTeacher)!}
          feedbackItems={systemFeedback}
          compact={currentView === 'LESSON_QUIZ' || currentView === 'WRITING'}
          onSubmitFeedback={handleUserSubmitFeedback}
        />
      )}

      {currentUser && showFooterRecovery && <RecoveryRequest onClose={() => setShowFooterRecovery(false)} />}
      <AudioScene study={currentView === 'LESSON_QUIZ' || currentView === 'WRITING'} />
      <LegalCenter user={currentUser} />
      {/* Role-Scoped Credential & Email Confirmation Review Modal (Admin & Teacher Only) */}
      <EmailNotificationCenter
        currentUser={currentUser}
        emails={emailNotifications}
        latestToastEmail={latestToastEmail}
        onDismissToast={() => setLatestToastEmail(null)}
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        onMarkAsRead={(id) => apiMarkEmailRead(id)}
        initialFilterEmail={emailModalFilter}
        allUsers={[...students, ...teachers, ...admins]}
      />
    </div>
  );
}
