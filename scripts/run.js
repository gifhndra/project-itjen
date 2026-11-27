import { spawnSync } from 'node:child_process';
import process from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.ASTRO_TELEMETRY_DISABLED = '1';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const syncScript = path.join(__dirname, 'generate-pdf-data.cjs');
try {
  spawnSync(process.execPath, [syncScript], { stdio: 'ignore' });
} catch {}

const args = process.argv.slice(2);
const isWindows = process.platform === 'win32';
const cmd = isWindows ? 'npx.cmd' : 'npx';

const result = spawnSync(cmd, ['astro', ...args], {
  stdio: 'inherit',
  shell: true,
  env: {
    ...process.env,
    ASTRO_TELEMETRY_DISABLED: '1'
  }
});

process.exit(result.status ?? 0);
