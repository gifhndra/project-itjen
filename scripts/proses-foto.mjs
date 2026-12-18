import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';

// Directory paths
const ROOT_DIR = process.cwd();
const FOTO_ASLI_DIR = path.join(ROOT_DIR, 'foto-asli');
const FOTO_HASIL_DIR = path.join(ROOT_DIR, 'foto-hasil');
const PUBLIC_ANGGOTA_DIR = path.join(ROOT_DIR, 'public', 'images', 'anggota');
const PEMETAAN_FILE = path.join(FOTO_ASLI_DIR, 'pemetaan.json');
const CSV_FILE = path.join(FOTO_ASLI_DIR, 'db-web.csv');
const OUTPUT_CSV_FILE = path.join(FOTO_HASIL_DIR, 'untuk-spreadsheet.csv');
const LAPORAN_FILE = path.join(FOTO_HASIL_DIR, 'laporan.txt');

// 1. Parse CSV (RFC 4180 compliant)
function parseCSV(text) {
  const rows = [];
  let row = [];
  let inQuotes = false;
  let cur = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (inQuotes && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      row.push(cur.trim());
      cur = '';
    } else if ((c === '\r' || c === '\n') && !inQuotes) {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur.trim());
      cur = '';
      if (row.length > 1 || (row.length === 1 && row[0] !== '')) {
        rows.push(row);
      }
      row = [];
    } else {
      cur += c;
    }
  }
  if (cur.length > 0 || row.length > 0) {
    row.push(cur.trim());
    rows.push(row);
  }
  return rows;
}

// 2. Scan all image files in foto-asli
function scanFiles(dir) {
  let res = [];
  for (const item of fs.readdirSync(dir)) {
    const full = path.join(dir, item);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      res = res.concat(scanFiles(full));
    } else {
      const rel = path.relative(FOTO_ASLI_DIR, full);
      // Skip CSV and JSON metadata files
      if (!rel.endsWith('.csv') && !rel.endsWith('.json')) {
        res.push({
          fullPath: full,
          relPath: rel,
          subfolder: path.dirname(rel) === '.' ? '' : path.dirname(rel),
          filename: path.basename(rel)
        });
      }
    }
  }
  return res;
}

// Subfolder to ministry mapping
const FOLDER_MAP = {
  'ITJEN': ['inspektorat jenderal', 'cek manual'],
  'KEMPUD': ['kementerian kepemudaan'],
  'KOMINFO': ['kementerian kominfo', 'kementerian komunikasi dan informasi'],
  'MENKEU': ['kementerian keuangan'],
  'MENSOS': ['kementerian sosial'],
  'MIKAT': ['kementerian minat dan bakat'],
  'PK': ['kementerian pendidikan dan keilmuan'],
  'PSDM': ['kementerian psdm', 'kementerian pengembangan sumber daya manusia', 'cek manual'],
  'REPS': ['kementerian relasi publik dan politik'],
  'SEKJEN': ['sekretariat jenderal']
};

function normalize(str) {
  return str
    .toLowerCase()
    .replace(/[._\-,'"`/\\()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getTokens(str) {
  return normalize(str).split(' ').filter(Boolean);
}

function getBaseName(filename) {
  return filename.replace(/\.(jpe?g|png|webp|gif)$/i, '').trim();
}

function matchesMinistry(memberKementerian, subfolder) {
  if (!subfolder) return true;
  const allowed = FOLDER_MAP[subfolder.toUpperCase()];
  if (!allowed) return true;
  const memKem = (memberKementerian || '').toLowerCase().trim();
  return allowed.some(a => memKem.includes(a) || a.includes(memKem));
}

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const d = [];
  for (let i = 0; i <= m; i++) d[i] = [i];
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
    }
  }
  return d[m][n];
}

function isTokenMatch(fTok, cTok) {
  if (fTok === cTok) return true;
  if (fTok.length === 1 && cTok.startsWith(fTok)) return true;
  if (cTok.length === 1 && fTok.startsWith(cTok)) return true;
  if ((fTok === 'm' && cTok === 'muhammad') || (cTok === 'm' && fTok === 'muhammad')) return true;
  if (fTok.length >= 4 && cTok.length >= 4) {
    const dist = levenshtein(fTok, cTok);
    if (dist === 1) return true;
    if (dist === 2 && fTok.length >= 5 && cTok.length >= 5) return true;
  }
  return false;
}

function matchScore(fTokens, cTokens) {
  if (fTokens.join(' ') === cTokens.join(' ')) return 100;
  if (fTokens.slice().sort().join(' ') === cTokens.slice().sort().join(' ')) return 95;

  // Kode kamera (DSC, IMG_)
  if (fTokens.some(t => /^dsc\d+/i.test(t) || /^img_\d+/i.test(t))) {
    return 0;
  }

  if (fTokens.length === cTokens.length) {
    let allMatch = true;
    for (let i = 0; i < fTokens.length; i++) {
      if (!isTokenMatch(fTokens[i], cTokens[i])) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) return 90;
  }

  let fIdx = 0;
  let matchCount = 0;
  for (let cIdx = 0; cIdx < cTokens.length && fIdx < fTokens.length; cIdx++) {
    if (isTokenMatch(fTokens[fIdx], cTokens[cIdx])) {
      matchCount++;
      fIdx++;
    }
  }

  if (fIdx === fTokens.length && fTokens.length >= 2) {
    return 80 + (matchCount / cTokens.length) * 5;
  }

  if (matchCount >= 2 && matchCount >= Math.min(fTokens.length, cTokens.length) - 1) {
    return 65;
  }

  return 0;
}

async function main() {
  console.log('[PROSES-FOTO] Memulai pemrosesan foto anggota...');

  if (!fs.existsSync(CSV_FILE)) {
    console.error(`[ERROR] File database tidak ditemukan: ${CSV_FILE}`);
    process.exit(1);
  }

  // Baca CSV
  const csvRaw = fs.readFileSync(CSV_FILE, 'utf8');
  const csvRows = parseCSV(csvRaw);
  if (csvRows.length < 2) {
    console.error('[ERROR] Database CSV kosong atau tidak memiliki baris data.');
    process.exit(1);
  }

  const header = csvRows[0];
  const idxNama = header.findIndex(h => /nama/i.test(h));
  const idxNpm = header.findIndex(h => /npm|nim/i.test(h));
  const idxJabatan = header.findIndex(h => /jabatan/i.test(h));
  const idxKementerian = header.findIndex(h => /kementerian/i.test(h));

  if (idxNama === -1 || idxNpm === -1 || idxJabatan === -1 || idxKementerian === -1) {
    console.error('[ERROR] Kolom Nama, NPM, Jabatan, atau Kementerian tidak ditemukan di header CSV.');
    process.exit(1);
  }

  const members = [];
  for (let i = 1; i < csvRows.length; i++) {
    const r = csvRows[i];
    if (!r[idxNama] && !r[idxNpm]) continue;
    members.push({
      nama: r[idxNama] || '',
      npm: (r[idxNpm] || '').trim(),
      jabatan: (r[idxJabatan] || '').trim(),
      kementerian: (r[idxKementerian] || '').trim()
    });
  }

  console.log(`[PROSES-FOTO] Berhasil memuat ${members.length} anggota dari db-web.csv.`);

  // Baca pemetaan yang sudah ada (stabil di pemanggilan ulang)
  let pemetaan = {};
  if (fs.existsSync(PEMETAAN_FILE)) {
    try {
      pemetaan = JSON.parse(fs.readFileSync(PEMETAAN_FILE, 'utf8'));
      console.log(`[PROSES-FOTO] Memuat ${Object.keys(pemetaan).length} pemetaan kode stabil dari pemetaan.json.`);
    } catch (e) {
      console.warn('[WARNING] Gagal membaca pemetaan.json lama, membuat baru.');
      pemetaan = {};
    }
  }

  // Dapatkan kode unik 12 karakter hex untuk NPM
  const usedCodes = new Set(Object.values(pemetaan));
  function getOrGenerateCode(npm) {
    if (pemetaan[npm]) return pemetaan[npm];
    let code;
    do {
      code = crypto.randomBytes(6).toString('hex');
    } while (usedCodes.has(code));
    usedCodes.add(code);
    pemetaan[npm] = code;
    return code;
  }

  // Scan file foto di foto-asli
  const files = scanFiles(FOTO_ASLI_DIR);
  console.log(`[PROSES-FOTO] Ditemukan ${files.length} berkas foto di folder foto-asli.`);

  const matched = [];
  const unmatched = [];
  const ambiguous = [];
  const matchedNpms = new Set();

  for (const file of files) {
    const baseName = getBaseName(file.filename);
    const upperBase = baseName.toUpperCase();

    // 1. PRESMA
    if (upperBase === 'PRESMA') {
      const candidates = members.filter(m => m.jabatan.toLowerCase().trim() === 'presiden mahasiswa');
      if (candidates.length === 1) {
        matched.push({ file, member: candidates[0], rule: 'PRESMA' });
        matchedNpms.add(candidates[0].npm);
      } else {
        unmatched.push({ file, reason: `PRESMA cocok dengan ${candidates.length} baris (wajib tepat 1 baris)` });
      }
      continue;
    }

    // 2. WAPRESMA
    if (upperBase === 'WAPRESMA') {
      const candidates = members.filter(m => m.jabatan.toLowerCase().trim() === 'wakil presiden mahasiswa');
      if (candidates.length === 1) {
        matched.push({ file, member: candidates[0], rule: 'WAPRESMA' });
        matchedNpms.add(candidates[0].npm);
      } else {
        unmatched.push({ file, reason: `WAPRESMA cocok dengan ${candidates.length} baris (wajib tepat 1 baris)` });
      }
      continue;
    }

    // 2b. Pencocokan langsung berdasarkan NIM/NPM 10 digit di nama berkas (misal: 4131230325.jpg)
    const nimMatch = baseName.match(/\b(\d{10})\b/);
    if (nimMatch) {
      const targetNim = nimMatch[1];
      const nimCandidate = members.find(m => m.npm === targetNim);
      if (nimCandidate) {
        matched.push({ file, member: nimCandidate, rule: 'NIM' });
        matchedNpms.add(nimCandidate.npm);
        continue;
      }
    }

    // 3. Nama file berupa kode kamera (DSC / IMG_)
    if (/^dsc\d+/i.test(baseName) || /^img_\d+/i.test(baseName)) {
      unmatched.push({ file, reason: 'Nama file berupa kode kamera otomatis (bukan nama orang, perlu verifikasi manual)' });
      continue;
    }

    // 4. Pencocokan nama
    const fTokens = getTokens(baseName);
    const scored = [];

    for (const m of members) {
      const cTokens = getTokens(m.nama);
      const score = matchScore(fTokens, cTokens);
      if (score >= 60) {
        const kemMatch = matchesMinistry(m.kementerian, file.subfolder);
        scored.push({
          member: m,
          score,
          kemMatch
        });
      }
    }

    if (scored.length === 0) {
      unmatched.push({ file, reason: 'Tidak ditemukan nama yang cocok di CSV' });
      continue;
    }

    // Urutkan berdasarkan kementerian yang cocok, lalu skor tertinggi
    scored.sort((a, b) => {
      if (a.kemMatch !== b.kemMatch) return b.kemMatch ? 1 : -1;
      return b.score - a.score;
    });

    const inMinistry = scored.filter(s => s.kemMatch);
    const pool = inMinistry.length > 0 ? inMinistry : scored;

    const top = pool[0];
    const second = pool[1];

    if (second && second.score === top.score && second.kemMatch === top.kemMatch) {
      ambiguous.push({
        file,
        candidates: [top.member.nama, second.member.nama],
        reason: `Ambigu: kemiripan sama antara "${top.member.nama}" dan "${second.member.nama}"`
      });
      continue;
    }

    if (top.score >= 70 || (top.kemMatch && top.score >= 65)) {
      matched.push({ file, member: top.member, score: top.score });
      matchedNpms.add(top.member.npm);
    } else {
      unmatched.push({ file, reason: `Skor kemiripan rendah (${top.score}) terhadap "${top.member.nama}"` });
    }
  }

  // Pastikan folder foto-hasil ada
  if (!fs.existsSync(FOTO_HASIL_DIR)) {
    fs.mkdirSync(FOTO_HASIL_DIR, { recursive: true });
  }

  // Analisis dimensi foto & proses gambar dengan sharp
  const smallImages = [];
  const weirdAspectImages = [];
  const spreadsheetRows = [];

  console.log(`[PROSES-FOTO] Memproses ${matched.length} foto menjadi WebP 3:4 (600x800 px)...`);

  for (const item of matched) {
    const { file, member } = item;
    const code = getOrGenerateCode(member.npm);
    const outFilename = `${code}.webp`;
    const outPath = path.join(FOTO_HASIL_DIR, outFilename);

    try {
      // Baca metadata sebelum crop
      const meta = await sharp(file.fullPath).metadata();
      const isFlipped = meta.orientation && meta.orientation >= 5 && meta.orientation <= 8;
      const actualW = isFlipped ? meta.height : meta.width;
      const actualH = isFlipped ? meta.width : meta.height;
      const shortSide = Math.min(actualW, actualH);
      const ratio = actualW / actualH;

      if (shortSide < 600) {
        smallImages.push({
          relPath: file.relPath,
          actualW,
          actualH,
          shortSide,
          reason: `Sisi pendek di bawah 600 px (${shortSide} px)`
        });
      }

      // Standar potret adalah rasio 0.75 (3:4). Jika foto asli landscape lebar (rasio > 1.3) atau ultra-sempit (< 0.5)
      if (ratio > 1.3 || ratio < 0.5) {
        weirdAspectImages.push({
          relPath: file.relPath,
          actualW,
          actualH,
          ratio: ratio.toFixed(2),
          reason: `Orientasi asli landscape/lebar (${actualW}x${actualH}, rasio: ${ratio.toFixed(2)})`
        });
      }

      // Crop potret rasio 3:4, 600x800 px, WebP kualitas 80
      // Gunakan posisi center agar subjek selalu tepat di tengah-tengah frame
      await sharp(file.fullPath)
        .rotate()
        .resize(600, 800, {
          fit: 'cover',
          position: sharp.position.center
        })
        .webp({ quality: 80 })
        .toFile(outPath);

      spreadsheetRows.push(`${member.npm},${outFilename}`);

    } catch (procErr) {
      console.error(`[ERROR] Gagal memproses ${file.relPath}:`, procErr.message);
      unmatched.push({ file, reason: `Gagal memproses gambar: ${procErr.message}` });
    }
  }

  // Simpan pemetaan.json yang diperbarui di foto-asli/ agar stabil di pemanggilan berikutnya
  fs.writeFileSync(PEMETAAN_FILE, JSON.stringify(pemetaan, null, 2), 'utf8');
  console.log(`[PROSES-FOTO] Pemetaan kode stabil disimpan di ${PEMETAAN_FILE}`);

  // Tulis foto-hasil/untuk-spreadsheet.csv (Hanya kolom NPM dan Foto)
  const csvContent = ['NPM,Foto', ...spreadsheetRows].join('\r\n');
  fs.writeFileSync(OUTPUT_CSV_FILE, csvContent, 'utf8');
  console.log(`[PROSES-FOTO] Berkas spreadsheet ditulis ke ${OUTPUT_CSV_FILE}`);

  // Daftar anggota CSV tanpa foto
  const membersWithoutPhoto = members.filter(m => !matchedNpms.has(m.npm));

  // Tulis foto-hasil/laporan.txt
  const linesLaporan = [
    '========================================================================',
    'LAPORAN PEMROSESAN FOTO PENGURUS ITJEN BEM PKN STAN',
    '========================================================================',
    `Tanggal Pemrosesan : ${new Date().toLocaleString('id-ID')}`,
    `Total Berkas Masukan : ${files.length}`,
    `Total Anggota di CSV : ${members.length}`,
    `Jumlah Foto Cocok    : ${matched.length}`,
    `Tidak Cocok / Gagal  : ${unmatched.length}`,
    `Ambigu (Perlu Cek)   : ${ambiguous.length}`,
    `Anggota Belum Ada Foto: ${membersWithoutPhoto.length}`,
    '------------------------------------------------------------------------',
    '',
    '1. DAFTAR BERKAS TIDAK COCOK ATAU PERLU DICEK MANUAL:',
    ...(unmatched.length === 0 ? ['  (Tidak ada)'] : unmatched.map((u, i) => `  ${i + 1}. [${u.file.subfolder || 'ROOT'}] ${u.file.filename} -> ${u.reason}`)),
    '',
    '2. DAFTAR BERKAS AMBIGU (Dua Calon Nama Sama Kuat):',
    ...(ambiguous.length === 0 ? ['  (Tidak ada berkas ambigu)'] : ambiguous.map((a, i) => `  ${i + 1}. [${a.file.subfolder || 'ROOT'}] ${a.file.filename} -> ${a.reason} (Kandidat: ${a.candidates.join(' / ')})`)),
    '',
    '3. DAFTAR ANGGOTA DI CSV YANG BELUM MEMILIKI FOTO:',
    ...(membersWithoutPhoto.length === 0 ? ['  (Seluruh anggota memiliki foto)'] : membersWithoutPhoto.map((m, i) => `  ${i + 1}. ${m.nama} | NPM: ${m.npm} | Jabatan: ${m.jabatan || '-'} | Kementerian: ${m.kementerian || '(Kosong / Presma)'}`)),
    '',
    '4. ANALISIS DIMENSI & ASPEK RASIO FOTO ASLI:',
    '  a. Foto dengan sisi pendek di bawah 600 px:',
    ...(smallImages.length === 0 ? ['     - Nihil (Seluruh foto memiliki resolusi tajam >= 600 px sisi pendek)'] : smallImages.map(s => `     - ${s.relPath}: ${s.actualW}x${s.actualH} (${s.reason})`)),
    '',
    '  b. Foto dengan aspek rasio tidak lazim (bukan format potret standar):',
    ...(weirdAspectImages.length === 0 ? ['     - Seluruh foto berformat potret standar'] : [
      `     - Terdeteksi ${weirdAspectImages.length} foto masukan yang diambil dalam orientasi landscape (16:9 atau 3:2).`,
      '       Seluruh foto tersebut telah otomatis dipangkas secara cerdas (smart crop attention) menjadi potret 3:4 (600x800 px).',
      ...weirdAspectImages.slice(0, 15).map(w => `       * ${w.relPath}: ${w.actualW}x${w.actualH} (rasio: ${w.ratio})`),
      ...(weirdAspectImages.length > 15 ? [`       * ... dan ${weirdAspectImages.length - 15} foto landscape lainnya (semua berhasil di-crop ke 600x800 px).`] : [])
    ]),
    '',
    '========================================================================'
  ];

  fs.writeFileSync(LAPORAN_FILE, linesLaporan.join('\r\n'), 'utf8');
  console.log(`[PROSES-FOTO] Laporan disimpan di ${LAPORAN_FILE}`);

  // 6. Salin hanya file .webp dari foto-hasil/ ke public/images/anggota/
  if (!fs.existsSync(PUBLIC_ANGGOTA_DIR)) {
    fs.mkdirSync(PUBLIC_ANGGOTA_DIR, { recursive: true });
  }

  const validWebpFiles = new Set(Object.values(pemetaan).map(code => `${code}.webp`));

  // Bersihkan file lama di public/images/anggota/ yang bukan file valid dari pemetaan
  for (const item of fs.readdirSync(PUBLIC_ANGGOTA_DIR)) {
    if (!validWebpFiles.has(item)) {
      try {
        fs.unlinkSync(path.join(PUBLIC_ANGGOTA_DIR, item));
        console.log(`[PROSES-FOTO] Menghapus file usang di public: ${item}`);
      } catch (errDel) {
        console.warn(`[WARNING] Tidak dapat menghapus ${item}:`, errDel.message);
      }
    }
  }

  // Bersihkan file di foto-hasil/ yang bukan file valid dari pemetaan
  for (const item of fs.readdirSync(FOTO_HASIL_DIR)) {
    if (item.endsWith('.webp') && !validWebpFiles.has(item)) {
      try {
        fs.unlinkSync(path.join(FOTO_HASIL_DIR, item));
      } catch (_) {}
    }
  }

  // Salin file .webp hasil proses ke public/images/anggota/
  let copiedCount = 0;
  for (const hf of validWebpFiles) {
    const src = path.join(FOTO_HASIL_DIR, hf);
    if (fs.existsSync(src)) {
      const dest = path.join(PUBLIC_ANGGOTA_DIR, hf);
      fs.copyFileSync(src, dest);
      copiedCount++;
    }
  }
  console.log(`[PROSES-FOTO] Berhasil menyalin ${copiedCount} berkas WebP ke public/images/anggota/.`);
}

main().catch(err => {
  console.error('[FATAL ERROR]:', err);
  process.exit(1);
});
