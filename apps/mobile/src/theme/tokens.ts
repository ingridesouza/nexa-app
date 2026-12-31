// Light theme colors (default)
export const lightColors = {
  // Backgrounds
  backgroundTop: '#F3FAF6',
  backgroundBottom: '#EAF5EF',
  backgroundMesh: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',

  // Brand: the emerald of money growing
  primary: '#0B6B55',
  primaryLight: '#119274',
  primaryDark: '#074637',
  accent: '#0C7A5F',
  // Nilo has a color of its own, so the AI is recognized everywhere
  nilo: '#6D4AE8',

  // Text
  text: '#10241E',
  textSecondary: '#3D544C',
  muted: '#5C726A',
  placeholder: '#8FA39C',

  // Borders
  border: '#D6E8E0',
  borderLight: '#E2F0EA',

  // Semantic
  success: '#12805C',
  successLight: '#D3F4E5',
  warning: '#A86400',
  warningLight: '#FFEFC7',
  danger: '#C73E3A',
  dangerLight: '#FFE0DD',
  info: '#2563EB',
  infoLight: '#DBE7FF',

  // Financial specific
  income: '#12805C',
  expense: '#C73E3A',
  neutral: '#5C726A',

  // Card & UI elements
  cardBackground: '#FFFFFF',
  inputBackground: '#F4FAF7',
  divider: '#D6E8E0',

  // Overlay
  overlay: 'rgba(6, 30, 23, 0.55)',
};

// Dark theme colors
export const darkColors = {
  // Backgrounds
  backgroundTop: '#0A1512',
  backgroundBottom: '#0F1E19',
  backgroundMesh: '#0A1512',
  surface: '#142822',
  surfaceElevated: '#19322A',

  // Brand
  primary: '#1C9C7A',
  primaryLight: '#2BB894',
  primaryDark: '#137A5F',
  accent: '#4FD1A9',
  nilo: '#8B6CF6',

  // Text
  text: '#EFFAF5',
  textSecondary: '#C3DAD1',
  muted: '#8FABA1',
  placeholder: '#6B857C',

  // Borders
  border: '#24423A',
  borderLight: '#19322A',

  // Semantic
  success: '#45C98D',
  successLight: '#1C5C43',
  warning: '#E0A33A',
  warningLight: '#6E4E10',
  danger: '#FF7A72',
  dangerLight: '#7A2A27',
  info: '#6EA2FF',
  infoLight: '#1E4A9E',

  // Financial specific
  income: '#45C98D',
  expense: '#FF7A72',
  neutral: '#8FABA1',

  // Card & UI elements
  cardBackground: '#142822',
  inputBackground: '#0A1512',
  divider: '#24423A',

  // Overlay
  overlay: 'rgba(0, 0, 0, 0.7)',
};

// Gradients keep white text readable on every stop.
export const gradients = {
  hero: ['#053F31', '#0A6650', '#0F8466'],
  heroDark: ['#052C23', '#0A4F3E', '#0D6650'],
  nilo: ['#4C2FC2', '#7A55EF'],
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
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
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
    shadowColor: '#0B4A39',
    shadowOpacity: 0.09,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  elevated: {
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
};

// Outfit (headings) + Work Sans (body) - loaded via useFonts in App.tsx.
// Falls back to the system font until they finish loading.
export const fontFamily = {
  heading: 'Outfit_700Bold',
  body: 'WorkSans_400Regular',
  bodySemibold: 'WorkSans_600SemiBold',
  brand: 'Caveat_700Bold',
};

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
