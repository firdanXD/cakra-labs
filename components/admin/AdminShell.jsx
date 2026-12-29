"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  CreditCard,
  ExternalLink,
  FilePlus2,
  FileSpreadsheet,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Receipt,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard, exact: true },
  { label: "Clients", href: "/admin/clients", icon: Users },
  { label: "Inquiries", href: "/admin/inquiries", icon: Inbox, badgeKey: "inquiries" },
  { label: "Quotations", href: "/admin/quotations", icon: FileSpreadsheet, badgeKey: "quotations" },
  { label: "Invoices", href: "/admin/invoices", icon: Receipt, badgeKey: "invoices" },
  { label: "Transactions", href: "/admin/transactions", icon: CreditCard },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

const QUICK_JUMP_ITEMS = [
  { label: "Dashboard", hint: "Ringkasan operasional", href: "/admin" },
  { label: "Buat Quotation Baru", hint: "Susun penawaran harga", href: "/admin/quotations/new" },
  { label: "Buat Invoice Baru", hint: "Tagihan dari quotation", href: "/admin/invoices/new" },
  { label: "Clients", hint: "Data pelanggan CRM", href: "/admin/clients" },
  { label: "Inquiries", hint: "Permintaan masuk", href: "/admin/inquiries" },
  { label: "Quotations", hint: "Daftar penawaran", href: "/admin/quotations" },
  { label: "Invoices", hint: "Daftar tagihan", href: "/admin/invoices" },
  { label: "Transactions", hint: "Pembayaran & webhook", href: "/admin/transactions" },
  { label: "Settings", hint: "Identitas bisnis & kategori", href: "/admin/settings" },
];

function isNavActive(pathname, item) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function getInitials(name, email) {
  const source = String(name || email || "A").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export default function AdminShell({
  admin,
  navCounts = {},
  notifications = [],
  children,
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef(null);
  const searchInputRef = useRef(null);
  const quickRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("cakra_admin_sidebar");
      if (saved === "collapsed") setCollapsed(true);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
    setQuickOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onKeyDown(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
        setQuickOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
        return;
      }
      if (event.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
        setQuickOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    }

    function onPointerDown(event) {
      if (searchOpen && searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
      if (quickOpen && quickRef.current && !quickRef.current.contains(event.target)) {
        setQuickOpen(false);
      }
      if (notifOpen && notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (profileOpen && profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [searchOpen, quickOpen, notifOpen, profileOpen]);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          "cakra_admin_sidebar",
          next ? "collapsed" : "expanded",
        );
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  }

  const filteredJumps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return QUICK_JUMP_ITEMS.slice(0, 6);
    return QUICK_JUMP_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const trimmedQuery = searchQuery.trim();
  const fullName = admin?.profile?.full_name || "Admin";
  const email = admin?.user?.email || admin?.profile?.email || "-";
  const role = admin?.profile?.role || "admin";
  const initials = getInitials(fullName, email);
  const unreadCount = Array.isArray(notifications) ? notifications.length : 0;

  return (
    <div
      className="admin-layout"
      data-collapsed={collapsed ? "true" : "false"}
    >
      <div
        className="admin-scrim"
        data-open={menuOpen ? "true" : "false"}
        aria-hidden="true"
        onClick={() => setMenuOpen(false)}
      />

      <aside
        id="admin-sidebar"
        className="admin-sidebar"
        data-open={menuOpen ? "true" : "false"}
        aria-label="Navigasi admin"
      >
        <div className="admin-sidebar-head">
          <Link
            href="/admin"
            className="admin-brand"
            onClick={() => setMenuOpen(false)}
          >
            <span className="admin-brand-mark">
              <img src="/mark.png" width="19" height="19" alt="" />
            </span>
            <span className="admin-brand-text">
              <strong>Cakra Labs</strong>
            </span>
          </Link>

          <button
            type="button"
            className="admin-collapse-btn"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            title={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
          >
            {collapsed ? (
              <ChevronsRight size={17} />
            ) : (
              <ChevronsLeft size={17} />
            )}
          </button>

          <button
            type="button"
            className="admin-sidebar-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Tutup menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="admin-nav-scroll" aria-label="Menu utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(pathname, item);
            const badgeValue = item.badgeKey ? Number(navCounts[item.badgeKey] || 0) : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="admin-nav-link"
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
                <span className="admin-nav-label">{item.label}</span>
                {badgeValue > 0 && (
                  <span className="admin-nav-badge">{badgeValue}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="admin-sidebar-promo">
          <span className="admin-sidebar-promo-icon" aria-hidden="true">
            <Sparkles size={17} />
          </span>
          <strong>Buat Penawaran</strong>
          <p>Susun quotation resmi &amp; tautan approval pelanggan dalam menit.</p>
          <Link
            href="/admin/quotations/new"
            className="admin-btn admin-btn--primary admin-btn--sm"
            style={{ width: "100%" }}
            onClick={() => setMenuOpen(false)}
          >
            <FilePlus2 size={14} aria-hidden="true" />
            <span>Quotation Baru</span>
          </Link>
        </div>

        <div className="admin-sidebar-foot">
          <Link
            href="/"
            className="admin-foot-link"
            title="Lihat Website"
            onClick={() => setMenuOpen(false)}
          >
            <ExternalLink size={16} aria-hidden="true" />
            <span className="admin-btn-label">Lihat Website</span>
          </Link>
          <button
            type="button"
            className="admin-foot-link admin-foot-link--danger"
            disabled={loggingOut}
            title="Keluar"
            onClick={handleLogout}
          >
            <LogOut size={16} aria-hidden="true" />
            <span className="admin-btn-label">
              {loggingOut ? "Keluar..." : "Keluar"}
            </span>
          </button>
        </div>
      </aside>

      <div className="admin-main-col">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-hamburger"
              aria-controls="admin-sidebar"
              aria-expanded={menuOpen}
              aria-label="Buka menu navigasi"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={19} />
            </button>

            <div className="admin-topbar-search" ref={searchRef}>
              <Search
                size={15}
                className="admin-topbar-search-icon"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                className="admin-topbar-search-input"
                placeholder="Cari menu, quotation, invoice..."
                value={searchQuery}
                aria-label="Pencarian cepat admin"
                onFocus={() => {
                  setSearchOpen(true);
                  setQuickOpen(false);
                  setNotifOpen(false);
                  setProfileOpen(false);
                }}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
              />
              <kbd className="admin-topbar-kbd" aria-hidden="true">
                ⌘K
              </kbd>

              {searchOpen && (
                <div className="admin-search-popover" role="region" aria-label="Hasil pencarian cepat">
                  {trimmedQuery && (
                    <>
                      <Link
                        href={`/admin/quotations?q=${encodeURIComponent(trimmedQuery)}`}
                        className="admin-popover-item"
                        onClick={() => setSearchOpen(false)}
                      >
                        <strong>Cari &ldquo;{trimmedQuery}&rdquo; di Quotations</strong>
                        <span>Nomor QT, proyek, atau nama klien</span>
                      </Link>
                      <Link
                        href={`/admin/invoices?q=${encodeURIComponent(trimmedQuery)}`}
                        className="admin-popover-item"
                        onClick={() => setSearchOpen(false)}
                      >
                        <strong>Cari &ldquo;{trimmedQuery}&rdquo; di Invoices</strong>
                        <span>Nomor INV, proyek, atau nama klien</span>
                      </Link>
                      <Link
                        href={`/admin/clients?q=${encodeURIComponent(trimmedQuery)}`}
                        className="admin-popover-item"
                        onClick={() => setSearchOpen(false)}
                      >
                        <strong>Cari &ldquo;{trimmedQuery}&rdquo; di Clients</strong>
                        <span>Nama, perusahaan, email, atau WA</span>
                      </Link>
                      <hr className="admin-divider" />
                    </>
                  )}
                  {filteredJumps.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="admin-popover-item"
                      onClick={() => setSearchOpen(false)}
                    >
                      <strong>{item.label}</strong>
                      <span>{item.hint}</span>
                    </Link>
                  ))}
                  {filteredJumps.length === 0 && !trimmedQuery && (
                    <div className="admin-muted" style={{ padding: "8px 10px" }}>
                      Tidak ada menu yang cocok.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="admin-topbar-right">
            <div className="admin-dropdown" ref={quickRef}>
              <button
                type="button"
                className="admin-quick-btn"
                aria-haspopup="menu"
                aria-expanded={quickOpen}
                aria-label="Buat cepat"
                onClick={() => {
                  setQuickOpen((prev) => !prev);
                  setNotifOpen(false);
                  setProfileOpen(false);
                  setSearchOpen(false);
                }}
              >
                <Plus size={15} strokeWidth={2.4} aria-hidden="true" />
                <span className="admin-quick-btn-label">Baru</span>
                <ChevronDown
                  size={14}
                  className="admin-quick-btn-label"
                  aria-hidden="true"
                />
              </button>
              {quickOpen && (
                <div className="admin-dropdown-menu" role="menu" aria-label="Buat baru">
                  <Link
                    href="/admin/quotations/new"
                    role="menuitem"
                    className="admin-dropdown-item"
                    onClick={() => setQuickOpen(false)}
                  >
                    <FileSpreadsheet size={15} aria-hidden="true" />
                    <span>Quotation Baru</span>
                  </Link>
                  <Link
                    href="/admin/invoices/new"
                    role="menuitem"
                    className="admin-dropdown-item"
                    onClick={() => setQuickOpen(false)}
                  >
                    <Receipt size={15} aria-hidden="true" />
                    <span>Invoice Baru</span>
                  </Link>
                  <Link
                    href="/admin/clients"
                    role="menuitem"
                    className="admin-dropdown-item"
                    onClick={() => setQuickOpen(false)}
                  >
                    <Users size={15} aria-hidden="true" />
                    <span>Kelola Client</span>
                  </Link>
                </div>
              )}
            </div>

            <div className="admin-dropdown" ref={notifRef}>
              <button
                type="button"
                className="admin-icon-btn"
                aria-label={`Notifikasi (${unreadCount} belum dibaca)`}
                aria-haspopup="true"
                aria-expanded={notifOpen}
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setQuickOpen(false);
                  setProfileOpen(false);
                  setSearchOpen(false);
                }}
              >
                <Bell size={19} strokeWidth={1.9} />
                {unreadCount > 0 && (
                  <span className="admin-icon-badge">{unreadCount}</span>
                )}
              </button>

              {notifOpen && (
                <div className="admin-popover-panel" role="dialog" aria-label="Notifikasi">
                  <div className="admin-popover-head">
                    <strong>Notifikasi Terbaru</strong>
                    <span className="admin-count-pill">{unreadCount}</span>
                  </div>
                  <div className="admin-popover-body">
                    {unreadCount === 0 ? (
                      <div className="admin-muted" style={{ padding: "14px 10px", textAlign: "center" }}>
                        Semua notifikasi sudah dibaca.
                      </div>
                    ) : (
                      notifications.map((n) => {
                        const href = n.entity_id
                          ? n.type?.startsWith("payment_")
                            ? `/admin/invoices/${n.entity_id}`
                            : `/admin/quotations/${n.entity_id}`
                          : "/admin";
                        return (
                          <Link
                            key={n.id}
                            href={href}
                            className="admin-popover-item"
                            onClick={() => setNotifOpen(false)}
                          >
                            <strong>{n.title}</strong>
                            <span>{n.message}</span>
                          </Link>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="admin-dropdown" ref={profileRef}>
              <button
                type="button"
                className="admin-profile-btn"
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-label="Menu profil admin"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setQuickOpen(false);
                  setNotifOpen(false);
                  setSearchOpen(false);
                }}
              >
                <span className="admin-avatar-wrap">
                  <span className="admin-avatar" aria-hidden="true">
                    {initials}
                  </span>
                  <span className="admin-avatar-dot" aria-hidden="true" />
                </span>
                <span className="admin-profile-meta">
                  <strong>{fullName}</strong>
                  <span>{role}</span>
                </span>
                <ChevronDown
                  size={15}
                  className="admin-profile-chevron"
                  style={{ color: "#64748b" }}
                  aria-hidden="true"
                />
              </button>

              {profileOpen && (
                <div className="admin-dropdown-menu" role="menu" aria-label="Menu akun">
                  <div
                    style={{
                      padding: "8px 10px",
                      borderBottom: "1px solid var(--a-border)",
                      marginBottom: 4,
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 650, color: "var(--a-text)" }}>
                      {fullName}
                    </div>
                    <div className="admin-muted">{email}</div>
                  </div>
                  <Link
                    href="/admin/settings"
                    role="menuitem"
                    className="admin-dropdown-item"
                    onClick={() => setProfileOpen(false)}
                  >
                    <Settings size={15} aria-hidden="true" />
                    <span>Settings</span>
                  </Link>
                  <Link
                    href="/"
                    role="menuitem"
                    className="admin-dropdown-item"
                    onClick={() => setProfileOpen(false)}
                  >
                    <ExternalLink size={15} aria-hidden="true" />
                    <span>Lihat Website</span>
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    className="admin-dropdown-item is-danger"
                    disabled={loggingOut}
                    onClick={handleLogout}
                  >
                    <LogOut size={15} aria-hidden="true" />
                    <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="admin-content">
          <div className="admin-container">{children}</div>
        </main>
      </div>
    </div>
  );
}
