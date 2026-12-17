# SPMB Online (Full-Stack)

Aplikasi Sistem Penerimaan Murid Baru (SPMB) Online berbasis **Node.js / Express** di sisi backend dan **React** di sisi frontend, dilengkapi pendaftaran peserta dengan unggah foto, aktivasi akun, portal peserta, panel admin, serta lapisan keamanan aplikasi.

## Fitur Utama
* **Pendaftaran Peserta (`POST /api/register`):** Unggahan foto (`JPG`/`PNG`, maks. 2 MB), validasi CAPTCHA, hashing password dengan `bcrypt`, dan pembuatan kode aktivasi 6 digit.
* **Aktivasi & Portal Peserta:** Aktivasi akun (`POST /api/siswa/aktivasi`), login peserta (`POST /api/siswa/login`), cek profil (`GET /api/siswa/me`), dan pembaruan biodata/foto (`PUT /api/siswa/update`).
* **Manajemen Admin (`POST /api/admin/login`, `PUT /api/admin/siswa/:id`, `DELETE /api/admin/siswa/:id`):** Login admin untuk mendapatkan `sessionToken`, edit data/status siswa, hapus siswa, backup data (`POST /api/admin/backup`), dan lihat log (`GET /api/admin/logs`).
* **Keamanan & Logging:** Proteksi CSRF (`x-csrf-token`), sesi/RBAC (`x-session-token` dan `x-siswa-token`), validasi file upload, serta pencatatan aktivitas ke `activity.log`.

## Struktur Folder
* `backend-js/` — Server Express (`index.js`), data (`db.json`), unggahan (`uploads/`), cadangan (`backups/`), dan log (`activity.log`).
* `frontend-js/` — Aplikasi antarmuka React.

## Cara Menjalankan

### 1. Backend
Buka terminal di folder `backend-js`:
```bash
npm install
node index.js
```
Server berjalan di `http://localhost:3000`.

### 2. Frontend
Buka terminal baru di folder `frontend-js`:
```bash
npm install
npm run dev
```

## Pengujian API (Postman)
* Sertakan header `x-csrf-token: SPMB-SECURE-2027` pada endpoint yang dilindungi CSRF.
* Login admin melalui `POST http://localhost:3000/api/admin/login` dengan body JSON `username` dan `password` admin, lalu pakai `sessionToken` pada header `x-session-token` untuk endpoint admin.