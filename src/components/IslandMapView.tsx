import { useStaffQuizBank } from '../hooks/useStaffQuizBank';
import { ResponsiveDialog } from './ResponsiveDialog';
import { AnswerKeyList } from './AnswerKeyCard';
import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Eye,
  FileText,
  Globe,
  GraduationCap,
  Grid3X3,
  HelpCircle,
  Layers,
  ListChecks,
  Lock,
  Play,
  Search,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  GradeLevel,
  Module,
  QuarterNumber,
  QuizGameType,
  StudentAccount,
  DAVAO_ORIENTAL_QUARTER_ISLANDS,
  getDavaoOrientalIsland,
} from '../types/lingoquest';
import { isStudentModuleUnlocked, isModuleFullyCompleted } from '../utils/progression';
import { soundFX } from '../utils/soundEffects';
import { InteractiveIslandMap } from './InteractiveIslandMap';
import { InabelStrip } from './InabelStrip';

const previewGrades: GradeLevel[] = [7, 8, 9, 10];

interface IslandMapViewProps {
  student: StudentAccount;
  modules: Module[];
  activeBrowseGrade: GradeLevel;
  isPersonalizationMode: boolean;
  onTogglePersonalization: (enabled: boolean, targetGrade?: GradeLevel) => void;
  onSelectModule: (module: Module, startDirectlyInQuiz?: boolean) => void;
  isPreviewMode?: boolean;
  previewRole?: 'teacher' | 'admin' | null;
  teacherQuizGrades?: readonly GradeLevel[];
  onSelectGrade?: (grade: GradeLevel) => void;
  onOpenWritingLab?: () => void;
  onReturnToDashboard?: () => void;
}

export const IslandMapView: React.FC<IslandMapViewProps> = ({
  student,
  modules,
  activeBrowseGrade,
  onSelectModule,
  isPreviewMode = false,
  previewRole = null,
  teacherQuizGrades = [],
  onSelectGrade,
  onReturnToDashboard,
  onOpenWritingLab,
}) => {
  const [previewGrade, setPreviewGrade] = useState<GradeLevel>(
    activeBrowseGrade || student.gradeLevel || 8
  );

  useEffect(() => {
    if (activeBrowseGrade) {
      setPreviewGrade(activeBrowseGrade);
    }
  }, [activeBrowseGrade]);

  const activeGrade: GradeLevel = isPreviewMode ? previewGrade : student.gradeLevel;

  const handleGradeChange = (grade: GradeLevel) => {
    soundFX.playClick();
    setPreviewGrade(grade);
    setSelectedQuarterFilter('all');
    setSearchQuery('');
    onSelectGrade?.(grade);
  };

  const [selectedQuarterFilter, setSelectedQuarterFilter] = useState<QuarterNumber | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [lockedNoticeModule, setLockedNoticeModule] = useState<Module | null>(null);

  // Inspector modal state for faculty/admin quick review
  const [inspectingModule, setInspectingModule] = useState<Module | null>(null);
  const publishedAnswers = useStaffQuizBank(inspectingModule?.id);
  const [inspectingGameFilter, setInspectingGameFilter] = useState<QuizGameType | 'all'>('all');

  // Filter modules strictly according to the active / previewed grade level
  const gradeModules = modules
    .filter((m) => m.gradeLevel === activeGrade)
    .sort((a, b) => a.moduleNumber - b.moduleNumber);
  const sourceLabel = (m: Module) => m.pdfLesson?.sourceLabel || `Module ${m.moduleNumber}`;
  const sequenceLabel = (number: number) => {
    const target = gradeModules.find(m => m.moduleNumber === number);
    return target ? sourceLabel(target) : `Module ${number}`;
  };


  const isModuleUnlocked = (mod: Module): boolean => {
    if (isPreviewMode) return true;
    return isStudentModuleUnlocked(mod, student, modules);
  };

  const isBridgeRestoredForModule = (mod: Module): boolean => {
    return isModuleFullyCompleted(mod, student);
  };

  const currentQuestModule = isPreviewMode ? undefined : (
    gradeModules.find((m) => isModuleUnlocked(m) && !isBridgeRestoredForModule(m)) ?? gradeModules.at(-1)
  );

  const restoredBridgesCount = gradeModules.filter((m) => isBridgeRestoredForModule(m)).length;

  const quarters: QuarterNumber[] = [1, 2, 3, 4];
  const visibleQuarters =
    selectedQuarterFilter === 'all' ? quarters : [selectedQuarterFilter];

  const canInspectQuiz = (mod: Module) =>
    isPreviewMode && (previewRole !== 'teacher' || teacherQuizGrades.includes(mod.gradeLevel));

  const handleModuleClick = (mod: Module, startInQuiz = false) => {
    soundFX.playClick();
    if (mod.gradeLevel !== activeGrade) return;
    if (!isPreviewMode && !isModuleUnlocked(mod)) {
      soundFX.playIncorrect();
      setLockedNoticeModule(mod);
      return;
    }
    setLockedNoticeModule(null);
    onSelectModule(mod, startInQuiz);
  };

  const getGameLabel = (type: QuizGameType) => {
    switch (type) {
      case 'analogyMaster':
        return 'Analogy Master';
      case 'missingPiece':
        return 'Missing Piece';
      case 'crosswordGame':
        return 'Crossword Game';
      case 'pictureHunt':
        return 'Picture Hunt';
      case 'typeHunter':
        return 'Word Hunter';
      default:
        return type;
    }
  };

  const activeMapIslandId =
    selectedQuarterFilter === 1
      ? 'q1-san-victor'
      : selectedQuarterFilter === 2
      ? 'q2-oak'
      : selectedQuarterFilter === 3
      ? 'q3-waniban'
      : selectedQuarterFilter === 4
      ? 'q4-pujada'
      : currentQuestModule
      ? `q${currentQuestModule.quarter}-${
          currentQuestModule.quarter === 1
            ? 'san-victor'
            : currentQuestModule.quarter === 2
            ? 'oak'
            : currentQuestModule.quarter === 3
            ? 'waniban'
            : 'pujada'
        }`
      : 'q1-san-victor';

  const handleMapSelectIsland = (station: { id: string }) => {
    soundFX.playClick();
    if (station.id === 'q1-san-victor') setSelectedQuarterFilter(1);
    else if (station.id === 'q2-oak') setSelectedQuarterFilter(2);
    else if (station.id === 'q3-waniban') setSelectedQuarterFilter(3);
    else if (station.id === 'q4-pujada') setSelectedQuarterFilter(4);
  };

  const query = searchQuery.trim().toLowerCase();
  const matchesModuleFilters = (module: Module) => visibleQuarters.includes(module.quarter) && (
    !query || module.title.toLowerCase().includes(query) ||
    module.lessonContent.melcCompetency.toLowerCase().includes(query) ||
    String(module.pdfLesson?.sourceNumber || module.moduleNumber).includes(query)
  );

  const moduleFilters = (
    <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
      {/* Search Input for fast module discovery */}
      <div className="relative w-full sm:w-auto">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          aria-label="Search modules or competencies"
          type="text"
          placeholder="Search modules or competencies..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="min-h-11 pl-8 pr-7 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-500 w-full sm:w-60"
        />
        {searchQuery && (
          <button
            type="button"
            aria-label="Clear module search"
            onClick={() => setSearchQuery('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 hover:text-slate-700"
          >
            ✕
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
        <button
          type="button"
          aria-pressed={selectedQuarterFilter === 'all'}
          onClick={() => {
            soundFX.playClick();
            setSelectedQuarterFilter('all');
          }}
          className={`min-h-11 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            selectedQuarterFilter === 'all'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {isPreviewMode ? 'All islands' : `All 4 Islands (${gradeModules.length} Modules)`}
        </button>
        {quarters.map((q) => {
          const qIsland = getDavaoOrientalIsland(q);
          const qModsCount = gradeModules.filter((m) => m.quarter === q).length;
          return (
            <button
              key={q}
              type="button"
              aria-pressed={selectedQuarterFilter === q}
              onClick={() => {
                soundFX.playClick();
                setSelectedQuarterFilter(q);
              }}
              className={`min-h-11 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                selectedQuarterFilter === q
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title={`${qIsland.name} (${qIsland.municipality}) · ${qModsCount} Modules`}
            >
              Q{q}: {qIsland.name.replace(' Island', '')}{!isPreviewMode && ` (${qModsCount} ${qModsCount === 1 ? 'Mod' : 'Mods'})`}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="lq-view">
      {!isPreviewMode && <section className="bg-white border-2 border-[#231F20] linocut-card rounded-xl overflow-hidden">
        <InabelStrip
          variant="royal"
          label={`Grade ${activeGrade} English Archipelago Map • Davao Oriental`}
          rightText={`${restoredBridgesCount} / ${gradeModules.length} Bridges Restored`}
        />
        <div className="p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-sky-800">Grade {activeGrade} Curriculum</span>
              <span aria-hidden="true">·</span>
              <span>
                Learner: {student.name}{student.schoolName ? ` • ${student.schoolName}` : student.section ? ` (${student.section})` : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span>LRN {student.learnerId}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-semibold text-sky-700">
                {restoredBridgesCount} / {gradeModules.length} Bridges Restored
              </span>
            </div>
            <h1 data-guide-target="islands" className="text-2xl sm:text-3xl font-bold text-slate-900 font-display mt-1.5 flex items-center gap-3">
              <span>Grade {activeGrade} English Archipelago Map</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold border border-sky-200">
                {gradeModules.length} Modules Total
              </span>
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Complete each module’s interactive lesson and pass the gamified quiz (75%+) to restore the broken bridge and unlock the next destination on your Grade {activeGrade} journey.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="flex items-center gap-2 px-3.5 py-2.5 bg-sky-50 border border-sky-200 rounded-xl text-xs font-bold text-sky-900 shadow-xs">
              <GraduationCap className="w-4 h-4 text-sky-600" />
              <span>Enrolled Grade Level: Grade {activeGrade}</span>
              {student.section && (
                <span className="text-sky-700 font-semibold">• {student.section}</span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {currentQuestModule && (
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
                <Compass className="w-5 h-5 text-sky-600" />
              </div>
              <div>
                <div className="text-xs text-slate-500">
                  Next Recommended Quest · Quarter {currentQuestModule.quarter} ({getDavaoOrientalIsland(currentQuestModule.quarter)?.name || currentQuestModule.islandName})
                </div>
                <div className="text-sm font-semibold text-slate-900">
                  {sourceLabel(currentQuestModule)}: {currentQuestModule.title}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleModuleClick(currentQuestModule, false)}
                className="ml-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Continue Quest</span>
              </button>
            </div>
          )}

          {moduleFilters}
        </div>
        </div>
      </section>}

      {/* Interactive Davao Oriental Archipelago Map with Morning Sky & Ocean Waves */}
      <div className="bg-slate-900/95 rounded-3xl border-2 border-[#231F20] linocut-card overflow-hidden animate-fade-in">
        <InabelStrip variant="amber"
          label={isPreviewMode ? undefined : `Davao Oriental Archipelago Map • Grade ${activeGrade}`}
          rightText={isPreviewMode ? undefined : 'Interactive Island Selector'}
        />
        <div className="p-3 sm:p-4">
        {isPreviewMode ? (
          <header className="flex flex-wrap items-end justify-between gap-3 px-1 pb-4 text-white">
            <div>
              <div className="mb-1 w-fit rounded-md bg-sky-100/10 px-2 py-1 text-xs font-semibold text-sky-100">Preview mode</div>
              <h1 className="font-display text-2xl font-bold sm:text-3xl">Grade {activeGrade} English Island Map</h1>
              <p className="mt-1 text-sm text-slate-300">Select an island to see its modules.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label="Preview grade" value={activeGrade}
                onChange={event => handleGradeChange(Number(event.target.value) as GradeLevel)}
                className="min-h-11 rounded-xl border border-slate-500 bg-slate-900 px-3 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-sky-300">
                {previewGrades.map(grade => <option value={grade} key={grade}>Grade {grade}</option>)}
              </select>
              {onReturnToDashboard && (
                <button type="button" onClick={onReturnToDashboard}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-500 px-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-sky-300">
                  <ArrowLeft size={16} aria-hidden="true" /> Return to Dashboard
                </button>
              )}
            </div>
          </header>
        ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2 text-xs border-b border-sky-950/80 mb-3">
          <div className="flex items-center gap-2 text-white">
            <Compass className="w-4 h-4 text-amber-400" />
            <span className="font-bold uppercase tracking-wider text-xs">
              Davao Oriental Archipelago Map • Grade {activeGrade}
            </span>
          </div>
          <span className="text-[11px] text-slate-300">
            Click any island to filter its modules and bridge restoration quest
          </span>
        </div>
        )}
        <InteractiveIslandMap
          activeIslandId={activeMapIslandId}
          onSelectIsland={handleMapSelectIsland}
          interactive={true}
          writingDiscovery={isPreviewMode ? 'preview' : onOpenWritingLab}
          showCards={!isPreviewMode}
          mode={isPreviewMode ? 'admin' : 'student'}
        />
        </div>
      </div>

      {isPreviewMode && (
        <section aria-labelledby="staff-map-modules" className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 pb-4" role="group" aria-label="Grades">
            <span className="text-sm font-semibold text-slate-700">Browse by grade</span>
            <div className="flex flex-wrap gap-2">
              {previewGrades.map(grade => (
                <button key={grade} type="button" aria-pressed={activeGrade === grade}
                  onClick={() => handleGradeChange(grade)}
                  className={`min-h-11 rounded-lg border px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-sky-700 ${activeGrade === grade
                    ? 'border-sky-900 bg-sky-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-sky-50'}`}>
                  Grade {grade}
                </button>
              ))}
            </div>
          </div>
          <h2 id="staff-map-modules" className="font-display text-xl font-bold text-slate-950">Modules</h2>
          {moduleFilters}
        </section>
      )}

      {lockedNoticeModule && (
        <div
          role="alert"
          className="bg-slate-900 text-white rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="text-xs sm:text-sm">
              <span className="font-semibold text-amber-300">
                {sourceLabel(lockedNoticeModule)} ({lockedNoticeModule.title}) is currently locked!
              </span>{' '}
              To restore the bridge and unlock this module, finish the interactive lesson and pass the quiz (75%+) for{' '}
              <span className="underline font-bold">
                {sequenceLabel(lockedNoticeModule.moduleNumber - 1)}
              </span>{' '}
              first.
            </div>
          </div>
          <div className="flex items-center gap-2">
            {currentQuestModule && (
              <button
                type="button"
                onClick={() => handleModuleClick(currentQuestModule, false)}
                className="px-3 py-1.5 bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg hover:bg-amber-300 transition-colors whitespace-nowrap cursor-pointer"
              >
                Go to {sourceLabel(currentQuestModule)}
              </button>
            )}
            <button
              type="button"
              onClick={() => setLockedNoticeModule(null)}
              className="px-2.5 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {isPreviewMode && !gradeModules.some(matchesModuleFilters) && (
        <p role="status" className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
          No modules match these filters.
        </p>
      )}
      <div className={isPreviewMode ? 'space-y-4 sm:space-y-6' : 'lq-view'}>
        {visibleQuarters.map((quarterNum) => {
          const rawQuarterModules = gradeModules.filter((m) => m.quarter === quarterNum);
          if (rawQuarterModules.length === 0) return null;

          const quarterModules = rawQuarterModules.filter(matchesModuleFilters);
          if (quarterModules.length === 0 && searchQuery.trim()) return null;

          const islandInfo = getDavaoOrientalIsland(quarterNum);
          const islandName = islandInfo?.name || rawQuarterModules[0].islandName;
          const restoredInQuarter = rawQuarterModules.filter((m) =>
            isBridgeRestoredForModule(m)
          ).length;
          const isIslandUnlocked = isModuleUnlocked(rawQuarterModules[0]);
          const isIslandCompleted =
            rawQuarterModules.length > 0 && restoredInQuarter === rawQuarterModules.length;

          return (
            <section
              key={quarterNum}
              className={`bg-white border-2 border-[#231F20] linocut-card rounded-xl overflow-hidden transition-colors ${
                isIslandUnlocked ? '' : 'opacity-85'
              }`}
            >
              <InabelStrip
                variant={quarterNum === 1 ? 'royal' : quarterNum === 2 ? 'amber' : quarterNum === 3 ? 'emerald' : 'indigo'}
                label={`Quarter ${quarterNum} Island • ${islandInfo?.municipality}`}
                rightText={isPreviewMode ? undefined : `${restoredInQuarter}/${rawQuarterModules.length} Modules Passed`}
              />
              {isPreviewMode ? (
                <div className="flex flex-wrap items-baseline justify-between gap-2 bg-[#0b2945] px-5 py-4 text-white">
                  <h3 className="font-display text-xl font-bold">{islandName}</h3>
                  <span className="text-sm text-sky-100">{quarterModules.length} {quarterModules.length === 1 ? 'module' : 'modules'}</span>
                </div>
              ) : <div className="relative bg-gradient-to-r from-sky-900 via-sky-800 to-teal-900 text-white p-6">
                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-sky-200">
                      <span className="font-bold text-white uppercase tracking-wider">Quarter {quarterNum} Island</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-sky-300 font-semibold">{islandInfo?.municipality}</span>
                      <span aria-hidden="true">·</span>
                      <span>Grade {activeGrade}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold">
                        {isIslandCompleted
                          ? `✓ ALL ${rawQuarterModules.length} BRIDGES RESTORED`
                          : isIslandUnlocked
                          ? `● ISLAND UNLOCKED (${rawQuarterModules.length} MODULES)`
                          : '🔒 LOCKED ISLAND'}
                      </span>
                      {activeGrade === 7 && quarterNum === 1 && (
                        <span className="bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full font-bold text-[10px]">
                          All 10 Modules Active
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3">
                      <h2 className="text-2xl sm:text-3xl font-black font-display tracking-tight text-white flex items-center gap-2.5">
                        <span>{islandName}</span>
                        {isIslandCompleted && (
                          <Trophy className="w-5 h-5 text-amber-300 inline" />
                        )}
                      </h2>
                      {islandInfo?.tagline && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-sky-200 border border-white/20 font-medium">
                          {islandInfo.tagline}
                        </span>
                      )}
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-sky-700/80 text-white font-bold border border-sky-500/40">
                        {rawQuarterModules.length} Modules in Quarter {quarterNum}
                      </span>
                    </div>
                    {islandInfo?.description && (
                      <p className="text-xs text-sky-100/80 mt-1.5 max-w-2xl font-light leading-relaxed">
                        {islandInfo.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-4 bg-slate-950/40 px-4 py-2.5 rounded-lg border border-white/10">
                    <div>
                      <div className="text-xs text-sky-200">Island Bridges Restored</div>
                      <div className="text-sm font-semibold font-mono tabular-nums">
                        {restoredInQuarter} / {rawQuarterModules.length} Modules Passed
                      </div>
                    </div>
                    <div className="w-24 h-2.5 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-all duration-300"
                        style={{
                          width: `${rawQuarterModules.length > 0 ? (restoredInQuarter / rawQuarterModules.length) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>}

              <div className="p-6 bg-gradient-to-b from-sky-50/50 to-white">
                <div className="relative grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                  {quarterModules.map((mod, idx) => {
                    const unlocked = isModuleUnlocked(mod);
                    const bridgeRestored = !isPreviewMode && isBridgeRestoredForModule(mod);
                    const modProg = student.progressByModule[mod.id];
                    const bestScore = modProg?.bestScorePercent ?? 0;
                    const lessonDone = Boolean(modProg?.lessonCompleted || bridgeRestored);
                    const isCurrentQuest = !isPreviewMode && currentQuestModule?.id === mod.id;

                    return (
                      <div key={mod.id} className="flex flex-col justify-between relative">
                        <div
                          className={`flex-1 flex flex-col justify-between rounded-xl border-2 border-[#231F20] linocut-card overflow-hidden transition-all ${
                            bridgeRestored
                              ? 'bg-white'
                              : isCurrentQuest
                              ? 'bg-white ring-2 ring-sky-500/30'
                              : unlocked
                              ? 'bg-white hover:-translate-y-0.5'
                              : 'bg-slate-50'
                          }`}
                        >
                          <InabelStrip
                            variant={
                              bridgeRestored
                                ? 'emerald'
                                : isCurrentQuest
                                ? 'amber'
                                : unlocked
                                ? 'royal'
                                : 'dark'
                            }
                            label={`${mod.pdfLesson?.sourceLabel || `Module ${mod.moduleNumber}`} • ${mod.topicType.replace('-', ' ')}`}
                            rightText={bridgeRestored ? `${bestScore}%` : `Pass ${mod.requiredPassingScore}%`}
                          />
                          <div className="p-5 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between text-xs mb-2">
                              <span className="font-mono font-semibold text-slate-600">
                                {(mod.pdfLesson?.sourceLabel || `Module ${mod.moduleNumber}`).toUpperCase()}
                              </span>
                              <span
                                className={`font-semibold flex items-center gap-1 ${
                                  isPreviewMode
                                    ? 'text-blue-700'
                                    : bridgeRestored
                                    ? 'text-emerald-700'
                                    : unlocked
                                    ? 'text-sky-700'
                                    : 'text-slate-400'
                                }`}
                              >
                                {isPreviewMode ? (
                                  <>
                                    <Eye className="w-3.5 h-3.5 text-blue-600" />
                                    <span className="font-bold text-blue-700">{canInspectQuiz(mod) ? 'Inspection Ready' : 'Lesson preview'}</span>
                                  </>
                                ) : bridgeRestored ? (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Passed ({bestScore}%)</span>
                                  </>
                                ) : unlocked ? (
                                  <>
                                    <Sparkles className="w-3.5 h-3.5" />
                                    <span>Unlocked</span>
                                  </>
                                ) : (
                                  <>
                                    <Lock className="w-3.5 h-3.5" />
                                    <span>Locked</span>
                                  </>
                                )}
                              </span>
                            </div>

                            <h3 className="text-base font-bold text-slate-900 leading-snug">
                              {mod.title}
                            </h3>
                            <div className="text-xs text-slate-500 mt-1.5">
                              <span className="capitalize">{mod.topicType.replace('-', ' ')}</span>
                              <span aria-hidden="true"> · </span>
                              <span className="tabular-nums">Pass: {mod.requiredPassingScore}%</span>
                            </div>

                            {!isPreviewMode && <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                              <div className="flex items-center justify-between text-slate-600">
                                <span>1. Interactive Lesson</span>
                                <span className="font-mono font-semibold">
                                  {lessonDone ? '✓ Studied' : 'Pending'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-slate-600">
                                <span>2. Module Quiz Quest</span>
                                <span className="font-mono font-semibold tabular-nums">
                                  {bestScore > 0 ? `Best: ${bestScore}%` : 'Not Attempted'}
                                </span>
                              </div>
                            </div>}
                          </div>

                          {!isPreviewMode && <div className="mt-4 pt-3 border-t border-slate-100">
                            <div className="flex items-center justify-between text-xs mb-1.5">
                              <span className="text-slate-500 font-medium">
                                {idx < quarterModules.length - 1
                                  ? `Bridge to ${sequenceLabel(mod.moduleNumber + 1)}`
                                  : quarterNum < 4
                                  ? `Strait Bridge to Q${quarterNum + 1}`
                                  : 'Archipelago Summit Bridge'}
                              </span>
                              <span
                                className={`font-mono text-[11px] font-semibold ${
                                  bridgeRestored ? 'text-amber-700' : 'text-slate-400'
                                }`}
                              >
                                {bridgeRestored ? '✓ RESTORED' : '✕ BROKEN'}
                              </span>
                            </div>

                            <div className="w-full h-11 rounded-lg bg-sky-100/80 border border-sky-200/70 overflow-hidden flex items-center justify-center">
                              {bridgeRestored ? (
                                <svg
                                  viewBox="0 0 200 40"
                                  className="w-full h-full animate-bridge-pulse"
                                  aria-label="Restored golden bridge"
                                >
                                  <rect width="200" height="40" fill="#E0F2FE" />
                                  <path d="M0 32 L200 32 L200 40 L0 40 Z" fill="#0284C7" />
                                  <path
                                    d="M12 12 Q100 26 188 12"
                                    fill="none"
                                    stroke="#B45309"
                                    strokeWidth="2"
                                  />
                                  <line
                                    x1="12"
                                    y1="24"
                                    x2="188"
                                    y2="24"
                                    stroke="#D97706"
                                    strokeWidth="4"
                                  />
                                  {[30, 55, 80, 105, 130, 155, 175].map((x) => (
                                    <rect
                                      key={x}
                                      x={x - 6}
                                      y="21"
                                      width="12"
                                      height="6"
                                      rx="1"
                                      fill="#F59E0B"
                                    />
                                  ))}
                                  <rect x="8" y="8" width="6" height="26" fill="#78350F" />
                                  <rect x="186" y="8" width="6" height="26" fill="#78350F" />
                                </svg>
                              ) : (
                                <svg
                                  viewBox="0 0 200 40"
                                  className="w-full h-full"
                                  aria-label="Broken bridge awaiting quiz completion"
                                >
                                  <rect width="200" height="40" fill="#F1F5F9" />
                                  <path d="M0 32 L200 32 L200 40 L0 40 Z" fill="#64748B" />
                                  <line
                                    x1="12"
                                    y1="22"
                                    x2="72"
                                    y2="28"
                                    stroke="#94A3B8"
                                    strokeWidth="3"
                                  />
                                  <line
                                    x1="128"
                                    y1="28"
                                    x2="188"
                                    y2="22"
                                    stroke="#94A3B8"
                                    strokeWidth="3"
                                  />
                                  <text
                                    x="100"
                                    y="24"
                                    textAnchor="middle"
                                    fill="#64748B"
                                    fontSize="9"
                                    fontWeight="bold"
                                  >
                                    GAP
                                  </text>
                                  <rect x="8" y="10" width="5" height="24" fill="#64748B" />
                                  <rect x="187" y="10" width="5" height="24" fill="#64748B" />
                                </svg>
                              )}
                            </div>
                          </div>}

                          <div className="mt-4 grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              data-guide-target={unlocked ? "lesson" : undefined}
                              onClick={() => handleModuleClick(mod, false)}
                              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                                unlocked
                                  ? 'bg-sky-600 hover:bg-sky-700 text-white'
                                  : 'bg-slate-200 text-slate-500'
                              }`}
                            >
                              {unlocked ? (
                                <>
                                  <BookOpen className="w-3.5 h-3.5" />
                                  <span>{isPreviewMode ? 'Preview Lesson' : lessonDone ? 'Review lesson' : 'Start lesson'}</span>
                                </>
                              ) : (
                                <>
                                  <Lock className="w-3.5 h-3.5" />
                                  <span>Locked</span>
                                </>
                              )}
                            </button>

                            {(canInspectQuiz(mod) || (!isPreviewMode && unlocked && lessonDone)) && <button
                              type="button"
                              onClick={() => handleModuleClick(mod, true)}
                              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                                unlocked
                                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 font-bold'
                                  : 'bg-slate-100 text-slate-400 border border-slate-200'
                              }`}
                            >
                              <Play className={`w-3.5 h-3.5 ${isPreviewMode ? 'text-amber-600' : ''}`} />
                              <span>{isPreviewMode ? 'Play as student' : 'Start Quiz'}</span>
                            </button>}
                            {!isPreviewMode && !lessonDone && <p className="col-span-2 text-xs text-slate-600">Finish the lesson to unlock its quiz.</p>}
                          </div>

                          {canInspectQuiz(mod) && (
                            <button
                              type="button"
                              onClick={() => {
                                soundFX.playClick();
                                setInspectingModule(mod);
                                setInspectingGameFilter('all');
                              }}
                              className="mt-2.5 w-full py-2 px-3 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                              title="Quick inspect all verified source questions, answers, and MELC competency"
                            >
                              <Eye className="w-3.5 h-3.5 text-amber-700" />
                              <span>View Answers</span>
                            </button>
                          )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Quick Quiz & Answer Key Inspection Modal */}
      {inspectingModule && canInspectQuiz(inspectingModule) && (
        <ResponsiveDialog wide title="Quiz answers" subtitle={`Grade ${inspectingModule.gradeLevel} · Quarter ${inspectingModule.quarter}`}
          onClose={() => setInspectingModule(null)}>
          <div className="space-y-3">
            <h3 className="font-display text-xl font-bold text-slate-950 sm:text-2xl">{inspectingModule.title}</h3>
            <p className="text-sm leading-relaxed text-slate-700 [overflow-wrap:anywhere]">{inspectingModule.lessonContent.melcCompetency}</p>
            <div className="flex flex-wrap items-end gap-3">
              <label className="grid w-full min-w-0 gap-1 text-sm font-semibold text-slate-800 sm:w-auto">
                Game mode
                <select value={inspectingGameFilter} onChange={event => setInspectingGameFilter(event.target.value as typeof inspectingGameFilter)}
                  className="min-h-11 min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-base">
                  <option value="all">All questions</option>
                  {[...new Set((publishedAnswers.questions ?? []).map(question => question.type))].map(type => (
                    <option key={type} value={type}>{getGameLabel(type)}</option>
                  ))}
                </select>
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => { setInspectingModule(null); handleModuleClick(inspectingModule, false); }}
                  className="min-h-11 rounded-lg border border-sky-300 bg-white px-3 text-sm font-semibold text-sky-900">Preview lesson</button>
                <button type="button" onClick={() => { setInspectingModule(null); handleModuleClick(inspectingModule, true); }}
                  className="min-h-11 rounded-lg bg-sky-800 px-3 text-sm font-semibold text-white">Play as student</button>
              </div>
            </div>
          </div>
          {publishedAnswers.error ? <p role="alert" className="text-sm text-rose-800">{publishedAnswers.error} {!publishedAnswers.accessDenied && <button type="button" onClick={publishedAnswers.retry} className="min-h-11 underline">Retry</button>}</p>
            : publishedAnswers.questions ? <AnswerKeyList key={inspectingGameFilter} moduleTitle={inspectingModule.title}
                questions={publishedAnswers.questions.filter(question => inspectingGameFilter === 'all' || question.type === inspectingGameFilter)} />
              : <p role="status">Loading published answers…</p>}
        </ResponsiveDialog>
      )}
    </div>
  );
};
