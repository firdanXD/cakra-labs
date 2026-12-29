"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import ToastBanner from "@/components/admin/ui/ToastBanner";

const REASON_MESSAGES = {
  session_expired: {
    tone: "warning",
    text: "Sesi login Anda telah berakhir. Silakan masuk kembali.",
  },
  auth_required: {
    tone: "info",
    text: "Silakan masuk dengan akun admin aktif untuk mengakses dashboard.",
  },
  unauthorized: {
    tone: "error",
    text: "Akun Anda belum terverifikasi sebagai admin aktif.",
  },
};

export default function AdminLoginForm({
  supabaseReady = false,
  reason = "",
  nextPath = "/admin",
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const notice = REASON_MESSAGES[reason] || null;

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setError(
          payload?.error?.message || "Email atau kata sandi tidak valid.",
        );
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-login-card">
      <div className="admin-login-brand">
        <img src="/mark.png" width="28" height="28" alt="" />
        <span>Cakra Labs</span>
        <span className="admin-badge admin-badge--neutral" style={{ marginLeft: "auto" }}>
          <Lock size={11} aria-hidden="true" />
          Admin Console
        </span>
      </div>

      <div className="admin-login-head">
        <h1>Masuk ke Dashboard</h1>
        <p>
          Kelola client, inquiry, quotation, invoice, dan transaksi pembayaran
          Cakra Labs secara aman.
        </p>
      </div>

      {!supabaseReady && (
        <ToastBanner tone="warning" title="Konfigurasi Supabase belum diisi.">
          <ul className="admin-list">
            <li>
              Salin <code>.env.example</code> ke <code>.env.local</code>.
            </li>
            <li>
              Isi <code>NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, dan{" "}
              <code>SUPABASE_SERVICE_ROLE_KEY</code>.
            </li>
            <li>
              Jalankan migration di <code>supabase/migrations/</code> dan buat
              baris admin di <code>public.admin_profiles</code>.
            </li>
          </ul>
        </ToastBanner>
      )}

      {supabaseReady && notice && !error && (
        <ToastBanner tone={notice.tone} message={notice.text} />
      )}

      {error && <ToastBanner tone="error" message={error} />}

      <form className="admin-form" onSubmit={handleSubmit}>
        <div className="admin-field">
          <label htmlFor="admin-email">
            Email admin
            <span className="admin-req" aria-hidden="true">*</span>
          </label>
          <input
            id="admin-email"
            name="email"
            type="email"
            className="admin-input"
            autoComplete="email"
            placeholder="admin@cakralabs.id"
            required
            disabled={!supabaseReady || loading}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="admin-field">
          <label htmlFor="admin-password">
            Kata sandi
            <span className="admin-req" aria-hidden="true">*</span>
          </label>
          <div className="admin-password-wrap">
            <input
              id="admin-password"
              name="password"
              type={showPassword ? "text" : "password"}
              className="admin-input"
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              required
              disabled={!supabaseReady || loading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="admin-password-toggle"
              aria-label={
                showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"
              }
              disabled={!supabaseReady || loading}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="admin-btn admin-btn--primary"
          disabled={!supabaseReady || loading}
          style={{ width: "100%", marginTop: 4 }}
        >
          {loading && <Loader2 size={16} className="admin-spin" aria-hidden="true" />}
          <span>{loading ? "Memverifikasi..." : "Masuk ke Dashboard"}</span>
        </button>
      </form>

      <div className="admin-login-foot">
        <Link href="/" className="admin-back-link">
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Kembali ke website</span>
        </Link>
        <span>Akses khusus admin aktif</span>
      </div>
    </div>
  );
}
