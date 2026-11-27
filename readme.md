# RehabMed Monitoring — Periode & Kunjungan Pasien

Aplikasi Single Page (tanpa login) untuk memantau siklus Periode (`P`), Kunjungan (`K`), dan Modul Report Aturan & Flagging pasien Rehabilitasi Medik dengan database SQLite.

## Aturan Baku
- **1 Periode (`P`)** = **8 Kunjungan (`K`)** atau **30 Hari Kalender** (inklusif `Tgl Awal` s/d `Tgl Awal + 29 hari`).
- **1 Siklus** = Jadwal kunjungan dari Tanggal Awal s/d Tanggal Akhir Periode.
- Kunjungan berstatus `Tidak hadir` atau `Jadwal ulang` tetap tercatat di riwayat modal detail, namun tidak memotong kuota 8 kunjungan.

## Level Flagging
| Kode | Level | Pemicu |
|---|---|---|
| `R-01` | **Overdue** | `K > 8` dalam 1 periode, atau hari berjalan `> 30` pada periode aktif |
| `R-02` | **Batas Siklus** | `K = 8`, atau hari berjalan `= 30` pada periode aktif |
| `R-03` | **Evaluasi Tengah** | `K4` s/d `K7`, atau hari berjalan `25` s/d `29` |
| `R-04` | **Aman** | `K1` s/d `K3` dan hari berjalan `< 25` |

## Stack
- **Backend & DB:** Hono + `@hono/node-server` + `better-sqlite3` (`data/rehabmed.sqlite`)
- **Frontend:** Vite + React 19 + TypeScript + MUI + Anime.js + SweetAlert2 + Lucide Icons

## Cara Menjalankan
```bash
# 1. Install dependensi (jika belum)
npm install

# 2. Seed ulang data contoh SQLite (opsional, otomatis terisi saat server jalan)
npm run seed

# 3a. Jalankan mode development (API port 3001 + Vite port 5173)
npm run dev

# 3b. Atau jalankan build produksi pada satu server (port 3001)
npm run build
npm start
```

Buka `http://127.0.0.1:5173` (mode `dev`) atau `http://127.0.0.1:3001` (mode `start`).
