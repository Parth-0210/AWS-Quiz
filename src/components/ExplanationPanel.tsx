import { AlertCircle, CheckCircle2, ExternalLink, Info, XCircle } from 'lucide-react';
import type { Question } from '../types/quiz';
import { getSubmissionEvaluation } from '../utils/quizLogic';

interface ExplanationPanelProps {
  question: Question;
  selectedLabels?: string[];
  isCorrect?: boolean;
  showStatusBanner?: boolean;
}

export function ExplanationPanel({
  question,
  selectedLabels = [],
  isCorrect,
  showStatusBanner = true,
}: ExplanationPanelProps) {
  const isAnswered = typeof isCorrect === 'boolean' && selectedLabels.length > 0;
  const evaluation = isAnswered
    ? getSubmissionEvaluation(question, selectedLabels)
    : null;
  const isPartial = evaluation?.scoreFraction === 0.5;

  return (
    <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 transition-colors sm:p-6 dark:border-slate-700 dark:bg-navy-800/60">
      {showStatusBanner && isAnswered && (
        <div
          className={`mb-5 flex flex-wrap items-center justify-between gap-2.5 rounded-lg border px-4 py-3 ${
            isCorrect
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200'
              : isPartial
                ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-200'
                : 'border-red-200 bg-red-50 text-red-900 dark:border-red-800/70 dark:bg-red-950/50 dark:text-red-200'
          }`}
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-2.5">
            {isCorrect ? (
              <CheckCircle2
                className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400"
                aria-hidden="true"
              />
            ) : isPartial ? (
              <AlertCircle
                className="h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400"
                aria-hidden="true"
              />
            ) : (
              <XCircle
                className="h-5 w-5 shrink-0 text-red-700 dark:text-red-400"
                aria-hidden="true"
              />
            )}
            <span className="text-sm font-bold tracking-tight">
              {isCorrect
                ? 'Correct Answer'
                : isPartial
                  ? `Partially Correct (${evaluation?.correctSelectionsCount ?? 1} of ${question.requiredSelections} correct)`
                  : 'Incorrect Selection'}
            </span>
          </div>
          <div className="font-mono text-xs font-medium tabular-nums">
            <span>Selected: {selectedLabels.slice().sort().join(', ')}</span>
            <span className="mx-2 opacity-50">·</span>
            <span>Correct: {question.correctAnswers.join(', ')}</span>
          </div>
        </div>
      )}

      {question.latestUpdate && (
        <div className="mb-5 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
            aria-hidden="true"
          />
          <div className="min-w-0 break-words">
            <span className="font-semibold">Latest update: </span>
            <span>{question.latestUpdate}</span>
          </div>
        </div>
      )}

      <div className="space-y-5">
        {question.whyCorrect.length > 0 && (
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Why This Answer
            </h3>
            <ul className="mt-2 space-y-2 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {question.whyCorrect.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600 dark:bg-emerald-400"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 break-words">{point}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {question.whyNotOthers.length > 0 && (
          <section className="border-t border-slate-200 pt-4 dark:border-slate-700">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Why Not The Others
            </h3>
            <ul className="mt-2 space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {question.whyNotOthers.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400 dark:bg-slate-500"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 break-words">{point}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
          {question.keywords.length > 0 && (
            <div className="min-w-0 break-words text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              <span className="font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Key concepts:{' '}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {question.keywords.join(' · ')}
              </span>
            </div>
          )}

          {question.referenceUrls.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {question.referenceUrls.map((url, idx) => (
                <a
                  key={idx}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 py-2 text-xs font-semibold text-navy-900 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-aws-orange-text hover:decoration-aws-orange-text dark:text-slate-200 dark:decoration-slate-600 dark:hover:text-aws-orange dark:hover:decoration-aws-orange"
                >
                  <span>AWS Documentation{question.referenceUrls.length > 1 ? ` ${idx + 1}` : ''}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
