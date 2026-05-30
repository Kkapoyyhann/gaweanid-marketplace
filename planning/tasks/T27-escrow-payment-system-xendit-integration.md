# T27: Escrow Payment System (Xendit Integration)


Penanggung Jawab:  
Backend Dev C (Reviews + Payments + Admin)

**Mengapa task ini penting:** Escrow payment melindungi kedua belah pihak — uang klien aman sampai job selesai, pekerja dijamin dibayar setelah job selesai.

Diagram:  
![Diagram untuk T27][image31]  
Apa yang harus dilakukan:

* Create database tables for the payment system:  
* transactions table: id (uuid PK), job_id (FK → jobs, UNIQUE), client_id (FK → profiles), worker_id (FK → profiles), amount (integer, in IDR — no decimals), platform_fee (integer, calculated as 10% of amount), worker_payout (integer, amount - platform_fee), status (enum: pending_payment/paid/held_in_escrow/released/refunded/disputed), payment_method (enum: bank_transfer/ewallet/qris), xendit_invoice_id (text, nullable), xendit_payment_id (text, nullable), paid_at (timestamptz, nullable), released_at (timestamptz, nullable), created_at, updated_at  
* payment_methods table (optional, for saved methods): id, user_id, type, provider, account_number_masked, is_default, created_at  
* RLS policies: client can see own transactions, worker can see transactions where they are worker_id, admin can see all  
* Add index on transactions(job_id), transactions(client_id), transactions(worker_id)  
* Create Supabase migration: supabase/migrations/YYYYMMDD_payment_tables.sql  
* Set up Xendit SDK integration in packages/db/src/xendit.ts:  
* Install xendit-node package  
* Create XenditClient wrapper with methods: createInvoice(), getInvoiceStatus(), createDisbursement()  
* Use environment variable XENDIT_SECRET_KEY (test mode key for development)  
* Support payment channels: Bank Transfer (BCA, BNI, Mandiri, BRI), E-Wallet (OVO, GoPay, DANA, ShopeePay), QRIS  
* Implement escrow flow API routes in apps/web/app/api/payments/:  
* POST /api/payments/create — Client initiates payment when job is assigned. Body: { job_id }. Creates Xendit invoice with job amount. Returns payment URL for client. Status → pending_payment  
* POST /api/payments/webhook — Xendit webhook handler (verify webhook signature with x-callback-token). On payment success: update transaction status → held_in_escrow, update paid_at. On failure: status → pending_payment (allow retry)  
* POST /api/payments/release — Release escrow to worker. Triggered when job status → completed AND client confirms OR after 48-hour auto-release. Creates Xendit disbursement to worker's bank account. Status → released  
* GET /api/payments/\[job_id\] — Get payment status for a job. Returns transaction object with status  
* GET /api/payments/history — Get payment history for current user (client or worker). Paginated, sorted by created_at desc  
* Implement escrow business logic in packages/db/src/escrow.ts:  
* createEscrowPayment(jobId, clientId) — Calculate amount from job, create transaction + Xendit invoice  
* handlePaymentSuccess(xenditInvoiceId) — Update transaction to held_in_escrow  
* releaseEscrowToWorker(transactionId) — Create disbursement, update status to released  
* refundToClient(transactionId) — For dispute resolution (Phase 2), refund via Xendit  
* Auto-release cron logic: find transactions in held_in_escrow where job is completed for \> 48 hours  
* Add Zod schemas in packages/types/src/payments.ts:  
* CreatePaymentSchema, WebhookPayloadSchema, TransactionResponse, PaymentHistoryQuery  
* Platform fee calculation: 10% of job amount (configurable via env PLATFORM_FEE_PERCENT)

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* NO cryptocurrency payments  
* NO international payment methods (IDR only)  
* NO recurring/subscription payments  
* NO split payments (one client, one worker per transaction)  
* NO real money in development — use Xendit TEST mode keys only  
* DO NOT store full bank account numbers — only masked versions  
* DO NOT bypass webhook signature verification  
* DO NOT release escrow before job completion confirmation

Dependensi:  
Depends On: T25  
Blocks: T31  
Referensi:

* apps/web/app/api/jobs/route.ts — API route handler pattern (from T10)  
* packages/db/src/job-transitions.ts — State machine pattern — reuse for payment status transitions: pending_payment → held_in_escrow → released (from T19)  
* packages/db/src/client.ts — Supabase client setup, reuse pattern for Xendit client wrapper (from T8)  
* supabase/migrations/ — Migration file conventions (from T5) **API/Type References** (contracts to implement against):  
* packages/types/src/jobs.ts — Job type with amount field, job_id reference (from T10)  
* packages/types/src/index.ts — Barrel export pattern (from T7) **External References** (libraries and frameworks):  
* Xendit Node.js SDK: https://docs.xendit.co/libraries/node — Installation, InvoiceClient, DisbursementClient  
* Xendit Invoice API: https://docs.xendit.co/api-reference\#invoices — Create invoice, webhook payload format  
* Xendit Disbursement API: https://docs.xendit.co/api-reference\#disbursements — Create disbursement to bank account  
* Xendit Webhook verification: https://docs.xendit.co/api-reference\#callbacks — x-callback-token verification  
* Xendit Test Mode: https://docs.xendit.co/getting-started\#test-environment — Test card numbers, test e-wallet flows

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Complete escrow payment flow (happy path)  
    Tool: Bash (curl)  
    Preconditions: Job in 'assigned' status, client authenticated, Xendit TEST mode keys configured  
    Steps:  
      1\. curl -X POST /api/payments/create -H 'Authorization: Bearer {client_token}' -d '{"job_id": "{assigned_job_id}"}'  
      2\. Assert: 201 response with payment_url (Xendit invoice URL) and transaction_id  
      3\. Assert: transaction status is 'pending_payment' in database  
      4\. Simulate Xendit webhook: curl -X POST /api/payments/webhook -H 'x-callback-token: {test_token}' -d '{"id": "{xendit_invoice_id}", "status": "PAID", "amount": 150000}'  
      5\. Assert: transaction status updated to 'held_in_escrow', paid_at is set  
      6\. Update job to 'completed': curl -X PATCH /api/jobs/{id}/status -d '{"status": "completed"}'  
      7\. curl -X POST /api/payments/release -H 'Authorization: Bearer {admin_or_system_token}' -d '{"transaction_id": "{txn_id}"}'  
      8\. Assert: transaction status is 'released', released_at is set, worker_payout \= amount * 0.9  
    Expected Result: Full escrow lifecycle works: create → pay → hold → release  
    Failure Indicators: Wrong status transitions, missing timestamps, incorrect fee calculation  
    Evidence: .sisyphus/evidence/task-27-escrow-flow.txt

  Scenario: Webhook signature verification blocks invalid request  
    Tool: Bash (curl)  
    Preconditions: Webhook endpoint active  
    Steps:  
      1\. curl -X POST /api/payments/webhook -H 'x-callback-token: INVALID_TOKEN' -d '{"id": "fake", "status": "PAID"}'  
      2\. Assert: 401 or 403 response  
      3\. Assert: No transaction status changes in database  
    Expected Result: Invalid webhook rejected, no state mutation  
    Failure Indicators: 200 response, transaction status changed without valid signature  
    Evidence: .sisyphus/evidence/task-27-webhook-security.txt

  Scenario: Platform fee calculation accuracy  
    Tool: Bash (curl)  
    Preconditions: Job with amount 250000 IDR  
    Steps:  
      1\. Create payment for job with amount 250000  
      2\. Assert transaction.amount \= 250000  
      3\. Assert transaction.platform_fee \= 25000 (10%)  
      4\. Assert transaction.worker_payout \= 225000 (90%)  
      5\. Test with amount 333333 — assert fee \= 33333, payout \= 299999 (integer math, floor)  
    Expected Result: Fee calculation uses integer arithmetic, no floating point errors  
    Failure Indicators: Floating point decimals in amount, rounding errors, fee \!= floor(amount * 0.1)  
    Evidence: .sisyphus/evidence/task-27-fee-calculation.txt  
Pesan Commit:  
feat(payments): add escrow payment system with Xendit integration, webhook handling, and disbursement
