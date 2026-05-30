import * as React from 'react';

import { cn } from '../lib/utils';
import { formatIDR } from '../lib/utils';

export interface PriceDisplayProps {
  /** Amount in IDR (integer). */
  amount: number;
  /** Optional suffix, e.g. "/jam". */
  suffix?: string;
  className?: string;
}

/** Formats an IDR amount, e.g. Rp 150.000. */
export function PriceDisplay({ amount, suffix, className }: PriceDisplayProps) {
  return (
    <span className={cn('font-semibold', className)} data-testid="price-display">
      {formatIDR(amount)}
      {suffix ? <span className="font-normal text-muted-foreground">{suffix}</span> : null}
    </span>
  );
}
