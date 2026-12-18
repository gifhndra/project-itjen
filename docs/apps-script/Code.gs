/**
 * BACKEND REKAP POIN ITJEN BEM PKN STAN (v2)
 * Menerima request GET: ?nim=...&tgl=...&bln=...
 * 
 * Sumber data:
 * 1. Spreadsheet "DB web" (ID diisi pada variabel DB_ID):
 *    Kolom: NPM | Nama | Program Studi | Jabatan | Tanggal Lahir | Kementerian
 * 2. Spreadsheet Poin (Active Spreadsheet tempat Apps Script berjalan):
 *    Tab: "Poin"
 *    Kolom: NIM | Tanggal | Kegiatan | Kategori | Poin | Keterangan
 */

// Ganti nilai DB_ID dengan ID spreadsheet "DB web" Anda
// Contoh ID: https://docs.google.com/spreadsheets/d/1A2B3C4D.../edit -> "1A2B3C4D..."
var DB_ID = "MASUKKAN_ID_SPREADSHEET_DB_WEB_DISINI";

var MAX_GAGAL = 5;        // Batas percobaan gagal per NIM
var KUNCI_DETIK = 900;    // Lama penguncian rate-limit (15 menit = 900 detik)
var PESAN_GAGAL = "Data tidak ditemukan atau kombinasi NIM dan Tanggal Lahir tidak cocok.";

var NAMA_BULAN = [
  "", "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Normalisasi teks tanggal lahir agar kebal terhadap variasi spasi / kapitalisasi
function normalisasiTglLahir_(val, tz) {
  if (val instanceof Date) {
    var d = val.getDate();
    var m = val.getMonth() + 1;
    return (d + " " + (NAMA_BULAN[m] || "")).toLowerCase().replace(/\s+/g, " ").trim();
  }
  return (val || "").toString().toLowerCase().replace(/\s+/g, " ").trim();
}

function tanggalKeTeks_(nilai, tz) {
  if (nilai instanceof Date) {
    return Utilities.formatDate(nilai, tz, "yyyy-MM-dd");
  }
  return nilai ? nilai.toString().trim() : "";
}

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var nim = (params.nim || "").toString().trim();
    var tglRaw = (params.tgl || "").toString().trim();
    var blnRaw = (params.bln || "").toString().trim();

    var tgl = parseInt(tglRaw, 10);
    var bln = parseInt(blnRaw, 10);

    // 1. Validasi input
    if (!/^\d{10}$/.test(nim) || isNaN(tgl) || tgl < 1 || tgl > 31 || isNaN(bln) || bln < 1 || bln > 12) {
      return jsonOut_({ success: false, message: PESAN_GAGAL });
    }

    // 2. Pembatas percobaan gagal (Rate Limiting via ScriptCache)
    var cache = CacheService.getScriptCache();
    var kunci = "gagal_" + nim;
    var gagal = Number(cache.get(kunci)) || 0;
    if (gagal >= MAX_GAGAL) {
      return jsonOut_({
        success: false,
        message: "Terlalu banyak percobaan. Coba lagi dalam 15 menit."
      });
    }

    // 3. Buka Spreadsheet sumber anggota ("DB web")
    var ssAnggota = null;
    if (DB_ID && DB_ID !== "MASUKKAN_ID_SPREADSHEET_DB_WEB_DISINI") {
      try {
        ssAnggota = SpreadsheetApp.openById(DB_ID);
      } catch (errOpen) {
        console.error("Gagal membuka spreadsheet DB_ID: " + errOpen);
      }
    }
    // Fallback bila DB_ID belum diisi atau berada dalam spreadsheet aktif
    if (!ssAnggota) {
      ssAnggota = SpreadsheetApp.getActiveSpreadsheet();
    }

    var sheetAnggota = ssAnggota.getSheetByName("DB web") || 
                       ssAnggota.getSheetByName("Anggota") || 
                       ssAnggota.getSheets()[0];

    // Spreadsheet aktif untuk tab Poin
    var ssPoin = SpreadsheetApp.getActiveSpreadsheet();
    var tz = ssPoin.getSpreadsheetTimeZone();
    var sheetPoin = ssPoin.getSheetByName("Poin");

    if (!sheetAnggota || !sheetPoin) {
      return jsonOut_({
        success: false,
        message: "Layanan database sedang disiapkan. Hubungi admin Itjen."
      });
    }

    // String tanggal pencocokan, misal: "16 juni", "20 juni"
    var targetTglTeks = (tgl + " " + NAMA_BULAN[bln]).toLowerCase().trim();

    // 4. Cari anggota di DB web
    // Kolom standar DB web: [0] NPM, [1] Nama, [2] Program Studi, [3] Jabatan, [4] Tanggal Lahir, [5] Kementerian
    var dataAnggota = sheetAnggota.getDataRange().getValues();
    var target = null;

    for (var i = 1; i < dataAnggota.length; i++) {
      var row = dataAnggota[i];
      var rowNpm = row[0] ? row[0].toString().trim() : "";
      var rowTgl = normalisasiTglLahir_(row[4], tz);

      if (rowNpm === nim && rowTgl === targetTglTeks) {
        var kementerian = row[5] ? row[5].toString().trim() : "";
        var jabatan = row[3] ? row[3].toString().trim() : "Anggota";
        var nama = row[1] ? row[1].toString().trim() : "";
        var prodi = row[2] ? row[2].toString().trim() : "";
        var rawFoto = row[6] ? row[6].toString().trim() : "";
        var fotoUrl = "";
        if (rawFoto) {
          fotoUrl = (rawFoto.indexOf("http") === 0 || rawFoto.indexOf("/") === 0)
            ? rawFoto
            : "/images/anggota/" + rawFoto;
        }

        // Format tanggal lahir untuk respons (misal "16 Juni")
        var tglLahirFormatted = tgl + " " + NAMA_BULAN[bln];

        target = {
          nim: rowNpm,
          nama: nama,
          kementerian: kementerian,
          jabatan: jabatan,
          divisi: prodi,
          fotoUrl: fotoUrl,
          targetPoin: 100,
          tglLahir: tglLahirFormatted
        };
        break;
      }
    }

    // Jika tidak ditemukan
    if (!target) {
      cache.put(kunci, String(gagal + 1), KUNCI_DETIK);
      return jsonOut_({ success: false, message: PESAN_GAGAL });
    }

    // Berhasil: reset hitungan gagal
    cache.remove(kunci);

    // 5. Ambil rincian kegiatan & akumulasi poin dari sheet "Poin"
    // Kolom: [0] NIM/NPM | [1] Tanggal | [2] Kegiatan | [3] Kategori | [4] Poin | [5] Keterangan
    var dataPoin = sheetPoin.getDataRange().getValues();
    var riwayat = [];
    var total = 0;

    for (var j = 1; j < dataPoin.length; j++) {
      var p = dataPoin[j];
      var pNim = p[0] ? p[0].toString().trim() : "";
      if (pNim !== nim) continue;

      var nilai = Number(p[4]) || 0;
      total += nilai;

      riwayat.push({
        tanggal: tanggalKeTeks_(p[1], tz),
        kegiatan: p[2] ? p[2].toString().trim() : "-",
        kategori: p[3] ? p[3].toString().trim() : "Umum",
        poin: nilai,
        keterangan: p[5] ? p[5].toString().trim() : "-"
      });
    }

    // Urutkan rincian poin berdasarkan tanggal terbaru
    riwayat.sort(function (a, b) {
      return new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime();
    });

    target.totalPoin = total;
    target.poin = riwayat;

    return jsonOut_({ success: true, data: target });

  } catch (err) {
    console.error("Kesalahan internal Apps Script: " + err);
    return jsonOut_({
      success: false,
      message: "Terjadi kesalahan pada server. Coba lagi nanti."
    });
  }
}
