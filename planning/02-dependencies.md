# Bagian 3 — Dependency Matrix & Wave Execution

Tidak semua task bisa dikerjakan kapan saja. Beberapa task harus menunggu task lain selesai dulu. Bagian ini menjelaskan 'peta ketergantungan' antar task, supaya kamu tahu:

* Task mana yang harus selesai duluan sebelum kamu bisa mulai  
* Task mana yang menunggu hasil kerjamu (jadi jangan terlambat\!)  
* Urutan wave — kelompok task yang bisa dikerjakan bersamaan  
* Jalur kritis — rangkaian task terpanjang yang menentukan durasi proyek

📌 Cek tabel dependency sebelum mulai task baru. Kalau dependency-mu belum selesai, kerjakan task lain dulu atau bantu teman menyelesaikan dependency-nya.

## Urutan Wave Eksekusi

* 0.1  
* 0.2  
* 0.3  
* 1.1  
* 1.2  
* 1.3  
* 1.4  
* 2.1  
* 2.2  
* 2.3  
* 3.1  
* 3.2  
* 3.3  
* FINAL

## Matriks Dependensi

| Task | Bergantung Pada | Memblokir | Wave |
| :---- | :---- | :---- | :---- |
| T1 | — | T5, T7, T8 | 0.1 |
| T2 | — | — (documentation) | 0.1 |
| T3 | — | — (documentation) | 0.1 |
| T4 | — | — (documentation) | 0.1 |
| T5 | T1 | T9, T10, T11, T14, T15 | 0.2 |
| T6 | — | T12, T13 (designs needed) | 0.2 |
| T7 | T1, T5 | T9, T10, T11 | 0.2 |
| T8 | T7 | T12, T13 | 0.3 |
| T9 | T5, T7 | T14, T17, T18 | 1.1 |
| T10 | T5, T7 | T15, T17, T19 | 1.1 |
| T11 | T5, T7 | T19, T22 | 1.1 |
| T12 | T6, T8 | — | 1.1 |
| T13 | T8 | T17, T18 | 1.1 |
| T14 | T9 | T18, T19 | 1.2 |
| T15 | T10 | T19, T20 | 1.2 |
| T16 | T5 | T10, T17 | 1.2 |
| T17 | T10, T13 | T20 | 1.2 |
| T18 | T9, T13, T14 | T21 | 1.2 |
| T19 | T10, T11, T14, T15 | T20, T21, T23 | 1.3 |
| T20 | T15, T17, T19 | T25 | 1.3 |
| T21 | T18, T19 | T25 | 1.3 |
| T22 | T11, T13 | T25 | 1.3 |
| T23 | T19 | T24 | 1.4 |
| T24 | T23 | T25 | 1.4 |
| T25 | T20-T24 | Phase 2 | 1.4 |
| T26 | T25 | T30 | 2.1 |
| T27 | T25 | T31 | 2.1 |
| T28 | T25 | T33 | 2.1 |
| T29 | T25 | T30, T31, T33 | 2.1 |
| T30 | T26, T29 | T34 | 2.2 |
| T31 | T27, T29 | T34 | 2.2 |
| T32 | T27 | T33 | 2.2 |
| T33 | T28, T29, T32 | T34 | 2.2 |
| T34 | T30-T33 | Phase 3 | 2.3 |
| T35 | T34 | T40, T41 | 3.1 |
| T36 | T34 | T41 | 3.1 |
| T37 | T34 | T40 | 3.1 |
| T38 | T34 | T41, T42 | 3.1 |
| T39 | T34 | T43 | 3.1 |
| T40 | T35, T37 | T41, T43 | 3.2 |
| T41 | T35, T36, T38, T40 | T43 | 3.2 |
| T42 | T38 | T43 | 3.2 |
| T43 | T40-T42 | F1-F4 | 3.3 |

## Jalur Kritis

T1 → T5 → T7 → T9 → T10 → T15 → T19 → T25
