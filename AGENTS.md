# AGENTS.md — PANDUAN PENGEMBANGAN & PEMELIHARAAN (DEVELOPER / AGENT GUIDE)

Dokumen ini ditujukan bagi asisten AI, engineer, dan maintainer masa depan yang akan mengembangkan, memodifikasi, atau memelihara website resmi **Inspektorat Jenderal (Itjen) BEM PKN STAN**.

---

## 1. Ikhtisar Proyek & Arsitektur

Website ini adalah portal satu halaman (*one-page website*) resmi untuk Inspektorat Jenderal BEM PKN STAN yang dirancang dengan **Astro + TypeScript**, styling murni berbasis **CSS Variables**, serta interaksi ringan (*vanilla TypeScript*) tanpa framework berat seperti React atau Vue demi performa kilat (Lighthouse 95+), aksesibilitas maksimal, dan kemudahan perawatan.

### 4 Pilar Fungsional Utama:
1. **JDIH Peraturan**: Katalog peraturan ormawa dan kampus dengan pencarian instan, filter kategori, drawer/modal detail pasal, dan tautan langsung via hash URL (`#jdih/<id>`).
2. **WBS (Whistleblowing System)**: Pop-up modal pengaduan resmi terintegrasi dengan Google Forms (`?embedded=true`), dilengkapi trap fokus, jaminan privasi, dan fallback informatif.
3. **Rekap Poin Anggota**: Cek perolehan poin keaktifan via NIM (10 digit) & Tanggal Lahir (dropdown Tanggal 1-31 dan Bulan 1-12), terhubung ke Google Apps Script Web App (backend aman) dengan mode demo mock lokal.
4. **Kontak WhatsApp & PIC**: Direktori kartu kontak PIC bidang Itjen dengan tautan WhatsApp berpesan pembuka ter-encode otomatis.

---

## 2. Struktur Direktori Proyek

```
project-itjen/
├── docs/
│   ├── SPREADSHEET.md             # Panduan setup Google Sheet & Apps Script
│   ├── apps-script/
│   │   └── Code.gs                # Kode backend Google Apps Script doGet(e)
│   └── sample/
│       ├── anggota.csv            # Contoh struktur sheet Anggota
│       └── poin.csv               # Contoh struktur sheet Poin
├── public/
│   ├── favicon.png                # Favicon resmi dari logo Itjen
│   ├── logo-itjen.png             # Logo resmi Itjen BEM PKN STAN
│   └── images/
│       ├── anggota/               # Foto profil anggota 16:9 (contoh: 4112250209.jpg)
│       └── wbs-header.svg         # Ilustrasi batik/nusantara header modal WBS
├── src/
│   ├── components/
│   │   ├── Navbar.astro           # Navigasi sticky + burger + tombol WBS
│   │   ├── Hero.astro             # Banner pembuka hero + CTA
│   │   ├── PeraturanList.astro    # Filter chip, search bar, & kartu peraturan
│   │   ├── PeraturanDetail.astro  # Modal/drawer isi detail peraturan & bab/pasal
│   │   ├── WbsModal.astro         # Modal pop-up pengaduan WBS (iframe Google Form)
│   │   ├── CekPoin.astro          # Form pengecekan poin & kartu hasil retro 16:9
│   │   ├── KontakCard.astro       # Daftar kartu kontak WhatsApp PIC retro
│   │   ├── Footer.astro           # Footer navigasi & identitas organisasi
│   │   └── decorations/           # Komponen ornamen SVG (Checkerboard, Star, Chevron, Batik)
│   ├── config/
│   │   └── site.ts                # Konfigurasi situs (WBS_FORM_URL, SITE_CONFIG, dll.)
│   ├── data/
│   │   ├── peraturan.json         # Master database peraturan hukum (>= 12 entri)
│   │   ├── anggota.mock.json      # Data mock demo rekap poin (NIM 4112250209 dkk.)
│   │   └── kontak.json            # Daftar kontak WhatsApp & PIC bidang
│   ├── layouts/
│   │   └── Base.astro             # Layout induk: HTML shell, SEO Meta, Open Graph, Fonts
│   ├── pages/
│   │   └── index.astro            # Halaman utama one-page menyatukan semua section
│   └── styles/
│       ├── tokens.css             # Definisi variabel warna, tipografi, & shadow retro
│       └── global.css             # Reset dasar, utilitas layout, font-face, & a11y focus
├── .env.example                   # Contoh konfigurasi environment variable
├── astro.config.mjs               # Konfigurasi build Astro
├── package.json                   # Dependensi proyek
├── tsconfig.json                  # Konfigurasi TypeScript ketat
├── DESIGN.md                      # Spesifikasi sistem desain & panduan visual
├── AGENTS.md                      # Dokumen panduan ini
└── README.md                      # Panduan instalasi dan penggunaan cepat
```

---

## 3. Aturan & Konvensi Kode (Coding Conventions)

1. **Prinsip Vanilla & Ringan**:
   - Jangan memasukkan framework UI berat (React, Vue, Svelte, Angular) kecuali atas permintaan tertulis pengguna.
   - Gunakan skrip klien `<script>` standar di dalam komponen Astro. Gunakan TypeScript murni yang dikompilasi Astro.
2. **Desain Sistem & Styling**:
   - Selalu gunakan CSS Variables yang terdaftar di `DESIGN.md` dan `src/styles/tokens.css` (misal `var(--navy)`, `var(--lime)`, `var(--cream)`).
   - Jangan menambahkan warna baru yang tidak harmonis dengan palet resmi.
   - Terapkan estetika retro-Y2K: border tebal `2px solid var(--navy)`, hard drop-shadow `4px 4px 0px var(--navy)`, papan catur (*checkerboard*), dan chevron `>>>>>`.
3. **Aksesibilitas (WCAG AA)**:
   - Semua elemen interaktif (`<button>`, `<a>`, `<input>`) wajib memiliki focus state yang jelas (`:focus-visible`).
   - Setiap gambar wajib memiliki atribut `alt` deskriptif.
   - Modal wajib menyertakan atribut ARIA (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`) dan mengunci fokus keyboard (*focus trapping*).
4. **Keamanan & Privasi Data**:
   - Pada fitur Cek Poin, jangan pernah membocorkan field mana yang salah (misal: "NIM terdaftar tapi tanggal lahir salah"). Selalu tampilkan pesan generik: *"Data tidak ditemukan atau kombinasi NIM dan Tanggal Lahir tidak cocok."*
   - Google Apps Script Web App mencocokkan data di sisi server dan hanya merespons data milik orang tersebut. Jangan mengekspos sheet ke publik.

---

## 4. Panduan Pembaruan Konten (Maintenance Guide)

### 4.1 Menambah / Mengubah Peraturan di JDIH
Edit file `src/data/peraturan.json`. Setiap objek memiliki skema:
```json
{
  "id": "perpresma-01-2025",
  "kategori": "Perpresma BEM PKN STAN",
  "nomor": "Nomor 01 Tahun 2025",
  "judul": "Tugas dan Fungsi Inspektorat Jenderal BEM PKN STAN",
  "tahun": 2025,
  "status": "Berlaku", // "Berlaku"
  "ringkasan": "Menetapkan rincian tugas pengawasan internal, audit kinerja kementerian, dan penanganan whistleblowing system.",
  "menimbang": [
    "Bahwa untuk mewujudkan tata kelola organisasi yang transparan...",
    "Bahwa diperlukan lembaga pengawas internal BEM PKN STAN..."
  ],
  "bab": [
    {
      "judul": "BAB I - KETENTUAN UMUM",
      "pasal": [
        {
          "nomor": "Pasal 1",
          "isi": "Dalam Peraturan Presiden Mahasiswa ini yang dimaksud dengan..."
        }
      ]
    }
  ],
  "pdfUrl": "/docs/peraturan/perpresma-01-2025.pdf"
}
```

### 4.2 Mengganti URL Google Form WBS
Edit file `src/config/site.ts`:
```typescript
export const WBS_FORM_URL = "https://docs.google.com/forms/d/e/XXXXXX/viewform?embedded=true";
```
Bila URL masih berupa placeholder atau kosong, komponen `WbsModal.astro` otomatis menampilkan mode peringatan ramah tanpa membuat halaman error.

### 4.3 Menghubungkan Backend Google Apps Script (Rekap Poin)
1. Buka Google Sheets yang telah dibuat sesuai panduan di `docs/SPREADSHEET.md`.
2. Klik **Extensions > Apps Script**, masukkan kode dari `docs/apps-script/Code.gs`.
3. Klik **Deploy > New Deployment**, pilih tipe **Web App**, akses: **Anyone**.
4. Salin URL Web App yang diperoleh, buat file `.env` di root project:
   ```env
   PUBLIC_SHEETS_API_URL="https://script.google.com/macros/s/AKfycb.../exec"
   ```
5. Jika `.env` tidak diset, sistem secara otomatis menjalankan **Mode Demo** membaca `src/data/anggota.mock.json`.

---

## 5. Perintah CLI (Commands)

```bash
# Menjalankan server lokal pengembangan
npm run dev

# Memeriksa tipe data TypeScript dan template Astro
npm run check

# Melakukan kompilasi produksi
npm run build

# Menjalankan preview build produksi
npm run preview
```
Semua build wajib bersih tanpa error TypeScript maupun peringatan modul yang hilang.
