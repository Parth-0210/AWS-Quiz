export interface QuestionOption {
  label: string;
  text: string;
}

export interface Question {
  id: number;
  number: number;
  question: string;
  options: QuestionOption[];
  correctAnswers: string[];
  isMultiSelect: boolean;
  requiredSelections: number;
  latestUpdate: string | null;
  keywords: string[];
  whyCorrect: string[];
  whyNotOthers: string[];
  referenceUrls: string[];
}

export interface SubmittedAnswer {
  selectedLabels: string[];
  isCorrect: boolean;
  /** Fraction of the question's weight earned: 1 (full), 0.5 (partial on Select TWO), or 0 */
  scoreFraction?: number;
  correctSelectionsCount?: number;
  submittedAt: number;
}

export type AppScreen = 'landing' | 'quiz' | 'results';
export type ThemeMode = 'light' | 'dark';

export interface QuizSession {
  sessionId: string;
  ownerUserId: string;
  startedAt: number;
  endedAt: number | null;
  status: 'in_progress' | 'completed';
  questionOrder: number[];
  currentIndex: number;
  submittedAnswers: Record<number, SubmittedAnswer>;
  draftSelections: Record<number, string[]>;
  markedForReview: Record<number, boolean>;
  skippedQuestions: Record<number, boolean>;
}

export interface QuizHistoryEntry {
  sessionId: string;
  ownerUserId: string;
  startedAt: number;
  endedAt: number;
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  partialCount: number;
  wrongCount: number;
  unattemptedCount: number;
  accuracyPercentage: number;
  marksObtained: number;
  maximumMarks: number;
}

export interface QuizStatistics {
  totalQuestions: number;
  attemptedCount: number;
  unattemptedCount: number;
  correctCount: number;
  partialCount: number;
  wrongCount: number;
  markedCount: number;
  skippedCount: number;
  accuracyPercentage: number;
  correctPercentage: number;
  wrongPercentage: number;
  completionPercentage: number;
  marksObtained: number;
  maximumMarks: number;
  marksPercentage: number;
}
