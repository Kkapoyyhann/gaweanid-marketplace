/**
 * GaweanID Design Tokens — single source of truth.
 *
 * Visual guideline:
 *   Canvas Pearl : #FDFDF9
 *   Deep Navy Ink: #0F172A
 *   Electric Azure: #2563EB (Accent)
 *   Typography: Outfit (Display/Body), JetBrains Mono (Code/Numbers)
 */
export const gaweanidTheme = {
  colors: {
    canvas: {
      DEFAULT: '#FDFDF9', // Canvas Pearl
    },
    surface: {
      DEFAULT: '#FFFFFF', // Pure Surface
    },
    ink: {
      DEFAULT: '#0F172A', // Deep Navy Ink
    },
    steel: {
      DEFAULT: '#71717A', // Muted Steel
    },
    border: {
      DEFAULT: 'rgba(226, 232, 240, 0.6)', // Whisper Border
    },
    primary: {
      DEFAULT: '#2563EB', // Electric Azure (Accent)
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
  },
  fonts: {
    sans: ['var(--font-outfit)', 'Outfit', 'system-ui', 'sans-serif'],
    mono: ['var(--font-jetbrains-mono)', 'JetBrains Mono', 'monospace'],
  },
} as const;

export type GaweanidTheme = typeof gaweanidTheme;

