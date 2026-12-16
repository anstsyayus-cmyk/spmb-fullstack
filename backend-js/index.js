const express = require('express');
const bcrypt = require('bcrypt');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Pastikan folder penyimpanan tersedia
const uploadDir = path.join(__dirname, 'uploads');
const backupDir = path.join(__dirname, 'backups');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);

app.use('/uploads', express.static(uploadDir));

const dataFilePath = path.join(__dirname, 'db.json');
const logFilePath = path.join(__dirname, 'activity.log');

// [KEAMANAN 5: LOGGING] Mencatat aktivitas ke file activity.log
const catatLog = (aktivitas) => {
    const waktu = new Date().toISOString();
    const barisLog = `[${waktu}] ${aktivitas}\n`;
    fs.appendFileSync(logFilePath, barisLog, 'utf8');
    console.log(barisLog.trim());
};

const bacaData = () => {
    if (!fs.existsSync(dataFilePath)) return [];
    return JSON.parse(fs.readFileSync(dataFilePath, 'utf8'));
};

const simpanData = (data) => {
    fs.writeFileSync(dataFilePath, JSON.stringify(data, null, 2), 'utf8');
};

// [KEAMANAN 4: FILE UPLOAD SECURITY] Filter tipe file & batas ukuran 2MB
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 2 * 1024 * 1024 }, // Maksimal 2MB
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Format file ditolak! Hanya boleh JPG atau PNG.'));
        }
    }
});

// [KEAMANAN 3: CSRF PROTECTION] Middleware cek token keamanan
const cekCsrf = (req, res, next) => {
    const csrfToken = req.headers['x-csrf-token'];
    if (!csrfToken || csrfToken !== 'SPMB-SECURE-2027') {
        catatLog('PERINGATAN KEAMANAN: Percobaan akses tanpa token CSRF yang valid.');
        return res.status(403).json({ error: 'Akses ditolak: Token CSRF tidak valid.' });
    }
    next();
};

// [KEAMANAN 7 & 8: RBAC & SESSION MANAGEMENT] Simpan sesi admin & sesi peserta aktif
const activeSessions = new Set();
const activeSiswaSessions = new Map(); // token -> siswaId

const cekAdminSession = (req, res, next) => {
    const token = req.headers['x-session-token'];
    if (!token || !activeSessions.has(token)) {
        catatLog('RBAC DITOLAK: Percobaan akses fitur Admin tanpa sesi valid.');
        return res.status(401).json({ error: 'Akses khusus Admin! Silakan login terlebih dahulu.' });
    }
    next();
};

const cekSiswaSession = (req, res, next) => {
    const token = req.headers['x-siswa-token'];
    if (!token || !activeSiswaSessions.has(token)) {
        return res.status(401).json({ error: 'Sesi peserta berakhir. Silakan login kembali.' });
    }
    req.siswaId = activeSiswaSessions.get(token);
    next();
};

// Helper membersihkan field sensitif sebelum dikirim ke client
const sanitasiSiswa = (siswa) => {
    const { password_setelah_di_hash, ...dataAman } = siswa;
    return {
        ...dataAman,
        akunAktif: siswa.akunAktif === undefined ? true : siswa.akunAktif
    };
};

// Endpoint Login Admin (Menghasilkan Session Token)
app.post('/api/admin/login', cekCsrf, (req, res) => {
    const { username, password } = req.body;
    if (username === 'admin' && password === 'admin123') {
        const sessionToken = 'SESI-' + Date.now() + '-' + Math.random().toString(36).substring(2);
        activeSessions.add(sessionToken);
        catatLog(`ADMIN LOGIN: Admin berhasil masuk ke sistem.`);
        return res.json({ message: 'Login Admin berhasil', sessionToken, role: 'admin' });
    }
    catatLog(`LOGIN GAGAL: Percobaan login admin dengan username '${username}'.`);
    res.status(401).json({ error: 'Username atau password Admin salah!' });
});

// Endpoint Pendaftaran Siswa (Mencakup CSRF, Captcha, File Upload, Password Hash, Kode Aktivasi)
app.post('/api/register', cekCsrf, (req, res) => {
    upload.single('foto')(req, res, async (err) => {
        if (err) {
            catatLog(`UPLOAD GAGAL: ${err.message}`);
            return res.status(400).json({ error: err.message });
        }

        try {
            const { namaLengkap, email, jurusan, password, captchaJawaban, captchaKunci } = req.body;

            // [KEAMANAN 2: CAPTCHA] Validasi jawaban manusia
            if (!captchaJawaban || String(captchaJawaban) !== String(captchaKunci)) {
                catatLog(`CAPTCHA GAGAL: Pendaftaran oleh ${email} gagal verifikasi CAPTCHA.`);
                return res.status(400).json({ error: 'Jawaban CAPTCHA salah! Pastikan Anda bukan robot.' });
            }

            const daftarSiswa = bacaData();

            // Cek apakah email sudah pernah didaftarkan
            const emailSudahAda = daftarSiswa.some(
                (s) => s.email && s.email.toLowerCase() === String(email).trim().toLowerCase()
            );
            if (emailSudahAda) {
                return res.status(400).json({ error: 'Email sudah terdaftar! Silakan langsung aktivasi atau login ke Portal Peserta.' });
            }

            // [KEAMANAN 1: PASSWORD HASH]
            const hashedPassword = await bcrypt.hash(password, 10);
            const kodeAktivasi = String(Math.floor(100000 + Math.random() * 900000));

            const siswaBaru = {
                id: Date.now(),
                noPendaftaran: `SPMB-2027-${Math.floor(1000 + Math.random() * 9000)}`,
                namaLengkap: String(namaLengkap).trim(),
                email: String(email).trim().toLowerCase(),
                jurusan,
                fotoUrl: req.file ? `http://localhost:3000/uploads/${req.file.filename}` : null,
                password_setelah_di_hash: hashedPassword,
                status: 'Terdaftar',
                akunAktif: false,
                kodeAktivasi
            };

            daftarSiswa.push(siswaBaru);
            simpanData(daftarSiswa);
            catatLog(`PENDAFTARAN BARU: ${siswaBaru.namaLengkap} (${siswaBaru.noPendaftaran}) mendaftar. Kode aktivasi dibuat.`);

            res.status(201).json({
                message: 'Registrasi SPMB berhasil! Silakan aktivasi akun Anda.',
                dataPendaftar: siswaBaru
            });
        } catch (error) {
            catatLog(`SERVER ERROR: ${error.message}`);
            res.status(500).json({ error: 'Terjadi kesalahan pada server' });
        }
    });
});

// [PORTAL PESERTA 1] Endpoint Aktivasi Akun Peserta
app.post('/api/siswa/aktivasi', cekCsrf, (req, res) => {
    try {
        const { email, kodeAktivasi } = req.body;
        if (!email || !kodeAktivasi) {
            return res.status(400).json({ error: 'Email dan Kode Aktivasi wajib diisi.' });
        }

        const daftarSiswa = bacaData();
        const index = daftarSiswa.findIndex(
            (s) => s.email && s.email.toLowerCase() === String(email).trim().toLowerCase()
        );

        if (index === -1) {
            return res.status(404).json({ error: 'Email tidak ditemukan dalam data pendaftar.' });
        }

        const siswa = daftarSiswa[index];
        if (siswa.akunAktif === true || siswa.akunAktif === undefined) {
            return res.json({ message: 'Akun Anda sudah aktif sebelumnya. Silakan langsung login.' });
        }

        if (String(siswa.kodeAktivasi) !== String(kodeAktivasi).trim()) {
            catatLog(`AKTIVASI GAGAL: Kode aktivasi salah untuk ${email}.`);
            return res.status(400).json({ error: 'Kode aktivasi tidak cocok! Periksa kembali kode 6 digit Anda.' });
        }

        daftarSiswa[index].akunAktif = true;
        simpanData(daftarSiswa);
        catatLog(`AKTIVASI BERHASIL: Akun peserta ${siswa.namaLengkap} (${siswa.noPendaftaran}) telah diaktifkan.`);

        res.json({ message: 'Aktivasi akun berhasil! Silakan login menggunakan email dan password Anda.' });
    } catch (error) {
        res.status(500).json({ error: 'Gagal memproses aktivasi akun.' });
    }
});

// [PORTAL PESERTA 2] Endpoint Login Peserta
app.post('/api/siswa/login', cekCsrf, async (req, res) => {
    try {
        const { identifier, password } = req.body; // Bisa login pakai Email atau No. Pendaftaran
        if (!identifier || !password) {
            return res.status(400).json({ error: 'Email/No. Pendaftaran dan password wajib diisi.' });
        }

        const daftarSiswa = bacaData();
        const kataKunci = String(identifier).trim().toLowerCase();
        const siswa = daftarSiswa.find(
            (s) =>
                (s.email && s.email.toLowerCase() === kataKunci) ||
                (s.noPendaftaran && s.noPendaftaran.toLowerCase() === kataKunci)
        );

        if (!siswa) {
            return res.status(401).json({ error: 'Akun tidak ditemukan. Periksa email atau nomor pendaftaran Anda.' });
        }

        if (siswa.akunAktif === false) {
            return res.status(403).json({
                error: 'Akun Anda belum diaktivasi. Silakan aktivasi akun terlebih dahulu menggunakan Kode Aktivasi.',
                needActivation: true,
                email: siswa.email
            });
        }

        const passwordCocok = await bcrypt.compare(password, siswa.password_setelah_di_hash);
        if (!passwordCocok) {
            catatLog(`LOGIN PESERTA GAGAL: Password salah untuk ${siswa.email}.`);
            return res.status(401).json({ error: 'Password yang Anda masukkan salah!' });
        }

        const siswaToken = 'PESERTA-' + Date.now() + '-' + Math.random().toString(36).substring(2);
        activeSiswaSessions.set(siswaToken, siswa.id);
        catatLog(`PESERTA LOGIN: ${siswa.namaLengkap} (${siswa.noPendaftaran}) masuk ke portal peserta.`);

        res.json({
            message: 'Login berhasil!',
            siswaToken,
            profil: sanitasiSiswa(siswa)
        });
    } catch (error) {
        res.status(500).json({ error: 'Terjadi kesalahan saat login.' });
    }
});

// [PORTAL PESERTA 3] Endpoint Ambil Profil & Status Terbaru Peserta
app.get('/api/siswa/me', cekSiswaSession, (req, res) => {
    try {
        const daftarSiswa = bacaData();
        const siswa = daftarSiswa.find((s) => String(s.id) === String(req.siswaId));
        if (!siswa) {
            return res.status(404).json({ error: 'Data peserta tidak ditemukan.' });
        }
        res.json({ profil: sanitasiSiswa(siswa) });
    } catch (error) {
        res.status(500).json({ error: 'Gagal memuat profil peserta.' });
    }
});

// [PORTAL PESERTA 4] Endpoint Update Biodata / Ganti Pas Foto oleh Peserta
app.put('/api/siswa/update', cekCsrf, cekSiswaSession, (req, res) => {
    upload.single('foto')(req, res, (err) => {
        if (err) {
            return res.status(400).json({ error: err.message });
        }

        try {
            const { namaLengkap, jurusan } = req.body;
            const daftarSiswa = bacaData();
            const index = daftarSiswa.findIndex((s) => String(s.id) === String(req.siswaId));

            if (index === -1) {
                return res.status(404).json({ error: 'Data peserta tidak ditemukan.' });
            }

            if (daftarSiswa[index].status !== 'Terdaftar') {
                return res.status(400).json({ error: 'Biodata tidak dapat diubah karena hasil seleksi sudah ditetapkan.' });
            }

            if (namaLengkap) daftarSiswa[index].namaLengkap = String(namaLengkap).trim();
            if (jurusan) daftarSiswa[index].jurusan = jurusan;
            if (req.file) {
                daftarSiswa[index].fotoUrl = `http://localhost:3000/uploads/${req.file.filename}`;
            }

            simpanData(daftarSiswa);
            catatLog(`PESERTA UPDATE: ${daftarSiswa[index].namaLengkap} memperbarui biodata/foto.`);

            res.json({
                message: 'Biodata dan foto berhasil diperbarui!',
                profil: sanitasiSiswa(daftarSiswa[index])
            });
        } catch (error) {
            res.status(500).json({ error: 'Gagal memperbarui biodata.' });
        }
    });
});

// Endpoint GET Daftar Siswa (untuk tabel pengumuman & admin)
app.get('/api/pendaftar', (req, res) => {
    try {
        const data = bacaData().map(sanitasiSiswa);
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: 'Gagal mengambil data' });
    }
});

// [FITUR ADMIN] Endpoint Edit Data / Ubah Status Siswa / Aktivasi Manual
app.put('/api/admin/siswa/:id', cekCsrf, cekAdminSession, (req, res) => {
    try {
        const { id } = req.params;
        const { namaLengkap, email, jurusan, status, akunAktif } = req.body;

        let daftarSiswa = bacaData();
        const index = daftarSiswa.findIndex((s) => String(s.id) === String(id));

        if (index === -1) {
            return res.status(404).json({ error: 'Data siswa tidak ditemukan.' });
        }

        daftarSiswa[index].namaLengkap = namaLengkap || daftarSiswa[index].namaLengkap;
        daftarSiswa[index].email = email || daftarSiswa[index].email;
        daftarSiswa[index].jurusan = jurusan || daftarSiswa[index].jurusan;
        daftarSiswa[index].status = status || daftarSiswa[index].status;
        if (typeof akunAktif === 'boolean') {
            daftarSiswa[index].akunAktif = akunAktif;
        }

        simpanData(daftarSiswa);
        catatLog(`ADMIN UPDATE: Mengubah data/status siswa ${daftarSiswa[index].namaLengkap} menjadi ${daftarSiswa[index].status}.`);

        res.json({ message: 'Data siswa berhasil diperbarui!', dataSiswa: sanitasiSiswa(daftarSiswa[index]) });
    } catch (error) {
        res.status(500).json({ error: 'Gagal memperbarui data siswa.' });
    }
});

// [FITUR ADMIN] Endpoint Hapus Siswa
app.delete('/api/admin/siswa/:id', cekCsrf, cekAdminSession, (req, res) => {
    try {
        const { id } = req.params;
        let daftarSiswa = bacaData();
        const siswaDihapus = daftarSiswa.find((s) => String(s.id) === String(id));

        if (!siswaDihapus) {
            return res.status(404).json({ error: 'Data siswa tidak ditemukan.' });
        }

        const sisaSiswa = daftarSiswa.filter((s) => String(s.id) !== String(id));
        simpanData(sisaSiswa);

        catatLog(`ADMIN HAPUS: Menghapus data pendaftar atas nama ${siswaDihapus.namaLengkap}.`);
        res.json({ message: 'Data siswa berhasil dihapus.' });
    } catch (error) {
        res.status(500).json({ error: 'Gagal menghapus data siswa.' });
    }
});

// [KEAMANAN 6: BACKUP] Khusus Admin (RBAC + Session)
app.post('/api/admin/backup', cekCsrf, cekAdminSession, (req, res) => {
    try {
        if (!fs.existsSync(dataFilePath)) {
            return res.status(404).json({ error: 'Belum ada data untuk di-backup.' });
        }
        const backupFileName = `backup-spmb-${Date.now()}.json`;
        fs.copyFileSync(dataFilePath, path.join(backupDir, backupFileName));
        catatLog(`BACKUP BERHASIL: File cadangan dibuat (${backupFileName}).`);
        res.json({ message: `Backup berhasil disimpan sebagai ${backupFileName}` });
    } catch (error) {
        res.status(500).json({ error: 'Gagal melakukan backup data.' });
    }
});

// Endpoint Melihat Log Aktivitas (Khusus Admin)
app.get('/api/admin/logs', cekAdminSession, (req, res) => {
    if (!fs.existsSync(logFilePath)) return res.json({ logs: 'Belum ada log aktivitas.' });
    const logs = fs.readFileSync(logFilePath, 'utf8');
    res.json({ logs });
});

app.listen(PORT, () => {
    catatLog(`SERVER START: Backend SPMB berjalan di http://localhost:${PORT}`);
});