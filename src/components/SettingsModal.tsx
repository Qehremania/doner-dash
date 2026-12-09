import { useGameStore } from '../store/gameStore';
import type { AudioManager } from '../game/AudioManager';
import type { GameEngine } from '../game/GameEngine';

interface SettingsModalProps {
  stageRef: React.RefObject<HTMLDivElement | null>;
  audioRef: React.MutableRefObject<AudioManager>;
  engineRef: React.MutableRefObject<GameEngine | null>;
  onClose: () => void;
}

export function SettingsModal({
  stageRef,
  audioRef,
  engineRef,
  onClose,
}: SettingsModalProps) {
  const musicVolume = useGameStore((s) => s.musicVolume);
  const sfxVolume = useGameStore((s) => s.sfxVolume);
  const setVolumes = useGameStore((s) => s.setVolumes);

  const handleToggleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'audio' | 'bg' | 'kebabRun' | 'chefRun'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (kind === 'audio') {
      audioRef.current.setBgmUrl(url);
    } else {
      engineRef.current?.setCustomImage(kind, url);
    }
  };

  return (
    <div className="overlay-backdrop">
      <div className="panel-card">
        <h2 className="game-title" style={{ fontSize: 'clamp(28px, 4vw, 42px)' }}>
          AYARLAR & MOD
        </h2>

        <div className="settings-box">
          <div className="slider-row">
            <span>🎵 Musiqi Səsi: {Math.round(musicVolume * 100)}%</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={musicVolume}
              onChange={(e) => setVolumes(parseFloat(e.target.value), sfxVolume)}
            />
          </div>

          <div className="slider-row">
            <span>🔊 Efekt (SFX) Səsi: {Math.round(sfxVolume * 100)}%</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={sfxVolume}
              onChange={(e) => setVolumes(musicVolume, parseFloat(e.target.value))}
            />
          </div>

          <div style={{ marginTop: 12 }}>
            <button type="button" className="btn-secondary" onClick={handleToggleFullscreen}>
              ⛶ TAM EKRAN (FULLSCREEN)
            </button>
          </div>

          <div style={{ marginTop: 14, fontSize: 12, fontWeight: 900 }}>
            XÜSUSİ FAYL YÜKLƏ (TEST / MODDING):
          </div>
          <div className="modding-row">
            <label>
              🎵 MP3/MP4
              <input
                type="file"
                accept="audio/*,video/*"
                hidden
                onChange={(e) => handleFileUpload(e, 'audio')}
              />
            </label>
            <label>
              🖼️ Fon Şəkli
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => handleFileUpload(e, 'bg')}
              />
            </label>
            <label>
              🥙 Kebab Sheet
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => handleFileUpload(e, 'kebabRun')}
              />
            </label>
            <label>
              👨🏻‍🍳 Şef Sheet
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => handleFileUpload(e, 'chefRun')}
              />
            </label>
          </div>
        </div>

        <button type="button" className="btn-primary" onClick={onClose}>
          TAMAM
        </button>
      </div>
    </div>
  );
}