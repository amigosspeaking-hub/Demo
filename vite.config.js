import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  base: command === 'build' && process.env.GITHUB_ACTIONS === 'true' ? '/Demo/' : '/',
  server: { host: '0.0.0.0', allowedHosts: true },
}));
