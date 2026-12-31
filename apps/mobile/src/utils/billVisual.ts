import type { Ionicons } from '@expo/vector-icons';

type Visual = { icon: keyof typeof Ionicons.glyphMap; color: string };

// Guessed from the name only to draw it; nothing is calculated from this.
const RULES: [RegExp, Visual][] = [
  [/internet|fibra|wi-?fi/i, { icon: 'wifi-outline', color: '#3B45E6' }],
  [/energia|el[ée]tric|luz|coelba|enel|cemig/i, { icon: 'flash-outline', color: '#E0A100' }],
  [/[áa]gua|saneamento|embasa|sabesp/i, { icon: 'water-outline', color: '#1F95DB' }],
  [/g[áa]s\b/i, { icon: 'flame-outline', color: '#EF4F4F' }],
  [/telefone|celular|claro|vivo|tim\b/i, { icon: 'call-outline', color: '#14A376' }],
  [/aluguel|condom[íi]nio/i, { icon: 'home-outline', color: '#3B45E6' }],
  [/academia|fit/i, { icon: 'barbell-outline', color: '#F2793A' }],
  [/m[úu]sica|spotify|netflix|stream|prime|disney/i, { icon: 'play-outline', color: '#C153DC' }],
];

const OTHER: Visual = { icon: 'repeat-outline', color: '#6D4AE8' };

export function billVisual(name: string): Visual {
  return RULES.find(([pattern]) => pattern.test(name))?.[1] ?? OTHER;
}
