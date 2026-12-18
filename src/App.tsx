import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { Game } from './pages/Game';
import { Home } from './pages/Home';
import { adService } from './services/adService';
import { scoreService } from './services/scoreService';
import { soundService } from './services/soundService';
import type { Difficulty, GameMode } from './types/game';

export default function App() {
  const initialSettings = scoreService.getSettings();

  const [view, setView] = useState<'home' | 'game'>('home');
  const [difficulty, setDifficulty] = useState<Difficulty>(initialSettings.difficulty);
  const [mode, setMode] = useState<GameMode>(initialSettings.mode);
  const [muted, setMuted] = useState<boolean>(initialSettings.muted);
  const [autoFire, setAutoFire] = useState<boolean>(initialSettings.autoFire);

  useEffect(() => {
    adService.configureH5Ads(muted);
  }, [muted]);

  const handleChangeDifficulty = (next: Difficulty) => {
    setDifficulty(next);
    scoreService.saveSettings({ difficulty: next });
  };

  const handleChangeMode = (next: GameMode) => {
    setMode(next);
    scoreService.saveSettings({ mode: next });
  };

  const handleToggleMute = () => {
    const nextMuted = soundService.toggleMute();
    setMuted(nextMuted);
  };

  const handleToggleAutoFire = () => {
    const next = !autoFire;
    setAutoFire(next);
    scoreService.saveSettings({ autoFire: next });
  };

  const handleStartGame = (modeOverride?: GameMode) => {
    if (modeOverride) {
      handleChangeMode(modeOverride);
    }
    setView('game');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleScrollToSection = (sectionId: string) => {
    if (view !== 'home') {
      setView('home');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090D16] text-slate-100">
      <Header
        inGame={view === 'game'}
        onNavigateHome={() => setView('home')}
        onScrollToSection={handleScrollToSection}
        onPlayNow={() => handleStartGame()}
      />

      <div className="flex-1">
        {view === 'home' ? (
          <Home
            difficulty={difficulty}
            mode={mode}
            muted={muted}
            onChangeDifficulty={handleChangeDifficulty}
            onChangeMode={handleChangeMode}
            onToggleMute={handleToggleMute}
            onStartGame={handleStartGame}
          />
        ) : (
          <Game
            difficulty={difficulty}
            mode={mode}
            muted={muted}
            autoFire={autoFire}
            onToggleMute={handleToggleMute}
            onToggleAutoFire={handleToggleAutoFire}
            onReturnHome={() => setView('home')}
          />
        )}
      </div>

      <footer className="border-t border-slate-800/70 py-5 px-4 sm:px-6 text-center text-xs text-slate-500">
        Orbital Arcade · Local progress saved in your browser
      </footer>
    </div>
  );
}
