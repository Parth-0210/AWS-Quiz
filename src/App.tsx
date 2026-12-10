import { useEffect, useRef, useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LandingPage } from './components/LandingPage';
import { QuizView } from './components/QuizView';
import { ResultsDashboard } from './components/ResultsDashboard';
import type { AppScreen, QuizHistoryEntry, QuizSession, ThemeMode } from './types/quiz';
import {
  QUESTIONS_BY_ID,
  calculateStatistics,
  clearUserHistory,
  createNewSession,
  evaluateAnswerDetails,
  getInitialTheme,
  getOrCreateActiveUserId,
  loadSavedSession,
  loadUserHistory,
  persistTheme,
  recordCompletedAttempt,
  rotateToNewUserId,
  saveSession,
} from './utils/quizLogic';

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [userId, setUserId] = useState<string>(() => getOrCreateActiveUserId());
  const [session, setSession] = useState<QuizSession | null>(() => loadSavedSession(userId));
  const [history, setHistory] = useState<QuizHistoryEntry[]>(() => loadUserHistory(userId));
  const [screen, setScreen] = useState<AppScreen>('landing');
  const [showEndModal, setShowEndModal] = useState(false);
  const lastNavTapRef = useRef<number>(0);

  useEffect(() => {
    persistTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (session && session.ownerUserId === userId) {
      saveSession(session, userId);
    }
  }, [session, userId]);

  useEffect(() => {
    if (!showEndModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowEndModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showEndModal]);

  const canTriggerNavTap = () => {
    const now = Date.now();
    if (now - lastNavTapRef.current < 180) {
      return false;
    }
    lastNavTapRef.current = now;
    return true;
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const startFreshSession = () => {
    const next = createNewSession(userId);
    setSession(next);
    setScreen('quiz');
    setShowEndModal(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resumeOrStartQuiz = () => {
    if (session && session.status === 'in_progress') {
      setScreen('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    startFreshSession();
  };

  const handleSubmitSingle = (questionId: number, selectedLabel: string) => {
    const question = QUESTIONS_BY_ID.get(questionId);
    if (!question) return;

    setSession((prev) => {
      if (!prev || prev.submittedAnswers[questionId]) return prev;
      const evaluation = evaluateAnswerDetails(question, [selectedLabel]);
      const nextSkipped = { ...prev.skippedQuestions };
      delete nextSkipped[questionId];
      return {
        ...prev,
        skippedQuestions: nextSkipped,
        submittedAnswers: {
          ...prev.submittedAnswers,
          [questionId]: {
            selectedLabels: [selectedLabel],
            isCorrect: evaluation.isCorrect,
            scoreFraction: evaluation.scoreFraction,
            correctSelectionsCount: evaluation.correctSelectionsCount,
            submittedAt: Date.now(),
          },
        },
      };
    });
  };

  const handleToggleMultiDraft = (
    questionId: number,
    optionLabel: string,
    maxSelections: number
  ) => {
    setSession((prev) => {
      if (!prev || prev.submittedAnswers[questionId]) return prev;
      const currentDraft = prev.draftSelections[questionId] ?? [];
      const exists = currentDraft.includes(optionLabel);

      let updatedDraft: string[];
      if (exists) {
        updatedDraft = currentDraft.filter((l) => l !== optionLabel);
      } else {
        if (currentDraft.length >= maxSelections) return prev;
        updatedDraft = [...currentDraft, optionLabel];
      }

      return {
        ...prev,
        draftSelections: {
          ...prev.draftSelections,
          [questionId]: updatedDraft,
        },
      };
    });
  };

  const handleSubmitMulti = (questionId: number) => {
    const question = QUESTIONS_BY_ID.get(questionId);
    if (!question) return;

    setSession((prev) => {
      if (!prev || prev.submittedAnswers[questionId]) return prev;
      const draft = prev.draftSelections[questionId] ?? [];
      if (draft.length !== question.requiredSelections) return prev;

      const evaluation = evaluateAnswerDetails(question, draft);
      const nextSkipped = { ...prev.skippedQuestions };
      delete nextSkipped[questionId];
      return {
        ...prev,
        skippedQuestions: nextSkipped,
        submittedAnswers: {
          ...prev.submittedAnswers,
          [questionId]: {
            selectedLabels: [...draft].sort(),
            isCorrect: evaluation.isCorrect,
            scoreFraction: evaluation.scoreFraction,
            correctSelectionsCount: evaluation.correctSelectionsCount,
            submittedAt: Date.now(),
          },
        },
      };
    });
  };

  const handleToggleMarkForReview = (questionId: number) => {
    setSession((prev) => {
      if (!prev) return prev;
      const current = Boolean(prev.markedForReview?.[questionId]);
      return {
        ...prev,
        markedForReview: {
          ...prev.markedForReview,
          [questionId]: !current,
        },
      };
    });
  };

  const handleSkipQuestion = () => {
    if (!canTriggerNavTap()) return;
    setSession((prev) => {
      if (!prev) return prev;
      const currentQId = prev.questionOrder[prev.currentIndex];
      const nextIndex = Math.min(prev.questionOrder.length - 1, prev.currentIndex + 1);
      const isAlreadySubmitted = Boolean(prev.submittedAnswers[currentQId]);
      return {
        ...prev,
        currentIndex: nextIndex,
        skippedQuestions: isAlreadySubmitted
          ? prev.skippedQuestions
          : {
              ...prev.skippedQuestions,
              [currentQId]: true,
            },
      };
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateQuestion = (delta: number) => {
    if (!canTriggerNavTap()) return;
    setSession((prev) => {
      if (!prev) return prev;
      const nextIndex = Math.max(
        0,
        Math.min(prev.questionOrder.length - 1, prev.currentIndex + delta)
      );
      if (nextIndex === prev.currentIndex) return prev;
      return {
        ...prev,
        currentIndex: nextIndex,
      };
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToIndex = (targetIndex: number) => {
    setSession((prev) => {
      if (!prev) return prev;
      const clamped = Math.max(0, Math.min(prev.questionOrder.length - 1, targetIndex));
      return {
        ...prev,
        currentIndex: clamped,
      };
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmEndQuiz = () => {
    if (session && session.ownerUserId === userId) {
      const completedSession: QuizSession = {
        ...session,
        status: 'completed',
        endedAt: Date.now(),
      };
      setSession(completedSession);
      saveSession(completedSession, userId);
      setHistory(recordCompletedAttempt(completedSession, userId));
    }
    setShowEndModal(false);
    setScreen('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearUserHistory = () => {
    clearUserHistory(userId);
    setHistory([]);
  };

  const handleSwitchToNewUser = () => {
    const nextUserId = rotateToNewUserId();
    setUserId(nextUserId);
    setSession(null);
    setHistory([]);
    setShowEndModal(false);
    setScreen('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentQuestion =
    session && session.questionOrder.length > 0
      ? QUESTIONS_BY_ID.get(session.questionOrder[session.currentIndex])
      : undefined;

  const stats = session ? calculateStatistics(session) : null;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-navy-950 dark:text-slate-100">
      <Header
        screen={screen}
        theme={theme}
        hasInProgressSession={session?.ownerUserId === userId && session?.status === 'in_progress'}
        hasCompletedSession={session?.ownerUserId === userId && session?.status === 'completed'}
        onToggleTheme={handleToggleTheme}
        onNavigateLanding={() => {
          setScreen('landing');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onResumeOrStartQuiz={resumeOrStartQuiz}
        onNavigateResults={() => {
          if (session?.ownerUserId === userId && session?.status === 'completed') {
            setScreen('results');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        onOpenEndModal={() => setShowEndModal(true)}
      />

      <div className="flex-1">
        {screen === 'landing' && (
          <LandingPage
            savedSession={session && session.ownerUserId === userId ? session : null}
            onStartNewQuiz={startFreshSession}
            onResumeQuiz={resumeOrStartQuiz}
            onViewLastResults={() => {
              if (session?.ownerUserId === userId && session?.status === 'completed') {
                setScreen('results');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          />
        )}

        {screen === 'quiz' && session && session.ownerUserId === userId && currentQuestion && stats && (
          <QuizView
            question={currentQuestion}
            questionOrder={session.questionOrder}
            currentIndex={session.currentIndex}
            attemptedCount={stats.attemptedCount}
            markedCount={stats.markedCount}
            submittedAnswers={session.submittedAnswers}
            markedForReview={session.markedForReview}
            skippedQuestions={session.skippedQuestions}
            draftSelection={session.draftSelections[currentQuestion.id] ?? []}
            onSubmitSingle={handleSubmitSingle}
            onToggleMultiDraft={handleToggleMultiDraft}
            onSubmitMulti={handleSubmitMulti}
            onToggleMarkForReview={handleToggleMarkForReview}
            onSkipQuestion={handleSkipQuestion}
            onPrevious={() => handleNavigateQuestion(-1)}
            onNext={() => handleNavigateQuestion(1)}
            onJumpToIndex={handleJumpToIndex}
            onRequestEndQuiz={() => setShowEndModal(true)}
          />
        )}

        {screen === 'results' && session && session.ownerUserId === userId && (
          <ResultsDashboard
            userId={userId}
            session={session}
            history={history}
            onRestartQuiz={startFreshSession}
            onClearHistory={handleClearUserHistory}
            onSwitchNewUser={handleSwitchToNewUser}
          />
        )}
      </div>

      {screen === 'landing' && <Footer />}

      {/* End Quiz Confirmation Dialog */}
      {showEndModal && stats && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="end-quiz-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowEndModal(false);
          }}
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xl sm:p-6 dark:border-slate-800 dark:bg-navy-900 dark:text-white">
            <h2 id="end-quiz-dialog-title" className="text-lg font-bold">
              End Practice Session?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 tabular-nums dark:text-slate-300">
              You have attempted <strong>{stats.attemptedCount}</strong> questions (
              {stats.unattemptedCount} remain unattempted). Ending now will open your results
              dashboard.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowEndModal(false)}
                className="min-h-[48px] w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors active:bg-slate-100 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange sm:min-h-[44px] sm:w-auto dark:border-slate-700 dark:bg-navy-800 dark:text-slate-200 dark:active:bg-navy-700 dark:hover:bg-navy-700"
              >
                Continue Quiz
              </button>
              <button
                type="button"
                onClick={confirmEndQuiz}
                className="min-h-[48px] w-full rounded-lg bg-aws-orange px-5 py-2.5 text-sm font-bold text-navy-950 transition-colors active:bg-aws-orange-hover hover:bg-aws-orange-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-900 sm:min-h-[44px] sm:w-auto dark:focus-visible:ring-white"
              >
                Confirm End Quiz
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
