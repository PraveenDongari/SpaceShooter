import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import Phaser from 'phaser';
import { Crosshair } from 'lucide-react';
import type { Difficulty, GameHUDState, GameMode, RunSummary } from '../../types/game';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config/gameConfig';
import { SpaceShooterScene } from './scenes/SpaceShooterScene';

export interface SpaceShooterHandle {
  respawn: () => void;
}

interface SpaceShooterCanvasProps {
  runKey: number;
  difficulty: Difficulty;
  mode: GameMode;
  isPaused: boolean;
  autoFire: boolean;
  onToggleAutoFire: () => void;
  onHudUpdate: (hud: GameHUDState) => void;
  onPauseRequested: () => void;
  onRunEnded: (summary: RunSummary) => void;
}

export const SpaceShooterCanvas = forwardRef<SpaceShooterHandle, SpaceShooterCanvasProps>(
  function SpaceShooterCanvas(
    {
      runKey,
      difficulty,
      mode,
      isPaused,
      autoFire,
      onToggleAutoFire,
      onHudUpdate,
      onPauseRequested,
      onRunEnded,
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const sceneRef = useRef<SpaceShooterScene | null>(null);
    const gameRef = useRef<Phaser.Game | null>(null);

    const callbacksRef = useRef({ onHudUpdate, onPauseRequested, onRunEnded });
    callbacksRef.current = { onHudUpdate, onPauseRequested, onRunEnded };

    // Mobile virtual thumbpad state
    const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
    const [fireHeld, setFireHeld] = useState(false);
    const padVectorRef = useRef({ dx: 0, dy: 0, firing: false });
    const padCenterRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);

    useImperativeHandle(ref, () => ({
      respawn: () => {
        sceneRef.current?.respawnPlayer();
      },
    }));

    useEffect(() => {
      if (!containerRef.current) return;

      const scene = new SpaceShooterScene({
        difficulty,
        mode,
        autoFire,
        callbacks: {
          onHudUpdate: (hud) => callbacksRef.current.onHudUpdate(hud),
          onPauseRequested: () => callbacksRef.current.onPauseRequested(),
          onRunEnded: (summary) => callbacksRef.current.onRunEnded(summary),
        },
      });
      sceneRef.current = scene;

      const game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: containerRef.current,
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
        backgroundColor: '#050811',
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
        },
        physics: {
          default: 'arcade',
          arcade: {
            debug: false,
          },
        },
        scene: [scene],
      });

      gameRef.current = game;

      return () => {
        sceneRef.current = null;
        game.destroy(true);
        gameRef.current = null;
      };
    }, [runKey, difficulty, mode]);

    useEffect(() => {
      sceneRef.current?.setPaused(isPaused);
    }, [isPaused]);

    useEffect(() => {
      sceneRef.current?.setAutoFire(autoFire);
    }, [autoFire]);

    const pushPadToScene = (dx: number, dy: number, firing: boolean) => {
      padVectorRef.current = { dx, dy, firing };
      sceneRef.current?.setTouchControls(dx, dy, firing);
    };

    const handlePadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      const rect = e.currentTarget.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      padCenterRef.current = { x: cx, y: cy, pointerId: e.pointerId };
      updatePadPosition(e.clientX, e.clientY, cx, cy);
    };

    const handlePadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!padCenterRef.current || padCenterRef.current.pointerId !== e.pointerId) return;
      updatePadPosition(e.clientX, e.clientY, padCenterRef.current.x, padCenterRef.current.y);
    };

    const handlePadPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      if (padCenterRef.current?.pointerId !== e.pointerId) return;
      padCenterRef.current = null;
      setKnobOffset({ x: 0, y: 0 });
      pushPadToScene(0, 0, padVectorRef.current.firing);
    };

    const updatePadPosition = (clientX: number, clientY: number, cx: number, cy: number) => {
      const maxRadius = 38;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      setKnobOffset({ x: dx, y: dy });
      pushPadToScene(dx / maxRadius, dy / maxRadius, padVectorRef.current.firing);
    };

    const handleFireDown = (e: React.PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      setFireHeld(true);
      pushPadToScene(padVectorRef.current.dx, padVectorRef.current.dy, true);
    };

    const handleFireUp = () => {
      setFireHeld(false);
      pushPadToScene(padVectorRef.current.dx, padVectorRef.current.dy, false);
    };

    return (
      <div className="flex flex-col items-center w-full">
        <div
          ref={containerRef}
          className="touch-game-surface relative w-full max-w-[720px] aspect-[6/5] max-h-[60vh] sm:max-h-[64vh] bg-[#050811] border border-slate-800 rounded-lg overflow-hidden"
        />

        {/* Mobile / Touch Controls Bar */}
        <div className="mt-3 flex lg:hidden items-center justify-between w-full max-w-[720px] px-3 py-2 bg-[#111827] border border-slate-800 rounded-lg">
          <div
            role="application"
            aria-label="Touch movement pad"
            onPointerDown={handlePadPointerDown}
            onPointerMove={handlePadPointerMove}
            onPointerUp={handlePadPointerUp}
            onPointerCancel={handlePadPointerUp}
            className="touch-game-surface relative w-24 h-24 rounded-full bg-slate-900/90 border border-slate-700 flex items-center justify-center"
          >
            <div className="w-10 h-10 rounded-full border border-slate-700/70 pointer-events-none" />
            <div
              className="absolute w-9 h-9 rounded-full bg-sky-400/90 border border-sky-200 pointer-events-none"
              style={{
                transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
              }}
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggleAutoFire}
              className={`px-3 py-2.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors ${
                autoFire
                  ? 'bg-amber-500/15 border-amber-500/60 text-amber-300'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              {autoFire ? 'Auto-Fire On' : 'Auto-Fire Off'}
            </button>

            <button
              type="button"
              onPointerDown={handleFireDown}
              onPointerUp={handleFireUp}
              onPointerCancel={handleFireUp}
              className={`touch-game-surface flex items-center justify-center gap-1.5 w-24 h-16 rounded-lg font-semibold text-sm border whitespace-nowrap shrink-0 transition-transform ${
                fireHeld
                  ? 'bg-amber-400 text-slate-950 border-amber-300 scale-95'
                  : 'bg-amber-500 text-slate-950 border-amber-400'
              }`}
            >
              <Crosshair className="w-4 h-4" />
              <span>Fire</span>
            </button>
          </div>
        </div>
      </div>
    );
  },
);
