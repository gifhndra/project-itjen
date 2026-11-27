# Panduan Pengelolaan Database JDIH Peraturan (Non-Programmer Guide)

Dokumen ini adalah panduan praktis bagi staf atau admin Inspektorat Jenderal BEM PKN STAN untuk menambah, memperbarui, atau menghapus peraturan di katalog JDIH website resmi.

---

## 1. Lokasi Berkas

Ada dua lokasi file utama yang digunakan untuk sistem JDIH:

1. **Folder Berkas Dokumen PDF**:
   ```
   public/peraturan/
   ```
   Semua file PDF peraturan asli disimpan di folder ini.

2. **File Database Peraturan (Katalog)**:
   ```
   src/data/peraturan.json
   ```
   Daftar katalog yang memuat rincian judul, nomor, tahun, kategori, ringkasan, dan tautan PDF.

---

## 2. Aturan Penamaan File PDF

Saat memasukkan file PDF baru ke dalam folder `public/peraturan/`, gunakan aturan penamaan berikut:
- Gunakan **huruf kecil semua** (lowercase).
- **Jangan menggunakan spasi**, gunakan tanda hubung strip (`-`).
- Format: `jenis-nomor-tahun.pdf`

### Contoh Penamaan yang Benar:
- `perpresma-02-2025.pdf`
- `kepresma-02-2025.pdf`
- `art-ormawa-2024.pdf`
- `se-05-2026.pdf`
- `se-01-2025.pdf`

---

## 3. 6 Kategori Resmi Regulasi

Pastikan penulisan nilai `kategori` pada `src/data/peraturan.json` **persis sama** dengan salah satu dari 6 kategori terstandarisasi di bawah ini agar filter tombol berfungsi dengan benar:

1. `Perdir PKN STAN`
2. `AD/ART Ormawa PKN STAN`
3. `AD/ART BEM PKN STAN`
4. `Perpresma BEM PKN STAN`
5. `Kepresma BEM PKN STAN`
6. `Surat Edaran Presiden Mahasiswa BEM PKN STAN`

---

## 4. Format Data JSON

Buka file `src/data/peraturan.json`. File ini berisi daftar objek peraturan yang diapit tanda kurung siku `[ ... ]`.

### A. Contoh Entri Peraturan dengan Berkas Asli (PDF)
Gunakan format ini jika Anda memiliki file PDF peraturannya:

```json
{
  "id": "perpresma-02-2025",
  "kategori": "Perpresma BEM PKN STAN",
  "nomor": "Nomor 02 Tahun 2025",
  "judul": "Hak, Kewajiban, dan Disiplin Pengurus Badan Eksekutif Mahasiswa Politeknik Keuangan Negara STAN",
  "tahun": 2025,
  "status": "Berlaku",
  "ringkasan": "Mengatur hak, kewajiban, larangan, mekanisme penegakan disiplin, prosedur pemeriksaan oleh Inspektorat Jenderal, hingga sistem saldo dan pengurangan poin pelanggaran bagi pengurus BEM.",
  "pdfUrl": "/peraturan/perpresma-02-2025.pdf"
}
```

### B. Contoh Entri Peraturan Berbasis Teks (Bab & Pasal)
Gunakan format ini jika dokumen berupa naskah pasal tanpa file PDF (seperti dokumen contoh/peraturan kampus yang belum memiliki berkas unggahan):

```json
{
  "id": "perdir-12-2024",
  "kategori": "Perdir PKN STAN",
  "nomor": "Nomor 12 Tahun 2024",
  "judul": "Pedoman Umum Organisasi Kemahasiswaan Politeknik Keuangan Negara STAN",
  "tahun": 2024,
  "status": "Berlaku",
  "ringkasan": "Mengatur landasan hukum, struktur, hak, kewajiban, dan tata kelola organisasi kemahasiswaan intra-kampus PKN STAN.",
  "menimbang": [
    "Bahwa untuk mengembangkan potensi kepemimpinan mahasiswa...",
    "Bahwa dinamika tata kelola kampus kedinasan menuntut standarisasi pembinaan..."
  ],
  "bab": [
    {
      "judul": "BAB I - KETENTUAN UMUM",
      "pasal": [
        {
          "nomor": "Pasal 1",
          "isi": "Dalam Peraturan Direktur ini yang dimaksud dengan: (1) PKN STAN..."
        }
      ]
    }
  ]
}
```

---

## 5. Penjelasan Setiap Field (Kolom Data)

| Field | Tipe | Wajib / Opsional | Penjelasan |
| :--- | :--- | :--- | :--- |
| `id` | Teks | **Wajib** | Kode unik huruf kecil tanpa spasi. Digunakan untuk tautan langsung di browser, misalnya `#jdih/perpresma-02-2025`. |
| `kategori` | Teks | **Wajib** | Harus memilih salah satu dari 6 kategori resmi di Bagian 3. |
| `nomor` | Teks | **Wajib** | Nomor resmi naskah regulasi (misal: `"Nomor 02 Tahun 2025"`). |
| `judul` | Teks | **Wajib** | Judul resmi lengkap peraturan. |
| `tahun` | Angka | **Wajib** | Tahun penetapan peraturan berupa angka (misal: `2025`, `2026`). Jangan diberi tanda petik. |
| `status` | Teks | **Wajib** | Status keberlakuan hukum. Selalu isi `"Berlaku"`. |
| `ringkasan` | Teks | **Wajib** | Ringkasan 1–2 kalimat yang menjelaskan inti atau substansi dari peraturan tersebut. |
| `pdfUrl` | Teks | *Opsional* | Alamat file PDF di website, selalu diawali dengan `/peraturan/nama-file.pdf`. Jika diisi, sistem otomatis menampilkan preview PDF pada layar desktop dan tombol buka/unduh pada HP & tablet. |
| `menimbang` | Daftar Teks | *Opsional* | Poin-poin pertimbangan hukum (hanya dipakai jika tidak menggunakan `pdfUrl`). |
| `bab` | Daftar Bab | *Opsional* | Susunan bab dan pasal batang tubuh (hanya dipakai jika tidak menggunakan `pdfUrl`). |

---

## 6. Prosedur Pengelolaan

### Cara Menambah Peraturan Baru:
1. Siapkan file PDF peraturan.
2. Ganti nama file sesuai aturan (contoh: `kepresma-03-2025.pdf`).
3. Salin/pindahkan file PDF tersebut ke dalam folder `public/peraturan/`.
4. Buka file `src/data/peraturan.json`.
5. Tambahkan blok data baru ke dalam daftar. Pastikan meletakkan data sesuai urutan **tahun terbaru ke tahun terlama** (misal tahun 2026 paling atas, diikuti 2025, 2024, dst.).
6. Jangan lupa memberi tanda koma `,` di antara tiap blok data.

### Cara Mengganti / Memperbarui Peraturan:
1. Jika mengganti file PDF: timpa file lama di folder `public/peraturan/` dengan file baru (atau masukkan file baru dengan nama baru).
2. Jika ada perubahan judul, nomor, atau ringkasan: ubah teks yang bersangkutan di `src/data/peraturan.json`.

### Cara Menghapus Peraturan:
1. Hapus blok data objek peraturan yang bersangkutan dari `src/data/peraturan.json`.
2. Hapus file PDF-nya dari folder `public/peraturan/` (jika tidak lagi digunakan).

---

## 7. Perintah Pengujian dan Kompilasi (Build Commands)

Setelah selesai melakukan perubahan, buka terminal di folder proyek dan jalankan perintah berikut secara berurutan:

```bash
# 1. Memeriksa apakah ada kesalahan penulisan atau tipe data
npm run check

# 2. Melakukan kompilasi produksi website
npm run build

# 3. Menjalankan pratinjau hasil build untuk memastikan website berfungsi sempurna
npm run preview
```

Jika `npm run check` dan `npm run build` selesai dengan hasil `0 errors`, maka perubahan Anda telah siap untuk dipublikasikan!
