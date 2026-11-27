# PANDUAN PENGATURAN GOOGLE SPREADSHEET & APPS SCRIPT
## Rekap Poin Anggota — Inspektorat Jenderal BEM PKN STAN (v2)

Dokumen ini menjelaskan langkah demi langkah cara menyiapkan basis data Google Spreadsheet dan men-deploy Google Apps Script sebagai backend API untuk fitur **Cek Poin Saya**.

---

## 1. Keamanan & Privasi Data

- **PENTING**: Jangan pernah melakukan *Publish to Web* pada Google Spreadsheet ini! Sheet memuat tanggal lahir mahasiswa yang bersifat data sensitif/rahasia.
- Melalui Google Apps Script Web App, pencocokan **NIM** dan **Tanggal Lahir (Tanggal & Bulan)** diproses 100% di server Google. Pengunjung website tidak dapat mengunduh atau mengintip baris data orang lain.
- Dilengkapi mekanisme perlindungan *rate-limiting* (maksimal 5 kali percobaan gagal berturut-turut per NIM sebelum terkunci selama 15 menit).

---

## 2. Struktur Dua Spreadsheet Sumber Data

Sistem menggunakan 2 spreadsheet:

### 2.1 Spreadsheet 1: "DB web" (Data Induk Mahasiswa / Pengurus)
Spreadsheet ini memuat data identitas pengurus ormawa.
Catat **Spreadsheet ID** dari URL file ini untuk diisikan ke variabel `DB_ID` pada Apps Script.
*(Contoh ID: jika URL adalah `https://docs.google.com/spreadsheets/d/1AbC...XyZ/edit`, maka ID-nya adalah `1AbC...XyZ`)*.

Header pada baris ke-1 sheet "DB web":
```
A: NPM
B: Nama
C: Program Studi
D: Jabatan
E: Tanggal Lahir
F: Kementerian
```
*Catatan format kolom:*
- Kolom `A` (**NPM**): Format Plain Text 10 digit (contoh: `4112250209`).
- Kolom `B` (**Nama**): Nama lengkap pengurus (contoh: `Arga Pratama Wijaya`).
- Kolom `C` (**Program Studi**): Program studi mahasiswa (contoh: `D4 Akuntansi Sektor Publik`).
- Kolom `D` (**Jabatan**): Jabatan resmi di ormawa (contoh: `Auditor Muda Bidang Kebijakan`, `Presiden Mahasiswa`).
- Kolom `E` (**Tanggal Lahir**): Teks tanggal dan bulan lahir tanpa tahun (contoh: `20 Juni`, `16 Juni`).
- Kolom `F` (**Kementerian**): Nama kementerian/lembaga tempat bertugas (contoh: `Inspektorat Jenderal`, `Kementerian Advokasi`).
  *Catatan khusus:* Untuk **Presiden Mahasiswa** dan **Wakil Presiden Mahasiswa**, kolom Kementerian dikosongkan agar website hanya menampilkan satu badge identitas.

### 2.2 Spreadsheet 2: Spreadsheet Poin (Tempat Apps Script Dideploy)
Spreadsheet ini memuat catatan kegiatan dan bobot poin keaktifan.
Buat tab dengan nama **`Poin`**.

Header pada baris ke-1 sheet `Poin`:
```
A: NIM
B: Tanggal
C: Kegiatan
D: Kategori
E: Poin
F: Keterangan
```
*Catatan format kolom:*
- Kolom `A` (**NIM**): NIM 10 digit pengurus yang bersangkutan.
- Kolom `B` (**Tanggal**): Tanggal pelaksanaan kegiatan (`YYYY-MM-DD`).
- Kolom `C` (**Kegiatan**): Nama kegiatan / tugas yang dijalankan.
- Kolom `D` (**Kategori**): Kategori kegiatan (contoh: `Pengawasan Sidang`, `Audit Kinerja`, `Edukasi Ormawa`, `Kehadiran Rutin`).
- Kolom `E` (**Poin**): Nilai angka poin keaktifan (contoh: `25`, `30`, `15`).
- Kolom `F` (**Keterangan**): Deskripsi atau catatan verifikasi peran.

Contoh data mentah dapat dilihat di folder `docs/sample/anggota.csv` dan `docs/sample/poin.csv`.

---

## 3. Menambahkan Kode ke Google Apps Script

1. Buka spreadsheet poin Anda (Spreadsheet 2).
2. Klik menu **Extensions (Ekstensi)** > **Apps Script**.
3. Hapus seluruh kode default di file `Code.gs`.
4. Buka file `docs/apps-script/Code.gs` dari proyek ini, lalu salin seluruh kodenya.
5. Tempel kode tersebut ke editor Apps Script.
6. Pada bagian paling atas kode, ganti nilai variabel `DB_ID` dengan ID Spreadsheet "DB web" Anda:
   ```javascript
   var DB_ID = "MASUKKAN_ID_SPREADSHEET_DB_WEB_DISINI";
   ```
7. Klik ikon **Save (Simpan)**.

---

## 4. Melakukan Deploy Web App

1. Di pojok kanan atas Apps Script, klik tombol biru **Deploy** > **New deployment**.
2. Klik ikon gerigi (Select type) di kiri, pilih **Web app**.
3. Isi konfigurasi sebagai berikut:
   - **Description**: `API Rekap Poin Itjen BEM PKN STAN v2`
   - **Execute as**: `Me (email anda)`
   - **Who has access**: `Anyone` *(Penting: pilih Anyone agar website frontend dapat memanggil endpoint ini tanpa perlu login Google)*.
4. Klik tombol **Deploy** dan berikan izin otorisasi akses spreadsheet jika diminta oleh Google.
5. Salin **Web App URL** yang dihasilkan (berawalan `https://script.google.com/macros/s/.../exec`).

---

## 5. Menghubungkan ke Website

1. Di root folder proyek website, buka file `.env` (atau duplikasi dari `.env.example`).
2. Masukkan URL Web App yang telah disalin:
   ```env
   PUBLIC_SHEETS_API_URL="https://script.google.com/macros/s/AKfycb.../exec"
   ```
3. Restart server pengembangan dengan `npm run dev` atau rebuild dengan `npm run build`.
4. Jika variabel `PUBLIC_SHEETS_API_URL` tidak diset atau kosong, website otomatis menjalankan **Mode Demo** yang membaca data tiruan dari `src/data/anggota.mock.json`.

---

## 6. Spesifikasi Kontrak API

### Endpoint GET
```
GET {PUBLIC_SHEETS_API_URL}?nim={NIM}&tgl={TANGGAL}&bln={BULAN}
```

**Parameter:**
- `nim`: 10 digit numerik NIM (contoh: `4112250209`)
- `tgl`: Angka tanggal lahir 1 - 31 (contoh: `16`)
- `bln`: Angka bulan lahir 1 - 12 (contoh: `6` untuk Juni)

### Respons Sukses (HTTP 200)
```json
{
  "success": true,
  "data": {
    "nim": "4112250209",
    "nama": "Arga Pratama Wijaya",
    "kementerian": "Inspektorat Jenderal",
    "jabatan": "Auditor Muda Bidang Kebijakan",
    "divisi": "D4 Akuntansi Sektor Publik",
    "fotoUrl": "",
    "targetPoin": 100,
    "totalPoin": 85,
    "tglLahir": "16 Juni",
    "poin": [
      {
        "tanggal": "2025-02-14",
        "kegiatan": "Pengawasan Pleno Rancangan Anggaran BEM PKN STAN",
        "kategori": "Pengawasan Sidang",
        "poin": 25,
        "keterangan": "Hadir penuh dan menyusun matriks telaah rekomendasi"
      }
    ]
  }
}
```

### Respons Gagal (HTTP 200)
```json
{
  "success": false,
  "message": "Data tidak ditemukan atau kombinasi NIM dan Tanggal Lahir tidak cocok."
}
```
Atau saat terkena rate-limiting:
```json
{
  "success": false,
  "message": "Terlalu banyak percobaan. Coba lagi dalam 15 menit."
}
```
