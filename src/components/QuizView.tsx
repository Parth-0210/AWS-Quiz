import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Flag,
  LayoutGrid,
  SkipForward,
  Square,
  X,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Question, SubmittedAnswer } from '../types/quiz';
import { formatSelectionWord } from '../utils/quizLogic';
import { ExplanationPanel } from './ExplanationPanel';

interface QuizViewProps {
  question: Question;
  questionOrder: number[];
  currentIndex: number;
  attemptedCount: number;
  markedCount: number;
  submittedAnswers: Record<number, SubmittedAnswer>;
  markedForReview: Record<number, boolean>;
  skippedQuestions: Record<number, boolean>;
  draftSelection: string[];
  onSubmitSingle: (questionId: number, selectedLabel: string) => void;
  onToggleMultiDraft: (questionId: number, optionLabel: string, maxSelections: number) => void;
  onSubmitMulti: (questionId: number) => void;
  onToggleMarkForReview: (questionId: number) => void;
  onSkipQuestion: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onJumpToIndex: (index: number) => void;
  onRequestEndQuiz: () => void;
}

type NavFilter = 'all' | 'unanswered' | 'marked' | 'correct' | 'wrong' | 'skipped';

const DRAWER_PAGE_SIZE = 100;

export function QuizView({
  question,
  questionOrder,
  currentIndex,
  attemptedCount,
  markedCount,
  submittedAnswers,
  markedForReview,
  skippedQuestions,
  draftSelection,
  onSubmitSingle,
  onToggleMultiDraft,
  onSubmitMulti,
  onToggleMarkForReview,
  onSkipQuestion,
  onPrevious,
  onNext,
  onJumpToIndex,
  onRequestEndQuiz,
}: QuizViewProps) {
  const [limitNotice, setLimitNotice] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [navFilter, setNavFilter] = useState<NavFilter>('all');
  const [drawerPage, setDrawerPage] = useState(1);

  const totalQuestions = questionOrder.length;
  const submittedAnswer = submittedAnswers[question.id];
  const isSubmitted = Boolean(submittedAnswer);
  const isMarked = Boolean(markedForReview[question.id]);
  const selectedLabels = submittedAnswer ? submittedAnswer.selectedLabels : draftSelection;
  const progressRatio = totalQuestions > 0 ? ((currentIndex + 1) / totalQuestions) * 100 : 0;

  useEffect(() => {
    setLimitNotice(false);
  }, [question.id]);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  const filteredNavItems = useMemo(() => {
    return questionOrder
      .map((qId, idx) => ({
        qId,
        index: idx,
        submission: submittedAnswers[qId],
        marked: Boolean(markedForReview[qId]),
        skipped: Boolean(skippedQuestions[qId]) && !submittedAnswers[qId],
      }))
      .filter((item) => {
        if (navFilter === 'all') return true;
        if (navFilter === 'unanswered') return !item.submission;
        if (navFilter === 'marked') return item.marked;
        if (navFilter === 'correct') return Boolean(item.submission?.isCorrect);
        if (navFilter === 'wrong') return Boolean(item.submission && !item.submission.isCorrect);
        if (navFilter === 'skipped') return item.skipped;
        return true;
      });
  }, [questionOrder, submittedAnswers, markedForReview, skippedQuestions, navFilter]);

  const totalDrawerPages = Math.max(1, Math.ceil(filteredNavItems.length / DRAWER_PAGE_SIZE));
  const safeDrawerPage = Math.min(drawerPage, totalDrawerPages);
  const pagedNavItems = filteredNavItems.slice(
    (safeDrawerPage - 1) * DRAWER_PAGE_SIZE,
    safeDrawerPage * DRAWER_PAGE_SIZE
  );

  const handleOptionClick = (label: string) => {
    if (isSubmitted) return;

    if (!question.isMultiSelect) {
      onSubmitSingle(question.id, label);
      return;
    }

    const alreadyChosen = draftSelection.includes(label);
    if (!alreadyChosen && draftSelection.length >= question.requiredSelections) {
      setLimitNotice(true);
      return;
    }
    setLimitNotice(false);
    onToggleMultiDraft(question.id, label, question.requiredSelections);
  };

  const canCheckMulti =
    question.isMultiSelect &&
    !isSubmitted &&
    draftSelection.length === question.requiredSelections;

  const showSkip = !isSubmitted && currentIndex < totalQuestions - 1;

  return (
    <main className="mx-auto max-w-4xl py-6 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 sm:py-10">
      {/* Progress & Controls Bar */}
      <div className="mb-5 sm:mb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs font-semibold text-slate-600 tabular-nums sm:text-sm dark:text-slate-300">
            <span className="text-navy-900 dark:text-white">
              Question {currentIndex + 1}
            </span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            <span>Attempted: {attemptedCount}</span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            <span>Marked: {markedCount}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setDrawerPage(Math.floor(currentIndex / DRAWER_PAGE_SIZE) + 1);
                setNavFilter('all');
                setDrawerOpen(true);
              }}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors active:bg-slate-100 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange sm:flex-none dark:border-slate-700 dark:bg-navy-900 dark:text-slate-200 dark:active:bg-navy-800 dark:hover:bg-navy-800"
            >
              <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Question Navigator</span>
            </button>

            <button
              type="button"
              onClick={onRequestEndQuiz}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors active:bg-slate-100 hover:border-red-300 hover:text-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange dark:border-slate-700 dark:bg-navy-900 dark:text-slate-200 dark:active:bg-navy-800 dark:hover:border-red-500/60 dark:hover:text-red-400"
            >
              <Flag className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>End Quiz</span>
            </button>
          </div>
        </div>

        <div
          className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800"
          role="progressbar"
          aria-valuenow={Math.round(progressRatio)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Quiz progress ${Math.round(progressRatio)}%`}
        >
          <div
            className="h-full bg-aws-orange transition-all duration-300"
            style={{ width: `${progressRatio}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <AnimatePresence mode="wait">
        <motion.article
          key={question.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="rounded-xl border border-slate-200 bg-white p-4 transition-colors sm:p-8 dark:border-slate-800 dark:bg-navy-900"
        >
          {/* Card Header: Selection Mode + Mark for Review */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {question.isMultiSelect ? 'Multiple Select' : 'Single Choice'}
            </span>

            <button
              type="button"
              onClick={() => onToggleMarkForReview(question.id)}
              aria-pressed={isMarked}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange ${
                isMarked
                  ? 'border-amber-400 bg-amber-50 text-amber-900 dark:border-aws-orange/70 dark:bg-amber-950/50 dark:text-amber-300'
                  : 'border-slate-200 bg-slate-50 text-slate-700 active:bg-slate-200 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-navy-800 dark:text-slate-300 dark:active:bg-navy-700 dark:hover:bg-navy-700'
              }`}
            >
              <Bookmark
                className={`h-4 w-4 shrink-0 ${isMarked ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>{isMarked ? 'Marked for Review' : 'Mark for Review'}</span>
            </button>
          </div>

          {question.isMultiSelect && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold tracking-wide text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
              <span>SELECT {formatSelectionWord(question.requiredSelections)}</span>
              <span className="font-mono tabular-nums">
                {isSubmitted
                  ? `Submitted ${selectedLabels.length} of ${question.requiredSelections}`
                  : `Selected ${draftSelection.length} of ${question.requiredSelections}`}
              </span>
            </div>
          )}

          <h1 className="break-words text-base font-semibold leading-relaxed text-slate-900 sm:text-xl dark:text-white">
            {question.question}
          </h1>

          {/* Options List */}
          <div
            className="mt-5 space-y-3.5 sm:mt-6 sm:space-y-3"
            role={question.isMultiSelect ? 'group' : 'radiogroup'}
            aria-label="Answer options"
          >
            {question.options.map((option) => {
              const isSelected = selectedLabels.includes(option.label);
              const isCorrectOption = question.correctAnswers.includes(option.label);

              let cardStyle =
                'border-slate-200 bg-white active:bg-slate-100 hover:border-navy-900 hover:bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-navy-800/40 dark:text-slate-100 dark:active:bg-navy-800 dark:hover:border-aws-orange dark:hover:bg-navy-800';
              let letterBoxStyle =
                'border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-600 dark:bg-navy-800 dark:text-slate-200';
              let statusLabel: { text: string; tone: 'correct' | 'wrong' } | null = null;

              if (isSubmitted) {
                if (isCorrectOption) {
                  cardStyle =
                    'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-500/80 dark:bg-emerald-950/40 dark:text-emerald-100';
                  letterBoxStyle =
                    'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-600';
                  statusLabel = {
                    text: isSelected ? 'Your Selection · Correct' : 'Correct Answer',
                    tone: 'correct',
                  };
                } else if (isSelected && !isCorrectOption) {
                  cardStyle =
                    'border-red-500 bg-red-50 text-red-950 dark:border-red-500/80 dark:bg-red-950/40 dark:text-red-100';
                  letterBoxStyle =
                    'border-red-600 bg-red-600 text-white dark:border-red-500 dark:bg-red-600';
                  statusLabel = {
                    text: 'Your Selection · Incorrect',
                    tone: 'wrong',
                  };
                } else {
                  cardStyle =
                    'border-slate-200 bg-white text-slate-500 opacity-75 dark:border-slate-800 dark:bg-navy-900 dark:text-slate-400';
                  letterBoxStyle =
                    'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-navy-800 dark:text-slate-500';
                }
              } else if (isSelected) {
                cardStyle =
                  'border-navy-900 bg-slate-50 text-slate-900 ring-1 ring-navy-900 active:bg-slate-100 dark:border-aws-orange dark:bg-navy-800 dark:text-white dark:ring-aws-orange dark:active:bg-navy-700';
                letterBoxStyle =
                  'border-navy-900 bg-navy-900 text-white dark:border-aws-orange dark:bg-aws-orange dark:text-navy-950';
              }

              return (
                <button
                  key={option.label}
                  type="button"
                  disabled={isSubmitted}
                  onClick={() => handleOptionClick(option.label)}
                  aria-pressed={question.isMultiSelect ? isSelected : undefined}
                  className={`flex min-h-[56px] w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-all sm:p-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange ${
                    isSubmitted ? 'cursor-default' : 'cursor-pointer active:scale-[0.995]'
                  } ${cardStyle}`}
                >
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold ${letterBoxStyle}`}
                  >
                    {option.label}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="break-words text-[15px] font-medium leading-relaxed sm:text-base">
                      {option.text}
                    </div>
                    {statusLabel && (
                      <div
                        className={`mt-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${
                          statusLabel.tone === 'correct'
                            ? 'text-emerald-800 dark:text-emerald-300'
                            : 'text-red-800 dark:text-red-300'
                        }`}
                      >
                        {statusLabel.tone === 'correct' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{statusLabel.text}</span>
                      </div>
                    )}
                  </div>

                  {question.isMultiSelect && !isSubmitted && (
                    <span className="mt-1 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true">
                      {isSelected ? (
                        <CheckSquare className="h-6 w-6 text-navy-900 dark:text-aws-orange" />
                      ) : (
                        <Square className="h-6 w-6 text-slate-300 dark:text-slate-600" />
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Multi-select submission bar */}
          {question.isMultiSelect && !isSubmitted && (
            <div className="mt-6 flex flex-col gap-3.5 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
              <div className="text-xs leading-relaxed font-medium text-slate-600 dark:text-slate-400">
                {limitNotice ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      You already selected {question.requiredSelections} options. Uncheck one to
                      change your choice.
                    </span>
                  </span>
                ) : draftSelection.length < question.requiredSelections ? (
                  <span>
                    Select {question.requiredSelections} options before checking your answer. You
                    can change selections freely before submitting.
                  </span>
                ) : (
                  <span className="font-semibold text-navy-900 dark:text-white">
                    {question.requiredSelections} options selected. Click CHECK ANSWER to verify.
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={!canCheckMulti}
                onClick={() => {
                  setLimitNotice(false);
                  onSubmitMulti(question.id);
                }}
                className="min-h-[48px] w-full shrink-0 rounded-lg bg-aws-orange px-6 py-3 text-sm font-bold text-navy-950 whitespace-nowrap transition-all active:scale-[0.99] active:bg-aws-orange-hover hover:bg-aws-orange-hover disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-900 sm:w-auto dark:disabled:bg-navy-800 dark:disabled:text-slate-500 dark:focus-visible:ring-white"
              >
                CHECK ANSWER
              </button>
            </div>
          )}

          {/* Instant Explanation */}
          {isSubmitted && submittedAnswer && (
            <ExplanationPanel
              question={question}
              selectedLabels={submittedAnswer.selectedLabels}
              isCorrect={submittedAnswer.isCorrect}
              showStatusBanner={true}
            />
          )}
        </motion.article>
      </AnimatePresence>

      {/* Previous / Skip / Next Navigation */}
      <nav
        aria-label="Question navigation"
        className="mt-6 flex flex-wrap items-center justify-between gap-3"
      >
        <button
          type="button"
          onClick={onPrevious}
          disabled={currentIndex === 0}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors active:bg-slate-100 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange sm:min-h-[44px] sm:flex-none sm:py-2.5 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-200 dark:active:bg-navy-800 dark:hover:bg-navy-800"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Previous</span>
        </button>

        {showSkip && (
          <button
            type="button"
            onClick={onSkipQuestion}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors active:bg-slate-100 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange sm:min-h-[44px] sm:flex-none sm:py-2.5 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-200 dark:active:bg-navy-800 dark:hover:bg-navy-800"
          >
            <SkipForward className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Skip</span>
          </button>
        )}

        <button
          type="button"
          onClick={onNext}
          disabled={currentIndex >= totalQuestions - 1}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg bg-navy-900 px-5 py-3 text-sm font-semibold text-white transition-colors active:bg-navy-800 hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange sm:min-h-[44px] sm:flex-none sm:py-2.5 dark:bg-aws-orange dark:text-navy-950 dark:active:bg-aws-orange-hover dark:hover:bg-aws-orange-hover"
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </nav>

      {/* Slide-over Question Navigator Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div
            className="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Question navigator"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-navy-950/60 backdrop-blur-[1px]"
            />

            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pr-[env(safe-area-inset-right)] text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-navy-900 dark:text-white"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4 dark:border-slate-800">
                <div>
                  <h2 className="text-base font-bold">Question Navigator</h2>
                  <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    Current: Question {currentIndex + 1} · Attempted: {attemptedCount}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close question navigator"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors active:bg-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:active:bg-navy-700 dark:hover:bg-navy-800"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* Filter Tabs */}
              <div className="flex flex-wrap gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 dark:border-slate-800">
                {(
                  [
                    ['all', 'All'],
                    ['unanswered', 'Unanswered'],
                    ['marked', 'Marked'],
                    ['correct', 'Correct'],
                    ['wrong', 'Incorrect'],
                    ['skipped', 'Skipped'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setNavFilter(key);
                      setDrawerPage(1);
                    }}
                    className={`min-h-[40px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors sm:min-h-[34px] sm:py-1 ${
                      navFilter === key
                        ? 'bg-navy-900 text-white dark:bg-aws-orange dark:text-navy-950'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 active:bg-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:bg-navy-800 dark:text-slate-300 dark:active:bg-navy-700 dark:hover:bg-navy-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Number Grid */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5">
                {pagedNavItems.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    No questions match this filter yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-5 gap-2.5 sm:grid-cols-6">
                    {pagedNavItems.map((item) => {
                      const isCurrent = item.index === currentIndex;
                      let btnClass =
                        'border-slate-200 bg-white text-slate-700 active:bg-slate-100 hover:border-navy-900 dark:border-slate-700 dark:bg-navy-800 dark:text-slate-200 dark:active:bg-navy-700 dark:hover:border-aws-orange';

                      if (item.submission?.isCorrect) {
                        btnClass =
                          'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200';
                      } else if (item.submission && !item.submission.isCorrect) {
                        btnClass =
                          'border-red-300 bg-red-50 text-red-900 dark:border-red-700 dark:bg-red-950/60 dark:text-red-200';
                      } else if (item.marked) {
                        btnClass =
                          'border-amber-400 bg-amber-50 text-amber-950 dark:border-aws-orange/70 dark:bg-amber-950/50 dark:text-amber-200';
                      } else if (item.skipped) {
                        btnClass =
                          'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-600 dark:bg-navy-800/90 dark:text-slate-300';
                      }

                      return (
                        <button
                          key={item.qId}
                          type="button"
                          onClick={() => {
                            onJumpToIndex(item.index);
                            setDrawerOpen(false);
                          }}
                          className={`relative flex h-11 min-h-[44px] items-center justify-center rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors ${btnClass} ${
                            isCurrent ? 'ring-2 ring-aws-orange ring-offset-1 dark:ring-offset-navy-900' : ''
                          }`}
                          title={`Question ${item.index + 1}`}
                        >
                          {item.index + 1}
                          {item.marked && (
                            <span
                              className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-aws-orange"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Drawer Pagination & Legend */}
              <div className="border-t border-slate-200 px-4 py-3.5 sm:px-5 dark:border-slate-800">
                {totalDrawerPages > 1 && (
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={safeDrawerPage <= 1}
                      onClick={() => setDrawerPage((p) => Math.max(1, p - 1))}
                      className="min-h-[44px] rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 active:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:active:bg-navy-800"
                    >
                      Prev
                    </button>
                    <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      Page {safeDrawerPage} / {totalDrawerPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeDrawerPage >= totalDrawerPages}
                      onClick={() => setDrawerPage((p) => Math.min(totalDrawerPages, p + 1))}
                      className="min-h-[44px] rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 active:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:active:bg-navy-800"
                    >
                      Next
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Correct
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-red-500" /> Incorrect
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-aws-orange" /> Marked
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-slate-300 dark:bg-slate-600" /> Skipped
                  </span>
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}
