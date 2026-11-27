@echo off
chcp 65001 >nul
echo ======================================================================
echo    ITJEN BEM PKN STAN - SCRIPT UPDATE OTOMATIS GITHUB & VERCEL
echo ======================================================================
echo.
echo [1/3] Memeriksa integritas kode (TypeScript & Astro)...
call npm run check
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Ditemukan kesalahan pada kode! Update dibatalkan demi keamanan.
    pause
    exit /b %errorlevel%
)

echo.
echo [2/3] Menyimpan semua perubahan lokal ke Git...
git add .
set /p pesan="Masukkan pesan pembaruan (tekan Enter untuk 'Pembaruan konten website'): "
if "%pesan%"=="" set pesan=Pembaruan konten website

git commit -m "%pesan%"

echo.
echo [3/3] Mengirim pembaruan ke GitHub & Menjalankan Auto-Deploy Vercel...
git push origin main
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Gagal mengirim ke GitHub. Periksa koneksi internet Anda.
    pause
    exit /b %errorlevel%
)

echo.
echo ======================================================================
echo    BERHASIL! Perubahan telah terkirim ke GitHub.
echo    Vercel sedang otomatis mengupdate https://itjenbempknstan.vercel.app
echo    Situs Anda akan aktif diperbarui secara online dalam 30-60 detik!
echo ======================================================================
echo.
pause
