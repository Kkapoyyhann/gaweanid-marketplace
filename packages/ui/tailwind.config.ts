import type { Config } from 'tailwindcss';
import preset from '@gaweanid/config/tailwind';

/**
 * UI package Tailwind config — extends the shared GaweanID preset.
 * Consumer apps include this package's source in their own `content`.
 */
const config: Config = {
  presets: [preset],
  content: ['./src/**/*.{ts,tsx}'],
};

export default config;
