export type UpgradeId = 'ayranBoost' | 'chiliBoost' | 'magnetRadius' | 'chefHeadstart';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  icon: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
}

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'ayranBoost',
    name: 'Təzə Ayran',
    description: 'Ayran sakitləşdirici boost müddətini artırır.',
    icon: '🥛',
    maxLevel: 5,
    baseCost: 40,
    costStep: 35,
  },
  {
    id: 'chiliBoost',
    name: 'Acı Çili',
    description: 'Çili sürət və qoruma rejimini uzadır.',
    icon: '🔥',
    maxLevel: 5,
    baseCost: 50,
    costStep: 40,
  },
  {
    id: 'magnetRadius',
    name: 'Lirə Maqniti',
    description: 'Yaxındakı ₺ coin-ləri cəlbetmə məsafəsini böyüdür.',
    icon: '🧲',
    maxLevel: 5,
    baseCost: 45,
    costStep: 40,
  },
  {
    id: 'chefHeadstart',
    name: 'Şef Başlanğıc Məsafəsi',
    description: 'Raundun əvvəlində Şefin təhlükə səviyyəsini azaldır.',
    icon: '👨🏻‍🍳',
    maxLevel: 5,
    baseCost: 60,
    costStep: 50,
  },
];

export function getUpgradeCost(def: UpgradeDef, currentLevel: number): number {
  return def.baseCost + currentLevel * def.costStep;
}