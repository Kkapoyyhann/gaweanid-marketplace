'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

const ROLE_LABELS: Record<string, string> = {
  owner: 'Pemilik', admin: 'Admin', manager: 'Manajer', viewer: 'Penonton',
};

const ROLE_STYLES: Record<string, string> = {
  owner:   'bg-indigo text-cream border-indigo',
  admin:   'bg-terracotta text-cream border-terracotta',
  manager: 'bg-jade text-cream border-jade',
  viewer:  'bg-paper-2 text-ink border-ink',
};

interface Member {
  id: string; user_id: string; role: string; invited_at: string; joined_at: string | null;
  profiles?: { full_name: string | null; avatar_url: string | null };
}

const INPUT_CLS = 'mt-1 flex h-10 w-full border-2 border-ink bg-paper px-3 py-1 text-sm font-bold text-ink shadow-thin focus:outline-none focus:ring-2 focus:ring-terracotta';

export default function AnggotaPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const [members, setMembers]       = useState<Member[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteForm, setInviteForm] = useState({ identifier: '', role: 'viewer' });
  const [inviteLoading, setInviteLoading] = useState(false);
  const [error, setError]           = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const res  = await fetch(`/api/organizations/${orgId}/members`);
    const json = await res.json();
    setMembers(json.data ?? []);
    setLoading(false);
  }, [orgId]);

  useEffect(() => { void load(); }, [load]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteLoading(true); setError('');
    try {
      const res  = await fetch(`/api/organizations/${orgId}/members`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inviteForm),
      });
      const json = await res.json();
      if (!res.ok) { setError(json.error ?? 'Gagal mengundang'); return; }
      setShowInvite(false);
      setInviteForm({ identifier: '', role: 'viewer' });
      void load();
    } catch { setError('Terjadi kesalahan. Silakan coba lagi.'); }
    finally   { setInviteLoading(false); }
  };

  const handleRemove = async (memberId: string) => {
    if (!confirm('Hapus anggota ini?')) return;
    const res  = await fetch(`/api/organizations/${orgId}/members/${memberId}`, { method: 'DELETE' });
    if (!res.ok) {
      const json = await res.json().catch(() => ({})) as Record<string, unknown>;
      setError(typeof json.error === 'string' ? json.error : 'Gagal menghapus anggota');
      return;
    }
    void load();
  };

  const handleRoleChange = async (memberId: string, role: string) => {
    const res  = await fetch(`/api/organizations/${orgId}/members/${memberId}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({})) as Record<string, unknown>;
      setError(typeof json.error === 'string' ? json.error : 'Gagal mengubah peran');
      return;
    }
    void load();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-4 border-ink bg-paper shadow-mid px-6 py-5 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-serif text-2xl font-black text-ink">Anggota</h1>
          <p className="text-sm text-ink-soft">{members.length} anggota terdaftar</p>
        </div>
        <button
          onClick={() => setShowInvite(true)}
          className="border-4 border-ink bg-terracotta px-5 py-2.5 text-sm font-black uppercase tracking-widest text-cream shadow-mid transition-all hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-none"
        >
          + Undang Anggota
        </button>
      </div>

      {error && (
        <div className="border-2 border-destructive bg-destructive/10 px-4 py-3 text-sm font-bold text-destructive">
          {error}
        </div>
      )}

      {/* Invite Modal */}
      {showInvite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md border-4 border-ink bg-paper shadow-thick">
            <div className="border-b-4 border-ink bg-ink px-6 py-4">
              <h2 className="font-black uppercase tracking-widest text-paper">Undang Anggota</h2>
            </div>
            <div className="p-6 space-y-4">
              {error && <p className="text-sm font-bold text-destructive">{error}</p>}
              <form onSubmit={handleInvite} className="space-y-4">
                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-ink">Email atau nomor HP</label>
                  <input
                    className={INPUT_CLS}
                    placeholder="anggota@email.com atau 08123456789"
                    value={inviteForm.identifier}
                    onChange={(e) => setInviteForm((f) => ({ ...f, identifier: e.target.value }))}
                    required
                  />
                  <p className="mt-1 text-xs text-ink-soft">Anggota harus sudah memiliki akun GaweanID.</p>
                </div>
                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-ink">Peran</label>
                  <select
                    className={INPUT_CLS}
                    value={inviteForm.role}
                    onChange={(e) => setInviteForm((f) => ({ ...f, role: e.target.value }))}
                  >
                    {['viewer', 'manager', 'admin'].map((r) => (
                      <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => { setShowInvite(false); setError(''); }}
                    className="flex-1 border-2 border-ink bg-paper px-4 py-2 text-sm font-black uppercase tracking-widest text-ink shadow-thin transition-all hover:-translate-y-0.5 hover:shadow-mid"
                  >Batal</button>
                  <button
                    type="submit"
                    disabled={inviteLoading}
                    className="flex-1 border-2 border-ink bg-terracotta px-4 py-2 text-sm font-black uppercase tracking-widest text-cream shadow-mid disabled:opacity-50"
                  >{inviteLoading ? 'Mengundang...' : 'Undang'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="border-4 border-ink bg-paper shadow-mid overflow-hidden">
        <div className="border-b-4 border-ink bg-ink px-5 py-3">
          <div className="grid grid-cols-4 text-[10px] font-black uppercase tracking-widest text-paper">
            <span>Nama</span>
            <span>Peran</span>
            <span>Bergabung</span>
            <span className="text-right">Aksi</span>
          </div>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-ink-soft">Memuat...</p>
        ) : members.length === 0 ? (
          <p className="py-12 text-center text-sm text-ink-soft">Belum ada anggota. Undang yang pertama!</p>
        ) : (
          <div>
            {members.map((m, i) => (
              <div
                key={m.id}
                className={`grid grid-cols-4 items-center px-5 py-4 hover:bg-paper-2 transition-colors ${i !== 0 ? 'border-t-2 border-ink' : ''}`}
              >
                {/* Nama */}
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 border-2 border-ink bg-terracotta flex items-center justify-center text-xs font-black text-cream shadow-thin shrink-0">
                    {(m.profiles?.full_name ?? 'U').charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm font-bold text-ink truncate">
                    {m.profiles?.full_name ?? `Pengguna #${m.user_id.slice(0, 8)}`}
                  </span>
                </div>

                {/* Peran */}
                <div>
                  {m.role === 'owner' ? (
                    <span className={`inline-block border-2 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${ROLE_STYLES[m.role] ?? 'bg-paper border-ink text-ink'}`}>
                      {ROLE_LABELS[m.role]}
                    </span>
                  ) : (
                    <select
                      value={m.role}
                      onChange={(e) => handleRoleChange(m.id, e.target.value)}
                      className="border-2 border-ink bg-paper px-2 py-1 text-xs font-black uppercase tracking-wider text-ink shadow-thin outline-none cursor-pointer"
                    >
                      {['viewer', 'manager', 'admin'].map((r) => (
                        <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Bergabung */}
                <span className="text-xs text-ink-soft">
                  {m.joined_at ? new Date(m.joined_at).toLocaleDateString('id-ID') : '—'}
                </span>

                {/* Aksi */}
                <div className="text-right">
                  {m.role !== 'owner' && (
                    <button
                      onClick={() => handleRemove(m.id)}
                      className="border-2 border-destructive px-2 py-0.5 text-xs font-black uppercase tracking-wider text-destructive hover:bg-destructive hover:text-paper transition-colors"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
