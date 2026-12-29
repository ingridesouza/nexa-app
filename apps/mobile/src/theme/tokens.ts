// Light theme colors (default)
export const lightColors = {
  // Backgrounds
  backgroundTop: '#F8F9FA',
  backgroundBottom: '#F1F3F4',
  backgroundMesh: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',

  // Brand colors - Navy blue for trust and professionalism
  primary: '#1A365D',
  primaryLight: '#2C5282',
  primaryDark: '#0F2942',
  accent: '#3182CE',

  // Text
  text: '#1A202C',
  textSecondary: '#4A5568',
  muted: '#718096',
  placeholder: '#A0AEC0',

  // Borders
  border: '#E2E8F0',
  borderLight: '#EDF2F7',

  // Semantic
  success: '#38A169',
  successLight: '#C6F6D5',
  warning: '#D69E2E',
  warningLight: '#FEFCBF',
  danger: '#E53E3E',
  dangerLight: '#FED7D7',
  info: '#3182CE',
  infoLight: '#BEE3F8',

  // Financial specific
  income: '#38A169',
  expense: '#E53E3E',
  neutral: '#718096',

  // Card & UI elements
  cardBackground: '#FFFFFF',
  inputBackground: '#F7FAFC',
  divider: '#E2E8F0',

  // Overlay
  overlay: 'rgba(0, 0, 0, 0.5)',
};

// Dark theme colors
export const darkColors = {
  // Backgrounds
  backgroundTop: '#0D1117',
  backgroundBottom: '#161B22',
  backgroundMesh: '#0D1117',
  surface: '#1C2128',
  surfaceElevated: '#21262D',

  // Brand colors
  primary: '#58A6FF',
  primaryLight: '#79B8FF',
  primaryDark: '#388BFD',
  accent: '#58A6FF',

  // Text
  text: '#F0F6FC',
  textSecondary: '#C9D1D9',
  muted: '#8B949E',
  placeholder: '#6E7681',

  // Borders
  border: '#30363D',
  borderLight: '#21262D',

  // Semantic
  success: '#3FB950',
  successLight: '#238636',
  warning: '#D29922',
  warningLight: '#9E6A03',
  danger: '#F85149',
  dangerLight: '#DA3633',
  info: '#58A6FF',
  infoLight: '#1F6FEB',

  // Financial specific
  income: '#3FB950',
  expense: '#F85149',
  neutral: '#8B949E',

  // Card & UI elements
  cardBackground: '#1C2128',
  inputBackground: '#0D1117',
  divider: '#30363D',

  // Overlay
  overlay: 'rgba(0, 0, 0, 0.7)',
};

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
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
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
