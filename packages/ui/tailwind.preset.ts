/**
 * Re-export the shared preset so consumers of @gaweanid/ui can wire Tailwind in
 * one line:
 *
 *   import preset from '@gaweanid/ui/tailwind-preset';
 *   export default { presets: [preset], content: ['./app/**\/*.{ts,tsx}'] };
 */
export { default } from '@gaweanid/config/tailwind-preset';
