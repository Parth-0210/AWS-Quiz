import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  RotateCcw,
  Zap,
} from 'lucide-react';
import type { QuizSession } from '../types/quiz';
import { LOGO_URL, calculateStatistics } from '../utils/quizLogic';

interface LandingPageProps {
  savedSession: QuizSession | null;
  onStartNewQuiz: () => void;
  onResumeQuiz: () => void;
  onViewLastResults: () => void;
}

const FEATURES = [
  {
    number: '01',
    title: 'Interactive practice questions',
    description:
      'Practice both single-select and multi-select certification scenarios with clean keyboard and touch controls.',
    icon: Layers,
  },
  {
    number: '02',
    title: 'Instant answer feedback',
    description:
      'Verify your understanding immediately on single-choice items or test your multi-select combinations with Check Answer.',
    icon: Zap,
  },
  {
    number: '03',
    title: 'Detailed explanations',
    description:
      'Understand why the right service or architecture wins and why alternative options fall short.',
    icon: BookOpenCheck,
  },
  {
    number: '04',
    title: 'Performance tracking',
    description:
      'Measure accuracy, attempted counts, and marks earned across your entire certification practice run.',
    icon: BarChart3,
  },
  {
    number: '05',
    title: 'Question review',
    description:
      'Flag tricky items for review during your session and revisit incorrect, unattempted, or marked questions afterward.',
    icon: ClipboardCheck,
  },
];

export function LandingPage({
  savedSession,
  onStartNewQuiz,
  onResumeQuiz,
  onViewLastResults,
}: LandingPageProps) {
  const savedStats = savedSession ? calculateStatistics(savedSession) : null;
  const hasInProgress =
    savedSession?.status === 'in_progress' &&
    savedStats !== null &&
    (savedStats.attemptedCount > 0 || savedSession.currentIndex > 0);
  const hasCompleted = savedSession?.status === 'completed';

  return (
    <main>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white transition-colors dark:border-slate-800 dark:bg-navy-900">
        <div className="mx-auto max-w-6xl py-10 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 sm:py-16 lg:py-20">
          <div className="grid gap-8 sm:gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-aws-orange-text dark:text-aws-orange">
                AWS Certified Cloud Practitioner · Exam CLF-C02
              </p>
              <h1 className="mt-3 text-[1.85rem] font-extrabold leading-[1.18] tracking-tight text-navy-900 sm:mt-4 sm:text-5xl sm:leading-[1.12] dark:text-white">
                Ready to Become an AWS Certified Cloud Practitioner?
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:mt-5 sm:text-lg dark:text-slate-300">
                Test your knowledge, master cloud concepts, and prepare with confidence.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                <button
                  type="button"
                  onClick={onStartNewQuiz}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-lg bg-aws-orange px-7 py-3.5 text-sm font-extrabold tracking-wide text-navy-950 transition-all active:scale-[0.99] active:bg-aws-orange-hover hover:bg-aws-orange-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-900 focus-visible:ring-offset-2 sm:w-auto dark:focus-visible:ring-white dark:focus-visible:ring-offset-navy-900"
                >
                  <span>GET STARTED</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                {hasInProgress && savedStats && (
                  <button
                    type="button"
                    onClick={onResumeQuiz}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-5 py-3.5 text-sm font-semibold text-navy-900 transition-colors active:bg-slate-100 hover:border-aws-orange hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange sm:w-auto dark:border-slate-700 dark:bg-navy-800 dark:text-white dark:active:bg-navy-700 dark:hover:border-aws-orange dark:hover:text-aws-orange"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span className="tabular-nums">
                      Resume Session ({savedStats.attemptedCount} Attempted)
                    </span>
                  </button>
                )}

                {hasCompleted && (
                  <button
                    type="button"
                    onClick={onViewLastResults}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-5 py-3.5 text-sm font-semibold text-navy-900 transition-colors active:bg-slate-100 hover:border-aws-orange hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange sm:w-auto dark:border-slate-700 dark:bg-navy-800 dark:text-white dark:active:bg-navy-700 dark:hover:border-aws-orange dark:hover:text-aws-orange"
                  >
                    <BarChart3 className="h-4 w-4" aria-hidden="true" />
                    <span>View Last Results</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col items-center justify-center lg:col-span-5">
              <img
                src={LOGO_URL}
                alt="AWS CLF-C02 Practice Quiz Logo"
                className="h-auto w-full max-w-[240px] object-contain sm:max-w-[330px] lg:max-w-[400px]"
              />
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  Single & Multi-Select
                </span>
                <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  Instant Explanations
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="mx-auto max-w-6xl py-10 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 sm:py-14">
        <div className="max-w-2xl">
          <h2 className="text-xl font-bold tracking-tight text-navy-900 sm:text-3xl dark:text-white">
            Structured Certification Preparation
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
            Everything you need to practice effectively, check your reasoning, and track your
            readiness.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:mt-8 md:grid-cols-6">
          {FEATURES.map((item, idx) => {
            const Icon = item.icon;
            const spanClass = idx < 2 ? 'md:col-span-3' : 'md:col-span-2';
            return (
              <div
                key={item.number}
                className={`${spanClass} rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 sm:p-6 dark:border-slate-800 dark:bg-navy-900 dark:hover:border-slate-700`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-aws-orange-text tabular-nums dark:text-aws-orange">
                    {item.number}
                  </span>
                  <Icon
                    className="h-5 w-5 text-navy-900 dark:text-slate-200"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-3.5 text-base font-bold text-navy-900 sm:mt-4 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:mt-2 dark:text-slate-400">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
