# DESIGN SYSTEM — INSPEKTORAT JENDERAL BEM PKN STAN
**Konsep Visual: Retro-Y2K Editorial meets Nusantara Modern**

Dokumen ini adalah spesifikasi desain resmi untuk website satu halaman (one-page) Inspektorat Jenderal (Itjen) BEM Politeknik Keuangan Negara STAN.

---

## 1. Filosofi & Karakter Visual

- **Tone & Persona**: Berwibawa, transparan, akuntabel, namun segar, dinamis, dan relevan dengan audiens mahasiswa PKN STAN generasi Gen Z.
- **Visual Direction**: Penggabungan estetika **Editorial Retro-Y2K** (terinspirasi dari slide presentasi grafis kontemporer: papan catur, bintang kontur, chevron `>>>>>`, frame gawai retro, halftone dots) dengan **Sentuhan Ornamen Tradisional Nusantara/Batik** halus yang mencerminkan identitas kebangsaan kampus kedinasan Politeknik Keuangan Negara STAN.
- **Rhythm & Cadence**: Selang-seling section dinamis antara kanvas terang (`--cream`), panggung otoritas gelap (`--navy`), dan aksen energetik segar (`--lime`).

---

## 2. Palet Warna (Color System) & Tokens

### 2.1 Warna Utama (Primary Palette)
Warna diambil presisi dari pedoman identitas visual Itjen BEM PKN STAN:

| Token CSS | Kode HEX | Peran Utama | Keterangan Aksesibilitas (WCAG AA) |
|---|---|---|---|
| `--navy` | `#19485F` | Warna Primer, Heading, Border, Latar Gelap | Kontras pada Cream: **8.2:1** (Lolos AAA) |
| `--lime` | `#D9E0A4` | Warna Sekunder, Highlight, Badge, Latar Terang | Kontras teks Navy pada Lime: **7.5:1** (Lolos AAA) |
| `--cream` | `#EDE8E0` | Background Kanvas Utama Halaman | Netral hangat, nyaman di mata |
| `--sky` | `#729FCB` | Aksen Kecil, Hover State, Link, Detail Ikon | Kontras aksen terukur |

### 2.2 Token Turunan (Derived Tokens)
```css
:root {
  /* Core Colors */
  --navy: #19485F;
  --lime: #D9E0A4;
  --cream: #EDE8E0;
  --sky: #729FCB;

  /* Derived Neutrals & Surfaces */
  --navy-deep: #0f2c3b;      /* Shadow gelap, footer depth */
  --navy-surface: #225a75;   /* Card surface pada section gelap */
  --navy-muted: rgba(25, 72, 95, 0.7);
  --lime-light: #f3f6dc;     /* Background chip aktif / hover */
  --lime-dark: #b8c17b;      /* Border aksen lime */
  --cream-pure: #ffffff;     /* Kartu modal & field input */
  --cream-alt: #e4dfd6;      /* Border subtil pada background cream */

  /* Semantic */
  --status-active-bg: #d4edda;
  --status-active-text: #155724;
  --status-revoked-bg: #f8d7da;
  --status-revoked-text: #721c24;

  /* Elevation & Borders (Retro-Y2K signature) */
  --border-navy: 2px solid var(--navy);
  --border-navy-thin: 1.5px solid var(--navy);
  --shadow-retro-sm: 2px 2px 0px var(--navy);
  --shadow-retro: 4px 4px 0px var(--navy);
  --shadow-retro-lg: 6px 6px 0px var(--navy);
  --shadow-retro-pressed: 1px 1px 0px var(--navy);

  /* Radius */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 14px;
  --radius-pill: 9999px;
}
```

---

## 3. Tipografi (Typography)

Menggunakan Google Fonts yang didefinisikan secara modular melalui CSS variables:

- **Display Font (`--font-display`)**: `Unbounded, cursive, sans-serif` (Weight: 700, 800)
  - Digunakan untuk: Hero heading, judul section, angka total poin, label badge retro, judul modal.
  - Karakteristik: Geometris, kokoh, berbobot futuristik-retro khas editorial Y2K.
- **Body Font (`--font-body`)**: `Plus Jakarta Sans, sans-serif` (Weight: 400, 500, 600, 700)
  - Digunakan untuk: Teks peraturan, penjelasan pasal, metadata, formulir, navigasi, dan tabel.
  - Karakteristik: Tingkat keterbacaan tinggi di layar HP maupun desktop, modern, rapi.

```css
:root {
  --font-display: 'Unbounded', system-ui, sans-serif;
  --font-body: 'Plus Jakarta Sans', system-ui, sans-serif;
}
```

---

## 4. Elemen Grafis & Motif Khas (Decorative Motifs)

Semua dekorasi dibuat murni dengan **CSS (Gradients/Variables) dan SVG inline ringan** tanpa memberatkan page load:

1. **Checkerboard (Papan Catur Navy & Lime)**:
   - Digunakan sebagai aksen header, pembatas pita, atau sudut kartu.
   - Menggunakan CSS pattern `repeating-conic-gradient`:
     `background-image: repeating-conic-gradient(var(--navy) 0% 25%, var(--lime) 0% 50%);`
2. **Halftone Dots / Polka Grid Grid**:
   - Titik-titik matriks retro menggunakan CSS `radial-gradient` untuk memberi tekstur latar belakang yang hidup dan berkarakter majalah.
3. **Bintang Kontur (Y2K Sparkle / Starburst)**:
   - Ikon SVG bintang 4-sudut retro di sudut kartu dan header section.
4. **Deretan Chevron `>>>>>`**:
   - Penanda arah dan aksen navigasi editorial pada banner & tombol.
5. **Frame Sudut Gawai Retro (Device Gadget Frame)**:
   - Meniru estetika pemutar musik / saku terminal retro untuk kartu profil Cek Poin dan kartu kontak WhatsApp.
6. **Ornamen Flora / Batik Nusantara Subtil**:
   - Sentuhan kurva dedaunan / sulur nusantara pada pojok kartu pengumuman atau header modal WBS.

---

## 5. Komponen UI & Rincian Interaksi

### 5.1 Navbar Sticky
- Menempel di bagian atas saat scroll (`position: sticky; top: 0; z-index: 100`).
- Logo Itjen resmi tunggal (`public/logo-itjen.png`, tinggi 44–52px) di kiri + teks akronim.
- Navigasi link (Beranda, JDIH, Rekap Poin, Kontak) dengan indikator aktif.
- Tombol aksi utama **"Lapor WBS"** mencolok dengan styling retro shadow.
- Menu burger responsif untuk layar smartphone (< 768px).

### 5.2 Floating Action Button (FAB) WBS
- Tombol melayang di pojok kanan bawah (`position: fixed; bottom: 24px; right: 24px; z-index: 90`).
- Label: *"Lapor WBS"*, efek retro hover.

### 5.3 Hero Section
- Background navy beraksen checkerboard, halftone dots, dan ornamen bintang sudut retro.
- Tinggi layar penuh: `min-height: calc(100svh - 80px)` dan `100dvh`.
- Kontainer hero di tengah: `width: min(74vw, 1400px)`, 2 kolom (`grid-template-columns: 1fr auto`, gap `clamp(2rem, 6vw, 6rem)`).
- Heading `Unbounded` tepat 3 baris: *"INSPEKTORAT"* / *"JENDERAL"* (putih) / *"BEM PKN STAN"* (lime `#D9E0A4`) dengan `font-size: clamp(2rem, 3.7vw, 4.5rem)` (lebar target "INSPEKTORAT" ±36–38% layar).
- Badge lembaga pengawas internal ukuran ringkas: font ±0.75–0.85rem, padding tipis.
- Kartu logo bulat premium (`width: clamp(300px, 24vw, 460px); aspect-ratio: 1 / 1; border-radius: 50%`) dengan latar gradien radial krem lembut (`--cream-pure` ke `--cream`), border `2px solid var(--navy)`, bayangan halus gelap elegan, cincin tipis konsentris luar (inset ±8px, opacity 0.22), 4 bintang kardinal mini di posisi 12/3/6/9 jam, dan logo resmi `public/logo-itjen.png` tinggi 62% di tengah tanpa teks tambahan.
- 2 Tombol aksi (tinggi ±46–50px, font ±0.9rem, jarak ±1.5rem dari judul):
  1. *"Lihat Peraturan"* (Smooth scroll ke `#jdih`)
  2. *"Lapor via WBS"* (Teks putih, kontras tinggi WCAG AA, memicu pop-up modal WBS)
- Chevron `>>>>`: ukuran kecil, jarak ±1.25rem di bawah tombol.

### 5.4 JDIH Peraturan (Fitur 1)
- **Kategori Tabs (Chip Pills)**:
  1. Semua Peraturan
  2. Perdir PKN STAN
  3. AD/ART Ormawa PKN STAN
  4. AD/ART BEM PKN STAN
  5. Perpresma BEM PKN STAN
  6. Kepresma BEM PKN STAN
  7. Surat Edaran Presma
- **Bar Kontrol**: Pencarian real-time (Nomor/Judul/Kata Kunci) + Filter Urutan Tahun (Terbaru/Terlama).
- **Kartu Peraturan**: Nomor peraturan, badge kategori, badge status (*Berlaku*), judul tebal, ringkasan 1 kalimat, dan tombol interaktif *"Lihat Isi Lengkap"*.
- **Modal / Drawer Detail**:
  - Sinkronisasi URL Hash (misal `#jdih/perpresma-01-2025`) sehingga tautan dapat langsung dibagikan atau di-bookmark.
  - Tampilan pasal-pasal dan bab terstruktur rapi.
  - Bagian "Menimbang".
  - Tombol *"Salin Tautan"* dan *"Unduh PDF"*.

### 5.5 Modal Pop-Up WBS (Fitur 2)
- Menerapkan arsitektur aksesibilitas tinggi: Focus Trap, tombol Tutup (X), penekanan tombol `Escape`, klik backdrop untuk menutup, dan penguncian scroll pada `body`.
- Header ilustrasi bertema ornamen Nusantara & branding Itjen.
- Judul: **"WBS BEM PKN STAN"**.
- Subjudul: *"Isi formulir dengan data yang benar dan periksa kembali jawaban sebelum mengirimkannya."* (sesuai referensi).
- Kontainer `iframe` Google Forms responsif (`?embedded=true`).
- Fallback ramah jika `WBS_FORM_URL` masih placeholder.
- Tombol cadangan: *"Buka formulir di tab baru"*.
- Kotak informasi jaminan kerahasiaan identitas 100% dan flowchart singkat tindak lanjut pelaporan.

### 5.6 Cek Rekap Poin (Fitur 3)
- Latar section bergaya terminal retro / gawai vintage.
- Form Input:
  - **NIM**: 10 digit numerik dengan validasi format instan.
  - **Tanggal Lahir**: Date input picker.
  - Tombol *"Cek Poin"* beranimasi retro dengan cooldown pencegah spam.
- Kartu Hasil (Retro Identity Badge):
  - Foto anggota rasio **16:9** (`aspect-ratio: 16/9; object-fit: cover`) berbingkai gawai.
  - Identitas lengkap: Nama, NIM, Divisi, Jabatan.
  - Angka Total Poin super besar + Badge Level (Bronze / Silver / Gold / Diamond) + Progress Bar keaktifan semester.
  - Tabel rincian kegiatan keaktifan: Tanggal, Nama Kegiatan, Kategori (pill ringan dengan latar tipis `--lime-light`, border aksen tipis, dan dot marker navy), Perolehan (± Poin), Keterangan.
- Pesan Keamanan: Pesan error generik jika data tidak cocok untuk menjaga privasi.

### 5.7 Kontak WhatsApp Itjen & PIC (Fitur 4)
- Kartu bergaya saku perangkat retro (pocket communicator ala slide 9).
- Menampilkan foto/avatar, nama (misal "Kak Arvia"), jabatan, dan PIC Bidang (Kempud, Pengaduan WBS, Pengawasan Internal, Poin & Data).
- Tombol *"Chat WhatsApp"* dengan pre-filled encoded message: `https://wa.me/628...?text=...`
- Catatan operasional ramah: Jam respons aktif dan reminder *"Untuk laporan pengaduan pelanggaran resmi, gunakan WBS"*.

---

## 6. Standar Aksesibilitas & Responsivitas (A11y & Mobile First)

- **Mobile First**: Dioptimalkan mulai dari lebar layar 360px (smartphone kompak), 768px (tablet), hingga 1280px+ (desktop layar lebar).
- **Keyboard Navigation**: Semua interaksi (tab filter, kartu peraturan, tombol modal, form input) memiliki visual `outline: 2px solid var(--sky)` saat `:focus-visible`.
- **Motion Reduction**: Mendukung media query `@media (prefers-reduced-motion: reduce)` yang mematikan transisi berat untuk kenyamanan pengguna sensitif gerak.
- **Semantic HTML**: Menggunakan elemen semantik `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<dialog>`, dan `<footer>` beserta atribut ARIA yang relevan.
