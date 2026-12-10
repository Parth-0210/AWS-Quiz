import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  History,
  ListChecks,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { Question, QuizHistoryEntry, QuizSession, SubmittedAnswer } from '../types/quiz';
import {
  QUESTIONS_BY_ID,
  calculateStatistics,
  formatMarks,
  formatPercentage,
  getSubmissionEvaluation,
} from '../utils/quizLogic';
import { ExplanationPanel } from './ExplanationPanel';

interface ResultsDashboardProps {
  userId: string;
  session: QuizSession;
  history: QuizHistoryEntry[];
  onRestartQuiz: () => void;
  onClearHistory: () => void;
  onSwitchNewUser: () => void;
}

type ReviewTab = 'all' | 'wrong' | 'marked' | 'correct' | 'unattempted';

const PAGE_SIZE = 25;

interface ReviewItem {
  question: Question;
  sessionNumber: number;
  submission?: SubmittedAnswer;
  isMarked: boolean;
}

export function ResultsDashboard({
  userId,
  session,
  history,
  onRestartQuiz,
  onClearHistory,
  onSwitchNewUser,
}: ResultsDashboardProps) {
  const stats = useMemo(() => calculateStatistics(session), [session]);
  const reviewSectionRef = useRef<HTMLElement | null>(null);

  const userHistory = useMemo(
    () => history.filter((entry) => entry.ownerUserId === userId),
    [history, userId]
  );

  const shortProfileCode = userId.slice(-6).toUpperCase();

  const { allItems, wrongItems, correctItems, unattemptedItems, markedItems } = useMemo(() => {
    const all: ReviewItem[] = [];
    const wrong: ReviewItem[] = [];
    const correct: ReviewItem[] = [];
    const unattempted: ReviewItem[] = [];
    const marked: ReviewItem[] = [];

    session.questionOrder.forEach((qId, idx) => {
      const question = QUESTIONS_BY_ID.get(qId);
      if (!question) return;
      const submission = session.submittedAnswers[qId];
      const isMarked = Boolean(session.markedForReview?.[qId]);
      const item: ReviewItem = {
        question,
        sessionNumber: idx + 1,
        submission,
        isMarked,
      };
      all.push(item);
      if (isMarked) marked.push(item);
      if (!submission) {
        unattempted.push(item);
      } else if (submission.isCorrect) {
        correct.push(item);
      } else {
        wrong.push(item);
      }
    });

    return {
      allItems: all,
      wrongItems: wrong,
      correctItems: correct,
      unattemptedItems: unattempted,
      markedItems: marked,
    };
  }, [session]);

  const defaultTab: ReviewTab = wrongItems.length > 0 ? 'wrong' : 'all';

  const [activeTab, setActiveTab] = useState<ReviewTab>(defaultTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});

  const handleTabChange = (tab: ReviewTab) => {
    setActiveTab(tab);
    setPage(1);
    setSearchQuery('');
  };

  const jumpToReview = (tab: ReviewTab) => {
    handleTabChange(tab);
    reviewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggleExpand = (questionId: number) => {
    setExpandedIds((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  };

  const activeItems = useMemo(() => {
    const list =
      activeTab === 'all'
        ? allItems
        : activeTab === 'wrong'
          ? wrongItems
          : activeTab === 'marked'
            ? markedItems
            : activeTab === 'correct'
              ? correctItems
              : unattemptedItems;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;

    return list.filter(
      (item) =>
        item.question.question.toLowerCase().includes(q) ||
        `q${item.sessionNumber}` === q ||
        String(item.sessionNumber) === q.replace(/^#/, '') ||
        item.question.options.some((o) => o.text.toLowerCase().includes(q)) ||
        item.question.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [activeTab, allItems, wrongItems, markedItems, correctItems, unattemptedItems, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(activeItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = activeItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // SVG circular gauge geometry
  const ringRadius = 54;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const accuracyRatio = Math.min(100, Math.max(0, stats.accuracyPercentage)) / 100;
  const ringStrokeDashoffset = ringCircumference * (1 - accuracyRatio);

  // Segmented distribution widths
  const correctBarPct =
    stats.totalQuestions > 0 ? (stats.correctCount / stats.totalQuestions) * 100 : 0;
  const wrongBarPct =
    stats.totalQuestions > 0 ? (stats.wrongCount / stats.totalQuestions) * 100 : 0;
  const unattemptedBarPct = Math.max(0, 100 - correctBarPct - wrongBarPct);

  const metricCards = [
    { label: 'Total Questions', value: String(stats.totalQuestions), tone: 'neutral' as const },
    { label: 'Attempted Questions', value: String(stats.attemptedCount), tone: 'neutral' as const },
    { label: 'Correct Answers', value: String(stats.correctCount), tone: 'correct' as const },
    { label: 'Incorrect Answers', value: String(stats.wrongCount), tone: 'wrong' as const },
    { label: 'Unattempted Questions', value: String(stats.unattemptedCount), tone: 'neutral' as const },
    {
      label: 'Accuracy Percentage',
      value: formatPercentage(stats.accuracyPercentage),
      tone: 'accent' as const,
    },
    {
      label: 'Total Marks Obtained',
      value: formatMarks(stats.marksObtained),
      tone: 'accent' as const,
    },
    {
      label: 'Maximum Possible Marks',
      value: formatMarks(stats.maximumMarks),
      tone: 'neutral' as const,
    },
  ];

  return (
    <motion.main
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="mx-auto max-w-6xl py-6 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 sm:py-10"
    >
      {/* Header & Primary Actions */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-aws-orange-text dark:text-aws-orange">
            Quiz Completed · Performance Summary
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl dark:text-white">
            Results Dashboard
          </h1>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={() => jumpToReview('wrong')}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors active:bg-slate-100 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange sm:min-h-[44px] sm:w-auto dark:border-slate-700 dark:bg-navy-900 dark:text-slate-200 dark:active:bg-navy-800 dark:hover:bg-navy-800"
          >
            <XCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
            <span>Review Incorrect Answers</span>
          </button>

          <button
            type="button"
            onClick={() => jumpToReview('all')}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors active:bg-slate-100 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange sm:min-h-[44px] sm:w-auto dark:border-slate-700 dark:bg-navy-900 dark:text-slate-200 dark:active:bg-navy-800 dark:hover:bg-navy-800"
          >
            <ListChecks className="h-4 w-4 shrink-0 text-navy-900 dark:text-aws-orange" aria-hidden="true" />
            <span>Review All Answers</span>
          </button>

          <button
            type="button"
            onClick={onRestartQuiz}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-aws-orange px-5 py-2.5 text-sm font-bold text-navy-950 transition-all active:scale-[0.99] active:bg-aws-orange-hover hover:bg-aws-orange-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-900 sm:min-h-[44px] sm:w-auto dark:focus-visible:ring-white"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Retry Quiz</span>
          </button>
        </div>
      </div>

      {/* Score Indicator & Progress Chart Section */}
      <section
        aria-labelledby="score-overview-heading"
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 transition-colors sm:mt-8 sm:p-8 dark:border-slate-800 dark:bg-navy-900"
      >
        <div className="grid gap-6 sm:gap-8 lg:grid-cols-12 lg:items-center">
          {/* Left: Marks & Distribution Bar */}
          <div className="lg:col-span-8">
            <h2
              id="score-overview-heading"
              className="text-xs font-bold uppercase tracking-widest text-aws-orange-text dark:text-aws-orange"
            >
              Session Score Summary
            </h2>

            <p className="mt-3 font-mono text-2xl font-extrabold tracking-tight text-navy-900 tabular-nums sm:text-4xl dark:text-white">
              Marks Obtained: {formatMarks(stats.marksObtained)} / {formatMarks(stats.maximumMarks)}
            </p>

            <p className="mt-2 text-sm leading-relaxed text-slate-600 tabular-nums dark:text-slate-300">
              Calculated from {stats.attemptedCount} attempted{' '}
              {stats.attemptedCount === 1 ? 'question' : 'questions'} ({stats.correctCount} correct
              {stats.partialCount > 0 ? `, ${stats.partialCount} partially correct` : ''}).
              Unattempted questions are excluded from maximum marks.
            </p>

            {/* Segmented Breakdown Bar */}
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                <span>Question Outcome Distribution</span>
                <span>{formatPercentage(stats.completionPercentage)} Completed</span>
              </div>

              <div
                className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800"
                role="img"
                aria-label={`Correct ${stats.correctCount}, Incorrect ${stats.wrongCount}, Unattempted ${stats.unattemptedCount}`}
              >
                {correctBarPct > 0 && (
                  <div
                    className="h-full bg-emerald-600 transition-all duration-500 dark:bg-emerald-500"
                    style={{ width: `${correctBarPct}%` }}
                  />
                )}
                {wrongBarPct > 0 && (
                  <div
                    className="h-full bg-red-600 transition-all duration-500 dark:bg-red-500"
                    style={{ width: `${wrongBarPct}%` }}
                  />
                )}
                {unattemptedBarPct > 0 && (
                  <div
                    className="h-full bg-slate-300 transition-all duration-500 dark:bg-slate-700"
                    style={{ width: `${unattemptedBarPct}%` }}
                  />
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600 tabular-nums dark:text-slate-300">
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600 dark:bg-emerald-500" />
                  Correct: <strong className="text-slate-900 dark:text-white">{stats.correctCount}</strong>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-red-600 dark:bg-red-500" />
                  Incorrect: <strong className="text-slate-900 dark:text-white">{stats.wrongCount}</strong>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-slate-300 dark:bg-slate-700" />
                  Unattempted:{' '}
                  <strong className="text-slate-900 dark:text-white">{stats.unattemptedCount}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Right: Circular Accuracy Gauge */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-6 lg:col-span-4 dark:border-slate-800 dark:bg-navy-800/60">
            <div className="relative flex h-36 w-36 items-center justify-center">
              <svg className="h-36 w-36 -rotate-90 transform" viewBox="0 0 128 128">
                <circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  strokeWidth="10"
                  fill="none"
                  className="stroke-slate-200 dark:stroke-navy-700"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  strokeWidth="10"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringStrokeDashoffset}
                  className="stroke-aws-orange transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-2xl font-extrabold text-navy-900 tabular-nums dark:text-white">
                  {stats.accuracyPercentage.toFixed(1)}%
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Accuracy
                </span>
              </div>
            </div>

            <p className="mt-3 text-center text-xs font-medium text-slate-600 tabular-nums dark:text-slate-300">
              {stats.correctCount} of {stats.attemptedCount} attempted answered correctly
            </p>
          </div>
        </div>
      </section>

      {/* 8 Required Metric Cards */}
      <section aria-labelledby="stats-heading" className="mt-8">
        <h2 id="stats-heading" className="text-lg font-bold text-navy-900 dark:text-white">
          Detailed Score Breakdown
        </h2>

        <dl className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {metricCards.map((metric) => (
            <div
              key={metric.label}
              className="rounded-xl border border-slate-200 bg-white p-4 transition-colors sm:p-5 dark:border-slate-800 dark:bg-navy-900"
            >
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {metric.label}
              </dt>
              <dd
                className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
                  metric.tone === 'correct'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : metric.tone === 'wrong'
                      ? 'text-red-700 dark:text-red-400'
                      : metric.tone === 'accent'
                        ? 'text-aws-orange-text dark:text-aws-orange'
                        : 'text-navy-900 dark:text-white'
                }`}
              >
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Isolated User Attempt History Section */}
      <section aria-labelledby="history-heading" className="mt-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 transition-colors sm:p-6 dark:border-slate-800 dark:bg-navy-900">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <History className="h-4 w-4 text-aws-orange-text dark:text-aws-orange" aria-hidden="true" />
                <h2 id="history-heading" className="text-lg font-bold text-navy-900 dark:text-white">
                  Your Previous Attempts
                </h2>
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-navy-800 dark:text-slate-300">
                  Profile #{shortProfileCode}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
                Quiz attempts shown here are private to this browser profile and isolated from other
                users and devices.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={onSwitchNewUser}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors active:bg-slate-100 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange sm:w-auto sm:text-sm dark:border-slate-700 dark:bg-navy-800 dark:text-slate-200 dark:active:bg-navy-700 dark:hover:bg-navy-700"
              >
                <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Start as New User</span>
              </button>

              {userHistory.length > 0 && (
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50/70 px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors active:bg-red-100 hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 sm:w-auto sm:text-sm dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300 dark:active:bg-red-950/60 dark:hover:bg-red-950/50"
                >
                  <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Clear My History</span>
                </button>
              )}
            </div>
          </div>

          {userHistory.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
              No saved quiz attempts for this profile yet.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {userHistory.map((entry) => {
                const isCurrent = entry.sessionId === session.sessionId;
                const formattedDate = new Date(entry.endedAt).toLocaleString(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                });

                return (
                  <li
                    key={entry.sessionId}
                    className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                      isCurrent
                        ? 'border-aws-orange/60 bg-amber-50/40 dark:border-aws-orange/50 dark:bg-navy-800/70'
                        : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-navy-800/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-navy-900 dark:text-white">
                          {formattedDate}
                        </span>
                        {isCurrent && (
                          <span className="rounded bg-aws-orange px-2 py-0.5 text-[11px] font-bold text-navy-950">
                            Current Session
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-600 tabular-nums sm:text-sm dark:text-slate-300">
                        Attempted: <strong className="text-slate-900 dark:text-white">{entry.attemptedCount}</strong>{' '}
                        · Correct:{' '}
                        <strong className="text-emerald-700 dark:text-emerald-400">
                          {entry.correctCount}
                        </strong>{' '}
                        · Incorrect:{' '}
                        <strong className="text-red-700 dark:text-red-400">{entry.wrongCount}</strong>{' '}
                        · Unattempted: <strong>{entry.unattemptedCount}</strong>
                      </p>
                    </div>

                    <div className="flex flex-col items-start gap-1 font-mono text-xs tabular-nums sm:items-end sm:text-sm">
                      <span className="font-extrabold text-navy-900 dark:text-white">
                        Marks Obtained: {formatMarks(entry.marksObtained)} /{' '}
                        {formatMarks(entry.maximumMarks)}
                      </span>
                      <span className="font-semibold text-aws-orange-text dark:text-aws-orange">
                        Accuracy: {formatPercentage(entry.accuracyPercentage)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Question Review Section */}
      <section ref={reviewSectionRef} aria-labelledby="review-heading" className="mt-10 scroll-mt-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="review-heading" className="text-lg font-bold text-navy-900 dark:text-white">
              Question Review
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Expand any question to compare your choice against the correct answer and read the
              full explanation.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search questions or keywords..."
              aria-label="Filter questions in review"
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-base text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900 sm:text-sm dark:border-slate-700 dark:bg-navy-900 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-aws-orange dark:focus:ring-aws-orange"
            />
          </div>
        </div>

        {/* Review Category Tabs */}
        <div
          className="mt-5 flex flex-wrap gap-2.5 border-b border-slate-200 pb-3 dark:border-slate-800"
          role="tablist"
          aria-label="Question review filters"
        >
          {(
            [
              ['wrong', `Incorrect (${wrongItems.length})`],
              ['all', `All Questions (${allItems.length})`],
              ['marked', `Marked for Review (${markedItems.length})`],
              ['correct', `Correct (${correctItems.length})`],
              ['unattempted', `Unattempted (${unattemptedItems.length})`],
            ] as const
          ).map(([tabKey, tabLabel]) => (
            <button
              key={tabKey}
              type="button"
              role="tab"
              aria-selected={activeTab === tabKey}
              onClick={() => handleTabChange(tabKey)}
              className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold tabular-nums transition-colors ${
                activeTab === tabKey
                  ? 'bg-navy-900 text-white dark:bg-aws-orange dark:text-navy-950'
                  : 'border border-slate-200 bg-white text-slate-700 active:bg-slate-100 hover:bg-slate-50 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-300 dark:active:bg-navy-800 dark:hover:bg-navy-800'
              }`}
            >
              {tabLabel}
            </button>
          ))}
        </div>

        {/* Questions List */}
        {activeItems.length === 0 ? (
          <div className="mt-5 rounded-xl border border-slate-200 bg-white p-8 text-center sm:p-10 dark:border-slate-800 dark:bg-navy-900">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {searchQuery.trim()
                ? 'No questions match your search filter in this category.'
                : activeTab === 'wrong'
                  ? 'No incorrect answers recorded in this session.'
                  : activeTab === 'marked'
                    ? 'No questions were marked for review in this session.'
                    : activeTab === 'correct'
                      ? 'No correct answers recorded in this session yet.'
                      : activeTab === 'unattempted'
                        ? 'All questions were attempted in this session.'
                        : 'No questions available.'}
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3.5">
            {pagedItems.map(({ question, sessionNumber, submission, isMarked }) => {
              const isOpen = Boolean(expandedIds[question.id]);
              return (
                <div
                  key={question.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors dark:border-slate-800 dark:bg-navy-900"
                >
                  <button
                    type="button"
                    onClick={() => toggleExpand(question.id)}
                    aria-expanded={isOpen}
                    className="flex min-h-[56px] w-full items-start justify-between gap-3 p-4 text-left transition-colors active:bg-slate-100 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-aws-orange sm:gap-4 sm:p-5 dark:active:bg-navy-800 dark:hover:bg-navy-800/60"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        <span className="font-bold text-navy-900 dark:text-white">
                          Question {sessionNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        {submission ? (
                          (() => {
                            const evaluation = getSubmissionEvaluation(
                              question,
                              submission.selectedLabels
                            );
                            const isPartial = evaluation.scoreFraction === 0.5;
                            return (
                              <span
                                className={`inline-flex flex-wrap items-center gap-1 font-semibold ${
                                  submission.isCorrect
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : isPartial
                                      ? 'text-amber-700 dark:text-amber-400'
                                      : 'text-red-700 dark:text-red-400'
                                }`}
                              >
                                {submission.isCorrect ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                ) : isPartial ? (
                                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                ) : (
                                  <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                )}
                                {submission.isCorrect
                                  ? 'Correct'
                                  : isPartial
                                    ? `Partially Correct (${evaluation.correctSelectionsCount} of ${question.requiredSelections})`
                                    : 'Incorrect'}
                                <span className="text-slate-400 dark:text-slate-500">·</span>
                                Selected: {submission.selectedLabels.slice().sort().join(', ')}
                                <span className="text-slate-400 dark:text-slate-500">·</span>
                                Correct: {question.correctAnswers.join(', ')}
                              </span>
                            );
                          })()
                        ) : (
                          <span>
                            Unattempted · Correct: {question.correctAnswers.join(', ')}
                          </span>
                        )}
                        {isMarked && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-aws-orange">
                              <Bookmark className="h-3 w-3 fill-current" aria-hidden="true" />
                              Marked for Review
                            </span>
                          </>
                        )}
                      </div>
                      <p className="mt-2 break-words text-[15px] font-semibold leading-relaxed text-slate-900 sm:text-base dark:text-slate-100">
                        {question.question}
                      </p>
                    </div>

                    <span className="mt-1 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true">
                      {isOpen ? (
                        <ChevronUp className="h-5 w-5" />
                      ) : (
                        <ChevronDown className="h-5 w-5" />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="border-t border-slate-200 px-4 pb-5 pt-4 sm:px-5 sm:pb-6 dark:border-slate-800">
                      <div className="space-y-2.5">
                        {question.options.map((opt) => {
                          const wasChosen = submission?.selectedLabels.includes(opt.label) ?? false;
                          const isRight = question.correctAnswers.includes(opt.label);

                          let optClass =
                            'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-navy-800/40 dark:text-slate-300';
                          if (isRight) {
                            optClass =
                              'border-emerald-300 bg-emerald-50 text-emerald-950 font-medium dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100';
                          } else if (wasChosen) {
                            optClass =
                              'border-red-300 bg-red-50 text-red-950 font-medium dark:border-red-700 dark:bg-red-950/40 dark:text-red-100';
                          }

                          return (
                            <div
                              key={opt.label}
                              className={`flex flex-col gap-1.5 rounded-lg border px-3.5 py-3 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-3 ${optClass}`}
                            >
                              <div className="flex min-w-0 items-start gap-2.5">
                                <span className="font-mono font-bold shrink-0">{opt.label}.</span>
                                <span className="min-w-0 break-words">{opt.text}</span>
                              </div>
                              {(isRight || wasChosen) && (
                                <div className="shrink-0 pl-6 font-mono text-xs font-semibold sm:pl-0">
                                  {isRight && wasChosen
                                    ? 'Your Answer (Correct)'
                                    : isRight
                                      ? 'Correct Answer'
                                      : 'Your Answer (Incorrect)'}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <ExplanationPanel
                        question={question}
                        selectedLabels={submission?.selectedLabels}
                        isCorrect={submission?.isCorrect}
                        showStatusBanner={Boolean(submission)}
                      />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
                <p className="font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
                  Showing {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, activeItems.length)} of {activeItems.length}
                </p>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 active:bg-slate-100 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-200 dark:active:bg-navy-800 dark:hover:bg-navy-800"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                    Page {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 active:bg-slate-100 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-200 dark:active:bg-navy-800 dark:hover:bg-navy-800"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </motion.main>
  );
}
