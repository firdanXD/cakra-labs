export default function Directions() {
  return (
    <section
      id={"directions"}
      className={"scene drum-scene"}
      data-scene={"scroll-turned-drum"}
      data-options={'{"hold":2.8,"phoneHold":1.5,"highlight":"accent","width":92,"depth":2.5}'}
      aria-labelledby={"drum-title"}
    >
      <div className={"scene-stage"}>
        <div className={"drum-window"} aria-hidden={"true"}>
          <span className={"drum-glow"} />
          <span className={"drum-rule drum-rule--top"} />
          <span className={"drum-rule drum-rule--bottom"} />
          <span className={"drum-pointer drum-pointer--left"} />
          <span className={"drum-pointer drum-pointer--right"} />
        </div>
        <header className={"drum-head"}>
          <p
            className={"eyebrow drum-eyebrow"}
            data-enter={"true"}
            style={{ "--enter-i": "0" }}
          >
            <svg
              viewBox={"0 0 20 20"}
              fill={"var(--cream)"}
              stroke={"currentColor"}
              strokeWidth={"1.5"}
              strokeLinejoin={"round"}
              aria-hidden={"true"}
            >
              <rect
                x={"6.6"}
                y={"3.4"}
                width={"6.8"}
                height={"10.2"}
                rx={"1.4"}
                transform={"rotate(-24 10 17)"}
              />
              <rect
                x={"6.6"}
                y={"3.4"}
                width={"6.8"}
                height={"10.2"}
                rx={"1.4"}
                transform={"rotate(24 10 17)"}
              />
              <rect
                x={"6.6"}
                y={"3.4"}
                width={"6.8"}
                height={"10.2"}
                rx={"1.4"}
              />
            </svg>
            {"Jenis proyek"}
          </p>
          <h2 className={"drum-title"} id={"drum-title"}>
            <span
              className={"drum-title-line"}
              data-enter={"true"}
              style={{ "--enter-i": "1" }}
            >
              {"Dari website bisnis."}
            </span>{" "}
            <span
              className={"drum-title-line"}
              data-enter={"true"}
              style={{ "--enter-i": "2" }}
            >
              {"Hingga aplikasi tim."}
            </span>
          </h2>
          <p
            className={"drum-lede"}
            data-enter={"true"}
            style={{ "--enter-i": "3" }}
          >
            {"Lihat jenis proyek yang bisa disesuaikan dengan kebutuhan bisnis Anda."}
          </p>
        </header>
        <div className={"drum-view"}>
          <ol className={"drum"}>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Website profil"}</span>{" "}
              <span className={"drum-meta"}>{"Profil perusahaan dan layanan"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Landing page"}</span>{" "}
              <span className={"drum-meta"}>{"Halaman untuk kampanye"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Toko online"}</span>{" "}
              <span className={"drum-meta"}>{"Katalog dan checkout"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Website portofolio"}</span>{" "}
              <span className={"drum-meta"}>{"Galeri karya dan studi kasus"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Website restoran"}</span>{" "}
              <span className={"drum-meta"}>{"Menu dan informasi lokasi"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Website acara"}</span>{" "}
              <span className={"drum-meta"}>{"Jadwal dan pendaftaran"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Sistem reservasi"}</span>{" "}
              <span className={"drum-meta"}>{"Jadwal dan ketersediaan"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Dashboard bisnis"}</span>{" "}
              <span className={"drum-meta"}>{"Ringkasan data dan laporan"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Portal pelanggan"}</span>{" "}
              <span className={"drum-meta"}>{"Akun dan riwayat layanan"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Portal tim"}</span>{" "}
              <span className={"drum-meta"}>{"Akses sesuai jabatan"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Katalog produk"}</span>{" "}
              <span className={"drum-meta"}>{"Pencarian dan filter"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Manajemen stok"}</span>{" "}
              <span className={"drum-meta"}>{"Barang masuk dan keluar"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Aplikasi kasir"}</span>{" "}
              <span className={"drum-meta"}>{"Transaksi dan rekap"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Sistem persetujuan"}</span>{" "}
              <span className={"drum-meta"}>{"Pengajuan dan persetujuan"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Situs keanggotaan"}</span>{" "}
              <span className={"drum-meta"}>{"Akun dan konten anggota"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Aplikasi pemesanan"}</span>{" "}
              <span className={"drum-meta"}>{"Pesanan dan status"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Panel admin"}</span>{" "}
              <span className={"drum-meta"}>{"Kelola konten dan data"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Redesain website"}</span>{" "}
              <span className={"drum-meta"}>{"Perbarui situs yang ada"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Integrasi API"}</span>{" "}
              <span className={"drum-meta"}>{"Hubungkan layanan dan data"}</span>
            </li>
            <li className={"drum-item"}>
              <span className={"drum-name"}>{"Automasi pekerjaan"}</span>{" "}
              <span className={"drum-meta"}>{"Kurangi pengisian berulang"}</span>
            </li>
          </ol>
        </div>
        <div className={"drum-close"}>
          <ol className={"drum-deal"} aria-label={"Jenis proyek pilihan"}>
            <li className={"drum-deal-card"}>
              <span className={"drum-deal-no"} aria-hidden={"true"}>
                {"3"}
              </span>
              <span className={"drum-deal-name"}>{"Toko online"}</span>{" "}
              <span className={"drum-deal-meta"}>{"Katalog dan checkout"}</span>
            </li>
            <li className={"drum-deal-card"}>
              <span className={"drum-deal-no"} aria-hidden={"true"}>
                {"8"}
              </span>
              <span className={"drum-deal-name"}>{"Dashboard bisnis"}</span>{" "}
              <span className={"drum-deal-meta"}>{"Ringkasan data dan laporan"}</span>
            </li>
            <li className={"drum-deal-card"}>
              <span className={"drum-deal-no"} aria-hidden={"true"}>
                {"18"}
              </span>
              <span className={"drum-deal-name"}>{"Redesain website"}</span>{" "}
              <span className={"drum-deal-meta"}>{"Perbarui situs yang ada"}</span>
            </li>
          </ol>
          <p className={"drum-close-line"}>
            {"Mulai dari kebutuhan yang ingin Anda selesaikan."}
          </p>
          <a className={"drum-button"} href={"/guide"}>
            {"Lihat proses pengerjaan"}
            <svg
              className={"arrow"}
              viewBox={"0 0 16 16"}
              fill={"none"}
              aria-hidden={"true"}
            >
              <path
                d={"M3 8h9.5M8.5 4l4 4-4 4"}
                stroke={"currentColor"}
                strokeWidth={"1.6"}
                strokeLinecap={"round"}
                strokeLinejoin={"round"}
              />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
