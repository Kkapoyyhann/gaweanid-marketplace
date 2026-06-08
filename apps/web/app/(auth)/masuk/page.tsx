'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@gaweanid/ui';

import {
  signInWithEmail,
  requestPhoneOtp,
  verifyPhoneOtp,
} from '@/lib/auth/actions';
import { getSafeRedirectTarget, isExternalUrl } from '@/lib/auth/role-redirect';

type Tab = 'email' | 'phone';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const redirectOverride = getSafeRedirectTarget(params.get('redirect'));

  const [tab, setTab] = useState<Tab>('email');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // Email state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Phone state
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [token, setToken] = useState('');

  function navigateAfterAuth(roleRedirect: string | undefined) {
    const target = redirectOverride ?? roleRedirect ?? '/dashboard';
    if (isExternalUrl(target)) {
      window.location.assign(target);
      return;
    }
    router.push(target);
    router.refresh();
  }

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const result = await signInWithEmail({ email, password });
    setPending(false);
    if (result.ok) {
      navigateAfterAuth(result.redirectTo);
    } else {
      setError(result.error ?? 'Gagal masuk');
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const result = await requestPhoneOtp({ phone });
    setPending(false);
    if (result.ok) {
      setOtpSent(true);
    } else {
      setError(result.error ?? 'Gagal mengirim OTP');
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const result = await verifyPhoneOtp({ phone, token });
    setPending(false);
    if (result.ok) {
      navigateAfterAuth(result.redirectTo);
    } else {
      setError(result.error ?? 'Verifikasi gagal');
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Masuk ke GaweanID</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div role="tablist" aria-label="Metode masuk" className="flex gap-2">
          <Button
            type="button"
            role="tab"
            aria-selected={tab === 'email'}
            variant={tab === 'email' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTab('email')}
          >
            Email
          </Button>
          <Button
            type="button"
            role="tab"
            aria-selected={tab === 'phone'}
            variant={tab === 'phone' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTab('phone')}
          >
            Nomor HP
          </Button>
        </div>

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}

        {tab === 'email' ? (
          <form onSubmit={handleEmailLogin} className="space-y-3">
            <Input
              type="email"
              placeholder="Email"
              aria-label="Email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              type="password"
              placeholder="Kata sandi"
              aria-label="Kata sandi"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <div className="flex justify-end text-sm">
              <Link href="/lupa-sandi" className="text-primary hover:underline">
                Lupa kata sandi?
              </Link>
            </div>
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? 'Memproses...' : 'Masuk'}
            </Button>
          </form>
        ) : (
          <div className="space-y-3">
            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-3">
                <Input
                  type="tel"
                  placeholder="Nomor HP (mis. 08123456789)"
                  aria-label="Nomor HP"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
                <Button type="submit" className="w-full" disabled={pending}>
                  {pending ? 'Mengirim...' : 'Kirim OTP'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Kode dikirim ke <span className="font-medium text-foreground">{phone}</span>
                </p>
                <Input
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Kode OTP (6 digit)"
                  aria-label="Kode OTP"
                  autoComplete="one-time-code"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  required
                />
                <Button type="submit" className="w-full" disabled={pending}>
                  {pending ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
                </Button>
                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className="block w-full text-center text-xs text-muted-foreground hover:text-foreground"
                >
                  Ganti nomor
                </button>
              </form>
            )}
          </div>
        )}

        <p className="text-center text-sm text-muted-foreground">
          Belum punya akun?{' '}
          <Link href="/daftar" className="text-primary hover:underline">
            Daftar
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
