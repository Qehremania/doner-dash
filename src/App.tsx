import { useEffect, useRef } from 'react';
import { AudioManager } from './game/AudioManager';
import type { GameEngine } from './game/GameEngine';
import { useGameStore } from './store/gameStore';
import { GameCanvas } from './components/GameCanvas';
import { Hud } from './components/Hud';
import { MainMenu } from './components/MainMenu';
import { PauseModal } from './components/PauseModal';
import { GameOverModal } from './components/GameOverModal';

export function App() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<AudioManager>(new AudioManager());
  const engineRef = useRef<GameEngine | null>(null);

  const musicVolume = useGameStore((s) => s.musicVolume);
  const sfxVolume = useGameStore((s) => s.sfxVolume);
  const muted = useGameStore((s) => s.muted);

  useEffect(() => {
    audioRef.current.configure(musicVolume, sfxVolume, muted);
  }, [musicVolume, sfxVolume, muted]);

  return (
    <div className="app-wrap">
      <div ref={stageRef} className="game-stage">
        <GameCanvas audioRef={audioRef} engineRef={engineRef} />
        <Hud />
        <MainMenu stageRef={stageRef} audioRef={audioRef} engineRef={engineRef} />
        <PauseModal />
        <GameOverModal />
      </div>
    </div>
  );
}

export default App;