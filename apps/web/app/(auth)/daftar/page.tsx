'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@gaweanid/ui';

import { signUpWithEmail } from '@/lib/auth/actions';

type Role = 'CLIENT' | 'WORKER';

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<Role>('CLIENT');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const result = await signUpWithEmail({
      full_name: fullName,
      email,
      phone: phone || undefined,
      password,
      role,
    });
    setPending(false);
    if (result.ok) {
      setDone(true);
    } else {
      setError(result.error ?? 'Gagal mendaftar');
    }
  }

  if (done) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Pendaftaran berhasil</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Periksa email Anda untuk konfirmasi, lalu masuk.
          </p>
          <Button className="w-full" onClick={() => router.push('/masuk')}>
            Ke halaman masuk
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daftar GaweanID</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button
            type="button"
            variant={role === 'CLIENT' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setRole('CLIENT')}
          >
            Saya Klien
          </Button>
          <Button
            type="button"
            variant={role === 'WORKER' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setRole('WORKER')}
          >
            Saya Pekerja
          </Button>
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            placeholder="Nama lengkap"
            aria-label="Nama lengkap"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <Input
            type="email"
            placeholder="Email"
            aria-label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            type="tel"
            placeholder="Nomor HP (opsional)"
            aria-label="Nomor HP"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Input
            type="password"
            placeholder="Kata sandi (min. 8 karakter)"
            aria-label="Kata sandi"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? 'Memproses...' : 'Daftar'}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Sudah punya akun?{' '}
          <Link href="/masuk" className="text-primary hover:underline">
            Masuk
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
