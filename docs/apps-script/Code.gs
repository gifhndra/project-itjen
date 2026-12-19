/**
 * BACKEND REKAP POIN ITJEN BEM PKN STAN (v3)
 * Menerima request GET: ?nim=...&tgl=...&bln=...
 * 
 * Sumber data (dalam satu spreadsheet "DB web" atau terpisah via DB_ID):
 * 1. Sheet anggota ("Sheet1" / "DB web" / "Anggota"):
 *    Header dideteksi otomatis: NPM/NIM, Nama, Program Studi, Jabatan, Tanggal Lahir, Kementerian, foto
 * 2. Sheet "Poin":
 *    Header dideteksi otomatis: NIM/NPM, Nama (opsional), Poin Akhir / Poin
 */

// ID spreadsheet "DB web"
var DB_ID = "116jQVI8cMpKG69P8Awt4dovOXtT3hk_k7jwD6N6vjbc";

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
function normalisasiTglLahir_(val) {
  if (val instanceof Date) {
    var d = val.getDate();
    var m = val.getMonth() + 1;
    return (d + " " + (NAMA_BULAN[m] || "")).toLowerCase().replace(/\s+/g, " ").trim();
  }
  return (val || "").toString().toLowerCase().replace(/\s+/g, " ").trim();
}

function cariKolom_(headers, kandidat, fallbackIndex) {
  for (var i = 0; i < headers.length; i++) {
    var h = (headers[i] || "").toString().toLowerCase().trim();
    for (var k = 0; k < kandidat.length; k++) {
      if (h === kandidat[k]) return i;
    }
  }
  return fallbackIndex;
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

    // 3. Buka Spreadsheet sumber ("DB web")
    var ssAnggota = null;
    if (DB_ID && DB_ID !== "MASUKKAN_ID_SPREADSHEET_DB_WEB_DISINI") {
      try {
        ssAnggota = SpreadsheetApp.openById(DB_ID);
      } catch (errOpen) {
        console.error("Gagal membuka spreadsheet DB_ID: " + errOpen);
      }
    }
    if (!ssAnggota) {
      ssAnggota = SpreadsheetApp.getActiveSpreadsheet();
    }

    var sheetAnggota = ssAnggota.getSheetByName("DB web") ||
                       ssAnggota.getSheetByName("Anggota") ||
                       ssAnggota.getSheetByName("Sheet1") ||
                       ssAnggota.getSheets()[0];

    var ssPoin = SpreadsheetApp.getActiveSpreadsheet();
    var sheetPoin = ssPoin.getSheetByName("Poin") || ssAnggota.getSheetByName("Poin");

    if (!sheetAnggota || !sheetPoin) {
      return jsonOut_({
        success: false,
        message: "Layanan database sedang disiapkan. Hubungi admin Itjen."
      });
    }

    // String tanggal pencocokan, misal: "16 juni", "20 juni"
    var targetTglTeks = (tgl + " " + NAMA_BULAN[bln]).toLowerCase().trim();

    // 4. Cari anggota di DB web (deteksi kolom otomatis dari header baris 1)
    var dataAnggota = sheetAnggota.getDataRange().getValues();
    var headersAnggota = dataAnggota[0] || [];
    var colNpm = cariKolom_(headersAnggota, ["npm", "nim"], 2);
    var colNama = cariKolom_(headersAnggota, ["nama"], 1);
    var colProdi = cariKolom_(headersAnggota, ["program studi", "prodi"], 3);
    var colJabatan = cariKolom_(headersAnggota, ["jabatan"], 4);
    var colTgl = cariKolom_(headersAnggota, ["tanggal lahir", "tgl lahir"], 5);
    var colKementerian = cariKolom_(headersAnggota, ["kementerian"], 6);
    var colFoto = cariKolom_(headersAnggota, ["foto", "fotourl", "foto_url"], 9);

    var target = null;

    for (var i = 1; i < dataAnggota.length; i++) {
      var row = dataAnggota[i];
      var rowNpm = row[colNpm] ? row[colNpm].toString().trim() : "";
      var rowTgl = normalisasiTglLahir_(row[colTgl]);

      if (rowNpm === nim && rowTgl === targetTglTeks) {
        var kementerian = row[colKementerian] ? row[colKementerian].toString().trim() : "";
        var jabatan = row[colJabatan] ? row[colJabatan].toString().trim() : "Anggota";
        var nama = row[colNama] ? row[colNama].toString().trim() : "";
        var prodi = row[colProdi] ? row[colProdi].toString().trim() : "";
        var rawFoto = row[colFoto] ? row[colFoto].toString().trim() : "";
        var fotoUrl = "";
        if (rawFoto && rawFoto !== "#N/A") {
          fotoUrl = (rawFoto.indexOf("http") === 0 || rawFoto.indexOf("/") === 0)
            ? rawFoto
            : "/images/anggota/" + rawFoto;
        }

        target = {
          nim: rowNpm,
          nama: nama,
          kementerian: kementerian,
          jabatan: jabatan,
          divisi: prodi,
          fotoUrl: fotoUrl,
          targetPoin: 100,
          tglLahir: tgl + " " + NAMA_BULAN[bln]
        };
        break;
      }
    }

    if (!target) {
      cache.put(kunci, String(gagal + 1), KUNCI_DETIK);
      return jsonOut_({ success: false, message: PESAN_GAGAL });
    }

    cache.remove(kunci);

    // 5. Ambil total poin dari sheet "Poin"
    // Mendukung format ringkas (NIM | Nama | ... | Poin Akhir) maupun format lama
    var dataPoin = sheetPoin.getDataRange().getValues();
    var headersPoin = dataPoin[0] || [];
    var colPoinNim = cariKolom_(headersPoin, ["nim", "npm"], 0);
    var colPoinNilai = cariKolom_(headersPoin, ["poin akhir", "poin", "total poin"], 1);

    var total = 0;
    for (var j = 1; j < dataPoin.length; j++) {
      var p = dataPoin[j];
      var pNim = p[colPoinNim] ? p[colPoinNim].toString().trim() : "";
      if (pNim !== nim) continue;
      total += Number(p[colPoinNilai]) || 0;
    }

    target.totalPoin = total;
    target.poin = ambilRiwayatSync_(ssAnggota, target.kementerian, target.nama);

    return jsonOut_({ success: true, data: target });

  } catch (err) {
    console.error("Kesalahan internal Apps Script: " + err);
    return jsonOut_({
      success: false,
      message: "Terjadi kesalahan pada server. Coba lagi nanti."
    });
  }
}

function normNama_(s) {
  return (s || "").toString().toLowerCase().replace(/[.,'"`\-]/g, " ").replace(/\s+/g, " ").trim();
}

function namaCocok_(a, b) {
  var na = normNama_(a);
  var nb = normNama_(b);
  if (!na || !nb) return false;
  return na === nb || na.indexOf(nb) === 0 || nb.indexOf(na) === 0;
}

function poinKeterlambatan_(status) {
  var s = (status || "").toString().toLowerCase().trim();
  if (!s || s === "-" || s.indexOf("#") === 0) return null;
  if (s.indexOf("tidak hadir") !== -1) return -20;
  if (s.indexOf(">30") !== -1 || s.indexOf("> 30") !== -1) return -15;
  if (s.indexOf("15-30") !== -1 || s.indexOf("15 - 30") !== -1) return -10;
  if (s.indexOf("<15") !== -1 || s.indexOf("< 15") !== -1) return -5;
  return 0;
}

function ambilRiwayatSync_(ss, kementerian, nama) {
  var riwayat = [];
  var allTabs = [
    "Sync_Kepemudaan",
    "Sync_Kemenkeu",
    "Sync_Kominfo",
    "Sync_KMB",
    "Sync_PSDM",
    "Sync_ITJEN",
    "Sync_PK"
  ];

  // Prioritaskan tab sesuai kementerian, lalu fallback ke semua tab lain (mis. Bendahara di Sync_Kemenkeu)
  var k = (kementerian || "").toLowerCase();
  var tabMap = [
    { match: "kepemudaan", tab: "Sync_Kepemudaan" },
    { match: "keuangan", tab: "Sync_Kemenkeu" },
    { match: "kominfo", tab: "Sync_Kominfo" },
    { match: "komunikasi", tab: "Sync_Kominfo" },
    { match: "minat", tab: "Sync_KMB" },
    { match: "psdm", tab: "Sync_PSDM" },
    { match: "pengembangan sumber daya", tab: "Sync_PSDM" },
    { match: "inspektorat", tab: "Sync_ITJEN" },
    { match: "pendidikan", tab: "Sync_PK" }
  ];

  var orderedTabs = [];
  for (var t = 0; t < tabMap.length; t++) {
    if (k.indexOf(tabMap[t].match) !== -1 && orderedTabs.indexOf(tabMap[t].tab) === -1) {
      orderedTabs.push(tabMap[t].tab);
    }
  }
  for (var a = 0; a < allTabs.length; a++) {
    if (orderedTabs.indexOf(allTabs[a]) === -1) {
      orderedTabs.push(allTabs[a]);
    }
  }

  for (var idx = 0; idx < orderedTabs.length; idx++) {
    var sheetSync = ss.getSheetByName(orderedTabs[idx]);
    if (!sheetSync) continue;

    var vals = sheetSync.getDataRange().getValues();
    if (!vals || vals.length < 2) continue;

    var hdr0 = vals[0] || [];
    var ketFound = false;
    var jarFound = false;

    // 1. Blok Keterlambatan (mulai kolom H / index 7)
    var keterlambatanEnd = Math.min(hdr0.length, 17);
    for (var c = 9; c < keterlambatanEnd; c++) {
      var hText = (hdr0[c] || "").toString().toLowerCase().trim();
      if (!hText || hText.indexOf("total") !== -1 || hText === "poin" || hText.indexOf("#") === 0) {
        keterlambatanEnd = c;
        break;
      }
    }
    for (var r = 1; r < vals.length; r++) {
      var row = vals[r];
      if (!namaCocok_(row[7], nama)) continue;
      ketFound = true;
      for (var col = 9; col < keterlambatanEnd; col++) {
        var agenda = (hdr0[col] || "").toString().trim();
        if (!agenda || agenda === "...") continue;
        var statusVal = row[col];
        var pVal = poinKeterlambatan_(statusVal);
        if (pVal !== null) {
          riwayat.push({
            tanggal: "-",
            kegiatan: agenda,
            kategori: "Keterlambatan",
            poin: pVal,
            keterangan: "Status: " + statusVal.toString().trim()
          });
        }
      }
      break;
    }

    // 2. Blok Jarkoman (mulai kolom S / index 18)
    var jarkomanEnd = hdr0.length;
    for (var jc = 21; jc < hdr0.length; jc++) {
      var jh = (hdr0[jc] || "").toString().toLowerCase().trim();
      if (jh.indexOf("total") !== -1 || jh.indexOf("#") === 0) {
        jarkomanEnd = jc;
        break;
      }
    }
    for (var jr = 1; jr < vals.length; jr++) {
      var jrow = vals[jr];
      if (!namaCocok_(jrow[19], nama)) continue;
      jarFound = true;
      for (var jcol = 21; jcol < jarkomanEnd; jcol++) {
        var jAgenda = (hdr0[jcol] || "").toString().trim();
        if (!jAgenda) continue;
        var jVal = jrow[jcol];
        if (jVal === false || (typeof jVal === "string" && jVal.toUpperCase() === "FALSE")) {
          riwayat.push({
            tanggal: "-",
            kegiatan: jAgenda,
            kategori: "Jarkoman",
            poin: -1,
            keterangan: "Tidak react di kegiatan " + jAgenda
          });
        }
      }
      break;
    }

    // Jika anggota sudah ditemukan di tab ini, hentikan pencarian ke tab lain
    if (ketFound || jarFound) break;
  }

  return riwayat;
}
