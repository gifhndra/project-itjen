// @ts-check
import { defineConfig } from 'astro/config';

process.env.ASTRO_TELEMETRY_DISABLED = '1';

// https://astro.build/config
export default defineConfig({
  site: 'https://itjen.bempknstan.id',
  output: 'static',
  server: {
    host: true,
    port: 4321
  },
  build: {
    format: 'directory'
  }
});

