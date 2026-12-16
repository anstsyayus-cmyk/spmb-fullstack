import React, { useState, useEffect } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import heroImage from './assets/RPP_Produk_Kreatif_dan_Kewirausahaan_Kurikulum_2013_SMK.jpg';

function App() {
  const [activeTab, setActiveTab] = useState('form');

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

  // State CAPTCHA Acak
  const [angka1, setAngka1] = useState(3);
  const [angka2, setAngka2] = useState(4);

  // State Data & UI
  const [listPendaftar, setListPendaftar] = useState([]);
  const [pendaftarTerakhir, setPendaftarTerakhir] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // State Session & RBAC Admin
  const [adminToken, setAdminToken] = useState(sessionStorage.getItem('adminToken') || '');
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [adminLogs, setAdminLogs] = useState('');
  const [adminMsg, setAdminMsg] = useState('');

  // State Edit Data Siswa di Panel Admin
  const [editSiswaData, setEditSiswaData] = useState(null);

  const buatCaptchaBaru = () => {
    setAngka1(Math.floor(Math.random() * 9) + 1);
    setAngka2(Math.floor(Math.random() * 9) + 1);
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

  useEffect(() => {
    fetchPendaftar();
    buatCaptchaBaru();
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
          'x-csrf-token': 'SPMB-SECURE-2026'
        },
        body: payload,
      });

      const data = await response.json();

      if (response.ok) {
        setPendaftarTerakhir(data.dataPendaftar);
        setListPendaftar((prev) => [...prev, data.dataPendaftar]);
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

  // Fungsi Login Admin (Session & RBAC)
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAdminMsg('');
    try {
      const res = await fetch('http://localhost:3000/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': 'SPMB-SECURE-2026'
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
          'x-csrf-token': 'SPMB-SECURE-2026',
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
          'x-csrf-token': 'SPMB-SECURE-2026',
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

  // Fungsi Admin: Hapus Siswa
  const handleDeleteSiswa = async (id) => {
    if (!window.confirm('Yakin ingin menghapus data siswa ini?')) return;
    try {
      const res = await fetch(`http://localhost:3000/api/admin/siswa/${String(id)}`, {
        method: 'DELETE',
        headers: {
          'x-csrf-token': 'SPMB-SECURE-2026',
          'x-session-token': adminToken
        }
      });
      const data = await res.json();
      if (res.ok) {
        setAdminMsg(data.message);
        fetchPendaftar();
        fetchLogs();
      } else {
        setAdminMsg(data.error);
      }
    } catch (err) {
      setAdminMsg('Gagal menghapus siswa.');
    }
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

  return (
    <div className="min-vh-100 d-flex flex-column" style={{ backgroundColor: 'var(--bg-page)' }}>

      {/* ================= NAVBAR ================= */}
      <nav className="navbar navbar-expand-lg sticky-top no-print" style={{ backgroundColor: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(10px)', borderBottom: '1px solid var(--line)' }}>
        <div className="container py-1">
          <a className="navbar-brand d-flex align-items-center gap-2" href="#beranda" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            <span className="d-inline-flex align-items-center justify-content-center rounded-3" style={{ width: '40px', height: '40px', background: 'linear-gradient(135deg, var(--navy-700), var(--royal-500))' }}>
              <i className="bi bi-mortarboard-fill fs-5 text-warning"></i>
            </span>
            <span>
              <span className="fw-bold d-block lh-1" style={{ color: 'var(--navy-800)' }}>SPMB Online</span>
              <span className="d-block" style={{ fontSize: '0.7rem', color: 'var(--ink-mute)', letterSpacing: '0.06em' }}>TA 2026/2027</span>
            </span>
          </a>
          <button className="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#navMenu" aria-controls="navMenu" aria-expanded="false" aria-label="Buka menu navigasi">
            <i className="bi bi-list fs-3" style={{ color: 'var(--navy-800)' }}></i>
          </button>
          <div className="collapse navbar-collapse" id="navMenu">
            <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-1 fw-semibold" style={{ fontSize: '0.92rem' }}>
              <li className="nav-item">
                <a className="nav-link" style={{ color: 'var(--ink-soft)' }} href="#beranda" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Beranda</a>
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
                    Gelombang 1 &middot; Dibuka sampai 30 April 2026
                  </span>
                  <h1 className="font-serif-academic fw-bold mt-4 mb-3" style={{ fontSize: 'clamp(2rem, 4.5vw, 3.1rem)' }}>
                    Seleksi Penerimaan<br />Murid Baru <span style={{ color: 'var(--gold-400)' }}>2026/2027</span>
                  </h1>
                  <p className="mb-4" style={{ color: '#c7d2e4', fontSize: '1.05rem', maxWidth: '34rem' }}>
                    Portal pendaftaran resmi. Lengkapi formulir online, unggah pas foto, dan dapatkan
                    kartu bukti pendaftaran secara instan. Proses transparan, aman, dan dapat dipantau kapan saja.
                  </p>
                  <div className="d-flex flex-wrap gap-3 align-items-center">
                    <a
                      className="btn btn-grad-gold btn-lg px-4 rounded-pill fw-bold"
                      href="#formulir"
                      onClick={(e) => { e.preventDefault(); scrollKe('formulir'); }}
                    >
                      Daftar Sekarang <i className="bi bi-arrow-right ms-1"></i>
                    </a>
                    <a
                      className="btn btn-lg px-4 rounded-pill text-white"
                      style={{ border: '1.5px solid rgba(255,255,255,0.4)' }}
                      href="#alur"
                      onClick={(e) => { e.preventDefault(); scrollKe('alur'); }}
                    >
                      Lihat Alur Pendaftaran
                    </a>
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
                        <span className="fw-bold d-block lh-1" style={{ color: 'var(--navy-800)' }}>Kartu Bukti Instan</span>
                        <span className="small" style={{ color: 'var(--ink-mute)' }}>Tersedia segera setelah mendaftar</span>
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
                { n: 1, icon: 'bi-pencil-square', t: 'Isi Formulir Online', d: 'Lengkapi data diri, email aktif, dan pilih kompetensi keahlian yang diminati.' },
                { n: 2, icon: 'bi-cloud-arrow-up', t: 'Unggah Pas Foto', d: 'Siapkan pas foto format JPG/PNG maksimal 2MB, lalu unggah melalui formulir.' },
                { n: 3, icon: 'bi-card-checklist', t: 'Dapatkan Kartu Bukti', d: 'Kartu bukti pendaftaran dengan nomor peserta muncul otomatis setelah submit.' },
                { n: 4, icon: 'bi-megaphone', t: 'Pengumuman Seleksi', d: 'Pantau status kelulusan melalui tabel pengumuman pada halaman utama portal.' },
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
                      Simpan nomor pendaftaran Anda setelah mendaftar — nomor ini digunakan untuk memantau status seleksi.
                    </small>
                  </div>
                </div>
                <div className="col-lg-7">
                  <div className="card-surface p-4 p-md-5">
                    {[
                      { t: 'Pembukaan Pendaftaran Online', d: '1 Februari 2026', icon: 'bi-calendar2-check' },
                      { t: 'Batas Akhir Unggah Berkas', d: '30 April 2026', icon: 'bi-cloud-arrow-up' },
                      { t: 'Tes Seleksi & Wawancara', d: '10 - 15 Mei 2026', icon: 'bi-journal-check' },
                      { t: 'Pengumuman Hasil Seleksi', d: '20 Mei 2026', icon: 'bi-megaphone' },
                      { t: 'Daftar Ulang Mahasiswa/Murid Baru', d: '21 - 31 Mei 2026', icon: 'bi-clipboard-check' },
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
                  <div className="accordion faq-accordion" id="faqAccordion">
                    {[
                      {
                        q: 'Apa saja syarat untuk mendaftar?',
                        a: 'Calon pendaftar hanya perlu menyiapkan email aktif dan pas foto berformat JPG/PNG maksimal 2MB. Seluruh proses dilakukan online melalui formulir di halaman ini.',
                      },
                      {
                        q: 'Bagaimana cara mendapatkan kartu bukti pendaftaran?',
                        a: 'Setelah formulir berhasil dikirim, kartu bukti pendaftaran berisi nomor peserta muncul otomatis dan dapat langsung dicetak dari halaman tersebut.',
                      },
                      {
                        q: 'Apakah data pribadi saya aman?',
                        a: 'Ya. Password akun Anda dienkripsi menggunakan algoritma Bcrypt di sisi server sebelum disimpan, dan seluruh sesi dilindungi token keamanan.',
                      },
                      {
                        q: 'Kapan hasil seleksi diumumkan?',
                        a: 'Hasil seleksi diumumkan pada 20 Mei 2026 dan dapat dipantau melalui tabel Status Seleksi di halaman utama portal ini.',
                      },
                      {
                        q: 'Bisakah saya mengubah pilihan jurusan setelah mendaftar?',
                        a: 'Perubahan data dapat dilakukan dengan menghubungi panitia melalui kanal resmi sekolah sebelum masa pendaftaran ditutup.',
                      },
                    ].map((f, i) => (
                      <div className="accordion-item" key={f.q}>
                        <h2 className="accordion-header">
                          <button
                            className={`accordion-button ${i === 0 ? '' : 'collapsed'}`}
                            type="button"
                            data-bs-toggle="collapse"
                            data-bs-target={`#faqCollapse${i}`}
                            aria-expanded={i === 0 ? 'true' : 'false'}
                            aria-controls={`faqCollapse${i}`}
                          >
                            {f.q}
                          </button>
                        </h2>
                        <div
                          id={`faqCollapse${i}`}
                          className={`accordion-collapse collapse ${i === 0 ? 'show' : ''}`}
                          data-bs-parent="#faqAccordion"
                        >
                          <div className="accordion-body">{f.a}</div>
                        </div>
                      </div>
                    ))}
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
                          placeholder="Sesuai akta kelahiran"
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
                          placeholder="nama@email.com"
                          required
                        />
                      </div>
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Pilihan Kompetensi Keahlian</label>
                      <select className="form-select" name="jurusan" value={formData.jurusan} onChange={handleChange}>
                        <option value="RPL">Rekayasa Perangkat Lunak (RPL)</option>
                        <option value="TKJ">Teknik Komputer & Jaringan (TKJ)</option>
                        <option value="MM">Multimedia / DKV</option>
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

                    {/* PASSWORD DENGAN TOMBOL MATA (LIHAT / SEMBUNYIKAN) */}
                    <div className="mb-3">
                      <label className="form-label">Password Akun</label>
                      <div className="input-group">
                        <span className="input-group-text"><i className="bi bi-lock"></i></span>
                        <input
                          type={showPassword ? "text" : "password"}
                          className="form-control"
                          name="password"
                          value={formData.password}
                          onChange={handleChange}
                          placeholder="Minimal 8 karakter"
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
                        placeholder="Ketik angka hasil penjumlahan"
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
                        <>Daftar Sekarang <i className="bi bi-arrow-right ms-1"></i></>
                      )}
                    </button>
                  </form>

                  {/* TOMBOL PANEL ADMIN DI PALING BAWAH HALAMAN FORMULIR */}
                  <div className="mt-4 pt-3 text-center" style={{ borderTop: '1px solid var(--line)' }}>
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

      {/* ================= HALAMAN 2: KARTU BUKTI PENDAFTARAN ================= */}
      {activeTab === 'kartu' && pendaftarTerakhir && (
        <main className="flex-grow-1 section-pad">
          <div className="container">
            <div className="row justify-content-center">
              <div className="col-lg-7 col-md-9">
                <div className="text-center mb-4 no-print">
                  <span className="badge badge-emerald-soft badge-status mb-3">
                    <i className="bi bi-check-circle me-1"></i>Pendaftaran Berhasil
                  </span>
                  <h2 className="font-serif-academic fw-bold" style={{ color: 'var(--navy-800)' }}>Simpan Kartu Bukti Anda</h2>
                  <p style={{ color: 'var(--ink-mute)' }}>Cetak atau simpan kartu ini sebagai tanda bukti resmi pendaftaran.</p>
                </div>

                <div className="ticket-card bg-white">
                  <div className="ticket-strip"></div>
                  <div className="p-4 p-md-5">
                    <div className="text-center pb-3 mb-4" style={{ borderBottom: '1px solid var(--line)' }}>
                      <span className={`badge badge-status mb-2 ${statusBadge(pendaftarTerakhir.status)}`}>
                        Status: {pendaftarTerakhir.status}
                      </span>
                      <h4 className="font-serif-academic fw-bold mb-0" style={{ color: 'var(--navy-800)' }}>KARTU BUKTI PENDAFTARAN SPMB</h4>
                      <small style={{ color: 'var(--ink-mute)' }}>Tahun Ajaran 2026/2027</small>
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
                          <th style={{ background: 'var(--royal-050)', color: 'var(--navy-800)' }}>Bcrypt Password Hash</th>
                          <td><small className="mono" style={{ color: 'var(--ink-mute)' }}>{pendaftarTerakhir.password_setelah_di_hash}</small></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* BAGIAN PALING BAWAH KARTU: TOMBOL KE DAFTAR SISWA, CETAK, & DAFTAR LAGI */}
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

      {/* ================= HALAMAN 4: PANEL ADMIN ================= */}
      {activeTab === 'admin' && (
        <main className="flex-grow-1 section-pad">
          <div className="container">
            <div className="row justify-content-center">
              <div className="col-lg-10">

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
                        <p className="mb-0" style={{ color: 'var(--ink-mute)', fontSize: '0.9rem' }}>Kelola data siswa, status seleksi, dan pantau log server.</p>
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

                    {/* FORM EDIT / KELOLA STATUS SISWA */}
                    {editSiswaData && (
                      <div className="card-surface p-4 mb-4" style={{ borderTop: '3px solid var(--gold-500)' }}>
                        <h6 className="fw-bold mb-3" style={{ color: 'var(--navy-800)' }}>
                          <i className="bi bi-pencil-square me-1" style={{ color: 'var(--gold-600)' }}></i>
                          Edit Data &amp; Status Seleksi Siswa
                        </h6>
                        <form onSubmit={handleUpdateSiswa}>
                          <div className="row g-3 mb-3">
                            <div className="col-md-4">
                              <label className="form-label">Nama Lengkap</label>
                              <input
                                type="text"
                                className="form-control"
                                value={editSiswaData.namaLengkap}
                                onChange={(e) => setEditSiswaData({ ...editSiswaData, namaLengkap: e.target.value })}
                                required
                              />
                            </div>
                            <div className="col-md-4">
                              <label className="form-label">Email</label>
                              <input
                                type="email"
                                className="form-control"
                                value={editSiswaData.email}
                                onChange={(e) => setEditSiswaData({ ...editSiswaData, email: e.target.value })}
                                required
                              />
                            </div>
                            <div className="col-md-4">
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

                    {/* TABEL MANAJEMEN SISWA (EDIT, HAPUS, UBAH STATUS) */}
                    <div className="card-surface p-3 p-md-4 mb-4">
                      <h6 className="fw-bold mb-3" style={{ color: 'var(--navy-800)' }}>
                        <span className="step-num me-2" style={{ width: '28px', height: '28px', fontSize: '0.85rem', borderRadius: '8px' }}>1</span>
                        Manajemen Data &amp; Status Seleksi Siswa
                      </h6>
                      <div className="table-responsive rounded-3" style={{ maxHeight: '250px', overflowY: 'auto' }}>
                        <table className="table table-sm table-hover align-middle mb-0">
                          <thead>
                            <tr>
                              <th>No. Daftar</th>
                              <th>Nama</th>
                              <th>Jurusan</th>
                              <th>Status</th>
                              <th className="text-center">Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {listPendaftar.map((siswa) => (
                              <tr key={siswa.id}>
                                <td className="fw-bold mono" style={{ color: 'var(--royal-500)' }}>{siswa.noPendaftaran}</td>
                                <td>{siswa.namaLengkap}</td>
                                <td><span className="badge badge-navy-soft badge-status">{siswa.jurusan}</span></td>
                                <td>
                                  <span className={`badge badge-status ${statusBadge(siswa.status)}`}>
                                    {siswa.status}
                                  </span>
                                </td>
                                <td className="text-center">
                                  <button className="btn btn-ghost-navy btn-sm py-0 px-2 me-1 rounded-pill" onClick={() => setEditSiswaData(siswa)}>Edit</button>
                                  <button className="btn btn-sm py-0 px-2 rounded-pill" style={{ background: '#fde2e2', color: '#b42323', border: 'none' }} onClick={() => handleDeleteSiswa(siswa.id)}>Hapus</button>
                                </td>
                              </tr>
                            ))}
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
                <span className="fw-bold text-white">SPMB Online 2026/2027</span>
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
              <h6 className="text-white fw-bold mb-3">Kontak Panitia</h6>
              <ul className="list-unstyled small mb-0">
                <li className="mb-2"><i className="bi bi-envelope me-2" style={{ color: 'var(--gold-400)' }}></i>spmb@sekolah.sch.id</li>
                <li className="mb-2"><i className="bi bi-telephone me-2" style={{ color: 'var(--gold-400)' }}></i>(021) 555-0123</li>
                <li><i className="bi bi-clock me-2" style={{ color: 'var(--gold-400)' }}></i>Senin - Jumat, 08.00 - 15.00 WIB</li>
              </ul>
            </div>
          </div>
          <div className="text-center pt-4 mt-4 small" style={{ borderTop: '1px solid rgba(255,255,255,0.12)' }}>
            &copy; 2026 Panitia SPMB. Seluruh hak cipta dilindungi.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
