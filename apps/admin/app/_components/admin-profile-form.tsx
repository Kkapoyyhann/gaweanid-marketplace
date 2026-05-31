'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button, Input } from '@gaweanid/ui';

import { updateAdminProfile } from './admin-actions';
import { Toaster, showToast } from './toast';

const PHONE_RE = /^(\+62|62|0)8[1-9][0-9]{6,11}$/;

export function AdminProfileForm({
  initial,
  email,
}: {
  initial: { full_name: string; phone: string };
  email: string;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initial.full_name);
  const [phone, setPhone] = useState(initial.phone);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ full_name?: string; phone?: string }>({});

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (fullName.trim().length < 2) next.full_name = 'Nama minimal 2 karakter';
    if (phone && !PHONE_RE.test(phone)) next.phone = 'Nomor telepon tidak valid';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      const res = await updateAdminProfile({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
      });
      if (!res.ok) throw new Error(res.error ?? 'Gagal menyimpan');
      showToast('Profil admin berhasil diperbarui');
      router.refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Toaster />
      <form className="space-y-4" onSubmit={onSubmit}>
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-sm font-medium">
            Email
          </label>
          <Input id="email" value={email} disabled readOnly />
          <p className="text-xs text-muted-foreground">
            Email diatur lewat Supabase Auth dan tidak dapat diubah di sini.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="full_name" className="text-sm font-medium">
            Nama lengkap
          </label>
          <Input
            id="full_name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          {errors.full_name && <p className="text-sm text-destructive">{errors.full_name}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="phone" className="text-sm font-medium">
            Nomor telepon
          </label>
          <Input
            id="phone"
            inputMode="tel"
            placeholder="08xxxxxxxxxx"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan perubahan'}
          </Button>
        </div>
      </form>
    </>
  );
}
