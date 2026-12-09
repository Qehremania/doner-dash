export interface SkinDef {
  id: 'classic' | 'adana' | 'lavash' | 'iskender';
  name: string;
  cost: number;
  icon: string;
  perkLabel: string;
  jumpMult: number;
  chiliMult: number;
  magnetMult: number;
  cleanBonus: number;
  tintColor?: string;
}

export const SKINS: SkinDef[] = [
  {
    id: 'classic',
    name: 'Classic Döner',
    cost: 0,
    icon: '🥙',
    perkLabel: 'Balanslı Qaçışçı',
    jumpMult: 1,
    chiliMult: 1,
    magnetMult: 1,
    cleanBonus: 1,
  },
  {
    id: 'adana',
    name: 'Spicy Adana',
    cost: 50,
    icon: '🌶️',
    perkLabel: '+35% Çili Müddəti',
    jumpMult: 1,
    chiliMult: 1.35,
    magnetMult: 1,
    cleanBonus: 1,
    tintColor: 'rgba(255, 75, 43, 0.18)',
  },
  {
    id: 'lavash',
    name: 'Lavash Dürüm',
    cost: 120,
    icon: '🌯',
    perkLabel: '+12% Hündür Tullanma',
    jumpMult: 1.12,
    chiliMult: 1,
    magnetMult: 1,
    cleanBonus: 1,
    tintColor: 'rgba(237, 208, 158, 0.22)',
  },
  {
    id: 'iskender',
    name: 'Royal İskender',
    cost: 250,
    icon: '👑',
    perkLabel: '+45% Maqnit & +2₺ Bonus',
    jumpMult: 1,
    chiliMult: 1,
    magnetMult: 1.45,
    cleanBonus: 2,
    tintColor: 'rgba(255, 215, 110, 0.2)',
  },
];