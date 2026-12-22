---
name: user-research-and-journey-architect
description: "User research, Jobs-To-Be-Done (JTBD), persona flow mapping, and structured end-to-end journey design for ESPORT SUMBAR. Eliminates disconnected ('ngambang') pages by organizing every touchpoint from first discovery to registration, card issuance, verification, ecosystem connection, tournament entry, and live ESBR rating progression."
---

# User Research & End-to-End Journey Architect (ESPORT SUMBAR V5)

## Mission
Ensure every visitor immediately understands **who ESPORT SUMBAR is for, what they get, how to start in under 2 minutes, and what happens next at every stage**. No floating ("ngambang") sections, no dead-end pages, and no guesswork.

## 1. Core Personas & Real Jobs-To-Be-Done (Sumatera Barat Context)
1. **Atlet Kompetitif (Player, 15-26 thn, 19 Kab/Kota Sumbar):**
   - *Pain:* Prestasi turnamen lokal tersebar di chat WhatsApp/Instagram tanpa rekam jejak resmi; sulit direkrut tim besar di Padang/Bukittinggi karena tidak punya portofolio rating objektif.
   - *Job:* Punya kartu identitas resmi (ESPORT ID), terhubung ke tim resmi, ikut turnamen terstruktur, dan melihat rating OVR miliknya naik secara objektif di papan peringkat Sumbar.
2. **Manajer / Kapten Tim & Pelatih (Team & Coach):**
   - *Pain:* Susah menyaring pemain baru yang benar-benar aktif dan jago; jadwal turnamen lokal tidak terpusat; tidak ada profil resmi klub untuk sponsor daerah.
   - *Job:* Mendaftarkan profil Tim (sebagai Co-Manager dari akun sendiri), merekrut atlet resmi dua arah, mendaftarkan roster ke turnamen dalam 1 klik, dan melacak Team OVR & Coach Rating.
3. **Event Organizer (EO Kampus, Komunitas, Warnet/Arena, EO Komersial):**
   - *Pain:* Pendaftaran turnamen masih manual via Google Form & transfer tanpa validasi roster; tidak ada standar tier kompetisi.
   - *Job:* Daftar sebagai EO, membuat turnamen dengan formulir klasifikasi lengkap (Tier 1-4, format, syarat OVR, hadiah), memverifikasi peserta tim/solo, dan menginput hasil pertandingan yang langsung memperbarui rating ESBR.
4. **Pengelola Komunitas, Venue/iCafe, UKM Kampus & Ekskul Sekolah:**
   - *Pain:* Ingin didata secara resmi di ekosistem provinsi dengan standar privasi pelajar (UU PDP).
   - *Job:* Memiliki profil direktori terverifikasi dan terhubung ke atlet/tim binaan di daerahnya.

## 2. Canonical 4-Stage End-to-End User Lifecycle
Every page on the site must anchor users clearly inside this 4-stage progression:

| Tahap | Nama Tahap | Tujuan Pengguna | Rute Utama | Hasil Nyata |
| :--- | :--- | :--- | :--- | :--- |
| **01** | **Daftar & Pilih Peran** | Buat akun & pilih bidang utama (Atlet, Pelatih, atau Organisasi/EO) | `/register` -> `/onboarding` | Profil aktif & Kartu ESPORT ID terbit seketika |
| **02** | **Terbitkan Kartu & Verifikasi** | Lengkapi data game/domisili & ajukan verifikasi 1 pintu | `/me/card`, `/me/verification` | Lencana Emas resmi & akses tier Elite/Legend |
| **03** | **Terhubung ke Ekosistem** | Gabung roster Tim, afiliasi Komunitas/Kampus/Sekolah, atau kelola EO (Co-Manager) | `/me/ecosystem`, `/explore` | Relasi dua arah tercatat di kartu & profil publik |
| **04** | **Bertanding & Naikkan Rating** | Daftar turnamen EO, catat skor pertandingan, pantau klasemen OVR | `/tournaments`, `/leaderboard`, `/rating-rules` | OVR Atlet, Tim & Pelatih diperbarui otomatis |

## 3. Information Architecture & Anti-"Ngambang" Page Spine
### Beranda (`/`) Narrative Order (Strict Content-Driven Progression)
1. **Band 1 (Hero — Value & Proof in 5 Seconds):** Bold editorial headline naming the exact outcome (Identitas Digital + Turnamen + Rating Resmi Sumbar), interactive live Marawa Monolith collector card right next to it, primary action (`Buat ESPORT ID Gratis` or `Buka Profil Saya`), secondary action (`Pelajari Alur Pendaftaran`), and an open hairline metric bar (real DB counts only!).
2. **Band 2 (Alur Lengkap 4 Tahap — Interactive Guided Journey):** Interactive step switcher (`01 Daftar` -> `02 Verifikasi` -> `03 Koneksi` -> `04 Turnamen & Rating`) on a crisp light editorial stone surface. Clicking each step dynamically updates the live walkthrough stage (what you fill, what you unlock, and direct CTA button to start that exact step). Eliminates confusion completely!
3. **Band 3 (Pilih Peran Anda — Interactive 8-Entity Role Explorer):** Replaces 8 repetitive identical boxes with a dynamic role selector bar (`Atlet`, `Tim`, `Pelatih`, `Event Organizer`, `Komunitas`, `Venue`, `Kampus`, `Sekolah`). Selecting any role updates an open 2-column showcase displaying: exact benefits, who you connect with, sample real card/tier path, and a role-specific 1-click signup CTA (`/onboarding?type=...`).
4. **Band 4 (Arena Kompetisi & Papan Peringkat Live):** Editorial split stage on rich obsidian slate showing Active Tournaments (clean full-width typographic schedule rows with instant `Daftar` action) paired with Live OVR Standings (clean hairline table rows, zero boxes inside boxes).
5. **Band 5 (Etalase Kartu Terdaftar & Liputan Daerah):** Open gallery of real registered ESPORT SUMBAR cards filterable by game division + editorial news layout (1 featured lead story + hairline headline index).
6. **Band 6 (Closing Action Band):** Clean, direct launch band pointing first-time visitors straight to `/register` or EO organizers to `/onboarding?mode=org&type=organizer`.

### Inner Page Journey Continuity Rules
- **Onboarding (`/onboarding`):** Clear numbered step indicator (`1/4` -> `4/4`), live Marawa Monolith card preview updating on every keystroke, clear validation feedback, and an immediate post-issuance **"Langkah Selanjutnya"** checklist (1. Ajukan Verifikasi, 2. Hubungkan Tim/Komunitas, 3. Lihat Turnamen Aktif) so the user NEVER lands on a dead end after signing up!
- **Logged-In Workspace (`/me/*`):** Persistent horizontal **Lifecycle Progress Strip** showing current user status (Akun Aktif -> Kartu Terbit -> Verifikasi -> Koneksi Ekosistem -> Turnamen) with one clear next action.
- **Directory & Tournaments (`/explore`, `/tournaments`, `/leaderboard`):** Open editorial headers with inline filter bars (NO boxed filter panels!), clear result counts, and honest empty states that always provide the exact next action (e.g. "Belum ada turnamen untuk game ini. Daftarkan EO Anda untuk membuat turnamen pertama.").

## 4. UX Research Validation Checklist
- [ ] Can a brand-new Sumbar gamer understand the entire flow from signup to leaderboard in under 15 seconds on `/`?
- [ ] Does every single page clearly connect to the next step in the 4-stage lifecycle?
- [ ] Are ALL empty states actionable with a real route destination (zero dead ends)?
- [ ] Is onboarding split cleanly so both solo users (Atlet/Pelatih) and organizations (Tim/EO/Komunitas/Venue/Kampus/Sekolah) immediately see their tailored path?
