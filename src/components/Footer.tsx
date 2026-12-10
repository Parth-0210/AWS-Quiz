export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white transition-colors dark:border-slate-800 dark:bg-navy-900">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] text-center text-xs text-slate-600 sm:flex-row sm:px-6 sm:text-left sm:text-[13px] dark:text-slate-400">
        <p className="font-medium text-slate-700 dark:text-slate-300">
          Made by a student
        </p>
        <p className="leading-relaxed">
          Not affiliated with, endorsed by, or sponsored by AWS.
        </p>
      </div>
    </footer>
  );
}
