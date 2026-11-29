'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button, Input } from '@gaweanid/ui';

import { showToast, Toaster } from '../../../pekerjaan/[id]/_components/toast';

interface Initial {
  full_name: string;
  phone: string;
  address: string;
  avatar_url: string;
}

const PHONE_RE = /^(\+62|62|0)8[1-9][0-9]{6,11}$/;

export function ProfileForm({ initial }: { initial: Initial }) {
  const router = useRouter();
  const [values, setValues] = useState<Initial>(initial);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof Initial, string>>>({});
  const [uploading, setUploading] = useState(false);

  function set<K extends keyof Initial>(key: K, value: Initial[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function onUploadAvatar(file: File) {
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/upload/avatar', { method: 'POST', body: form });
      const data = (await res.json()) as { avatar_url?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Gagal unggah foto');
      set('avatar_url', data.avatar_url ?? '');
      showToast('Foto profil diperbarui');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal unggah foto', 'error');
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (values.full_name.trim().length < 2) next.full_name = 'Nama minimal 2 karakter';
    if (values.phone && !PHONE_RE.test(values.phone)) next.phone = 'Nomor telepon tidak valid';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      const res = await fetch('/api/profiles/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: values.full_name.trim(),
          phone: values.phone || null,
          address: values.address || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Gagal menyimpan');
      showToast('Profil berhasil diperbarui');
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
      <form className="space-y-5" onSubmit={onSubmit}>
        {/* Avatar */}
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 overflow-hidden border-2 border-ink bg-paper-2 shadow-thin">
            {values.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={values.avatar_url}
                alt="Foto profil"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                {values.full_name ? values.full_name[0]?.toUpperCase() : '?'}
              </div>
            )}
          </div>
          <label className="cursor-pointer border-2 border-ink bg-paper px-4 py-2 text-xs font-bold uppercase tracking-wider text-ink shadow-thin transition-all hover:-translate-y-0.5 hover:bg-paper-2 hover:shadow-mid">
            {uploading ? 'Mengunggah...' : 'Ubah foto'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void onUploadAvatar(file);
              }}
            />
          </label>
        </div>

        {/* Name */}
        <div className="space-y-1.5">
          <label htmlFor="full_name" className="text-sm font-medium">
            Nama lengkap
          </label>
          <Input
            id="full_name"
            value={values.full_name}
            onChange={(e) => set('full_name', e.target.value)}
            data-testid="input-nama"
          />
          {errors.full_name && <p className="text-sm text-destructive">{errors.full_name}</p>}
        </div>

        {/* Phone */}
        <div className="space-y-1.5">
          <label htmlFor="phone" className="text-sm font-medium">
            Nomor telepon
          </label>
          <Input
            id="phone"
            inputMode="tel"
            placeholder="08xxxxxxxxxx"
            value={values.phone}
            onChange={(e) => set('phone', e.target.value)}
          />
          {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
        </div>

        {/* Address */}
        <div className="space-y-1.5">
          <label htmlFor="address" className="text-sm font-medium">
            Alamat
          </label>
          <textarea
            id="address"
            rows={3}
            className="flex min-h-[100px] w-full rounded-none border-2 border-ink bg-paper px-4 py-3 text-sm text-ink placeholder:text-ink-soft/40 shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            value={values.address}
            onChange={(e) => set('address', e.target.value)}
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button type="submit" disabled={saving} data-testid="btn-simpan">
            {saving ? 'Menyimpan...' : 'Simpan perubahan'}
          </Button>
        </div>
      </form>
    </>
  );
}
