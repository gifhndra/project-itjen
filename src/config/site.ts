/**
 * Konfigurasi Utama Website Inspektorat Jenderal BEM PKN STAN
 */

// URL Google Form resmi untuk Whistleblowing System (WBS)
// Diambil dari halaman resmi https://bempknstan.com/wbs/ (parameter ?embedded=true untuk iframe)
export const WBS_FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSfZT9k31hv-uo3a1Qe3BbxX488ZCuQjTkCkrX3_v3SawX8BpA/viewform?embedded=true";

// Tautan langsung formulir eksternal (tanpa mode embedded) untuk opsi buka di tab baru
export const WBS_FORM_EXTERNAL_URL = "https://docs.google.com/forms/d/e/1FAIpQLSfZT9k31hv-uo3a1Qe3BbxX488ZCuQjTkCkrX3_v3SawX8BpA/viewform";

// Google OAuth Client ID untuk autentikasi otomatis domain @pknstan.ac.id
export const GOOGLE_CLIENT_ID = import.meta.env.PUBLIC_GOOGLE_CLIENT_ID || "1071682994949-g7opdqsu2jqjsj6gnm1rvfcclt1og7km.apps.googleusercontent.com";

// Konfigurasi Metadata SEO & Organisasi
export const SITE_CONFIG = {
  title: "Inspektorat Jenderal BEM PKN STAN",
  shortTitle: "Itjen BEM PKN STAN",
  description: "Portal resmi Inspektorat Jenderal BEM Politeknik Keuangan Negara STAN. Akses JDIH Peraturan Ormawa, Layanan Pengaduan WBS, dan Rekap Poin Anggota.",
  tagline: "Mengawal Integritas, Menjaga Transparansi, Memperkokoh Akuntabilitas Mahasiswa PKN STAN",
  siteUrl: "https://itjen.bempknstan.id",
  organization: "Inspektorat Jenderal BEM PKN STAN",
  cabinet: "Kabinet Angkasa Cita",
  period: "Periode 2025/2026",
  email: "itjen.bem@pknstan.ac.id",
  instagram: "itjen.bempknstan",
  address: "Sekretariat BEM PKN STAN, Gedung G PKN STAN, Jl. Bintaro Utama Sektor V, Tangerang Selatan",
  wbsNote: "Identitas pelapor dijamin 100% aman dan rahasia sesuai Perpresma Nomor 01 Tahun 2025."
};
