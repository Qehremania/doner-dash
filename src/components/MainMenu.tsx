import { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { ShopModal } from './ShopModal';
import { SettingsModal } from './SettingsModal';
import type { AudioManager } from '../game/AudioManager';
import type { GameEngine } from '../game/GameEngine';

interface MainMenuProps {
  stageRef: React.RefObject<HTMLDivElement | null>;
  audioRef: React.MutableRefObject<AudioManager>;
  engineRef: React.MutableRefObject<GameEngine | null>;
}

export function MainMenu({ stageRef, audioRef, engineRef }: MainMenuProps) {
  const [modal, setModal] = useState<'none' | 'shop' | 'settings'>('none');
  const phase = useGameStore((s) => s.phase);
  const bank = useGameStore((s) => s.bank);
  const bestDistance = useGameStore((s) => s.bestDistance);
  const muted = useGameStore((s) => s.muted);
  const startRun = useGameStore((s) => s.startRun);
  const toggleMute = useGameStore((s) => s.toggleMute);

  if (phase !== 'MENU') return null;

  if (modal === 'shop') {
    return <ShopModal onClose={() => setModal('none')} />;
  }

  if (modal === 'settings') {
    return (
      <SettingsModal
        stageRef={stageRef}
        audioRef={audioRef}
        engineRef={engineRef}
        onClose={() => setModal('none')}
      />
    );
  }

  return (
    <div className="overlay-backdrop">
      <div className="panel-card">
        <h1 className="game-title">DONER DASH!</h1>
        <div className="bank-tag">
          BANK: {bank} ₺ &nbsp;|&nbsp; BEST: {bestDistance} m
        </div>
        <div className="subtitle">
          İstanbul küçələrində qaç, Ayran & Çili boost-ları tut və qəzəbli şefdən qurtul!
        </div>

        <div>
          <button type="button" className="btn-primary" onClick={startRun}>
            ▶ START RUNNING
          </button>
          <button type="button" className="btn-secondary" onClick={() => setModal('shop')}>
            🛒 BAZAR
          </button>
          <button type="button" className="btn-secondary" onClick={() => setModal('settings')}>
            ⚙ AYARLAR
          </button>
          <button type="button" className="btn-secondary" onClick={toggleMute}>
            {muted ? '🔇 MUTE' : '🔊 SOUND ON'}
          </button>
        </div>

        <div className="controls-hint">
          PC: <b>WASD / ↑ / Space</b> = Tullanma (x2) · <b>S / ↓</b> = Sürüşmə & Sürətli Düşmə · <b>P / Esc</b> = Pauza
          <br />
          Mobil: <b>Tap</b> = Tullanma (x2) · <b>Swipe Down</b> = Sürüşmə
        </div>
      </div>
    </div>
  );
}