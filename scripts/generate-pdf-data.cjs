const fs = require('fs');
const path = require('path');

const outDir = path.resolve(__dirname, '../public/pdf-data');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const peraturanFile = path.resolve(__dirname, '../src/data/peraturan.json');
if (!fs.existsSync(peraturanFile)) {
  process.exit(0);
}

const peraturan = JSON.parse(fs.readFileSync(peraturanFile, 'utf8'));
peraturan.forEach(p => {
  if (p.pdfUrl) {
    const clean = p.pdfUrl.startsWith('/') ? p.pdfUrl.slice(1) : p.pdfUrl;
    const full = path.resolve(__dirname, '../public', clean);
    if (fs.existsSync(full)) {
      const buf = fs.readFileSync(full);
      const b64 = buf.toString('base64');
      const target = path.join(outDir, p.id + '.json');
      fs.writeFileSync(target, JSON.stringify({ id: p.id, size: buf.length, base64: b64 }));
    }
  }
});
console.log('PDF data cache successfully synced to public/pdf-data/');
