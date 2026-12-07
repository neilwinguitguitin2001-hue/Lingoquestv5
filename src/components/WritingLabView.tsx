import {generateOpenQuillFeedback} from '../utils/openquillFeedback';
import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Feather,
  History,
  Lightbulb,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  Module,
  StudentAccount,
  WritingFeedbackResult,
  WritingSubmissionRecord,
} from '../types/lingoquest';
import { checkWriting } from '../services/grammarChecker';
import { soundFX } from '../utils/soundEffects';
import { InabelHeaderStrip } from './InabelHeaderStrip';

interface WritingLabViewProps {
  student: StudentAccount;
  initialModule?: Module | null;
  allModules: Module[];
  onSaveSubmission: (submission: WritingSubmissionRecord) => void;
  onBackToMap: () => void;
}

export const WritingLabView: React.FC<WritingLabViewProps> = ({
  student,
  initialModule,
  onSaveSubmission,
  onBackToMap,
}) => {
  const writingTitle = initialModule?.title ? `${initialModule.title} — Writing` : 'Free Writing';
  const [useExternalAI,setUseExternalAI]=useState(true);
  const [studentText, setStudentText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [feedback, setFeedback] = useState<WritingFeedbackResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const handleAnalyze = async () => {
    if (!studentText.trim() || studentText.trim().length < 10) {
      setErrorMessage('Please write at least one complete sentence (minimum 10 characters) to analyze.');
      soundFX.playIncorrect();
      return;
    }

    if (isAnalyzing) return;
    if (studentText.length > 5000) {
      setErrorMessage('Use up to 5,000 characters per check.');
      return;
    }
    setIsAnalyzing(true);
    setErrorMessage(null);
    soundFX.playClick();

    const titleToUse = writingTitle;

    try {
      const data = useExternalAI ? await checkWriting(studentText, student) : generateOpenQuillFeedback(studentText);
      if (!mounted.current) return;
      if (useExternalAI && data.checker !== 'groq-ai') {
        setErrorMessage('AI checking is unavailable right now. Try again, or choose Local check below to check on this device.');
        return;
      }
      setFeedback(data);
      soundFX.playPass();
      onSaveSubmission({
        id: `ws-${Date.now()}`,
        moduleId: initialModule?.id,
        promptTitle: titleToUse,
        studentText: studentText.trim(),
        feedback: data,
        timestamp: new Date().toLocaleString(),
      });
    } catch {
      if (!mounted.current) return;
      setErrorMessage(useExternalAI ? 'AI checking could not finish. Try again, or choose Local check.' : 'The local check could not finish. Please try again.');
    } finally {
      if (mounted.current) setIsAnalyzing(false);
    }
  };

  const handleCopyCorrected = () => {
    if (feedback?.correctedVersion) {
      navigator.clipboard.writeText(feedback.correctedVersion);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="lq-view">
      {/* Top Banner with Deep Navy Theme */}
      <div className="bg-gradient-to-r from-[#0A192F] via-[#0F3460] to-[#1E3E62] rounded-3xl text-white relative overflow-hidden border-2 border-[#231F20] linocut-card">
        <InabelHeaderStrip variant="emerald" label="Writing Studio • Davao Oriental" />
        <div className="p-6 sm:p-8 relative">
        <div className="absolute right-0 top-0 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
        <div className="flex flex-wrap items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center text-amber-300 border-2 border-[#231F20] shadow-[3px_3px_0px_#231F20]">
              <Feather className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider bg-blue-950/60 px-2.5 py-0.5 rounded-full text-sky-200 border border-blue-800/60">
                  Writing Studio
                </span>
                <span className="text-xs font-semibold text-sky-300">
                  Grade {student.gradeLevel} Curriculum
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-white mt-1">
                LingoQuest Writing Lab
              </h1>
              <p className="text-sky-100 text-sm mt-0.5">
                AI checking is selected by default. You can choose local checking on your device instead. Review every suggestion with your teacher. Saved submissions still use your LingoQuest account.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                soundFX.playClick();
                setShowHistory(!showHistory);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold transition border border-white/20 cursor-pointer"
            >
              <History className="w-4 h-4" />
              {showHistory ? 'Back to Editor' : `History (${student.writingSubmissions?.length || 0})`}
            </button>
            <button
              onClick={() => {
                soundFX.playClick();
                onBackToMap();
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-blue-950 text-sm font-bold shadow hover:bg-sky-50 transition cursor-pointer"
            >
              Return to Islands
            </button>
          </div>
        </div>
        </div>
      </div>

      {showHistory ? (
        /* Submission History View */
        <div className="bg-white rounded-3xl overflow-hidden border-2 border-[#231F20] linocut-card space-y-6">
          <InabelHeaderStrip variant="royal" label="My Writing Lab History" />
          <div className="px-6 sm:px-8 pb-6 sm:pb-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold font-display text-slate-800 flex items-center gap-2">
              <History className="w-5 h-5 text-emerald-600" />
              My Writing Lab History
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              Total Saved Entries: {student.writingSubmissions?.length || 0}
            </span>
          </div>

          {(!student.writingSubmissions || student.writingSubmissions.length === 0) ? (
            <div className="text-center py-12 text-slate-500 space-y-3">
              <Feather className="w-12 h-12 mx-auto text-slate-300" />
              <p className="font-medium text-slate-600">No writing submissions recorded yet.</p>
              <p className="text-xs text-slate-400">
                Choose a prompt, write a response, and click "Check grammar" to record your first entry!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {student.writingSubmissions.map((sub, idx) => (
                <div
                  key={sub.id || idx}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-emerald-300 transition space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-3">
                    <span className="font-bold text-slate-800 text-sm">{sub.promptTitle}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                        {sub.feedback?.checker === 'groq-ai' ? 'AI Grammar Checker' : sub.feedback?.checker === 'openquill' ? 'OpenQuill local check' : sub.feedback?.checker === 'browser-ai' ? 'Browser AI suggestion' : sub.feedback?.checker === 'local-rules' ? 'Basic local check' : 'Saved feedback'}
                      </span>
                      <span className="text-xs text-slate-400">{sub.timestamp}</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Your Draft:</p>
                    <p className="text-sm text-slate-700 italic mt-1 bg-white p-3 rounded-xl border border-slate-100">
                      "{sub.studentText}"
                    </p>
                  </div>
                  {sub.feedback?.correctedVersion && (
                    <div>
                      <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Polished English:</p>
                      <p className="text-sm text-emerald-900 font-medium mt-1 bg-emerald-50/70 p-3 rounded-xl border border-emerald-100">
                        {sub.feedback.correctedVersion}
                      </p>
                    </div>
                  )}
                  {sub.feedback?.overallClarityComment && (
                    <p className="text-xs text-slate-600 bg-amber-50/60 p-2.5 rounded-lg border border-amber-100">
                      💡 {sub.feedback.overallClarityComment.replace(/Groq/g, 'The AI service')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
          </div>
        </div>
      ) : (
        /* Main Writing & Feedback Screen */
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-6">
          {/* Left Column: Writing Input (7 cols) */}
          <div className="min-w-0 space-y-4 lg:col-span-7 lg:space-y-6">
            {/* Writing Input Card */}
            <div className="bg-white rounded-3xl overflow-hidden border-2 border-[#231F20] linocut-card space-y-4">
              <InabelHeaderStrip variant="emerald" label="Your English Composition" />
              <div className="px-6 pb-6 space-y-4">
              <div className="flex items-center justify-between">
                <label htmlFor="writing-composition" className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Feather className="w-4 h-4 text-emerald-600" />
                  Your English Composition
                </label>
                <span className="text-xs text-slate-400 font-mono">
                  {studentText.trim().split(/\s+/).filter(Boolean).length} words | {studentText.length}/5000 chars
                </span>
              </div>

              <textarea data-guide-target="writing"
                id="writing-composition"
                aria-describedby="writing-check-limit"
                disabled={isAnalyzing}
                value={studentText}
                onChange={(e) => setStudentText(e.target.value)}
                placeholder="Write your response here using complete sentences..."
                rows={7}
                className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-sm text-slate-800 font-normal leading-relaxed resize-y transition"
              />

              <fieldset className="rounded-2xl border border-sky-200 bg-sky-50 p-4 space-y-3 text-sm"><legend className="font-bold text-[#123B63] px-2">Choose how to check your writing</legend><label className="flex items-start gap-3"><input type="radio" name="writing-check-mode" checked={useExternalAI} onChange={()=>setUseExternalAI(true)} className="mt-1"/><span><strong>AI Grammar Checker</strong> — sends this draft through LingoQuest to Groq. Zero Data Retention is reported enabled; Groq still receives/processes the draft and usage metadata.</span></label><label className="flex items-start gap-3"><input type="radio" name="writing-check-mode" checked={!useExternalAI} onChange={()=>setUseExternalAI(false)} className="mt-1"/><span><strong>Local check</strong> — limited rules on this device; no draft sent to Groq.</span></label><p>Do not include names, learner numbers, passwords or sensitive information. Either check may save the draft and feedback through your account’s existing history flow. AI can be wrong; review suggestions with your teacher.</p><a href="#legal/ai" className="text-sky-800 underline font-semibold">Read the AI Transparency Statement</a></fieldset>
              {useExternalAI && <p id="groq-send-notice" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
                <strong>Check with AI sends this draft to Groq.</strong> Remove personal details or choose Local check before continuing.
              </p>}
              <p id="writing-check-limit" className="text-xs text-slate-500">10–5,000 characters per check. No background AI checks while typing. If AI cannot respond, you can retry or select Local check; it will not switch automatically.</p>

              {errorMessage && (
                <div role="alert" className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  {errorMessage}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => {
                    setStudentText('');
                    setFeedback(null);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition"
                >
                  Clear Text
                </button>

                <button
                  type="button"
                  aria-describedby={useExternalAI ? 'groq-send-notice' : undefined}
                  onClick={() => void handleAnalyze()}
                  disabled={isAnalyzing || !studentText.trim()}
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition cursor-pointer"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Checking grammar...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      {useExternalAI ? 'Check with AI' : 'Check locally'}
                    </>
                  )}
                </button>
              </div>
              </div>
            </div>
          </div>

          {/* Right Column: Local Feedback Panel (5 cols) */}
          <div className="min-w-0 space-y-4 lg:col-span-5 lg:space-y-6">
            {!feedback && !isAnalyzing ? (
              <div className="bg-white rounded-3xl overflow-hidden border-2 border-[#231F20] linocut-card">
                <InabelHeaderStrip variant="amber" label="Grammar Checker" />
                <div className="p-8 text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border-2 border-[#231F20] shadow-[3px_3px_0px_#231F20]">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold font-display text-slate-800">
                  Check your writing
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Type or paste your response in the editor and click "Check grammar". You will receive:
                </p>
                <div className="text-left space-y-2.5 pt-2 text-xs text-slate-600">
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      1
                    </span>
                    <span><strong>Grammar suggestions</strong> from the checking option you select. Local rules have limited coverage; AI may also be wrong. This is not a grade.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      2
                    </span>
                    <span><strong>Suggested revision</strong> with supported corrections. Review each change before using it.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      3
                    </span>
                    <span><strong>Specific Grammar Corrections</strong> with highlighted explanations.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      4
                    </span>
                    <span><strong>Bonus Quest Points</strong> added to your learner profile upon submission!</span>
                  </div>
                </div>
                </div>
              </div>
            ) : isAnalyzing ? (
              <div className="bg-white rounded-3xl overflow-hidden border-2 border-[#231F20] linocut-card">
                <InabelHeaderStrip variant="amber" label="Grammar Check in Progress" />
                <div className="p-12 text-center space-y-4">
                <Loader2 className="w-12 h-12 text-emerald-600 animate-spin mx-auto" />
                <h3 className="text-lg font-bold font-display text-slate-800">
                  Evaluating Your Writing...
                </h3>
                <p className="text-xs text-slate-500">
                  Checking supported spelling and grammar patterns.
                </p>
                </div>
              </div>
            ) : feedback ? (
              <div className="bg-white rounded-3xl overflow-hidden border-2 border-[#231F20] linocut-card">
                <InabelHeaderStrip variant="emerald" label="Grammar Feedback" />
                <div className="p-6 space-y-5">
                {/* Score & Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Evaluation Result
                    </span>
                    <h3 className="text-base font-bold text-slate-800 font-display">
                      Grammar Feedback
                    </h3>
                  </div>

                </div>

                {/* Overall Comment */}
                <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-100 text-xs text-emerald-950 leading-relaxed">
                  <div className="font-bold text-emerald-800 mb-1 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    Overall Feedback
                  </div>
                  <p className="mb-2 font-bold">Checked by: {feedback.checker === 'groq-ai' ? 'AI Grammar Checker' : feedback.checker === 'openquill' ? 'Local grammar check' : 'Saved feedback'}</p>{feedback.overallClarityComment}
                </div>

                {/* Corrected / Suggested Revision */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      Suggested Revision
                    </span>
                    <button
                      onClick={handleCopyCorrected}
                      className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1 transition"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-800 font-medium leading-relaxed font-sans select-all">
                    {feedback.correctedVersion}
                  </div>
                </div>

                {/* Grammar Issues Identified */}
                {feedback.grammarIssues && feedback.grammarIssues.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                      Areas for Improvement ({feedback.grammarIssues.length})
                    </span>
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {feedback.grammarIssues.map((issue, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-rose-50/70 border border-rose-100 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-rose-900 bg-rose-200/60 px-2 py-0.5 rounded">
                              "{issue.originalPhrase}"
                            </span>
                            <span className="font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                              → "{issue.suggestion}"
                            </span>
                          </div>
                          <p className="text-slate-700 text-[11px] pt-1">{issue.explanation}</p>
                          {issue.ruleCategory && (
                            <span className="inline-block text-[10px] text-slate-400 font-mono">
                              Rule: {issue.ruleCategory}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Strengths */}
                {feedback.strengthsHighlighted && feedback.strengthsHighlighted.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      Highlighted Strengths
                    </span>
                    <ul className="space-y-1">
                      {feedback.strengthsHighlighted.map((str, idx) => (
                        <li key={idx} className="text-xs text-slate-600 flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{str}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Stylistic Tips */}
                {feedback.constructionSuggestions && feedback.constructionSuggestions.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                      <Lightbulb className="w-3.5 h-3.5 text-cyan-600" />
                      Composition Tips
                    </span>
                    <ul className="space-y-1">
                      {feedback.constructionSuggestions.map((tip, idx) => (
                        <li key={idx} className="text-xs text-slate-600 flex items-start gap-1.5">
                          <span className="text-cyan-600 font-bold">•</span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};

