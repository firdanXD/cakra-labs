# Skema Pembayaran & Perhitungan Progres — Cakra Labs

Seluruh nominal keuangan dihitung dan disimpan dalam satuan **integer Rupiah (`BIGINT`)** tanpa floating-point string untuk mencegah selisih pembulatan.

---

## 1. Pilihan Skema Pembayaran

1. **Full Payment (100%)**
   - Satu invoice untuk seluruh nilai quotation.
   - Cocok untuk proyek skala kecil atau paket cepat (mis. Landing Page).
2. **Down Payment (DP) + Pelunasan**
   - Persentase DP ditentukan pada quotation (default dari `business_settings.default_dp_percentage`, mis. `30%`).
   - Contoh nilai proyek `Rp10.000.000` dengan DP `30%`:
     - Invoice DP: `Rp3.000.000`
     - Invoice Pelunasan: `Rp7.000.000`
3. **Milestone / Termin Bertahap**
   - Memungkinkan beberapa invoice bertahap sesuai progres pekerjaan.
   - Contoh nilai proyek `Rp10.000.000`:
     - DP 30%: `Rp3.000.000`
     - Termin 2 (40%): `Rp4.000.000`
     - Pelunasan (30%): `Rp3.000.000`
   - Total persentase seluruh termin tidak boleh melebihi `100%`.
   - Total nominal seluruh invoice aktif (`status NOT IN ('cancelled', 'expired')`) tidak boleh melebihi nilai total quotation.

---

## 2. Perhitungan Nominal Tagihan & Nilai Bersih Pembayaran

- Nominal pembayaran Midtrans **tidak pernah** diambil dari request browser.
- `POST /api/invoices/[token]/pay` selalu membaca `remaining_idr` langsung dari database (`invoices`), yaitu kolom terhitung PostgreSQL:
  ```sql
  GREATEST(total_idr - paid_idr, 0)
  ```
- Saat webhook valid atau rekonsiliasi Status API diterima, `public.process_midtrans_webhook` menghitung ulang `invoices.paid_idr` secara atomik dengan formula nilai bersih:
  ```sql
  SUM(
    CASE
      WHEN transaction_status = 'settlement'
        OR (transaction_status = 'capture' AND COALESCE(fraud_status, 'accept') = 'accept')
        OR transaction_status = 'partial_refund'
        THEN GREATEST(gross_amount_idr - COALESCE(refunded_amount_idr, 0), 0)
      ELSE 0
    END
  )
  ```
- **Refund parsial (`partial_refund`):** Tidak menghapus seluruh transaksi menjadi Rp0. Contoh: transaksi `Rp350.000` dengan `refunded_amount_idr = Rp100.000` tetap dihitung sebesar **`Rp250.000`**.
- **Refund penuh (`refund`):** `refunded_amount_idr = gross_amount_idr`, sehingga kontribusi bersihnya adalah **`Rp0`**.
- Transaksi `created`, `pending`, `deny`, `cancel`, `expire`, `failure`, dan `capture` dengan `fraud_status = 'challenge'`/`'deny'` selalu berkontribusi **`Rp0`**.

---

## 3. Perhitungan Progres Pembayaran Quotation (Server-Side)

Dihitung oleh `calculateQuotationPaymentProgress()` di [invoice-logic.js](../../lib/billing/invoice-logic.js) berdasarkan seluruh invoice terkait dan transaksi Midtrans terverifikasi (`calculateVerifiedTransactionNetPaidIdr`):

| Metrik | Rumus / Sumber |
| :--- | :--- |
| **Total nilai quotation** | `quotation.total_idr` |
| **Total invoice aktif** | Jumlah `total_idr` seluruh invoice dengan `status NOT IN ('cancelled', 'expired')` |
| **Total pembayaran diterima** | Jumlah nilai bersih transaksi terverifikasi pada **invoice aktif** |
| **Total refund tercatat** | Jumlah `refunded_amount_idr` pada transaksi `partial_refund`/`refund` di invoice aktif |
| **Sisa belum ditagihkan** | `max(0, quotationTotalIdr - activeInvoicedIdr)` |
| **Sisa belum dibayar** | `max(0, quotationTotalIdr - paidIdr)` |
| **Persentase pembayaran** | `0%` bila `paidIdr <= 0`; `100%` bila `isFullyPaid`; selain itu `min(99, round(paidIdr / quotationTotalIdr * 100))` |

> **Penjaga pembulatan:** Persentase **tidak pernah** dibulatkan ke `100%` selama masih terdapat sisa belum dibayar (mis. `Rp499.999 / Rp500.000` ditampilkan **`99%`**, bukan `100%`).

---

## 4. Status Progres Pembayaran Quotation

| Kode Internal | Label UI | Kondisi |
| :--- | :--- | :--- |
| `not_invoiced` | **Belum Ditagihkan** | Belum ada invoice aktif (`activeInvoiceCount === 0`, termasuk jika semua invoice dibatalkan/kedaluwarsa). |
| `awaiting_payment` | **Menunggu Pembayaran** | Ada invoice aktif, namun `paidIdr === 0`. |
| `partially_paid` | **Dibayar Sebagian** | `0 < paidIdr < quotationTotalIdr`. |
| `paid` | **Lunas** | `quotationTotalIdr > 0` dan `paidIdr >= quotationTotalIdr`. |

### Penanganan Invoice Dibatalkan / Kedaluwarsa
- Invoice `cancelled` dan `expired` **tidak dihitung** sebagai tagihan aktif (`activeInvoicedIdr`) maupun pembayaran (`paidIdr`).
- Jika suatu invoice yang sudah dibatalkan tetap menerima dana terverifikasi (mis. pembayaran terlambat), nominalnya dipisahkan pada `cancelledPaidIdr` dan memicu peringatan kuning di detail quotation agar admin dapat melakukan rekonsiliasi atau refund tanpa memalsukan status `Lunas`.
