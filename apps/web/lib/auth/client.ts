'use client';

import { useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';

import { createBrowserSupabaseClient } from '@gaweanid/db';

/**
 * Singleton browser client — cookie-based via @supabase/ssr.
 * Never stores the session in localStorage.
 * Returns null if env vars are not configured (graceful fallback).
 */
let browserClient: ReturnType<typeof createBrowserSupabaseClient> | null = null;
let browserClientInitialized = false;

export function getBrowserSupabaseClient() {
  if (!browserClientInitialized) {
    browserClientInitialized = true;
    try {
      browserClient = createBrowserSupabaseClient();
    } catch {
      // Env vars not configured — degrade gracefully to logged-out state
      browserClient = null;
    }
  }
  return browserClient;
}

/** React hook: current Supabase session, kept in sync with auth changes. */
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = getBrowserSupabaseClient();

    // If Supabase is not configured, treat as logged-out immediately
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  return { session, loading };
}

/** React hook: current authenticated user (derived from the session). */
export function useUser(): { user: User | null; loading: boolean } {
  const { session, loading } = useSession();
  return { user: session?.user ?? null, loading };
}
