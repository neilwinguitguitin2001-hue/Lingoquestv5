import { reviewedQuizText, withReviewedQuizCopy } from '../data/curriculum/reviewedQuizCopy';
import { MasterQuizEvidence, masterEvidenceChoices, masterEvidenceFeedback } from './MasterQuizEvidence';
import { WordHunterSlots } from './WordHunterSlots';
import { MissingPieceTiles } from './InteractiveQuestChallenge';
import { QuestRoute } from './QuestRoute';
import { QuizDifficultyScene } from './QuizDifficultyScene';
import { QuizStartCountdown } from './QuizStartCountdown';
import { QuizAnswerFeedback } from './QuizAnswerFeedback';
import { useAudioSettings } from '../context/AudioContext';
import {PictureHuntBoard} from './PictureHuntBoard';
import {QuizFinishScene} from './QuizFinishScene';
import {QuizFinishVoice} from './QuizFinishVoice';
import {CrosswordLetters} from './CrosswordLetters';
import { ConnectedCrossword } from './ConnectedCrossword';
import { buildCrosswordClues } from '../data/curriculum/connectedCrosswordClues';
import { createConnectedCrossword, CROSSWORD_TIME_LIMITS, type CrosswordBoard } from '../utils/connectedCrossword';
import { isQuizAnswerCorrect, formatCrosswordResponse, maskQuizQuestionForPlay } from '../utils/quizResponses';
import { SourceLessonSections } from './SourceLessonSections';
import { PilotQuizSceneCue } from './LessonPilotGuide';
import { SourceActivity, SourceExcerpt, SourceGraphic } from './SourceContent';
import { useDigitalContent } from '../data/curriculum/digitalContent';
import { createSourceGameSession, getSessionQuestionCount } from '../utils/sourceGameSession';
import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Compass,
  Eye,
  Feather,
  FileText,
  Grid3X3,
  HelpCircle,
  Keyboard,
  Image as ImageIcon,
  LayoutDashboard,
  Lightbulb,
  ListChecks,
  LogOut,
  Play,
  Puzzle,
  RefreshCw,
  Scale,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  BADGE_DEFINITIONS,
} from '../data/badgeDefinitions';
import {
  DifficultyLevel,
  Module,
  QuizGameType,
  QuizQuestion,
  getDavaoOrientalIsland,
} from '../types/lingoquest';
import { soundFX } from '../utils/soundEffects';
import { BadgeIcon } from './BadgeIcon';
import { InabelStrip } from './InabelStrip';
import { stopAllVoicePlayback } from '../utils/voiceEngineClient';
import { supabase } from '../lib/supabase';
import { QUEST_MARKET_ITEMS } from '../data/questMarket';
import { PowerUpIcon } from './PowerUpIcon';
import { PowerUpPurchaseDialog } from './PowerUpPurchaseDialog';
import { QuizAccessNotice } from './QuizAccessNotice';
import { QuizBankAccessError, connectedCrosswordGame, loadStaffQuizBank, questGame, type QuestBuyResponse, type QuestGradeResponse, type QuestMarketState, type QuestPowerUp, type QuestPurchaseResponse, type QuestQuestionResponse } from '../services/questGameService';

export interface QuizCompletionReward {
  totalPointsAwarded: number;
  newlyUnlockedBadges: string[];
  bridgeNewlyRestored: boolean;
}

interface LessonAndQuizViewProps {
  module: Module;
  nextModule: Module | null;
  initialStage?: 'LESSON' | 'QUIZ_SETUP';
  lessonCompleted?: boolean;
  lessonOnly?: boolean;
  isPersonalization: boolean;
  onBackToMap: () => void;
  onCompleteLesson: (moduleId: string) => void | Promise<void>;
  onSubmitQuizResult: (sessionId: string) => QuizCompletionReward | Promise<QuizCompletionReward>;
  onAdvanceToNextModule: (nextMod: Module) => void;
  onOpenWritingLabWithPrompt: (module: Module) => void;
  isPreviewMode?: boolean;
  previewRole?: 'teacher' | 'admin' | null;
  onSignInAgain?: () => void;
  onReturnToDashboard?: () => void;
  onBackToStudentDashboard?: () => void;
}

interface QuestionAnswerLog {
  question: QuizQuestion;
  studentAnswer: string;
  isCorrect: boolean;
  timedOut: boolean;
  timeRemaining: number;
}

export const LessonAndQuizView: React.FC<LessonAndQuizViewProps> = ({
  module: sourceModule,
  nextModule,
  initialStage = 'LESSON',
  lessonCompleted = false,
  lessonOnly = false,
  isPersonalization,
  onBackToMap,
  onCompleteLesson,
  onSubmitQuizResult,
  onAdvanceToNextModule,
  onOpenWritingLabWithPrompt,
  isPreviewMode = false,
  previewRole = null,
  onSignInAgain,
  onReturnToDashboard,
  onBackToStudentDashboard,
}) => {
  const module = sourceModule;
  const sourceModuleLabel = module.pdfLesson?.sourceLabel || `Module ${module.moduleNumber}`;
  const [quizAccessError, setQuizAccessError] = useState<{ moduleId: string; error: QuizBankAccessError }>();
  const [sourceReviewMessage, setSourceReviewMessage] = useState('');
  const [savedStage, setStage] = useState<'LESSON' | 'QUIZ_SETUP' | 'PLAYING_QUIZ' | 'QUIZ_RESULTS' | 'CONNECTED_CROSSWORD'>(
    isPreviewMode || lessonCompleted ? initialStage : 'LESSON'
  );
  const stage = lessonOnly ? 'LESSON' : savedStage;
  const sourceContent = useDigitalContent(stage === 'LESSON' ? module.pdfLesson : undefined);
  const [completionOpen, setCompletionOpen] = useState(false);
  const [completionBusy, setCompletionBusy] = useState(false);
  const [completionError, setCompletionError] = useState('');
  const completionButton = useRef<HTMLButtonElement>(null);
  const completionDialog = useRef<HTMLDialogElement>(null);
  const quizResultsHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (stage !== 'QUIZ_RESULTS') return;
    const heading = quizResultsHeading.current;
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [stage]);
  useEffect(() => {
    if (completionOpen) completionDialog.current?.showModal();
    else completionDialog.current?.close();
  }, [completionOpen]);
  const closeCompletion = () => { setCompletionOpen(false); completionButton.current?.focus(); };
  const completeLesson = async () => {
    if (completionBusy) return;
    setCompletionBusy(true); setCompletionError('');
    try {
      if (!isPreviewMode) await onCompleteLesson(module.id);
      setCompletionOpen(true);
    } catch { setCompletionError('Your lesson could not be saved. Check your connection and try again. The quiz will unlock after saving.'); }
    finally { setCompletionBusy(false); }
  };


  const [warmupSelected, setWarmupSelected] = useState<string>('');
  const [warmupSubmitted, setWarmupSubmitted] = useState<boolean>(false);

  const { setQuiz, playQuizAnswer } = useAudioSettings();
  const quizMusic = stage === 'PLAYING_QUIZ' || stage === 'CONNECTED_CROSSWORD' ||
    stage === 'QUIZ_SETUP';
  useEffect(() => {
    if (!quizMusic) return;
    setQuiz(true);
    return () => setQuiz(false);
  }, [quizMusic, setQuiz]);

  const [masterClue, setMasterClue] = useState('');
  const [gradingExplanation, setGradingExplanation] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('easy');
  const roundCount = (mode: QuizGameType | 'all') => getSessionQuestionCount(mode, isPreviewMode || Boolean(supabase));
  const staffDeadline = useRef(0);
  const staffLoad = useRef<AbortController | null>(null);
  useEffect(() => () => staffLoad.current?.abort(), [module.id]);
  const [gameModeFilter, setGameModeFilter] = useState<QuizGameType | 'all'>('all');
  const [pendingQuizMode, setPendingQuizMode] = useState<QuizGameType | 'all' | null>(null);
  const connectedCrosswordSelected = gameModeFilter === 'crosswordGame';
  const [crosswordFallback, setCrosswordFallback] = useState<{
    module: Module; difficulty: DifficultyLevel; questions: QuizQuestion[];
  }>();
  const crosswordBank = React.useMemo(() => {
    if (!isPreviewMode || !connectedCrosswordSelected) return [];
    const supplemental = buildCrosswordClues(module, difficulty);
    if (supplemental.length) return supplemental;
    return crosswordFallback?.module === module && crosswordFallback.difficulty === difficulty
      ? crosswordFallback.questions : [];
  }, [difficulty, connectedCrosswordSelected, isPreviewMode, module, crosswordFallback]);

  useEffect(() => {
    if (!isPreviewMode || !connectedCrosswordSelected || buildCrosswordClues(module, difficulty).length) return;
    let cancelled = false;
    import('../data/curriculum/revisedQuizQuestions').then(({ buildRevisedQuiz }) => {
      if (!cancelled) setCrosswordFallback({ module, difficulty, questions: buildRevisedQuiz(module) });
    }).catch(() => {
      if (!cancelled) setSourceReviewMessage('The crossword could not be loaded. Choose another mode and try again.');
    });
    return () => { cancelled = true; };
  }, [connectedCrosswordSelected, difficulty, isPreviewMode, module]);
  const hasConnectedGrid = React.useMemo(() =>
    Boolean(createConnectedCrossword(crosswordBank,difficulty,()=>0.5)),[crosswordBank,difficulty]);

  const [activeQuestions, setActiveQuestions] = useState<QuizQuestion[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(45);
  const [typedInput, setTypedInput] = useState<string>('');
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [questionLocked, setQuestionLocked] = useState<boolean>(false);
  const [answerLogs, setAnswerLogs] = useState<QuestionAnswerLog[]>([]);
  const [serverSessionId, setServerSessionId] = useState<string | null>(null);
  const [questBalance, setQuestBalance] = useState(0);
  const [questInventory, setQuestInventory] = useState<Partial<Record<QuestPowerUp, number>>>({});
  const [questBusy, setQuestBusy] = useState(false);
  const [questMessage, setQuestMessage] = useState('');
  const [showPowerShop, setShowPowerShop] = useState(false);
  const [powerPurchase, setPowerPurchase] = useState<QuestPowerUp | null>(null);
  const [usedPowerUps, setUsedPowerUps] = useState<QuestPowerUp[]>([]);
  const [removedChoices, setRemovedChoices] = useState<string[]>([]);
  const [purchasedClue, setPurchasedClue] = useState('');
  const [freezeUntilMs, setFreezeUntilMs] = useState(0);
  const [timerRevision, setTimerRevision] = useState(0);
  const useServerGame = Boolean(supabase && !isPreviewMode);

  const [finalOutcome, setFinalOutcome] = useState<{
    score: number;
    total: number;
    percentage: number;
    passed: boolean;
    pointsAwarded: number;
    newlyUnlockedBadges: string[];
    bridgeNewlyRestored: boolean;
  } | null>(null);

  // Exit Quiz Confirmation Modal state for student gamification
  const [showExitModal, setShowExitModal] = useState<boolean>(false);

  const [lessonActiveTab, setLessonActiveTab] = useState<
    'concepts' | 'examples' | 'tips' | 'cultural' | 'vocabulary' | 'checklist' | 'cheatsheet'
  >('concepts');
  const [checkedObjectives, setCheckedObjectives] = useState<Record<number, boolean>>({});

  // Visual Layer State: Data Saver (low-bandwidth mode), local completed items, flipped vocab cards, XP toast
  const [dataSaver] = useState<boolean>(() => {
    try {
      return localStorage.getItem('lingoquest_data_saver') === 'true';
    } catch {
      return false;
    }
  });
  const timerRef = useRef<number | null>(null);
  const submittedQuestionRef = useRef<string | null>(null);
  const activeQuestionIdRef = useRef<string | null>(null);
  const completedSessionRef = useRef(false);
  const currentIslandName = getDavaoOrientalIsland(module.quarter)?.name || module.islandName;

  const handleGoToStudentDashboard = () => {
    soundFX.playClick();
    setShowExitModal(false);
    if (onBackToStudentDashboard) {
      onBackToStudentDashboard();
    } else if (onReturnToDashboard) {
      onReturnToDashboard();
    } else {
      onBackToMap();
    }
  };

  useEffect(() => {
    setStage(isPreviewMode || lessonCompleted ? initialStage : 'LESSON');
    setPendingQuizMode(null);
    setCompletionOpen(false); setCompletionError('');
    setWarmupSelected('');
    setWarmupSubmitted(false);
    setFinalOutcome(null);
    setLessonActiveTab('concepts');
    setCheckedObjectives({});
    setShowExitModal(false);
    setServerSessionId(null);
    setPurchasedClue('');
    setRemovedChoices([]);
    setUsedPowerUps([]);
  }, [module.id, initialStage]);

  useEffect(() => {
    if (!useServerGame) return;
    questGame<QuestMarketState>('market').then(data => {
      setQuestBalance(data.balance);
      setQuestInventory(Object.fromEntries(data.inventory.map(item => [item.kind, item.quantity])));
    }).catch(() => {});
  }, [useServerGame]);

  useEffect(() => {
    if (stage !== 'PLAYING_QUIZ' || questionLocked || activeQuestions.length === 0 || (showExitModal && !isPreviewMode)) {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    const deadline = isPreviewMode && staffDeadline.current ? staffDeadline.current : Date.now()+timeLeft*1000+(freezeUntilMs>Date.now()?10000:0);
    timerRef.current=window.setInterval(()=>{
      if (freezeUntilMs>Date.now()) return;
      const remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));
      setTimeLeft(remaining);
      if(remaining===0){
        if(timerRef.current)window.clearInterval(timerRef.current);
        timerRef.current=null;
        handleLockQuestionAnswer('',true);
      }
    },250);

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [stage, currentQIndex, questionLocked, activeQuestions, showExitModal, freezeUntilMs, timerRevision, isPreviewMode]);

  const prepareQuizSession = (requestedMode: QuizGameType | 'all' = gameModeFilter) => {
    if (pendingQuizMode !== null || questBusy) return;
    if (!isPreviewMode && !lessonCompleted) { setStage('LESSON'); return; }
    if (!isPreviewMode && !useServerGame) {
      setSourceReviewMessage('Reconnect to LingoQuest before starting a quiz.');
      return;
    }
    soundFX.playClick();
    stopAllVoicePlayback();
    if (requestedMode === 'crosswordGame') {
      setGameModeFilter(requestedMode);
      setSourceReviewMessage('');
      setStage('CONNECTED_CROSSWORD');
      return;
    }
    setSourceReviewMessage('');
    setPendingQuizMode(requestedMode);
  };

  const startQuizSession = async (requestedMode: QuizGameType | 'all') => {
    if (useServerGame) {
      if (questBusy) return;
      setQuestBusy(true);
      try {
        const response = await questGame<QuestQuestionResponse>('start', { moduleId: module.id, mode: requestedMode, difficulty, bank: 'reviewed' });
        setServerSessionId(response.sessionId);
        setActiveQuestions(Array.from({ length: response.total ?? getSessionQuestionCount(requestedMode) }, (_, index) => index === 0 ? response.question : null) as QuizQuestion[]);
        setCurrentQIndex(0);
        setTimeLeft(response.question.timeLimitSeconds || 60);
        setGameModeFilter(requestedMode);
        setQuestionLocked(false);
        setSelectedOption('');
        setMasterClue('');
        setGradingExplanation('');
        setAnswerLogs([]);
        setFinalOutcome(null);
        setUsedPowerUps([]);
        setRemovedChoices([]);
        setPurchasedClue('');
        setQuestMessage('');
        setSourceReviewMessage('');
        completedSessionRef.current = false;
        submittedQuestionRef.current = null;
        activeQuestionIdRef.current = response.question.id;
        soundFX.playQuestStart();
        setStage('PLAYING_QUIZ');
      } catch (error) {
        const message = error instanceof Error ? error.message : 'The question bank is unavailable.';
        if (message.startsWith('Finish the lesson and mark it as complete')) {
          setCompletionError('Reopen the lesson and select Continue to quiz to confirm your completion.');
          setStage('LESSON');
        } else {
          setSourceReviewMessage(message);
        }
      }
      finally { setQuestBusy(false); }
      return;
    }
    const historyKey = `lingoquest:staff-practice:${module.id}:${requestedMode}:${difficulty}`;
    let previousIds = new Set<string>();
    try { previousIds = new Set(JSON.parse(localStorage.getItem(historyKey) || '[]') as string[]); } catch { /* private browsing */ }
    let finalPool: QuizQuestion[] | null;
    staffLoad.current?.abort();
    const request = new AbortController();
    staffLoad.current = request;
    setQuestBusy(true);
    try {
      finalPool = createSourceGameSession(module, await loadStaffQuizBank(module.id, request.signal), requestedMode, difficulty, Math.random, previousIds, true);
    } catch (error) {
      if (!request.signal.aborted) {
        if (error instanceof QuizBankAccessError) setQuizAccessError({ moduleId: module.id, error });
        else setSourceReviewMessage(error instanceof Error ? error.message : 'The student question bank is unavailable.');
      }
      return;
    } finally {
      if (!request.signal.aborted) setQuestBusy(false);
    }
    if (request.signal.aborted) return;
    if (!finalPool) {
      setSourceReviewMessage(`This round needs ${roundCount(requestedMode)} distinct source-supported questions.`);
      return;
    }
    try { localStorage.setItem(historyKey, JSON.stringify([...previousIds,...finalPool.map(q=>q.id)].slice(-120))); } catch { /* private browsing */ }
    setSourceReviewMessage('');
    submittedQuestionRef.current=null;
    activeQuestionIdRef.current=finalPool[0]?.id||null;
    completedSessionRef.current=false;
    setGameModeFilter(requestedMode);
    setActiveQuestions(finalPool);
    setCurrentQIndex(0);
    const seconds = finalPool[0]?.timeLimitSeconds || 60;
    staffDeadline.current = Date.now() + seconds * 1000;
    setTimeLeft(seconds);
    setTypedInput('');
    setSelectedOption('');
    setMasterClue('');
    setGradingExplanation('');
    setQuestionLocked(false);
    setAnswerLogs([]);
    setFinalOutcome(null);
    soundFX.playQuestStart();
    setStage('PLAYING_QUIZ');
  };

  const buyPowerUp = async (kind: QuestPowerUp) => {
    if (questBusy) return;
    const item=QUEST_MARKET_ITEMS.find(power=>power.kind===kind)!;
    if (questBalance<item.cost) {setQuestMessage('Insufficient Quest Coins');return;}
    setQuestBusy(true);
    try {
      const bought=await questGame<QuestBuyResponse>('buy',{kind});
      soundFX.playCoinExchange();
      setQuestBalance(bought.balance);
      setQuestInventory(previous=>({...previous,[kind]:bought.quantity}));
      setQuestMessage(`${item.label} added to inventory.`);
    } catch(error) {setQuestMessage(error instanceof Error?error.message:'Purchase failed. Coins were not deducted.');}
    finally {setQuestBusy(false);}
  };

  const activatePowerUp = async (kind: QuestPowerUp) => {
    if (!serverSessionId || questBusy || usedPowerUps.includes(kind)) return;
    if (!(questInventory[kind] || 0)) {setQuestMessage('Buy this power-up in the Quest Market first.');setShowPowerShop(true);return;}
    setQuestBusy(true);
    try {
      const purchase=await questGame<QuestPurchaseResponse>('activate',{sessionId:serverSessionId,kind});
      setQuestInventory(previous=>({...previous,[kind]:Math.max(0,(previous[kind] || 0)-1)}));
      soundFX.playPowerUp();
      setUsedPowerUps(previous=>[...previous,kind]);
      setQuestMessage('');
      setShowPowerShop(false);
      if (purchase.hint) setPurchasedClue(purchase.hint);
      if (purchase.reminder) setPurchasedClue(purchase.reminder);
      if (purchase.remove) setRemovedChoices(purchase.remove);
      if (kind==='time_freeze') {setFreezeUntilMs(Date.now()+10000);setTimerRevision(value=>value+1);}
      if (kind==='extra_time') {setTimeLeft(value=>value+15);setTimerRevision(value=>value+1);}
      if (purchase.retry) {
        const response=await questGame<QuestQuestionResponse>('current',{sessionId:serverSessionId});
        setActiveQuestions(previous=>previous.map((question,index)=>index===currentQIndex?response.question:question));
        setAnswerLogs(previous=>previous.slice(0,-1));
        setQuestionLocked(false);setSelectedOption('');setTypedInput('');setPurchasedClue('');setMasterClue('');setGradingExplanation('');
        setTimeLeft(response.question.timeLimitSeconds||60);
        submittedQuestionRef.current=null;activeQuestionIdRef.current=response.question.id;
      }
    } catch(error) {setQuestMessage(error instanceof Error?error.message:'Power-up could not be activated.');}
    finally {setQuestBusy(false);}
  };

  const questShopPanel=useServerGame&&showPowerShop&&(
    <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Quest Market">
      {powerPurchase && <PowerUpPurchaseDialog kind={powerPurchase} balance={questBalance} onCancel={() => setPowerPurchase(null)}
        onConfirm={() => { setPowerPurchase(null); void buyPowerUp(powerPurchase); }}/> }
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border-2 border-sky-600 bg-white p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-slate-950">Quest Market</h2><button type="button" onClick={()=>{setPowerPurchase(null);setShowPowerShop(false);}} aria-label="Close shop" className="rounded-lg p-2 hover:bg-slate-100"><X className="h-4 w-4"/></button></div>
        <p className="text-sm font-semibold text-sky-800">Quest Coins: {questBalance}</p>
        {questMessage&&<p role="status" className="text-sm text-amber-800">{questMessage}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {QUEST_MARKET_ITEMS.map(power=>{
            const question=activeQuestions[currentQIndex];
            const incompatible=(questionLocked&&power.kind!=='second_chance')
              ||power.kind==='fifty_fifty'&&((question?.options?.length||question?.pictureOptions?.length||0)<4)
              ||power.kind==='second_chance'&&(!questionLocked||answerLogs.at(-1)?.isCorrect)
              ||!serverSessionId;
            return <div key={power.kind} className="group flex min-w-0 flex-col rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-slate-900"><div className="flex flex-1 items-start gap-3"><PowerUpIcon kind={power.kind}/><div className="min-w-0"><p className="font-bold">{power.label}</p><p className="mt-1 text-xs leading-snug text-slate-700">{power.detail}</p></div></div><div className="mt-3 flex flex-wrap justify-between gap-1 text-xs"><span>Owned: {questInventory[power.kind] || 0}</span><span className="font-bold text-sky-800">{power.cost} coins</span></div><div className="mt-2 flex gap-2"><button type="button" onClick={()=>setPowerPurchase(power.kind)} disabled={questBusy||questBalance<power.cost} className="min-h-11 flex-1 rounded-lg bg-sky-700 px-2 py-1 text-xs font-bold text-white disabled:opacity-45">Buy 1</button><button type="button" onClick={()=>activatePowerUp(power.kind)} disabled={questBusy||usedPowerUps.includes(power.kind)||incompatible||!(questInventory[power.kind] || 0)} className="min-h-11 flex-1 rounded-lg border border-emerald-700 px-2 py-1 text-xs font-bold text-emerald-900 disabled:opacity-45">Use 1</button></div></div>;
          })}
        </div>
        <p className="text-xs text-slate-600">Buying deducts coins immediately and adds inventory. Using consumes one item. Each type can be activated once per game.</p>
      </div>
    </div>
  );


  const handleLockQuestionAnswer = async (submittedValue: string, timedOut = false) => {
    if (questionLocked || questBusy) return;
    const currentQ = activeQuestions[currentQIndex];
    if (!currentQ || activeQuestionIdRef.current!==currentQ.id || submittedQuestionRef.current===currentQ.id) return;
    submittedQuestionRef.current=currentQ.id;
    const expired = timedOut || (isPreviewMode && staffDeadline.current > 0 && Date.now() >= staffDeadline.current);
    let isCorrect = !expired && isQuizAnswerCorrect(currentQ, submittedValue);
    if (serverSessionId) {
      setQuestBusy(true);
      try {
        const grade=await questGame<QuestGradeResponse>('submit',{sessionId:serverSessionId,answer:expired?'':submittedValue});
        isCorrect=grade.correct;
        setGradingExplanation(grade.explanation ?? '');
        if (grade.balance!==null) setQuestBalance(grade.balance);
      } catch (error) {
        submittedQuestionRef.current=null;
        setQuestMessage(error instanceof Error ? error.message : 'Answer could not be saved. Retry.');
        setQuestBusy(false);
        return;
      }
      setQuestBusy(false);
    }
    if (isCorrect) {
      playQuizAnswer(true);
    } else if (expired) {
      soundFX.playTimeExpired();
    } else {
      playQuizAnswer(false);
    }

    setQuestionLocked(true);
    const newEntry: QuestionAnswerLog = {
      question: currentQ,
      studentAnswer: expired ? '(Time Expired)' : submittedValue.trim() || '(Blank)',
      isCorrect,
      timedOut: expired,
      timeRemaining: expired ? 0 : timeLeft,
    };

    setAnswerLogs((prev) => [...prev, newEntry]);
  };

  const handleNextOrFinishQuestion = async () => {
    soundFX.playClick();
    if (questBusy) return;
    if (currentQIndex + 1 < activeQuestions.length) {
      const nextIdx = currentQIndex + 1;
      if (serverSessionId) {
        setQuestBusy(true);
        try {
          const response=await questGame<QuestQuestionResponse>('current',{sessionId:serverSessionId});
          if (response.index!==nextIdx) throw new Error('Game session is out of sync.');
          setActiveQuestions(prev=>prev.map((question,index)=>index===nextIdx?response.question:question));
          activeQuestionIdRef.current=response.question.id;
          setTimeLeft(response.question.timeLimitSeconds||60);
          setPurchasedClue('');setRemovedChoices([]);setQuestMessage('');setFreezeUntilMs(0);
        } catch(error) {setQuestMessage(error instanceof Error?error.message:'Next question could not load.');setQuestBusy(false);return;}
        setQuestBusy(false);
      }
      if (!serverSessionId) activeQuestionIdRef.current=activeQuestions[nextIdx].id;
      setCurrentQIndex(nextIdx);
      if (!serverSessionId) {
        const seconds = activeQuestions[nextIdx].timeLimitSeconds || 60;
        staffDeadline.current = Date.now() + seconds * 1000;
        setTimeLeft(seconds);
      }
      setTypedInput('');
      setSelectedOption('');
      setMasterClue('');
      setGradingExplanation('');
      setQuestionLocked(false);
    } else {
      if (completedSessionRef.current || !activeQuestions.length || answerLogs.length !== activeQuestions.length) return;
      completedSessionRef.current=true;
      activeQuestionIdRef.current=null;
      let total = activeQuestions.length;
      let score = answerLogs.filter((answer) => answer.isCorrect).length;
      let result: QuizCompletionReward = {
        totalPointsAwarded: 0, newlyUnlockedBadges: [], bridgeNewlyRestored: false,
      };
      if (!isPreviewMode) {
        setQuestBusy(true);
        try {
          if (!serverSessionId) throw new Error('This quiz session is unavailable. Reopen the quiz to try again.');
          const finish = await questGame<{ score: number; total: number; balance: number }>(
            'finish', { sessionId: serverSessionId },
          );
          score = finish.score;
          total = finish.total;
          setQuestBalance(finish.balance);
          result = await onSubmitQuizResult(serverSessionId);
        } catch (error) {
          completedSessionRef.current = false;
          setQuestMessage(error instanceof Error ? error.message : 'Results could not be saved.');
          return;
        } finally {
          setQuestBusy(false);
        }
      }
      const percentage = Math.round((score / total) * 100);
      const passed = percentage >= module.requiredPassingScore;


      setFinalOutcome({
        score,
        total,
        percentage,
        passed,
        pointsAwarded: result.totalPointsAwarded,
        newlyUnlockedBadges: result.newlyUnlockedBadges,
        bridgeNewlyRestored: result.bridgeNewlyRestored,
      });
      setStage('QUIZ_RESULTS');
    }
  };

  const getGameTypeLabel = (type: QuizGameType): { name: string; subtitle: string } => {
    switch (type) {
      case 'typeHunter':
        return {
          name: 'Type Hunter',
          subtitle: 'Spelling & Vocabulary Rapid Typing',
        };
      case 'pictureHunt':
        return {
          name: 'Picture Hunt',
          subtitle: 'Visual Context & Concept Matching',
        };
      case 'missingPiece':
        return {
          name: 'Missing Piece',
          subtitle: 'Sentence Construction & Grammar Fill-in',
        };
      case 'analogyMaster':
        return {
          name: 'Master Quiz',
          subtitle: 'Source-Based Concept and Evidence Completion',
        };
      case 'crosswordGame':
        return {
          name: 'Crossword Game',
          subtitle: 'Source-Based Crossword Clues Across & Down',
        };
      default:
        return {
          name: 'Quiz Quest',
          subtitle: 'Interactive English Knowledge Challenge',
        };
    }
  };

  const countdown = pendingQuizMode !== null && (
    <QuizStartCountdown quarter={module.quarter} gameName={pendingQuizMode === 'all' ? 'Full Quest Mix' : getGameTypeLabel(pendingQuizMode).name}
      onCancel={() => setPendingQuizMode(null)}
      onStart={async () => {
        try {
          await startQuizSession(pendingQuizMode);
        } finally {
          setPendingQuizMode(null);
        }
      }} />
  );

  if (quizAccessError?.moduleId === module.id && onReturnToDashboard && onSignInAgain) {
    const { status, message } = quizAccessError.error;
    return <QuizAccessNotice status={status} message={message}
      onBack={onReturnToDashboard} onSignIn={onSignInAgain} />;
  }

  if (stage === 'LESSON') {
    const { lessonContent } = module;

    const vocabList = lessonContent.vocabularyGlossary || [];
    const mistakesList = lessonContent.commonMistakesAndTips || [];
    const checklistItems = lessonContent.studyChecklist || [];
    const checkedCount = checklistItems.filter((_, idx) => Boolean(checkedObjectives[idx])).length;
    const allChecked = checkedCount === checklistItems.length;

    return (
      <div className="lq-view">
        {/* Faculty / Admin Preview Bar */}
        {isPreviewMode && (
          <div className="bg-gradient-to-r from-[#0A192F] via-[#0F3460] to-[#1E3E62] text-white p-4 rounded-2xl border border-sky-500/30 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 font-bold shadow">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                    Play as student
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-sky-200 border border-white/20">
                    Grade {module.gradeLevel} · {sourceModuleLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-200">
                  Previewing interactive lesson for <strong>{module.title}</strong> ({module.lessonContent.melcCompetency})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  onBackToMap();
                }}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition cursor-pointer flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Island Map</span>
              </button>
              {onReturnToDashboard && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    onReturnToDashboard();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition cursor-pointer"
                >
                  <span>{previewRole === 'teacher' ? 'Classroom Dashboard' : 'Admin Console'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Shared lesson header: navigation first, then title and essential details. */}
        <header className="bg-white border-2 border-[#231F20] linocut-card rounded-xl overflow-hidden">
          <InabelStrip
            variant="royal"
            label={`${currentIslandName} • English lesson`}
            rightText={`Grade ${module.gradeLevel} • Quarter ${module.quarter}`}
          />
          <nav aria-label="Lesson navigation" className="flex flex-wrap items-center gap-2 border-b border-sky-100 bg-sky-50/50 px-4 py-3 sm:px-6">
            <button type="button" onClick={() => { soundFX.playClick(); onBackToMap(); }}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-sky-200 bg-white px-3 py-2 text-sm font-semibold text-sky-900 transition-colors hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600">
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Island Quests</span>
            </button>
            <button type="button" onClick={handleGoToStudentDashboard}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-sky-100 hover:text-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600">
              <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Home</span>
            </button>
          </nav>
          <div className="min-w-0 px-4 py-5 sm:px-6 sm:py-6">
            <h1 className="break-words font-display text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
              {module.title}
            </h1>
            <ul aria-label="Lesson details" className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
              <li className="font-semibold text-sky-900">{sourceModuleLabel}</li>
              <li className="capitalize">{module.topicType.replace(/-/g, ' ')}</li>
              <li className="rounded-md bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-900">Quiz passing score: {module.requiredPassingScore}%</li>
            </ul>
          </div>
        </header>

        {module.pdfLesson ? <SourceLessonSections key={module.id} module={module} content={sourceContent.data} error={sourceContent.error} retry={sourceContent.retry} dataSaver={dataSaver} staffPreview={isPreviewMode}/> : <p role="status">Lesson content is currently unavailable for this module.</p>}

        {lessonOnly ? <p className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950">Quiz previews are available for your assigned grades.</p> :
        <section className="mt-6 bg-white border-2 border-[#231F20] linocut-card rounded-xl p-6 sm:p-8" aria-labelledby="lesson-finish-title">
          <h2 id="lesson-finish-title" className="text-xl font-display font-bold text-slate-900">{lessonCompleted ? 'Lesson completed' : 'Finished reviewing this lesson?'}</h2>
          <p className="mt-2 text-slate-600">{lessonCompleted ? 'You can review the discussion whenever you need it, or continue to the quiz.' : 'Mark this lesson as complete when you have finished reading the discussion and reviewing its examples. Then you can start the quiz.'}</p>
          {completionError && <p role="alert" className="mt-3 text-red-700">{completionError}</p>}
          <button ref={completionButton} data-guide-target="quiz" type="button" disabled={completionBusy || (!isPreviewMode && (!sourceContent.data || !!sourceContent.error))} onClick={completeLesson} className="mt-4 min-h-11 px-5 py-3 bg-sky-700 hover:bg-sky-800 text-white rounded-xl font-bold disabled:opacity-50">
            {completionBusy ? 'Saving lesson…' : isPreviewMode ? 'Play as student' : lessonCompleted ? 'Continue to quiz' : 'Mark lesson as complete'}
          </button>
          <dialog ref={completionDialog} onCancel={closeCompletion} onClose={closeCompletion} aria-labelledby="lesson-complete-title" className="m-auto w-[min(92vw,30rem)] rounded-2xl border-2 border-sky-900 p-6 text-slate-900 bg-white backdrop:bg-slate-950/60">
            <h2 id="lesson-complete-title" className="font-display text-2xl font-bold">{isPreviewMode ? 'Quiz preview' : 'Lesson completed!'}</h2>
            <p className="mt-3">{isPreviewMode ? 'Open the student-style quiz setup.' : 'Ready to practise? Start the quiz, or return to the discussion for another look.'}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button autoFocus type="button" onClick={() => { setCompletionOpen(false); setStage('QUIZ_SETUP'); }} className="min-h-11 rounded-xl bg-sky-700 px-5 py-3 font-bold text-white">{isPreviewMode ? 'Play as student' : 'Start quiz'}</button>
              <button type="button" onClick={closeCompletion} className="min-h-11 rounded-xl border border-sky-300 px-5 py-3 font-semibold text-sky-900">Review lesson</button>
            </div>
          </dialog>
        </section>}

      </div>
    );
  }

  if (stage === 'QUIZ_SETUP') {
    const canStart = connectedCrosswordSelected ? (isPreviewMode ? hasConnectedGrid : useServerGame) : useServerGame || isPreviewMode;
    const difficultyConfigs: Array<{
      id: DifficultyLevel;
      label: string;
      timePerQ: number;
      pointsPerQ: number;
      complexityDesc: string;
    }> = [
      {
        id: 'easy',
        label: 'Easy',
        timePerQ: 60,
        pointsPerQ: 100,
        complexityDesc: 'Recognition with word choices and source-supported letter grids.',
      },
      {
        id: 'moderate',
        label: 'Medium',
        timePerQ: 60,
        pointsPerQ: 150,
        complexityDesc: 'Reduced scaffolding: more alternatives and independent word recall.',
      },
      {
        id: 'hard',
        label: 'Hard',
        timePerQ: 90,
        pointsPerQ: 200,
        complexityDesc: 'Rebuild two gaps or recall terms without given letters.',
      },
    ];

    const formatConfigs: Array<{
      id: QuizGameType | 'all';
      title: string;
      desc: string;
      countLabel: string;
      icon: React.ReactNode;
    }> = [
      {
        id: 'all',
        title: 'Full Quest Mix',
        countLabel: '10 questions',
        desc: 'Repair island signs across ten stops, with two challenges from each mode.',
        icon: <Sparkles className="w-4 h-4 text-sky-600" />,
      },
      {
        id: 'analogyMaster',
        title: 'Master Quiz',
        countLabel: `${roundCount('analogyMaster')} questions`,
        desc: 'Choose the best explanation or apply the lesson skill to an example.',
        icon: <Scale className="w-4 h-4 text-rose-600" />,
      },
      {
        id: 'missingPiece',
        title: 'Missing Piece',
        countLabel: `${roundCount('missingPiece')} questions`,
        desc: 'Complete meaningful gaps using the lesson rule.',
        icon: <Puzzle className="w-4 h-4 text-purple-600" />,
      },
      {
        id: 'pictureHunt',
        title: 'Picture & Concept Hunt',
        countLabel: `${roundCount('pictureHunt')} questions`,
        desc: 'Interpret a visual or choose the concept that matches the clue.',
        icon: <ImageIcon className="w-4 h-4 text-amber-600" />,
      },
      {
        id: 'crosswordGame',
        title: 'Crossword',
        countLabel: `${roundCount('crosswordGame')} clues`,
        desc: 'Solve five Across and Down clues on a shared grid.',
        icon: <Grid3X3 className="w-4 h-4 text-indigo-600" />,
      },
      {
        id: 'typeHunter',
        title: 'Word Hunter',
        countLabel: `${roundCount('typeHunter')} questions`,
        desc: 'Type the term or short phrase that fits the clue.',
        icon: <Keyboard className="w-4 h-4 text-emerald-600" />,
      },
    ];

    const selectedDifficulty = difficultyConfigs.find(config => config.id === difficulty) ?? difficultyConfigs[0];
    const selectedFormat = formatConfigs.find(config => config.id === gameModeFilter) ?? formatConfigs[0];

    return (
      <div className="lq-view max-w-5xl">
        {countdown}
        {useServerGame&&<div className="flex justify-end gap-2 text-sm font-semibold text-sky-900"><span className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2">Quest Coins: {questBalance}</span><button type="button" onClick={()=>setShowPowerShop(true)} className="rounded-lg border border-sky-300 px-3 py-2 hover:bg-sky-50">Quest Market</button></div>}
        {questShopPanel}
        {/* Faculty / Admin Preview Bar */}
        {isPreviewMode && (
          <div className="bg-gradient-to-r from-[#0A192F] via-[#0F3460] to-[#1E3E62] text-white p-4 rounded-2xl border border-sky-500/30 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 font-bold shadow">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                    Play as student
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-sky-200 border border-white/20">
                    Grade {module.gradeLevel} · {sourceModuleLabel} Quizzes
                  </span>
                </div>
                <p className="text-xs text-slate-200">
                  Use the published student questions and timers. Practice does not save progress or award points, coins, or badges.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  onBackToMap();
                }}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition cursor-pointer flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Island Map</span>
              </button>
              {onReturnToDashboard && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    onReturnToDashboard();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition cursor-pointer"
                >
                  <span>{previewRole === 'teacher' ? 'Classroom Dashboard' : 'Admin Console'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        <div className="lq-quiz-setup overflow-hidden rounded-2xl border-2 border-[#153850] bg-white linocut-card">
          <InabelStrip variant="royal" label={`Quiz Challenge Setup • ${currentIslandName}`}
            rightText={`Passing Mark: ${module.requiredPassingScore}%`} />
          <div className="lq-quiz-setup-hero">
            <div className="lq-quiz-setup-title min-w-0">
              <p className="text-xs font-semibold text-sky-200">{sourceModuleLabel} · {currentIslandName}</p>
              <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">{module.title}</h1>
            </div>
            <div className="lq-quiz-setup-nav flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setStage('LESSON');
                }}
                className="px-3.5 py-2 text-xs font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                title="Go back to the module lesson and study notes"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-600" />
                <span>Back to Module</span>
              </button>
              <button
                type="button"
                onClick={handleGoToStudentDashboard}
                className="px-3.5 py-2 text-xs font-bold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                title="Go to Home"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-indigo-600" />
                <span>Home</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  onBackToMap();
                }}
                className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                title="Return to Island Quests map"
              >
                <Compass className="w-3.5 h-3.5 text-slate-500" />
                <span>Island Map</span>
              </button>
            </div>
          </div>
          <div className="min-w-0 space-y-6 p-4 [overflow-wrap:anywhere] sm:p-6">
          <section>
            <h2 id="quiz-setup-difficulty" data-guide-target="quiz" className="lq-quiz-setup-heading">
              Choose your difficulty
            </h2>
            <div role="group" aria-labelledby="quiz-setup-difficulty" className="lq-quiz-setup-difficulty">
              <QuizDifficultyScene quarter={module.quarter} difficulty={selectedDifficulty.id}/>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {difficultyConfigs.map((cfg) => {
                const isSelected = difficulty === cfg.id;
                return (
                  <button
                    key={cfg.id}
                    type="button"
                    onClick={() => {
                      soundFX.playClick();
                      setDifficulty(cfg.id);
                    }}
                    aria-pressed={isSelected}
                    data-level={cfg.id}
                    className="lq-quiz-setup-choice lq-quiz-setup-level"
                  >
                    <div>
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="lq-quiz-setup-difficulty-mark" aria-hidden="true">{cfg.id === 'easy' ? '●' : cfg.id === 'moderate' ? '▲' : '◆'}</span>
                        <span className="min-w-0 flex-1 text-base font-bold text-slate-900">{cfg.label}</span>
                        {isSelected && <Check size={17} className="lq-quiz-setup-picked" aria-hidden="true"/>}
                      </div>
                      <p className="mt-1.5 hidden text-xs leading-relaxed text-slate-600 sm:block">
                        {connectedCrosswordSelected ? 'Solve a shared grid of Across and Down clues.' : cfg.complexityDesc}
                      </p>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 text-slate-700"><Clock size={13} aria-hidden="true"/>
                        {connectedCrosswordSelected ? `${CROSSWORD_TIME_LIMITS[cfg.id]/60} min / grid` : `${cfg.timePerQ}s / question`}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {connectedCrosswordSelected ? '5 clues / grid' : `+${cfg.pointsPerQ} pts/item`}
                      </span>
                    </div>
                  </button>
                );
              })}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-700 sm:hidden">
                <strong>{selectedDifficulty.label}</strong>{' · '}
                {connectedCrosswordSelected ? 'Solve a shared grid of Across and Down clues.' : selectedDifficulty.complexityDesc}
              </p>
            </div>
          </section>

          <section>
            <h2 id="quiz-setup-mode" className="lq-quiz-setup-heading">Choose your game mode</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-labelledby="quiz-setup-mode">
              {formatConfigs.map((fmt) => {
                const isSelected = gameModeFilter === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => {
                      soundFX.playClick();
                      setGameModeFilter(fmt.id);
                    }}
                    aria-pressed={isSelected}
                    data-mode={fmt.id}
                    className="lq-quiz-setup-choice"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="lq-quiz-setup-mode-icon" aria-hidden="true">{fmt.icon}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold text-slate-900">{fmt.title}</span>
                        <span className="block text-xs text-slate-600">{fmt.countLabel}</span>
                      </span>
                      {isSelected && <Check size={17} className="lq-quiz-setup-picked" aria-hidden="true"/>}
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {fmt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {(!canStart || sourceReviewMessage) && <p role="status">{sourceReviewMessage || 'This quiz mode is currently unavailable.'}</p>}
          <div className="lq-quiz-setup-launch">
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-bold" role="status" aria-atomic="true">
                <span key={`${difficulty}-${gameModeFilter}`} className="lq-quiz-setup-summary">
                  {selectedFormat.title} · {selectedDifficulty.label} · {selectedFormat.countLabel}
                </span>
              </p>
              <p className="text-xs leading-relaxed text-sky-100">
              {connectedCrosswordSelected
                ? `Score at least ${Math.ceil(module.requiredPassingScore * 5 / 100)} out of 5 to pass the timed grid.`
                : <>Score at least <span className="font-mono font-bold text-white">{module.requiredPassingScore}%</span> to restore the bridge for {sourceModuleLabel} and unlock the next destination!</>}
              </p>
            </div>
            <button
              type="button"
              onClick={() => prepareQuizSession()}
              disabled={!canStart||questBusy}
              className="lq-quiz-setup-start"
            >
              <span>{questBusy ? 'Starting quiz…' : !isPreviewMode && gameModeFilter === 'crosswordGame' ? 'Launch scored crossword' : 'Launch quest'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          </div>
        </div>

      </div>
    );
  }

  if (stage === 'CONNECTED_CROSSWORD') {
    return <ConnectedCrossword questions={crosswordBank} title={module.title} difficulty={difficulty} quarter={module.quarter}
      passPercentage={module.requiredPassingScore} hideReviewAnswers={isPreviewMode} onExit={() => setStage('QUIZ_SETUP')}
      scoredGame={isPreviewMode ? undefined : {
        start: () => connectedCrosswordGame<{ board: CrosswordBoard; sessionId: string; secondsRemaining: number }>({
          action: 'start', moduleId: module.id, difficulty,
        }),
        submit: async (sessionId, answers) => {
          const { score, total, balance } = await connectedCrosswordGame<{ score: number; total: number; balance: number }>({
            action: 'submit', sessionId, answers,
          });
          const reward = await onSubmitQuizResult(sessionId);
          const percentage = Math.round(100 * score / total);
          const passed = percentage >= module.requiredPassingScore;
          setQuestBalance(balance);
          setAnswerLogs([]);
          setFinalOutcome({
            score, total, percentage, passed,
            pointsAwarded: reward.totalPointsAwarded,
            newlyUnlockedBadges: reward.newlyUnlockedBadges,
            bridgeNewlyRestored: reward.bridgeNewlyRestored,
          });
          setStage('QUIZ_RESULTS');
        },
      }} />;
  }

  if (stage === 'PLAYING_QUIZ') {
    if (!activeQuestions.length) return <p role="status">Question bank unavailable. Please return to setup and retry.</p>;
    const storedQuestion = activeQuestions[currentQIndex];
    if (!storedQuestion) return null;
    const roundQuestion = withReviewedQuizCopy(storedQuestion);
    const currentQ = isPreviewMode ? maskQuizQuestionForPlay(roundQuestion) : roundQuestion;

    const feedbackExplanation = reviewedQuizText(currentQ.id, gradingExplanation || roundQuestion.explanation || '');
    const gameInfo = getGameTypeLabel(currentQ.type);
    const reasoningChoices = currentQ.type === 'analogyMaster' ? masterEvidenceChoices(currentQ) : [];
    const reasoningFeedback = questionLocked && !answerLogs.at(-1)?.timedOut
      ? masterEvidenceFeedback(reasoningChoices, masterClue, roundQuestion, feedbackExplanation)
      : undefined;
    const latestLog = questionLocked ? answerLogs[answerLogs.length - 1] : null;
    const outcome = latestLog ? latestLog.timedOut ? 'timeout' : latestLog.isCorrect ? 'correct' : 'incorrect' : undefined;
    const selectedOutcome = (option: string) =>
      outcome && outcome !== 'timeout' && latestLog?.studentAnswer === option.trim() ? outcome : undefined;
    const timerPercent = Math.max(0, Math.round((timeLeft / currentQ.timeLimitSeconds) * 100));

    return (
      <div className="lq-view max-w-5xl">
        {questShopPanel}
        {useServerGame&&<div className="flex flex-wrap items-center justify-end gap-2 text-xs font-bold text-sky-900"><span className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2">Quest Coins: {questBalance}</span><button type="button" onClick={()=>setShowPowerShop(true)} className="rounded-lg border border-sky-300 px-3 py-2 hover:bg-sky-50">Quest Market</button></div>}
        {usedPowerUps.length > 0 && <div role="status" className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-950">
          {usedPowerUps.slice(-1).map(kind => <React.Fragment key={kind}>
            <span className="inline-flex motion-safe:animate-[lq-power-up_450ms_ease-out]"><PowerUpIcon kind={kind} size="small"/></span>
            <span><strong>{QUEST_MARKET_ITEMS.find(item => item.kind === kind)?.label}</strong> activated</span>
          </React.Fragment>)}
        </div>}
        {questMessage&&<div role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">{questMessage}{questMessage==='Insufficient Quest Coins'&&<button type="button" onClick={()=>setShowPowerShop(true)} className="ml-2 underline">Open shop</button>}</div>}
        {/* Faculty / Admin Preview Bar */}
        {isPreviewMode && (
          <div className="bg-gradient-to-r from-[#0A192F] via-[#0F3460] to-[#1E3E62] text-white p-4 rounded-2xl border border-sky-500/30 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 font-bold shadow">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                    Play as student
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-sky-200 border border-white/20">
                    Simulating Quiz · Question {currentQIndex + 1}/{activeQuestions.length}
                  </span>
                </div>
                <p className="text-xs text-slate-200">
                  Testing Grade {module.gradeLevel} {sourceModuleLabel}: {module.title}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setStage('QUIZ_SETUP');
                }}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition cursor-pointer flex items-center gap-1.5"
              >
                <span>Exit Simulation</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  onBackToMap();
                }}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition cursor-pointer flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Island Map</span>
              </button>
            </div>
          </div>
        )}

        {/* Student Active Quiz Navigation & Exit Bar */}
        {!isPreviewMode && (
          <div className="bg-slate-900 text-white p-3.5 sm:p-4 rounded-2xl border border-slate-800 shadow-md flex flex-wrap items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white flex items-center justify-center shrink-0 font-bold shadow">
                <Compass className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-sky-300">
                    Active Quiz Challenge
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-sky-200 border border-white/20">
                    Question {currentQIndex + 1} of {activeQuestions.length}
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Grade {module.gradeLevel} {sourceModuleLabel}: <span className="font-semibold text-white">{module.title}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setShowExitModal(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 hover:text-white text-xs font-bold border border-sky-500/30 transition cursor-pointer flex items-center gap-1.5"
                title="Exit quiz and return to Module lesson"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                <span>Back to Module</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setShowExitModal(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200 hover:text-white text-xs font-bold border border-indigo-500/30 transition cursor-pointer flex items-center gap-1.5"
                title="Exit quiz and return to Home"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-indigo-400" />
                <span>Home</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setShowExitModal(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 hover:text-white text-xs font-bold border border-rose-500/30 transition cursor-pointer flex items-center gap-1.5"
                title="Exit quiz session"
              >
                <LogOut className="w-3.5 h-3.5 text-rose-300" />
                <span>Exit Quiz</span>
              </button>
            </div>
          </div>
        )}

        {gameModeFilter === 'all' && <QuestRoute stops={answerLogs.map(log => ({ mode: log.question.type, correct: log.isCorrect }))} total={activeQuestions.length} current={currentQ.type} />}

        <div className="bg-white border-2 border-[#231F20] linocut-card rounded-xl overflow-hidden">
          <InabelStrip
            variant="amber"
            label={`Active Quiz • ${gameInfo.name}`}
            rightText={`Q${currentQIndex + 1}/${activeQuestions.length} • ${difficulty.toUpperCase()}`}
          />
          <div className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500">
                {sourceModuleLabel}: {module.title} ·{' '}
                <span className="uppercase font-mono font-semibold text-slate-800">
                  {difficulty} MODE
                </span>
              </div>
              <div className="text-base font-bold text-slate-900 mt-0.5 flex items-center gap-2">
                <span>{gameInfo.name}</span>
                <span className="text-xs font-normal text-slate-500">
                  — {gameInfo.subtitle}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-4">
              <div className="text-right">
                <div className="text-xs text-slate-500">Question</div>
                <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                  {currentQIndex + 1} / {activeQuestions.length}
                </div>
              </div>

              <div
                data-quiz-outcome={outcome === 'timeout' ? outcome : undefined}
                className={`lq-quiz-timer px-3.5 py-2 rounded-lg border flex items-center gap-2 font-mono tabular-nums ${
                  timeLeft <= 7
                    ? 'bg-red-50 border-red-300 text-red-700'
                    : timeLeft <= 15
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span className="text-sm font-bold">{timeLeft}s</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setShowExitModal(true);
                }}
                className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-700 border border-slate-200 hover:border-red-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                title="Exit Quiz and return to Module or Dashboard"
              >
                <LogOut className="w-3.5 h-3.5 text-slate-500 hover:text-red-600" />
                <span className="hidden sm:inline">Exit</span>
              </button>
            </div>
          </div>

          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-4">
            <div
              className={`h-full transition-all duration-300 ${
                timeLeft <= 7
                  ? 'bg-red-500'
                  : timeLeft <= 15
                  ? 'bg-amber-500'
                  : 'bg-sky-600'
              }`}
              style={{ width: `${timerPercent}%` }}
            />
          </div>
          </div>
        </div>

        <div className="bg-white border-2 border-[#231F20] linocut-card rounded-xl overflow-hidden space-y-6">
          <InabelStrip
            variant="royal"
            label={`Challenge ${currentQIndex + 1} • ${gameInfo.name}`}
          />
          <div className="min-w-0 px-4 pb-4 sm:px-6 sm:pb-6 space-y-6 [overflow-wrap:anywhere]">
          <div className="space-y-2">
            <div className="text-xs font-mono font-semibold text-sky-700">
              CHALLENGE {currentQIndex + 1} · {gameInfo.name.toUpperCase()}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
              {currentQ.type === 'missingPiece' ? currentQ.prompt.replace(/; separate your answers with [“"] \/ [”"]\./i, '.') : currentQ.prompt}
            </h2>
            {serverSessionId&&!questionLocked&&<button type="button" disabled={questBusy||usedPowerUps.includes('smart_hint')} onClick={()=>questInventory.smart_hint?activatePowerUp('smart_hint'):setShowPowerShop(true)} className="group inline-flex min-h-11 items-center gap-2 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-900 hover:bg-sky-100 disabled:opacity-50"><PowerUpIcon kind="smart_hint" size="small"/>{questInventory.smart_hint ? 'Use Smart Hint · 1 item' : 'Smart Hint · 30 Quest Coins'}</button>}
            {purchasedClue&&<p role="status" className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-950">{reviewedQuizText(currentQ.id, purchasedClue)}</p>}
          </div>

          {currentQ.sourceGraphic && currentQ.type !== 'pictureHunt' && currentQ.type !== 'analogyMaster' && <SourceGraphic block={currentQ.sourceGraphic}/> }
          {currentQ.type === 'typeHunter' && (
            <div className="space-y-5">
              {currentQ.contextSentence && (
                <div className="rounded-xl border-2 border-teal-200 bg-teal-50 p-4 text-sm font-medium leading-relaxed text-slate-800 sm:text-base">
                  <PilotQuizSceneCue moduleId={module.id} />
                  “{currentQ.contextSentence}”
                </div>
              )}

              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span>{(currentQ.answer.match(/[•\p{L}\p{N}]/gu) ?? []).length} letters or digits</span>
                </div>

                <WordHunterSlots pattern={currentQ.answer} response={typedInput}/>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!questionLocked && typedInput.trim()) {
                      handleLockQuestionAnswer(typedInput);
                    }
                  }}
                  className="flex flex-col sm:flex-row gap-3"
                >
                  <input
                    type="text"
                    disabled={questionLocked}
                    autoComplete="off"
                    spellCheck={false}
                    value={typedInput}
                    onChange={(e) => setTypedInput(e.target.value)}
                    aria-label="Enter the clue answer"
                    placeholder="Type the word or phrase"
                    className="flex-1 px-4 py-3 text-base font-mono rounded-xl border border-slate-300 focus:border-sky-600 focus:outline-none disabled:bg-slate-100"
                  />
                  {!questionLocked && (
                    <button
                      type="submit"
                      disabled={!typedInput.trim()}
                      className="px-6 py-3 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Submit Word
                    </button>
                  )}
                </form>
              </div>
            </div>
          )}

          {currentQ.type === 'missingPiece' && <MissingPieceTiles key={currentQ.id} question={currentQ}
            locked={questionLocked || questBusy} selection={selectedOption} removed={removedChoices}
            splitPairs outcome={outcome}
            onSelect={setSelectedOption} onSubmit={handleLockQuestionAnswer} />}

          {currentQ.type === 'pictureHunt' && currentQ.pictureOptions && (
            <PictureHuntBoard key={currentQ.id} question={isPreviewMode && questionLocked ? roundQuestion : currentQ}
              showAnswer={isPreviewMode && outcome !== 'timeout'}
              selectedId={latestLog?.timedOut && questionLocked ? '' : selectedOption} removedIds={removedChoices} locked={questionLocked} busy={questBusy}
              outcome={outcome}
              onSelect={setSelectedOption} onSubmit={handleLockQuestionAnswer}/>
          )}

          {currentQ.type === 'analogyMaster' && (
            <div className="grid items-start gap-4 lg:grid-cols-2">
              <section className="min-w-0 overflow-hidden rounded-2xl border border-teal-300 bg-teal-50" aria-label="Question evidence">
                <h3 className="bg-[#0e324c] px-4 py-3 font-bold text-white">Study the evidence</h3>
                <div className="space-y-3 p-4">
                {currentQ.sourceGraphic && <SourceGraphic block={currentQ.sourceGraphic}/>}
                {currentQ.analogyPair ? (<div className="p-5 rounded-xl bg-slate-900 text-white space-y-3">
                <div className="text-xs font-mono text-sky-300">
                  Relationship Clue: {currentQ.analogyPair.relationshipType}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-7 items-center gap-2 text-center">
                  <div className="md:col-span-3 p-3 rounded-lg bg-slate-800 border border-slate-700">
                    <span className="font-bold text-amber-300">
                      {currentQ.analogyPair.firstA}
                    </span>
                    <span className="text-xs text-slate-400 mx-2">is to</span>
                    <span className="font-bold text-white">
                      {currentQ.analogyPair.firstB}
                    </span>
                  </div>
                  <div className="md:col-span-1 font-mono text-xs text-sky-400 font-bold">
                    AS
                  </div>
                  <div className="md:col-span-3 p-3 rounded-lg bg-slate-800 border border-sky-500/50">
                    <span className="font-bold text-amber-300">
                      {currentQ.analogyPair.secondC}
                    </span>
                    <span className="text-xs text-slate-400 mx-2">is to</span>
                    <span className="font-mono font-bold text-sky-300 underline">
                      {selectedOption || '______'}
                    </span>
                  </div>
                </div>
              </div>) : (currentQ.contextSentence || !currentQ.sourceGraphic) && <p className="text-sm leading-relaxed text-slate-900">{currentQ.contextSentence || currentQ.prompt}</p>}
                </div>
              </section>

              {currentQ.options && (
                <fieldset className="min-w-0 space-y-3" disabled={questionLocked || questBusy}>
                  <legend className="text-sm font-bold text-slate-950">Choose a conclusion</legend>
                  <div className="grid gap-3">
                  {currentQ.options.map((opt) => {
                    if (removedChoices.includes(opt)) return null;
                    const hit = selectedOutcome(opt);
                    const isRight = hit === 'correct';
                    return (
                      <button
                        key={opt}
                        type="button"
                        aria-pressed={selectedOption === opt}
                        onClick={() => setSelectedOption(opt)}
                        data-quiz-outcome={hit}
                        className={`lq-quiz-choice lq-mission-answer p-3.5 rounded-xl border-2 text-left text-sm font-semibold transition-all flex items-center justify-between cursor-pointer ${
                          questionLocked
                            ? isRight
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                              : hit === 'incorrect'
                              ? 'border-red-500 bg-red-50 text-red-950'
                              : 'border-slate-200 text-slate-500'
                            : selectedOption === opt
                              ? 'border-sky-700 bg-sky-100 text-sky-950'
                              : 'border-slate-200 hover:border-sky-500 bg-white text-slate-900'
                        }`}
                      >
                        <span>{reviewedQuizText(currentQ.id, opt)}</span>
                        {!questionLocked && selectedOption === opt && <Check size={16} className="shrink-0 text-sky-800" aria-hidden="true"/>}
                        {hit === 'incorrect' && <XCircle className="size-4 shrink-0" aria-hidden="true" />}
                        {questionLocked && isRight && (
                          <span className="text-xs font-mono font-bold text-emerald-700">
                            ✓ CORRECT
                          </span>
                        )}
                      </button>
                    );
                  })}
                  </div>
                  <MasterQuizEvidence choices={reasoningChoices} selected={masterClue}
                    onSelect={setMasterClue} locked={questionLocked || questBusy}/>
                  {!questionLocked && <button type="button" disabled={!currentQ.options.includes(selectedOption) || removedChoices.includes(selectedOption) || (reasoningChoices.length > 0 && !masterClue)}
                    onClick={() => handleLockQuestionAnswer(selectedOption)}
                    className="min-h-11 rounded-xl bg-sky-800 px-4 text-sm font-bold text-white hover:bg-sky-900 disabled:opacity-50">
                    Submit answer
                  </button>}
                </fieldset>
              )}
            </div>
          )}

          {currentQ.type === 'crosswordGame' && (
            <div className="space-y-5">
              {/* Crossword Clue Header Card */}
              <div className="space-y-4 rounded-2xl border-2 border-sky-200 bg-sky-50 p-4 text-[#142b42] sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#0c2946] text-white font-mono text-xs font-bold border border-[#112b42] flex items-center gap-1.5">
                      <Grid3X3 className="w-3.5 h-3.5" />
                      {currentQ.crosswordClue
                        ? `${currentQ.crosswordClue.clueNumber} ${currentQ.crosswordClue.direction}`
                        : '1 ACROSS'}
                    </span>
                    <span className="text-xs text-slate-700">
                      Length: <strong className="text-sky-900 font-mono">{currentQ.answer.length} characters</strong>
                    </span>
                  </div>
                </div>

                {/* The Crossword Clue text */}
                <div className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed">
                  “{currentQ.crosswordClue?.cluePrompt || currentQ.contextSentence || currentQ.prompt}”
                </div>

                {/* Visual Crossword Grid Cells */}
                <div>
                  <div className="mb-2 text-sm font-bold text-sky-950">
                    Puzzle grid
                  </div>
                  <div className="flex items-center overflow-x-auto pb-1">
                    <CrosswordLetters key={currentQ.id} question={currentQ} value={typedInput} onChange={setTypedInput} onSubmit={()=>{if(!questionLocked&&typedInput.trim())handleLockQuestionAnswer(typedInput);}} locked={questionLocked}/>
                  </div>
                </div>
              </div>

              {/* Options Selection or Direct Typing */}
              {currentQ.options && currentQ.options.length > 0 ? (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <span>Select the matching crossword word:</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentQ.options.map((opt) => {
                      if (removedChoices.includes(opt)) return null;
                      const isSelected = selectedOption === opt || typedInput.toLowerCase() === opt.toLowerCase();
                      const hit = selectedOutcome(opt);
                      const isRight = hit === 'correct';
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={questionLocked||questBusy}
                          onClick={() => {
                            setSelectedOption(opt);
                            setTypedInput(opt);
                            handleLockQuestionAnswer(opt);
                          }}
                          data-quiz-outcome={hit}
                          className={`lq-quiz-choice p-3.5 rounded-xl border-2 text-left font-mono font-bold text-sm transition-all flex items-center justify-between cursor-pointer ${
                            questionLocked
                              ? isRight
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                                : hit === 'incorrect'
                                ? 'border-red-500 bg-red-50 text-red-950'
                                : 'border-slate-200 text-slate-400'
                              : isPreviewMode && isSelected
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                              : 'border-slate-200 hover:border-indigo-500 bg-white text-slate-900'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <Grid3X3 className="w-4 h-4 text-indigo-600 shrink-0" />
                            <span className="uppercase">{opt}</span>
                          </span>
                          {hit === 'incorrect' && <XCircle className="size-4 shrink-0" aria-hidden="true" />}
                          {questionLocked && isRight && (
                            <span className="text-xs font-mono font-bold text-emerald-700">
                              ✓ FITS CROSSWORD
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!questionLocked && typedInput.trim()) {
                      handleLockQuestionAnswer(typedInput);
                    }
                  }}
                  className="flex flex-col sm:flex-row gap-3"
                >
                  <input
                    type="text"
                    disabled={questionLocked}
                    autoFocus
                    value={typedInput}
                    onChange={(e) => setTypedInput(formatCrosswordResponse(currentQ.answer.replace(/[•?]/g,'A'),e.target.value))}
                    placeholder="Type the complete crossword word or phrase..."
                    className="flex-1 px-4 py-3 text-base font-mono rounded-xl border border-slate-300 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100 uppercase"
                  />
                  {!questionLocked && (
                    <button
                      type="submit"
                      disabled={!typedInput.trim()}
                      className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap cursor-pointer shadow-md"
                    >
                      Enter Crossword Word
                    </button>
                  )}
                </form>
              )}
            </div>
          )}

          <QuizAnswerFeedback
            outcome={outcome}
            previewExplanation={(currentQ.type === 'pictureHunt' || roundQuestion !== storedQuestion) && outcome && outcome !== 'timeout'
              ? feedbackExplanation || reasoningFeedback
              : reasoningFeedback}
            questionType={currentQ.type}
            isLastQuestion={currentQIndex + 1 === activeQuestions.length}
            onNext={handleNextOrFinishQuestion}
          />
          </div>
        </div>

        {/* Exit Quiz Confirmation Modal */}
        {showExitModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-scale-up">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <LogOut className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Exit Quiz Challenge?
                    </h3>
                    <p className="text-xs text-slate-500">
                      You are taking the {sourceModuleLabel} quiz ({currentQIndex + 1} of {activeQuestions.length}). Where would you like to go?
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowExitModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                  title="Close modal and resume quiz"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2.5">
                {/* Option 1: Back to Module Lesson */}
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setShowExitModal(false);
                    setStage('LESSON');
                  }}
                  className="w-full text-left p-3.5 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 hover:border-sky-300 transition cursor-pointer flex items-center gap-3.5 group"
                >
                  <div className="w-9 h-9 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-bold text-sky-950 flex items-center justify-between">
                      <span>Back to Module Lesson</span>
                      <ArrowRight className="w-4 h-4 text-sky-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Return to study notes, examples, vocabulary, and self-checks for {sourceModuleLabel}.
                    </p>
                  </div>
                </button>

                {/* Option 2: Go to Home */}
                <button
                  type="button"
                  onClick={handleGoToStudentDashboard}
                  className="w-full text-left p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 hover:border-indigo-300 transition cursor-pointer flex items-center gap-3.5 group"
                >
                  <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <LayoutDashboard className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-bold text-indigo-950 flex items-center justify-between">
                      <span>Go to Home</span>
                      <ArrowRight className="w-4 h-4 text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Exit this quiz session and return to your Home (next learning step and useful shortcuts).
                    </p>
                  </div>
                </button>

                {/* Option 3: Return to Island Map */}
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setShowExitModal(false);
                    onBackToMap();
                  }}
                  className="w-full text-left p-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 transition cursor-pointer flex items-center gap-3.5 group"
                >
                  <div className="w-9 h-9 rounded-lg bg-slate-700 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-bold text-slate-900 flex items-center justify-between">
                      <span>Return to Island Map</span>
                      <ArrowRight className="w-4 h-4 text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Explore the Davao Oriental archipelago map and choose another module quest.
                    </p>
                  </div>
                </button>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowExitModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Resume Quiz ({timeLeft}s remaining)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (stage === 'QUIZ_RESULTS' && finalOutcome) {
    const { score, total, passed, percentage, bridgeNewlyRestored } = finalOutcome;
    const finish = score === total ? 'perfect' : passed ? 'passed' : 'practice';
    const heading = finish === 'perfect' ? 'Perfect round!' : bridgeNewlyRestored ? 'Bridge restored!' : passed ? 'Quiz passed!' : 'Practice round complete';
    return (
      <div className="lq-view max-w-5xl">
        {countdown}
        {/* Faculty / Admin Preview Bar */}
        {isPreviewMode && (
          <div className="bg-gradient-to-r from-[#0A192F] via-[#0F3460] to-[#1E3E62] text-white p-4 rounded-2xl border border-sky-500/30 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 font-bold shadow">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                    Play as student
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-sky-200 border border-white/20">
                    Quiz Simulation Outcome
                  </span>
                </div>
                <p className="text-xs text-slate-200">
                  Evaluated: <strong>{module.title}</strong> · Score: {finalOutcome.score}/{finalOutcome.total} ({finalOutcome.percentage}%)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  onBackToMap();
                }}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition cursor-pointer flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Island Map</span>
              </button>
              {onReturnToDashboard && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    onReturnToDashboard();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition cursor-pointer"
                >
                  <span>{previewRole === 'teacher' ? 'Classroom Dashboard' : 'Admin Console'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        <div className="bg-white border-2 border-[#231F20] linocut-card rounded-xl overflow-hidden space-y-6">
          <InabelStrip
            variant={passed ? 'emerald' : 'royal'}
            label={`${sourceModuleLabel} Quiz Summary • ${difficulty.toUpperCase()} Difficulty`}
            rightText={`${finalOutcome.percentage}% Score`}
          />
          <div className="min-w-0 px-4 pb-4 sm:px-6 sm:pb-6 space-y-6 [overflow-wrap:anywhere]">
          {gameModeFilter === 'all' && <QuestRoute stops={answerLogs.map(log => ({ mode: log.question.type, correct: log.isCorrect }))} total={total} passed={passed} />}
          {serverSessionId&&<p className="inline-flex rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-bold text-sky-900" role="status">Quest Coins balance: {questBalance}</p>}
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
            <div className="min-w-0 space-y-2">
              <h1 ref={quizResultsHeading} tabIndex={-1} className="scroll-mt-36 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
                {heading}
              </h1>
              <p className="text-sm leading-relaxed text-slate-600">
                {passed
                  ? bridgeNewlyRestored
                    ? `You restored the bridge for ${module.title}.`
                    : `You met the ${module.requiredPassingScore}% goal for ${module.title}.`
                  : `The passing goal is ${module.requiredPassingScore}%.`}
              </p>
              <QuizFinishVoice outcome={finish === 'passed' && bridgeNewlyRestored ? 'bridge' : finish} />
            </div>

            <dl className="grid shrink-0 grid-cols-2 divide-x divide-slate-200 rounded-xl border border-slate-200 bg-slate-50 text-center">
              <div className="px-4 py-3">
                <dt className="text-xs font-semibold text-slate-600">Accuracy</dt>
                <dd className={`font-mono text-2xl font-bold tabular-nums ${passed ? 'text-emerald-700' : 'text-sky-800'}`}>{percentage}%</dd>
                <dd className="text-xs text-slate-600">{score} of {total} correct</dd>
              </div>
              <div className="px-4 py-3">
                <dt className="text-xs font-semibold text-slate-600">{isPreviewMode ? 'Progress' : 'Points earned'}</dt>
                <dd className="font-mono text-xl font-bold tabular-nums text-amber-700">{isPreviewMode ? 'Practice' : `+${finalOutcome.pointsAwarded}`}</dd>
              </div>
            </dl>
          </div>

          <QuizFinishScene outcome={finish} quarter={module.quarter} />

          {finalOutcome.newlyUnlockedBadges.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                <Award className="w-4 h-4 text-amber-600" />
                <span>NEW ACHIEVEMENT BADGES UNLOCKED!</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Array.from(new Set(finalOutcome.newlyUnlockedBadges)).map((bId) => {
                  const bDef = BADGE_DEFINITIONS.find((b) => b.id === bId);
                  if (!bDef) return null;
                  return (
                    <div
                      key={`unlocked-badge-${bId}`}
                      className="flex items-center gap-3 p-3 rounded-lg bg-white border border-amber-200"
                    >
                      <BadgeIcon iconType={bDef.iconType} unlocked={true} className="w-7 h-7 shrink-0" />
                      <div>
                        <div className="text-sm font-bold text-slate-900">{bDef.name}</div>
                        <div className="text-xs text-slate-600">{bDef.description}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!passed && (
            <section className="space-y-1 rounded-xl border border-sky-200 bg-sky-50 p-4">
              <h2 className="text-base font-bold text-slate-900 font-display">Before your next try</h2>
              <p className="text-sm leading-relaxed text-slate-700">
                Revisit Concepts &amp; Rules and work through a lesson example before you retry.
              </p>
            </section>
          )}

          {sourceReviewMessage && <p role="status" className="text-sm text-amber-900">{sourceReviewMessage}</p>}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => prepareQuizSession()}
                disabled={questBusy}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{questBusy ? 'Starting quiz…' : 'Retry Quiz'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setStage('QUIZ_SETUP');
                }}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Change Difficulty / Mode
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setStage('LESSON');
                }}
                className="px-4 py-2.5 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Go back to the module lesson"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-600" />
                <span>Back to Module Lesson</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleGoToStudentDashboard}
                className="px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Go to Home"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-indigo-600" />
                <span>Home</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  onBackToMap();
                }}
                className="px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Return to Island Map
              </button>

              {(finalOutcome.passed || isPreviewMode) && nextModule && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    onAdvanceToNextModule(nextModule);
                  }}
                  className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{isPreviewMode ? 'Preview Next Module' : `Continue to ${nextModule.pdfLesson?.sourceLabel || `Module ${nextModule.moduleNumber}`}`}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
