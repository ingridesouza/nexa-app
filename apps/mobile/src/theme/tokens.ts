// Light theme colors (default)
export const lightColors = {
  // Backgrounds: a quiet off-white, so the cards and the color stand out
  backgroundTop: '#F3F3F5',
  backgroundBottom: '#F3F3F5',
  backgroundMesh: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',

  // Ink does the actions; color is kept for the gradient and the data
  primary: '#121216',
  primaryLight: '#2B2B33',
  primaryDark: '#000000',
  accent: '#6D3FE0',
  nilo: '#7C4DF0',

  // Text
  text: '#121216',
  textSecondary: '#4A4A55',
  muted: '#7A7A86',
  placeholder: '#A8A8B3',

  // Borders
  border: '#E7E7EC',
  borderLight: '#F0F0F3',

  // Semantic
  success: '#12844A',
  successLight: '#D6F5E4',
  warning: '#B26A00',
  warningLight: '#FFF0CC',
  danger: '#D33A4A',
  dangerLight: '#FFE1E4',
  info: '#3A45E0',
  infoLight: '#E3E5FF',

  // Financial specific
  income: '#12844A',
  expense: '#D33A4A',
  neutral: '#7A7A86',

  // Card & UI elements
  cardBackground: '#FFFFFF',
  inputBackground: '#F6F6F8',
  divider: '#E7E7EC',

  // Overlay
  overlay: 'rgba(18, 18, 22, 0.5)',
};

// Dark theme colors
export const darkColors = {
  // Backgrounds
  backgroundTop: '#0E0E12',
  backgroundBottom: '#0E0E12',
  backgroundMesh: '#0E0E12',
  surface: '#1A1A20',
  surfaceElevated: '#222229',

  // Brand: violet takes the place of ink, which would vanish on black
  primary: '#7C4DF0',
  primaryLight: '#9270F5',
  primaryDark: '#6237D6',
  accent: '#B39BFA',
  nilo: '#9270F5',

  // Text
  text: '#F5F5F8',
  textSecondary: '#C6C6CF',
  muted: '#94949F',
  placeholder: '#6C6C78',

  // Borders
  border: '#2C2C35',
  borderLight: '#26262E',

  // Semantic
  success: '#43C884',
  successLight: '#1C5A3D',
  warning: '#E3A53C',
  warningLight: '#6C4C12',
  danger: '#FF7682',
  dangerLight: '#7A2831',
  info: '#8E97FF',
  infoLight: '#2F368F',

  // Financial specific
  income: '#43C884',
  expense: '#FF7682',
  neutral: '#94949F',

  // Card & UI elements
  cardBackground: '#1A1A20',
  inputBackground: '#141419',
  divider: '#2C2C35',

  // Overlay
  overlay: 'rgba(0, 0, 0, 0.7)',
};

// The soft color of the brand: pink into violet into blue.
export const gradients = {
  aurora: ['#FBC2E6', '#D7BAFA', '#BDCCFD'],
  bloom: ['rgba(236, 82, 214, 0.34)', 'rgba(236, 82, 214, 0)'],
  nilo: ['#E864D6', '#8B5CF6', '#6E8BF8'],
} as const;

// Default export for backwards compatibility (light mode)
export const colors = lightColors;

// Tints a theme color (hex) with alpha, so translucent fills stay
// correct in both themes instead of being hardcoded per-mode.
export function withAlpha(hexColor: string, alpha: number): string {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  full: 9999,
};

export const MAX_CONTENT_WIDTH = 480;

// Screens are designed for a phone; this keeps them from stretching on wide
// browser windows and has no visible effect on phones.
export const contentFrame = {
  width: '100%',
  maxWidth: MAX_CONTENT_WIDTH,
  alignSelf: 'center',
} as const;

export const shadow = {
  card: {
    shadowColor: '#1B1B33',
    shadowOpacity: 0.05,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 1,
  },
  elevated: {
    shadowColor: '#1B1B33',
    shadowOpacity: 0.14,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
};

// Inter Tight everywhere, Caveat only for the brand name - loaded in
// FontsContext.
export const fontFamily = {
  heading: 'InterTight_600SemiBold',
  body: 'InterTight_400Regular',
  medium: 'InterTight_500Medium',
  bodySemibold: 'InterTight_600SemiBold',
  brand: 'Caveat_700Bold',
};

/** Heavy weights are drawn a step lighter, which keeps the screens airy. */
export function fontForWeight(weight: string | number | undefined): string {
  const value = weight === 'bold' ? 700 : Number(weight ?? 400) || 400;
  if (value >= 700) {
    return fontFamily.bodySemibold;
  }
  return value >= 500 ? fontFamily.medium : fontFamily.body;
}

export const typography = {
  fontSizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  fontWeights: {
    normal: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
};
