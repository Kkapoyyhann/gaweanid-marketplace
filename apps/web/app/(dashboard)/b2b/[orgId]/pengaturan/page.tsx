'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

const BUSINESS_TYPES = [
  { value: 'cleaning_service', label: 'Jasa Kebersihan' },
  { value: 'construction', label: 'Konstruksi' },
  { value: 'maintenance', label: 'Pemeliharaan' },
  { value: 'catering', label: 'Katering' },
  { value: 'other', label: 'Lainnya' },
];

interface Org { id: string; name: string; business_type: string; address: string | null; }

export default function PengaturanPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const router = useRouter();
  const [org, setOrg] = useState<Org | null>(null);
  const [form, setForm] = useState({ name: '', business_type: 'other', address: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');

  useEffect(() => {
    fetch(`/api/organizations/${orgId}`)
      .then((r) => r.json())
      .then((json) => {
        const data = json.data ?? json;
        setOrg(data);
        setForm({ name: data.name ?? '', business_type: data.business_type ?? 'other', address: data.address ?? '' });
        setLoading(false);
      });
  }, [orgId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setError(''); setSuccess('');
    const res = await fetch(`/api/organizations/${orgId}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
    });
    const json = await res.json();
    // PUT /api/organizations/[id] error envelope uses the key 'error', not 'message'
    if (!res.ok) { setError(json.error ?? 'Gagal menyimpan'); } else { setSuccess('Perubahan berhasil disimpan.'); }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (deleteConfirm !== org?.name) return;
    setDeleting(true);
    try {
      await fetch(`/api/organizations/${orgId}`, { method: 'DELETE' });
      router.push('/b2b');
    } catch {
      setError('Gagal menghapus organisasi. Silakan coba lagi.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <div className="py-12 text-center text-sm text-muted-foreground">Memuat...</div>;

  return (
    <div className="space-y-8 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pengaturan Organisasi</h1>
        <p className="text-sm text-muted-foreground">Perbarui informasi organisasi Anda.</p>
      </div>

      <form onSubmit={handleSave} className="rounded-xl border bg-card p-6 space-y-4">
        <h2 className="font-semibold">Informasi Umum</h2>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {success && <p className="text-sm text-green-600">{success}</p>}

        <div className="space-y-1.5">
          <label htmlFor="set-name" className="text-sm font-medium">Nama Organisasi</label>
          <input id="set-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required
            className="flex h-10 w-full rounded-none border-2 border-ink bg-paper px-3 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta" />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="set-type" className="text-sm font-medium">Jenis Usaha</label>
          <select id="set-type" value={form.business_type} onChange={(e) => setForm((f) => ({ ...f, business_type: e.target.value }))}
            className="flex h-10 w-full rounded-none border-2 border-ink bg-paper px-3 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta">
            {BUSINESS_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="set-addr" className="text-sm font-medium">Alamat</label>
          <textarea id="set-addr" rows={3} value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            className="flex min-h-[100px] w-full resize-none rounded-none border-2 border-ink bg-paper px-4 py-3 text-sm text-ink placeholder:text-ink-soft/40 shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta" />
        </div>

        <button type="submit" disabled={saving}
          className="border-2 border-ink bg-terracotta px-5 py-2 text-sm font-bold text-cream shadow-mid transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-thin disabled:opacity-50">
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </form>

      {/* Danger Zone */}
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 space-y-3">
        <h2 className="font-semibold text-destructive">Zona Berbahaya</h2>
        <p className="text-sm text-muted-foreground">Tindakan ini tidak dapat dibatalkan. Semua data organisasi akan dihapus permanen.</p>
        <button onClick={() => setShowDeleteModal(true)}
          className="border-2 border-ink bg-rose px-4 py-2 text-sm font-bold text-ink shadow-thin transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none">
          Hapus Organisasi
        </button>
      </div>

      {/* Delete Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background rounded-xl border shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-semibold text-destructive">Hapus Organisasi</h2>
            <p className="text-sm">Ketik <strong>{org?.name}</strong> untuk mengonfirmasi penghapusan.</p>
            <input value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} placeholder={org?.name}
              className="flex h-10 w-full rounded-none border-2 border-ink bg-paper px-3 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta" />
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteModal(false)} className="flex-1 rounded-lg border px-4 py-2 text-sm">Batal</button>
              <button onClick={handleDelete} disabled={deleteConfirm !== org?.name || deleting}
                className="flex-1 rounded-lg bg-destructive px-4 py-2 text-sm text-white disabled:opacity-40">
                {deleting ? 'Menghapus...' : 'Hapus Selamanya'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
