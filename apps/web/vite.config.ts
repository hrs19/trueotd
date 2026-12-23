import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// Strict CSP only for production builds (dev needs inline scripts for HMR).
const csp = (): Plugin => ({
  name: 'trueotd-csp',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace(
      '<!--csp-->',
      `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://vpic.nhtsa.dot.gov; base-uri 'self'; form-action 'none'" />`,
    ),
});

// VITE_BASE: '/trueotd/' on GitHub Pages, '/' anywhere else (Docker, Cloudflare, Vercel...).
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), csp()],
  build: { target: 'es2022', sourcemap: false },
});
