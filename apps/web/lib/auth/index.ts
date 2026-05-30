/**
 * Auth module (T9) — Supabase email + phone OTP + RLS.
 *
 * Server helpers (server.ts) and server actions (actions.ts) are server-only;
 * import them from Server Components / Route Handlers / Server Actions.
 * Client hooks live in client.ts ('use client').
 */
export {
  getSupabaseServerClient,
  getSession,
  getUser,
  getProfile,
  requireAuth,
  requireAdmin,
} from './server';
export {
  signUpWithEmail,
  signInWithEmail,
  requestPhoneOtp,
  verifyPhoneOtp,
  requestPasswordReset,
  signOut,
  getPostAuthRedirect,
  type ActionResult,
  type AuthResult,
} from './actions';
export { dashboardPathForRole } from './role-redirect';
