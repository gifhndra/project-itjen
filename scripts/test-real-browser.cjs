const { spawn } = require('child_process');
const http = require('http');

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9222;

function delay(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', d => data += d);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

async function testDocument(wsUrl, docId, expectedPdf) {
  console.log(`\n======================================================`);
  console.log(`TESTING DOKUMEN: ${docId} (PDF: ${expectedPdf})`);
  console.log(`======================================================`);

  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let msgId = 1;
    const callbacks = new Map();
    const networkResponses = [];
    const consoleLogs = [];

    function send(method, params = {}) {
      return new Promise((res) => {
        const id = msgId++;
        callbacks.set(id, res);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    ws.onopen = async () => {
      try {
        await send('Network.enable');
        await send('Runtime.enable');
        await send('Page.enable');
        try { await send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }); } catch {}
        await send('Emulation.setDeviceMetricsOverride', {
          width: 1280,
          height: 900,
          deviceScaleFactor: 1,
          mobile: false
        });

        console.log(`Navigating to http://localhost:4321/#jdih/${docId} (width: 1280px)...`);
        await send('Page.navigate', { url: `http://localhost:4321/#jdih/${docId}` });

        // Tunggu rendering selesai
        await delay(7000);

        // Ambil evaluasi DOM via IIFE
        const evalRes = await send('Runtime.evaluate', {
          expression: `(() => {
            return {
              canvasesCount: document.querySelectorAll('.pdf-page-canvas').length,
              indicatorText: document.getElementById('pdf-page-indicator')?.textContent || '',
              openLinkHref: document.getElementById('pdf-open-tab-link')?.href || '',
              downloadLinkHref: document.getElementById('btn-download-peraturan-pdf')?.href || '',
              downloadAttr: document.getElementById('btn-download-peraturan-pdf')?.getAttribute('download') || '',
              errorStateVisible: document.getElementById('pdf-error-state')?.style.display !== 'none',
              errorMessage: document.getElementById('pdf-error-message')?.textContent || ''
            };
          })()`,
          returnByValue: true
        });

        const domData = evalRes.result?.result?.value || evalRes.result?.value || {};

        console.log('\n--- HASIL JARINGAN (NETWORK) ---');
        const pdfReq = networkResponses.find(r => r.url.includes(expectedPdf));
        const workerReq = networkResponses.find(r => r.url.includes('pdf.worker.min.js'));

        console.log(`Request ke ${expectedPdf}:`, pdfReq ? `STATUS ${pdfReq.status}` : 'TIDAK TERDETEKSI');
        console.log(`Request ke pdf.worker.min.js:`, workerReq ? `STATUS ${workerReq.status}` : 'TIDAK TERDETEKSI');

        console.log('\n--- HASIL DOM & CANVAS ---');
        console.log('Jumlah canvas yang dirender:', domData.canvasesCount);
        console.log('Indikator halaman:', domData.indicatorText);
        console.log('Tautan Layar Penuh:', domData.openLinkHref);
        console.log('Tautan Unduh:', domData.downloadLinkHref, '(attr download:', domData.downloadAttr, ')');
        console.log('Status Galat / Error:', domData.errorStateVisible ? `YA (${domData.errorMessage})` : 'TIDAK ADA ERROR');

        console.log('\n--- LOG CONSOLE PERAMBAN ---');
        consoleLogs.forEach(l => console.log(`  [${l.type.toUpperCase()}] ${l.text}`));

        await send('Page.navigate', { url: 'about:blank' });
        await delay(500);

        ws.close();
        resolve({
          docId,
          pdfReq,
          workerReq,
          domData,
          consoleLogs
        });
      } catch (e) {
        ws.close();
        reject(e);
      }
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && callbacks.has(msg.id)) {
        callbacks.get(msg.id)(msg);
        callbacks.delete(msg.id);
      }
      if (msg.method === 'Network.responseReceived') {
        const res = msg.params.response;
        networkResponses.push({ url: res.url, status: res.status });
      }
      if (msg.method === 'Runtime.consoleAPICalled') {
        const text = msg.params.args.map(a => a.value !== undefined ? a.value : JSON.stringify(a)).join(' ');
        consoleLogs.push({ type: msg.params.type, text });
      }
    };

    ws.onerror = (err) => {
      reject(err);
    };
  });
}

async function runAll() {
  console.log('Launching headless Edge on port 9222...');
  const edgeProc = spawn(EDGE_PATH, [
    `--remote-debugging-port=${PORT}`,
    '--headless=new',
    '--disable-gpu',
    '--window-size=1280,900',
    '--user-data-dir=C:\\Users\\user\\AppData\\Local\\Temp\\edge-test-profile-' + Date.now()
  ]);

  await delay(2500);

  try {
    const targets = await getJson(`http://127.0.0.1:${PORT}/json`);
    const pageTarget = targets.find(t => t.type === 'page') || targets[0];
    if (!pageTarget || !pageTarget.webSocketDebuggerUrl) {
      throw new Error('Tidak dapat menemukan WebSocket URL dari Edge.');
    }

    const wsUrl = pageTarget.webSocketDebuggerUrl;

    // 1. Dokumen ART Ormawa
    await testDocument(wsUrl, 'art-ormawa-2024', 'art-ormawa-2024.pdf');

    // 2. Dokumen Surat Edaran
    await testDocument(wsUrl, 'se-05-2026', 'se-05-2026.pdf');

    // 3. Dokumen Perpresma
    await testDocument(wsUrl, 'perpresma-01-2022', 'perpresma-01-2022.pdf');

    console.log('\n======================================================');
    console.log('SEMUA PENGUJIAN PERAMBAN SUNGGUHAN SELESAI!');
    console.log('======================================================');
  } finally {
    edgeProc.kill();
  }
}

runAll().catch(err => {
  console.error('Fatal error during browser test:', err);
  process.exit(1);
});
