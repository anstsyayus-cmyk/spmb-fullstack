import React, { useState, useEffect } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import heroImage from './assets/RPP_Produk_Kreatif_dan_Kewirausahaan_Kurikulum_2013_SMK.jpg';

const OPSI_JURUSAN = [
  { value: 'RPL', label: 'Rekayasa Perangkat Lunak (RPL)' },
  { value: 'TKJ', label: 'Teknik Komputer & Jaringan (TKJ)' },
  { value: 'MM', label: 'Multimedia / DKV' },
  { value: 'AKL', label: 'Akuntansi & Keuangan Lembaga (AKL)' },
  { value: 'OTKP', label: 'Otomatisasi & Tata Kelola Perkantoran (OTKP)' },
];

const DAFTAR_FAQ = [
  {
    q: 'Bagaimana alur pendaftaran hingga akun peserta siap digunakan?',
    a: 'Calon siswa mengisi formulir pendaftaran (nama, email, pilihan kompetensi keahlian, pas foto, password, dan verifikasi CAPTCHA). Setelah berhasil dikirim, sistem menampilkan Nomor Pendaftaran serta Kode Aktivasi 6 digit pada Kartu Bukti untuk mengaktifkan akun sebelum masuk ke Portal Peserta.',
  },
  {
    q: 'Apa saja yang bisa dilakukan calon siswa di Portal Peserta?',
    a: 'Setelah akun diaktivasi dan login menggunakan email/nomor pendaftaran serta password, peserta dapat memantau status seleksi terkini, melihat progres tahapan pendaftaran, mencetak ulang Kartu Peserta, dan memperbarui biodata atau pas foto.',
  },
  {
    q: 'Kapan biodata, pas foto, atau pilihan jurusan masih bisa diubah?',
    a: 'Perubahan nama lengkap, pilihan kompetensi keahlian, dan pas foto dapat dilakukan melalui tab Edit Biodata / Foto di Portal Peserta selama status seleksi Anda masih Terdaftar. Setelah status ditetapkan oleh panitia (Diterima atau Tidak Diterima), data biodata dikunci.',
  },
  {
    q: 'Apa ketentuan format, ukuran, dan keamanan pas foto yang diunggah?',
    a: 'Pas foto wajib berformat JPG atau PNG dengan ukuran maksimal 2 MB. File yang melewati batas ukuran atau menggunakan format selain JPG/PNG akan otomatis ditolak oleh sistem saat pendaftaran maupun pembaruan profil.',
  },
  {
    q: 'Bagaimana mekanisme pengecekan status seleksi dan daftar ulang?',
    a: 'Status seleksi awal pendaftar adalah Terdaftar dan akan diperbarui oleh panitia menjadi Diterima atau Tidak Diterima. Peserta dapat memantau pembaruan status secara berkala di Portal Peserta maupun tabel Status Seleksi, lalu mencetak kartu bukti untuk keperluan daftar ulang jika dinyatakan diterima.',
  },
  {
    q: 'Bagaimana keamanan data akun dan sesi selama menggunakan SPMB Online?',
    a: 'Password peserta dienkripsi menggunakan Bcrypt sebelum disimpan di server, setiap pengiriman data dilindungi token keamanan, dan akses fitur peserta maupun admin dipisahkan sesuai hak akses masing-masing.',
  },
  {
    q: 'Apa yang harus dilakukan jika akun belum aktif atau gagal login?',
    a: 'Jika akun belum diaktivasi, buka menu Aktivasi Akun dan masukkan email terdaftar beserta Kode Aktivasi 6 digit. Jika lupa kode aktivasi, salah password, atau terkendala saat pengisian formulir, periksa kembali data yang diinput atau hubungi panitia SPMB melalui kontak resmi.',
  },
];

function App() {
  const [activeTab, setActiveTab] = useState('form');
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  // State Form Pendaftaran
  const [formData, setFormData] = useState({
    namaLengkap: '',
    email: '',
    jurusan: 'RPL',
    password: '',
    captchaJawaban: ''
  });
  const [fileFoto, setFileFoto] = useState(null);

  // State Lihat/Sembunyikan Password
  const [showPassword, setShowPassword] = useState(false);
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [showSiswaPassword, setShowSiswaPassword] = useState(false);

  // State CAPTCHA Acak
  const [angka1, setAngka1] = useState(3);
  const [angka2, setAngka2] = useState(4);

  // State Data & UI
  const [listPendaftar, setListPendaftar] = useState([]);
  const [pendaftarTerakhir, setPendaftarTerakhir] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // State Portal Peserta (Aktivasi, Login, Dashboard)
  const [siswaToken, setSiswaToken] = useState(sessionStorage.getItem('siswaToken') || '');
  const [profilSiswa, setProfilSiswa] = useState(null);
  const [pesertaMode, setPesertaMode] = useState('login'); // 'login' | 'aktivasi'
  const [pesertaSubTab, setPesertaSubTab] = useState('kartu'); // 'kartu' | 'edit'
  const [siswaLoginForm, setSiswaLoginForm] = useState({ identifier: '', password: '' });
  const [aktivasiForm, setAktivasiForm] = useState({ email: '', kodeAktivasi: '' });
  const [siswaEditForm, setSiswaEditForm] = useState({ namaLengkap: '', jurusan: 'RPL' });
  const [siswaEditFoto, setSiswaEditFoto] = useState(null);
  const [pesertaMsg, setPesertaMsg] = useState({ type: '', text: '' });
  const [pesertaLoading, setPesertaLoading] = useState(false);

  // State Session & RBAC Admin
  const [adminToken, setAdminToken] = useState(sessionStorage.getItem('adminToken') || '');
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [adminLogs, setAdminLogs] = useState('');
  const [adminMsg, setAdminMsg] = useState('');

  // State Fitur Tambahan Admin (Edit, Detail Foto, Search, Filter)
  const [editSiswaData, setEditSiswaData] = useState(null);
  const [detailSiswaData, setDetailSiswaData] = useState(null);
  const [searchAdmin, setSearchAdmin] = useState('');
  const [filterJurusan, setFilterJurusan] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const buatCaptchaBaru = () => {
    setAngka1(Math.floor(Math.random() * 9) + 1);
    setAngka2(Math.floor(Math.random() * 9) + 1);
  };

  const toggleFaq = (index) => {
    setOpenFaqIndex((prev) => (prev === index ? null : index));
  };

  const fetchPendaftar = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/pendaftar');
      const data = await response.json();
      setListPendaftar(data);
    } catch (err) {
      console.error('Gagal mengambil data:', err);
    }
  };

  const fetchProfilSiswa = async (token = siswaToken) => {
    if (!token) return;
    try {
      const res = await fetch('http://localhost:3000/api/siswa/me', {
        headers: { 'x-siswa-token': token }
      });
      const data = await res.json();
      if (res.ok) {
        setProfilSiswa(data.profil);
        setSiswaEditForm({
          namaLengkap: data.profil.namaLengkap,
          jurusan: data.profil.jurusan
        });
      } else {
        sessionStorage.removeItem('siswaToken');
        setSiswaToken('');
        setProfilSiswa(null);
      }
    } catch (err) {
      console.error('Gagal memuat profil peserta:', err);
    }
  };

  useEffect(() => {
    fetchPendaftar();
    buatCaptchaBaru();
    if (siswaToken) {
      fetchProfilSiswa(siswaToken);
    }
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload = new FormData();
      payload.append('namaLengkap', formData.namaLengkap);
      payload.append('email', formData.email);
      payload.append('jurusan', formData.jurusan);
      payload.append('password', formData.password);
      payload.append('captchaJawaban', formData.captchaJawaban);
      payload.append('captchaKunci', angka1 + angka2);
      if (fileFoto) {
        payload.append('foto', fileFoto);
      }

      const response = await fetch('http://localhost:3000/api/register', {
        method: 'POST',
        headers: {
          'x-csrf-token': 'SPMB-SECURE-2027'
        },
        body: payload,
      });

      const data = await response.json();

      if (response.ok) {
        setPendaftarTerakhir(data.dataPendaftar);
        setAktivasiForm({
          email: data.dataPendaftar.email,
          kodeAktivasi: data.dataPendaftar.kodeAktivasi || ''
        });
        fetchPendaftar();
        setFormData({ namaLengkap: '', email: '', jurusan: 'RPL', password: '', captchaJawaban: '' });
        setFileFoto(null);
        setShowPassword(false);
        buatCaptchaBaru();
        setActiveTab('kartu');
      } else {
        setError(data.error || 'Registrasi gagal.');
        buatCaptchaBaru();
      }
    } catch (err) {
      setError('Koneksi terputus: Tidak dapat terhubung ke server Backend.');
    } finally {
      setLoading(false);
    }
  };

  // Fungsi Portal Peserta: Aktivasi Akun
  const handleAktivasiAkun = async (e) => {
    e.preventDefault();
    setPesertaMsg({ type: '', text: '' });
    setPesertaLoading(true);
    try {
      const res = await fetch('http://localhost:3000/api/siswa/aktivasi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': 'SPMB-SECURE-2027'
        },
        body: JSON.stringify(aktivasiForm)
      });
      const data = await res.json();
      if (res.ok) {
        setPesertaMsg({ type: 'success', text: data.message });
        setSiswaLoginForm({ ...siswaLoginForm, identifier: aktivasiForm.email });
        setPesertaMode('login');
        fetchPendaftar();
      } else {
        setPesertaMsg({ type: 'error', text: data.error });
      }
    } catch (err) {
      setPesertaMsg({ type: 'error', text: 'Gagal terhubung ke server.' });
    } finally {
      setPesertaLoading(false);
    }
  };

  // Fungsi Portal Peserta: Login
  const handleSiswaLogin = async (e) => {
    e.preventDefault();
    setPesertaMsg({ type: '', text: '' });
    setPesertaLoading(true);
    try {
      const res = await fetch('http://localhost:3000/api/siswa/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': 'SPMB-SECURE-2027'
        },
        body: JSON.stringify(siswaLoginForm)
      });
      const data = await res.json();
      if (res.ok) {
        sessionStorage.setItem('siswaToken', data.siswaToken);
        setSiswaToken(data.siswaToken);
        setProfilSiswa(data.profil);
        setSiswaEditForm({
          namaLengkap: data.profil.namaLengkap,
          jurusan: data.profil.jurusan
        });
        setSiswaLoginForm({ identifier: '', password: '' });
        setPesertaMsg({ type: '', text: '' });
      } else {
        setPesertaMsg({ type: 'error', text: data.error });
        if (data.needActivation && data.email) {
          setAktivasiForm((prev) => ({ ...prev, email: data.email }));
          setPesertaMode('aktivasi');
        }
      }
    } catch (err) {
      setPesertaMsg({ type: 'error', text: 'Gagal terhubung ke server.' });
    } finally {
      setPesertaLoading(false);
    }
  };

  // Fungsi Portal Peserta: Update Biodata & Foto
  const handleSiswaUpdate = async (e) => {
    e.preventDefault();
    setPesertaMsg({ type: '', text: '' });
    setPesertaLoading(true);
    try {
      const payload = new FormData();
      payload.append('namaLengkap', siswaEditForm.namaLengkap);
      payload.append('jurusan', siswaEditForm.jurusan);
      if (siswaEditFoto) {
        payload.append('foto', siswaEditFoto);
      }

      const res = await fetch('http://localhost:3000/api/siswa/update', {
        method: 'PUT',
        headers: {
          'x-csrf-token': 'SPMB-SECURE-2027',
          'x-siswa-token': siswaToken
        },
        body: payload
      });
      const data = await res.json();
      if (res.ok) {
        setProfilSiswa(data.profil);
        setSiswaEditFoto(null);
        setPesertaMsg({ type: 'success', text: data.message });
        fetchPendaftar();
      } else {
        setPesertaMsg({ type: 'error', text: data.error });
      }
    } catch (err) {
      setPesertaMsg({ type: 'error', text: 'Gagal memperbarui data.' });
    } finally {
      setPesertaLoading(false);
    }
  };

  const handleSiswaLogout = () => {
    sessionStorage.removeItem('siswaToken');
    setSiswaToken('');
    setProfilSiswa(null);
    setPesertaMsg({ type: '', text: '' });
  };

  // Fungsi Login Admin (Session & RBAC)
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAdminMsg('');
    try {
      const res = await fetch('http://localhost:3000/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': 'SPMB-SECURE-2027'
        },
        body: JSON.stringify(loginData)
      });
      const data = await res.json();
      if (res.ok) {
        sessionStorage.setItem('adminToken', data.sessionToken);
        setAdminToken(data.sessionToken);
        setLoginData({ username: '', password: '' });
        setAdminMsg('');
        fetchLogs(data.sessionToken);
        fetchPendaftar();
      } else {
        setAdminMsg(data.error);
      }
    } catch (err) {
      setAdminMsg('Gagal terhubung ke server.');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('adminToken');
    setAdminToken('');
    setAdminLogs('');
    setAdminMsg('');
    setEditSiswaData(null);
    setDetailSiswaData(null);
  };

  const fetchLogs = async (token = adminToken) => {
    try {
      const res = await fetch('http://localhost:3000/api/admin/logs', {
        headers: { 'x-session-token': token }
      });
      const data = await res.json();
      if (res.ok) setAdminLogs(data.logs);
    } catch (err) {
      console.error(err);
    }
  };

  const handleBackup = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/admin/backup', {
        method: 'POST',
        headers: {
          'x-csrf-token': 'SPMB-SECURE-2027',
          'x-session-token': adminToken
        }
      });
      const data = await res.json();
      setAdminMsg(data.message || data.error);
      fetchLogs();
    } catch (err) {
      setAdminMsg('Gagal melakukan backup.');
    }
  };

  // Fungsi Admin: Update / Edit Status Siswa
  const handleUpdateSiswa = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`http://localhost:3000/api/admin/siswa/${String(editSiswaData.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': 'SPMB-SECURE-2027',
          'x-session-token': adminToken
        },
        body: JSON.stringify(editSiswaData)
      });
      const data = await res.json();
      if (res.ok) {
        setAdminMsg(data.message);
        setEditSiswaData(null);
        fetchPendaftar();
        fetchLogs();
      } else {
        setAdminMsg(data.error);
      }
    } catch (err) {
      setAdminMsg('Gagal mengupdate data siswa.');
    }
  };

  // Fungsi Admin: Aktivasi Manual Akun Siswa
  const handleAdminAktivasiManual = async (siswa) => {
    try {
      const res = await fetch(`http://localhost:3000/api/admin/siswa/${String(siswa.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': 'SPMB-SECURE-2027',
          'x-session-token': adminToken
        },
        body: JSON.stringify({ ...siswa, akunAktif: true })
      });
      const data = await res.json();
      if (res.ok) {
        setAdminMsg(`Akun ${siswa.namaLengkap} berhasil diaktifkan secara manual.`);
        setDetailSiswaData(data.dataSiswa);
        fetchPendaftar();
        fetchLogs();
      }
    } catch (err) {
      setAdminMsg('Gagal mengaktifkan akun siswa.');
    }
  };

  // Fungsi Admin: Hapus Siswa
  const handleDeleteSiswa = async (id) => {
    if (!window.confirm('Yakin ingin menghapus data siswa ini?')) return;
    try {
      const res = await fetch(`http://localhost:3000/api/admin/siswa/${String(id)}`, {
        method: 'DELETE',
        headers: {
          'x-csrf-token': 'SPMB-SECURE-2027',
          'x-session-token': adminToken
        }
      });
      const data = await res.json();
      if (res.ok) {
        setAdminMsg(data.message);
        if (detailSiswaData && String(detailSiswaData.id) === String(id)) {
          setDetailSiswaData(null);
        }
        fetchPendaftar();
        fetchLogs();
      } else {
        setAdminMsg(data.error);
      }
    } catch (err) {
      setAdminMsg('Gagal menghapus siswa.');
    }
  };

  // Fungsi Admin: Export Data Pendaftar ke CSV (Excel)
  const handleExportCsv = () => {
    if (listPendaftar.length === 0) {
      setAdminMsg('Belum ada data pendaftar untuk di-export.');
      return;
    }
    const headers = ['No. Pendaftaran', 'Nama Lengkap', 'Email', 'Jurusan', 'Status Akun', 'Status Seleksi'];
    const rows = listPendaftar.map((s) => [
      s.noPendaftaran,
      `"${String(s.namaLengkap || '').replace(/"/g, '""')}"`,
      s.email,
      s.jurusan,
      s.akunAktif === false ? 'Belum Aktivasi' : 'Aktif',
      s.status
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Rekap-Pendaftar-SPMB-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const scrollKe = (id) => {
    setActiveTab('form');
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const statusBadge = (status) => {
    if (status === 'Diterima') return 'badge-emerald-soft';
    if (status === 'Tidak Diterima') return 'badge-red-soft';
    return 'badge-gold-soft';
  };

  // Data Filter & Statistik Admin
  const totalPendaftar = listPendaftar.length;
  const totalAktif = listPendaftar.filter((s) => s.akunAktif !== false).length;
  const totalDiterima = listPendaftar.filter((s) => s.status === 'Diterima').length;
  const totalMenunggu = listPendaftar.filter((s) => s.status === 'Terdaftar').length;

  const filteredPendaftar = listPendaftar.filter((s) => {
    const q = searchAdmin.toLowerCase();
    const matchText =
      (s.namaLengkap && s.namaLengkap.toLowerCase().includes(q)) ||
      (s.noPendaftaran && s.noPendaftaran.toLowerCase().includes(q)) ||
      (s.email && s.email.toLowerCase().includes(q));
    const matchJurusan = filterJurusan === 'ALL' || s.jurusan === filterJurusan;
    const matchStatus = filterStatus === 'ALL' || s.status === filterStatus;
    return matchText && matchJurusan && matchStatus;
  });

  return (
    <div className="min-vh-100 d-flex flex-column" style={{ backgroundColor: 'var(--bg-page)' }}>

      {/* ================= NAVBAR ================= */}
      <nav className="navbar navbar-expand-lg sticky-top no-print" style={{ backgroundColor: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(10px)', borderBottom: '1px solid var(--line)' }}>
        <div className="container py-1">
          <a className="navbar-brand d-flex align-items-center gap-2" href="#beranda" onClick={(e) => { e.preventDefault(); setActiveTab('form'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            <span className="d-inline-flex align-items-center justify-content-center rounded-3" style={{ width: '40px', height: '40px', background: 'linear-gradient(135deg, var(--navy-700), var(--royal-500))' }}>
              <i className="bi bi-mortarboard-fill fs-5 text-warning"></i>
            </span>
            <span>
              <span className="fw-bold d-block lh-1" style={{ color: 'var(--navy-800)' }}>SPMB Online</span>
              <span className="d-block" style={{ fontSize: '0.7rem', color: 'var(--ink-mute)', letterSpacing: '0.06em' }}>TA 2027/2028</span>
            </span>
          </a>
          <button className="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#navMenu" aria-controls="navMenu" aria-expanded="false" aria-label="Buka menu navigasi">
            <i className="bi bi-list fs-3" style={{ color: 'var(--navy-800)' }}></i>
          </button>
          <div className="collapse navbar-collapse" id="navMenu">
            <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-1 fw-semibold" style={{ fontSize: '0.92rem' }}>
              <li className="nav-item">
                <a className="nav-link" style={{ color: 'var(--ink-soft)' }} href="#beranda" onClick={(e) => { e.preventDefault(); setActiveTab('form'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Beranda</a>
              </li>
              <li className="nav-item">
                <a className="nav-link" style={{ color: 'var(--ink-soft)' }} href="#alur" onClick={(e) => { e.preventDefault(); scrollKe('alur'); }}>Alur Pendaftaran</a>
              </li>
              <li className="nav-item">
                <a className="nav-link" style={{ color: 'var(--ink-soft)' }} href="#jadwal" onClick={(e) => { e.preventDefault(); scrollKe('jadwal'); }}>Jadwal</a>
              </li>
              <li className="nav-item">
                <a className="nav-link" style={{ color: 'var(--ink-soft)' }} href="#faq" onClick={(e) => { e.preventDefault(); scrollKe('faq'); }}>FAQ</a>
              </li>
              <li className="nav-item ms-lg-2 mt-2 mt-lg-0">
                <button
                  type="button"
                  className="btn btn-ghost-navy btn-sm px-3 py-2 rounded-pill"
                  onClick={() => {
                    setPesertaMsg({ type: '', text: '' });
                    setActiveTab('peserta');
                    if (siswaToken) fetchProfilSiswa();
                  }}
                >
                  <i className="bi bi-person-circle me-1"></i>
                  {profilSiswa ? profilSiswa.namaLengkap.split(' ')[0] : 'Portal Peserta'}
                </button>
              </li>
              <li className="nav-item ms-lg-1 mt-2 mt-lg-0">
                <a
                  className="btn btn-grad-gold btn-sm px-4 py-2 rounded-pill"
                  href="#formulir"
                  onClick={(e) => { e.preventDefault(); scrollKe('formulir'); }}
                >
                  Daftar Sekarang
                </a>
              </li>
            </ul>
          </div>
        </div>
      </nav>

      {/* ================= HALAMAN 1: LANDING + FORMULIR ================= */}
      {activeTab === 'form' && (
        <main className="flex-grow-1">

          {/* ---------- HERO ---------- */}
          <header id="beranda" className="hero-section">
            <div className="container position-relative py-5" style={{ zIndex: 1 }}>
              <div className="row align-items-center g-5 py-lg-4">
                <div className="col-lg-6">
                  <span className="hero-kicker">
                    <i className="bi bi-patch-check-fill"></i>
                    Gelombang 1 &middot; Dibuka sampai 30 April 2027
                  </span>
                  <h1 className="font-serif-academic fw-bold mt-4 mb-3" style={{ fontSize: 'clamp(2rem, 4.5vw, 3.1rem)' }}>
                    Seleksi Penerimaan<br />Murid Baru <span style={{ color: 'var(--gold-400)' }}>2027</span>
                  </h1>
                  <p className="mb-4" style={{ color: '#c7d2e4', fontSize: '1.05rem', maxWidth: '34rem' }}>
                    Portal pendaftaran resmi. Lengkapi formulir online, aktivasi akun peserta, dan pantau
                    status kelulusan maupun cetak kartu ujian kapan saja melalui dashboard pribadi Anda.
                  </p>
                  <div className="d-flex flex-wrap gap-3 align-items-center">
                    <a
                      className="btn btn-grad-gold btn-lg px-4 rounded-pill fw-bold"
                      href="#formulir"
                      onClick={(e) => { e.preventDefault(); scrollKe('formulir'); }}
                    >
                      Daftar Sekarang <i className="bi bi-arrow-right ms-1"></i>
                    </a>
                    <button
                      type="button"
                      className="btn btn-lg px-4 rounded-pill text-white"
                      style={{ border: '1.5px solid rgba(255,255,255,0.4)' }}
                      onClick={() => {
                        setPesertaMsg({ type: '', text: '' });
                        setActiveTab('peserta');
                      }}
                    >
                      <i className="bi bi-person-check me-2"></i>Login Akun
                    </button>
                  </div>
                  <div className="d-flex flex-wrap gap-4 mt-4 pt-2" style={{ color: '#c7d2e4', fontSize: '0.88rem' }}>
                    <span><i className="bi bi-shield-check me-1" style={{ color: 'var(--gold-400)' }}></i>Data terenkripsi (Bcrypt)</span>
                    <span><i className="bi bi-clock-history me-1" style={{ color: 'var(--gold-400)' }}></i>Daftar 24 jam nonstop</span>
                    <span><i className="bi bi-people-fill me-1" style={{ color: 'var(--gold-400)' }}></i>{listPendaftar.length} pendaftar terdaftar</span>
                  </div>
                </div>
                <div className="col-lg-6 d-none d-lg-block">
                  <div className="position-relative">
                    <img
                      src={heroImage}
                      alt="Logo SMK Bisa-Hebat"
                      className="img-fluid rounded-4 shadow-lg"
                      style={{ maxHeight: '420px', width: '100%', objectFit: 'cover', border: '4px solid rgba(255,255,255,0.15)' }}
                    />
                    <div className="position-absolute card-surface rounded-4 p-3 d-flex align-items-center gap-3 shadow" style={{ bottom: '-20px', left: '-24px', maxWidth: '260px' }}>
                      <span className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0" style={{ width: '46px', height: '46px', background: 'var(--emerald-100)' }}>
                        <i className="bi bi-card-checklist fs-5" style={{ color: 'var(--emerald-600)' }}></i>
                      </span>
                      <span>
                        <span className="fw-bold d-block lh-1" style={{ color: 'var(--navy-800)' }}>Portal Akun Siswa</span>
                        <span className="small" style={{ color: 'var(--ink-mute)' }}>Pantau seleksi &amp; edit berkas mandiri</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </header>

          {/* ---------- KARTU ALUR 1-2-3-4 ---------- */}
          <section id="alur" className="container section-pad">
            <div className="text-center mb-5">
              <span className="text-uppercase fw-bold" style={{ color: 'var(--gold-600)', fontSize: '0.8rem', letterSpacing: '0.12em' }}>Alur Pendaftaran</span>
              <h2 className="font-serif-academic fw-bold mt-2" style={{ color: 'var(--navy-800)' }}>4 Langkah Mudah Mendaftar</h2>
              <div className="divider-gold mx-auto mt-3"></div>
            </div>
            <div className="row g-4">
              {[
                { n: 1, icon: 'bi-pencil-square', t: 'Isi Formulir & Foto', d: 'Lengkapi data diri, pilih jurusan, dan unggah pas foto format JPG/PNG maksimal 2MB.' },
                { n: 2, icon: 'bi-key-fill', t: 'Aktivasi Akun', d: 'Gunakan kode aktivasi 6 digit yang muncul setelah mendaftar untuk mengaktifkan akun.' },
                { n: 3, icon: 'bi-person-badge', t: 'Masuk Portal Peserta', d: 'Login menggunakan email dan password untuk mencetak kartu bukti atau memperbaiki biodata.' },
                { n: 4, icon: 'bi-megaphone', t: 'Pantau Pengumuman', d: 'Cek hasil verifikasi dan kelulusan secara langsung melalui dashboard akun pribadi.' },
              ].map((s) => (
                <div className="col-sm-6 col-lg-3" key={s.n}>
                  <div className="step-card">
                    <div className="d-flex align-items-center justify-content-between mb-3">
                      <span className="step-num">{s.n}</span>
                      <i className={`bi ${s.icon} fs-4`} style={{ color: 'var(--royal-400)' }}></i>
                    </div>
                    <h5 className="fw-bold mb-2" style={{ color: 'var(--navy-800)', fontSize: '1.05rem' }}>{s.t}</h5>
                    <p className="mb-0" style={{ color: 'var(--ink-soft)', fontSize: '0.9rem' }}>{s.d}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* ---------- JADWAL PENTING (TIMELINE) ---------- */}
          <section id="jadwal" style={{ backgroundColor: 'var(--royal-050)' }}>
            <div className="container section-pad">
              <div className="row g-5 align-items-center">
                <div className="col-lg-5">
                  <span className="text-uppercase fw-bold" style={{ color: 'var(--gold-600)', fontSize: '0.8rem', letterSpacing: '0.12em' }}>Jadwal Penting</span>
                  <h2 className="font-serif-academic fw-bold mt-2 mb-3" style={{ color: 'var(--navy-800)' }}>Catat Tanggal-Tanggal Berikut</h2>
                  <div className="divider-gold mb-3"></div>
                  <p style={{ color: 'var(--ink-soft)' }}>
                    Pastikan setiap tahap terlewati sebelum tenggat. Pendaftaran yang melewati batas waktu
                    akan otomatis dipindahkan ke gelombang berikutnya.
                  </p>
                  <div className="card-surface p-3 d-flex align-items-center gap-3 mt-4">
                    <i className="bi bi-exclamation-circle-fill fs-4" style={{ color: 'var(--gold-600)' }}></i>
                    <small style={{ color: 'var(--ink-soft)' }}>
                      Simpan nomor pendaftaran dan kode aktivasi Anda setelah mendaftar untuk mengakses Portal Peserta.
                    </small>
                  </div>
                </div>
                <div className="col-lg-7">
                  <div className="card-surface p-4 p-md-5">
                    {[
                      { t: 'Pembukaan Pendaftaran Online', d: '1 Februari 2027', icon: 'bi-calendar2-check' },
                      { t: 'Batas Akhir Unggah Berkas', d: '30 April 2027', icon: 'bi-cloud-arrow-up' },
                      { t: 'Tes Seleksi & Wawancara', d: '10 - 15 Mei 2027', icon: 'bi-journal-check' },
                      { t: 'Pengumuman Hasil Seleksi', d: '20 Mei 2027', icon: 'bi-megaphone' },
                      { t: 'Daftar Ulang Murid Baru', d: '21 - 31 Mei 2027', icon: 'bi-clipboard-check' },
                    ].map((j, i, arr) => (
                      <div className="timeline-item" key={j.t}>
                        <span className="timeline-dot"></span>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <i className={`bi ${j.icon}`} style={{ color: 'var(--royal-500)' }}></i>
                          <strong style={{ color: 'var(--navy-800)' }}>{j.t}</strong>
                        </div>
                        <span className="timeline-date mt-1">
                          <i className="bi bi-calendar3 me-1"></i>{j.d}
                        </span>
                        {i === arr.length - 1 && (
                          <span className="badge badge-emerald-soft badge-status ms-2">Tahap Akhir</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ---------- PENGUMUMAN / TABEL STATUS SELEKSI ---------- */}
          <section id="pengumuman" className="container section-pad">
            <div className="text-center mb-5">
              <span className="text-uppercase fw-bold" style={{ color: 'var(--gold-600)', fontSize: '0.8rem', letterSpacing: '0.12em' }}>Pengumuman</span>
              <h2 className="font-serif-academic fw-bold mt-2" style={{ color: 'var(--navy-800)' }}>Status Seleksi Calon Siswa</h2>
              <div className="divider-gold mx-auto mt-3"></div>
            </div>

            <div className="row justify-content-center">
              <div className="col-lg-10">
                {listPendaftar.length === 0 ? (
                  <div className="card-surface card-top-gold p-5 text-center">
                    <i className="bi bi-inbox fs-1 d-block mb-3" style={{ color: 'var(--royal-400)' }}></i>
                    <h5 className="fw-bold" style={{ color: 'var(--navy-800)' }}>Belum Ada Data Pendaftar</h5>
                    <p className="mb-0" style={{ color: 'var(--ink-mute)' }}>
                      Daftar pendaftar akan muncul di sini setelah server backend terhubung dan ada pendaftar baru.
                    </p>
                  </div>
                ) : (
                  <div className="card-surface card-top-gold p-3 p-md-4">
                    <div className="table-responsive">
                      <table className="table table-hover align-middle mb-0">
                        <thead>
                          <tr>
                            <th>Foto</th>
                            <th>No. Pendaftaran</th>
                            <th>Nama Lengkap</th>
                            <th>Jurusan</th>
                            <th>Status Seleksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {listPendaftar.map((siswa) => (
                            <tr key={siswa.id}>
                              <td>
                                {siswa.fotoUrl ? (
                                  <img
                                    src={siswa.fotoUrl}
                                    alt="Foto"
                                    style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '50%', border: '2px solid var(--royal-100)' }}
                                  />
                                ) : (
                                  <span className="badge badge-navy-soft badge-status">No Foto</span>
                                )}
                              </td>
                              <td className="fw-bold mono" style={{ color: 'var(--royal-500)' }}>{siswa.noPendaftaran}</td>
                              <td>{siswa.namaLengkap}</td>
                              <td><span className="badge badge-navy-soft badge-status">{siswa.jurusan}</span></td>
                              <td>
                                <span className={`badge badge-status ${statusBadge(siswa.status)}`}>
                                  {siswa.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* ---------- FAQ ---------- */}
          <section id="faq" style={{ backgroundColor: 'var(--royal-050)' }}>
            <div className="container section-pad">
              <div className="text-center mb-5">
                <span className="text-uppercase fw-bold" style={{ color: 'var(--gold-600)', fontSize: '0.8rem', letterSpacing: '0.12em' }}>Tanya Jawab</span>
                <h2 className="font-serif-academic fw-bold mt-2" style={{ color: 'var(--navy-800)' }}>Pertanyaan yang Sering Diajukan</h2>
                <div className="divider-gold mx-auto mt-3"></div>
              </div>
              <div className="row justify-content-center">
                <div className="col-lg-8">
                  <div className="d-flex flex-column gap-3" id="faqAccordion">
                    {DAFTAR_FAQ.map((f, i) => {
                      const isOpen = openFaqIndex === i;
                      return (
                        <div className="card-surface overflow-hidden" key={f.q}>
                          <button
                            type="button"
                            onClick={() => toggleFaq(i)}
                            aria-expanded={isOpen}
                            aria-controls={`faqAnswer${i}`}
                            className="w-100 text-start bg-transparent border-0 p-3 p-md-4 d-flex align-items-center justify-content-between gap-3 fw-semibold"
                            style={{ color: 'var(--navy-800)', cursor: 'pointer' }}
                          >
                            <span>{f.q}</span>
                            <i
                              className={`bi ${isOpen ? 'bi-caret-up-fill' : 'bi-caret-down-fill'} flex-shrink-0`}
                              style={{ color: isOpen ? 'var(--gold-600)' : 'var(--royal-500)', fontSize: '1rem' }}
                              aria-hidden="true"
                            ></i>
                          </button>
                          {isOpen && (
                            <div
                              id={`faqAnswer${i}`}
                              className="px-3 px-md-4 pb-3 pb-md-4 pt-2"
                              style={{ color: 'var(--ink-soft)', borderTop: '1px solid var(--line)', fontSize: '0.94rem' }}
                            >
                              {f.a}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ---------- CTA + FORMULIR PENDAFTARAN ---------- */}
          <section id="formulir" className="container section-pad">
            <div className="row justify-content-center">
              <div className="col-lg-7">
                <div className="text-center mb-4">
                  <span className="text-uppercase fw-bold" style={{ color: 'var(--gold-600)', fontSize: '0.8rem', letterSpacing: '0.12em' }}>Formulir Pendaftaran</span>
                  <h2 className="font-serif-academic fw-bold mt-2" style={{ color: 'var(--navy-800)' }}>Formulir Calon Siswa Baru</h2>
                  <div className="divider-gold mx-auto mt-3"></div>
                </div>

                <div className="card-surface card-top-gold p-4 p-md-5">
                  {error && (
                    <div className="alert d-flex align-items-start gap-2 mb-4" style={{ background: '#fde2e2', color: '#b42323', border: 'none', borderRadius: '10px' }} role="alert">
                      <i className="bi bi-x-circle-fill mt-1"></i>
                      <div><strong>Pendaftaran Gagal:</strong> {error}</div>
                    </div>
                  )}

                  <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                      <label className="form-label">Nama Lengkap</label>
                      <div className="input-group">
                        <span className="input-group-text"><i className="bi bi-person"></i></span>
                        <input
                          type="text"
                          className="form-control"
                          name="namaLengkap"
                          value={formData.namaLengkap}
                          onChange={handleChange}
                          placeholder=""
                          required
                        />
                      </div>
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Email Aktif</label>
                      <div className="input-group">
                        <span className="input-group-text"><i className="bi bi-envelope"></i></span>
                        <input
                          type="email"
                          className="form-control"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          placeholder=""
                          required
                        />
                      </div>
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Pilihan Kompetensi Keahlian</label>
                      <select className="form-select" name="jurusan" value={formData.jurusan} onChange={handleChange}>
                        {OPSI_JURUSAN.map((j) => (
                          <option key={j.value} value={j.value}>{j.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Upload Pas Foto <span className="fw-normal" style={{ color: 'var(--ink-mute)' }}>(Maks 2MB, JPG/PNG)</span></label>
                      <input
                        type="file"
                        className="form-control"
                        accept="image/png, image/jpeg"
                        onChange={(e) => setFileFoto(e.target.files[0])}
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Password Akun Peserta</label>
                      <div className="input-group">
                        <span className="input-group-text"><i className="bi bi-lock"></i></span>
                        <input
                          type={showPassword ? "text" : "password"}
                          className="form-control"
                          name="password"
                          value={formData.password}
                          onChange={handleChange}
                          placeholder=""
                          required
                        />
                        <button
                          type="button"
                          className="btn btn-ghost-navy"
                          onClick={() => setShowPassword(!showPassword)}
                          tabIndex={-1}
                        >
                          <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                        </button>
                      </div>
                    </div>

                    <div className="mb-4 p-3 rounded-3" style={{ background: 'var(--royal-050)', border: '1px solid var(--royal-100)' }}>
                      <label className="form-label mb-1">
                        <i className="bi bi-shield-check me-1" style={{ color: 'var(--royal-500)' }}></i>
                        Verifikasi: Berapa hasil {angka1} + {angka2}?
                      </label>
                      <input
                        type="number"
                        className="form-control"
                        name="captchaJawaban"
                        value={formData.captchaJawaban}
                        onChange={handleChange}
                        placeholder=""
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      className="btn btn-grad-gold w-100 py-3 rounded-pill fw-bold"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2"></span>
                          Memproses &amp; Mengamankan Data...
                        </>
                      ) : (
                        <>Daftar &amp; Buat Akun <i className="bi bi-arrow-right ms-1"></i></>
                      )}
                    </button>
                  </form>

                  <div className="mt-4 pt-3 d-flex flex-wrap justify-content-center gap-2" style={{ borderTop: '1px solid var(--line)' }}>
                    <button
                      type="button"
                      className="btn btn-grad-navy btn-sm px-4 rounded-pill"
                      onClick={() => {
                        setPesertaMsg({ type: '', text: '' });
                        setActiveTab('peserta');
                      }}
                    >
                      <i className="bi bi-person-check me-1"></i> Sudah Daftar? Aktivasi / Login Peserta
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost-navy btn-sm px-4 rounded-pill"
                      onClick={() => {
                        setAdminMsg('');
                        setActiveTab('admin');
                        if (adminToken) fetchLogs();
                      }}
                    >
                      <i className="bi bi-shield-lock me-1"></i> Panel Admin
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* ================= HALAMAN 2: KARTU BUKTI & KODE AKTIVASI ================= */}
      {activeTab === 'kartu' && pendaftarTerakhir && (
        <main className="flex-grow-1 section-pad">
          <div className="container">
            <div className="row justify-content-center">
              <div className="col-lg-7 col-md-9">
                <div className="text-center mb-4 no-print">
                  <span className="badge badge-emerald-soft badge-status mb-3">
                    <i className="bi bi-check-circle me-1"></i>Pendaftaran Berhasil
                  </span>
                  <h2 className="font-serif-academic fw-bold" style={{ color: 'var(--navy-800)' }}>Simpan Kartu Bukti &amp; Kode Aktivasi</h2>
                  <p style={{ color: 'var(--ink-mute)' }}>Gunakan kode aktivasi di bawah ini untuk mengaktifkan akun peserta Anda.</p>
                </div>

                {/* KOTAK KODE AKTIVASI AKUN */}
                {pendaftarTerakhir.kodeAktivasi && (
                  <div className="card-surface p-4 mb-4 no-print" style={{ borderLeft: '5px solid var(--gold-500)', background: '#fffbeb' }}>
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                      <div>
                        <span className="text-uppercase fw-bold d-block" style={{ fontSize: '0.75rem', color: 'var(--gold-600)', letterSpacing: '0.08em' }}>
                          <i className="bi bi-key-fill me-1"></i>Kode Aktivasi Akun Peserta Anda
                        </span>
                        <span className="fs-3 fw-bold mono d-block mt-1" style={{ color: 'var(--navy-800)', letterSpacing: '0.18em' }}>
                          {pendaftarTerakhir.kodeAktivasi}
                        </span>
                        <small style={{ color: 'var(--ink-soft)' }}>Catat kode 6 digit ini untuk mengaktifkan akun dan masuk ke Portal Peserta.</small>
                      </div>
                      <button
                        type="button"
                        className="btn btn-grad-gold btn-sm px-4 py-2 rounded-pill fw-bold"
                        onClick={() => {
                          setAktivasiForm({
                            email: pendaftarTerakhir.email,
                            kodeAktivasi: pendaftarTerakhir.kodeAktivasi
                          });
                          setPesertaMode('aktivasi');
                          setPesertaMsg({ type: '', text: '' });
                          setActiveTab('peserta');
                        }}
                      >
                        Aktivasi Akun Sekarang <i className="bi bi-arrow-right ms-1"></i>
                      </button>
                    </div>
                  </div>
                )}

                <div className="ticket-card bg-white">
                  <div className="ticket-strip"></div>
                  <div className="p-4 p-md-5">
                    <div className="text-center pb-3 mb-4" style={{ borderBottom: '1px solid var(--line)' }}>
                      <span className={`badge badge-status mb-2 ${statusBadge(pendaftarTerakhir.status)}`}>
                        Status: {pendaftarTerakhir.status}
                      </span>
                      <h4 className="font-serif-academic fw-bold mb-0" style={{ color: 'var(--navy-800)' }}>KARTU BUKTI PENDAFTARAN SPMB</h4>
                      <small style={{ color: 'var(--ink-mute)' }}>Tahun Ajaran 2027/2028</small>
                    </div>

                    <div className="d-flex justify-content-between align-items-start mb-4">
                      <div>
                        <span className="d-block" style={{ fontSize: '0.8rem', color: 'var(--ink-mute)' }}>Nomor Pendaftaran:</span>
                        <strong className="fs-4 mono" style={{ color: 'var(--royal-500)' }}>{pendaftarTerakhir.noPendaftaran}</strong>
                      </div>
                      {pendaftarTerakhir.fotoUrl && (
                        <img
                          src={pendaftarTerakhir.fotoUrl}
                          alt="Pas Foto"
                          className="ticket-foto"
                        />
                      )}
                    </div>

                    <table className="table table-bordered mb-0">
                      <tbody>
                        <tr>
                          <th style={{ width: '35%', background: 'var(--royal-050)', color: 'var(--navy-800)' }}>Nama Lengkap</th>
                          <td>{pendaftarTerakhir.namaLengkap}</td>
                        </tr>
                        <tr>
                          <th style={{ background: 'var(--royal-050)', color: 'var(--navy-800)' }}>Email Aktif</th>
                          <td>{pendaftarTerakhir.email}</td>
                        </tr>
                        <tr>
                          <th style={{ background: 'var(--royal-050)', color: 'var(--navy-800)' }}>Pilihan Jurusan</th>
                          <td><span className="badge badge-navy-soft badge-status">{pendaftarTerakhir.jurusan}</span></td>
                        </tr>
                        <tr>
                          <th style={{ background: 'var(--royal-050)', color: 'var(--navy-800)' }}>Status Akun</th>
                          <td><span className="badge badge-gold-soft badge-status">Menunggu Aktivasi</span></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mt-4 no-print">
                  <button
                    className="btn btn-ghost-navy btn-sm px-3 rounded-pill"
                    onClick={() => setActiveTab('form')}
                  >
                    <i className="bi bi-arrow-left me-1"></i> Daftar Lagi
                  </button>

                  <div className="d-flex gap-2">
                    <button
                      className="btn btn-grad-navy btn-sm px-3 rounded-pill"
                      onClick={() => setActiveTab('daftar')}
                    >
                      Daftar Siswa
                    </button>
                    <button
                      className="btn btn-grad-gold btn-sm px-4 rounded-pill fw-bold"
                      onClick={() => window.print()}
                    >
                      <i className="bi bi-printer me-1"></i> Cetak Kartu
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ================= HALAMAN 3: TABEL DAFTAR SISWA ================= */}
      {activeTab === 'daftar' && (
        <main className="flex-grow-1 section-pad">
          <div className="container">
            <div className="row justify-content-center">
              <div className="col-lg-10">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                  <div>
                    <h4 className="font-serif-academic fw-bold mb-1" style={{ color: 'var(--navy-800)' }}>Data Seluruh Calon Siswa Terdaftar</h4>
                    <p className="mb-0" style={{ color: 'var(--ink-mute)' }}>Total {listPendaftar.length} pendaftar pada gelombang ini.</p>
                  </div>
                  <button
                    className="btn btn-grad-navy btn-sm px-3 rounded-pill"
                    onClick={() => setActiveTab('form')}
                  >
                    <i className="bi bi-arrow-left me-1"></i> Kembali ke Formulir
                  </button>
                </div>

                {listPendaftar.length === 0 ? (
                  <div className="card-surface card-top-gold p-5 text-center">
                    <i className="bi bi-inbox fs-1 d-block mb-3" style={{ color: 'var(--royal-400)' }}></i>
                    <h5 className="fw-bold" style={{ color: 'var(--navy-800)' }}>Belum Ada Data Pendaftar</h5>
                    <p className="mb-0" style={{ color: 'var(--ink-mute)' }}>
                      Data akan muncul di sini setelah server backend terhubung dan ada pendaftar baru.
                    </p>
                  </div>
                ) : (
                  <div className="card-surface card-top-gold p-3 p-md-4">
                    <div className="table-responsive">
                      <table className="table table-hover align-middle mb-0">
                        <thead>
                          <tr>
                            <th>Foto</th>
                            <th>No. Pendaftaran</th>
                            <th>Nama Lengkap</th>
                            <th>Jurusan</th>
                            <th>Status Seleksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {listPendaftar.map((siswa) => (
                            <tr key={siswa.id}>
                              <td>
                                {siswa.fotoUrl ? (
                                  <img
                                    src={siswa.fotoUrl}
                                    alt="Foto"
                                    style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '50%', border: '2px solid var(--royal-100)' }}
                                  />
                                ) : (
                                  <span className="badge badge-navy-soft badge-status">No Foto</span>
                                )}
                              </td>
                              <td className="fw-bold mono" style={{ color: 'var(--royal-500)' }}>{siswa.noPendaftaran}</td>
                              <td>{siswa.namaLengkap}</td>
                              <td><span className="badge badge-navy-soft badge-status">{siswa.jurusan}</span></td>
                              <td>
                                <span className={`badge badge-status ${statusBadge(siswa.status)}`}>
                                  {siswa.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ================= HALAMAN 5 : PORTAL AKUN PESERTA ================= */}
      {activeTab === 'peserta' && (
        <main className="flex-grow-1 section-pad">
          <div className="container">
            <div className="row justify-content-center">
              <div className="col-lg-9">

                {!siswaToken || !profilSiswa ? (
                  /* ---------- FORM LOGIN / AKTIVASI AKUN PESERTA ---------- */
                  <div className="card-surface card-top-gold p-4 p-md-5 mx-auto" style={{ maxWidth: '490px' }}>
                    <div className="text-center mb-4">
                      <span className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3" style={{ width: '56px', height: '56px', background: 'var(--royal-050)' }}>
                        <i className={`bi ${pesertaMode === 'login' ? 'bi-person-check' : 'bi-key-fill'} fs-4`} style={{ color: 'var(--navy-700)' }}></i>
                      </span>
                      <h4 className="font-serif-academic fw-bold mb-1" style={{ color: 'var(--navy-800)' }}>
                        {pesertaMode === 'login' ? 'Login Portal Peserta' : 'Aktivasi Akun Peserta'}
                      </h4>
                      <p className="mb-0" style={{ color: 'var(--ink-mute)', fontSize: '0.9rem' }}>
                        {pesertaMode === 'login'
                          ? 'Masuk untuk memantau status kelulusan & kartu ujian Anda.'
                          : 'Masukkan email terdaftar dan kode aktivasi 6 digit.'}
                      </p>
                    </div>

                    {/* Tombol Switch Login / Aktivasi */}
                    <div className="d-flex gap-2 p-1 rounded-pill mb-4" style={{ background: 'var(--royal-050)' }}>
                      <button
                        type="button"
                        className={`btn btn-sm flex-fill rounded-pill fw-semibold ${pesertaMode === 'login' ? 'btn-grad-navy' : 'btn-ghost-navy border-0'}`}
                        onClick={() => { setPesertaMode('login'); setPesertaMsg({ type: '', text: '' }); }}
                      >
                        Masuk Akun
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm flex-fill rounded-pill fw-semibold ${pesertaMode === 'aktivasi' ? 'btn-grad-gold' : 'btn-ghost-navy border-0'}`}
                        onClick={() => { setPesertaMode('aktivasi'); setPesertaMsg({ type: '', text: '' }); }}
                      >
                        Aktivasi Akun
                      </button>
                    </div>

                    {pesertaMsg.text && (
                      <div
                        className="alert d-flex align-items-start gap-2 py-2 small mb-3"
                        style={{
                          background: pesertaMsg.type === 'success' ? 'var(--emerald-100)' : '#fde2e2',
                          color: pesertaMsg.type === 'success' ? 'var(--emerald-600)' : '#b42323',
                          border: 'none',
                          borderRadius: '10px'
                        }}
                      >
                        <i className={`bi ${pesertaMsg.type === 'success' ? 'bi-check-circle-fill' : 'bi-x-circle-fill'} mt-1`}></i>
                        <div>{pesertaMsg.text}</div>
                      </div>
                    )}

                    {pesertaMode === 'login' ? (
                      <form onSubmit={handleSiswaLogin}>
                        <div className="mb-3">
                          <label className="form-label">Email atau Nomor Pendaftaran</label>
                          <div className="input-group">
                            <span className="input-group-text"><i className="bi bi-envelope"></i></span>
                            <input
                              type="text"
                              className="form-control"
                              placeholder=""
                              value={siswaLoginForm.identifier}
                              onChange={(e) => setSiswaLoginForm({ ...siswaLoginForm, identifier: e.target.value })}
                              required
                            />
                          </div>
                        </div>

                        <div className="mb-4">
                          <label className="form-label">Password Akun</label>
                          <div className="input-group">
                            <span className="input-group-text"><i className="bi bi-lock"></i></span>
                            <input
                              type={showSiswaPassword ? 'text' : 'password'}
                              className="form-control"
                              placeholder=""
                              value={siswaLoginForm.password}
                              onChange={(e) => setSiswaLoginForm({ ...siswaLoginForm, password: e.target.value })}
                              required
                            />
                            <button
                              type="button"
                              className="btn btn-ghost-navy"
                              onClick={() => setShowSiswaPassword(!showSiswaPassword)}
                              tabIndex={-1}
                            >
                              <i className={`bi ${showSiswaPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                            </button>
                          </div>
                        </div>

                        <button type="submit" className="btn btn-grad-navy w-100 py-2 rounded-pill fw-semibold" disabled={pesertaLoading}>
                          {pesertaLoading ? 'Memeriksa Akun...' : 'Masuk ke Dashboard Peserta'}
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleAktivasiAkun}>
                        <div className="mb-3">
                          <label className="form-label">Email Terdaftar</label>
                          <div className="input-group">
                            <span className="input-group-text"><i className="bi bi-envelope"></i></span>
                            <input
                              type="email"
                              className="form-control"
                              placeholder=""
                              value={aktivasiForm.email}
                              onChange={(e) => setAktivasiForm({ ...aktivasiForm, email: e.target.value })}
                              required
                            />
                          </div>
                        </div>

                        <div className="mb-4">
                          <label className="form-label">Kode Aktivasi (6 Digit)</label>
                          <div className="input-group">
                            <span className="input-group-text"><i className="bi bi-key"></i></span>
                            <input
                              type="text"
                              maxLength={6}
                              className="form-control mono fw-bold"
                              placeholder=""
                              value={aktivasiForm.kodeAktivasi}
                              onChange={(e) => setAktivasiForm({ ...aktivasiForm, kodeAktivasi: e.target.value })}
                              required
                            />
                          </div>
                        </div>

                        <button type="submit" className="btn btn-grad-gold w-100 py-2 rounded-pill fw-bold" disabled={pesertaLoading}>
                          {pesertaLoading ? 'Mengaktifkan...' : 'Aktivasi Akun Sekarang'}
                        </button>
                      </form>
                    )}

                    <div className="text-center mt-4 pt-3" style={{ borderTop: '1px solid var(--line)' }}>
                      <button
                        type="button"
                        className="btn btn-ghost-navy btn-sm px-4 rounded-pill"
                        onClick={() => setActiveTab('form')}
                      >
                        <i className="bi bi-arrow-left me-1"></i> Kembali ke Beranda
                      </button>
                    </div>
                  </div>
                ) : (
                  /* ---------- DASHBOARD PRIBADI PESERTA ---------- */
                  <div>
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4 no-print">
                      <div>
                        <span className="badge badge-emerald-soft badge-status mb-1">
                          <i className="bi bi-patch-check-fill me-1"></i>Akun Teraktivasi
                        </span>
                        <h4 className="font-serif-academic fw-bold mb-0" style={{ color: 'var(--navy-800)' }}>
                          Halo, {profilSiswa.namaLengkap}
                        </h4>
                        <small style={{ color: 'var(--ink-mute)' }}>Nomor Peserta: <strong className="mono">{profilSiswa.noPendaftaran}</strong></small>
                      </div>
                      <div className="d-flex gap-2">
                        <button className="btn btn-ghost-navy btn-sm px-3 rounded-pill" onClick={() => fetchProfilSiswa()}>
                          <i className="bi bi-arrow-clockwise me-1"></i> Cek Pembaruan
                        </button>
                        <button
                          className="btn btn-sm px-3 rounded-pill"
                          style={{ background: '#fde2e2', color: '#b42323', border: 'none', fontWeight: 600 }}
                          onClick={handleSiswaLogout}
                        >
                          <i className="bi bi-box-arrow-left me-1"></i> Keluar
                        </button>
                      </div>
                    </div>

                    {/* BANNER PENGUMUMAN STATUS KELULUSAN PESERTA */}
                    <div
                      className="card-surface p-4 mb-4 no-print"
                      style={{
                        borderLeft: `5px solid ${
                          profilSiswa.status === 'Diterima'
                            ? 'var(--emerald-600)'
                            : profilSiswa.status === 'Tidak Diterima'
                            ? '#b42323'
                            : 'var(--gold-500)'
                        }`
                      }}
                    >
                      <div className="d-flex align-items-start gap-3">
                        <span
                          className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                          style={{
                            width: '46px',
                            height: '46px',
                            background:
                              profilSiswa.status === 'Diterima'
                                ? 'var(--emerald-100)'
                                : profilSiswa.status === 'Tidak Diterima'
                                ? '#fde2e2'
                                : '#fef3c7'
                          }}
                        >
                          <i
                            className={`bi fs-4 ${
                              profilSiswa.status === 'Diterima'
                                ? 'bi-trophy-fill text-success'
                                : profilSiswa.status === 'Tidak Diterima'
                                ? 'bi-x-circle-fill text-danger'
                                : 'bi-hourglass-split text-warning'
                            }`}
                          ></i>
                        </span>
                        <div>
                          <h6 className="fw-bold mb-1" style={{ color: 'var(--navy-800)' }}>
                            Status Seleksi Saat Ini:{' '}
                            <span className={`badge badge-status ms-1 ${statusBadge(profilSiswa.status)}`}>
                              {profilSiswa.status}
                            </span>
                          </h6>
                          <p className="mb-0 small" style={{ color: 'var(--ink-soft)' }}>
                            {profilSiswa.status === 'Diterima'
                              ? 'Selamat! Anda dinyatakan DITERIMA sebagai calon murid baru. Silakan cetak kartu bukti pendaftaran untuk keperluan daftar ulang.'
                              : profilSiswa.status === 'Tidak Diterima'
                              ? 'Mohon maaf, Anda belum lolos pada seleksi gelombang ini. Tetap semangat dan hubungi panitia jika memerlukan informasi lebih lanjut.'
                              : 'Berkas pendaftaran Anda telah diterima dan sedang dalam tahap verifikasi panitia. Pantau halaman ini secara berkala.'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* PROGRESS TRACKER 4 TAHAP */}
                    <div className="card-surface p-4 mb-4 no-print">
                      <h6 className="fw-bold mb-3" style={{ color: 'var(--navy-800)' }}>Progres Pendaftaran Anda</h6>
                      <div className="row g-2 text-center">
                        {[
                          { label: '1. Registrasi Online', done: true },
                          { label: '2. Aktivasi Akun', done: true },
                          { label: '3. Verifikasi Panitia', done: profilSiswa.status !== 'Terdaftar' },
                          { label: '4. Pengumuman Akhir', done: profilSiswa.status === 'Diterima' || profilSiswa.status === 'Tidak Diterima' }
                        ].map((step) => (
                          <div className="col-6 col-md-3" key={step.label}>
                            <div
                              className="p-2 rounded-3 small fw-semibold"
                              style={{
                                background: step.done ? 'var(--emerald-100)' : 'var(--royal-050)',
                                color: step.done ? 'var(--emerald-600)' : 'var(--ink-mute)'
                              }}
                            >
                              <i className={`bi ${step.done ? 'bi-check-circle-fill' : 'bi-clock'} me-1`}></i>
                              {step.label}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* SUB MENU DASHBOARD PESERTA */}
                    <div className="d-flex gap-2 mb-3 no-print">
                      <button
                        type="button"
                        className={`btn btn-sm px-4 rounded-pill ${pesertaSubTab === 'kartu' ? 'btn-grad-navy' : 'btn-ghost-navy'}`}
                        onClick={() => { setPesertaSubTab('kartu'); setPesertaMsg({ type: '', text: '' }); }}
                      >
                        <i className="bi bi-card-heading me-1"></i> Kartu Bukti &amp; Biodata
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm px-4 rounded-pill ${pesertaSubTab === 'edit' ? 'btn-grad-gold fw-bold' : 'btn-ghost-navy'}`}
                        onClick={() => { setPesertaSubTab('edit'); setPesertaMsg({ type: '', text: '' }); }}
                      >
                        <i className="bi bi-pencil-square me-1"></i> Edit Biodata / Foto
                      </button>
                    </div>

                    {pesertaMsg.text && (
                      <div
                        className="alert d-flex align-items-center gap-2 py-2 small mb-3 no-print"
                        style={{
                          background: pesertaMsg.type === 'success' ? 'var(--emerald-100)' : '#fde2e2',
                          color: pesertaMsg.type === 'success' ? 'var(--emerald-600)' : '#b42323',
                          border: 'none',
                          borderRadius: '10px'
                        }}
                      >
                        <i className="bi bi-info-circle-fill"></i>
                        <div>{pesertaMsg.text}</div>
                      </div>
                    )}

                    {pesertaSubTab === 'kartu' ? (
                      <div>
                        <div className="ticket-card bg-white">
                          <div className="ticket-strip"></div>
                          <div className="p-4 p-md-5">
                            <div className="text-center pb-3 mb-4" style={{ borderBottom: '1px solid var(--line)' }}>
                              <span className={`badge badge-status mb-2 ${statusBadge(profilSiswa.status)}`}>
                                Status: {profilSiswa.status}
                              </span>
                              <h4 className="font-serif-academic fw-bold mb-0" style={{ color: 'var(--navy-800)' }}>KARTU PESERTA SPMB ONLINE</h4>
                              <small style={{ color: 'var(--ink-mute)' }}>Tahun Ajaran 2027/2028</small>
                            </div>

                            <div className="d-flex justify-content-between align-items-start mb-4">
                              <div>
                                <span className="d-block" style={{ fontSize: '0.8rem', color: 'var(--ink-mute)' }}>Nomor Pendaftaran:</span>
                                <strong className="fs-4 mono" style={{ color: 'var(--royal-500)' }}>{profilSiswa.noPendaftaran}</strong>
                              </div>
                              {profilSiswa.fotoUrl && (
                                <img src={profilSiswa.fotoUrl} alt="Pas Foto" className="ticket-foto" />
                              )}
                            </div>

                            <table className="table table-bordered mb-0">
                              <tbody>
                                <tr>
                                  <th style={{ width: '35%', background: 'var(--royal-050)', color: 'var(--navy-800)' }}>Nama Lengkap</th>
                                  <td>{profilSiswa.namaLengkap}</td>
                                </tr>
                                <tr>
                                  <th style={{ background: 'var(--royal-050)', color: 'var(--navy-800)' }}>Email Terdaftar</th>
                                  <td>{profilSiswa.email}</td>
                                </tr>
                                <tr>
                                  <th style={{ background: 'var(--royal-050)', color: 'var(--navy-800)' }}>Kompetensi Keahlian</th>
                                  <td><span className="badge badge-navy-soft badge-status">{profilSiswa.jurusan}</span></td>
                                </tr>
                                <tr>
                                  <th style={{ background: 'var(--royal-050)', color: 'var(--navy-800)' }}>Status Akun</th>
                                  <td><span className="badge badge-emerald-soft badge-status">Teraktivasi</span></td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>

                        <div className="text-end mt-3 no-print">
                          <button className="btn btn-grad-gold px-4 rounded-pill fw-bold" onClick={() => window.print()}>
                            <i className="bi bi-printer me-1"></i> Cetak Kartu Peserta
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="card-surface p-4 p-md-5">
                        <h6 className="fw-bold mb-3" style={{ color: 'var(--navy-800)' }}>Perbarui Biodata &amp; Pas Foto</h6>
                        {profilSiswa.status !== 'Terdaftar' ? (
                          <div className="alert mb-0" style={{ background: '#fef3c7', color: '#92400e', border: 'none' }}>
                            Biodata sudah dikunci karena hasil seleksi Anda sudah ditetapkan oleh panitia.
                          </div>
                        ) : (
                          <form onSubmit={handleSiswaUpdate}>
                            <div className="mb-3">
                              <label className="form-label">Nama Lengkap</label>
                              <input
                                type="text"
                                className="form-control"
                                value={siswaEditForm.namaLengkap}
                                onChange={(e) => setSiswaEditForm({ ...siswaEditForm, namaLengkap: e.target.value })}
                                required
                              />
                            </div>
                            <div className="mb-3">
                              <label className="form-label">Pilihan Kompetensi Keahlian</label>
                              <select
                                className="form-select"
                                value={siswaEditForm.jurusan}
                                onChange={(e) => setSiswaEditForm({ ...siswaEditForm, jurusan: e.target.value })}
                              >
                                {OPSI_JURUSAN.map((j) => (
                                  <option key={j.value} value={j.value}>{j.label}</option>
                                ))}
                              </select>
                            </div>
                            <div className="mb-4">
                              <label className="form-label">Ganti Pas Foto <span className="fw-normal" style={{ color: 'var(--ink-mute)' }}>(Opsional, JPG/PNG maks 2MB)</span></label>
                              <input
                                type="file"
                                className="form-control"
                                accept="image/png, image/jpeg"
                                onChange={(e) => setSiswaEditFoto(e.target.files[0])}
                              />
                            </div>
                            <button type="submit" className="btn btn-grad-navy px-4 rounded-pill fw-semibold" disabled={pesertaLoading}>
                              {pesertaLoading ? 'Menyimpan...' : 'Simpan Perubahan Biodata'}
                            </button>
                          </form>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ================= HALAMAN 4: PANEL ADMIN ================= */}
      {activeTab === 'admin' && (
        <main className="flex-grow-1 section-pad">
          <div className="container">
            <div className="row justify-content-center">
              <div className="col-lg-11">

                {!adminToken ? (
                  /* ---------- LOGIN ADMIN ---------- */
                  <div className="card-surface card-top-gold p-4 p-md-5 mx-auto" style={{ maxWidth: '460px' }}>
                    <div className="text-center mb-4">
                      <span className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3" style={{ width: '56px', height: '56px', background: 'var(--royal-050)' }}>
                        <i className="bi bi-shield-lock fs-4" style={{ color: 'var(--navy-700)' }}></i>
                      </span>
                      <h4 className="font-serif-academic fw-bold mb-1" style={{ color: 'var(--navy-800)' }}>Login Panel Admin</h4>
                      <p className="mb-0" style={{ color: 'var(--ink-mute)', fontSize: '0.9rem' }}>Area terbatas untuk pengelola SPMB.</p>
                    </div>

                    {adminMsg && !adminMsg.includes('berhasil') && (
                      <div className="alert d-flex align-items-center gap-2 py-2 small mb-3" style={{ background: '#fde2e2', color: '#b42323', border: 'none', borderRadius: '10px' }}>
                        <i className="bi bi-x-circle-fill"></i>{adminMsg}
                      </div>
                    )}

                    <form onSubmit={handleAdminLogin}>
                      <div className="mb-3">
                        <label className="form-label">Username Admin</label>
                        <div className="input-group">
                          <span className="input-group-text"><i className="bi bi-person-badge"></i></span>
                          <input type="text" className="form-control" value={loginData.username} onChange={(e) => setLoginData({ ...loginData, username: e.target.value })} required />
                        </div>
                      </div>

                      <div className="mb-4">
                        <label className="form-label">Password</label>
                        <div className="input-group">
                          <span className="input-group-text"><i className="bi bi-key"></i></span>
                          <input
                            type={showAdminPassword ? "text" : "password"}
                            className="form-control"
                            value={loginData.password}
                            onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                            required
                          />
                          <button
                            type="button"
                            className="btn btn-ghost-navy"
                            onClick={() => setShowAdminPassword(!showAdminPassword)}
                            tabIndex={-1}
                          >
                            <i className={`bi ${showAdminPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                          </button>
                        </div>
                      </div>

                      <button type="submit" className="btn btn-grad-navy w-100 py-2 rounded-pill fw-semibold">
                        Masuk sebagai Admin <i className="bi bi-box-arrow-in-right ms-1"></i>
                      </button>
                    </form>

                    <div className="text-center mt-4 pt-3" style={{ borderTop: '1px solid var(--line)' }}>
                      <button
                        type="button"
                        className="btn btn-ghost-navy btn-sm px-4 rounded-pill"
                        onClick={() => { setAdminMsg(''); setActiveTab('form'); }}
                      >
                        <i className="bi bi-arrow-left me-1"></i> Kembali ke Beranda
                      </button>
                    </div>
                  </div>
                ) : (
                  /* ---------- DASHBOARD ADMIN ---------- */
                  <div>
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                      <div>
                        <h4 className="font-serif-academic fw-bold mb-1" style={{ color: 'var(--navy-800)' }}>Dashboard Manajemen &amp; Keamanan Admin</h4>
                        <p className="mb-0" style={{ color: 'var(--ink-mute)', fontSize: '0.9rem' }}>Kelola data siswa, aktivasi akun, status seleksi, dan pantau log server.</p>
                      </div>
                      <div className="d-flex gap-2">
                        <button className="btn btn-ghost-navy btn-sm px-3 rounded-pill" onClick={() => { setAdminMsg(''); setActiveTab('form'); }}>
                          <i className="bi bi-arrow-left me-1"></i> Formulir
                        </button>
                        <button className="btn btn-sm px-3 rounded-pill" style={{ background: '#fde2e2', color: '#b42323', border: 'none', fontWeight: 600 }} onClick={() => { setAdminMsg(''); handleLogout(); }}>
                          <i className="bi bi-box-arrow-left me-1"></i> Logout Sesi
                        </button>
                      </div>
                    </div>

                    {adminMsg && (
                      <div className="alert d-flex align-items-center gap-2 py-2 small mb-4" style={{ background: 'var(--emerald-100)', color: 'var(--emerald-600)', border: 'none', borderRadius: '10px' }}>
                        <i className="bi bi-info-circle-fill"></i>{adminMsg}
                      </div>
                    )}

                    {/* 4 KARTU STATISTIK RINGKASAN (KPI) */}
                    <div className="row g-3 mb-4">
                      {[
                        { label: 'Total Pendaftar', val: totalPendaftar, icon: 'bi-people-fill', bg: 'var(--royal-050)', color: 'var(--royal-500)' },
                        { label: 'Akun Teraktivasi', val: totalAktif, icon: 'bi-person-check-fill', bg: 'var(--emerald-100)', color: 'var(--emerald-600)' },
                        { label: 'Menunggu Seleksi', val: totalMenunggu, icon: 'bi-hourglass-split', bg: '#fef3c7', color: '#b45309' },
                        { label: 'Siswa Diterima', val: totalDiterima, icon: 'bi-award-fill', bg: 'var(--emerald-100)', color: 'var(--emerald-600)' },
                      ].map((kpi) => (
                        <div className="col-6 col-md-3" key={kpi.label}>
                          <div className="card-surface p-3 d-flex align-items-center gap-3">
                            <span className="d-inline-flex align-items-center justify-content-center rounded-3 flex-shrink-0" style={{ width: '44px', height: '44px', background: kpi.bg }}>
                              <i className={`bi ${kpi.icon} fs-5`} style={{ color: kpi.color }}></i>
                            </span>
                            <div>
                              <span className="d-block small" style={{ color: 'var(--ink-mute)' }}>{kpi.label}</span>
                              <strong className="fs-4 lh-1" style={{ color: 'var(--navy-800)' }}>{kpi.val}</strong>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* MODAL / KARTU DETAIL & PAS FOTO SISWA */}
                    {detailSiswaData && (
                      <div className="card-surface p-4 mb-4" style={{ borderTop: '3px solid var(--royal-500)' }}>
                        <div className="d-flex justify-content-between align-items-start mb-3">
                          <h6 className="fw-bold mb-0" style={{ color: 'var(--navy-800)' }}>
                            <i className="bi bi-person-vcard me-2" style={{ color: 'var(--royal-500)' }}></i>
                            Detail Lengkap &amp; Pas Foto Pendaftar
                          </h6>
                          <button type="button" className="btn-close" aria-label="Tutup" onClick={() => setDetailSiswaData(null)}></button>
                        </div>
                        <div className="row g-4 align-items-center">
                          <div className="col-md-3 text-center">
                            {detailSiswaData.fotoUrl ? (
                              <img
                                src={detailSiswaData.fotoUrl}
                                alt="Pas Foto Siswa"
                                className="rounded-3 shadow-sm"
                                style={{ width: '140px', height: '175px', objectFit: 'cover', border: '2px solid var(--line)' }}
                              />
                            ) : (
                              <div className="p-4 rounded-3" style={{ background: 'var(--royal-050)', color: 'var(--ink-mute)' }}>
                                <i className="bi bi-person-bounding-box fs-1 d-block mb-1"></i>
                                <small>Tidak ada foto</small>
                              </div>
                            )}
                          </div>
                          <div className="col-md-9">
                            <table className="table table-sm table-bordered mb-3">
                              <tbody>
                                <tr>
                                  <th style={{ width: '32%', background: 'var(--royal-050)' }}>No. Pendaftaran</th>
                                  <td className="mono fw-bold">{detailSiswaData.noPendaftaran}</td>
                                </tr>
                                <tr>
                                  <th style={{ background: 'var(--royal-050)' }}>Nama Lengkap</th>
                                  <td>{detailSiswaData.namaLengkap}</td>
                                </tr>
                                <tr>
                                  <th style={{ background: 'var(--royal-050)' }}>Email</th>
                                  <td>{detailSiswaData.email}</td>
                                </tr>
                                <tr>
                                  <th style={{ background: 'var(--royal-050)' }}>Jurusan</th>
                                  <td>{detailSiswaData.jurusan}</td>
                                </tr>
                                <tr>
                                  <th style={{ background: 'var(--royal-050)' }}>Status Akun</th>
                                  <td>
                                    {detailSiswaData.akunAktif === false ? (
                                      <span className="badge badge-gold-soft badge-status">
                                        Belum Aktivasi {detailSiswaData.kodeAktivasi ? `(Kode: ${detailSiswaData.kodeAktivasi})` : ''}
                                      </span>
                                    ) : (
                                      <span className="badge badge-emerald-soft badge-status">Aktif</span>
                                    )}
                                  </td>
                                </tr>
                                <tr>
                                  <th style={{ background: 'var(--royal-050)' }}>Status Seleksi</th>
                                  <td><span className={`badge badge-status ${statusBadge(detailSiswaData.status)}`}>{detailSiswaData.status}</span></td>
                                </tr>
                              </tbody>
                            </table>
                            <div className="d-flex flex-wrap gap-2">
                              {detailSiswaData.akunAktif === false && (
                                <button
                                  type="button"
                                  className="btn btn-grad-gold btn-sm px-3 rounded-pill fw-bold"
                                  onClick={() => handleAdminAktivasiManual(detailSiswaData)}
                                >
                                  <i className="bi bi-check-circle me-1"></i> Aktivasi Manual Akun Ini
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-grad-navy btn-sm px-3 rounded-pill"
                                onClick={() => { setEditSiswaData(detailSiswaData); setDetailSiswaData(null); }}
                              >
                                <i className="bi bi-pencil-square me-1"></i> Edit Data / Status
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* FORM EDIT / KELOLA STATUS SISWA */}
                    {editSiswaData && (
                      <div className="card-surface p-4 mb-4" style={{ borderTop: '3px solid var(--gold-500)' }}>
                        <h6 className="fw-bold mb-3" style={{ color: 'var(--navy-800)' }}>
                          <i className="bi bi-pencil-square me-1" style={{ color: 'var(--gold-600)' }}></i>
                          Edit Data &amp; Status Seleksi Siswa
                        </h6>
                        <form onSubmit={handleUpdateSiswa}>
                          <div className="row g-3 mb-3">
                            <div className="col-md-3">
                              <label className="form-label">Nama Lengkap</label>
                              <input
                                type="text"
                                className="form-control"
                                value={editSiswaData.namaLengkap}
                                onChange={(e) => setEditSiswaData({ ...editSiswaData, namaLengkap: e.target.value })}
                                required
                              />
                            </div>
                            <div className="col-md-3">
                              <label className="form-label">Email</label>
                              <input
                                type="email"
                                className="form-control"
                                value={editSiswaData.email}
                                onChange={(e) => setEditSiswaData({ ...editSiswaData, email: e.target.value })}
                                required
                              />
                            </div>
                            <div className="col-md-3">
                              <label className="form-label">Jurusan</label>
                              <select
                                className="form-select"
                                value={editSiswaData.jurusan}
                                onChange={(e) => setEditSiswaData({ ...editSiswaData, jurusan: e.target.value })}
                              >
                                {OPSI_JURUSAN.map((j) => (
                                  <option key={j.value} value={j.value}>{j.value}</option>
                                ))}
                              </select>
                            </div>
                            <div className="col-md-3">
                              <label className="form-label">Status Seleksi</label>
                              <select
                                className="form-select"
                                value={editSiswaData.status}
                                onChange={(e) => setEditSiswaData({ ...editSiswaData, status: e.target.value })}
                              >
                                <option value="Terdaftar">Terdaftar</option>
                                <option value="Diterima">Diterima</option>
                                <option value="Tidak Diterima">Tidak Diterima</option>
                              </select>
                            </div>
                          </div>
                          <div className="d-flex gap-2 justify-content-end">
                            <button type="button" className="btn btn-ghost-navy btn-sm px-3 rounded-pill" onClick={() => setEditSiswaData(null)}>Batal</button>
                            <button type="submit" className="btn btn-grad-navy btn-sm px-4 rounded-pill">Simpan Perubahan</button>
                          </div>
                        </form>
                      </div>
                    )}

                    {/* TABEL MANAJEMEN SISWA + PENCARIAN, FILTER & EXPORT EXCEL */}
                    <div className="card-surface p-3 p-md-4 mb-4">
                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                        <h6 className="fw-bold mb-0" style={{ color: 'var(--navy-800)' }}>
                          <span className="step-num me-2" style={{ width: '28px', height: '28px', fontSize: '0.85rem', borderRadius: '8px' }}>1</span>
                          Manajemen Data &amp; Status Seleksi Siswa
                        </h6>
                        <button type="button" className="btn btn-grad-gold btn-sm px-3 rounded-pill fw-bold" onClick={handleExportCsv}>
                          <i className="bi bi-file-earmark-spreadsheet me-1"></i> Export Excel (.CSV)
                        </button>
                      </div>

                      {/* BAR PENCARIAN & FILTER */}
                      <div className="row g-2 mb-3">
                        <div className="col-md-6">
                          <div className="input-group input-group-sm">
                            <span className="input-group-text"><i className="bi bi-search"></i></span>
                            <input
                              type="text"
                              className="form-control"
                              placeholder=""
                              value={searchAdmin}
                              onChange={(e) => setSearchAdmin(e.target.value)}
                            />
                          </div>
                        </div>
                        <div className="col-6 col-md-3">
                          <select className="form-select form-select-sm" value={filterJurusan} onChange={(e) => setFilterJurusan(e.target.value)}>
                            <option value="ALL">Semua Jurusan</option>
                            {OPSI_JURUSAN.map((j) => (
                              <option key={j.value} value={j.value}>Jurusan {j.value}</option>
                            ))}
                          </select>
                        </div>
                        <div className="col-6 col-md-3">
                          <select className="form-select form-select-sm" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                            <option value="ALL">Semua Status</option>
                            <option value="Terdaftar">Terdaftar</option>
                            <option value="Diterima">Diterima</option>
                            <option value="Tidak Diterima">Tidak Diterima</option>
                          </select>
                        </div>
                      </div>

                      <div className="table-responsive rounded-3" style={{ maxHeight: '320px', overflowY: 'auto' }}>
                        <table className="table table-sm table-hover align-middle mb-0">
                          <thead>
                            <tr>
                              <th>No. Daftar</th>
                              <th>Nama</th>
                              <th>Jurusan</th>
                              <th>Akun</th>
                              <th>Status Seleksi</th>
                              <th className="text-center">Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredPendaftar.length === 0 ? (
                              <tr>
                                <td colSpan="6" className="text-center py-4" style={{ color: 'var(--ink-mute)' }}>
                                  Tidak ada data pendaftar yang cocok dengan pencarian/filter.
                                </td>
                              </tr>
                            ) : (
                              filteredPendaftar.map((siswa) => (
                                <tr key={siswa.id}>
                                  <td className="fw-bold mono" style={{ color: 'var(--royal-500)' }}>{siswa.noPendaftaran}</td>
                                  <td>{siswa.namaLengkap}</td>
                                  <td><span className="badge badge-navy-soft badge-status">{siswa.jurusan}</span></td>
                                  <td>
                                    {siswa.akunAktif === false ? (
                                      <span className="badge badge-gold-soft badge-status">Belum Aktif</span>
                                    ) : (
                                      <span className="badge badge-emerald-soft badge-status">Aktif</span>
                                    )}
                                  </td>
                                  <td>
                                    <span className={`badge badge-status ${statusBadge(siswa.status)}`}>
                                      {siswa.status}
                                    </span>
                                  </td>
                                  <td className="text-center text-nowrap">
                                    <button
                                      className="btn btn-ghost-navy btn-sm py-0 px-2 me-1 rounded-pill"
                                      title="Lihat Detail & Pas Foto"
                                      onClick={() => setDetailSiswaData(siswa)}
                                    >
                                      Detail
                                    </button>
                                    <button
                                      className="btn btn-ghost-navy btn-sm py-0 px-2 me-1 rounded-pill"
                                      onClick={() => setEditSiswaData(siswa)}
                                    >
                                      Edit
                                    </button>
                                    <button
                                      className="btn btn-sm py-0 px-2 rounded-pill"
                                      style={{ background: '#fde2e2', color: '#b42323', border: 'none' }}
                                      onClick={() => handleDeleteSiswa(siswa.id)}
                                    >
                                      Hapus
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="row g-4">
                      <div className="col-md-5">
                        <div className="card-surface p-4 h-100">
                          <h6 className="fw-bold mb-3" style={{ color: 'var(--navy-800)' }}>
                            <span className="step-num me-2" style={{ width: '28px', height: '28px', fontSize: '0.85rem', borderRadius: '8px' }}>2</span>
                            Backup Database
                          </h6>
                          <p className="small" style={{ color: 'var(--ink-soft)' }}>
                            Buat salinan seluruh data pendaftar untuk keperluan pengarsipan berkala.
                          </p>
                          <button className="btn btn-grad-gold btn-sm px-4 rounded-pill fw-bold" onClick={handleBackup}>
                            <i className="bi bi-database-down me-1"></i> Buat Backup Sekarang
                          </button>
                        </div>
                      </div>
                      <div className="col-md-7">
                        <div className="card-surface p-4 h-100">
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <h6 className="fw-bold mb-0" style={{ color: 'var(--navy-800)' }}>
                              <span className="step-num me-2" style={{ width: '28px', height: '28px', fontSize: '0.85rem', borderRadius: '8px' }}>3</span>
                              Log Aktivitas Server
                            </h6>
                            <button className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold" style={{ color: 'var(--royal-500)' }} onClick={() => fetchLogs()}>
                              <i className="bi bi-arrow-clockwise me-1"></i>Refresh Log
                            </button>
                          </div>
                          <pre className="log-box mb-0">
                            {adminLogs || 'Memuat log...'}
                          </pre>
                        </div>
                      </div>
                    </div>

                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ================= FOOTER ================= */}
      <footer className="no-print" style={{ background: 'var(--navy-900)', color: '#c7d2e4' }}>
        <div className="container py-5">
          <div className="row g-4">
            <div className="col-md-5">
              <div className="d-flex align-items-center gap-2 mb-3">
                <span className="d-inline-flex align-items-center justify-content-center rounded-3" style={{ width: '38px', height: '38px', background: 'rgba(201,162,39,0.15)' }}>
                  <i className="bi bi-mortarboard-fill text-warning"></i>
                </span>
                <span className="fw-bold text-white">SPMB Online 2027/2028</span>
              </div>
              <p className="small mb-0" style={{ maxWidth: '26rem' }}>
                Portal resmi Seleksi Penerimaan Murid Baru. Seluruh data pendaftar dikelola secara aman dan
                transparan oleh panitia sekolah.
              </p>
            </div>
            <div className="col-md-4">
              <h6 className="text-white fw-bold mb-3">Tautan Cepat</h6>
              <ul className="list-unstyled small mb-0">
                <li className="mb-2"><a href="#alur" onClick={(e) => { e.preventDefault(); scrollKe('alur'); }} className="text-decoration-none" style={{ color: '#c7d2e4' }}>Alur Pendaftaran</a></li>
                <li className="mb-2"><a href="#jadwal" onClick={(e) => { e.preventDefault(); scrollKe('jadwal'); }} className="text-decoration-none" style={{ color: '#c7d2e4' }}>Jadwal Penting</a></li>
                <li className="mb-2"><a href="#faq" onClick={(e) => { e.preventDefault(); scrollKe('faq'); }} className="text-decoration-none" style={{ color: '#c7d2e4' }}>Tanya Jawab</a></li>
                <li><a href="#formulir" onClick={(e) => { e.preventDefault(); scrollKe('formulir'); }} className="text-decoration-none" style={{ color: '#c7d2e4' }}>Formulir Pendaftaran</a></li>
              </ul>
            </div>
            <div className="col-md-3">
              <h6 className="text-white fw-bold mb-3">Kontak &amp; Media Sosial</h6>
              <ul className="list-unstyled small mb-0">
                <li className="mb-2"><i className="bi bi-envelope me-2" style={{ color: 'var(--gold-400)' }}></i>spmb@sekolah.sch.id</li>
                <li className="mb-2"><i className="bi bi-telephone me-2" style={{ color: 'var(--gold-400)' }}></i>(021) ***-****</li>
                <li className="mb-2"><i className="bi bi-instagram me-2" style={{ color: 'var(--gold-400)' }}></i>@spmb.smkbisahebat</li>
                <li className="mb-2"><i className="bi bi-tiktok me-2" style={{ color: 'var(--gold-400)' }}></i>@spmb.smkbisahebat</li>
                <li><i className="bi bi-clock me-2" style={{ color: 'var(--gold-400)' }}></i>Senin - Jumat, 08.00 - 15.00 WIB</li>
              </ul>
            </div>
          </div>
          <div className="text-center pt-4 mt-4 small" style={{ borderTop: '1px solid rgba(255,255,255,0.12)' }}>
            &copy; 2027 Panitia SPMB. Seluruh hak cipta dilindungi.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;