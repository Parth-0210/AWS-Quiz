import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import type { AppScreen, ThemeMode } from '../types/quiz';
import { LOGO_URL } from '../utils/quizLogic';

interface HeaderProps {
  screen: AppScreen;
  theme: ThemeMode;
  hasInProgressSession: boolean;
  hasCompletedSession: boolean;
  onToggleTheme: () => void;
  onNavigateLanding: () => void;
  onResumeOrStartQuiz: () => void;
  onNavigateResults: () => void;
  onOpenEndModal: () => void;
}

export function Header({
  screen,
  theme,
  hasInProgressSession,
  hasCompletedSession,
  onToggleTheme,
  onNavigateLanding,
  onResumeOrStartQuiz,
  onNavigateResults,
  onOpenEndModal,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (action: () => void) => {
    setMobileMenuOpen(false);
    action();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 pt-[env(safe-area-inset-top)] text-slate-900 backdrop-blur-sm transition-colors dark:border-slate-800 dark:bg-navy-900/95 dark:text-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:gap-8 sm:px-6">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => handleNavClick(onNavigateLanding)}
          className="flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-lg py-1 text-left whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange"
        >
          <img
            src={LOGO_URL}
            alt="AWS CLF-C02 Practice Quiz"
            className="h-9 w-auto object-contain sm:h-10"
          />
          <span className="hidden text-sm font-bold tracking-tight text-navy-900 sm:inline sm:text-base dark:text-white">
            CLF-C02 Practice
          </span>
        </button>

        {/* Desktop Nav Links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-5 md:flex">
          <button
            type="button"
            onClick={() => handleNavClick(onNavigateLanding)}
            className={`inline-flex min-h-[44px] shrink-0 items-center px-2 text-sm font-semibold whitespace-nowrap transition-colors ${
              screen === 'landing'
                ? 'text-aws-orange-text dark:text-aws-orange'
                : 'text-slate-600 hover:text-navy-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNavClick(onResumeOrStartQuiz)}
            className={`inline-flex min-h-[44px] shrink-0 items-center px-2 text-sm font-semibold whitespace-nowrap transition-colors ${
              screen === 'quiz'
                ? 'text-aws-orange-text dark:text-aws-orange'
                : 'text-slate-600 hover:text-navy-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Practice Quiz
          </button>
          {hasCompletedSession && (
            <button
              type="button"
              onClick={() => handleNavClick(onNavigateResults)}
              className={`inline-flex min-h-[44px] shrink-0 items-center px-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                screen === 'results'
                  ? 'text-aws-orange-text dark:text-aws-orange'
                  : 'text-slate-600 hover:text-navy-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Results
            </button>
          )}
        </nav>

        {/* Right Controls: Theme Toggle + Primary Action + Mobile Menu Toggle */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors active:bg-slate-200 hover:border-slate-300 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange dark:border-slate-700 dark:bg-navy-800 dark:text-slate-200 dark:active:bg-navy-700 dark:hover:border-slate-600 dark:hover:bg-navy-700"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-aws-orange" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-navy-900" aria-hidden="true" />
            )}
          </button>

          {screen === 'quiz' ? (
            <button
              type="button"
              onClick={() => handleNavClick(onOpenEndModal)}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 whitespace-nowrap transition-colors active:bg-slate-100 hover:border-red-400 hover:text-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange sm:px-4 sm:text-sm dark:border-slate-700 dark:bg-navy-800 dark:text-white dark:active:bg-navy-700 dark:hover:border-red-400 dark:hover:text-red-300"
            >
              End Quiz
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNavClick(onResumeOrStartQuiz)}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg bg-aws-orange px-3.5 py-2 text-xs font-bold text-navy-950 whitespace-nowrap transition-colors active:bg-aws-orange-hover hover:bg-aws-orange-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-900 sm:px-4 sm:text-sm dark:focus-visible:ring-white"
            >
              {hasInProgressSession ? 'Resume Quiz' : 'Get Started'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors active:bg-slate-100 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-aws-orange md:hidden dark:border-slate-700 dark:bg-navy-800 dark:text-slate-200 dark:active:bg-navy-700 dark:hover:bg-navy-700"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white py-3 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] md:hidden dark:border-slate-800 dark:bg-navy-900"
        >
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => handleNavClick(onNavigateLanding)}
              className={`flex min-h-[48px] items-center rounded-lg px-3.5 py-2.5 text-left text-sm font-semibold transition-colors active:bg-slate-100 dark:active:bg-navy-700 ${
                screen === 'landing'
                  ? 'bg-slate-100 text-aws-orange-text dark:bg-navy-800 dark:text-aws-orange'
                  : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-navy-800'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNavClick(onResumeOrStartQuiz)}
              className={`flex min-h-[48px] items-center rounded-lg px-3.5 py-2.5 text-left text-sm font-semibold transition-colors active:bg-slate-100 dark:active:bg-navy-700 ${
                screen === 'quiz'
                  ? 'bg-slate-100 text-aws-orange-text dark:bg-navy-800 dark:text-aws-orange'
                  : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-navy-800'
              }`}
            >
              Practice Quiz
            </button>
            {hasCompletedSession && (
              <button
                type="button"
                onClick={() => handleNavClick(onNavigateResults)}
                className={`flex min-h-[48px] items-center rounded-lg px-3.5 py-2.5 text-left text-sm font-semibold transition-colors active:bg-slate-100 dark:active:bg-navy-700 ${
                  screen === 'results'
                    ? 'bg-slate-100 text-aws-orange-text dark:bg-navy-800 dark:text-aws-orange'
                    : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-navy-800'
                }`}
              >
                Results
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
