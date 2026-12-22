# DESIGN.md: Sistem Desain & Spesifikasi Referensi Visual ESPORT SUMBAR V3

**Status:** Model Referensi Resmi (Menunggu Persetujuan Pemilik Produk sebelum Eksekusi UI Gelombang 1-3)
**Arah Visual:** Editorial Olahraga Profesional & Tegas (Dark Matte)
**Dial Antislop:** `ENERGY 2 (Balanced)` / `RHYTHM 3 (Varied)` / `MOTION 2 (Purposeful Transitions)`
**Tata Kelola:** Verifikasi Mandiri Satu Pintu ESPORT SUMBAR (nol istilah PBESI/ESI, nol pengumpulan KTP/NIK)

---

## 1. Jiwa Merek & Prinsip Desain (R-31)

ESPORT SUMBAR adalah pusat data identitas digital, kartu koleksi 5:7 (`EsportCard`), dan buku besar relasi 7 entitas olahraga elektronik Sumatera Barat. Antarmuka dirancang layaknya dokumen resmi federasi olahraga internasional dipadukan dengan kartu keanggotaan logam matte: permukaan navy pekat solid bertingkat, garis pemisah 1px yang tenang, tipografi atletik `Barlow Condensed` yang tajam, teks UI `Plus Jakarta Sans` yang lega dibaca pada kata-kata Bahasa Indonesia, dan nol hiasan neon arcade.

### Keputusan Kunci & Alasan Satu Baris (R-31)
1. **Latar Dark Matte Navy Tetap (`#05051A`):** Atlet, pelatih, dan panitia memeriksa profil dan memindai QR kartu di lingkungan turnamen/malam hari; permukaan gelap matte menonjolkan tekstur material logam kartu dan potret asli secara paling jelas.
2. **4 Tingkat Permukaan Solid Bertingkat (Bukan Kaca di Mana-Mana):** `#05051A -> #0C0C26 -> #14143A -> #1D1D4A` membangun hierarki kedalaman yang stabil tanpa menurunkan kontras teks atau membebani GPU ponsel (R-10).
3. **1 Aksen Merah-Pink Terbelah (Fill `#D91147`, Teks `#FF4D79`):** Menjaga warna identitas logo V-S resmi sekaligus menjamin rasio kontras WCAG AA `>= 4.5:1` pada tombol utama maupun tautan teks (R-01, R-25, R-29).
4. **Emas `#D4AF37` Eksklusif untuk Verifikasi & Frame Elite:** Mengunci emas hanya pada Lencana Terverifikasi resmi dan kartu tier Elite menjaga wibawa kelembagaan agar tidak tertukar dengan tombol atau tab biasa.
5. **Tipografi `Barlow Condensed` + `Plus Jakarta Sans` (`>= 12px`):** `Barlow Condensed` menampung nama tim/IGN panjang secara atletik tanpa memakan lebar horizontal; `Plus Jakarta Sans` memiliki keterbacaan optimal untuk imbuhan Bahasa Indonesia dengan angka tabular (`tabular-nums`).
6. **`EsportCard` 5:7 Sebagai Mahkota di Semua Layar Inti:** Menjadikan kartu 5:7 tampil langsung di Beranda (hanya profil asli), Jelajah, Onboarding, dan seluruh 7 Halaman Profil Publik agar pengguna memiliki alasan nyata untuk mendaftar dan berbagi identitas.
7. **1 Arsitektur Responsif Terpadu + Bottom Navigation Bar Mobile:** Menghapus ~3.500 baris kode zombie mobile/desktop terpisah sehingga fitur 100% setara di 360px, 390px, 768px, 1024px, dan 1440px dengan navigasi ibu jari 1 ketukan di ponsel.

### Daftar Larangan Keras (Anti-Slop Hard Gate)
1. Nol glow neon berwarna (`box-shadow` pink/emas/ungu), nol bola cahaya berdenyut (`SceneBackground`), nol grid lantai 3D/titik dekoratif.
2. Nol glassmorphism pada kartu, panel, stat, atau footer. Blur dibatasi maksimal 2 tempat: header lengket saat digulir dan latar belakang modal.
3. Nol widget FPS / pengatur kualitas Liquid Glass di footer publik.
4. Nol label pil di atas H1 (`eyebrow pill`), nol titik status berdenyut (`animate-pulse`, `animate-ping`), nol ikon `Sparkles` berputar.
5. Nol kartu dummy (`ATLET_SUMBAR`, `TIM_SUMBAR`), nol angka fiktif (`Roster 5/7` hardcode, `88 OVR`), nol avatar robot `dicebear`.
6. Nol teks di bawah `12px`, nol target ketuk di bawah `44x44px` di layar sentuh, dan pinch-zoom wajib aktif (dilarang `user-scalable=no` / `maximum-scale=1`).
7. Nol tombol atau form simulasi `setTimeout` tanpa persistensi Supabase nyata.
8. Nol referensi PBESI/ESI, nol permintaan KTP/NIK, dan nol tanda pisah em dash (`—`) pada teks UI.

---

## 2. Token Desain Terverifikasi WCAG AA & Tailwind v4

### 2.1 Palet Warna & Bukti Rasio Kontras (Diuji via `contrast-check.py`)

| Token CSS | Nilai | Peran | Rasio Kontras Terukur | Status |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-base` | `#05051A` | Kanvas latar terdalam | Dasar utama | Core |
| `--surface-1` | `#0C0C26` | Kartu utama, sidebar, bottom bar | Elevasi solid tingkat 1 | Core |
| `--surface-2` | `#14143A` | Input, baris daftar, tombol sekunder, popover | Elevasi solid tingkat 2 | Core |
| `--surface-3` | `#1D1D4A` | Hover, baris aktif, kontrol terangkat | Elevasi solid tingkat 3 | Core |
| `--text-primary` | `#FFFFFF` | Judul, isi utama, teks tombol | 20.13:1 (Base) / 15.83:1 (S3) | PASS AAA |
| `--text-secondary` | `#B8C0D8` | Deskripsi, metadata sekunder, tab non-aktif | 11.09:1 (Base) / 8.72:1 (S3) | PASS AAA |
| `--text-muted` | `#8E97B4` | Keterangan, stempel waktu, header tabel | 6.94:1 (Base) / 5.45:1 (S3) | PASS AA |
| `--border-subtle` | `rgba(255,255,255,0.08)` | Garis pemisah struktural 1px | Struktural | Struktural |
| `--border-interactive` | `#6A7396` | Batas input, select, checkbox, tombol garis | 4.32:1 (Base) / 3.40:1 (S3) | PASS 1.4.11 |
| `--border-focus` | `#FF4D79` | Cincin fokus keyboard 2px (`:focus-visible`) | 6.32:1 (Base) / 4.97:1 (S3) | PASS AA |
| `--brand-accent` | `#D91147` | Tombol CTA primer & indikator aktif | `#FFFFFF` di atas `#D91147` = **5.10:1** | PASS AA |
| `--brand-accent-hover` | `#B80D3B` | Hover/press tombol CTA primer | `#FFFFFF` di atas `#B80D3B` = **6.65:1** | PASS AA |
| `--brand-accent-text` | `#FF4D79` | Tautan teks & ikon tab aktif di latar gelap | 6.32:1 (Base) / 5.53:1 (S2) | PASS AA |
| `--brand-mark` | `#FF1752` | Logo V-S resmi & garis merek 2px saja | Khusus logo | Logo |
| `--verified-gold` | `#D4AF37` | **KHUSUS:** Lencana Terverifikasi & Frame Elite | 9.57:1 (Base) / 7.53:1 (S3) | PASS AAA |
| `--success` | `#2BB673` | Disetujui, terhubung, roster aktif | 7.71:1 (Base) / 6.06:1 (S3) | PASS AA |
| `--warning` | `#F2A33A` | Sedang ditelaah, perlu revisi | 9.66:1 (Base) / 7.59:1 (S3) | PASS AAA |
| `--danger-text` | `#FF6B63` | Pesan error, status ditolak | 7.22:1 (Base) / 5.68:1 (S3) | PASS AA |
| `--danger-fill` | `#D92D20` | Tombol aksi destruktif (Hapus/Tangguhkan) | `#FFFFFF` di atas `#D92D20` = **4.83:1** | PASS AA |

### 2.2 Konfigurasi Font Tailwind v4 Wajib (`@theme inline`)
Kedua aplikasi (`apps/web` dan `apps/admin`) wajib memakai nama variabel unik `--font-barlow-condensed` dan `--font-plus-jakarta-sans` pada `<html>` (tanpa definisi siklik) dan memetakannya via `@theme inline`:

```css
@theme inline {
  --font-display: var(--font-barlow-condensed), "Barlow Condensed", sans-serif;
  --font-heading: var(--font-barlow-condensed), "Barlow Condensed", sans-serif;
  --font-sans: var(--font-plus-jakarta-sans), "Plus Jakarta Sans", sans-serif;
}
```

### 2.3 Skala Tipografi, Spasi & Radius
- **Batas Bawah Teks:** Minimal `12px` (`0.75rem`). Nol `text-[7px]` hingga `text-[11px]`.
- **Skala Display:** Hero `clamp(2.25rem, 4.5vw, 3.75rem)` W800 uppercase; Judul Bagian/Profil `clamp(1.625rem, 2.5vw, 2.25rem)` W800 uppercase; Nama Kartu `24px` (Desktop) / `20px` (Mobile) W800 uppercase.
- **Ritme Spasi (Basis 8px):** Kontainer maksimal `1280px`; jarak antarbagian Desktop `80px-112px`, Tablet `56px-72px`, Mobile `32px-48px` (dengan ruang aman bawah `pb-24` di atas Bottom Bar).
- **Hirarki Radius:** `8px` kontrol/input/tombol/chip, `12px` baris daftar/tile, `16px` kartu konten, `20px` frame `EsportCard` 5:7, `24px` modal/bottom sheet, `9999px` khusus avatar & lencana status.

---

## 3. Anatomi Kanonik `EsportCard` 5:7 (Sisi Depan & Belakang)

### 3.1 Proporsi & Ukuran Konsisten
- Selalu terkunci pada rasio `aspect-[5/7]`.
- Ukuran `sm` (Jelajah): `w-full max-w-[260px] aspect-[5/7]`.
- Ukuran `md` (Beranda & Profil Desktop): `w-[300px] sm:w-[320px] aspect-[5/7]`.
- Ukuran `mobile-profile` (360px/390px): `w-[280px] sm:w-[320px] aspect-[5/7]`.

### 3.2 Sisi Depan & Sisi Belakang
- **Sisi Depan (4 Zona):**
  1. *Bar Atas (`40px`):* Pil tier rarity (`12px`) di kiri + Lencana Emas `Terverifikasi` di kanan (kosong jika belum terverifikasi).
  2. *Panggung Visual (`>= 52%` tinggi):* Potret penuh dengan scrim gelap bawah untuk Player/Coach/Venue, atau pedestal emblem 96px + lencana kuota nyata (`Roster {N}/7` atau `{N} Anggota`) untuk Team/Community/Campus/School. Tag kiri bawah `12px`: `{Entitas} · {Game/Kategori}`.
  3. *Blok Identitas Matte:* Nama Utama/IGN (`Barlow Condensed 24px W800`), subjudul asli, serta baris 2 kolom (`Afiliasi Aktif dari entity_relations` di kiri, `Kota/Kabupaten` di kanan).
  4. *Footer Stempel Resmi (`44px`):* Logo V-S + nomor `ESPORT ID` (`12px tabular-nums`) + tombol `Balik` (`44px` hit box). **Tidak ada QR mini 20px di depan.**
- **Sisi Belakang (Buku Besar Ekosistem + QR Lega):**
  1. *Header (`44px`):* Judul rekam jejak sesuai jenis entitas + tombol `Depan`.
  2. *Data Ekosistem Langsung:* Daftar afiliasi aktif / roster aktif nyata (tanpa DiceBear) + prestasi tervalidasi / pemberitahuan UU PDP untuk Sekolah.
  3. *Dok Keaslian & QR (`>= 72px x 72px`):* QR solid `#05051A` di kotak putih `#FFFFFF` dengan padding `8px`, level koreksi `"M"`, mengarah ke `${NEXT_PUBLIC_SITE_URL}/${type}/${data.slug}` asli (bukan sintesis ulang dari IGN).

### 3.3 Empat Material Fisik Rarity (Tanpa Glow & Pelangi)
1. **Rookie (Matte Bronze):** Bingkai `#A8744F`, dasar grafit gelap matte, tanpa kilau.
2. **Contender (Satin Silver):** Bingkai `#98A6BD`, tekstur garis baja halus horizontal, kilau putih tipis hanya saat disentuh/hover.
3. **Elite (Brushed Gold):** Bingkai `#D4AF37`, tekstur logam emas diagonal halus, kilau emas terarah hanya saat miring.
4. **Legend (Prismatic Obsidian):** Bingkai tipis gradasi baja-obsidian-emas 1.5px, permukaan obsidian arsitektural, refraksi subtil maks `0.22` saat miring (nol `animate-spin` Sparkles, nol bloom ungu).

---

## 4. Navigasi Global, Co-Manager Switcher & Mobile Bottom Bar

- **Desktop Header (`>= 1024px`, tinggi `64px`):** Logo V-S, 5 tautan rata (`Beranda`, `Jelajah`, `Berita`, `Daerah`, `Tentang`), tombol `Cari` (`Ctrl+K`), tombol `Ekosistem & Notifikasi` (badge angka statis jika ada permintaan masuk), serta **Account & Co-Manager Switcher** yang memungkinkan 1 akun berpindah konteks aktif antara Profil Pribadi (`Player`/`Coach`) dan seluruh Profil Organisasi yang dikelolanya (`Team`/`Community`/`Venue`/`Campus`/`School`) via `profile_managers`, plus `+ Daftarkan Organisasi`.
- **Mobile (`< 1024px`):** Header atas ringkas `56px` (Logo V-S, `Cari`, `Menu`) + **Bottom Navigation Bar permanen (`64px + safe-area`)** dengan 5 tab target `>= 48px`: `Beranda`, `Jelajah`, `Ekosistem` (atau `Kartu` untuk tamu), `Berita`, dan `Profil`.
- **Footer Editorial 3 Kolom:** Solid `#0C0C26`, tautan 100% rute hidup (nol 404 `/tournaments`/`/map`), email kontak tunggal **`halo@esportsumbar.id`**, tanpa widget FPS.

---

## 5. Blueprint 6 Layar Inti (Desktop 1440px, Tablet 768px, Mobile 390px)

1. **Beranda (`/`):** Hero asimetris 7/5 (judul langsung tanpa eyebrow pil, 2 CTA konkret, metrik riil, panggung `EsportCard` dari profil asli terdaftar), Strip Indeks 7 Entitas berangka riil, Berita Editorial 7/5, dan Cakupan 19 Wilayah Sumbar.
2. **Jelajah (`/explore`):** Pencarian 48px dengan ikon sejajar inline, strip 7 Entitas, rail filter Desktop 264px (Game, 19 Wilayah, Verifikasi Emas, Rarity, Urutkan, Mode Kartu/Daftar) yang **100% setara** di Mobile Bottom Sheet. Membaca query param `?region=`, `?tab=`, `?game=`, `?q=`.
3. **Profil Publik Terpadu (`/{entity}/{slug}`):** Satu shell terpadu untuk seluruh 7 entitas. Bar Kontrol Pemilik/Co-Manager di atas, kolom kiri lengket `EsportCard` 5:7 + tombol `Balik Kartu (QR)` & `Bagikan/Unduh PNG`, kolom kanan Identitas + **Tombol Aksi Ekosistem Kontekstual Dua Arah** (`Ajukan Gabung Tim`, `Undang ke Roster`, `Ajukan Kemitraan`, dll.) + Strip Spesifikasi 4 kolom + Tab (`Ringkasan`, `Roster & Ekosistem`, `Prestasi`, `Riwayat`).
4. **Pusat Ekosistem & Kotak Masuk Relasi (`/me/ecosystem`):** Berfungsi penuh sebagai halaman nyata (tidak lagi redirect mati!). Terdiri dari **Switcher Profil Aktif** (Pribadi vs Organisasi yang dikelola), **Kotak Masuk Persetujuan** (`Permintaan Masuk`, `Pengajuan Keluar`, `Koneksi Aktif`, `Riwayat`), **Pencarian & Kirim Koneksi Baru** (mendukung Request & Invite dua arah + validasi kecocokan game & kuota 7 roster secara real-time), serta **Panduan Ringkas Aturan 7 Entitas** kontekstual langsung di panel samping/akordeon.
5. **Onboarding Wizard (`/onboarding` & `/onboarding?mode=org`):** Mendukung pembuatan Profil Pribadi pertama MAUPUN pendaftaran Organisasi baru oleh akun yang sudah memiliki profil pribadi. Hanya 1 komponen responsif dengan 1 pratinjau hidup `EsportCard` 5:7 asli (menghapus kartu perunggu tiruan duplikat), unggah & crop foto nyata, dan pengaturan privasi UU PDP.
6. **Portal Admin Terproteksi (`apps/admin`):** Terkunci di balik halaman `/login` `platform_admin` wajib, sidebar responsif dengan Mobile Drawer + tombol Keluar aktif, seluruh modul terhubung ke Supabase nyata (`Ringkasan`, `Verifikasi` + signed URL 60 detik, `Pengguna`, `Berita` + unggah cover Supabase Storage, `CMS & Banner`, `Katalog Game`, `Daerah`, `Aturan Relasi` CRUD live, `Prestasi`, `Laporan UGC`, `Audit Log` kolom valid, `Status Sistem` nyata, `Pengaturan`).

---

## 6. Standar Verifikasi Delivery Gate Sebelum Rilis
Setiap layar pada Gelombang 1-3 wajib lulus seluruh gerbang:
- `npm run type-check -- --force` = 0 error
- `npm run test` = 100% lulus
- `contrast-check.py` = 100% pasangan teks `>= 4.5:1`, batas interaktif `>= 3.0:1`
- Uji klik langsung peramban (Desktop 1440px, Tablet 768px, Mobile 390px) = 0 error konsol, 0 CSP violation, 0 gambar pecah, 0 tautan 404, seluruh alur Ekosistem & Admin lulus end-to-end.
