import { useGameStore } from '../store/gameStore';

export function PauseModal() {
  const phase = useGameStore((s) => s.phase);
  const setPaused = useGameStore((s) => s.setPaused);
  const startRun = useGameStore((s) => s.startRun);
  const goToMenu = useGameStore((s) => s.goToMenu);

  if (phase !== 'PAUSED') return null;

  return (
    <div className="overlay-backdrop">
      <div className="panel-card">
        <h2 className="game-title">PAUSED</h2>
        <div className="subtitle">Nəfəsini dər. Şef hələ də acdır!</div>
        <button type="button" className="btn-primary" onClick={() => setPaused(false)}>
          ▶ RESUME
        </button>
        <button type="button" className="btn-secondary" onClick={startRun}>
          ↻ RESTART
        </button>
        <button type="button" className="btn-secondary" onClick={goToMenu}>
          MENYU
        </button>
      </div>
    </div>
  );
}