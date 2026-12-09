import { useGameStore } from '../store/gameStore';

export function Hud() {
  const phase = useGameStore((s) => s.phase);
  const distance = useGameStore((s) => s.distance);
  const runCoins = useGameStore((s) => s.runCoins);
  const combo = useGameStore((s) => s.combo);
  const chefDanger = useGameStore((s) => s.chefDanger);
  const activePowers = useGameStore((s) => s.activePowers);
  const muted = useGameStore((s) => s.muted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const togglePause = useGameStore((s) => s.togglePause);

  if (phase !== 'PLAYING' && phase !== 'PAUSED') return null;

  const dangerColor =
    chefDanger > 75 ? '#e94b35' : chefDanger > 45 ? '#ffca45' : '#71df72';

  return (
    <div className="hud-layer">
      <div className="hud-pill">
        <div>DISTANCE: {distance} m</div>
        <div>
          COINS: {runCoins} ₺{' '}
          {combo > 1 && <span style={{ color: '#ffca45' }}>x{combo} COMBO</span>}
        </div>
      </div>

      <div className="chase-box">
        <div>👨🏻‍🍳 CHEF DANGER</div>
        <div className="chase-bar">
          <div
            className="chase-fill"
            style={{
              width: `${Math.max(4, Math.min(100, chefDanger))}%`,
              backgroundColor: dangerColor,
            }}
          />
        </div>
        {activePowers.length > 0 && (
          <div className="power-hud">
            {activePowers.map((p) => (
              <div key={p.id} className="power-badge">
                <div>{p.label}</div>
                <div className="power-meter">
                  <div
                    className="power-meter-fill"
                    style={{ width: `${Math.max(0, Math.min(100, p.remainingRatio * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="hud-btns">
        <button
          type="button"
          className="btn-small btn-secondary"
          onClick={toggleMute}
          title="Səsi aç/bağla"
        >
          {muted ? '🔇' : '🔊'}
        </button>
        <button
          type="button"
          className="btn-small btn-secondary"
          onClick={togglePause}
          title="Pauza (P / Esc)"
        >
          Ⅱ
        </button>
      </div>
    </div>
  );
}