import { create } from 'zustand';
import { SKINS, type SkinDef } from '../game/data/skins';
import { UPGRADES, getUpgradeCost, type UpgradeId } from '../game/data/upgrades';

export type GamePhase = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';
export type DefeatReason = 'obstacles' | 'chef';

export interface ActivePowerHud {
  id: 'ayran' | 'chili' | 'shield';
  label: string;
  remainingRatio: number; // 0..1
}

export interface UpgradeLevels {
  ayranBoost: number;
  chiliBoost: number;
  magnetRadius: number;
  chefHeadstart: number;
}

interface SaveDataV1 {
  version: 1;
  bestDistance: number;
  bank: number;
  unlockedSkins: SkinDef['id'][];
  selectedSkin: SkinDef['id'];
  upgrades: UpgradeLevels;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
}

const SAVE_KEY = 'doner_dash_save_v1';

const DEFAULT_SAVE: SaveDataV1 = {
  version: 1,
  bestDistance: 0,
  bank: 0,
  unlockedSkins: ['classic'],
  selectedSkin: 'classic',
  upgrades: {
    ayranBoost: 0,
    chiliBoost: 0,
    magnetRadius: 0,
    chefHeadstart: 0,
  },
  musicVolume: 0.45,
  sfxVolume: 0.8,
  muted: false,
};

function readSave(): SaveDataV1 {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, upgrades: { ...DEFAULT_SAVE.upgrades } };
    const parsed = JSON.parse(raw) as Partial<SaveDataV1>;
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      unlockedSkins: Array.isArray(parsed.unlockedSkins) && parsed.unlockedSkins.length > 0
        ? parsed.unlockedSkins
        : ['classic'],
      upgrades: {
        ...DEFAULT_SAVE.upgrades,
        ...(parsed.upgrades ?? {}),
      },
    };
  } catch {
    return { ...DEFAULT_SAVE, upgrades: { ...DEFAULT_SAVE.upgrades } };
  }
}

function writeSave(data: SaveDataV1) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Storage bloklandıqda səssiz keç
  }
}

interface GameStore extends SaveDataV1 {
  phase: GamePhase;
  defeatReason: DefeatReason;
  distance: number;
  runCoins: number;
  combo: number;
  chefDanger: number; // 0..100
  activePowers: ActivePowerHud[];
  runNonce: number;

  startRun: () => void;
  togglePause: () => void;
  setPaused: (paused: boolean) => void;
  goToMenu: () => void;
  finishRun: (finalDistance: number, earnedCoins: number, reason: DefeatReason) => void;
  syncHud: (payload: {
    distance: number;
    runCoins: number;
    combo: number;
    chefDanger: number;
    activePowers: ActivePowerHud[];
  }) => void;

  selectOrBuySkin: (skinId: SkinDef['id']) => void;
  buyUpgrade: (upgradeId: UpgradeId) => void;
  setVolumes: (musicVolume: number, sfxVolume: number) => void;
  toggleMute: () => void;
}

const initial = readSave();

export const useGameStore = create<GameStore>((set, get) => ({
  ...initial,
  phase: 'MENU',
  defeatReason: 'obstacles',
  distance: 0,
  runCoins: 0,
  combo: 1,
  chefDanger: 18,
  activePowers: [],
  runNonce: 0,

  startRun: () =>
    set((s) => ({
      phase: 'PLAYING',
      distance: 0,
      runCoins: 0,
      combo: 1,
      chefDanger: Math.max(5, 20 - s.upgrades.chefHeadstart * 3),
      activePowers: [],
      runNonce: s.runNonce + 1,
    })),

  togglePause: () => {
    const { phase } = get();
    if (phase === 'PLAYING') set({ phase: 'PAUSED' });
    else if (phase === 'PAUSED') set({ phase: 'PLAYING' });
  },

  setPaused: (paused) => {
    const { phase } = get();
    if (paused && phase === 'PLAYING') set({ phase: 'PAUSED' });
    if (!paused && phase === 'PAUSED') set({ phase: 'PLAYING' });
  },

  goToMenu: () => set({ phase: 'MENU' }),

  finishRun: (finalDistance, earnedCoins, reason) =>
    set((s) => {
      const nextBest = Math.max(s.bestDistance, Math.floor(finalDistance));
      const nextBank = s.bank + Math.max(0, Math.floor(earnedCoins));
      const nextSave: SaveDataV1 = {
        version: 1,
        bestDistance: nextBest,
        bank: nextBank,
        unlockedSkins: s.unlockedSkins,
        selectedSkin: s.selectedSkin,
        upgrades: s.upgrades,
        musicVolume: s.musicVolume,
        sfxVolume: s.sfxVolume,
        muted: s.muted,
      };
      writeSave(nextSave);
      return {
        phase: 'GAMEOVER',
        defeatReason: reason,
        distance: Math.floor(finalDistance),
        runCoins: Math.floor(earnedCoins),
        bestDistance: nextBest,
        bank: nextBank,
      };
    }),

  syncHud: (payload) =>
    set({
      distance: Math.floor(payload.distance),
      runCoins: Math.floor(payload.runCoins),
      combo: payload.combo,
      chefDanger: payload.chefDanger,
      activePowers: payload.activePowers,
    }),

  selectOrBuySkin: (skinId) =>
    set((s) => {
      const skin = SKINS.find((item) => item.id === skinId);
      if (!skin) return s;

      if (s.unlockedSkins.includes(skinId)) {
        const nextSave: SaveDataV1 = { ...s, version: 1, selectedSkin: skinId };
        writeSave(nextSave);
        return { selectedSkin: skinId };
      }

      if (s.bank < skin.cost) return s;
      const nextBank = s.bank - skin.cost;
      const nextUnlocked = [...s.unlockedSkins, skinId];
      const nextSave: SaveDataV1 = {
        ...s,
        version: 1,
        bank: nextBank,
        unlockedSkins: nextUnlocked,
        selectedSkin: skinId,
      };
      writeSave(nextSave);
      return { bank: nextBank, unlockedSkins: nextUnlocked, selectedSkin: skinId };
    }),

  buyUpgrade: (upgradeId) =>
    set((s) => {
      const def = UPGRADES.find((u) => u.id === upgradeId);
      if (!def) return s;
      const currentLevel = s.upgrades[upgradeId];
      if (currentLevel >= def.maxLevel) return s;
      const cost = getUpgradeCost(def, currentLevel);
      if (s.bank < cost) return s;

      const nextUpgrades: UpgradeLevels = {
        ...s.upgrades,
        [upgradeId]: currentLevel + 1,
      };
      const nextBank = s.bank - cost;
      const nextSave: SaveDataV1 = {
        ...s,
        version: 1,
        bank: nextBank,
        upgrades: nextUpgrades,
      };
      writeSave(nextSave);
      return { bank: nextBank, upgrades: nextUpgrades };
    }),

  setVolumes: (musicVolume, sfxVolume) =>
    set((s) => {
      const nextSave: SaveDataV1 = { ...s, version: 1, musicVolume, sfxVolume };
      writeSave(nextSave);
      return { musicVolume, sfxVolume };
    }),

  toggleMute: () =>
    set((s) => {
      const muted = !s.muted;
      const nextSave: SaveDataV1 = { ...s, version: 1, muted };
      writeSave(nextSave);
      return { muted };
    }),
}));