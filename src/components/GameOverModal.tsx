import { useEffect, useState } from 'react';
import { SPRITE_MANIFEST } from '../game/data/spriteManifest';
import { useGameStore } from '../store/gameStore';

export function GameOverModal() {
  const phase = useGameStore((s) => s.phase);
  const defeatReason = useGameStore((s) => s.defeatReason);
  const distance = useGameStore((s) => s.distance);
  const runCoins = useGameStore((s) => s.runCoins);
  const bestDistance = useGameStore((s) => s.bestDistance);
  const startRun = useGameStore((s) => s.startRun);
  const goToMenu = useGameStore((s) => s.goToMenu);

  const [catchFrame, setCatchFrame] = useState(0);

  const catchSheet = SPRITE_MANIFEST.chefCatch;
  const totalFrames = catchSheet?.frameCount ?? 8;

  useEffect(() => {
    if (phase !== 'GAMEOVER') return;
    setCatchFrame(0);
    const id = window.setInterval(() => {
      setCatchFrame((prev) => (prev + 1) % totalFrames);
    }, 110);
    return () => window.clearInterval(id);
  }, [phase, totalFrames]);

  if (phase !== 'GAMEOVER') return null;

  const bgPosX = totalFrames > 1 ? (catchFrame / (totalFrames - 1)) * 100 : 0;

  return (
    <div className="overlay-backdrop">
      <div className="panel-card">
        <h2 className="game-title">GAME OVER!</h2>

        {catchSheet ? (
          <div
            aria-label="Chef catches Doner"
            style={{
              width: 150,
              height: 150,
              margin: '6px auto',
              backgroundImage: `url(${catchSheet.src})`,
              backgroundSize: `${totalFrames * 100}% 100%`,
              backgroundPosition: `${bgPosX}% 0%`,
              backgroundRepeat: 'no-repeat',
            }}
          />
        ) : (
          <div style={{ fontSize: 48, margin: '6px 0' }}>👨🏻‍🍳 🤝 🌯</div>
        )}

        <div className="subtitle">
          {defeatReason === 'chef'
            ? 'Şef dönərini tutdu!'
            : 'Maneələr səni ləngitdi və şef yetişdi!'}
          <br />
          Məsafə: <b>{distance} m</b> (Best: {bestDistance} m) · Qazanc: <b>+{runCoins} ₺</b>
        </div>

        <button type="button" className="btn-primary" onClick={startRun}>
          ↻ TRY AGAIN (SPACE / ENTER)
        </button>
        <button type="button" className="btn-secondary" onClick={goToMenu}>
          MENYU & BAZAR
        </button>
      </div>
    </div>
  );
}