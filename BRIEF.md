# Monitoring Periode dan Kunjungan Pasien Rehabilitasi Medik

**Goal**
Memungkinkan petugas unit Rehabilitasi Medik memantau status siklus kunjungan (`K`), periode (`P`), dan flagging batas 8 kunjungan atau 30 hari kalender secara cepat dalam satu layar tanpa login.

**User and task**
Petugas pendaftaran, dokter Sp.KFR, terapis, dan verifikator klaim di unit Rehabilitasi Medik yang perlu mengecek posisi `K` dan `P` setiap pasien, melihat riwayat siklus detail via modal, serta mengekspor laporan flagging.

**Deliverables**
1. Backend API ringan **Hono + `better-sqlite3`** (menggunakan SQLite) dengan endpoint read-only:
   - Daftar ringkasan pasien per periode aktif/terakhir (mendukung search `NORM`/nama, filter level flagging, dan pagination untuk ratusan-ribuan pasien)
   - Detail riwayat seluruh periode (`P`) dan kunjungan (`K`) per pasien berdasarkan `NORM`
   - Modul report Aturan & Flagging (ringkasan statistik flag + daftar terfilter + export CSV)
2. Frontend Single Page Application (**Vite + React + TypeScript + MUI + Anime.js + SweetAlert2**):
   - **Layar 1 (Utama / Single Page):** Header ringkas + panel filter & status flagging + **Tabel Ringkasan Pasien** (`No | NORM | Nama | Kunjungan ke | Periode ke | Tgl Awal | Tgl Akhir` + badge status/flagging `P` & `K`) + **Modul Report Aturan & Flagging** + tombol **Ekspor CSV** dan **Cetak laporan**
   - **Modal Pop-up Detail Pasien (Read-Only):** Dibuka dari baris tabel `NORM`, menampilkan identitas pasien ringkas, ringkasan aturan aktif, dan **Tabel Detail Riwayat Siklus & Kunjungan** per periode (`P`, `K`, tanggal kunjungan, status flag)
   - **Konfirmasi & Notifikasi SweetAlert2:** Untuk konfirmasi ekspor laporan / cetak laporan, umpan balik copy/filter, dan pesan error yang informatif (tanpa aksi edit/hapus karena mode read-only)
3. Pembersihan framework Laravel lama dan migrasi skema + data demo awal ke SQLite baru saat fase eksekusi disetujui.

**Lead**
Panel ringkasan status flagging (`Overdue`, `Batas Siklus`, `Evaluasi Tengah`, `Aman`) yang langsung terhubung sebagai filter ke **Tabel Ringkasan Pasien (`NORM`)** di atas lipatan layar (bukan 4 kartu statistik seragam tanpa hierarki).

**Content reality**
- **Empty state:** Jika belum ada pasien atau hasil filter kosong, tampilkan penjelasan nilai + satu tombol tindakan yang relevan (mis. *"Reset filter"*), bukan sekadar *"Tidak ada data"*.
- **One / Many:** Skala ratusan hingga ribuan pasien aktif menggunakan server-side search, filter flagging, dan pagination (`25` / `50` / `100` baris per halaman).
- **Longest string:** Nama pasien hingga 60+ karakter dan catatan siklus panjang di-wrap rapi atau dipotong terkontrol pada tabel ringkasan dan tampil utuh di modal pop-up; nomor `NORM` dan tanggal memakai angka tabular (`tabular-nums`).
- **Real vs placeholder:** Data berasal dari SQLite (seeded contoh realistis bertipe klinis Indonesia untuk tahap dev sebelum integrasi data SIMRS).

**Irreversible**
Tidak ada aksi tulis/hapus data karena aplikasi bersifat **read-only monitoring**. Aksi ekspor/cetak menggunakan dialog konfirmasi SweetAlert2 dengan tombol yang mengulang aksi dan objek (mis. *"Ekspor laporan CSV"*, bukan *"OK/Ya"*). Error koneksi/API menampilkan pesan pola *Apa yang terjadi → Mengapa → Cara memperbaikinya* beserta tombol *"Muat ulang data"*.

**Theme**
- **Mode:** Light Mode saja.
- **Sumber warna (terukur via `contrast.py`):**
  - Canvas halaman: `#f8fafb` (cool off-white), Surface kartu/tabel/modal: `#ffffff`, Hairline border `1px` empat sisi penuh (`#dbe4e8`), Teks utama: `#0f2936` (Ocean Ink, rasio `14.42:1` pada `#f8fafb`).
  - Primary: Baltic Blue `#05668d` (teks putih `6.38:1`; teks di atas `#f8fafb` `6.09:1`).
  - Secondary / Icon / Border aksen: Teal `#028090` (teks putih `4.67:1`; di atas `#f8fafb` `4.46:1` sehingga dilarang untuk teks kecil, hanya ikon/border/heading besar).
  - Accent / Status `Aman`: Mint Leaf `#02c39a` & Verdigris `#00a896` **wajib** memakai teks gelap `#0f2936` (`6.67:1` dan `5.06:1`; teks putih gagal AA `2.26:1` & `2.98:1`).
  - Highlight / Status `Evaluasi Tengah`: Cream `#f0f3bd` dengan teks `#05668d` (`5.55:1`) atau `#0f2936` (`13.13:1`).
  - Semantik tambahan (tidak ada di palet awal): Status `Batas Siklus (K8 / Hari 30)` bernuansa amber kontras tinggi dan `Overdue (>8 K / >30 Hari)` bernuansa merah `#b91c1c` pada latar `#fef2f2`, **selalu dipasangkan dengan ikon Lucide + teks label** (WCAG 1.4.1).
- **Aturan visual:** Bebas warna ungu/lavender, bebas emoji di UI, bebas `border-left` dekoratif satu sisi, sentence case di seluruh UI, Anime.js digunakan secara terukur untuk entrance halus & transisi angka/modal dengan fallback `prefers-reduced-motion`.

**Platform floor**
- Lebar minimum `390px` (tabel ringkasan memiliki wrapper horizontal terkontrol & kartu responsif, tanpa overflow halaman di `320px`/`390px`) hingga `1440px+` desktop.
- Stack: Vite + React + TypeScript + MUI + Anime.js + SweetAlert2 (frontend), Hono + `better-sqlite3` (backend API).
- Standar aksesibilitas: **WCAG 2.2 AA**, bahasa Indonesia (`lang="id"`), LTR.

**Out of scope**
- Autentikasi / login / manajemen user dan RBAC.
- Form CRUD (tambah/edit/hapus pasien, input kunjungan manual, atau form asesmen SOAP/protokol/uji fungsi).
- Integrasi langsung API BPJS VClaim / bridging live SIMRS (data dibaca dari SQLite lokal).
- Dark mode.

**Assumptions**
- **Definisi 30 Hari Kalender:** `Tgl Akhir` periode adalah `Tgl Awal + 29 hari` (30 hari kalender inklusif). *Biaya jika keliru:* penyesuaian 1 baris rumus interval tanggal di backend.
- **Kunjungan dihitung ke `K`:** Setiap kunjungan berstatus hadir pada siklus periode berjalan menambah `K` (kunjungan batal/reschedule jika ada di data tidak memotong kuota `8 K`). *Biaya jika keliru:* filter status kehadiran di query SQL.
- **Perhitungan 4 Level Flagging (`P` & `K`):**
  1. `Aman`: `K1–K3` dan hari berjalan `< 25` (atau `<= H-6` sebelum hari ke-30)
  2. `Evaluasi Tengah`: `K4–K7` atau mendekati batas waktu (`hari ke-25 s/d ke-29`)
  3. `Batas Siklus`: tepat `K8` atau `hari ke-30` (wajib tutup periode / evaluasi akhir)
  4. `Overdue`: `K > 8` dalam satu periode atau `> 30 hari` kalender belum berganti periode
  *Biaya jika keliru:* cukup ubah aturan threshold pada satu modul rule evaluator di backend.
- **Data Lama Laravel:** Sebelum folder Laravel (`app/`, `bootstrap/`, `config/`, `database/`, `routes/`, `vendor/`, dll.) dihapus, data demo dan struktur konsep pasien/periode yang relevan akan dipetakan ke skema SQLite baru. *Biaya jika keliru:* backup git commit sudah tersedia di repo (`.git` tetap dipertahankan).
- **Runtime Lokal:** Lingkungan mesin saat ini memakai Node `v20.20.0` & npm `10.8.2` (`design-taste-frontend` script gate menyebut Node 22+ untuk runner situs statis, sedangkan stack aplikasi Vite+MUI+Hono berjalan normal di Node 20.20).

**Done when**
- Build produksi Vite (`tsc` + `vite build`) sukses tanpa error dan server Hono + SQLite melayani API + UI SPA di satu origin / dev proxy tanpa error console.
- Audit **`/ux-writing`** lulus 10-item pre-ship checklist pada seluruh copy UI & dialog SweetAlert2.
- Audit **`/design-review`** (6 dimensi + 10 heuristik Nielsen + `contrast.py` + `wcag-checklist.md` + `taste_audit.mjs` / `slop_tells.mjs`) lulus tanpa temuan *Critical*, serta dicek visual di browser nyata pada viewport desktop (`1440px`) dan mobile (`390px`).
