'use client';

import { useState } from 'react';
import Link from 'next/link';

import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@gaweanid/ui';

import { requestPasswordReset } from '@/lib/auth/actions';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const result = await requestPasswordReset({ email });
    setPending(false);
    if (result.ok) {
      setDone(true);
    } else {
      setError(result.error ?? 'Gagal mengirim tautan reset');
    }
  }

  if (done) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Periksa email Anda</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Kami sudah mengirim tautan untuk membuat kata sandi baru ke{' '}
            <span className="font-medium text-foreground">{email}</span>. Cek juga folder
            spam jika tidak terlihat.
          </p>
          <Link
            href="/masuk"
            className="block text-center text-sm text-primary hover:underline"
          >
            Kembali ke halaman masuk
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Lupa kata sandi</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Masukkan email akun Anda. Kami akan mengirim tautan untuk membuat kata sandi
          baru.
        </p>

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            type="email"
            placeholder="Email"
            aria-label="Email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? 'Mengirim...' : 'Kirim tautan reset'}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Ingat kata sandi?{' '}
          <Link href="/masuk" className="text-primary hover:underline">
            Masuk
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
