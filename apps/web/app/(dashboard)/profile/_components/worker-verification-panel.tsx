'use client';

import { useEffect, useState, type FormEvent } from 'react';

import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@gaweanid/ui';
import type { VerificationStatus } from '@gaweanid/types';

interface VerificationState {
  status: VerificationStatus | null;
  rejection_reason?: string | null;
  submitted_at?: string | null;
}

const STATUS_COPY: Record<VerificationStatus, string> = {
  pending: 'Menunggu review admin',
  approved: 'Terverifikasi',
  rejected: 'Ditolak, silakan kirim ulang',
};

export function WorkerVerificationPanel() {
  const [state, setState] = useState<VerificationState | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadStatus() {
    setLoading(true);
    const res = await fetch('/api/verification/status');
    const body = await res.json().catch(() => ({}));
    setState((body.data ?? body) as VerificationState);
    setLoading(false);
  }

  useEffect(() => {
    void loadStatus();
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const form = new FormData(formElement);
      const res = await fetch('/api/verification/submit', {
        method: 'POST',
        body: form,
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? 'Gagal mengirim verifikasi');
      setMessage('Verifikasi terkirim. Tim admin akan meninjau dokumen Anda.');
      formElement.reset();
      await loadStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim verifikasi');
    } finally {
      setSubmitting(false);
    }
  }

  const approved = state?.status === 'approved';

  return (
    <Card>
      <CardHeader>
        <CardTitle>Verifikasi Identitas</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <p className="text-sm text-muted-foreground">Memuat status verifikasi...</p>
        ) : (
          <div className="rounded-md border border-border bg-muted/30 px-4 py-3 text-sm">
            <p className="font-semibold text-foreground">
              {state?.status ? STATUS_COPY[state.status] : 'Belum mengirim verifikasi'}
            </p>
            {state?.rejection_reason ? (
              <p className="mt-1 text-destructive">Alasan: {state.rejection_reason}</p>
            ) : null}
            {state?.submitted_at ? (
              <p className="mt-1 text-xs text-muted-foreground">
                Dikirim {new Date(state.submitted_at).toLocaleDateString('id-ID')}
              </p>
            ) : null}
          </div>
        )}

        {!approved ? (
          <form onSubmit={onSubmit} className="space-y-3">
            <Input name="full_name_ktp" placeholder="Nama sesuai KTP" required />
            <Input name="ktp_number" placeholder="16 digit NIK" inputMode="numeric" maxLength={16} required />
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-foreground">Foto KTP</span>
              <input name="ktp_image" type="file" accept="image/jpeg,image/png" required className="block w-full text-sm font-medium text-ink-soft file:mr-3 file:rounded-none file:border-2 file:border-ink file:bg-terracotta file:px-4 file:py-2 file:text-sm file:font-bold file:text-cream file:shadow-thin hover:file:bg-saffron hover:file:text-ink" />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-foreground">Foto selfie</span>
              <input name="selfie_image" type="file" accept="image/jpeg,image/png" required className="block w-full text-sm font-medium text-ink-soft file:mr-3 file:rounded-none file:border-2 file:border-ink file:bg-terracotta file:px-4 file:py-2 file:text-sm file:font-bold file:text-cream file:shadow-thin hover:file:bg-saffron hover:file:text-ink" />
            </label>
            {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
            {message ? <p role="status" className="text-sm text-green-700">{message}</p> : null}
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Mengirim...' : 'Kirim Verifikasi'}
            </Button>
          </form>
        ) : null}
      </CardContent>
    </Card>
  );
}
