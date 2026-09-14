export const colors = {
  primary: '#1B8A5A',
  primaryDark: '#0F5C3B',
  accent: '#F5851F',
  success: '#1B8A5A',
  successBg: '#E4F5EC',
  warning: '#F5851F',
  warningBg: '#FDECD8',
  danger: '#E23B3B',
  dangerBg: '#FCE8E8',
  background: '#F5F6F7',
  surface: '#FFFFFF',
  border: '#E5E7EB',
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
} as const;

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
  display: { fontSize: 28, fontWeight: '700' as const },
  h1: { fontSize: 20, fontWeight: '600' as const },
  h2: { fontSize: 16, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  caption: { fontSize: 13, fontWeight: '400' as const },
  micro: { fontSize: 11, fontWeight: '500' as const },
} as const;

export const theme = {
  colors,
  spacing,
  radius,
  typography,
} as const;

export type Theme = typeof theme;
