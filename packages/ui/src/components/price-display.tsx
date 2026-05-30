import * as React from 'react';
import { cn } from '../lib/cn';

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export interface PriceDisplayProps {
  amount: number;
  /** Optional secondary amount, renders a `min – max` range. */
  amountMax?: number;
  /** e.g. " / jam" — appears after the formatted amount. */
  suffix?: string;
  className?: string;
}

export function PriceDisplay({
  amount,
  amountMax,
  suffix,
  className,
}: PriceDisplayProps): React.ReactElement {
  const text =
    amountMax === undefined ? formatIDR(amount) : `${formatIDR(amount)} – ${formatIDR(amountMax)}`;
  return (
    <span className={cn('font-semibold tabular-nums text-foreground', className)}>
      {text}
      {suffix ? <span className="font-normal text-muted-foreground">{suffix}</span> : null}
    </span>
  );
}
