import { StyleSheet } from 'react-native';

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const;

export const typography = {
  display: { fontSize: 28, fontWeight: '700' as const, fontFamily: 'System' },
  h1: { fontSize: 20, fontWeight: '600' as const, fontFamily: 'System' },
  h2: { fontSize: 16, fontWeight: '600' as const, fontFamily: 'System' },
  body: { fontSize: 15, fontWeight: '400' as const, fontFamily: 'System' },
  caption: { fontSize: 13, fontWeight: '400' as const, fontFamily: 'System' },
  micro: { fontSize: 11, fontWeight: '500' as const, fontFamily: 'System' },
} as const;

const lightColors = {
  background: '#F6F7F4',
  surface: '#FFFFFF',
  ink: '#142B22',
  inkSoft: '#5C6B63',
  inkFaint: '#94A199',
  line: '#E7EBE6',
  forest: '#0E6B4F',
  forestDeep: '#0A4E3A',
  mint: '#E4F5EB',
  mintStrong: '#BFE6D2',
  brick: '#B3462C',
  brickSoft: '#F6E4DE',
  amber: '#C68A1A',
  amberSoft: '#FBEED2',
  primary: '#0E6B4F',
  accent: '#B3462C',
  success: '#0E6B4F',
  textPrimary: '#142B22',
  textSecondary: '#5C6B63',
  textTertiary: '#94A199',
  border: '#E7EBE6',
} as const;

const darkColors = {
  background: '#141B18',
  surface: '#1E2921',
  ink: '#F3F4F6',
  inkSoft: '#D1D5DB',
  inkFaint: '#9CA3AF',
  line: '#374151',
  forest: '#12A66C',
  forestDeep: '#0D9957',
  mint: '#166534',
  mintStrong: '#22C55E',
  brick: '#F87171',
  brickSoft: '#7F1D1D',
  amber: '#FACC15',
  amberSoft: '#FEF3C7',
  primary: '#12A66C',
  accent: '#F87171',
  success: '#12A66C',
  textPrimary: '#F3F4F6',
  textSecondary: '#D1D5DB',
  textTertiary: '#9CA3AF',
  border: '#374151',
} as const;

export type Colors = {
  background: string;
  surface: string;
  ink: string;
  inkSoft: string;
  inkFaint: string;
  line: string;
  forest: string;
  forestDeep: string;
  mint: string;
  mintStrong: string;
  brick: string;
  brickSoft: string;
  amber: string;
  amberSoft: string;
  primary: string;
  accent: string;
  success: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
};

export const getColors = (isDark: boolean): Colors => isDark ? darkColors : lightColors;

export interface Theme {
  colors: Colors;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
}

export const createTheme = (isDark: boolean): Theme => ({
  colors: getColors(isDark),
  spacing,
  radius,
  typography,
});