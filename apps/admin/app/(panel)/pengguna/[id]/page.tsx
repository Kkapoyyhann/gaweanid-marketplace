'use client';

import { use, useEffect, useState } from 'react';

import { Avatar, Badge, Button, Card, CardContent, CardHeader, CardTitle, RatingStars } from '@gaweanid/ui';

import { ConfirmModal } from '../../../_components/confirm-modal';

interface UserDetail {
  id: string;
  full_name: string;
  role: string;
  phone: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  job_count: number;
  review_count: number;
  rating_avg: number | null;
}

const ROLE_LABEL: Record<string, string> = {
  CLIENT: 'Klien',
  WORKER: 'Pekerja',
  ADMIN: 'Admin',
};

export default function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function load() {
    fetch(`/api/admin/users/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setUser(json))
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(load, [id]);

  async function toggleStatus() {
    if (!user) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !user.is_active }),
      });
      if (!res.ok) throw new Error('Gagal memperbarui status');
      setUser({ ...user, is_active: !user.is_active });
    } catch {
      // swallow; keep UI state
    } finally {
      setSubmitting(false);
      setConfirmOpen(false);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Memuat...</p>;
  if (!user) return <p className="text-sm text-muted-foreground">Pengguna tidak ditemukan</p>;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          <Avatar name={user.full_name} src={user.avatar_url} size={64} />
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight">
                {user.full_name || '(tanpa nama)'}
              </h1>
              <Badge variant="secondary">{ROLE_LABEL[user.role] ?? user.role}</Badge>
              <Badge variant={user.is_active ? 'success' : 'destructive'} data-testid="user-status">
                {user.is_active ? 'Aktif' : 'Suspended'}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">Telepon: {user.phone ?? '-'}</p>
            <p className="text-sm text-muted-foreground">
              Terdaftar: {new Date(user.created_at).toLocaleDateString('id-ID')}
            </p>
          </div>
          {user.is_active ? (
            <Button variant="destructive" data-testid="btn-suspend" onClick={() => setConfirmOpen(true)}>
              Suspend
            </Button>
          ) : (
            <Button data-testid="btn-aktifkan" onClick={() => setConfirmOpen(true)}>
              Aktifkan
            </Button>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Pekerjaan Diposting</p>
            <p className="text-xl font-semibold">{user.job_count}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Ulasan Diterima</p>
            <p className="text-xl font-semibold">{user.review_count}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Rating</p>
            {user.rating_avg != null ? (
              <div className="flex items-center gap-2">
                <RatingStars rating={Number(user.rating_avg)} size={16} />
                <span className="text-sm font-medium">
                  {Number(user.rating_avg).toLocaleString('id-ID', { maximumFractionDigits: 1 })}
                </span>
              </div>
            ) : (
              <p className="text-xl font-semibold">-</p>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmModal
        open={confirmOpen}
        loading={submitting}
        title={
          user.is_active
            ? 'Yakin ingin men-suspend pengguna ini?'
            : 'Aktifkan kembali pengguna ini?'
        }
        confirmLabel={user.is_active ? 'Suspend' : 'Aktifkan'}
        onConfirm={toggleStatus}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
