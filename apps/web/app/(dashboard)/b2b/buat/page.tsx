'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, Input, buttonVariants } from '@gaweanid/ui';
import { cn } from '@gaweanid/ui';

const BUSINESS_TYPES = [
  { value: 'cleaning_service', label: 'Jasa Kebersihan' },
  { value: 'construction', label: 'Konstruksi' },
  { value: 'maintenance', label: 'Pemeliharaan' },
  { value: 'catering', label: 'Katering' },
  { value: 'other', label: 'Lainnya' },
];

export default function BuatOrganisasiPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    business_type: 'other',
    address: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Nama organisasi wajib diisi'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) { setError(json.message ?? 'Gagal membuat organisasi'); return; }
      router.push(`/b2b/${json.data.id}`);
    } catch {
      setError('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Buat Organisasi</h1>
        <p className="text-sm text-muted-foreground">Isi informasi dasar organisasi Anda.</p>
      </div>

      <Card>
        <CardContent className="py-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-md bg-destructive/10 border border-destructive/30 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="org-name" className="text-sm font-medium">
                Nama Organisasi <span className="text-destructive">*</span>
              </label>
              <Input
                id="org-name"
                placeholder="Contoh: PT Mitra Bersih Indonesia"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="business-type" className="text-sm font-medium">
                Jenis Usaha
              </label>
              <select
                id="business-type"
                value={form.business_type}
                onChange={(e) => setForm((f) => ({ ...f, business_type: e.target.value }))}
                className="flex h-10 w-full rounded-none border-2 border-ink bg-paper px-3 py-1 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
              >
                {BUSINESS_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="org-address" className="text-sm font-medium">Alamat</label>
              <textarea
                id="org-address"
                rows={3}
                placeholder="Alamat kantor atau operasional"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                className="flex min-h-[100px] w-full resize-none rounded-none border-2 border-ink bg-paper px-4 py-3 text-sm text-ink placeholder:text-ink-soft/40 shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => router.back()}
                className={cn(buttonVariants({ variant: 'outline' }), 'flex-1')}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={loading}
                className={cn(buttonVariants(), 'flex-1')}
              >
                {loading ? 'Menyimpan...' : 'Buat Organisasi'}
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
