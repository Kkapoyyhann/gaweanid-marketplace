/**
 * GaweanID Design Tokens — single source of truth.
 *
 * Visual guideline (Bagian 1 — Gambaran Umum):
 *   Primary : deep blue   #1E40AF
 *   Accent  : warm orange #F97316
 *   Background: clean white / light gray
 *   Typography: Inter / Plus Jakarta Sans (Indonesian-friendly)
 */
export const gaweanidTheme = {
  colors: {
    primary: {
      DEFAULT: '#1E40AF',
      50: '#eff6ff',
      100: '#dbeafe',
      200: '#bfdbfe',
      300: '#93c5fd',
      400: '#60a5fa',
      500: '#3b82f6',
      600: '#2563eb',
      700: '#1d4ed8',
      800: '#1e40af',
      900: '#1e3a8a',
      950: '#172554',
    },
    accent: {
      DEFAULT: '#F97316',
      50: '#fff7ed',
      100: '#ffedd5',
      200: '#fed7aa',
      300: '#fdba74',
      400: '#fb923c',
      500: '#f97316',
      600: '#ea580c',
      700: '#c2410c',
      800: '#9a3412',
      900: '#7c2d12',
      950: '#431407',
    },
  },
  fonts: {
    sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
  },
} as const;

export type GaweanidTheme = typeof gaweanidTheme;
