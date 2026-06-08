'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

const ROLE_LABELS: Record<string, string> = {
  owner: 'Pemilik', admin: 'Admin', manager: 'Manajer', viewer: 'Penonton',
};
const ROLE_COLORS: Record<string, string> = {
  owner: 'bg-purple-100 text-purple-700', admin: 'bg-blue-100 text-blue-700',
  manager: 'bg-green-100 text-green-700', viewer: 'bg-gray-100 text-gray-600',
};

interface Member {
  id: string; user_id: string; role: string; invited_at: string; joined_at: string | null;
  profiles?: { full_name: string | null; avatar_url: string | null };
}

export default function AnggotaPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteForm, setInviteForm] = useState({ identifier: '', role: 'viewer' });
  const [inviteLoading, setInviteLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/organizations/${orgId}/members`);
    const json = await res.json();
    setMembers(json.data ?? []);
    setLoading(false);
  }, [orgId]);

  useEffect(() => { void load(); }, [load]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteLoading(true); setError('');
    const res = await fetch(`/api/organizations/${orgId}/members`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inviteForm),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.message ?? 'Gagal mengundang'); setInviteLoading(false); return; }
    setShowInvite(false); setInviteForm({ identifier: '', role: 'viewer' }); void load();
    setInviteLoading(false);
  };

  const handleRemove = async (memberId: string) => {
    if (!confirm('Hapus anggota ini?')) return;
    await fetch(`/api/organizations/${orgId}/members/${memberId}`, { method: 'DELETE' });
    void load();
  };

  const handleRoleChange = async (memberId: string, role: string) => {
    await fetch(`/api/organizations/${orgId}/members/${memberId}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    void load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Anggota</h1>
          <p className="text-sm text-muted-foreground">{members.length} anggota terdaftar</p>
        </div>
        <button
          onClick={() => setShowInvite(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          + Undang Anggota
        </button>
      </div>

      {/* Invite Modal */}
      {showInvite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background rounded-xl border shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-semibold">Undang Anggota</h2>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <form onSubmit={handleInvite} className="space-y-3">
              <div>
                <label className="text-sm font-medium">Email atau nomor HP anggota</label>
                <input
                  className="mt-1 flex h-10 w-full rounded-none border-2 border-ink bg-paper px-3 py-1 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
                  placeholder="contoh: anggota@email.com atau 08123456789"
                  value={inviteForm.identifier}
                  onChange={(e) => setInviteForm((f) => ({ ...f, identifier: e.target.value }))}
                  required
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Anggota harus sudah memiliki akun GaweanID.
                </p>
              </div>
              <div>
                <label className="text-sm font-medium">Peran</label>
                <select
                  className="mt-1 flex h-10 w-full rounded-none border-2 border-ink bg-paper px-3 py-1 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
                  value={inviteForm.role}
                  onChange={(e) => setInviteForm((f) => ({ ...f, role: e.target.value }))}
                >
                  {['viewer', 'manager', 'admin'].map((r) => (
                    <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowInvite(false)} className="flex-1 rounded-lg border px-4 py-2 text-sm">Batal</button>
                <button type="submit" disabled={inviteLoading} className="flex-1 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground">
                  {inviteLoading ? 'Mengundang...' : 'Undang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border bg-card overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Memuat...</div>
        ) : members.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Belum ada anggota.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/30">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Nama</th>
                <th className="px-4 py-3 text-left font-medium">Peran</th>
                <th className="px-4 py-3 text-left font-medium">Bergabung</th>
                <th className="px-4 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                        {(m.profiles?.full_name ?? 'U').charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium">{m.profiles?.full_name ?? `Pengguna #${m.user_id.slice(0, 8)}`}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {m.role === 'owner' ? (
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${ROLE_COLORS[m.role]}`}>{ROLE_LABELS[m.role]}</span>
                    ) : (
                      <select
                        value={m.role}
                        onChange={(e) => handleRoleChange(m.id, e.target.value)}
                        className={`border-2 border-ink px-2 py-1 text-xs font-bold uppercase tracking-wider shadow-thin outline-none cursor-pointer ${ROLE_COLORS[m.role]}`}
                      >
                        {['viewer', 'manager', 'admin'].map((r) => (
                          <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {m.joined_at ? new Date(m.joined_at).toLocaleDateString('id-ID') : '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {m.role !== 'owner' && (
                      <button
                        onClick={() => handleRemove(m.id)}
                        className="text-xs text-destructive hover:underline"
                      >
                        Hapus
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
