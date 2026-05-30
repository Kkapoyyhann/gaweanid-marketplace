'use server';

import { redirect } from 'next/navigation';

import {
  EmailLoginSchema,
  RegisterSchema,
  PhoneLoginSchema,
  OtpVerifySchema,
} from '@gaweanid/types';

import { getSupabaseServerClient } from './server';

export interface ActionResult {
  ok: boolean;
  error?: string;
}

/**
 * Email + password signup. The handle_new_user() trigger (T5) creates the
 * matching profiles row; role + full_name are passed via user metadata.
 */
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

/** Email + password login. */
export async function signInWithEmail(input: unknown): Promise<ActionResult> {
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
  return { ok: true };
}

/** Request a phone OTP (signup or login). */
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

/** Verify a phone OTP code and establish a session. */
export async function verifyPhoneOtp(input: unknown): Promise<ActionResult> {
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
  return { ok: true };
}

/** Sign out and return to the landing page. */
export async function signOut(): Promise<void> {
  const supabase = await getSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/');
}
