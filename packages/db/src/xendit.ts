/**
 * Xendit client wrapper (T27) — thin REST wrapper over the Xendit API using
 * fetch + Basic auth (no SDK dependency). TEST mode only in development.
 *
 * Env:
 *   XENDIT_SECRET_KEY        — secret API key (TEST key in dev)
 *   XENDIT_WEBHOOK_TOKEN     — x-callback-token used to verify webhooks
 *   PLATFORM_FEE_PERCENT     — default 10
 *
 * Docs: https://docs.xendit.co/api-reference
 */
const XENDIT_BASE = 'https://api.xendit.co';

function secretKey(): string {
  const key = process.env.XENDIT_SECRET_KEY;
  if (!key) throw new Error('Missing environment variable: XENDIT_SECRET_KEY');
  return key;
}

/** Basic auth header: base64("<secret>:"). */
function authHeader(): string {
  const token = Buffer.from(`${secretKey()}:`).toString('base64');
  return `Basic ${token}`;
}

export interface CreateInvoiceParams {
  externalId: string;
  amount: number; // IDR integer
  payerEmail?: string;
  description: string;
  /** Restrict to channels, e.g. ['BCA','BNI','OVO','QRIS']. */
  paymentMethods?: string[];
}

export interface XenditInvoice {
  id: string;
  status: string;
  invoice_url: string;
  amount: number;
}

export interface CreateDisbursementParams {
  externalId: string;
  amount: number;
  bankCode: string;
  accountHolderName: string;
  accountNumber: string;
  description?: string;
}

export interface XenditDisbursement {
  id: string;
  status: string;
  amount: number;
}

async function xenditFetch<T>(path: string, init: RequestInit): Promise<T> {
  const res = await fetch(`${XENDIT_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: authHeader(),
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });

  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message = typeof body.message === 'string' ? body.message : `Xendit error ${res.status}`;
    throw new Error(message);
  }
  return body as T;
}

export const XenditClient = {
  /** Create a hosted invoice; returns the payment URL. */
  async createInvoice(params: CreateInvoiceParams): Promise<XenditInvoice> {
    return xenditFetch<XenditInvoice>('/v2/invoices', {
      method: 'POST',
      body: JSON.stringify({
        external_id: params.externalId,
        amount: params.amount,
        payer_email: params.payerEmail,
        description: params.description,
        currency: 'IDR',
        payment_methods: params.paymentMethods,
      }),
    });
  },

  /** Fetch an invoice's current status. */
  async getInvoiceStatus(invoiceId: string): Promise<XenditInvoice> {
    return xenditFetch<XenditInvoice>(`/v2/invoices/${invoiceId}`, { method: 'GET' });
  },

  /** Disburse a payout to a worker's bank account. */
  async createDisbursement(params: CreateDisbursementParams): Promise<XenditDisbursement> {
    return xenditFetch<XenditDisbursement>('/disbursements', {
      method: 'POST',
      body: JSON.stringify({
        external_id: params.externalId,
        amount: params.amount,
        bank_code: params.bankCode,
        account_holder_name: params.accountHolderName,
        account_number: params.accountNumber,
        description: params.description ?? 'GaweanID payout',
      }),
    });
  },
};

/**
 * Verify a Xendit webhook callback token (constant-time compare).
 * Returns true only if XENDIT_WEBHOOK_TOKEN is configured AND matches.
 */
export function verifyWebhookToken(received: string | null): boolean {
  const expected = process.env.XENDIT_WEBHOOK_TOKEN;
  if (!expected || !received) return false;
  if (received.length !== expected.length) return false;
  let mismatch = 0;
  for (let i = 0; i < expected.length; i++) {
    mismatch |= expected.charCodeAt(i) ^ received.charCodeAt(i);
  }
  return mismatch === 0;
}
