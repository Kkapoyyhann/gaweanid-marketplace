'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@gaweanid/ui';

import { signInWithEmail, signUpWithEmail } from '@/lib/auth/actions';
import { getSafeRedirectTarget, isExternalUrl } from '@/lib/auth/role-redirect';

type Role = 'CLIENT' | 'WORKER';

function parseRole(raw: string | null): Role {
  return raw === 'WORKER' ? 'WORKER' : 'CLIENT';
}

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initialRole = useMemo(() => parseRole(params.get('role')), [params]);
  const redirectOverride = getSafeRedirectTarget(params.get('next') ?? params.get('redirect'));

  const [role, setRole] = useState<Role>(initialRole);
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
      const target = redirectOverride ?? loginResult.redirectTo ?? (role === 'WORKER' ? '/dashboard/pekerja' : '/dashboard');
      if (isExternalUrl(target)) {
        window.location.assign(target);
        return;
      }
      router.push(target);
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
          <div className="grid grid-cols-2 gap-3">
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
                    'relative cursor-pointer rounded-none border-2 p-4 text-left transition-all shadow-thin focus-within:ring-2 focus-within:ring-terracotta focus-within:ring-offset-2 focus-within:ring-offset-background',
                    checked
                      ? 'border-ink bg-terracotta text-cream shadow-mid'
                      : 'border-ink bg-paper text-ink hover:-translate-y-0.5 hover:bg-paper-2 hover:shadow-mid',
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
                  <span className="block pr-8 text-sm font-black uppercase tracking-wide">{opt.title}</span>
                  <span className={checked ? 'mt-1 block text-xs font-medium text-cream/85' : 'mt-1 block text-xs font-medium text-ink-soft'}>
                    {opt.desc}
                  </span>
                  {checked ? (
                    <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center border-2 border-ink bg-saffron text-xs font-black leading-none text-ink shadow-thin" aria-hidden="true">
                      ✓
                    </span>
                  ) : null}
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

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  );
}
