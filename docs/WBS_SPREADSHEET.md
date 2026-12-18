# PANDUAN SETUP BACKEND WBS (GOOGLE SPREADSHEET & DRIVE)

Dokumen ini menjelaskan cara menghubungkan formulir pop-up **Whistleblowing System (WBS)** langsung ke Google Spreadsheet dan Google Drive milik Inspektorat Jenderal BEM PKN STAN agar pelapor dapat mengisi formulir, mengunggah bukti (maks. 5 file @ 10 MB), dan mengirim laporan langsung di dalam pop-up tanpa berpindah tab.

---

## 1. Membuat Spreadsheet Penampung Laporan WBS
1. Buka Google Drive akun resmi / admin WBS Itjen, buat **Google Spreadsheet** baru (misal beri nama: `Rekap Laporan WBS Itjen`).
   > **PENTING**: Pastikan Spreadsheet ini tetap **Privat / Hanya Pengurus Berwenang** (jangan *Publish to Web* atau bagikan ke publik).
2. *(Opsional)* Jika ingin berkas bukti pengaduan disimpan ke folder Drive tertentu, buat folder di Google Drive lalu salin **Folder ID**-nya (bagian akhir URL folder: `https://drive.google.com/drive/folders/ID_FOLDER`).

---

## 2. Memasang Google Apps Script (`WbsCode.gs`)
1. Di Spreadsheet tersebut, klik menu **Extensions (Ekstensi)** > **Apps Script**.
2. Hapus seluruh kode bawaan di `Code.gs`.
3. Salin seluruh isi dari [WbsCode.gs](file:///d:/STAN/Organisasi/Projek%20Website/project%20Itjen/docs/apps-script/WbsCode.gs) dan tempelkan ke editor Apps Script.
4. *(Opsional)* Jika memiliki ID folder Drive khusus, isi variabel `FOLDER_DRIVE_ID`. Jika dibiarkan kosong, sistem otomatis membuat folder `Lampiran WBS BEM PKN STAN` di Google Drive Anda.
5. Klik ikon **Save (Simpan)**.

---

## 3. Deploy Web App
1. Klik **Deploy** > **New deployment**.
2. Pada **Select type**, pilih **Web app**.
3. Isi pengaturan berikut:
   - **Description**: `Backend WBS Pop-up Itjen BEM PKN STAN`
   - **Execute as**: `Me (email Anda)` *(agar file masuk ke Drive & Spreadsheet Anda tanpa pelapor perlu izin edit)*
   - **Who has access**: `Anyone` *(wajib Anyone agar website dapat mengirim data `fetch POST`)*
4. Klik **Deploy** dan berikan izin akses Drive & Spreadsheet saat diminta Google.
5. Salin **Web App URL** (berawalan `https://script.google.com/macros/s/.../exec`).

---

## 4. Menghubungkan ke Website & Vercel
1. Untuk pengembangan lokal, tambahkan ke file `.env`:
   ```env
   PUBLIC_WBS_API_URL="https://script.google.com/macros/s/AKfycb.../exec"
   ```
2. Untuk website live di Vercel:
   - Buka Dashboard Project Vercel Anda > **Settings** > **Environment Variables**.
   - Tambahkan variable **`PUBLIC_WBS_API_URL`** dengan nilai Web App URL tersebut (centang **Production** & **Preview**).
   - Lakukan **Redeploy** pada deployment terbaru agar variabel aktif.
