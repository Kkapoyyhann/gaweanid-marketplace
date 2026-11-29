import type { Config } from 'tailwindcss';

/**
 * Shared Tailwind preset with the GaweanID theme.
 * Updated to match the playful "Pameran Bermain" Museum Mpu Tantular aesthetic.
 */
const preset: Omit<Config, 'content'> = {
  theme: {
    extend: {
      colors: {
        background: '#FBF3E2', // paper
        foreground: '#2A1B12', // ink
        surface: '#F4E5C9', // paper-2
        border: '#2A1B12', // ink border
        input: '#2A1B12',
        ring: '#D14B2C', // terracotta ring
        primary: {
          DEFAULT: '#D14B2C', // terracotta
          foreground: '#FBF3E2',
        },
        secondary: {
          DEFAULT: '#F2A23C', // saffron
          foreground: '#2A1B12',
        },
        muted: {
          DEFAULT: '#F4E5C9',
          foreground: '#5C4634', // ink-soft
        },
        destructive: {
          DEFAULT: '#D14B2C',
          foreground: '#FBF3E2',
        },
        success: {
          DEFAULT: '#3F8E6A', // jade
          foreground: '#FBF3E2',
        },
        warning: {
          DEFAULT: '#F2A23C',
          foreground: '#2A1B12',
        },
        ink: {
          DEFAULT: '#2A1B12',
          soft: '#5C4634',
        },
        paper: {
          DEFAULT: '#FBF3E2',
          2: '#F4E5C9',
        },
        terracotta: '#D14B2C',
        saffron: '#F2A23C',
        indigo: '#1F3A8A',
        jade: '#3F8E6A',
        rose: '#E9B7B0',
        cream: '#FFF7E5',
      },
      fontFamily: {
        sans: ['var(--font-outfit)', 'Outfit', 'system-ui', 'sans-serif'],
        serif: ['var(--font-fraunces)', 'Fraunces', 'Georgia', 'serif'],
        mono: ['var(--font-jetbrains-mono)', 'JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        lg: '28px',
        md: '18px',
        sm: '10px',
        pill: '999px',
      },
      boxShadow: {
        thick: '8px 8px 0 #2A1B12',
        mid: '4px 4px 0 #2A1B12',
        thin: '2px 2px 0 #2A1B12',
      },
    },
  },
  plugins: [],
};

export default preset;
