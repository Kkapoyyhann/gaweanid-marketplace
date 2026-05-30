'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@gaweanid/ui';

import { requestPhoneOtp, verifyPhoneOtp } from '@/lib/auth/actions';

function VerifyForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initialPhone = params.get('phone') ?? '';

  const [phone, setPhone] = useState(initialPhone);
  const [token, setToken] = useState('');
  const [resending, setResending] = useState(false);
  const [pending, setPending] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleResend() {
    if (!phone) {
      setError('Masukkan nomor HP terlebih dulu.');
      return;
    }
    setResending(true);
    setError(null);
    setInfo(null);
    const result = await requestPhoneOtp({ phone });
    setResending(false);
    if (result.ok) {
      setInfo('Kode OTP baru sudah dikirim.');
    } else {
      setError(result.error ?? 'Gagal mengirim ulang OTP');
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    setInfo(null);
    const result = await verifyPhoneOtp({ phone, token });
    setPending(false);
    if (result.ok) {
      router.push(result.redirectTo ?? '/dashboard');
      router.refresh();
    } else {
      setError(result.error ?? 'Verifikasi gagal');
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Verifikasi nomor HP</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Masukkan kode 6 digit yang dikirim via SMS ke nomor HP Anda.
        </p>

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {info ? (
          <p role="status" className="text-sm text-primary">
            {info}
          </p>
        ) : null}

        <form onSubmit={handleVerify} className="space-y-3">
          <Input
            type="tel"
            placeholder="Nomor HP"
            aria-label="Nomor HP"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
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
            {pending ? 'Memverifikasi...' : 'Verifikasi'}
          </Button>
        </form>

        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="text-primary hover:underline disabled:opacity-50"
          >
            {resending ? 'Mengirim ulang...' : 'Kirim ulang kode'}
          </button>
          <Link href="/masuk" className="text-muted-foreground hover:text-foreground">
            Kembali ke masuk
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={null}>
      <VerifyForm />
    </Suspense>
  );
}
