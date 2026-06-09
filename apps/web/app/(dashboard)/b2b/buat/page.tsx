'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const BUSINESS_TYPES = [
  { value: 'cleaning_service', label: 'Jasa Kebersihan' },
  { value: 'construction',     label: 'Konstruksi' },
  { value: 'maintenance',      label: 'Pemeliharaan' },
  { value: 'catering',         label: 'Katering' },
  { value: 'other',            label: 'Lainnya' },
];

const INPUT_CLS = 'mt-1 flex h-10 w-full border-2 border-ink bg-paper px-3 py-1 text-sm font-bold text-ink shadow-thin focus:outline-none focus:ring-2 focus:ring-terracotta';

export default function BuatOrganisasiPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [form, setForm]       = useState({ name: '', business_type: 'other', address: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Nama organisasi wajib diisi'); return; }
    setLoading(true); setError('');
    try {
      const res  = await fetch('/api/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok)  { setError(json.error ?? 'Gagal membuat organisasi'); return; }
      if (!json.id) { setError('Respons tidak valid dari server'); return; }
      router.push(`/b2b/${json.id}`);
    } catch { setError('Terjadi kesalahan. Silakan coba lagi.'); }
    finally   { setLoading(false); }
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      {/* Page header */}
      <div className="border-4 border-ink bg-terracotta px-6 py-5 shadow-thick">
        <h1 className="font-serif text-3xl font-black text-cream">Buat Organisasi</h1>
        <p className="mt-1 text-sm font-medium text-cream/80">Isi informasi dasar organisasi Anda.</p>
      </div>

      {/* Form card */}
      <div className="border-4 border-ink bg-paper shadow-mid">
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="border-2 border-destructive bg-destructive/10 px-4 py-3 text-sm font-bold text-destructive">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="org-name" className="text-xs font-black uppercase tracking-widest text-ink">
              Nama Organisasi <span className="text-destructive">*</span>
            </label>
            <input
              id="org-name"
              placeholder="Contoh: PT Mitra Bersih Indonesia"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
              className={INPUT_CLS}
            />
          </div>

          <div>
            <label htmlFor="business-type" className="text-xs font-black uppercase tracking-widest text-ink">
              Jenis Usaha
            </label>
            <select
              id="business-type"
              value={form.business_type}
              onChange={(e) => setForm((f) => ({ ...f, business_type: e.target.value }))}
              className={INPUT_CLS}
            >
              {BUSINESS_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="org-address" className="text-xs font-black uppercase tracking-widest text-ink">
              Alamat <span className="text-ink-soft font-normal">(opsional)</span>
            </label>
            <textarea
              id="org-address"
              rows={3}
              placeholder="Alamat kantor atau operasional"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              className="mt-1 flex min-h-[100px] w-full resize-none border-2 border-ink bg-paper px-4 py-3 text-sm text-ink placeholder:text-ink-soft/40 shadow-thin focus:outline-none focus:ring-2 focus:ring-terracotta"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 border-2 border-ink bg-paper px-4 py-2.5 text-sm font-black uppercase tracking-widest text-ink shadow-thin hover:-translate-y-0.5 hover:shadow-mid transition-all"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 border-2 border-ink bg-terracotta px-4 py-2.5 text-sm font-black uppercase tracking-widest text-cream shadow-mid hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-thin transition-all disabled:opacity-50"
            >
              {loading ? 'Menyimpan...' : 'Buat Organisasi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
