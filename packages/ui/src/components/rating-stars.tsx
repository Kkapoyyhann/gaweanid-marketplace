import * as React from 'react';
import { StarRating } from './star-rating';

export interface RatingStarsProps {
  /** Rating value 0-5, supports halves (e.g. 4.5). */
  rating: number;
  /** Pixel size of each star. */
  size?: number;
  className?: string;
}

/** Read-only star display wrapping the SVG-based StarRating to maintain backwards compatibility. */
export function RatingStars({ rating, size = 16, className }: RatingStarsProps) {
  return (
    <StarRating 
      value={rating} 
      size={size} 
      className={className} 
      readonly 
    />
  );
}
