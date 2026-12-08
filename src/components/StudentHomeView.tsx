import {useEffect, useState} from 'react';
import {supabase} from '../lib/supabase';
import {HomeArchipelagoScene} from './HomeArchipelagoScene';
import {ArrowRight, BookOpen, Check, Compass, Feather, Flag} from 'lucide-react';
import type {Module, StudentAccount} from '../types/lingoquest';
import {BADGE_DEFINITIONS} from '../data/badgeDefinitions';
import {isModuleFullyCompleted, isStudentModuleUnlocked} from '../utils/progression';
import {InabelWovenStrip} from './FilipinianaMotifs';
import {BadgeIcon} from './BadgeIcon';

type Props = {
  student: StudentAccount;
  modules: Module[];
  questCoinBalance: number | null;
  onMarket: () => void;
  onContinue: (module: Module) => void;
  onIslands: () => void;
  onProgress: () => void;
  onWriting: () => void;
};

export function StudentHomeView({student, modules, questCoinBalance, onMarket, onContinue, onIslands, onProgress, onWriting}: Props) {
  const [assignment, setAssignment] = useState<{ teacherId: string; name: string }>();
  useEffect(() => {
    let active = true;
    if (student.teacherId) void supabase?.rpc('current_learner_teacher').then(({ data }) => {
      if (active && typeof data === 'string') setAssignment({ teacherId: student.teacherId, name: data });
    });
    return () => { active = false; };
  }, [student.id, student.teacherId]);
  const teacherName = assignment?.teacherId === student.teacherId ? assignment.name : undefined;
  const own = modules.filter(m => m.gradeLevel === student.gradeLevel).sort((a, b) => a.moduleNumber - b.moduleNumber);
  const completedModules = own.filter(m => isModuleFullyCompleted(m, student));
  const next = own.find(m => !isModuleFullyCompleted(m, student) && isStudentModuleUnlocked(m, student, modules));
  const hasLearningProgress = completedModules.length > 0 || own.some(module => {
    const progress = student.progressByModule?.[module.id];
    return progress && (progress.lessonCompleted || progress.isBridgeRestored || progress.attemptsCount > 0 ||
      progress.bestScorePercent > 0 || Boolean(progress.quizHistory?.length || progress.visualInteractionsCompleted?.length));
  });
  const learningAction = hasLearningProgress ? 'Continue learning' : 'Start learning';
  const following = next ? own.slice(own.indexOf(next) + 1).find(m => !isModuleFullyCompleted(m, student)) : undefined;
  const completedStep = completedModules[completedModules.length - 1];
  const earnedBadge = [...student.badges].reverse().map(id => BADGE_DEFINITIONS.find(b => b.id === id)).find(Boolean);
  const percent = own.length ? Math.round(completedModules.length / own.length * 100) : 0;
  const trail = [
    { label: completedStep ? 'Completed' : 'Starting point', module: completedStep, empty: 'Start with a lesson', icon: completedStep ? Check : Compass },
    { label: 'Up next', module: next, empty: own.length && completedModules.length === own.length ? 'All modules completed' : 'Browse Island Quests', icon: BookOpen },
    { label: 'Coming up', module: following, empty: 'Explore more lessons on the map', icon: Flag },
  ];
  const panel = 'rounded-2xl border border-slate-200 bg-white p-5 sm:p-8';
  const link = 'inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#174d68] underline-offset-4 hover:underline focus-visible:underline';

  return (
    <div className="lq-view space-y-6">
      <section className="overflow-hidden rounded-2xl border border-[#304860] bg-[#091a2c] text-white">
        <div aria-hidden="true"><InabelWovenStrip variant="azure" height={8} /></div>
        <div className="grid items-center gap-8 p-5 sm:p-8 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-slate-300">Grade {student.gradeLevel}{next && ` · Quarter ${next.quarter} · Module ${next.quarterModuleIndex}`}</p>
            {student.schoolName && <p className="mt-1 text-sm text-slate-300">{student.schoolName}{student.section && ` · ${student.section}`}{teacherName && ` · ${teacherName}`}</p>}
            <h1 className="mt-3 text-balance font-display text-3xl font-bold leading-tight sm:text-4xl">
              {next ? next.title : 'Explore Island Quests'}
            </h1>
            <p className="mt-3 max-w-[45ch] leading-relaxed text-slate-200">
              {next ? 'Read the lesson, then pass the quiz to restore your next bridge.' : 'Revisit a lesson or practice a quiz for your grade.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button type="button" data-guide-target="home" onClick={() => next ? onContinue(next) : onIslands()}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-300 px-5 py-2.5 font-semibold text-slate-950 hover:bg-amber-200">
                {next ? learningAction : 'Open Island Quests'} <ArrowRight className="size-4" aria-hidden="true" />
              </button>
              {next && <button type="button" onClick={onIslands}
                className="min-h-11 rounded-xl border border-slate-400 px-5 py-2.5 font-semibold hover:bg-white/10">
                Browse lessons
              </button>}
            </div>
          </div>
          <div className="mx-auto w-full min-w-0 max-w-lg lg:max-w-none">
            <HomeArchipelagoScene quarter={next?.quarter ?? completedStep?.quarter ?? 1} />
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-x-4 rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-700 lg:hidden">
        <p><strong className="text-slate-950">{student.points.toLocaleString()}</strong> permanent XP</p>
        <button onClick={onMarket} type="button" className={link}>{questCoinBalance?.toLocaleString() ?? '—'} Quest Coins</button>
      </div>

      <section className={panel} aria-labelledby="student-trail-title">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 id="student-trail-title" className="font-display text-2xl font-bold text-slate-900">Your learning trail</h2>
            <p className="mt-2 text-slate-600">{completedModules.length} of {own.length} modules completed</p>
          </div>
          <button type="button" onClick={onProgress} className={link}>View My Progress <ArrowRight className="size-4" aria-hidden="true" /></button>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-label="Modules completed"
          aria-valuemin={0} aria-valuemax={own.length || 1} aria-valuenow={completedModules.length}>
          <div className="h-full rounded-full bg-[#237683]" style={{ width: `${percent}%` }} />
        </div>
        <ol className="mt-6 grid gap-3 md:grid-cols-3">
          {trail.map((step, index) => (
            <li key={step.label} className={`min-w-0 rounded-xl border p-4 ${index === 1 ? 'border-[#93b9c8] bg-[#edf6f8]' : 'border-slate-200 bg-slate-50'}`}>
              <p className="flex items-center gap-2 text-sm font-semibold text-[#174d68]"><step.icon className="size-4 shrink-0" aria-hidden="true" />{step.label}</p>
              <p className="mt-2 break-words font-semibold text-slate-900">{step.module?.title || step.empty}</p>
              {step.module && <p className="mt-1 text-sm text-slate-600">Quarter {step.module.quarter} · Module {step.module.quarterModuleIndex}{index === 2 ? ' · Preview' : ''}</p>}
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className={`flex flex-col ${panel}`}>
          <div className="flex items-center gap-3">
            {earnedBadge ? <BadgeIcon iconType={earnedBadge.iconType} unlocked className="size-8 shrink-0" /> : <Compass className="size-5 shrink-0 text-[#174d68]" aria-hidden="true" />}
            <h2 className="font-display text-xl font-bold text-slate-900">Recent achievement</h2>
          </div>
          <p className="mt-3 text-slate-600">
            {earnedBadge ? <><strong className="text-slate-900">{earnedBadge.name}</strong> · {earnedBadge.description}</>
              : completedStep ? <>You completed <strong className="text-slate-900">{completedStep.title}</strong>.</>
              : 'Your first badge or completed module will appear here.'}
          </p>
          <div className="mt-auto pt-3"><button type="button" onClick={onProgress} className={link}>See milestones <ArrowRight className="size-4" aria-hidden="true" /></button></div>
        </section>

        <section className={`flex flex-col ${panel}`}>
          <div className="flex items-center gap-3">
            <Feather className="size-5 shrink-0 text-[#174d68]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-slate-900">Writing Lab</h2>
          </div>
          <p className="mt-3 text-slate-600">Draft a paragraph and review grammar suggestions with local or AI checking.</p>
          <div className="mt-auto pt-3"><button type="button" onClick={onWriting} className={link}>Open Writing Lab <ArrowRight className="size-4" aria-hidden="true" /></button></div>
        </section>
      </div>
    </div>
  );
}
