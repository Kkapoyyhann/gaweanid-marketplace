'use client';

import { useEffect, useState } from 'react';

import { Card, CardContent, RatingStars, StarRating } from '@gaweanid/ui';

interface ReviewItem {
  id: string;
  reviewer_name: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diffMs / 86400000);
  if (days <= 0) return 'hari ini';
  if (days === 1) return 'kemarin';
  if (days < 30) return `${days} hari lalu`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} bulan lalu`;
  return `${Math.floor(months / 12)} tahun lalu`;
}

export function ReviewList({
  userId,
  ratingAvg,
  ratingCount,
}: {
  userId: string;
  ratingAvg: number;
  ratingCount: number;
}) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`/api/reviews/user/${userId}`)
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((json) => active && setReviews(json.data ?? []))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="flex items-center gap-3" data-testid="review-summary">
        <StarRating value={ratingAvg} readonly size={20} />
        <span className="text-sm font-medium">
          {ratingAvg.toLocaleString('id-ID', { maximumFractionDigits: 1 })} dari 5 ({ratingCount}{' '}
          ulasan)
        </span>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat ulasan...</p>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground" data-testid="review-empty">
          Belum ada ulasan
        </p>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <Card key={r.id} data-testid="review-card">
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{r.reviewer_name || 'Pengguna'}</span>
                  <span className="text-xs text-muted-foreground">{relativeTime(r.created_at)}</span>
                </div>
                <RatingStars rating={r.rating} size={14} />
                {r.comment ? <p className="text-sm text-foreground">{r.comment}</p> : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
