import rawQuestions from '../data/questions.json';
import type {
  Question,
  QuizHistoryEntry,
  QuizSession,
  QuizStatistics,
  ThemeMode,
} from '../types/quiz';

export const QUESTIONS: Question[] = (rawQuestions as Question[]).map((q) => ({
  id: q.id,
  number: q.number,
  question: q.question,
  options: q.options,
  correctAnswers: q.correctAnswers,
  isMultiSelect: q.isMultiSelect,
  requiredSelections: q.requiredSelections,
  latestUpdate: q.latestUpdate,
  keywords: q.keywords,
  whyCorrect: q.whyCorrect,
  whyNotOthers: q.whyNotOthers,
  referenceUrls: q.referenceUrls,
}));

export const QUESTIONS_BY_ID: ReadonlyMap<number, Question> = new Map(
  QUESTIONS.map((q) => [q.id, q])
);

export const LOGO_URL = '/logo-transparent.png';

const LEGACY_SHARED_SESSION_KEY = 'aws_clf_c02_quiz_session_v1';
const ACTIVE_USER_ID_KEY = 'aws_clf_c02_active_uid_v2';
const THEME_STORAGE_KEY = 'aws_clf_c02_theme_v1';

// Internal per-question marking weight (kept strictly internal; never displayed in UI)
const QUESTION_WEIGHT_CENTS = 1538;

function getUserSessionKey(userId: string): string {
  return `aws_clf_c02_u_${userId}_session_v2`;
}

function getUserHistoryKey(userId: string): string {
  return `aws_clf_c02_u_${userId}_history_v2`;
}

export function generateUniqueUserId(): string {
  if (typeof crypto !== 'undefined') {
    if (typeof crypto.randomUUID === 'function') {
      return `usr_${crypto.randomUUID()}`;
    }
    if (typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      return `usr_${hex}`;
    }
  }
  return `usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

export function purgeLegacySharedStorage(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(LEGACY_SHARED_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getOrCreateActiveUserId(): string {
  purgeLegacySharedStorage();
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const existing = window.localStorage.getItem(ACTIVE_USER_ID_KEY);
      if (existing && /^usr_[a-zA-Z0-9_-]{8,}$/.test(existing)) {
        return existing;
      }
      const freshId = generateUniqueUserId();
      window.localStorage.setItem(ACTIVE_USER_ID_KEY, freshId);
      return freshId;
    }
  } catch {
    // Fallback to ephemeral in-session ID if localStorage is blocked
  }
  return generateUniqueUserId();
}

export function rotateToNewUserId(): string {
  purgeLegacySharedStorage();
  const nextId = generateUniqueUserId();
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ACTIVE_USER_ID_KEY, nextId);
    }
  } catch {
    // Ignore storage errors
  }
  return nextId;
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function createNewSession(ownerUserId: string): QuizSession {
  const questionOrder = shuffleArray(QUESTIONS.map((q) => q.id));
  const uniqueSuffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);

  return {
    sessionId: `${Date.now()}-${uniqueSuffix}`,
    ownerUserId,
    startedAt: Date.now(),
    endedAt: null,
    status: 'in_progress',
    questionOrder,
    currentIndex: 0,
    submittedAnswers: {},
    draftSelections: {},
    markedForReview: {},
    skippedQuestions: {},
  };
}

export interface AnswerEvaluation {
  isCorrect: boolean;
  scoreFraction: number; // 1 for full credit, 0.5 for Select TWO with 1 correct, 0 otherwise
  correctSelectionsCount: number;
}

export function evaluateAnswerDetails(
  question: Question,
  selectedLabels: string[]
): AnswerEvaluation {
  const uniqueSelected = [...new Set(selectedLabels)];
  const correctSet = new Set(question.correctAnswers);
  const correctSelectionsCount = uniqueSelected.filter((l) => correctSet.has(l)).length;

  // Select TWO partial marking rule
  if (question.isMultiSelect && question.requiredSelections === 2) {
    if (uniqueSelected.length === 0 || uniqueSelected.length > 2) {
      return {
        isCorrect: false,
        scoreFraction: 0,
        correctSelectionsCount: 0,
      };
    }

    if (correctSelectionsCount === 2 && uniqueSelected.length === 2) {
      return {
        isCorrect: true,
        scoreFraction: 1,
        correctSelectionsCount: 2,
      };
    }

    if (correctSelectionsCount === 1) {
      return {
        isCorrect: false,
        scoreFraction: 0.5,
        correctSelectionsCount: 1,
      };
    }

    return {
      isCorrect: false,
      scoreFraction: 0,
      correctSelectionsCount: 0,
    };
  }

  // Standard single-select or other multi-select: exact match required
  const normalizedSelected = [...uniqueSelected].sort();
  const normalizedCorrect = [...new Set(question.correctAnswers)].sort();
  const exactMatch =
    normalizedSelected.length === normalizedCorrect.length &&
    normalizedSelected.every((label, index) => label === normalizedCorrect[index]);

  return {
    isCorrect: exactMatch,
    scoreFraction: exactMatch ? 1 : 0,
    correctSelectionsCount,
  };
}

export function evaluateAnswer(question: Question, selectedLabels: string[]): boolean {
  return evaluateAnswerDetails(question, selectedLabels).isCorrect;
}

export function getSubmissionEvaluation(
  question: Question,
  selectedLabels: string[]
): AnswerEvaluation {
  return evaluateAnswerDetails(question, selectedLabels);
}

export function formatSelectionWord(count: number): string {
  const words: Record<number, string> = {
    2: 'TWO',
    3: 'THREE',
    4: 'FOUR',
    5: 'FIVE',
  };
  return words[count] ?? String(count);
}

export function formatMarks(marks: number): string {
  return marks.toFixed(2);
}

export function formatPercentage(value: number): string {
  return `${value.toFixed(2)}%`;
}

export function calculateStatistics(session: QuizSession): QuizStatistics {
  const totalQuestions = session.questionOrder.length || QUESTIONS.length;
  let correctCount = 0;
  let partialCount = 0;
  let wrongCount = 0;
  let markedCount = 0;
  let skippedCount = 0;
  let earnedCents = 0;

  for (const qId of session.questionOrder) {
    const submission = session.submittedAnswers[qId];
    if (submission) {
      const question = QUESTIONS_BY_ID.get(qId);
      const evaluation = question
        ? evaluateAnswerDetails(question, submission.selectedLabels)
        : {
            isCorrect: submission.isCorrect,
            scoreFraction:
              typeof submission.scoreFraction === 'number'
                ? submission.scoreFraction
                : submission.isCorrect
                  ? 1
                  : 0,
            correctSelectionsCount: 0,
          };

      if (evaluation.scoreFraction === 1) {
        correctCount++;
      } else if (evaluation.scoreFraction === 0.5) {
        partialCount++;
        wrongCount++;
      } else {
        wrongCount++;
      }

      earnedCents += Math.round(QUESTION_WEIGHT_CENTS * evaluation.scoreFraction);
    } else if (session.skippedQuestions?.[qId]) {
      skippedCount++;
    }

    if (session.markedForReview?.[qId]) {
      markedCount++;
    }
  }

  const attemptedCount = correctCount + wrongCount;
  const unattemptedCount = Math.max(0, totalQuestions - attemptedCount);
  const maximumCents = attemptedCount * QUESTION_WEIGHT_CENTS;

  const marksObtained = earnedCents / 100;
  const maximumMarks = maximumCents / 100;

  const accuracyPercentage =
    maximumCents > 0 ? (earnedCents / maximumCents) * 100 : 0;
  const correctPercentage =
    attemptedCount > 0 ? (correctCount / attemptedCount) * 100 : 0;
  const wrongPercentage =
    attemptedCount > 0 ? (wrongCount / attemptedCount) * 100 : 0;
  const completionPercentage =
    totalQuestions > 0 ? (attemptedCount / totalQuestions) * 100 : 0;
  const marksPercentage =
    maximumCents > 0 ? (earnedCents / maximumCents) * 100 : 0;

  return {
    totalQuestions,
    attemptedCount,
    unattemptedCount,
    correctCount,
    partialCount,
    wrongCount,
    markedCount,
    skippedCount,
    accuracyPercentage,
    correctPercentage,
    wrongPercentage,
    completionPercentage,
    marksObtained,
    maximumMarks,
    marksPercentage,
  };
}

export function loadSavedSession(userId: string): QuizSession | null {
  purgeLegacySharedStorage();
  if (!userId) return null;

  try {
    const raw = window.localStorage.getItem(getUserSessionKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<QuizSession>;
    if (
      !parsed ||
      parsed.ownerUserId !== userId ||
      !Array.isArray(parsed.questionOrder) ||
      parsed.questionOrder.length === 0 ||
      typeof parsed.currentIndex !== 'number' ||
      !parsed.submittedAnswers
    ) {
      return null;
    }
    return {
      sessionId: parsed.sessionId ?? String(Date.now()),
      ownerUserId: parsed.ownerUserId,
      startedAt: parsed.startedAt ?? Date.now(),
      endedAt: parsed.endedAt ?? null,
      status: parsed.status === 'completed' ? 'completed' : 'in_progress',
      questionOrder: parsed.questionOrder,
      currentIndex: Math.max(
        0,
        Math.min(parsed.questionOrder.length - 1, parsed.currentIndex)
      ),
      submittedAnswers: parsed.submittedAnswers,
      draftSelections: parsed.draftSelections ?? {},
      markedForReview: parsed.markedForReview ?? {},
      skippedQuestions: parsed.skippedQuestions ?? {},
    };
  } catch {
    return null;
  }
}

export function saveSession(session: QuizSession, userId: string): void {
  if (!userId || session.ownerUserId !== userId) return;
  try {
    window.localStorage.setItem(getUserSessionKey(userId), JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSavedSession(userId: string): void {
  if (!userId) return;
  try {
    window.localStorage.removeItem(getUserSessionKey(userId));
  } catch {
    // Ignore storage errors
  }
}

export function loadUserHistory(userId: string): QuizHistoryEntry[] {
  if (!userId) return [];
  try {
    const raw = window.localStorage.getItem(getUserHistoryKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is QuizHistoryEntry =>
        Boolean(entry) &&
        entry.ownerUserId === userId &&
        typeof entry.sessionId === 'string' &&
        typeof entry.endedAt === 'number'
    );
  } catch {
    return [];
  }
}

export function recordCompletedAttempt(
  session: QuizSession,
  userId: string
): QuizHistoryEntry[] {
  if (!userId || session.ownerUserId !== userId) {
    return loadUserHistory(userId);
  }
  const stats = calculateStatistics(session);
  const entry: QuizHistoryEntry = {
    sessionId: session.sessionId,
    ownerUserId: userId,
    startedAt: session.startedAt,
    endedAt: session.endedAt ?? Date.now(),
    totalQuestions: stats.totalQuestions,
    attemptedCount: stats.attemptedCount,
    correctCount: stats.correctCount,
    partialCount: stats.partialCount,
    wrongCount: stats.wrongCount,
    unattemptedCount: stats.unattemptedCount,
    accuracyPercentage: stats.accuracyPercentage,
    marksObtained: stats.marksObtained,
    maximumMarks: stats.maximumMarks,
  };

  const existing = loadUserHistory(userId).filter(
    (item) => item.sessionId !== entry.sessionId
  );
  const updated = [entry, ...existing].slice(0, 50);

  try {
    window.localStorage.setItem(getUserHistoryKey(userId), JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function clearUserHistory(userId: string): void {
  if (!userId) return;
  try {
    window.localStorage.removeItem(getUserHistoryKey(userId));
  } catch {
    // Ignore storage errors
  }
}

export function getInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export function persistTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}
