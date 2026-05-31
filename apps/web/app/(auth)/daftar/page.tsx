'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@gaweanid/ui';

import { signInWithEmail, signUpWithEmail } from '@/lib/auth/actions';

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
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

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
    if (!result.ok) {
      setPending(false);
      setError(result.error ?? 'Gagal mendaftar');
      return;
    }

    const loginResult = await signInWithEmail({ email, password });
    setPending(false);
    if (loginResult.ok) {
      router.push(loginResult.redirectTo ?? (role === 'WORKER' ? '/dashboard/pekerja' : '/dashboard'));
      router.refresh();
    } else {
      setNeedsConfirmation(true);
    }
  }

  if (needsConfirmation) {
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
        <fieldset className="space-y-2">
          <legend className="text-sm text-muted-foreground">
            Saya ingin mendaftar sebagai:
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { value: 'CLIENT', title: 'Klien', desc: 'Saya butuh jasa pekerja' },
                { value: 'WORKER', title: 'Pekerja', desc: 'Saya menawarkan jasa' },
              ] as const
            ).map((opt) => {
              const checked = role === opt.value;
              return (
                <label
                  key={opt.value}
                  className={[
                    'cursor-pointer rounded-lg border p-4 text-left transition-colors',
                    checked
                      ? 'border-primary bg-primary-50'
                      : 'border-border hover:bg-muted',
                  ].join(' ')}
                >
                  <input
                    type="radio"
                    name="role"
                    value={opt.value}
                    checked={checked}
                    onChange={() => setRole(opt.value)}
                    className="sr-only"
                  />
                  <span className="block text-sm font-semibold">{opt.title}</span>
                  <span className="block text-xs text-muted-foreground">{opt.desc}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            placeholder="Nama lengkap"
            aria-label="Nama lengkap"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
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
            type="tel"
            placeholder="Nomor HP (opsional)"
            aria-label="Nomor HP"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Input
            type="password"
            placeholder="Kata sandi (min. 8 karakter)"
            aria-label="Kata sandi"
            autoComplete="new-password"
            minLength={8}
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
