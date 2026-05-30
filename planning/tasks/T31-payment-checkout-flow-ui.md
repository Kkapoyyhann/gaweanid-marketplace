# T31: Payment & Checkout Flow UI


Penanggung Jawab:  
Frontend Developer

**Mengapa task ini penting:** Payment flow harus sangat jelas dan aman — user harus paham berapa yang dibayar, kapan, dan ke siapa. Kesalahan di sini \= kehilangan kepercayaan user.

Diagram:  
![Diagram untuk T31][image35]  
Apa yang harus dilakukan:

* Implement the payment/checkout flow consuming T27 escrow APIs and following T29 Stitch design prompts:  
* **Payment Initiation Page** (apps/web/app/(dashboard)/pembayaran/\[jobId\]/page.tsx):  
* Job summary card: job title, worker name + avatar, agreed price  
* Amount breakdown: Subtotal (worker rate), Biaya Layanan (10%), Total  
* Payment method selector tabs: "Transfer Bank" | "E-Wallet" | "QRIS"  
* Each tab shows relevant options (BCA, Mandiri, BNI for bank; OVO, GoPay, DANA for e-wallet; QR code for QRIS)  
* "Bayar Sekarang" CTA button (orange \#F97316) — calls POST /api/payments/create  
* Redirects to payment status page after creation  
* **Payment Status Page** (apps/web/app/(dashboard)/pembayaran/status/\[transactionId\]/page.tsx):  
* Large status icon: ⏳ pending (yellow), ✅ success (green), ❌ failed (red)  
* Transaction details: ID, amount, method, timestamp  
* For pending: countdown timer showing expiry (e.g., "Bayar sebelum 23:59"), copy VA number / show QR  
* For success: "Pembayaran berhasil\! Dana ditahan hingga pekerjaan selesai" + "Kembali ke Pekerjaan" button  
* For failed: "Pembayaran gagal" + "Coba Lagi" button  
* Auto-poll status every 5s via GET /api/payments/{transactionId} (or Supabase Realtime on transactions table)  
* **Payment History Page** (apps/web/app/(dashboard)/pembayaran/page.tsx):  
* Transaction list with: status badge (Menunggu Pembayaran → yellow, Ditahan → blue, Selesai → green, Dikembalikan → red), amount formatted Rp (e.g., "Rp 350.000"), date, counterparty name  
* Filter dropdown by status: Semua / Menunggu / Ditahan / Selesai / Dikembalikan  
* Empty state: "Belum ada transaksi"  
* Pagination (10 per page)  
* **Escrow Release UI** (within job detail page at apps/web/app/(dashboard)/pekerjaan/\[id\]/page.tsx):  
* When job status \= completed and transaction exists with status held:  
* Show escrow banner: "Dana ditahan: Rp {amount}. Konfirmasi untuk melepaskan pembayaran ke pekerja."  
* "Lepaskan Pembayaran" button → calls POST /api/payments/{id}/release  
* Confirmation modal: "Anda yakin ingin melepaskan pembayaran Rp {amount} ke {worker_name}?"  
* All currency formatted as Indonesian Rupiah: Rp XX.XXX (dot separator, no decimals)  
* All text in Bahasa Indonesia

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT implement actual Xendit redirect/webhook handling in frontend (backend handles this in T27)  
* Do NOT store payment credentials or card numbers in frontend  
* Do NOT implement subscription/recurring payments  
* Do NOT add tipping functionality  
* Do NOT implement refund initiation from client side (admin-only via disputes)

Dependensi:  
Depends On: T27, T29  
Blocks: T34  
Referensi:

* apps/web/app/(dashboard)/pekerjaan/\[id\]/page.tsx — Job detail page pattern for adding escrow release section (from T15/T16)  
* packages/ui/src/components/Badge.tsx — Status badge component pattern for payment status badges (from T5)  
* apps/web/app/(dashboard)/pekerjaan/page.tsx — List page with filters pattern for payment history (from T15) **API/Type References** (contracts to implement against):  
* packages/types/src/payment.ts — Transaction, PaymentMethod, CreatePaymentInput Zod schemas (from T27)  
* apps/web/app/api/payments/create/route.ts — POST create payment endpoint (from T27)  
* apps/web/app/api/payments/\[id\]/route.ts — GET payment status endpoint (from T27)  
* apps/web/app/api/payments/\[id\]/release/route.ts — POST release escrow endpoint (from T27)  
* packages/db/src/escrow.ts — createEscrowPayment(), releaseEscrowToWorker() functions (from T27) **External References** (libraries and frameworks):  
* Intl.NumberFormat for Rupiah: new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 })  
* Xendit payment flow UX: https://docs.xendit.co/payment-link/integration — Reference for status states

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Complete payment initiation flow  
    Tool: Playwright  
    Preconditions: Client authenticated, job in 'completed' status with agreed price Rp 300.000, worker assigned  
    Steps:  
      1\. Navigate to /pembayaran/{jobId}  
      2\. Assert: job summary card shows job title and worker name  
      3\. Assert: amount breakdown shows Subtotal Rp 300.000, Biaya Layanan Rp 30.000, Total Rp 330.000  
      4\. Click 'Transfer Bank' tab  
      5\. Assert: bank options visible (BCA, Mandiri, BNI)  
      6\. Select 'BCA'  
      7\. Click 'Bayar Sekarang' button  
      8\. Assert: redirected to /pembayaran/status/{transactionId}  
      9\. Assert: status page shows pending icon (yellow) with VA number  
      10\. Screenshot: .sisyphus/evidence/task-31-payment-initiation.png  
    Expected Result: Payment created via API, user redirected to pending status page with VA details  
    Failure Indicators: API call fails, no redirect, amount calculation wrong, VA number missing  
    Evidence: .sisyphus/evidence/task-31-payment-initiation.png

  Scenario: Payment status transitions  
    Tool: Playwright  
    Preconditions: Transaction exists in 'pending' state  
    Steps:  
      1\. Navigate to /pembayaran/status/{transactionId}  
      2\. Assert: pending state with yellow icon and countdown timer  
      3\. Simulate payment success (update transaction status in DB to 'held')  
      4\. Wait 5s (polling interval)  
      5\. Assert: status changes to success with green icon  
      6\. Assert: text shows 'Pembayaran berhasil\! Dana ditahan hingga pekerjaan selesai'  
      7\. Assert: 'Kembali ke Pekerjaan' button visible and links to /pekerjaan/{jobId}  
      8\. Screenshot: .sisyphus/evidence/task-31-payment-success.png  
    Expected Result: Status auto-updates from pending to held/success without page reload  
    Failure Indicators: Status doesn't auto-update, wrong icon/text, countdown not showing  
    Evidence: .sisyphus/evidence/task-31-payment-success.png

  Scenario: Escrow release from job detail page  
    Tool: Playwright  
    Preconditions: Client authenticated, job completed, transaction status \= 'held', amount Rp 330.000  
    Steps:  
      1\. Navigate to /pekerjaan/{jobId}  
      2\. Assert: escrow banner visible with text containing 'Dana ditahan: Rp 330.000'  
      3\. Click 'Lepaskan Pembayaran' button  
      4\. Assert: confirmation modal appears with worker name and amount  
      5\. Click 'Ya, Lepaskan' in modal  
      6\. Assert: API call to /api/payments/{id}/release succeeds  
      7\. Assert: banner updates to 'Pembayaran telah dilepaskan ke {worker_name}'  
      8\. Screenshot: .sisyphus/evidence/task-31-escrow-release.png  
    Expected Result: Escrow release flow works with confirmation, banner updates after release  
    Failure Indicators: Modal doesn't appear, API call fails, banner doesn't update  
    Evidence: .sisyphus/evidence/task-31-escrow-release.png

  Scenario: Payment history with filters  
    Tool: Playwright  
    Preconditions: Client with 5 transactions (2 held, 1 completed, 1 refunded, 1 pending)  
    Steps:  
      1\. Navigate to /pembayaran  
      2\. Assert: 5 transaction cards visible  
      3\. Assert: each card shows status badge with correct color (yellow/blue/green/red)  
      4\. Assert: amounts formatted as 'Rp XXX.XXX'  
      5\. Select 'Ditahan' from status filter dropdown  
      6\. Assert: only 2 transaction cards visible  
      7\. Select 'Semua' to reset  
      8\. Assert: 5 cards visible again  
      9\. Screenshot: .sisyphus/evidence/task-31-payment-history.png  
    Expected Result: Payment history displays correctly with working status filter  
    Failure Indicators: Wrong status colors, amounts not in Rupiah format, filter not working  
    Evidence: .sisyphus/evidence/task-31-payment-history.png  
Pesan Commit:  
feat(payments-ui): implement payment initiation, status tracking, history, and escrow release UI
