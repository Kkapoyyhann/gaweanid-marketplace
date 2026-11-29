export type PaymentHandoff =
  | { kind: 'external'; href: string }
  | { kind: 'internal'; href: string };

export function resolvePaymentHandoff(input: {
  transactionId: string;
  paymentUrl?: string | null;
}): PaymentHandoff {
  if (input.paymentUrl && /^https?:\/\//.test(input.paymentUrl)) {
    return { kind: 'external', href: input.paymentUrl };
  }

  return { kind: 'internal', href: `/pembayaran/status/${input.transactionId}` };
}

