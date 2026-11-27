# RehabMed — Sistem Manajemen Rehabilitasi Medik

Aplikasi standalone berbasis Laravel 12 + PHP 8.2+ + MySQL 8. Ini adalah starter aplikasi fungsional untuk alur episode, periode, asesmen, protokol, sesi terapi, dan hasil uji fungsi. Belum merupakan produk klinis/claim-ready dan perlu validasi klinis, keamanan, serta kesesuaian formulir BPJS sebelum produksi.

## 1. Kebutuhan
- PHP >= 8.2 dengan ekstensi `pdo_mysql`, `mbstring`, `openssl`, `tokenizer`, `xml`, `ctype`, `json`, `bcmath`, `fileinfo`
- Composer 2
- MySQL 8
- Node tidak wajib (UI memakai CSS lokal)

## 2. Instalasi
```bash
unzip rehabmed.zip
cd rehabmed
cp .env.example .env
composer install
php artisan key:generate
```
Buat database:
```sql
CREATE DATABASE rehabmed CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
Atur `DB_DATABASE`, `DB_USERNAME`, dan `DB_PASSWORD` pada `.env`, lalu:
```bash
php artisan migrate --seed
php artisan serve
```
Buka http://127.0.0.1:8000

## 3. Akun demo
| Peran | Email | Password |
|---|---|---|
| Admin | admin@rehabmed.local | RehabMed#2026 |
| Dokter | dokter@rehabmed.local | RehabMed#2026 |
| Terapis | terapis@rehabmed.local | RehabMed#2026 |
| Verifikator | verifikator@rehabmed.local | RehabMed#2026 |

Segera ganti password akun demo dan nonaktifkan akun yang tidak digunakan.

## 4. Alur penggunaan
1. Login, buka **Data Pasien**, tambah pasien.
2. Buka **Episode Baru**, pilih pasien dan isi nomor rujukan/SEP serta diagnosis. Sistem membuat Periode 1 otomatis selama 4 minggu.
3. Dari detail episode, isi **Asesmen/Reasesmen KFR**. Untuk awal pilih `Asesmen awal`, masukkan goal dan baseline uji fungsi.
4. Buka **Protokol** pada periode aktif, isi program, frekuensi dan durasi. Setiap perubahan membuat versi baru.
5. Buka **Catat sesi** untuk mendokumentasikan kondisi sebelum, tindakan, kondisi sesudah dan status pengawasan.
6. Pada evaluasi akhir siklus, isi asesmen/reasesmen dan catat keputusan periode. Pilih lanjut dan tanggal mulai untuk membuat periode berikutnya.

## 5. Hak akses
Admin dapat mengelola pengguna melalui menu **Pengguna**. Pendaftaran/admin mengelola data pasien; admin/pendaftaran/dokter membuat episode; dokter/admin mengisi asesmen, protokol, keputusan dan verifikasi sesi; terapis/admin mencatat sesi. Versi starter menyimpan role `admin`, `doctor`, `therapist`, `registration`, `verifier`. Middleware role tersedia untuk pembatasan route. Untuk deployment produksi, terapkan matriks izin granular pada setiap route dan aksi (contoh: hanya dokter boleh membuat asesmen/protokol/keputusan; terapis hanya sesi; verifikator hanya review dokumen). Pembatasan dasar per role sudah diterapkan pada route; lakukan uji akses negatif/positif dan lengkapi permission granular sebelum produksi.

## 6. Catatan penting untuk pengembangan lanjutan
- Penomoran periode adalah konsep internal aplikasi, bukan nomor periode klaim BPJS.
- Interval reasesmen perlu dihitung dari asesmen dokter terakhir dan dikonfigurasi sesuai kebijakan klinis/ketentuan terbaru. Dashboard pengingat pada starter ini bersifat indikatif, bukan validasi klaim.
- Uji fungsi starter menyimpan satu hasil instrumen per baris; tambahkan master instrumen, multi-parameter, rentang interpretasi, dan grafik tren.
- Kolom `doctor_supervision` adalah pernyataan dokumentasi petugas, bukan bukti kehadiran/validasi dokter. Implementasikan verifikasi dokter dengan akun dokter, timestamp, audit log dan tanda tangan elektronik yang sah.
- Belum ada integrasi BPJS VClaim/Antrol, bridging SIMRS, SEP otomatis, PDF resmi formulir, upload dokumen, notifikasi, audit trail komprehensif, backup terjadwal, maupun enkripsi kolom sensitif.
- Data kesehatan adalah data pribadi spesifik. Terapkan HTTPS, pembatasan akses, kebijakan retensi, audit log, backup terenkripsi, pengelolaan secret, dan uji keamanan sebelum menggunakan data pasien sebenarnya.

## 7. Deployment
Untuk server Linux, gunakan Nginx/Apache dengan document root ke folder `public/` (jangan arahkan ke root project), PHP-FPM, HTTPS, permission `storage` dan `bootstrap/cache`, serta `APP_DEBUG=false`. Jalankan `php artisan config:cache`, `route:cache`, `view:cache`. Jangan gunakan akun demo di produksi.

## 8. Struktur utama
- `app/Models`: model pasien, episode, periode, asesmen, protokol, sesi, uji fungsi.
- `app/Http/Controllers`: autentikasi, dashboard, pasien, episode, proses klinis.
- `database/migrations`: skema MySQL.
- `database/seeders`: akun demo dan pasien contoh.
- `resources/views`: Blade UI.
- `routes/web.php`: route aplikasi.
