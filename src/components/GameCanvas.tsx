import { useEffect, useRef } from 'react';
import { GameEngine, GAME_W, GAME_H } from '../game/GameEngine';
import { AudioManager } from '../game/AudioManager';
import { SKINS } from '../game/data/skins';
import { useGameStore } from '../store/gameStore';

interface GameCanvasProps {
  audioRef: React.MutableRefObject<AudioManager>;
  engineRef: React.MutableRefObject<GameEngine | null>;
}

export function GameCanvas({ audioRef, engineRef }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phase = useGameStore((s) => s.phase);
  const runNonce = useGameStore((s) => s.runNonce);
  const selectedSkin = useGameStore((s) => s.selectedSkin);
  const upgrades = useGameStore((s) => s.upgrades);
  const syncHud = useGameStore((s) => s.syncHud);
  const finishRun = useGameStore((s) => s.finishRun);
  const togglePause = useGameStore((s) => s.togglePause);
  const startRun = useGameStore((s) => s.startRun);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, audioRef.current, {
      onHudUpdate: syncHud,
      onGameOver: finishRun,
      onPauseToggle: togglePause,
      onQuickRestart: startRun,
    });

    engine.attachInput(canvas);
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [audioRef, engineRef, finishRun, startRun, syncHud, togglePause]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (phase === 'PLAYING' && runNonce > 0) {
      const skin = SKINS.find((s) => s.id === selectedSkin) ?? SKINS[0];
      engine.startNewRun(skin, upgrades);
    } else if (phase === 'PAUSED') {
      engine.setPaused(true);
    } else if (phase === 'MENU') {
      engine.stopToMenu();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runNonce]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (phase === 'PAUSED') {
      engine.setPaused(true);
    } else if (phase === 'PLAYING') {
      engine.setPaused(false);
    }
  }, [phase, engineRef]);

  return (
    <canvas
      ref={canvasRef}
      className="game-canvas"
      width={GAME_W}
      height={GAME_H}
    />
  );
}