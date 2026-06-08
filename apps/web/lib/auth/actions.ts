'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';

import {
  EmailLoginSchema,
  RegisterSchema,
  PhoneLoginSchema,
  OtpVerifySchema,
} from '@gaweanid/types';
import type { UserRole } from '@gaweanid/db';

import { dashboardDestinationForRole } from './role-redirect';
import { getSupabaseServerClient } from './server';
import { requireEnv, SUPABASE_URL_ENV } from '@/lib/env';

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export interface AuthResult extends ActionResult {
  redirectTo?: string;
}

async function resolveRoleRedirect(): Promise<string> {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return '/dashboard';

  const { data } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();
  return dashboardDestinationForRole((data as { role?: UserRole } | null)?.role);
}

export async function getPostAuthRedirect(): Promise<string> {
  return resolveRoleRedirect();
}

export async function signUpWithEmail(input: unknown): Promise<ActionResult> {
  const parsed = RegisterSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Data tidak valid' };
  }

  const supabase = await getSupabaseServerClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    phone: parsed.data.phone,
    options: {
      data: {
        full_name: parsed.data.full_name,
        role: parsed.data.role,
      },
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function signInWithEmail(input: unknown): Promise<AuthResult> {
  const parsed = EmailLoginSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Data tidak valid' };
  }

  const supabase = await getSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, error: 'Email atau kata sandi salah' };
  }
  return { ok: true, redirectTo: await resolveRoleRedirect() };
}

export async function requestPhoneOtp(input: unknown): Promise<ActionResult> {
  const parsed = PhoneLoginSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Nomor tidak valid' };
  }

  const supabase = await getSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({ phone: parsed.data.phone });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function verifyPhoneOtp(input: unknown): Promise<AuthResult> {
  const parsed = OtpVerifySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Kode tidak valid' };
  }

  const supabase = await getSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({
    phone: parsed.data.phone,
    token: parsed.data.token,
    type: 'sms',
  });

  if (error) {
    return { ok: false, error: 'Kode OTP salah atau kedaluwarsa' };
  }
  return { ok: true, redirectTo: await resolveRoleRedirect() };
}

const PasswordResetSchema = z.object({
  email: z.string().email('Email tidak valid'),
});

export async function requestPasswordReset(input: unknown): Promise<ActionResult> {
  const parsed = PasswordResetSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Email tidak valid' };
  }

  const supabase = await getSupabaseServerClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? requireEnv(SUPABASE_URL_ENV);
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl.replace(/\/$/, '')}/auth/callback?next=/dashboard`,
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function signOut(): Promise<void> {
  const supabase = await getSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/');
}
