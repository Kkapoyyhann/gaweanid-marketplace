# Auth & Email Setup — GaweanID

Panduan konfigurasi autentikasi Supabase: penyebab error "email rate limit
exceeded", cara cepat unblock saat development, dan setup yang benar untuk
production.

---

## Gejala

Saat mendaftar di web muncul:

```
email rate limit exceeded
```

## Penyebab

Signup via email (`supabase.auth.signUp`) memicu Supabase mengirim **email
konfirmasi**. Project cloud baru memakai **SMTP bawaan Supabase** yang sangat
dibatasi (sekitar 2–3 email/jam, dibagi untuk seluruh project). Email reset
password juga ikut memakai kuota yang sama. Beberapa kali percobaan daftar →
kuota habis → error tersebut.

> Catatan: `enable_confirmations = false` di
> `packages/db/supabase/config.toml` hanya berlaku untuk Supabase **lokal**.
> Project **cloud** mengabaikan file ini — pengaturannya ada di dashboard.

---

## Solusi A — Development (paling cepat)

Matikan konfirmasi email di dashboard supaya signup tidak mengirim email sama
sekali:

1. Dashboard → **Authentication → Providers → Email**
2. Matikan **"Confirm email"** → **Save**

Setelah ini signup langsung membuat user + sesi tanpa email, tanpa rate limit.
Trigger `handle_new_user` tetap membuat baris `profiles`.

## Solusi B — Tunggu

Limit reset otomatis sekitar 1 jam. Cocok kalau hanya kena karena testing
berulang.

## Solusi C — Production (benar)

Pakai **custom SMTP** agar tidak bergantung pada mailer test bersama:

1. Dashboard → **Authentication → SMTP Settings**
2. Isi kredensial provider (Resend / SendGrid / AWS SES / Mailgun)
3. Naikkan limit di **Authentication → Rate Limits**
4. Aktifkan kembali **"Confirm email"** sebelum launch

---

## Phone OTP

Login via nomor HP saat ini **nonaktif** — project log menunjukkan
`WARN: no SMS provider is enabled`. Untuk mengaktifkan:

1. Dashboard → **Authentication → Providers → Phone**
2. Konfigurasi provider SMS (mis. Twilio) + kredensialnya

Sampai itu dilakukan, gunakan email (dengan "Confirm email" dimatikan saat dev).

---

## Checklist sebelum production (bagian T25)

- [ ] Custom SMTP terkonfigurasi
- [ ] "Confirm email" diaktifkan kembali
- [ ] Rate limit dinaikkan sesuai kebutuhan
- [ ] (Opsional) SMS provider untuk phone OTP
- [ ] `NEXT_PUBLIC_SITE_URL` di-set agar link konfirmasi/reset mengarah ke domain produksi
