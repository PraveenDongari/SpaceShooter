interface HeaderProps {
  inGame: boolean;
  onNavigateHome: () => void;
  onScrollToSection: (sectionId: string) => void;
  onPlayNow: () => void;
}

export function Header({
  inGame,
  onNavigateHome,
  onScrollToSection,
  onPlayNow,
}: HeaderProps) {
  return (
    <header className="w-full border-b border-slate-800/80 bg-[#090d16]/95 backdrop-blur-sm">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={onNavigateHome}
          className="font-display text-2xl font-bold tracking-tight text-slate-100 hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 text-left"
        >
          Orbital Arcade
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        {!inGame ? (
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <button
              type="button"
              onClick={() => onScrollToSection('play-section')}
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Space Shooter
            </button>
            <button
              type="button"
              onClick={() => onScrollToSection('daily-section')}
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Daily Challenge
            </button>
            <button
              type="button"
              onClick={() => onScrollToSection('scores-section')}
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Achievements
            </button>
            <button
              type="button"
              onClick={() => onScrollToSection('catalog-section')}
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Upcoming Games
            </button>
          </nav>
        ) : (
          <div className="hidden md:flex items-center gap-3 text-sm text-slate-400 whitespace-nowrap shrink-0">
            <span>Space Shooter</span>
          </div>
        )}

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {inGame ? (
            <button
              type="button"
              onClick={onNavigateHome}
              className="px-4 py-1.5 text-sm font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Return Home
            </button>
          ) : (
            <button
              type="button"
              onClick={onPlayNow}
              className="px-4 py-1.5 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Play Now
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
