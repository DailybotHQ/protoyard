// @ts-check
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import { texuli } from '@texuli/astro';
import { defineConfig } from 'astro/config';

const __dirname = dirname(fileURLToPath(import.meta.url));

// protoyard.app: the narrative landing, the area landings and /cloud/. A
// static site with no server. `pnpm protoyard showcase --with-website`
// composes it with the gallery, which then lives under /gallery/.
export default defineConfig({
  base: process.env.WEBSITE_BASE ?? '/',
  ...(process.env.WEBSITE_SITE ? { site: process.env.WEBSITE_SITE } : {}),
  trailingSlash: 'ignore',
  compressHTML: true,
  integrations: [svelte(), texuli({ namespace: 'website', bootstrap: 'manual' })],
  server: { host: '127.0.0.1', port: 4331 },
  vite: {
    plugins: [tailwindcss()],
    resolve: { alias: { '@': resolve(__dirname, './src') } },
  },
});
