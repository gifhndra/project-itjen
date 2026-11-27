# PORTAL RESMI INSPEKTORAT JENDERAL BEM PKN STAN
**Website Resmi Satu Halaman (One-Page) — Astro, TypeScript & Retro-Y2K Editorial Design**

Website resmi untuk Inspektorat Jenderal (Itjen) BEM Politeknik Keuangan Negara STAN yang dibangun dengan arsitektur modern berbasis **Astro + TypeScript**, styling CSS variables murni tanpa framework berat, performa kilat, dan aksesibilitas tinggi.

---

## 🌟 4 Fitur Utama

1. **JDIH Peraturan**: Katalog peraturan kampus & ormawa (6 kategori, pencarian instan, filter kategori, sort tahun, drawer/modal rincian Bab & Pasal, tautan permanen hash URL `#jdih/<id>`, serta tombol salin link & unduh PDF).
2. **Whistleblowing System (WBS) Pop-up**: Modal formulir pengaduan interaktif terintegrasi dengan Google Forms (`?embedded=true`), dilengkapi trap fokus, jaminan privasi 100%, fallback ramah, dan tombol buka tab baru.
3. **Rekap Poin Keaktifan Anggota**: Cek akumulasi poin dengan verifikasi aman 10 digit NIM & Tanggal Lahir (YYYY-MM-DD), menampilkan foto profil rasio resmi **16:9**, badge level, target semester, dan rincian tabel riwayat kegiatan. Terhubung ke backend Google Apps Script Web App dengan **Mode Demo** otomatis.
4. **Kontak WhatsApp & PIC**: Direktori kartu gawai retro untuk para narahubung PIC (PIC Kempud, WBS, Pengawasan Internal, Poin) dengan tautan WhatsApp dan salam pembuka terenkripsi otomatis.

---

## 🚀 Panduan Memulai Cepat (Quick Start)

### 1. Prasyarat
- **Node.js**: v18.0.0 atau lebih baru (direkomendasikan Node.js 20/22/24 LTS).
- **npm**: v9.0.0 atau lebih baru.

### 2. Instalasi Dependensi
```bash
npm install
```

### 3. Menjalankan Server Lokal Pengembangan
```bash
npm run dev
```
Buka browser pada alamat `http://localhost:4321`.

### 4. Pengecekan Tipe TypeScript
```bash
npm run check
```

### 5. Kompilasi Produksi (Production Build)
```bash
npm run build
```
Hasil build statis tersimpan di folder `dist/` dan siap di-deploy ke hosting statis (Vercel, Netlify, Cloudflare Pages, atau GitHub Pages).

### 6. Preview Hasil Build Produksi
```bash
npm run preview
```

---

## 🛠️ Panduan Pengisian & Kustomisasi Manual

### 1. Mengganti URL Google Form WBS
Buka file `src/config/site.ts`:
```typescript
// Ganti nilai string ini dengan link Google Form Anda (sertakan parameter ?embedded=true)
export const WBS_FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSc-CONTOH-FORM-URL/viewform?embedded=true";
```
*Catatan: Bila URL masih berupa placeholder atau belum diset, website menampilkan tampilan simulasi ramah tanpa menimbulkan error.*

### 2. Menghubungkan Google Spreadsheet & Apps Script (Fitur Rekap Poin)
1. Ikuti panduan lengkap di file [docs/SPREADSHEET.md](docs/SPREADSHEET.md) untuk membuat Google Spreadsheet dengan 2 sheet: `Anggota` dan `Poin`.
2. Salin kode dari [docs/apps-script/Code.gs](docs/apps-script/Code.gs) ke editor Apps Script spreadsheet Anda.
3. Deploy sebagai **Web App** (akses: *Anyone*).
4. Buat file `.env` di root proyek (contoh ada di `.env.example`):
   ```env
   PUBLIC_SHEETS_API_URL="https://script.google.com/macros/s/AKfycb.../exec"
   ```
5. **Mode Demo Otomatis**: Jika variabel `PUBLIC_SHEETS_API_URL` dikosongkan atau belum diset, website otomatis membaca data lokal di `src/data/anggota.mock.json`.
   - Coba cek dengan NIM: **`4112250209`** dan Tanggal Lahir: **`2006-06-16`** (16 Juni 2006).

### 3. Menambah atau Mengubah Peraturan di JDIH
Edit file master `src/data/peraturan.json`. Tambahkan objek peraturan baru dengan struktur:
```json
{
  "id": "perpresma-03-2025",
  "kategori": "Perpresma BEM PKN STAN",
  "nomor": "Nomor 03 Tahun 2025",
  "judul": "Judul Peraturan Baru",
  "tahun": 2025,
  "status": "Berlaku", // "Berlaku"
  "ringkasan": "Ringkasan satu kalimat mengenai substansi peraturan ini.",
  "menimbang": [
    "Bahwa pertimbangan pertama...",
    "Bahwa pertimbangan kedua..."
  ],
  "bab": [
    {
      "judul": "BAB I - KETENTUAN UMUM",
      "pasal": [
        {
          "nomor": "Pasal 1",
          "isi": "Isi rincian pasal satu..."
        }
      ]
    }
  ],
  "pdfUrl": "/docs/peraturan/perpresma-03-2025.pdf"
}
```

### 4. Mengubah Daftar Narahubung WhatsApp / PIC
Edit file `src/data/kontak.json` untuk mengganti nama, jabatan, bidang PIC, dan nomor WhatsApp resmi.

---

## 🎨 Sistem Desain (Design System)

Spesifikasi lengkap desain sistem tersedia di file [DESIGN.md](DESIGN.md).

- **Palet Warna Utama**:
  - `--navy: #19485F` (Warna utama, teks, latar otoritas)
  - `--lime: #D9E0A4` (Warna aksen sekunder, highlight, tombol)
  - `--cream: #EDE8E0` (Latar kanvas halaman utama)
  - `--sky: #729FCB` (Aksen link, badge, hover)
- **Tipografi**:
  - Display / Judul: `Unbounded` (700, 800)
  - Body / Teks: `Plus Jakarta Sans` (400, 500, 600, 700)
- **Motif Visual**: Pola papan catur (*checkerboard*), titik-titik matriks (*halftone dots*), bintang kontur Y2K, deretan chevron `>>>>>`, dan bingkai gawai retro.

---

## 📄 Lisensi & Hak Cipta

Dikelola dan dipelihara secara resmi oleh **Inspektorat Jenderal BEM Politeknik Keuangan Negara STAN** Kabinet Angkasa Cita.
