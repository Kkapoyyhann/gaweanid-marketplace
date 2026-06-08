'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button, Card, CardContent, CardHeader, CardTitle, StarRating } from '@gaweanid/ui';

import { showToast } from './toast';

interface ReviewFormProps {
  jobId: string;
  categoryName?: string | null;
}

/**
 * Review form (T22) — shown on the job detail page when the job is completed
 * and the viewer is the client owner. Submits to POST /api/reviews; on success
 * the job transitions to 'reviewed' (via the T11 review trigger).
 */
export function ReviewForm({ jobId, categoryName }: ReviewFormProps) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  if (done) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (rating < 1) {
      setError('Pilih rating');
      return;
    }
    if (comment.length > 0 && comment.length < 10) {
      setError('Ulasan minimal 10 karakter');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_id: jobId, rating, comment: comment || undefined }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Gagal mengirim ulasan');
      }
      showToast('Ulasan berhasil dikirim', 'success');
      setDone(true);
      router.refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Terjadi kesalahan', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card data-testid="review-form">
      <CardHeader>
        <CardTitle>Beri Ulasan</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Rating</label>
            <StarRating value={rating} onChange={setRating} />
            {error ? <p className="mt-1 text-sm text-destructive">{error}</p> : null}
          </div>

          {categoryName ? (
            <p className="text-xs text-muted-foreground">Kategori: {categoryName}</p>
          ) : null}

          <div>
            <label htmlFor="review-comment" className="mb-1 block text-sm font-medium">
              Ulasan (opsional)
            </label>
            <textarea
              id="review-comment"
              data-testid="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Ceritakan pengalaman Anda..."
              className="w-full rounded-none border-2 border-ink bg-paper px-4 py-3 text-sm text-ink placeholder:text-ink-soft/40 shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            />
          </div>

          <Button type="submit" disabled={submitting} data-testid="btn-kirim-ulasan">
            {submitting ? 'Mengirim...' : 'Kirim Ulasan'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
