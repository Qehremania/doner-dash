import { useState } from 'react';
import { SKINS } from '../game/data/skins';
import { UPGRADES, getUpgradeCost } from '../game/data/upgrades';
import { useGameStore } from '../store/gameStore';

interface ShopModalProps {
  onClose: () => void;
}

export function ShopModal({ onClose }: ShopModalProps) {
  const [tab, setTab] = useState<'skins' | 'upgrades'>('skins');
  const bank = useGameStore((s) => s.bank);
  const unlockedSkins = useGameStore((s) => s.unlockedSkins);
  const selectedSkin = useGameStore((s) => s.selectedSkin);
  const upgrades = useGameStore((s) => s.upgrades);
  const selectOrBuySkin = useGameStore((s) => s.selectOrBuySkin);
  const buyUpgrade = useGameStore((s) => s.buyUpgrade);

  return (
    <div className="overlay-backdrop">
      <div className="panel-card">
        <h2 className="game-title" style={{ fontSize: 'clamp(28px, 4vw, 42px)' }}>
          BAZAR & UPGRADE
        </h2>
        <div className="bank-tag">BANK: {bank} ₺</div>

        <div className="tabs-row">
          <button
            type="button"
            className={tab === 'skins' ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setTab('skins')}
          >
            🥙 SKINLƏR
          </button>
          <button
            type="button"
            className={tab === 'upgrades' ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setTab('upgrades')}
          >
            ⚡ UPGRADELƏR
          </button>
        </div>

        {tab === 'skins' ? (
          <div className="shop-grid">
            {SKINS.map((skin) => {
              const isUnlocked = unlockedSkins.includes(skin.id);
              const isSelected = selectedSkin === skin.id;
              const canAfford = bank >= skin.cost;

              return (
                <div
                  key={skin.id}
                  className={`item-card ${isSelected ? 'active' : ''}`}
                >
                  <div className="item-top">
                    <span className="item-icon">{skin.icon}</span>
                    <div>
                      <div className="item-title">{skin.name}</div>
                      <span className="item-perk">{skin.perkLabel}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={isSelected ? 'btn-secondary' : 'btn-primary'}
                    disabled={!isUnlocked && !canAfford}
                    onClick={() => selectOrBuySkin(skin.id)}
                  >
                    {isSelected
                      ? 'SEÇİLİB ✓'
                      : isUnlocked
                      ? 'SEÇ'
                      : `AL (${skin.cost} ₺)`}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="shop-grid">
            {UPGRADES.map((upg) => {
              const lvl = upgrades[upg.id];
              const isMax = lvl >= upg.maxLevel;
              const cost = getUpgradeCost(upg, lvl);
              const canAfford = bank >= cost;

              return (
                <div key={upg.id} className="item-card">
                  <div className="item-top">
                    <span className="item-icon">{upg.icon}</span>
                    <div>
                      <div className="item-title">
                        {upg.name} (Lv.{lvl}/{upg.maxLevel})
                      </div>
                      <div style={{ fontSize: 11, fontWeight: 700 }}>{upg.description}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={isMax || !canAfford}
                    onClick={() => buyUpgrade(upg.id)}
                  >
                    {isMax ? 'MAKSIMUM ✓' : `ARTIR (${cost} ₺)`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <button type="button" className="btn-secondary" onClick={onClose}>
          GERİ QAYIT
        </button>
      </div>
    </div>
  );
}