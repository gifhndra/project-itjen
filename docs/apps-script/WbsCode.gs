/**
 * BACKEND WHISTLEBLOWING SYSTEM (WBS) ITJEN BEM PKN STAN
 * Menerima request POST dari pop-up formulir WBS website resmi Itjen:
 * 1. action: "uploadFile" -> Menyimpan lampiran bukti ke folder Google Drive WBS.
 * 2. action: "submitReport" -> Menyimpan seluruh isian laporan ke Google Spreadsheet.
 *
 * Cara Setup:
 * 1. Buka Google Spreadsheet baru / spreadsheet khusus penampung WBS.
 * 2. Klik Extensions > Apps Script, hapus kode lama, lalu tempel seluruh kode ini.
 * 3. (Opsional) Isi FOLDER_DRIVE_ID jika ingin mengarahkan lampiran ke folder Drive tertentu.
 *    Jika dibiarkan kosong, skrip otomatis membuat folder "Lampiran WBS BEM PKN STAN" di Drive Anda.
 * 4. Klik Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 * 5. Salin Web App URL dan simpan ke environment variable PUBLIC_WBS_API_URL (.env & Vercel).
 */

var SHEET_NAME = "Laporan WBS";
var FOLDER_DRIVE_ID = ""; // Opsional: ID Folder Google Drive tujuan penyimpanan bukti
var DEFAULT_FOLDER_NAME = "Lampiran WBS BEM PKN STAN";

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateRootFolder_() {
  if (FOLDER_DRIVE_ID && FOLDER_DRIVE_ID.trim() !== "") {
    return DriveApp.getFolderById(FOLDER_DRIVE_ID.trim());
  }
  var folders = DriveApp.getFoldersByName(DEFAULT_FOLDER_NAME);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(DEFAULT_FOLDER_NAME);
}

function getOrCreateTicketFolder_(ticketId) {
  var root = getOrCreateRootFolder_();
  var subName = ticketId || ("WBS-" + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd-HHmmss"));
  var existing = root.getFoldersByName(subName);
  if (existing.hasNext()) {
    return existing.next();
  }
  return root.createFolder(subName);
}

function getOrCreateWbsSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    var headers = [
      "Timestamp",
      "ID Tiket WBS",
      "Email Akun",
      "Nama (Optional)",
      "Kelas dan Prodi (Optional)",
      "NPM (Optional)",
      "Apa yang terjadi?",
      "Kapan peristiwa tersebut terjadi?",
      "Dimana peristiwa tersebut terjadi?",
      "Siapa saja yang terlibat peristiwa itu?",
      "Mengapa mereka melakukan peristiwa itu?",
      "Bagaimana peristiwa itu terjadi?",
      "Hal-hal lain yang ingin disampaikan",
      "No Handphone",
      "Bukti Pengaduan"
    ];
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight("bold")
      .setBackground("#19485F")
      .setFontColor("#FFFFFF");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doGet() {
  return jsonOut_({
    success: true,
    service: "WBS API Inspektorat Jenderal BEM PKN STAN",
    status: "online"
  });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonOut_({ success: false, message: "Payload kosong." });
    }

    var payload = JSON.parse(e.postData.contents);
    var action = payload.action || "submitReport";

    // 1. Unggah berkas bukti ke Google Drive (1 berkas per panggilan agar aman dari batas 50MB)
    if (action === "uploadFile") {
      var ticketId = (payload.ticketId || "").toString().trim();
      var fileName = (payload.fileName || "bukti-wbs").toString().trim();
      var mimeType = (payload.mimeType || "application/octet-stream").toString().trim();
      var base64Data = (payload.base64Data || "").toString();

      if (!base64Data) {
        return jsonOut_({ success: false, message: "Data berkas kosong." });
      }

      var bytes = Utilities.base64Decode(base64Data);
      // Batas 10 MB per berkas
      if (bytes.length > 10 * 1024 * 1024) {
        return jsonOut_({ success: false, message: "Ukuran berkas melebihi batas maksimal 10 MB." });
      }

      var blob = Utilities.newBlob(bytes, mimeType, fileName);
      var folder = getOrCreateTicketFolder_(ticketId);
      var createdFile = folder.createFile(blob);

      return jsonOut_({
        success: true,
        fileName: createdFile.getName(),
        fileUrl: createdFile.getUrl(),
        folderUrl: folder.getUrl()
      });
    }

    // 2. Simpan laporan lengkap ke Google Spreadsheet
    if (action === "submitReport") {
      var data = payload.data || {};
      var requiredKeys = [
        "nama",
        "kelasProdi",
        "npm",
        "apa",
        "kapan",
        "dimana",
        "siapa",
        "mengapa",
        "bagaimana",
        "noHp"
      ];

      for (var i = 0; i < requiredKeys.length; i++) {
        var val = (data[requiredKeys[i]] || "").toString().trim();
        if (!val) {
          return jsonOut_({
            success: false,
            message: "Seluruh pertanyaan bertanda wajib (*) harus diisi."
          });
        }
      }

      var fileUrls = Array.isArray(data.buktiUrls) ? data.buktiUrls : [];
      if (fileUrls.length === 0) {
        return jsonOut_({
          success: false,
          message: "Bukti Pengaduan wajib dilampirkan minimal 1 berkas."
        });
      }

      var lock = LockService.getScriptLock();
      lock.waitLock(15000);
      try {
        var sheet = getOrCreateWbsSheet_();
        var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() || "Asia/Jakarta";
        var timestamp = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd HH:mm:ss");
        var reportTicket = (payload.ticketId || ("WBS-" + Utilities.formatDate(new Date(), tz, "yyyyMMdd-HHmmss"))).toString().trim();

        var buktiText = fileUrls.join("\n");
        if (data.folderUrl) {
          buktiText = "Folder Drive: " + data.folderUrl + "\n\n" + buktiText;
        }

        sheet.appendRow([
          timestamp,
          reportTicket,
          (data.email || "-").toString().trim(),
          (data.nama || "-").toString().trim(),
          (data.kelasProdi || "-").toString().trim(),
          (data.npm || "-").toString().trim(),
          (data.apa || "").toString().trim(),
          (data.kapan || "").toString().trim(),
          (data.dimana || "").toString().trim(),
          (data.siapa || "").toString().trim(),
          (data.mengapa || "").toString().trim(),
          (data.bagaimana || "").toString().trim(),
          (data.lainnya || "-").toString().trim(),
          (data.noHp || "").toString().trim(),
          buktiText
        ]);

        return jsonOut_({
          success: true,
          ticketId: reportTicket
        });
      } finally {
        lock.releaseLock();
      }
    }

    return jsonOut_({ success: false, message: "Aksi tidak dikenali." });
  } catch (err) {
    console.error("Kesalahan WbsCode.gs: " + err);
    return jsonOut_({
      success: false,
      message: "Terjadi kesalahan saat menyimpan laporan WBS: " + err.message
    });
  }
}
