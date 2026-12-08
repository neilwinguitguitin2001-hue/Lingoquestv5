import { useDialogViewport } from './ResponsiveDialog';
import { SiteFooter } from './SiteFooter';
import {EmailOtpPanel} from './EmailOtpPanel';
import {RegistrationIdentityFields, type RegistrationIdentity} from './RegistrationIdentityFields';
import {RecoveryRequest} from './PasswordRecovery';
import {InabelStrip} from './InabelStrip';
import {InabelWovenStrip} from './FilipinianaMotifs';
import {RegistrationNotices} from './LegalCenter';
import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  Key,
  Lock,
  LogIn,
  MapPin,
  School,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { DEPED_DAVAO_ORIENTAL_HIGH_SCHOOLS } from '../data/davaoOrientalSchools';
import {
  AdminAccount,
  EmailNotificationRecord,
  GradeLevel,
  StudentAccount,
  TeacherAccount,
  UserAccount,
} from '../types/lingoquest';
import { lookupEnrollmentChoices, submitRegistration, type EnrollmentChoices } from '../services/registrationService';
import { classLabel } from './TeachingClassFields';
import { EmailConfirmationRequired, privateLogin } from '../services/privacyService';
import { soundFX } from '../utils/soundEffects';
import { LingoQuestLogo } from './LingoQuestLogo';
import { InteractiveIslandMap, IslandStationData } from './InteractiveIslandMap';
import { LandingQuestPreview } from './LandingQuestPreview';
import { LandingFeatureTour } from './LandingFeatureTour';
import './LandingHero.css';
import './RegistrationForm.css';

interface AuthScreenProps {
  onLoginSuccess: (account: UserAccount) => void;
  onRecoverPassword?: (
    role: 'student' | 'teacher',
    identifier: string,
    email: string,
    newPassword: string
  ) => Promise<{ success: boolean; user?: any; error?: string }>;
  onTriggerTransition?: (title: string, subtitle?: string) => void;
  emailNotifications?: EmailNotificationRecord[];
  onOpenEmailInbox?: (filterEmail?: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onLoginSuccess,
  onRecoverPassword,
  emailNotifications = [],
  onOpenEmailInbox,
}) => {
  // Mode and Role Tabs
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginRole, setLoginRole] = useState<'student' | 'teacher' | 'admin'>('student');
  const [termsAccepted,setTermsAccepted]=useState(false);
  const [privacyRead,setPrivacyRead]=useState(false);
  const [registerRole, setRegisterRole] = useState<'student' | 'teacher' | 'principal'>('student');

  const accountDialog = useRef<HTMLDialogElement>(null);
  useDialogViewport(accountDialog);
  const [registrationStep, setRegistrationStep] = useState(0);
  const registrationStepHeading = useRef<HTMLHeadingElement>(null);

  function goToRegistrationStep(step: number) {
    setRegistrationStep(step);
    setErrorMsg('');
    requestAnimationFrame(() => registrationStepHeading.current?.focus());
  }

  function advanceStudentRegistration(event: React.MouseEvent<HTMLButtonElement>) {
    const step = event.currentTarget.form?.querySelector('[data-registration-step]:not([hidden])');
    const fields = step?.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select');
    for (const field of fields ?? []) if (!field.reportValidity()) return;
    goToRegistrationStep(registrationStep + 1);
  }
  const accountHeading = useRef<HTMLHeadingElement>(null);
  const accountError = useRef<HTMLDivElement>(null);
  const landingHeader = useRef<HTMLElement>(null);
  const landingActions = useRef<HTMLDivElement>(null);
  const [pastLandingActions, setPastLandingActions] = useState(false);

  // Login form fields
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showStuPassword, setShowStuPassword] = useState(false);
  const [showTchPassword, setShowTchPassword] = useState(false);

  // Rate Limiting States
  const [failedAttempts, setFailedAttempts] = useState<number>(() => {
    try {
      const stored = localStorage.getItem('lingoquest_failed_attempts');
      return stored ? parseInt(stored, 10) : 0;
    } catch {
      return 0;
    }
  });

  const [lockoutUntil, setLockoutUntil] = useState<number>(() => {
    try {
      const stored = localStorage.getItem('lingoquest_lockout_until');
      if (!stored) return 0;
      const parsed = parseInt(stored, 10);
      // Cap at 30 seconds from now in case a previous 60-second lock was active
      const maxAllowed = Date.now() + 30 * 1000;
      return parsed > maxAllowed ? maxAllowed : parsed;
    } catch {
      return 0;
    }
  });

  const [remainingLockout, setRemainingLockout] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Student Registration form fields
  const [stuIdentity, setStuIdentity] = useState<RegistrationIdentity>({firstName:'',lastName:'',middleName:'',contactNumber:''});
  const [stuEmail, setStuEmail] = useState('');
  const [stuLrn, setStuLrn] = useState('');
  const [stuGrade, setStuGrade] = useState<GradeLevel>(8);
  const [stuSchool] = useState<string>(DEPED_DAVAO_ORIENTAL_HIGH_SCHOOLS[0]);
  const [stuSection, setStuSection] = useState('');
  const [stuClassCode, setStuClassCode] = useState('');
  const [enrollment, setEnrollment] = useState<{ code: string; choices: EnrollmentChoices } | null>(null);
  const [classChoice, setClassChoice] = useState('');
  const [classError, setClassError] = useState('');
  const [checkingCode, setCheckingCode] = useState(false);

  const verifiedEnrollment = enrollment?.code === stuClassCode.trim() ? enrollment.choices : null;
  const selectedClass = classChoice === '' ? undefined : verifiedEnrollment?.classes[Number(classChoice)];

  async function checkClassCode() {
    const code = stuClassCode.trim();
    setCheckingCode(true);
    setClassError('');
    setEnrollment(null);
    setClassChoice('');
    try {
      const choices = await lookupEnrollmentChoices(code);
      if (!choices) {
        setClassError('This class code is unavailable. Check the code with your teacher.');
        return;
      }
      setEnrollment({ code, choices });
      if (choices.classes.length === 1) setClassChoice('0');
    } catch (error) {
      setClassError(error instanceof Error && error.message.startsWith('Too many class code checks')
        ? error.message
        : 'Could not check the class code. Please try again.');
    } finally { setCheckingCode(false); }
  }
  const [stuUsername, setStuUsername] = useState('');
  const [stuPassword, setStuPassword] = useState('');

  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [selectedMapIslandId, setSelectedMapIslandId] = useState<string>('discovery-dinosaur');

  // Teacher Registration form fields
  const [tchIdentity, setTchIdentity] = useState<RegistrationIdentity>({firstName:'',lastName:'',middleName:'',contactNumber:''});
  const [tchEmployeeId, setTchEmployeeId] = useState('');
  const [tchSchool, setTchSchool] = useState<string>(DEPED_DAVAO_ORIENTAL_HIGH_SCHOOLS[0]);
  const [tchDepEdEmail, setTchDepEdEmail] = useState('');
  const [tchUsername, setTchUsername] = useState('');
  const [tchPassword, setTchPassword] = useState('');

  const [registrationReceipt, setRegistrationReceipt] = useState('');
  const [otpFlow,setOtpFlow]=useState<{purpose:'login'|'registration';email:string;role:'student'|'teacher'|'admin';sent:boolean}|null>(null);

  // Rate Limit Countdown Interval
  useEffect(() => {
    const updateCountdown = () => {
      const now = Date.now();
      if (lockoutUntil > now) {
        setRemainingLockout(Math.ceil((lockoutUntil - now) / 1000));
      } else {
        setRemainingLockout(0);
      }
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [lockoutUntil]);

  const handleRoleSwitch = (newRole: 'student' | 'teacher' | 'admin') => {
    soundFX.playClick();
    setLoginRole(newRole);
    setOtpFlow(null);
    setErrorMsg('');
    setLoginUsername('');
    setLoginPassword('');
  };

  const handleRecordFailedAttempt = () => {
    const nextCount = failedAttempts + 1;
    setFailedAttempts(nextCount);
    try {
      localStorage.setItem('lingoquest_failed_attempts', nextCount.toString());
    } catch {}

    if (nextCount >= 5) {
      const lockTime = Date.now() + 30 * 1000; // 30 seconds lockout
      setLockoutUntil(lockTime);
      try {
        localStorage.setItem('lingoquest_lockout_until', lockTime.toString());
      } catch {}
      setErrorMsg('Too many failed login attempts. Login temporarily locked for 30 seconds.');
    }
  };

  const handleResetFailedAttempts = () => {
    setFailedAttempts(0);
    setLockoutUntil(0);
    try {
      localStorage.removeItem('lingoquest_failed_attempts');
      localStorage.removeItem('lingoquest_lockout_until');
    } catch {}
  };

  function openStudentEmailVerification(identifier: string) {
    setErrorMsg('');
    setLoginPassword('');
    setOtpFlow({ purpose: 'registration', email: identifier.includes('@') ? identifier.trim() : '', role: 'student', sent: false });
  }

  // Login handler with Supabase Auth and rate limiting
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (remainingLockout > 0 || isSubmitting) return;

    soundFX.playClick();
    setErrorMsg('');
    const trimmedUser = loginUsername.trim().toLowerCase();
    setIsSubmitting(true);
    try {
      const account = await privateLogin(trimmedUser, loginPassword, loginRole);
      handleResetFailedAttempts();
      onLoginSuccess(account);
    } catch (error) {
      if (error instanceof EmailConfirmationRequired) {
        if (loginRole === 'student') openStudentEmailVerification(trimmedUser);
        else setErrorMsg(error.message);
        return;
      }
      handleRecordFailedAttempt();
      setErrorMsg(error instanceof Error ? error.message : 'Unable to sign in.');
    } finally { setIsSubmitting(false); }
    return;
  };

  useEffect(() => {
    if (mode === 'register' && errorMsg && accountDialog.current?.open) {
      accountError.current?.focus();
    }
  }, [mode, errorMsg]);

  // Registration handler
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!termsAccepted||!privacyRead){setErrorMsg('Accept the Terms of Use and confirm that you have read the Privacy Notice before submitting.');return;}
    if (registerRole === 'student' && (!verifiedEnrollment || (verifiedEnrollment.configured && !selectedClass))) {
      setErrorMsg('Check your class code and choose an available class before registering.');
      return;
    }
    soundFX.playClick();
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const result = await submitRegistration(registerRole === 'student' ? {
        role: 'student',
        ...stuIdentity,
        name: [stuIdentity.firstName,stuIdentity.middleName,stuIdentity.lastName].map(value=>value.trim()).filter(Boolean).join(' '),
        email: stuEmail,
        lrn: stuLrn.trim(),
        gradeLevel: selectedClass?.grade ?? stuGrade,
        schoolName: verifiedEnrollment?.school || stuSchool,
        section: selectedClass?.section ?? stuSection.trim(),
        classCode: stuClassCode.trim().toUpperCase(),
        username: stuUsername.trim(),
        password: stuPassword,
      } : {
        role: registerRole,
        ...tchIdentity,
        name: [tchIdentity.firstName,tchIdentity.middleName,tchIdentity.lastName].map(value=>value.trim()).filter(Boolean).join(' '),
        email: tchDepEdEmail,
        employeeId: tchEmployeeId.trim(),
        schoolName: tchSchool,
        username: tchUsername.trim(),
        password: tchPassword,
      });
      const reviewer = registerRole === 'teacher' ? 'school principal' : registerRole === 'principal' ? 'division administrator' : 'class teacher';
      const accountRole = registerRole === 'principal' ? 'admin' : registerRole;
      setRegistrationReceipt(`Application submitted to your ${reviewer}. ${result.needsEmailConfirmation
        ? 'Confirm your email using the link we sent, then sign in to check your status.'
        : 'Sign in to check your status.'}`);
      setLoginRole(accountRole);
      setLoginUsername(registerRole === 'student' ? stuEmail.trim() : tchDepEdEmail.trim());
      setStuPassword('');
      setTchPassword('');
      setMode('login');
      if(result.needsEmailConfirmation) setOtpFlow({purpose:'registration',email:registerRole==='student'?stuEmail.trim():tchDepEdEmail.trim(),role:accountRole,sent:true});
    } catch (err: any) {
      setErrorMsg(err?.message || 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const header = landingHeader.current;
    const actions = landingActions.current;
    if (!header || !actions) return;

    let frame = 0;
    function updateHeader() {
      frame = 0;
      if (!header || !actions) return;
      const passed = actions.getBoundingClientRect().bottom <= header.getBoundingClientRect().bottom;
      setPastLandingActions(passed);
    }
    function scheduleUpdate() {
      if (!frame) frame = requestAnimationFrame(updateHeader);
    }

    scheduleUpdate();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  function openAccountForm(nextMode: 'login' | 'register') {
    soundFX.playClick();
    const dialog = accountDialog.current;
    if (!dialog) return;
    if (!dialog.open) {
      if (nextMode === 'register') setRegisterRole('student');
      dialog.showModal();
    }
    setMode(nextMode);
    if (nextMode === 'register') setRegistrationStep(0);
    setErrorMsg('');
    dialog.scrollTop = 0;
    requestAnimationFrame(() => {
      if (dialog.open) accountHeading.current?.focus({ preventScroll: true });
    });
  }

  return (
    <div className="lq-landing-page relative flex min-h-screen flex-col overflow-x-clip bg-[#091a2c] text-slate-100 selection:bg-amber-300 selection:text-slate-950">
      <header ref={landingHeader} className="lq-landing-header sticky top-0 z-30 w-full border-b border-[#2b4158] bg-[#091a2c]">
        <div className="absolute inset-x-0 top-0 pointer-events-none" aria-hidden="true"><InabelWovenStrip variant="azure" height={8}/></div>
        <div className="lq-page flex items-center justify-between gap-3">
          {/* Official Brand Logo */}
          <span className="sm:hidden">
            <LingoQuestLogo size="sm" textColor="light" animated />
          </span>
          <span className="hidden sm:block">
            <LingoQuestLogo size="md" textColor="light" animated />
          </span>

          <div className="lq-landing-header-actions">
            <a
              href="#curriculum-archipelago"
              data-active={!pastLandingActions}
              inert={pastLandingActions}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-bold text-sky-200 hover:bg-sky-950 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-300"
            >
              <Compass className="size-4" aria-hidden="true" />
              Island map
            </a>
            <button
              type="button"
              aria-haspopup="dialog"
              data-active={pastLandingActions}
              inert={!pastLandingActions}
              onClick={() => openAccountForm('register')}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-amber-200 bg-amber-300 px-3 text-sm font-extrabold text-[#16243a] hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              Get started
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="lq-page relative z-10 flex flex-1 flex-col pb-12 sm:pb-16">
        <section aria-labelledby="landing-heading" className="lq-landing-hero">
          <div className="lq-landing-copy relative min-w-0">
            <p className="text-sm font-semibold text-slate-300">Grades 7–10 · DepEd Davao Oriental</p>
            <h1 id="landing-heading" className="lq-landing-title mt-4 max-w-[17ch] font-display font-bold leading-[1.08] text-white">
              Learn English, one island at a time
            </h1>
            <p className="mt-4 max-w-[40ch] text-base leading-relaxed text-slate-200 sm:text-lg">
              Explore Davao Oriental’s islands, practice English, and pass quiz quests to restore bridges.
            </p>
            <div ref={landingActions} className="lq-landing-actions mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => openAccountForm('register')}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-300 px-5 font-extrabold text-[#16243a] transition-colors hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Join with a class code
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => openAccountForm('login')}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#6a8199] bg-transparent px-5 font-bold text-white transition-colors hover:bg-[#174563] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                <LogIn className="size-4" aria-hidden="true" />
                Sign in
              </button>
            </div>
          </div>
          <LandingQuestPreview />
        </section>

        <dialog
          ref={accountDialog}
          aria-labelledby="landing-account-title"
          data-mode={mode}
          className="lq-account-dialog lq-visual-viewport m-auto w-[calc(100%_-_2rem)] max-w-xl rounded-2xl border border-[#2378A6] bg-[#0B1E36] text-slate-100 shadow-2xl"
        >
          <header className="sticky top-0 z-10 border-b border-[#1A385E] bg-[#0B1E36]">
            <div aria-hidden="true"><InabelStrip variant="royal" height={12} /></div>
            <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-8">
                <div>
                  <h2 id="landing-account-title" ref={accountHeading} tabIndex={-1} className="scroll-mt-8 text-xl font-black font-display text-white focus-visible:outline-2 focus-visible:outline-sky-300">
                    {mode === 'login'
                      ? 'Sign in to LingoQuest'
                      : registerRole === 'student'
                        ? 'Student registration'
                        : registerRole === 'principal' ? 'Principal registration' : 'Teacher registration'}
                  </h2>
                  <p className="mt-1 text-sm text-slate-300">
                    {mode === 'login' ? 'Choose the account type you use at school.' : 'DepEd Schools Division of Davao Oriental'}
                  </p>
                </div>

                  <button
                    type="button"
                    aria-label="Close account dialog"
                    onClick={() => accountDialog.current?.close()}
                    className="grid size-11 place-items-center rounded-xl border border-sky-800 text-sky-100 hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-sky-300"
                  >
                    <X size={19} aria-hidden="true" />
                  </button>
              </div>
          </header>
          <div className="lq-account-body space-y-5 p-5 sm:p-8">

              {/* Error / Rate Limiting Alert */}
              {remainingLockout > 0 ? (
                <div className="p-3.5 rounded-2xl bg-amber-950/60 border border-amber-500/50 text-amber-200 text-xs flex items-start gap-2 animate-pulse">
                  <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <strong>Account temporarily locked</strong> due to repeated failed logins.
                    Please wait <strong>{remainingLockout} second{remainingLockout === 1 ? '' : 's'}</strong> before retrying.
                  </div>
                </div>
              ) : errorMsg ? (
                <div role="alert" tabIndex={-1} ref={accountError} className="p-3.5 rounded-2xl bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>{errorMsg}</div>
                </div>
              ) : null}

              {/* ---------------- LOGIN MODE ---------------- */}
              {mode === 'login' && (
                <div className="space-y-5">
                  <fieldset>
                    <legend className="mb-2 text-sm font-semibold text-slate-200">Account type</legend>
                    <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-600/70 bg-[#07172C] p-1.5 sm:gap-2">
                      {([
                        { role: 'student', label: 'Student', Icon: GraduationCap },
                        { role: 'teacher', label: 'Teacher', Icon: School },
                        { role: 'admin', label: 'Principal / Admin', Icon: ShieldCheck },
                      ] as const).map(({ role, label, Icon }) => (
                        <button
                          key={role}
                          type="button"
                          aria-pressed={loginRole === role}
                          onClick={() => handleRoleSwitch(role)}
                          className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-xs font-semibold text-slate-300 hover:bg-sky-950 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-200 aria-pressed:bg-teal-200 aria-pressed:text-[#0e302e] sm:text-sm"
                        >
                          <Icon size={17} aria-hidden="true" />
                          {label}
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  {/* Password remains the default; email-code flow only opens explicitly or after signup. */}
                  {otpFlow ? <EmailOtpPanel key={`${otpFlow.purpose}:${otpFlow.role}:${otpFlow.email}`} purpose={otpFlow.purpose} role={otpFlow.role} initialEmail={otpFlow.email} initiallySent={otpFlow.sent} onCancel={()=>setOtpFlow(null)} onSuccess={account=>{setOtpFlow(null);if(account){handleResetFailedAttempts();onLoginSuccess(account);}else{setRegistrationReceipt('Email verified. Sign in to open your account or check if school approval is still pending.');}}}/> : <>
                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    {registrationReceipt && (
                      <p role="status" className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-3 text-sm text-emerald-100">
                        {registrationReceipt}
                      </p>
                    )}
                    {loginRole === 'admin' && (
                      <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs flex items-center gap-2.5 text-amber-300">
                        <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                        <span className="text-[11px] leading-relaxed text-slate-300">
                          For assigned school principals and authorized Schools Division staff.
                        </span>
                      </div>
                    )}

                    <div>
                      <label htmlFor="login-identifier" className="mb-1.5 block text-sm font-semibold text-slate-100">
                        {loginRole === 'student'
                          ? 'LRN, email address, or username'
                          : loginRole === 'teacher'
                            ? 'DepEd email address or username'
                            : 'Username or email address'}
                      </label>
                      <input
                        id="login-identifier"
                        name="username"
                        type="text"
                        required
                        value={loginUsername}
                        onChange={event => setLoginUsername(event.target.value)}
                        autoComplete={loginRole === 'admin' ? 'off' : 'username'}
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        className="min-h-11 w-full rounded-lg border border-[#4b6a87] bg-[#07172C] px-3 text-base text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-200"
                      />
                    </div>

                    <div>
                      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
                        <label htmlFor="login-password" className="text-sm font-semibold text-slate-100">Password</label>
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playClick();
                            setShowRecoveryModal(true);
                          }}
                          className="inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-sky-200 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-200"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          id="login-password"
                          name="password"
                          type={showLoginPassword ? 'text' : 'password'}
                          required
                          value={loginPassword}
                          onChange={event => setLoginPassword(event.target.value)}
                          autoComplete={loginRole === 'admin' ? 'new-password' : 'current-password'}
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          className="min-h-11 w-full rounded-lg border border-[#4b6a87] bg-[#07172C] pl-3 pr-12 text-base text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-200"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playClick();
                            setShowLoginPassword(visible => !visible);
                          }}
                          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-slate-300 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-200"
                          aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                        >
                          {showLoginPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={remainingLockout > 0 || isSubmitting}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-teal-200 px-4 py-2 text-sm font-extrabold text-[#0e302e] hover:bg-teal-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-200 disabled:opacity-55"
                    >
                      <LogIn size={17} aria-hidden="true" />
                      <span aria-live="polite">{isSubmitting ? 'Signing in…' : 'Sign in'}</span>
                    </button>
                  </form>
                  <div className="text-center text-sm">
                    {loginRole === 'student' && (
                      <button
                        type="button"
                        onClick={() => openStudentEmailVerification(loginUsername)}
                        className="min-h-11 rounded-sm px-2 font-semibold text-sky-200 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-200"
                      >
                        Already received a verification code?
                      </button>
                    )}
                    <details key={loginRole} className="group">
                      <summary className="mx-auto flex min-h-11 w-fit cursor-pointer list-none items-center justify-center gap-2 rounded-sm px-2 text-slate-300 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-200 [&::-webkit-details-marker]:hidden">
                        Other sign-in options
                        <ChevronDown size={16} aria-hidden="true" className="group-open:rotate-180" />
                      </summary>
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg('');
                          setLoginPassword('');
                          setOtpFlow({ purpose: 'login', email: loginUsername.includes('@') ? loginUsername.trim() : '', role: loginRole, sent: false });
                        }}
                        className="min-h-11 rounded-sm px-2 font-semibold text-sky-200 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-200"
                      >
                        Send me a sign-in code
                      </button>
                    </details>
                  </div>
                  </>}
                </div>
              )}

              {/* ---------------- REGISTER MODE ---------------- */}
              {mode === 'register' && (
                <div className="space-y-5">
                  {/* Role Switch for Register */}
                  <fieldset className="lq-reg-roles" hidden={registerRole === 'student' && registrationStep > 0}>
                    <legend>Account type</legend>
                    <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playClick();
                        setRegisterRole('student');
                        setRegistrationStep(0);
                        setErrorMsg('');
                      }}
                      aria-pressed={registerRole === 'student'}
                      className={`min-h-11 px-1 text-sm font-semibold rounded-lg transition flex items-center justify-center gap-1.5 ${
                        registerRole === 'student'
                          ? 'bg-sky-500 text-white shadow-md'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <GraduationCap className="w-4 h-4" />
                      <span>Student</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playClick();
                        setRegisterRole('teacher');
                        setErrorMsg('');
                      }}
                      aria-pressed={registerRole === 'teacher'}
                      className={`min-h-11 px-1 text-sm font-semibold rounded-lg transition flex items-center justify-center gap-1.5 ${
                        registerRole === 'teacher'
                          ? 'bg-emerald-600 text-white shadow-md'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <School className="w-4 h-4" />
                      <span>Teacher</span>
                    </button>
                    <button type="button" onClick={() => { setRegisterRole('principal'); setErrorMsg(''); }}
                      aria-pressed={registerRole === 'principal'}
                      className={`min-h-11 px-1 text-sm font-semibold rounded-lg transition ${registerRole === 'principal' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}>
                      Principal
                    </button>
                    </div>
                  </fieldset>
                  <div className="lq-reg-intro" hidden={registerRole === 'student' && registrationStep > 0}>
                    <p>All fields are required unless marked optional. Before entering your details, read the <a href="#legal/privacy">Privacy Notice</a>.</p>
                    <p>{registerRole === 'student'
                      ? 'Have your Learner Reference Number and the class code provided by your English teacher ready.'
                      : registerRole === 'teacher'
                        ? 'Your school principal reviews your application.'
                        : 'The Schools Division Office verifies your appointment and reviews your school’s participation.'}</p>
                  </div>

                  {/* Student Registration Form */}
                  {registerRole === 'student' && (
                    <form onSubmit={event => {
                      if (registrationStep < 2) { event.preventDefault(); return; }
                      void handleRegisterSubmit(event);
                    }} className="lq-reg-form">
                      <div>
                        <p className="text-sm font-semibold text-sky-200">Step {registrationStep + 1} of 3</p>
                        <h3 ref={registrationStepHeading} tabIndex={-1} className="font-display text-xl font-bold text-white focus-visible:outline-sky-200">
                          {['Join your class', 'Student details', 'Sign-in and acknowledgements'][registrationStep]}
                        </h3>
                      </div>

                      <fieldset className="lq-reg-group" data-registration-step hidden={registrationStep !== 0} disabled={registrationStep !== 0}>
                        <legend>Class code</legend>
                      <div>
                        <label htmlFor="student-class-code" className="mb-1 block text-xs font-bold text-slate-300">Class code</label>
                        <div className="flex flex-wrap gap-2">
                          <input id="student-class-code" name="class-code" autoComplete="off" aria-invalid={classError ? true : undefined} aria-describedby={classError ? 'register-class-error' : undefined} required maxLength={40} value={stuClassCode}
                            onChange={event => { setStuClassCode(event.target.value.toUpperCase()); setEnrollment(null); setClassError(''); }}
                            disabled={checkingCode} className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#193B66] bg-[#07172D] px-3 font-mono text-white" />
                          <button type="button" onClick={() => void checkClassCode()} disabled={checkingCode || stuClassCode.trim().length < 4}
                            className="min-h-11 rounded-xl bg-sky-700 px-3 text-sm font-bold text-white disabled:opacity-50">
                            {checkingCode ? 'Checking…' : 'Check class code'}
                          </button>
                        </div>
                        {classError && <p id="register-class-error" role="alert" className="mt-2 text-sm text-rose-300">{classError}</p>}
                      </div>
                      {verifiedEnrollment && (
                        <div className="space-y-3 rounded-xl border border-[#193B66] bg-[#07172D] p-3 text-sm text-slate-100">
                          <p><span className="font-bold">School</span> {verifiedEnrollment.school}</p>
                          {verifiedEnrollment.configured ? (verifiedEnrollment.classes.length > 0 ? (
                            <label className="block font-semibold">Class or grade
                              <select required value={classChoice} onChange={event => setClassChoice(event.target.value)}
                                className="mt-1 block min-h-11 w-full rounded-lg border border-slate-600 bg-[#07172D] px-2">
                                <option value="">Choose your class</option>
                                {verifiedEnrollment.classes.map((item, index) => <option key={index} value={index}>{classLabel(item)}</option>)}
                              </select>
                            </label>
                          ) : <p role="status">This teacher is awaiting a class assignment. Ask your teacher when registration opens.</p>) : (
                            <div className="grid gap-3 sm:grid-cols-2">
                              <label className="font-semibold">Grade level
                                <select value={stuGrade} onChange={event => setStuGrade(Number(event.target.value) as GradeLevel)}
                                  className="mt-1 block min-h-11 w-full rounded-lg border border-slate-600 bg-[#07172D] px-2">
                                  {[7, 8, 9, 10].map(grade => <option key={grade} value={grade}>Grade {grade}</option>)}
                                </select>
                              </label>
                              <label className="font-semibold">Section (optional)
                                <input value={stuSection} maxLength={80} onChange={event => setStuSection(event.target.value)}
                                  className="mt-1 block min-h-11 w-full rounded-lg border border-slate-600 bg-[#07172D] px-2" />
                              </label>
                            </div>
                          )}
                        </div>
                      )}
                      </fieldset>

                      <fieldset className="lq-reg-form min-w-0" data-registration-step hidden={registrationStep !== 1} disabled={registrationStep !== 1}>
                        <RegistrationIdentityFields role="student" value={stuIdentity} onChange={setStuIdentity} />
                        <fieldset className="lq-reg-group">
                          <legend>School record</legend>
                        <div>
                          <label htmlFor="register-student-lrn">Learner Reference Number (LRN)</label>
                          <p id="register-lrn-help" className="lq-reg-hint">Enter the 12-digit number from your school record.</p>
                          <input id="register-student-lrn" name="lrn" inputMode="numeric" aria-describedby="register-lrn-help"
                            required pattern="[0-9]{12}" maxLength={12} value={stuLrn} onChange={event => setStuLrn(event.target.value)} />
                        </div>
                        </fieldset>
                      </fieldset>

                      <fieldset className="lq-reg-form min-w-0" data-registration-step hidden={registrationStep !== 2} disabled={registrationStep !== 2}>
                      <fieldset className="lq-reg-group">
                        <legend>Sign-in details</legend>
                        <div>
                          <label htmlFor="register-student-email">Email address</label>
                          <p id="register-student-email-help" className="lq-reg-hint">Use an email address you can access for verification and password recovery.</p>
                          <input id="register-student-email" name="email" type="email" autoComplete="email" aria-describedby="register-student-email-help"
                            required value={stuEmail} onChange={event => setStuEmail(event.target.value)} />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="register-student-username">Username</label>
                          <input
                            type="text"
                            required
                            id="register-student-username" name="username" autoComplete="username"
                            value={stuUsername}
                            onChange={(e) => setStuUsername(e.target.value)}
                            className="w-full px-3.5 py-2 bg-[#07172C] text-white text-xs rounded-xl border border-[#193B66] focus:border-sky-400 outline-none"
                          />
                        </div>

                        <div>
                          <label htmlFor="register-student-password">Password</label>
                          <div className="relative">
                            <input
                              id="register-student-password" name="password" autoComplete="new-password"
                              type={showStuPassword ? 'text' : 'password'}
                              required
                              value={stuPassword}
                              onChange={(e) => setStuPassword(e.target.value)}
                              className="w-full pl-3.5 pr-9 py-2 bg-[#07172C] text-white text-xs rounded-xl border border-[#193B66] focus:border-sky-400 outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                soundFX.playClick();
                                setShowStuPassword(!showStuPassword);
                              }}
                              className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-slate-300 hover:text-white"
                              title={showStuPassword ? 'Hide password' : 'Show password'}
                              aria-label={showStuPassword ? 'Hide password' : 'Show password'}
                            >
                              {showStuPassword ? (
                                <EyeOff className="w-3.5 h-3.5 text-sky-400" />
                              ) : (
                                <Eye className="w-3.5 h-3.5 text-slate-400" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      </fieldset>
                      <RegistrationNotices terms={termsAccepted} privacy={privacyRead} onTerms={setTermsAccepted} onPrivacy={setPrivacyRead} />
                      </fieldset>
                      <div className="lq-reg-actions flex flex-wrap justify-end gap-2">
                        {registrationStep > 0 && <button type="button" onClick={() => goToRegistrationStep(registrationStep - 1)}
                          className="min-h-11 rounded-lg border border-sky-700 px-4 font-semibold text-sky-100">Back</button>}
                        {registrationStep < 2
                          ? <button type="button" onClick={advanceStudentRegistration}
                              disabled={registrationStep === 0 && (!verifiedEnrollment || checkingCode || (verifiedEnrollment.configured && !selectedClass))}
                              className="min-h-11 flex-1 rounded-lg bg-teal-200 px-4 font-bold text-teal-950 disabled:opacity-50 sm:flex-none">Continue</button>
                          : <button type="submit" disabled={isSubmitting} className="min-h-11 flex-1 rounded-lg px-4 font-bold sm:flex-none">
                              {isSubmitting ? 'Submitting…' : 'Submit student registration'}
                            </button>}
                      </div>
                    </form>
                  )}

                  {/* Teacher Registration Form */}
                  {registerRole !== 'student' && (
                    <form onSubmit={handleRegisterSubmit} className="lq-reg-form">
                      <RegistrationIdentityFields role={registerRole} value={tchIdentity} onChange={setTchIdentity} />
                      <fieldset className="lq-reg-group">
                        <legend>School assignment</legend>
                        <div>
                          <label htmlFor="register-staff-id">Employee ID</label>
                          <input
                            type="text"
                            required
                            id="register-staff-id" name="employee-id"
                            value={tchEmployeeId}
                            onChange={(e) => setTchEmployeeId(e.target.value)}
                            className="w-full px-3.5 py-2 bg-[#07172C] text-white text-xs rounded-xl border border-[#193B66] focus:border-emerald-400 outline-none"
                          />
                        </div>

                      <div>
                        <label htmlFor="register-staff-school">School name</label>
                        <select
                          id="register-staff-school" name="school"
                          value={tchSchool}
                          onChange={(e) => setTchSchool(e.target.value)}
                          className="w-full px-3.5 py-2 bg-[#07172C] text-white text-xs rounded-xl border border-[#193B66] focus:border-emerald-400 outline-none truncate"
                        >
                          {DEPED_DAVAO_ORIENTAL_HIGH_SCHOOLS.map((school) => (
                            <option key={school} value={school} className="bg-[#07172C] text-white">
                              {school}
                            </option>
                          ))}
                        </select>
                      </div>

                      </fieldset>
                      <fieldset className="lq-reg-group">
                        <legend>Sign-in details</legend>
                      <div>
                        <label htmlFor="register-staff-email">Official DepEd email address</label>
                        <p id="register-staff-email-help" className="lq-reg-hint">You’ll use this address for verification and password recovery.</p>
                        <input
                          type="email"
                          required
                          id="register-staff-email" name="email" autoComplete="email" aria-describedby="register-staff-email-help"
                          value={tchDepEdEmail}
                          onChange={(e) => setTchDepEdEmail(e.target.value)}
                          className="w-full px-3.5 py-2 bg-[#07172C] text-white text-xs rounded-xl border border-[#193B66] focus:border-emerald-400 outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="register-staff-username">Username</label>
                          <input
                            type="text"
                            required
                            id="register-staff-username" name="username" autoComplete="username"
                            value={tchUsername}
                            onChange={(e) => setTchUsername(e.target.value)}
                            className="w-full px-3.5 py-2 bg-[#07172C] text-white text-xs rounded-xl border border-[#193B66] focus:border-emerald-400 outline-none"
                          />
                        </div>

                        <div>
                          <label htmlFor="register-staff-password">Password</label>
                          <div className="relative">
                            <input
                              id="register-staff-password" name="password" autoComplete="new-password"
                              type={showTchPassword ? 'text' : 'password'}
                              required
                              value={tchPassword}
                              onChange={(e) => setTchPassword(e.target.value)}
                              className="w-full pl-3.5 pr-9 py-2 bg-[#07172C] text-white text-xs rounded-xl border border-[#193B66] focus:border-emerald-400 outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                soundFX.playClick();
                                setShowTchPassword(!showTchPassword);
                              }}
                              className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-slate-300 hover:text-white"
                              title={showTchPassword ? 'Hide password' : 'Show password'}
                              aria-label={showTchPassword ? 'Hide password' : 'Show password'}
                            >
                              {showTchPassword ? (
                                <EyeOff className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Eye className="w-3.5 h-3.5 text-slate-400" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      </fieldset>
                      <RegistrationNotices terms={termsAccepted} privacy={privacyRead} onTerms={setTermsAccepted} onPrivacy={setPrivacyRead} />
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 shadow-md transition"
                      >
                        {isSubmitting ? 'Submitting…' : registerRole === 'principal' ? 'Submit principal application' : 'Submit teacher application'}
                      </button>
                    </form>
                  )}
                </div>
              )}
              {!(mode === 'login' && otpFlow) && (
                <div className="flex flex-wrap items-center justify-center gap-x-2 border-t border-[#34526e] pt-3 text-sm text-slate-300">
                  <span>{mode === 'login' ? 'New to LingoQuest?' : 'Already have an account?'}</span>
                  <button
                    type="button"
                    onClick={() => openAccountForm(mode === 'login' ? 'register' : 'login')}
                    className="min-h-11 rounded-sm px-1 font-bold text-teal-200 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-200"
                  >
                    {mode === 'login' ? 'Create an account' : 'Return to sign in'}
                  </button>
                </div>
              )}
          </div>
        </dialog>

        <LandingFeatureTour />
        <div id="curriculum-archipelago" tabIndex={-1} className="lq-landing-map space-y-6 border-t border-[#2b4158] pt-12 sm:pt-16">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">Explore the island map</h2>
            <p className="text-base text-slate-300">Choose an island to sail there.</p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-[#3a5670] bg-[#07192F]">
            <InabelStrip variant="royal" height={16}/>
            <InteractiveIslandMap
              mode="signin"
              activeIslandId={selectedMapIslandId}
              onSelectIsland={(island) => setSelectedMapIslandId(island.id)}
            />
          </div>
        </div>

      </main>

      {showRecoveryModal && <RecoveryRequest onClose={() => setShowRecoveryModal(false)}/>}

      <SiteFooter
        explore={[
          { label: 'English lessons', href: '#landing-feature-lessons' },
          { label: 'Quiz quests', href: '#landing-feature-games' },
          { label: 'Writing Lab', href: '#landing-feature-writing' },
          { label: 'Island map', href: '#curriculum-archipelago' },
        ]}
        account={[
          { label: 'Sign in', opensDialog: true, onClick: () => openAccountForm('login') },
          { label: 'Join with a class code', opensDialog: true, onClick: () => openAccountForm('register') },
          { label: 'Reset password', opensDialog: true, onClick: () => setShowRecoveryModal(true) },
        ]}
        accountNote="Ask your class teacher if you need a class code."
      />
    </div>
  );
};
