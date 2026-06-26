/**
 * Field AI — Design System Tokens
 * Premium dark-first theme with glassmorphism support
 */

export const Colors = {
  // Primary brand palette
  brand: {
    primary: '#3B82F6',      // Electric blue
    secondary: '#F59E0B',    // Amber/gold accent
    tertiary: '#10B981',     // Emerald (success)
    danger: '#EF4444',       // Red (alerts)
    warning: '#F97316',      // Orange (warnings)
  },

  // Background layers (dark)
  bg: {
    base: '#212121',         // Main app background
    elevated: '#212121',     // Assistant bubbles background
    surface: '#2F2F2F',      // Input pill and user bubbles
    glass: 'transparent',
    glassStrong: 'transparent',
  },

  // Border colors
  border: {
    subtle: '#2F2F2F',
    default: '#2F2F2F',
    focus: '#2F2F2F',
    danger: 'rgba(239,68,68,0.5)',
  },

  // Text hierarchy
  text: {
    primary: '#F9FAFB',      // Near white
    secondary: '#9CA3AF',    // Muted gray
    tertiary: '#6B7280',     // Disabled
    accent: '#3B82F6',       // Blue links
    inverse: '#070B14',      // On light bg
  },

  // Primary accent overlays
  gradient: ['#1E3A5F', '#0D2137'],
  glow: 'rgba(59,130,246,0.15)',

  // Status indicators
  status: {
    online: '#10B981',
    offline: '#EF4444',
    syncing: '#F59E0B',
    idle: '#6B7280',
  },
} as const;

export const Typography = {
  // Font families
  family: {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semiBold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
    mono: 'SpaceMono',
  },

  // Font sizes (px → rn points)
  size: {
    xs: 11,
    sm: 13,
    base: 15,
    md: 17,
    lg: 20,
    xl: 24,
    '2xl': 28,
    '3xl': 34,
    '4xl': 42,
    hero: 52,
  },

  // Line heights
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.7,
  },
} as const;

export const Spacing = {
  px: 1,
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  2.5: 10,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  10: 40,
  12: 48,
  14: 56,
  16: 64,
  20: 80,
  24: 96,
} as const;

export const Radius = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 20,
  '2xl': 28,
  full: 9999,
} as const;

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 16,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 12,
  }),
} as const;

export const Animation = {
  duration: {
    fast: 150,
    normal: 250,
    slow: 400,
    verySlow: 600,
  },
  spring: {
    gentle: { damping: 20, stiffness: 200 },
    bouncy: { damping: 12, stiffness: 250 },
    stiff: { damping: 25, stiffness: 400 },
  },
} as const;
